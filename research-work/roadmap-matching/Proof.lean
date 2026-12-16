import MathEconLib.Choice.Matching.Completion
import MathEconLib.Matching.Contracts.CumulativeOffer.Basic

/-! AI-assisted downstream evidence: reachability, not a stable-selection theorem. -/
namespace EconSolveResearch

open MathEconLib.Choice MathEconLib.Matching.CumulativeOffer

variable {B S X : Type*}

private def completed (P : CumulativeOfferProcess B S X) (D : B → ChoiceFunction X) :
    CumulativeOfferProcess B S X := {P with choiceB := D}

/-- Rejection persists for old offers only across admissible transitions out of
empty-start histories of `P`. Unreachable pairs of menus are unconstrained. -/
def ReachableContraction (P : CumulativeOfferProcess B S X)
    (D : B → ChoiceFunction X) : Prop :=
  ∀ {h : List (Set X)} (Q : Set X), P.Run h →
    P.ValidBatch (CumulativeOfferProcess.offers h) Q → ∀ (b : B) (x : X),
      x ∈ CumulativeOfferProcess.offers h →
      x ∈ D b {y ∈ CumulativeOfferProcess.offers h ∪ Q | P.buyer y = b} →
      x ∈ D b {y ∈ CumulativeOfferProcess.offers h | P.buyer y = b}

theorem reachableContraction_of_substitutable (P : CumulativeOfferProcess B S X)
    (D : B → ChoiceFunction X) (hsub : ∀ b, (D b).Substitutable) :
    ReachableContraction P D := by
  intro h Q _ _ b x hx hchosen
  have hmenu : {y ∈ CumulativeOfferProcess.offers h | P.buyer y = b} ⊆
      {y ∈ CumulativeOfferProcess.offers h ∪ Q | P.buyer y = b} :=
    fun _ hy => ⟨Or.inl hy.1, hy.2⟩
  exact (hsub b).mem_of_subset hmenu hchosen ⟨hx, ((D b).choose_subset _ hchosen).2⟩

private theorem agreement_and_feasibility (P : CumulativeOfferProcess B S X)
    (D : B → ChoiceFunction X)
    (hcomp : ∀ b, (P.choiceB b).IsCompletionOf P.seller (D b))
    (hstep : ReachableContraction P D)
    {h : List (Set X)} (hr : P.Run h) :
    (∀ b, D b {x ∈ CumulativeOfferProcess.offers h | P.buyer x = b} =
      P.choiceB b {x ∈ CumulativeOfferProcess.offers h | P.buyer x = b}) ∧
      Set.InjOn P.seller (P.heldContracts (CumulativeOfferProcess.offers h)) := by
  induction hr with
  | nil =>
    have he (C : ChoiceFunction X) (b : B) : C {x ∈ (∅ : Set X) | P.buyer x = b} = ∅ :=
      Set.Subset.antisymm (fun _ hx => (C.choose_subset _ hx).1) (Set.empty_subset _)
    exact ⟨fun b => (he (D b) b).trans (he (P.choiceB b) b).symm,
      fun _ hx _ _ _ => ((P.heldContracts_subset _ hx) : False).elim⟩
  | @cons h Q hr hb ih =>
    obtain ⟨ha, hi⟩ := ih
    let A := CumulativeOfferProcess.offers h
    have hsubset : (completed P D).heldContracts (A ∪ Q) ⊆ P.heldContracts A ∪ Q := by
      rintro x ⟨b, hx⟩
      change x ∈ D b {y ∈ A ∪ Q | P.buyer y = b} at hx
      have hm := (D b).choose_subset _ hx
      rcases hm.1 with hA | hQ
      · have hc := hstep Q hr hb b x hA hx
        rw [ha b] at hc
        exact Or.inl ⟨b, hc⟩
      · exact Or.inr hQ
    have hfree (x : X) (hx : x ∈ Q) (y : X) (hy : y ∈ P.heldContracts A) :
        P.seller y ≠ P.seller x := ((hb.2.1 x hx).eligible P).1 y hy
    have hu : Set.InjOn P.seller (P.heldContracts A ∪ Q) := by
      rintro x (hx | hx) y (hy | hy) hxy
      · exact hi hx hy hxy
      · exact (hfree y hy x hx hxy).elim
      · exact (hfree x hx y hy hxy.symm).elim
      · exact hb.2.2 hx hy hxy
    have hi' := hu.mono hsubset
    have heq (b : B) : D b {x ∈ A ∪ Q | P.buyer x = b} =
        P.choiceB b {x ∈ A ∪ Q | P.buyer x = b} := by
      apply (hcomp b).eq_of_injOn
      intro x hx y hy hxy
      exact hi' (show x ∈ (completed P D).heldContracts (A ∪ Q) from ⟨b, hx⟩)
        (show y ∈ (completed P D).heldContracts (A ∪ Q) from ⟨b, hy⟩) hxy
    refine ⟨heq, hi'.mono ?_⟩
    rintro x ⟨b, hx⟩
    refine ⟨b, ?_⟩
    change x ∈ D b {y ∈ A ∪ Q | P.buyer y = b}
    rwa [heq b]

/-- Reachable contraction suffices even if the completed rules violate global
substitutability. It imposes no choice agreement outside the reachable menus. -/
theorem agreement_of_reachableContraction
    (P : CumulativeOfferProcess B S X) (D : B → ChoiceFunction X)
    (hcomp : ∀ b, (P.choiceB b).IsCompletionOf P.seller (D b))
    (hstep : ReachableContraction P D)
    {h : List (Set X)} (hr : P.Run h) (b : B) :
    D b {x ∈ CumulativeOfferProcess.offers h | P.buyer x = b} =
      P.choiceB b {x ∈ CumulativeOfferProcess.offers h | P.buyer x = b} :=
  (agreement_and_feasibility P D hcomp hstep hr).1 b

/-- The original global-substitutes result is a corollary. No claim about
deferred acceptance, IRC, or independence of scheduling or tie-breaking is made. -/
theorem result (P : CumulativeOfferProcess B S X) (D : B → ChoiceFunction X)
    (hcomp : ∀ b, (P.choiceB b).IsCompletionOf P.seller (D b))
    (hsub : ∀ b, (D b).Substitutable)
    {h : List (Set X)} (hr : P.Run h) (b : B) :
    D b {x ∈ CumulativeOfferProcess.offers h | P.buyer x = b} =
      P.choiceB b {x ∈ CumulativeOfferProcess.offers h | P.buyer x = b} :=
  agreement_of_reachableContraction P D hcomp (reachableContraction_of_substitutable P D hsub) hr b

end EconSolveResearch
