import MathEconLib.Auction.Affiliation.WinnersCurse

/-! AI-assisted contribution. A finite, two-bidder validation of the winner's-curse
comparison, with independent signals at the same marginals as a control. -/

open MathEconLib.Auction.Affiliation
open scoped BigOperators

namespace EconSolveResearch

noncomputable section

/-- Own and rival signals, in that order. -/
def profile (a b : ℝ) : Fin 2 → ℝ := fun j ↦ if j = 0 then a else b

@[simp] private theorem profile_zero (a b : ℝ) : profile a b 0 = a := by simp [profile]
@[simp] private theorem profile_one (a b : ℝ) : profile a b 1 = b := by simp [profile]

private theorem profile_inj {a b c d : ℝ} :
    profile a b = profile c d ↔ a = c ∧ b = d := by
  constructor
  · intro h
    exact ⟨by simpa using congrFun h 0, by simpa using congrFun h 1⟩
  · rintro ⟨rfl, rfl⟩
    rfl

private theorem profile_sup (a b c d : ℝ) :
    profile a b ⊔ profile c d = profile (max a c) (max b d) := by
  funext j
  fin_cases j <;> simp [Pi.sup_apply, profile]

private theorem profile_inf (a b c d : ℝ) :
    profile a b ⊓ profile c d = profile (min a c) (min b d) := by
  funext j
  fin_cases j <;> simp [Pi.inf_apply, profile]

/-- The Cartesian support `{0, 1} × {0, 2}`. -/
def support : Finset (Fin 2 → ℝ) := by
  classical
  exact {profile 0 0, profile 0 2, profile 1 0, profile 1 2}

private theorem mem_support {x : Fin 2 → ℝ} :
    x ∈ support ↔ x = profile 0 0 ∨ x = profile 0 2 ∨
      x = profile 1 0 ∨ x = profile 1 2 := by
  classical
  simp [support]

/-- Affiliated table with high weights on the two concordant profiles. -/
def affiliatedWeight (x : Fin 2 → ℝ) : ℝ := by
  classical
  exact if x = profile 0 0 ∨ x = profile 1 2 then 3 else if x ∈ support then 1 else 0

/-- The control has weight two at every supported profile. -/
def controlWeight (_ : Fin 2 → ℝ) : ℝ := 2

/-- Coordinate factors for the independent table, before normalization on the support. -/
def controlFactor (j : Fin 2) (_ : ℝ) : ℝ := if j = 0 then 2 else 1

/-- The same interdependent valuation in both models. -/
def value (x : Fin 2 → ℝ) : ℝ := x 0 + x 1

private theorem support_sublattice : IsSublattice (↑support : Set (Fin 2 → ℝ)) := by
  constructor <;> intro x hx y hy
  all_goals
    rw [Finset.mem_coe, mem_support] at hx hy ⊢
    rcases hx with rfl | rfl | rfl | rfl <;>
      rcases hy with rfl | rfl | rfl | rfl <;>
      norm_num [profile_sup, profile_inf, max_def, min_def, profile_inj]

private theorem affiliated_nonneg (x : Fin 2 → ℝ) : 0 ≤ affiliatedWeight x := by
  classical
  unfold affiliatedWeight
  split
  · norm_num
  · split <;> norm_num

private theorem affiliated_off_support {x : Fin 2 → ℝ} (hx : x ∉ support) :
    affiliatedWeight x = 0 := by
  classical
  have hn : ¬ (x = profile 0 0 ∨ x = profile 1 2) := by
    rintro (rfl | rfl) <;> exact hx (by simp [mem_support])
  simp [affiliatedWeight, hn, hx]

private theorem affiliated_table : Affiliated affiliatedWeight := by
  classical
  intro x y
  by_cases hx : x ∈ support
  · by_cases hy : y ∈ support
    · rw [mem_support] at hx hy
      rcases hx with rfl | rfl | rfl | rfl <;>
        rcases hy with rfl | rfl | rfl | rfl <;>
        norm_num [profile_sup, profile_inf, max_def, min_def,
          affiliatedWeight, mem_support, profile_inj]
    · rw [affiliated_off_support hy, mul_zero]
      exact mul_nonneg (affiliated_nonneg _) (affiliated_nonneg _)
  · rw [affiliated_off_support hx, zero_mul]
    exact mul_nonneg (affiliated_nonneg _) (affiliated_nonneg _)

private theorem control_factors : Factors controlWeight controlFactor := by
  intro x
  norm_num [controlWeight, controlFactor, Fin.prod_univ_two]

private theorem value_monotone : Monotone value :=
  fun _ _ h ↦ add_le_add (h 0) (h 1)

private theorem value_nonnegative (x : Fin 2 → ℝ) (hx : x ∈ support) : 0 ≤ value x := by
  rw [mem_support] at hx
  rcases hx with rfl | rfl | rfl | rfl <;> norm_num [value]

private theorem affiliated_positive (x : Fin 2 → ℝ) (hx : x ∈ support) :
    0 < affiliatedWeight x := by
  classical
  unfold affiliatedWeight
  split <;> norm_num [hx]

private theorem own_slice : ownSignalSlice support 0 1 = {profile 1 0, profile 1 2} := by
  classical
  ext x
  simp only [mem_ownSignalSlice, mem_support, Finset.mem_insert, Finset.mem_singleton]
  constructor
  · rintro ⟨rfl | rfl | rfl | rfl, h⟩ <;> norm_num at h <;> norm_num
  · rintro (rfl | rfl) <;> simp

private theorem win_slice : winningSlice support 0 1 = {profile 1 0} := by
  classical
  ext x
  simp only [winningSlice, Finset.mem_filter, own_slice, Finset.mem_insert, Finset.mem_singleton]
  constructor
  · rintro ⟨rfl | rfl, h⟩
    · rfl
    · have h' := h (1 : Fin 2)
      norm_num at h'
  · rintro rfl
    exact ⟨Or.inl rfl, fun j ↦ by fin_cases j <;> norm_num [profile]⟩

/-- Unnormalized event mass. -/
def mass (w : (Fin 2 → ℝ) → ℝ) (s : Finset (Fin 2 → ℝ)) : ℝ := ∑ x ∈ s, w x

private theorem weak_comparison {w : (Fin 2 → ℝ) → ℝ} (hw : Affiliated w)
    (hp : ∀ x ∈ support, 0 < w x) :
    condExpWinningSlice w value support 0 1 ≤ condExpSlice w value support 0 1 := by
  apply condExpWinningSlice_le_condExpSlice_of_affiliated hw hp support_sublattice
    value_monotone value_nonnegative
  rw [win_slice]
  exact Finset.singleton_nonempty _

/-- The two finite laws, their positive conditioning masses, their conditional
means, the two library comparisons, and the strict comparison of the gaps. -/
theorem result :
    Affiliated affiliatedWeight ∧ Factors controlWeight controlFactor ∧
    mass affiliatedWeight (winningSlice support 0 1) = 1 ∧
    mass affiliatedWeight (ownSignalSlice support 0 1) = 4 ∧
    mass controlWeight (winningSlice support 0 1) = 2 ∧
    mass controlWeight (ownSignalSlice support 0 1) = 4 ∧
    condExpWinningSlice affiliatedWeight value support 0 1 = 1 ∧
    condExpSlice affiliatedWeight value support 0 1 = 5 / 2 ∧
    condExpWinningSlice controlWeight value support 0 1 = 1 ∧
    condExpSlice controlWeight value support 0 1 = 2 ∧
    condExpWinningSlice affiliatedWeight value support 0 1 ≤
      condExpSlice affiliatedWeight value support 0 1 ∧
    condExpWinningSlice controlWeight value support 0 1 ≤
      condExpSlice controlWeight value support 0 1 ∧
    0 < condExpSlice controlWeight value support 0 1 -
      condExpWinningSlice controlWeight value support 0 1 ∧
    condExpSlice controlWeight value support 0 1 - condExpWinningSlice controlWeight value support 0 1 <
      condExpSlice affiliatedWeight value support 0 1 -
        condExpWinningSlice affiliatedWeight value support 0 1 := by
  classical
  have hne : profile 1 0 ∉ ({profile 1 2} : Finset (Fin 2 → ℝ)) := by
    norm_num [profile_inj]
  have hamw : mass affiliatedWeight (winningSlice support 0 1) = 1 := by
    norm_num [mass, win_slice, affiliatedWeight, mem_support, profile_inj]
  have hamo : mass affiliatedWeight (ownSignalSlice support 0 1) = 4 := by
    norm_num [mass, own_slice, Finset.sum_insert hne, affiliatedWeight, mem_support, profile_inj]
  have hcmw : mass controlWeight (winningSlice support 0 1) = 2 := by
    norm_num [mass, win_slice, controlWeight]
  have hcmo : mass controlWeight (ownSignalSlice support 0 1) = 4 := by
    norm_num [mass, own_slice, Finset.sum_insert hne, controlWeight]
  have ho : (support.filter fun x ↦ x 0 = 1) = {profile 1 0, profile 1 2} := own_slice
  have haw : condExpWinningSlice affiliatedWeight value support 0 1 = 1 := by
    norm_num [condExpWinningSlice, condExpOn, win_slice, value, affiliatedWeight, mem_support,
      profile_inj]
  have hao : condExpSlice affiliatedWeight value support 0 1 = 5 / 2 := by
    norm_num [condExpSlice, condExpOn, ho, Finset.sum_insert hne, value, affiliatedWeight,
      mem_support, profile_inj]
  have hcw : condExpWinningSlice controlWeight value support 0 1 = 1 := by
    norm_num [condExpWinningSlice, condExpOn, win_slice, value, controlWeight]
  have hco : condExpSlice controlWeight value support 0 1 = 2 := by
    norm_num [condExpSlice, condExpOn, ho, Finset.sum_insert hne, value, controlWeight]
  refine ⟨affiliated_table, control_factors, hamw, hamo, hcmw, hcmo, haw, hao, hcw, hco,
    weak_comparison affiliated_table affiliated_positive,
    weak_comparison (factors_affiliated control_factors) (fun _ _ ↦ by norm_num [controlWeight]),
    ?_, ?_⟩
  · rw [hco, hcw]
    norm_num
  · rw [hco, hcw, hao, haw]
    norm_num

end
end EconSolveResearch
