import MathEconLib.Auction.PaymentUniqueness
import Mathlib.MeasureTheory.Constructions.UnitInterval
import Mathlib.MeasureTheory.Integral.Pi

/-! AI-assisted downstream application for EconSolve `validation-ipv-revenue`.
The model has two independently uniform private values and two feasible, symmetric
half-share sale formats. The Boolean flag selects fixed or opponent-dependent pricing.
-/

noncomputable section

namespace EconSolveResearch

open MathEconLib MeasureTheory ProbabilityTheory Set
open MathEconLib.GameTheory.BayesianPrior MathEconLib.Mechanism.Auctions

abbrev State := Fin 2 → unitInterval

local instance : MeasureSpace State where
  toMeasurableSpace := inferInstance
  volume := Measure.pi (fun _ : Fin 2 ↦ (volume : Measure unitInterval))

local instance : IsProbabilityMeasure (volume : Measure State) :=
  inferInstanceAs (IsProbabilityMeasure (Measure.pi (fun _ : Fin 2 ↦
    (volume : Measure unitInterval))))

abbrev θ (i : Fin 2) (ω : State) : ℝ := (ω i).val

private lemma θ_meas (i : Fin 2) : Measurable (θ i) :=
  measurable_subtype_coe.comp (measurable_pi_apply i)

private lemma θ_map (i : Fin 2) : Measure.map (θ i) volume =
    (volume : Measure ℝ).restrict (Icc 0 1) := by
  change Measure.map (Subtype.val ∘ Function.eval i)
    (Measure.pi (fun _ : Fin 2 ↦ (volume : Measure unitInterval))) = _
  rw [← Measure.map_map measurable_subtype_coe (measurable_pi_apply i), Measure.pi_map_eval]
  simpa using unitInterval.measurePreserving_coe.map_eq

private def other (i : Fin 2) : Fin 2 := if i = 0 then 1 else 0

private lemma other_ne (i : Fin 2) : other i ≠ i := by
  by_cases h : i = 0
  · simp [other, h]
  · simpa [other, h] using Ne.symm h

/-- A threshold rule on all real reports. -/
def step (high low r : ℝ) : ℝ := if 1 / 2 ≤ r then high else low

private lemma measurable_cut {X : Type*} [MeasurableSpace X] {f : X → ℝ}
    (hf : Measurable f) : MeasurableSet {x | 1 / 2 ≤ f x} :=
  measurableSet_le measurable_const hf

private lemma step_meas (a b : ℝ) : Measurable (step a b) :=
  Measurable.ite (measurable_cut measurable_id) measurable_const measurable_const

private lemma integrable_cut {X : Type*} [MeasurableSpace X] {μ : Measure X}
    {f g h : X → ℝ} (hf : Measurable f) (hg : Integrable g μ) (hh : Integrable h μ) :
    Integrable (fun x ↦ if 1 / 2 ≤ f x then g x else h x) μ :=
  Integrable.piecewise (s := {x | 1 / 2 ≤ f x}) (measurable_cut hf).nullMeasurableSet
    hg.integrableOn hh.integrableOn

private lemma step_integrable {X : Type*} [MeasurableSpace X] {μ : Measure X}
    [IsFiniteMeasure μ] {f : X → ℝ} (hf : Measurable f) (a b : ℝ) :
    Integrable (fun x ↦ step a b (f x)) μ :=
  integrable_cut hf (integrable_const a) (integrable_const b)

private lemma uniform_step (a b : ℝ) (i : Fin 2) :
    (∫ ω : State, step a b (θ i ω)) = (a + b) / 2 := by
  change (∫ ω : State, step a b ((ω i).val)
    ∂Measure.pi (fun _ : Fin 2 ↦ (volume : Measure unitInterval))) = _
  rw [integral_comp_eval (μ := fun _ : Fin 2 ↦ (volume : Measure unitInterval)) (i := i)
    (f := fun x : unitInterval ↦ step a b x.val)
    ((step_meas a b).comp measurable_subtype_coe).aestronglyMeasurable]
  let mid : unitInterval := ⟨1 / 2, by constructor <;> norm_num⟩
  have h : (fun x : unitInterval ↦ step a b x.val) =
      fun x ↦ (Ici mid).indicator (fun _ ↦ a - b) x + b := by
    funext x
    by_cases hx : x ∈ Ici mid
    · rw [indicator_of_mem hx, step, ite_eq_left (show (1 / 2 : ℝ) ≤ x.val from hx)]
      ring
    · rw [indicator_of_notMem hx, step, ite_eq_right (show ¬ (1 / 2 : ℝ) ≤ x.val from hx)]
      ring
  rw [h, integral_add ((integrable_const _).indicator measurableSet_Ici) (integrable_const _),
    integral_indicator_const _ measurableSet_Ici, integral_const]
  norm_num [Measure.real, mid, smul_eq_mul]
  ring

/-- In the variable-price format, the charge to an accepting bidder is `3/8` or `1/8`,
depending on the other report; the fixed-price format charges `1/4`. -/
def price (variablePrice : Bool) (opponentReport : ℝ) : ℝ :=
  if variablePrice then step (3 / 8) (1 / 8) opponentReport else 1 / 4

/-- `c` is charged to each bidder regardless of reports, including when no share is sold. -/
def auction (variablePrice : Bool) (c : ℝ) : Auction State 2 where
  rules.outcome b i := step (1 / 2) 0 (b i)
  rules.transfer i b := -((if 1 / 2 ≤ b i then price variablePrice (b (other i)) else 0) + c)
  outcome_measurable i := (step_meas _ _).comp (measurable_pi_apply i)
  θmin _ := 0
  θmax _ := 1
  θ := θ
  θ_measurable := θ_meas

instance symmetric (v : Bool) (c : ℝ) : (auction v c).IsSymmetricIPV where
  θ_indep := iIndepFun_pi (fun _ ↦ (measurable_subtype_coe :
    Measurable (Subtype.val : unitInterval → ℝ)).aemeasurable)
  θ_identical i j := ⟨(θ_meas i).aemeasurable, (θ_meas j).aemeasurable,
    (θ_map i).trans (θ_map j).symm⟩
  θmin_eq _ := rfl
  θmax_eq _ := rfl
  θ_in i ω := (ω i).property
  θ_hasPDF i := by
    refine ⟨(θ_meas i).aemeasurable, ?_, ?_⟩
    · change (Measure.map (θ i) volume).HaveLebesgueDecomposition (volume : Measure ℝ)
      rw [θ_map]
      infer_instance
    · change Measure.map (θ i) volume ≪ (volume : Measure ℝ)
      rw [θ_map]
      exact Measure.absolutelyContinuous_of_le Measure.restrict_le_self
  θ_noAtoms i := by
    change NullSingletonClass (Measure.map (θ i) volume)
    rw [θ_map]
    infer_instance

private lemma allocation_bounds (v : Bool) (c : ℝ) :
    IsUnitIntervalAllocation (auction v c).rules (fun o i ↦ o i) := by
  intro i b
  change step (1 / 2) 0 (b i) ∈ Icc 0 1
  unfold step
  split_ifs <;> norm_num

/-- There is at most one unit allocated at every report profile. -/
theorem feasible (v : Bool) (c : ℝ) (b : Fin 2 → ℝ) :
    (∑ i, (auction v c).rules.outcome b i) ≤ 1 := by
  rw [Fin.sum_univ_two]
  change step (1 / 2) 0 (b 0) + step (1 / 2) 0 (b 1) ≤ 1
  unfold step
  split_ifs <;> norm_num

lemma q_interim (v : Bool) (c : ℝ) (i : Fin 2) (r : ℝ) :
    (auction v c).q i r = step (1 / 2) 0 r := by
  simp [Auction.q, Auction.q_strat, auction]

private lemma expected_price (v : Bool) (i : Fin 2) :
    (∫ ω : State, price v (θ i ω)) = 1 / 4 := by
  cases v
  · simp [price]
  · rw [show (fun ω : State ↦ price true (θ i ω)) =
      (fun ω ↦ step (3 / 8) (1 / 8) (θ i ω)) from rfl, uniform_step]
    norm_num

private lemma price_integrable {X : Type*} [MeasurableSpace X] {μ : Measure X}
    [IsFiniteMeasure μ] {f : X → ℝ} (hf : Measurable f) (v : Bool) :
    Integrable (fun x ↦ price v (f x)) μ := by
  cases v
  · exact integrable_const _
  · exact step_integrable hf _ _

lemma p_interim (v : Bool) (c : ℝ) (i : Fin 2) (r : ℝ) :
    (auction v c).p i r = step (1 / 4) 0 r + c := by
  simp only [Auction.p, Auction.p_strat, auction, id_eq, Mechanism.payment, neg_neg,
    Function.update_self, Function.update_of_ne (other_ne i)]
  by_cases h : (1 / 2 : ℝ) ≤ r
  · simp only [h, ite_true, step]
    rw [integral_add (price_integrable (θ_meas (other i)) v) (integrable_const _), expected_price]
    simp
  · simp only [h, ite_false, zero_add, step]
    simp

set_option maxHeartbeats 1500000 in
instance truthful (v : Bool) (c : ℝ) : Auction.IPV.BIC (auction v c) := by
  apply (Auction.IPV.bic_iff_marginal (auction v c) (allocation_bounds v c) ?_).mpr
  · intro i s _ r _
    simp only [Auction.U, q_interim, p_interim, step]
    split_ifs <;> linarith
  · intro i s _ r _
    have hm : Measurable (fun x : OpponentProfile (fun _ : Fin 2 ↦ ℝ) i ↦
      x ⟨other i, other_ne i⟩) := measurable_pi_apply _
    let μ := (auction v c).independentBeliefs.opponents i s
    change Integrable (fun (o : OpponentProfile (fun _ : Fin 2 ↦ ℝ) i) ↦ (insert i s o i) *
      step (1 / 2) 0 (Function.update (insert i s o) i r i) +
      -((if 1 / 2 ≤ Function.update (insert i s o) i r i then
        price v (Function.update (insert i s o) i r (other i)) else 0) + c)) μ
    simp only [insert_self, Function.update_self, Function.update_of_ne (other_ne i),
      insert_of_ne _ _ _ (other_ne i)]
    by_cases h : (1 / 2 : ℝ) ≤ r
    · simp only [step, h, ite_true]
      exact (integrable_const (s * (1 / 2 : ℝ))).add
        (((price_integrable (μ := μ) hm v).add (integrable_const c)).neg)
    · simp only [step, h, ite_false, mul_zero, zero_add]
      exact integrable_const (-c)

lemma lowest_utility (v : Bool) (c : ℝ) (i : Fin 2) :
    (auction v c).U i (auction v c).lowestType = -c := by
  change (0 : ℝ) * (auction v c).q i 0 - (auction v c).p i 0 = -c
  rw [p_interim]
  norm_num [step]

instance normalized (v : Bool) : (auction v 0).HasZeroLowestTypeUtility where
  zeroLowestTypeUtility i := by simpa using lowest_utility v 0 i

theorem normalized_iff (v : Bool) (c : ℝ) :
    (auction v c).HasZeroLowestTypeUtility ↔ c = 0 := by
  constructor
  · intro h
    have hz := h.zeroLowestTypeUtility 0
    rw [lowest_utility] at hz
    linarith
  · rintro rfl
    infer_instance

private lemma interim_meas (v : Bool) (c : ℝ) (i : Fin 2) :
    Measurable ((auction v c).p i) := by
  rw [show (auction v c).p i = (fun r ↦ step (1 / 4) 0 r + c) from funext (p_interim v c i)]
  exact (step_meas (1 / 4) 0).add_const c

private lemma charge_meas (v : Bool) (c : ℝ) (i : Fin 2) :
    Measurable ((auction v c).rules.payment i) := by
  have hm : Measurable (fun b : Fin 2 → ℝ ↦ price v (b (other i))) := by
    cases v
    · exact measurable_const
    · exact (step_meas _ _).comp (measurable_pi_apply _)
  change Measurable (fun b : Fin 2 → ℝ ↦
    -(-((if 1 / 2 ≤ b i then price v (b (other i)) else 0) + c)))
  simp only [neg_neg]
  exact (Measurable.ite (measurable_cut (measurable_pi_apply i)) hm measurable_const).add_const c

private lemma charge_int (v : Bool) (c : ℝ) (i : Fin 2) :
    Integrable (fun ω ↦ (auction v c).rules.payment i ((auction v c).θ · ω)) volume := by
  change Integrable (fun ω : State ↦
    -(-((if 1 / 2 ≤ θ i ω then price v (θ (other i) ω) else 0) + c))) volume
  simp only [neg_neg]
  exact (integrable_cut (μ := (volume : Measure State)) (θ_meas i)
    (price_integrable (θ_meas (other i)) v) (integrable_const (0 : ℝ))).add (integrable_const c)

/-- Direct application of the public normalized interim payment equality. -/
theorem same_payment (i : Fin 2) {r : ℝ} (hr : r ∈ Icc (0 : ℝ) 1) :
    (auction false 0).p i r = (auction true 0).p i r :=
  (auction false 0).payment_determined_by_allocation (auction true 0) i
    (allocation_bounds false 0) (allocation_bounds true 0) rfl rfl rfl hr

/-- Actual receipts, using the joint-to-interim bridge before evaluating the uniform integrals. -/
theorem revenue (v : Bool) (c : ℝ) : (auction v c).expectedRevenue = 1 / 4 + 2 * c := by
  rw [(auction v c).expectedRevenue_eq_sum_integral_p (charge_meas v c) (charge_int v c)]
  have hp (i : Fin 2) : (∫ ω : State, (auction v c).p i (θ i ω)) = 1 / 8 + c := by
    simp only [p_interim]
    rw [integral_add (step_integrable (θ_meas i) _ _) (integrable_const _), uniform_step]
    norm_num
  change (∑ i, ∫ ω : State, (auction v c).p i (θ i ω)) = _
  simp_rw [hp, Fin.sum_univ_two]
  ring

/-- Equal realized expected revenue follows by evaluating the two integrals. -/
theorem same_revenue : (auction false 0).expectedRevenue = (auction true 0).expectedRevenue := by
  rw [revenue false 0, revenue true 0]

/-- Normalized payment and revenue equivalence, and the effect of shifting one format. -/
theorem result :
    (∀ i, ∀ r ∈ Icc (0 : ℝ) 1, (auction false 0).p i r = (auction true 0).p i r) ∧
    (auction false 0).expectedRevenue = (auction true 0).expectedRevenue ∧
    (auction false 0).expectedRevenue = 1 / 4 ∧
    ∀ c : ℝ, ((auction true c).HasZeroLowestTypeUtility ↔ c = 0) ∧
      (∀ i, (auction true c).U i (auction true c).lowestType = -c) ∧
      (auction true c).expectedRevenue = (auction false 0).expectedRevenue + 2 * c := by
  refine ⟨fun i _ hr ↦ same_payment i hr, same_revenue, ?_, fun c ↦
    ⟨normalized_iff true c, lowest_utility true c, ?_⟩⟩
  · simpa using revenue false 0
  · rw [revenue true c, revenue false 0]
    ring

end EconSolveResearch
