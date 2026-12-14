/-
AI-assisted contribution. Parametric equipment-replacement certificate for
EconSolve validation-bellman. See REPORT.md for the economic assumptions.
-/
import MathEconLib.DynamicProgramming.Bellman
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Linarith

open MathEconLib.DynamicProgramming NNReal

namespace EconSolveResearch

noncomputable section

/-- `false` state is bad, `true` is good; `true` action replaces.
Only the bad-state replacement cost varies. -/
def maintenance (cost : ℝ) : FiniteDecisionProblem Bool Bool where
  feasible := fun _ => Finset.univ
  feasible_nonempty := fun _ => ⟨false, Finset.mem_univ _⟩
  reward := fun s a => match s, a with
    | true, false => 2
    | true, true => 0
    | false, false => 0
    | false, true => -cost
  transition := fun s a => s || a

/-- Value of perpetual operation in a good state. -/
def goodValue (β : ℝ≥0) : ℝ := 2 / (1 - (β : ℝ))

/-- Switching threshold for the bad-state replacement cost. -/
def threshold (β : ℝ≥0) : ℝ := (β : ℝ) * goodValue β

/-- Candidate discounted value in the two states. -/
def candidate (β : ℝ≥0) (cost : ℝ) : Bool → ℝ
  | true => goodValue β
  | false => max 0 (threshold β - cost)

private theorem bellman_eq_max (β : ℝ≥0) (cost : ℝ) (v : Bool → ℝ) (s : Bool) :
    (maintenance cost).bellman β v s =
      max ((maintenance cost).objective β v s false) ((maintenance cost).objective β v s true) := by
  apply le_antisymm
  · obtain ⟨a, _, ha⟩ := (maintenance cost).exists_bellman_eq β v s
    rw [ha]
    cases a
    · exact le_max_left _ _
    · exact le_max_right _ _
  · exact max_le
      ((maintenance cost).objective_le_bellman β v s (by simp [maintenance]))
      ((maintenance cost).objective_le_bellman β v s (by simp [maintenance]))

/-- The closed-form value solves the pinned Bellman problem. Operation is greedy in
   good states. In bad states the two iff statements identify exactly the optimal
   actions, including the tie, without choosing a policy by fiat. -/
theorem result (β : ℝ≥0) (hβ : β < 1) (cost : ℝ) :
    (maintenance cost).valueFunction β hβ = candidate β cost ∧
    (maintenance cost).objective β (candidate β cost) true false = candidate β cost true ∧
    ((maintenance cost).objective β (candidate β cost) false true = candidate β cost false ↔
      cost ≤ threshold β) ∧
    ((maintenance cost).objective β (candidate β cost) false false = candidate β cost false ↔
      threshold β ≤ cost) := by
  have hb : (β : ℝ) < 1 := by exact_mod_cast hβ
  have hd : 1 - (β : ℝ) ≠ 0 := ne_of_gt (sub_pos.mpr hb)
  have hg : goodValue β = 2 + (β : ℝ) * goodValue β := by
    unfold goodValue
    field_simp [hd]
    ring
  have hob : (maintenance cost).objective β (candidate β cost) true false = goodValue β := by
    change 2 + (β : ℝ) * goodValue β = goodValue β
    exact hg.symm
  have hrg : (maintenance cost).objective β (candidate β cost) true true = threshold β := by
    change 0 + (β : ℝ) * goodValue β = threshold β
    simp [threshold]
  have hor : (maintenance cost).objective β (candidate β cost) false true = threshold β - cost := by
    change -cost + (β : ℝ) * goodValue β = (β : ℝ) * goodValue β - cost
    ring
  have hok : (maintenance cost).objective β (candidate β cost) false false =
      (β : ℝ) * max 0 (threshold β - cost) := by
    change 0 + (β : ℝ) * max 0 (threshold β - cost) = (β : ℝ) * max 0 (threshold β - cost)
    simp only [zero_add]
  have hgdom : threshold β ≤ goodValue β := by
    unfold threshold
    linarith only [hg]
  have hfixed : (maintenance cost).bellman β (candidate β cost) = candidate β cost := by
    funext s
    rw [bellman_eq_max]
    cases s
    · rw [hok, hor]
      change max ((β : ℝ) * max 0 (threshold β - cost)) (threshold β - cost) =
        max 0 (threshold β - cost)
      by_cases h : 0 ≤ threshold β - cost
      · rw [max_eq_right h]
        apply max_eq_right
        simpa only [one_mul] using mul_le_mul_of_nonneg_right hb.le h
      · rw [max_eq_left (le_of_not_ge h), mul_zero, max_eq_left (le_of_not_ge h)]
    · rw [hob, hrg, max_eq_left hgdom]
      rfl
  refine ⟨((maintenance cost).eq_valueFunction β hβ hfixed).symm, hob, ?_, ?_⟩
  · rw [hor]
    change threshold β - cost = max 0 (threshold β - cost) ↔ cost ≤ threshold β
    constructor
    · intro h
      have hm : 0 ≤ max 0 (threshold β - cost) := le_max_left _ _
      linarith only [h, hm]
    · intro h
      exact (max_eq_right (sub_nonneg.mpr h)).symm
  · rw [hok]
    change (β : ℝ) * max 0 (threshold β - cost) = max 0 (threshold β - cost) ↔
      threshold β ≤ cost
    constructor
    · intro h
      by_contra! hcost
      have hpos : 0 < max 0 (threshold β - cost) :=
        (sub_pos.mpr hcost).trans_le (le_max_right _ _)
      have hlt := mul_lt_mul_of_pos_right hb hpos
      rw [one_mul, h] at hlt
      exact (lt_irrefl _ hlt)
    · intro h
      rw [max_eq_left (sub_nonpos.mpr h), mul_zero]

end
end EconSolveResearch
