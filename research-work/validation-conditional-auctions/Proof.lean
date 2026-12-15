import MathEconLib.Auction.Typeclasses
import MathEconLib.Probability.FinDist.Measure
import Mathlib.Tactic.FinCases

/-! A two-bidder second-price auction with a one-parameter family of binary joint laws.
The report space is real; the true values are 0 and 1. Ties go to bidder 0. -/

noncomputable section
namespace EconSolveResearch
open MathEconLib MathEconLib.Probability MeasureTheory

abbrev State := Bool × Bool

def mass (q : ℝ) (z : State) : ℝ := if z.1 = z.2 then q else 1 / 2 - q

def joint (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) : FinDist State := by
  refine ⟨mass q, ?_, ?_⟩
  · intro z
    unfold mass
    split <;> linarith
  · simp [Fintype.sum_prod_type, mass]
    ring

@[simp] theorem joint_pmf (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (z : State) :
    (joint q h₀ h₁).pmf z = mass q z := rfl

@[simp] theorem joint_apply (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (z : State) :
    joint q h₀ h₁ z = mass q z := rfl

/-- Each true-type coordinate. -/
def label (i : Fin 2) (z : State) : Bool := if i = 0 then z.1 else z.2

def value (s : Bool) : ℝ := if s then 1 else 0

def rules : Mechanism (Fin 2) (fun _ => ℝ) (Fin 2 → ℝ) where
  outcome b i := if b 1 ≤ b 0 then (if i = 0 then 1 else 0) else (if i = 0 then 0 else 1)
  transfer i b := if b 1 ≤ b 0 then (if i = 0 then -(b 1) else 0)
                  else (if i = 0 then 0 else -(b 0))

/-- Seller receipts on each of the four report profiles; revenues are payments, not transfers. -/
theorem payment_table :
    (rules.payment 0 (fun i => value (label i (false, false))),
      rules.payment 1 (fun i => value (label i (false, false)))) = (0, 0) ∧
    (rules.payment 0 (fun i => value (label i (false, true))),
      rules.payment 1 (fun i => value (label i (false, true)))) = (0, 0) ∧
    (rules.payment 0 (fun i => value (label i (true, false))),
      rules.payment 1 (fun i => value (label i (true, false)))) = (0, 0) ∧
    (rules.payment 0 (fun i => value (label i (true, true))),
      rules.payment 1 (fun i => value (label i (true, true)))) = (1, 0) := by
  norm_num [rules, Mechanism.payment, label, value]

@[instance_reducible] def stateSpace (d : FinDist State) : MeasureSpace State :=
  letI : MeasurableSpace State := ⊤
  { toMeasurableSpace := ⊤, volume := d.toMeasure }

theorem probability (d : FinDist State) :
    @IsProbabilityMeasure State (stateSpace d).toMeasurableSpace (stateSpace d).volume := by
  let _ : MeasurableSpace State := ⊤
  exact inferInstanceAs (IsProbabilityMeasure d.toMeasure)

def auction (d : FinDist State) : @Auction State (stateSpace d) (probability d) 2 := by
  letI := stateSpace d
  letI := probability d
  exact
    { rules := rules
      outcome_measurable := fun i => by
        change Measurable (fun b : Fin 2 → ℝ => if b 1 ≤ b 0 then
          (if i = 0 then (1 : ℝ) else 0) else (if i = 0 then 0 else 1))
        exact Measurable.ite (measurableSet_le (measurable_pi_apply 1) (measurable_pi_apply 0))
          measurable_const measurable_const
      θmin := fun _ => 0
      θmax := fun _ => 1
      θ := fun i z => value (label i z)
      θ_measurable := fun _ _ _ => trivial }

/-- Use the upstream ex-ante revenue function with the chosen joint law. -/
def expected (d : FinDist State) : ℝ :=
  letI := stateSpace d
  letI := probability d
  (auction d).expectedRevenue

theorem expected_joint (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) :
    expected (joint q h₀ h₁) = q := by
  let _ : MeasurableSpace State := ⊤
  let _ : MeasurableSingletonClass State := ⟨fun _ => trivial⟩
  change (∫ z, rules.revenue (fun i => value (label i z)) ∂(joint q h₀ h₁).toMeasure) = q
  rw [← FinDist.expect_eq_integral]
  norm_num [FinDist.expect, Fintype.sum_prod_type, Fintype.sum_bool, mass, smul_eq_mul,
    Mechanism.revenue_eq_sum_payment, Fin.sum_univ_two, Mechanism.payment, rules, label, value]

def typeEvent (i : Fin 2) (s : Bool) : Set State := {z | label i z = s}
instance (i : Fin 2) (s : Bool) : DecidablePred (· ∈ typeEvent i s) :=
  fun z => inferInstanceAs (Decidable (label i z = s))

/-- Each label of either bidder has probability one half for the entire family. -/
theorem fair_marginals (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (i : Fin 2) (s : Bool) :
    (joint q h₀ h₁).probEvent (typeEvent i s) = 1 / 2 := by
  fin_cases i <;> cases s <;>
    norm_num [FinDist.probEvent_eq_sum_ite, Fintype.sum_prod_type, Fintype.sum_bool, mass,
      typeEvent, label]

/-- At q = 1/4 the mass of each profile is the product of its marginal masses. -/
theorem product_control (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (s t : Bool) :
    (joint (1/4) (by norm_num) (by norm_num)).pmf (s, t) =
      (joint q h₀ h₁).probEvent (typeEvent 0 s) *
      (joint q h₀ h₁).probEvent (typeEvent 1 t) := by
  rw [fair_marginals, fair_marginals]
  cases s <;> cases t <;> norm_num [mass]

theorem ownMassPos (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (i : Fin 2) (s : Bool) :
    0 < (joint q h₀ h₁).probEvent (typeEvent i s) := by
  rw [fair_marginals]; norm_num

/-- Posterior on states, normalized on the bidder's actual true type (not the report). -/
def posterior (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (i : Fin 2) (s : Bool) : FinDist State :=
  (joint q h₀ h₁).conditionalOn (typeEvent i s) (ownMassPos q h₀ h₁ i s)

/-- The probability under that posterior that the opponent's type matches one's true type. -/
theorem posterior_match (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (i : Fin 2) (s : Bool) :
    (posterior q h₀ h₁ i s).probEvent (typeEvent (1-i) s) = 2*q := by
  classical
  unfold posterior
  rw [FinDist.probEvent_conditionalOn, fair_marginals]
  fin_cases i <;> cases s <;>
    norm_num [FinDist.probEvent_eq_sum_ite, Fintype.sum_prod_type, Fintype.sum_bool, mass,
      typeEvent, label] <;> ring

/-- Quasilinear payoff at own true value `t`, own report `r`, and rival report `b`. -/
def payoff (i : Fin 2) (t r b : ℝ) : ℝ :=
  let reports : Fin 2 → ℝ := fun j => if j = i then r else b
  t * rules.outcome reports i - rules.payment i reports

/-- State-by-state truthfulness for every real report, including at the two possible ties. -/
theorem truthful_payoff (i : Fin 2) (t r b : ℝ) : payoff i t r b ≤ payoff i t t b := by
  fin_cases i <;> simp [payoff, rules, Mechanism.payment] <;>
    split_ifs <;> simp_all <;> linarith

def interim (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (i : Fin 2) (s : Bool) (r : ℝ) : ℝ :=
  (posterior q h₀ h₁ i s).expect (fun z => payoff i (value s) r (value (label (1-i) z)))

/-- Compare a deviation to truth using the same posterior and true value on both sides. -/
theorem fixed_belief_ic (q : ℝ) (h₀ : 0 ≤ q) (h₁ : q ≤ 1 / 2) (i : Fin 2) (s : Bool) (r : ℝ) :
    interim q h₀ h₁ i s r ≤ interim q h₀ h₁ i s (value s) := by
  exact FinDist.expect_mono _ _ _ (fun _ => truthful_payoff i _ _ _)

/-- The same auction earns different expected receipts across three laws with the same marginals. -/
theorem result :
    (∀ q h₀ h₁, expected (joint q h₀ h₁) = q) ∧
    expected (joint (3/8) (by norm_num) (by norm_num)) = 3/8 ∧
    expected (joint (1/4) (by norm_num) (by norm_num)) = 1/4 ∧
    expected (joint (1/8) (by norm_num) (by norm_num)) = 1/8 ∧
    (∀ q h₀ h₁ i s, (joint q h₀ h₁).probEvent (typeEvent i s) = 1/2) ∧
    (∀ q h₀ h₁ s t,
      (joint (1/4) (by norm_num) (by norm_num)).pmf (s, t) =
        (joint q h₀ h₁).probEvent (typeEvent 0 s) * (joint q h₀ h₁).probEvent (typeEvent 1 t)) ∧
    (∀ q h₀ h₁ i s, (posterior q h₀ h₁ i s).probEvent (typeEvent (1-i) s) = 2*q) ∧
    (∀ q h₀ h₁ i s r, interim q h₀ h₁ i s r ≤ interim q h₀ h₁ i s (value s)) :=
  ⟨expected_joint, expected_joint .., expected_joint .., expected_joint .., fair_marginals,
    product_control, posterior_match, fixed_belief_ic⟩

end EconSolveResearch
