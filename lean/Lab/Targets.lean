import MathEconLib.SingleParameter.Basic
import MathEconLib.Competition.Cournot.Linear
import Mathlib.Tactic

/-!
# Independent AI lab targets

These definitions state downstream exercises. A submitted theorem must inhabit the
selected proposition. Merely importing this file supplies no proof of a target.
-/

namespace Lab.Targets

/-- Unscored exercise for checking the Lean pipeline on every trusted build. -/
def smoke : Prop := ∀ (price fee : ℝ), price + fee - fee = price

/-- Unscored test proposition with a counterexample at zero. -/
def smokeFalse : Prop := ∀ n : Nat, n < n

/-- MEL-001. Fixed-bid payoff sensitivity. -/
def mel001 : Prop :=
  ∀ (A : Type) (P : MathEconLib.SingleParameterProblem A) (a : A) (v d : ℝ),
    P.payoff (v + d) a - P.payoff v a = d * P.allocation a

/-- MEL-002. Allocation ties and cheaper reports. -/
def mel002 : Prop :=
  ∀ (A : Type) (P : MathEconLib.SingleParameterProblem A) (a b : A) (v : ℝ),
    P.allocation a = P.allocation b → P.payment a ≤ P.payment b →
    P.payoff v b ≤ P.payoff v a

/-- MEL-003. The value of a Cournot cost cut. -/
def mel003 : Prop :=
  ∀ (a k d : ℝ),
    MathEconLib.Competition.Cournot.symmetricQuantity 2 a 2 (k - d) -
    MathEconLib.Competition.Cournot.symmetricQuantity 2 a 2 k = d / 6

/-- MEL-004. A deviation from symmetric output. -/
def mel004 : Prop :=
  ∀ (x : ℝ),
    let q := MathEconLib.Competition.Cournot.symmetricQuantity 2 15 2 3
    q * (15 - 2 * (q + q) - 3) - x * (15 - 2 * (x + q) - 3) =
      2 * (x - q) ^ 2

/-- MEL-005. Discounting a temporary loss. -/
def mel005 : Prop :=
  ∀ (c f β L : ℝ), 0 ≤ β → β ≤ 1 → 0 ≤ L →
    0 ≤ (c + β * f) - (c + β * (f - L)) ∧
    (c + β * f) - (c + β * (f - L)) ≤ L

/-- MEL-006. Break-even investment. -/
def mel006 : Prop :=
  ∀ (K δ I : ℝ), (1 - δ) * K + I = K ↔ I = δ * K

/-- MEL-007. A first difference removes fixed effects. -/
def mel007 : Prop :=
  ∀ (a b x₀ x₁ e₀ e₁ y₀ y₁ : ℝ),
    y₀ = a + b * x₀ + e₀ → y₁ = a + b * x₁ + e₁ →
    y₁ - y₀ = b * (x₁ - x₀) + (e₁ - e₀)

/-- MEL-008. Bounded error in a treatment contrast. -/
def mel008 : Prop :=
  ∀ (t c tHat cHat ε : ℝ),
    t - ε ≤ tHat → tHat ≤ t + ε → c - ε ≤ cHat → cHat ≤ c + ε →
    (t - c) - 2 * ε ≤ tHat - cHat ∧ tHat - cHat ≤ (t - c) + 2 * ε

end Lab.Targets
