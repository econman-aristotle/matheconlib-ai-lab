import MathEconLib.Choice.Matching.PathIndependentEnvelope
import Mathlib.Tactic.FinCases

/-!
AI-assisted contribution. Verification is documented in the companion report.

This restates the three-contract market choice from Hatfield–Kominers (2025),
Example 6.1, as a client of the public library. The original rule and candidate
are also in `MathEconLibTest.Choice.CompletionCounterexamples`, under the names
`original` and `completed`; the research checker builds the library, not tests.
-/

namespace EconSolveResearch

open MathEconLib.Choice MathEconLib.Choice.ChoiceFunction

abbrev Contract := Fin 3

-- 0 and 1 represent two offers from one counterparty; 2 is independent.
def partner (x : Contract) : Bool := x == 2

noncomputable def original : ChoiceFunction Contract where
  toFun Y := by
    classical
    exact if 0 ∈ Y ∧ 2 ∈ Y then {0, 2} else if 1 ∈ Y then {1} else Y
  choose_subset Y := by
    classical
    by_cases h : (0 : Contract) ∈ Y ∧ 2 ∈ Y
    · simp [h, Set.insert_subset_iff, Set.singleton_subset_iff]
    · by_cases h₁ : (1 : Contract) ∈ Y
      · simp [h, h₁, Set.singleton_subset_iff]
      · simp [h, h₁]

-- The second offer from the shared counterparty blocks contract 2.
def candidate : ChoiceFunction Contract where
  toFun Y := {x ∈ Y | x ≠ 2 ∨ (1 : Contract) ∉ Y}
  choose_subset _ := fun _ hx => hx.1

private theorem original_apply (Y : Set Contract) : by
    classical
    exact original Y = (if 0 ∈ Y ∧ 2 ∈ Y then {0, 2} else if 1 ∈ Y then {1} else Y) :=
  rfl

private theorem candidate_mem (Y : Set Contract) (x : Contract) :
    x ∈ candidate Y ↔ x ∈ Y ∧ (x ≠ 2 ∨ (1 : Contract) ∉ Y) := Iff.rfl

private theorem ext_three {V Y : Set Contract} (h0 : (0 : Contract) ∈ V ↔ 0 ∈ Y)
    (h1 : (1 : Contract) ∈ V ↔ 1 ∈ Y) (h2 : (2 : Contract) ∈ V ↔ 2 ∈ Y) : V = Y := by
  ext x
  fin_cases x
  · exact h0
  · exact h1
  · exact h2

private theorem candidate_sub : candidate.Substitutable := by
  refine substitutable_iff_chernoff.mpr ?_
  intro V Y hV x hx
  exact ⟨hx.2, hx.1.2.imp id (fun hn hm => hn (hV hm))⟩

private theorem candidate_irc : candidate.Consistent := by
  intro Y V h₁ h₂
  have h1 : (1 : Contract) ∈ V ↔ 1 ∈ Y :=
    ⟨fun h => h₂ h, fun h => h₁ (candidate_mem Y 1 |>.mpr ⟨h, Or.inl (by decide)⟩)⟩
  ext x
  constructor
  · rintro ⟨hx, hx'⟩
    exact ⟨h₂ hx, hx'.imp id (fun h hn => h (h1.mpr hn))⟩
  · intro hx
    exact ⟨h₁ hx, hx.2.imp id (fun h hn => h (h1.mp hn))⟩

private theorem candidate_lad : candidate.SizeMonotone := by
  intro Y Z hZ hYZ
  have hchoose (W : Set Contract) (hw : (1 : Contract) ∉ W) : candidate W = W := by
    ext x
    simp [candidate_mem, hw]
  by_cases hz : (1 : Contract) ∈ Z
  · by_cases hy : (1 : Contract) ∈ Y
    · refine Set.ncard_le_ncard (fun x hx => ?_) (hZ.subset (candidate.choose_subset Z))
      simp only [candidate_mem, hz, hy, not_true_eq_false, or_false] at hx ⊢
      exact ⟨hYZ hx.1, hx.2⟩
    · rw [hchoose Y hy]
      let f (x : Contract) := if x = 2 then 1 else x
      refine Set.ncard_le_ncard_of_injOn f ?_ ?_ (hZ.subset (candidate.choose_subset Z))
      · intro x hx
        have hxZ := hYZ hx
        fin_cases x <;> simp_all [f, candidate_mem]
      · intro x hx y hy' heq
        fin_cases x <;> fin_cases y <;> simp_all [f]
  · rw [hchoose Z hz, hchoose Y (fun h => hz (hYZ h))]
    exact Set.ncard_le_ncard hYZ hZ

private theorem candidate_comp : original.IsCompletionOf partner candidate := by
  classical
  intro Y
  by_cases h1 : (1 : Contract) ∈ Y
  · by_cases h0 : (0 : Contract) ∈ Y
    · exact Or.inr ⟨0, ⟨h0, Or.inl (by decide)⟩, 1, ⟨h1, Or.inl (by decide)⟩,
        by decide, rfl⟩
    · left
      apply ext_three <;> simp_all [candidate_mem, original_apply]
  · left
    by_cases h02 : (0 : Contract) ∈ Y ∧ 2 ∈ Y
    · rcases h02 with ⟨h0, h2⟩
      apply ext_three <;> simp_all [candidate_mem, original_apply]
    · rw [original_apply, ite_eq_right h02, ite_eq_right h1]
      ext x
      simp [candidate_mem, h1]

private def two : Set Contract := {1, 2}
private def full : Set Contract := Set.univ

private theorem two_feasible : Set.InjOn partner two := by
  intro x hx y hy hp
  fin_cases x <;> fin_cases y <;> simp_all [two, partner]

private theorem two_rejects_b : (2 : Contract) ∉ original two := by
  simp [original_apply, two]

private theorem full_chooses_b : (2 : Contract) ∈ original full := by
  simp [original_apply, full]

private theorem hull_value (Y : Set Contract) : original.substituteHull Y =
    {x ∈ Y | x ≠ 1 ∨ ¬ ((0 : Contract) ∈ Y ∧ 2 ∈ Y)} := by
  ext x
  rw [mem_substituteHull original]
  change (x ∈ Y ∧ ∃ Z, Y ⊆ Z ∧ x ∈ original Z) ↔
    x ∈ Y ∧ (x ≠ 1 ∨ ¬ ((0 : Contract) ∈ Y ∧ 2 ∈ Y))
  constructor
  · rintro ⟨hx, Z, hYZ, hxZ⟩
    refine ⟨hx, ?_⟩
    by_cases hx1 : x = 1
    · subst x
      right
      intro hp
      have hZ : (0 : Contract) ∈ Z ∧ 2 ∈ Z := ⟨hYZ hp.1, hYZ hp.2⟩
      rw [original_apply, ite_eq_left hZ] at hxZ
      simp at hxZ
    · exact Or.inl hx1
  · rintro ⟨hx, h⟩
    refine ⟨hx, ?_⟩
    by_cases hx1 : x = 1
    · subst x
      refine ⟨Y, Set.Subset.rfl, ?_⟩
      rw [original_apply, ite_eq_right (h.resolve_left (fun hn => hn rfl)), ite_eq_left hx]
      simp
    · refine ⟨full, Set.subset_univ Y, ?_⟩
      fin_cases x <;> simp_all [original_apply, full]

private theorem envelope_not_enlarging : ¬ original ≤ substituteEnvelope partner original := by
  intro h
  have hb := h full full_chooses_b
  exact two_rejects_b ((mem_substituteEnvelope.mp hb).2 two (Set.subset_univ _) two_feasible
    (by simp [two]))

private theorem candidate_is_envelope : candidate = substituteEnvelope partner original := by
  apply le_antisymm (candidate_comp.le_substituteEnvelope candidate_sub)
  intro Y x hx
  obtain ⟨hxY, htest⟩ := mem_substituteEnvelope.mp hx
  refine ⟨hxY, ?_⟩
  by_cases hx₂ : x = 2
  · subst x
    right
    intro h1
    exact two_rejects_b (htest two (by simpa [two, Set.insert_subset_iff,
      Set.singleton_subset_iff] using And.intro h1 hxY) two_feasible (by simp [two]))
  · exact Or.inl hx₂

private theorem candidate_is_path_envelope : candidate = pathIndependentEnvelope partner original := by
  refine le_antisymm (candidate_comp.le_pathIndependentEnvelope candidate_sub candidate_irc) ?_
  rw [candidate_is_envelope]
  exact pathIndependentEnvelope_le_substituteEnvelope partner original

private theorem hull_not_below_envelope : ¬ original.substituteHull ≤
    substituteEnvelope partner original :=
  fun h => envelope_not_enlarging ((le_substituteHull original).trans h)

private theorem envelope_not_below_hull : ¬ substituteEnvelope partner original ≤
    original.substituteHull := by
  rw [← candidate_is_envelope]
  intro h
  have hm : (1 : Contract) ∈ original.substituteHull full :=
    h full ((candidate_mem full 1).mpr ⟨Set.mem_univ _, Or.inl (by decide)⟩)
  rw [hull_value] at hm
  simp [full] at hm

private theorem hull_not_completion : ¬ original.IsCompletionOf partner original.substituteHull := by
  intro h
  have hb : (2 : Contract) ∈ original.substituteHull two :=
    (mem_substituteHull original).mpr ⟨by simp [two], full, Set.subset_univ _, full_chooses_b⟩
  rw [h.eq_of_injOn_menu two_feasible] at hb
  exact two_rejects_b hb

private theorem candidate_unique {D : ChoiceFunction Contract}
    (hcomp : original.IsCompletionOf partner D) (hsub : D.Substitutable) : D = candidate := by
  have hupper : D ≤ candidate := by
    rw [candidate_is_envelope]
    exact hcomp.le_substituteEnvelope hsub
  have hb : (2 : Contract) ∉ D full := fun hd =>
    (candidate_mem full 2 |>.mp (hupper full hd)).2.elim (fun h => h rfl)
      (fun h => h (Set.mem_univ _))
  have hpair : (0 : Contract) ∈ D full ∧ (1 : Contract) ∈ D full := by
    rcases hcomp full with heq | ⟨x, hx, y, hy, hne, hp⟩
    · exact (hb (heq.symm ▸ full_chooses_b)).elim
    · fin_cases x <;> fin_cases y <;> simp_all [partner]
  refine le_antisymm hupper ?_
  intro Y x hx
  by_cases ha : (0 : Contract) ∈ Y ∧ 1 ∈ Y
  · have hxY := (candidate_mem Y x).mp hx
    have hn : x ≠ 2 := hxY.2.resolve_right (fun h => h ha.2)
    have hxfull : x ∈ D full := by
      fin_cases x <;> simp_all
    exact hsub.mem_of_subset (Set.subset_univ Y) hxfull hxY.1
  · have hf : Set.InjOn partner Y := by
      intro u hu v hv heq
      fin_cases u <;> fin_cases v <;> simp_all [partner]
    rwa [hcomp.eq_of_injOn_menu hf, ← candidate_comp.eq_of_injOn_menu hf]

/-- The finite witness accepts the greatest substitutable completion, even with IRC,
    but rejects every enlarging substitutable completion. -/
theorem result : original.IsCompletionOf partner candidate ∧
    candidate = substituteEnvelope partner original ∧
    candidate = pathIndependentEnvelope partner original ∧ candidate.SizeMonotone ∧
    (∀ Y, original.substituteHull Y =
      {x ∈ Y | x ≠ 1 ∨ ¬ ((0 : Contract) ∈ Y ∧ 2 ∈ Y)}) ∧
    original.HasConsistentSubstitutableCompletion partner ∧
    (∀ D, original.IsCompletionOf partner D → D.Substitutable → D = candidate) ∧
    (¬ original.IsCompletionOf partner original.substituteHull) ∧
    (¬ original.substituteHull ≤ substituteEnvelope partner original) ∧
    (¬ substituteEnvelope partner original ≤ original.substituteHull) ∧
    ¬ ∃ D, original.IsCompletionOf partner D ∧ D.Substitutable ∧ original ≤ D := by
  refine ⟨candidate_comp, candidate_is_envelope, candidate_is_path_envelope, candidate_lad,
    hull_value, ⟨candidate, candidate_comp, candidate_sub, candidate_irc⟩, fun _ => candidate_unique,
    hull_not_completion, hull_not_below_envelope, envelope_not_below_hull, ?_⟩
  rintro ⟨D, hcomp, hsub, hle⟩
  exact envelope_not_enlarging (hle.trans (hcomp.le_substituteEnvelope hsub))

end EconSolveResearch
