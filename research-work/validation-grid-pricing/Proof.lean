import MathEconLib.ValueDistribution.UniformPricingGrid
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.NormNum

/-!
AI-assisted contribution. This example applies the pinned Lipschitz certificate and checks
its comparison with the attained loss on a particular nonuniform feasible quote grid.
-/

noncomputable section

namespace EconSolveResearch

open MathEconLib MathEconLib.ValueDistribution Set SingleParameterProblem
open scoped NNReal

/-- A seller with continuation value 3 and acquisition cost 1/2 faces uniform values on [2,8]. -/
def gridProfit (p : ℝ) : ℝ :=
  (uniformInterval 2 8 (by norm_num)).sellerProfit (postedPriceProblem 2 8 p) 3 (1/2)

/-- A finite nonuniform grid that contains both endpoints. -/
def quotes : Set ℝ := {2, 3, 19/4, 6, 8}

private theorem price_formula {p : ℝ} (hp : p ∈ Icc (2 : ℝ) 8) :
    gridProfit p = 5/2 + (p - 3) * (8 - p) / 6 := by
  rw [gridProfit, sellerProfit_uniformInterval 2 8 (by norm_num) p 3 (1/2) hp]
  ring

private theorem quotes_subset : quotes ⊆ Icc (2 : ℝ) 8 := by
  rintro p (rfl | rfl | rfl | rfl | rfl) <;> constructor <;> norm_num

private theorem cover_at_one : Metric.IsCover (1 : ℝ≥0) (Icc (2 : ℝ) 8) quotes := by
  refine Metric.isCover_iff_subset_iUnion_closedBall.mpr fun p hp ↦ ?_
  simp only [mem_iUnion, Metric.mem_closedBall, Real.dist_eq, exists_prop, NNReal.coe_one]
  obtain ⟨hl, hh⟩ := hp
  by_cases ha : p ≤ 3
  · exact ⟨2, by simp [quotes], by rw [abs_le]; constructor <;> linarith⟩
  by_cases hb : p ≤ 4
  · exact ⟨3, by simp [quotes], by rw [abs_le]; constructor <;> linarith⟩
  by_cases hc : p ≤ 23/4
  · exact ⟨19/4, by simp [quotes], by rw [abs_le]; constructor <;> linarith⟩
  by_cases hd : p ≤ 7
  · exact ⟨6, by simp [quotes], by rw [abs_le]; constructor <;> linarith⟩
  · exact ⟨8, by simp [quotes], by rw [abs_le]; constructor <;> linarith⟩

private theorem midpoint_far {q : ℝ} (hq : q ∈ quotes) : 1 ≤ dist (7 : ℝ) q := by
  rcases hq with rfl | rfl | rfl | rfl | rfl <;> norm_num [Real.dist_eq]

private theorem cover_lower_bound (δ : ℝ≥0) (h : Metric.IsCover δ (Icc (2 : ℝ) 8) quotes) :
    (1 : ℝ≥0) ≤ δ := by
  have h₇ : (7 : ℝ) ∈ Icc (2 : ℝ) 8 := by constructor <;> norm_num
  obtain ⟨q, hq, hd⟩ : ∃ q ∈ quotes, dist (7 : ℝ) q ≤ (δ : ℝ) := by
    simpa using h.subset_iUnion_closedBall h₇
  exact_mod_cast (midpoint_far hq).trans hd

private theorem profit_six : gridProfit 6 = 7/2 := by
  rw [price_formula (by constructor <;> norm_num : (6 : ℝ) ∈ Icc (2 : ℝ) 8)]
  norm_num

private theorem optimum_price : uniformOptimalPrice 2 8 3 = 11/2 := by
  rw [uniformOptimalPrice_eq_peak 2 8 3 (by constructor <;> norm_num)]
  norm_num

private theorem profit_peak : gridProfit (11/2) = 85/24 := by
  rw [price_formula (by constructor <;> norm_num : (11/2 : ℝ) ∈ Icc (2 : ℝ) 8)]
  norm_num

private theorem quote_comparison {q : ℝ} (hq : q ∈ quotes) :
    gridProfit q ≤ gridProfit 6 ∧ (gridProfit q = gridProfit 6 ↔ q = 6) := by
  have hq' := quotes_subset hq
  rw [price_formula hq', profit_six]
  rcases hq with rfl | rfl | rfl | rfl | rfl <;> norm_num

private theorem max_grid : IsMaxOn gridProfit quotes 6 := fun _ hq ↦ (quote_comparison hq).1

private theorem max_continuum : IsMaxOn gridProfit (Icc (2 : ℝ) 8) (11/2) := by
  have h := isMaxOn_sellerProfit_uniformInterval 2 8 (by norm_num) 3 (1/2)
  rw [optimum_price] at h
  exact h

private theorem library_bound : gridProfit (11/2) - gridProfit 6 ∈ Icc (0 : ℝ) (7/6) := by
  have cert := sellerProfit_uniformOptimalPrice_sub_mem_of_isCover 2 8 (by norm_num) 3 (1/2)
    cover_at_one quotes_subset (by simp [quotes] : (6 : ℝ) ∈ quotes) max_grid
  have hL : (uniformProfitLipschitzConst 2 8 3 : ℝ) = 7/6 := by
    rw [coe_uniformProfitLipschitzConst 2 8 3 (by norm_num)]
    norm_num
  simpa [gridProfit, optimum_price, hL] using cert

/-- Exact radius, attained continuous and grid optima, loss and pinned Lipschitz bound. -/
theorem result :
    quotes.Finite ∧ quotes ⊆ Icc (2 : ℝ) 8 ∧ (2 : ℝ) ∈ quotes ∧ (8 : ℝ) ∈ quotes ∧
    Metric.IsCover (1 : ℝ≥0) (Icc (2 : ℝ) 8) quotes ∧
    (∀ δ : ℝ≥0, Metric.IsCover δ (Icc (2 : ℝ) 8) quotes → (1 : ℝ≥0) ≤ δ) ∧
    IsMaxOn gridProfit (Icc (2 : ℝ) 8) (11/2) ∧ gridProfit (11/2) = 85/24 ∧
    (6 : ℝ) ∈ quotes ∧ IsMaxOn gridProfit quotes 6 ∧ gridProfit 6 = 7/2 ∧
    (∀ q ∈ quotes, gridProfit q = gridProfit 6 → q = 6) ∧
    gridProfit (11/2) - gridProfit 6 = 1/24 ∧
    gridProfit (11/2) - gridProfit 6 ∈ Icc (0 : ℝ) (7/6) := by
  refine ⟨by simp [quotes], quotes_subset, by simp [quotes], by simp [quotes],
    cover_at_one, cover_lower_bound, max_continuum, profit_peak, by simp [quotes], max_grid,
    profit_six, fun _ hq ↦ (quote_comparison hq).2.mp, ?_, library_bound⟩
  rw [profit_peak, profit_six]
  norm_num

end EconSolveResearch
