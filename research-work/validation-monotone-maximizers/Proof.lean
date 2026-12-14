import MathEconLibExamples.ComparativeStatics.UniformPricing
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.NormNum

/-!
AI-assisted contribution. See REPORT.md for the economic assumptions and reproduction.
This certificate uses the pinned uniform-pricing objective on moving integer price grids.
-/

noncomputable section

namespace EconSolveResearch

open MathEconLib MathEconLib.Choice MathEconLib.Preferences
open MathEconLib.ComparativeStatics MathEconLib.ValueDistribution Set
open MathEconLibExamples.ComparativeStatics.UniformPricing

/-- The uniform pricing objective restricted to unit price ticks. -/
def gridValue (p : ℤ) (m : UniformMarket) : ℝ := m.objective (p : ℝ)

/-- All optimal ticks in the quoted interval, with both maximizing ticks retained in a tie. -/
def gridWinners (m : UniformMarket) (l h : ℤ) : Set ℤ :=
  ChoiceFunction.ofValue (gridValue · m) (Icc l h)

/-- Profit at a tick, including continuation value when no sale occurs and acquisition cost `c`. -/
def priceProfit (m : UniformMarket) (c : ℝ) (p : ℤ) : ℝ :=
  (uniformInterval m.a m.b m.a_lt_b).sellerProfit
    (SingleParameterProblem.postedPriceProblem m.a m.b (p : ℝ)) m.r c

private theorem profit_eq (m : UniformMarket) (c : ℝ) {l h : ℤ}
    (hl : m.a ≤ (l : ℝ)) (hh : (h : ℝ) ≤ m.b) :
    ChoiceFunction.ofValue (priceProfit m c) (Icc l h) = gridWinners m l h := by
  have feasible {p : ℤ} (hp : p ∈ Icc l h) : (p : ℝ) ∈ Icc m.a m.b := by
    obtain ⟨hlp, hph⟩ := hp
    have h₁ : (l : ℝ) ≤ (p : ℝ) := by exact_mod_cast hlp
    have h₂ : (p : ℝ) ≤ (h : ℝ) := by exact_mod_cast hph
    exact ⟨hl.trans h₁, h₂.trans hh⟩
  ext p
  unfold gridWinners
  simp only [ChoiceFunction.mem_ofValue, isMaxOn_iff]
  constructor
  · intro ⟨hp, hpmax⟩
    exact ⟨hp, fun q hq ↦
      (m.sellerProfit_le_sellerProfit_iff c (feasible hq) (feasible hp)).mp (hpmax q hq)⟩
  · intro ⟨hp, hpmax⟩
    exact ⟨hp, fun q hq ↦
      (m.sellerProfit_le_sellerProfit_iff c (feasible hq) (feasible hp)).mpr (hpmax q hq)⟩

private theorem grid_crossing :
    SingleCrossing fun m : UniformMarket ↦ Preference.ofUtility (gridValue · m) := by
  have increasingGain {p q : ℤ} {m n : UniformMarket} (hpq : p ≤ q) (hmn : m ≤ n) :
      gridValue q m - gridValue p m ≤ gridValue q n - gridValue p n := by
    obtain ⟨_, hb, hr⟩ := UniformMarket.le_def.mp hmn
    have hcast : (p : ℝ) ≤ (q : ℝ) := by exact_mod_cast hpq
    unfold gridValue
    rw [UniformMarket.objective_sub_objective, UniformMarket.objective_sub_objective]
    exact mul_le_mul_of_nonneg_left (by linarith) (sub_nonneg.mpr hcast)
  refine (singleCrossing_ofUtility_iff (f := gridValue)).mpr ⟨?_, ?_⟩
  · intro p q m n hp hmn h
    linarith [increasingGain hp hmn]
  · intro p q m n hp hmn h
    linarith [increasingGain hp hmn]

private theorem grid_order {m n : UniformMarket} {l h l' h' : ℤ}
    (hmn : m ≤ n) (hl : l ≤ l') (hh : h ≤ h') :
    StrongSetLE (gridWinners m l h) (gridWinners n l' h') :=
  strongSetLE_ofValue (f := gridValue) (fun _ ↦ quasisupermodular_of_linearOrder _)
    grid_crossing hmn (strongSetLE_Icc hl hh)

def market0 : UniformMarket := ⟨1, 8, 1, by norm_num⟩
def market1 : UniformMarket := ⟨2, 8, 1, by norm_num⟩
def market2 : UniformMarket := ⟨3, 9, 2, by norm_num⟩

private theorem winners_by_value {m : UniformMarket} {l h : ℤ} {w : Set ℤ} {v : ℝ}
    (hsub : w ⊆ Icc l h) (hn : w.Nonempty)
    (heval : ∀ p ∈ Icc l h, gridValue p m ≤ v ∧ (gridValue p m = v ↔ p ∈ w)) :
    gridWinners m l h = w := by
  ext p
  unfold gridWinners
  rw [ChoiceFunction.mem_ofValue, isMaxOn_iff]
  constructor
  · intro ⟨hp, hpmax⟩
    obtain ⟨q, hq⟩ := hn
    have hqs := hsub hq
    have hqeq := (heval q hqs).2.mpr hq
    have hle : gridValue q m ≤ gridValue p m := hpmax q hqs
    rw [hqeq] at hle
    exact (heval p hp).2.mp (le_antisymm (heval p hp).1 hle)
  · intro hp
    have hps := hsub hp
    have heq := (heval p hps).2.mpr hp
    refine ⟨hps, fun q hq ↦ ?_⟩
    show gridValue q m ≤ gridValue p m
    rw [heq]
    exact (heval q hq).1

private theorem winners0 : gridWinners market0 1 6 = {4, 5} := by
  apply winners_by_value (v := 12)
  · intro p hp
    simp only [mem_insert_iff, mem_singleton_iff] at hp
    change (1 : ℤ) ≤ p ∧ p ≤ 6
    omega
  · exact ⟨4, by simp⟩
  · intro p hp
    obtain ⟨ha, hb⟩ := hp
    have hs : p = 1 ∨ p = 2 ∨ p = 3 ∨ p = 4 ∨ p = 5 ∨ p = 6 := by omega
    rcases hs with rfl | rfl | rfl | rfl | rfl | rfl <;>
      norm_num [gridValue, UniformMarket.objective, market0, mem_insert_iff, mem_singleton_iff]

private theorem winners1 : gridWinners market1 2 7 = {4, 5} := by
  apply winners_by_value (v := 12)
  · intro p hp
    simp only [mem_insert_iff, mem_singleton_iff] at hp
    change (2 : ℤ) ≤ p ∧ p ≤ 7
    omega
  · exact ⟨4, by simp⟩
  · intro p hp
    obtain ⟨ha, hb⟩ := hp
    have hs : p = 2 ∨ p = 3 ∨ p = 4 ∨ p = 5 ∨ p = 6 ∨ p = 7 := by omega
    rcases hs with rfl | rfl | rfl | rfl | rfl | rfl <;>
      norm_num [gridValue, UniformMarket.objective, market1, mem_insert_iff, mem_singleton_iff]

private theorem winners2 : gridWinners market2 3 8 = {5, 6} := by
  apply winners_by_value (v := 12)
  · intro p hp
    simp only [mem_insert_iff, mem_singleton_iff] at hp
    change (3 : ℤ) ≤ p ∧ p ≤ 8
    omega
  · exact ⟨5, by simp⟩
  · intro p hp
    obtain ⟨ha, hb⟩ := hp
    have hs : p = 3 ∨ p = 4 ∨ p = 5 ∨ p = 6 ∨ p = 7 ∨ p = 8 := by omega
    rcases hs with rfl | rfl | rfl | rfl | rfl | rfl <;>
      norm_num [gridValue, UniformMarket.objective, market2, mem_insert_iff, mem_singleton_iff]

/-- Moving integer grids are strongly ordered in their full profit-maximizer sets when
markets and quote endpoints rise. Strong order is consistent with a downward optimal selection
in a tied market; the second change in this example rules out that selection reversal. -/
theorem result :
    (∀ (m n : UniformMarket) (c : ℝ) (l h l' h' : ℤ),
      m ≤ n → l ≤ l' → h ≤ h' →
      m.a ≤ (l : ℝ) → (h : ℝ) ≤ m.b → n.a ≤ (l' : ℝ) → (h' : ℝ) ≤ n.b →
      StrongSetLE (ChoiceFunction.ofValue (priceProfit m c) (Icc l h))
        (ChoiceFunction.ofValue (priceProfit n c) (Icc l' h'))) ∧
    gridWinners market0 1 6 = {4, 5} ∧
    gridWinners market1 2 7 = {4, 5} ∧
    gridWinners market2 3 8 = {5, 6} ∧
    (∃ p ∈ gridWinners market0 1 6, ∃ q ∈ gridWinners market1 2 7, q < p) ∧
    (∀ p ∈ gridWinners market1 2 7, ∀ q ∈ gridWinners market2 3 8, p ≤ q) := by
  refine ⟨?_, winners0, winners1, winners2, ?_, ?_⟩
  · intro m n c l h l' h' hmn hl hh hml hmh hnl hnh
    rw [profit_eq m c hml hmh, profit_eq n c hnl hnh]
    exact grid_order hmn hl hh
  · rw [winners0, winners1]
    exact ⟨5, by simp, 4, by simp, by norm_num⟩
  · rw [winners1, winners2]
    intro p hp q hq
    simp only [mem_insert_iff, mem_singleton_iff] at hp hq
    omega

end EconSolveResearch
