import MathEconLib.RevealedPreference.WGARP.Choice
import Mathlib.Tactic.FinCases
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.NormNum

/-!
AI-assisted contribution. See REPORT.md for the explicit pair-by-pair Afriat certificates.
This file checks the parametric WGARP/GARP comparison and the published representation bridges.
-/

namespace EconSolveResearch

open MathEconLib.RevealedPreference

/-- Three positive bundles with the first coordinate price varied only in observation C. -/
def priceShiftData (θ : ℝ) (hθ : 0 < θ) : Dataset 3 (Fin 3) where
  price := ![![5, 4, 6], ![6, 5, 4], ![θ, 6, 5]]
  choice := ![![2, 1, 1], ![1, 2, 1], ![1, 1, 2]]
  price_pos := by
    intro s j
    fin_cases s <;> fin_cases j <;> norm_num
    exact hθ
  choice_nonneg := by intro s j; fin_cases s <;> fin_cases j <;> norm_num

private theorem allPriceShifts_wgarp (θ : ℝ) (hθ : 0 < θ) : WGARP (priceShiftData θ hθ) := by
  intro s t hweak
  fin_cases s <;> fin_cases t <;>
    norm_num [priceShiftData, expenditureGap, expenditure, dot, dotProduct, Fin.sum_univ_succ]
      at hweak
  all_goals
    norm_num [priceShiftData, expenditureGap, expenditure, dot, dotProduct, Fin.sum_univ_succ]

private theorem priceShift_garp_iff (θ : ℝ) (hθ : 0 < θ) :
    GARP (priceShiftData θ hθ) ↔ 5 < θ := by
  let D := priceShiftData θ hθ
  change GARP D ↔ 5 < θ
  constructor
  · intro hgarp
    by_contra hnot
    have hle : θ ≤ 5 := le_of_not_gt hnot
    have hBC : DirectlyRevealedPreferred D.price D.choice 1 2 := by
      norm_num [D, priceShiftData, DirectlyRevealedPreferred, dot, dotProduct, Fin.sum_univ_succ]
    have hCA : DirectlyRevealedPreferred D.price D.choice 2 0 := by
      norm_num [D, priceShiftData, DirectlyRevealedPreferred, dot, dotProduct, Fin.sum_univ_succ]
      linarith
    have hAB : StrictlyCheaperAt D.price D.choice 0 1 := by
      norm_num [D, priceShiftData, StrictlyCheaperAt, dot, dotProduct, Fin.sum_univ_succ]
    have hBA := revealedPreferred_trans _ _
      (directlyRevealedPreferred_revealedPreferred _ _ hBC)
      (directlyRevealedPreferred_revealedPreferred _ _ hCA)
    exact hgarp 1 0 hBA hAB
  · intro hθ'
    have step {s t : Fin 3} (h : DirectlyRevealedPreferred D.price D.choice s t) : s ≤ t := by
      fin_cases s <;> fin_cases t <;>
        norm_num [D, priceShiftData, DirectlyRevealedPreferred, dot, dotProduct, Fin.sum_univ_succ]
          at h
      all_goals
        first
        | decide
        | exfalso; linarith
    intro s t hst hcheap
    have hle : s ≤ t := by
      refine Relation.ReflTransGen.head_induction_on hst ?_ ?_
      · exact le_rfl
      · intro a b hab _ ih
        exact (step hab).trans ih
    have hge : t ≤ s := step (show DirectlyRevealedPreferred D.price D.choice t s from
      le_of_lt hcheap)
    have heq := le_antisymm hle hge
    subst t
    exact (lt_irrefl _) hcheap

/-- Every positive quote yields WGARP and the finite coherent-CMU and budget-choice witnesses.
A regular ordinary utility exists exactly when the quote is strictly above 5. -/
theorem result (θ : ℝ) (hθ : 0 < θ) :
    WGARP (priceShiftData θ hθ) ∧
    (∀ s t, GARP (pairDataset (priceShiftData θ hθ) s t)) ∧
    HasFiniteCoherentCMURationalization (priceShiftData θ hθ) ∧
    (∃ r : PreferenceFunction 3,
      ContinuousPreference r ∧ StrictlyIncreasingFirst r ∧ SignAsymmetric r ∧
      ∀ t, (priceShiftData θ hθ).choice t ∈ preferenceChoice r (budgetSet (priceShiftData θ hθ) t)) ∧
    (GARP (priceShiftData θ hθ) ↔ 5 < θ) ∧
    (HasRegularUtilityRationalization (priceShiftData θ hθ) ↔ 5 < θ) := by
  let D := priceShiftData θ hθ
  have hw : WGARP D := allPriceShifts_wgarp θ hθ
  have hg : GARP D ↔ 5 < θ := priceShift_garp_iff θ hθ
  exact ⟨hw, (wgarp_iff_pairwise_garp D).mp hw,
    (wgarp_iff_hasFiniteCoherentCMURationalization D).mp hw,
    (wgarp_iff_exists_regular_preferenceChoice D).mp hw, hg,
    (garp_iff_hasRegularUtilityRationalization D).symm.trans hg⟩

end EconSolveResearch
