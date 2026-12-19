/-
Checked against MathEconLib c38cf7b41f22dac9a71272b2671ffc1fe923d284 (Lean 4.36.0,
Mathlib v4.36.0) with `lake env lean`. Axioms: propext, Classical.choice, Quot.sound.
-/
import MathEconLib.ForMathlib.FinsetUpdate
import MathEconLib.Competition.Cournot.Linear
import Mathlib.Tactic

namespace EconSolveResearch

open Finset

/-- Additive aggregate `A(s) = ∑ⱼ hⱼ(sⱼ)` of player contributions
(issue #193, milestone 3). -/
def aggregate {ι : Type*} [Fintype ι] {A : ι → Type*} {M : Type*} [AddCommMonoid M]
    (h : ∀ i, A i → M) (s : ∀ i, A i) : M :=
  ∑ j, h j (s j)

/-- The shared deviation formula, subtraction-free:
`A(s[i ← a]) = hᵢ(a) + ∑_{j ≠ i} hⱼ(sⱼ)`. It is `Finset.sum_update_univ`
(already in `MathEconLib.ForMathlib.FinsetUpdate`) after `Function.apply_update`. -/
theorem aggregate_update {ι : Type*} [Fintype ι] [DecidableEq ι] {A : ι → Type*} {M : Type*}
    [AddCommMonoid M] (h : ∀ i, A i → M) (s : ∀ i, A i) (i : ι) (a : A i) :
    aggregate h (Function.update s i a) = h i a + ∑ j ∈ univ.erase i, h j (s j) := by
  unfold aggregate
  rw [show (fun j => h j (Function.update s i a j)) =
      Function.update (fun j => h j (s j)) i (h i a) from
    funext (Function.apply_update h s i a)]
  exact Finset.sum_update_univ _ i _

/-- Linear Cournot profit is an aggregative payoff with identity contributions. -/
theorem cournot_profit_eq_aggregative {n : ℕ} (a b k : ℝ) (i : Fin n) (q : Fin n → ℝ) :
    MathEconLib.Competition.Cournot.profit a b k i q =
      q i * (a - b * aggregate (fun _ => id) q - k) := rfl

/-- Public-goods payoff `uᵢ(x) = ∑ⱼ xⱼ − xᵢ²` (issue #193, milestone 5). -/
def publicGoodPayoff {n : ℕ} (i : Fin n) (x : Fin n → ℝ) : ℝ :=
  aggregate (fun _ => id) x - x i ^ 2

/-- Both payoffs after a unilateral deviation, through the one shared aggregate formula.
In Cournot the deviation moves the aggregate, hence the price; in the public-goods
game it moves the aggregate too, but the opponents' total enters additively. -/
theorem result {n : ℕ} (i : Fin n) (x : ℝ) (q : Fin n → ℝ) (a b k : ℝ) :
    MathEconLib.Competition.Cournot.profit a b k i (Function.update q i x) =
        x * (a - b * (x + ∑ j ∈ univ.erase i, q j) - k) ∧
      publicGoodPayoff i (Function.update q i x) =
        (x + ∑ j ∈ univ.erase i, q j) - x ^ 2 := by
  have hA := aggregate_update (fun _ : Fin n => (id : ℝ → ℝ)) q i x
  simp only [id] at hA
  refine ⟨?_, ?_⟩
  · rw [cournot_profit_eq_aggregative, Function.update_self]
    simp only [aggregate, id] at hA ⊢
    rw [hA]
  · simp only [publicGoodPayoff, aggregate, id, Function.update_self] at hA ⊢
    rw [hA]

end EconSolveResearch
