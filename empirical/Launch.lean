import Mathlib.Probability.CentralLimitTheorem
import Mathlib.Probability.StrongLaw
import Mathlib.Probability.Moments.Variance
import Mathlib.Tactic.Linarith
import Mathlib.Tactic.FieldSimp
import Mathlib.Tactic.Ring
import Mathlib.Tactic.NormNum
import Mathlib.Basic.Real.Basic
import Mathlib.Algebra.BigOperators.Field
import Mathlib.Analysis.SpecificLimits.Basic
import Mathlib.MeasureTheory.Integral.Bochner.Basic
import Mathlib.LinearAlgebra.Matrix.NonsingularInverse

open Filter Topology MeasureTheory
open ProbabilityTheory

theorem econ_center : ∀ (n : ℕ) (x : Fin n → ℝ) (m : ℝ), ∑ i, x i = n * m → ∑ i, (x i - m) = 0 := by
  intro n x m h
  simp [Finset.sum_sub_distrib, Finset.sum_const, Nat.smul_one_eq_cast]
  linarith
#print axioms econ_center

theorem econ_translate : ∀ (n : ℕ) (x : Fin n → ℝ) (a : ℝ), ∑ i, (x i + a) = ∑ i, x i + n * a := by
  intro n x a
  simp [Finset.sum_add_distrib, Finset.sum_const, Finset.card_fin, nsmul_eq_mul]
#print axioms econ_translate

theorem econ_anova : ∀ (n : ℕ) (x : Fin n → ℝ) (m a : ℝ), ∑ i, (x i - m) = 0 → ∑ i, (x i - a)^2 = ∑ i, (x i - m)^2 + n * (m - a)^2 := by
  intro n x m a h
  have key : ∑ i : Fin n, (x i - a)^2 = ∑ i : Fin n, ((x i - m) + (m - a))^2 := by
    congr 1; ext i; ring
  rw [key]
  simp only [add_sq]
  simp only [Finset.sum_add_distrib]
  have h2 : ∑ i : Fin n, 2 * (x i - m) * (m - a) = 2 * (m - a) * ∑ i : Fin n, (x i - m) := by
    rw [Finset.mul_sum]
    congr 1; ext i; ring
  have h3 : ∑ i : Fin n, (m - a) ^ 2 = n * (m - a) ^ 2 := by
    simp [Finset.sum_const, nsmul_eq_mul]
  rw [h2, h3, h]
  ring
#print axioms econ_anova

theorem econ_moment : ∀ (n : ℕ) (x : Fin n → ℝ) (m : ℝ), ∑ i, x i = n * m → ∑ i, (x i - m)^2 = ∑ i, (x i)^2 - n*m^2 := by
  intro n x m h
  simp only [sub_sq]
  simp only [Finset.sum_add_distrib, Finset.sum_sub_distrib]
  simp only [Finset.sum_const, Finset.card_fin]
  simp only [← Finset.mul_sum, ← Finset.sum_mul]
  rw [h]
  ring
#print axioms econ_moment

theorem econ_mixture : ∀ p a b v w : ℝ, p*(v+a^2)+(1-p)*(w+b^2)-(p*a+(1-p)*b)^2 = p*v+(1-p)*w+p*(1-p)*(a-b)^2 := by
  intro p a b v w
  ring
#print axioms econ_mixture

theorem econ_population : ∀ {Ω : Type} [MeasurableSpace Ω] (μ : Measure Ω) (x y : Ω → ℝ), Integrable x μ → Integrable y μ → (∫ i, (x i - y i) ∂μ) = (∫ i, x i ∂μ) - (∫ i, y i ∂μ) := by
  intro Ω inst μ x y hx hy
  exact integral_sub hx hy
#print axioms econ_population

theorem econ_normal : ∀ (n : ℕ) (x y : Fin n → ℝ) (b : ℝ), ∑ i, x i * y i = b * ∑ i, (x i)^2 → ∑ i, x i * (y i - b*x i) = 0 := by
  intro n x y b h
  simp only [mul_sub, Finset.sum_sub_distrib, mul_left_comm (x _) b, ← sq, ← Finset.mul_sum, h, sub_self]
#print axioms econ_normal

theorem econ_ols : ∀ (n : ℕ) (x y : Fin n → ℝ) (b c : ℝ), ∑ i, x i * (y i - b*x i) = 0 → ∑ i, (y i - b*x i)^2 ≤ ∑ i, (y i - c*x i)^2 := by
  intro n x y b c h
  have key : ∑ i, (y i - c * x i)^2 - ∑ i, (y i - b * x i)^2 =
    (c - b)^2 * ∑ i, (x i)^2 - 2 * (c - b) * ∑ i, (x i * (y i - b * x i)) := by
    have : ∑ i, (y i - c * x i)^2 - ∑ i, (y i - b * x i)^2 =
      ∑ i, ((y i - c * x i)^2 - (y i - b * x i)^2) := by
      rw [← Finset.sum_sub_distrib]
    rw [this]
    have : ∑ i, ((y i - c * x i)^2 - (y i - b * x i)^2) =
      ∑ i, ((c - b)^2 * (x i)^2 - 2 * (c - b) * (x i * (y i - b * x i))) := by
      apply Finset.sum_congr rfl
      intro i _
      ring
    rw [this]
    rw [Finset.sum_sub_distrib, ← Finset.mul_sum, ← Finset.mul_sum]
  rw [h, mul_zero, sub_zero] at key
  have sq_nn : (c - b)^2 * ∑ i, (x i)^2 ≥ 0 := by
    apply mul_nonneg
    · positivity
    · apply Finset.sum_nonneg
      intro i _
      positivity
  linarith
#print axioms econ_ols

theorem econ_rank : ∀ (n : ℕ) (A : Matrix (Fin n) (Fin n) ℝ) (b c : Fin n → ℝ), IsUnit A.det → A.mulVec b = A.mulVec c → b = c := by
  intro n A b c hdet h
  have hA : IsUnit A := by
    rwa [Matrix.isUnit_iff_isUnit_det]
  exact (Matrix.mulVec_injective_of_isUnit hA).eq_iff.mp h
#print axioms econ_rank

theorem econ_projection : ∀ (n : ℕ) (P : Matrix (Fin n) (Fin n) ℝ), P*P = P → P*(1-P) = 0 := by
  intro n P h
  rw [mul_sub, mul_one, h, sub_self]
#print axioms econ_projection

theorem econ_fwl : ∀ a b c d e u v : ℝ, a ≠ 0 → a*c - b^2 ≠ 0 → d = a*u+b*v → e = b*u+c*v → v = (e-b*d/a)/(c-b^2/a) := by
  intro a b c d e u v ha hdet hd he
  have hn : c - b^2/a ≠ 0 := by
    intro h
    apply hdet
    field_simp at h
    linarith
  apply (eq_div_iff hn).2
  rw [hd, he]
  field_simp
  ring
#print axioms econ_fwl

theorem econ_ovb : ∀ xx xy xz b c : ℝ, xx ≠ 0 → xy = xx*b+xz*c → xy/xx - b = c*(xz/xx) := by
  intro xx xy xz b c hxx hxy
  field_simp
  linarith
#print axioms econ_ovb

theorem econ_attenuation : ∀ b v w : ℝ, 0 ≤ b → 0 < v → 0 ≤ w → 0 ≤ b*v/(v+w) ∧ b*v/(v+w) ≤ b := by
  intro b v w hb hv hw
  constructor
  · apply div_nonneg
    · exact mul_nonneg hb (le_of_lt hv)
    · linarith
  · rw [div_le_iff₀ (by linarith : v + w > 0)]
    nlinarith
#print axioms econ_attenuation

theorem econ_iv : ∀ zy zx b : ℝ, zx ≠ 0 → zy - b*zx = 0 → zy/zx = b := by
  intro zy zx b hzx h
  field_simp
  linarith
#print axioms econ_iv

theorem econ_exclusion : ∀ zy zx b ε : ℝ, 0 < zx → |zy - b*zx| ≤ ε → |zy/zx - b| ≤ ε/zx := by
  intro zy zx b ε hx h
  rw [show zy/zx-b=(zy-b*zx)/zx by field_simp, abs_div, abs_of_pos hx]
  exact div_le_div_of_nonneg_right h hx.le
#print axioms econ_exclusion

theorem econ_weak : ∀ a b ε : ℝ, 0 < a → a ≤ b → 0 ≤ ε → ε/b ≤ ε/a := by
  intro a b ε ha hab hε
  apply div_le_div_of_nonneg_left hε ha hab
#print axioms econ_weak

theorem econ_late : ∀ p a n ya yn y₁ y₀ : ℝ, 0 < p → ((a*ya+n*yn+p*y₁)-(a*ya+n*yn+p*y₀))/((a+p)-a) = y₁-y₀ := by
  intro p a n ya yn y₁ y₀ hp
  rw [add_sub_cancel_left]
  field_simp
  ring
#print axioms econ_late

theorem econ_defiers : ∀ p q t d : ℝ, 0 < q → q < p → d < t → t < (p*t-q*d)/(p-q) := by
  intro p q t d hq hpq hdt
  have hpq' : p - q > 0 := by linarith
  rw [lt_div_iff₀ hpq']
  nlinarith
#print axioms econ_defiers

theorem econ_bounds : ∀ p m u : ℝ, 0 ≤ p → p ≤ 1 → 0 ≤ u → u ≤ 1 → p*m ≤ p*m+(1-p)*u ∧ p*m+(1-p)*u ≤ p*m+1-p := by
  intro p m u hp0 hp1 hu0 hu1
  constructor
  · nlinarith
  · nlinarith
#print axioms econ_bounds

theorem econ_selection : ∀ t c u : ℝ, t-c = (t-u)+(u-c) := by
  intro t c u
  ring
#print axioms econ_selection

theorem econ_ate : ∀ p a b c d : ℝ, (p*a+(1-p)*b)-(p*c+(1-p)*d) = p*(a-c)+(1-p)*(b-d) := by
  intro p a b c d
  ring
#print axioms econ_ate

theorem econ_ipw : ∀ p t c : ℝ, 0 < p → p < 1 → p*t/p - (1-p)*c/(1-p) = t-c := by
  intro p t c hp hlt
  have hp' : p ≠ 0 := ne_of_gt hp
  have h1p : (1 - p) ≠ 0 := by linarith
  field_simp
#print axioms econ_ipw

theorem econ_doubleRobust : ∀ p q m u : ℝ, q ≠ 0 → (q = p ∨ m = u) → m + p*(u-m)/q = u := by
  intro p q m u hq hor
  rcases hor with rfl | rfl
  · field_simp; ring
  · ring
#print axioms econ_doubleRobust

theorem econ_contrast : ∀ t c a b ε : ℝ, |a-t| ≤ ε → |b-c| ≤ ε → |(a-b)-(t-c)| ≤ 2*ε := by
  intro t c a b ε ha hb
  rw [abs_le] at *
  constructor <;> linarith
#print axioms econ_contrast

theorem econ_contamination : ∀ w t u a b : ℝ, w*t+(1-w)*u+a*b-t = (1-w)*(u-t)+a*b := by
  intro w t u a b
  ring
#print axioms econ_contamination

theorem econ_rerank : ∀ t u v w : ℝ, u < t → t < v → (v-u)/(t-u) < w → v < w*t+(1-w)*u := by
  intro t u v w huv htv hwv
  have htu : t - u > 0 := by linarith
  have h : v - u < w * (t - u) := by
    rwa [div_lt_iff₀ htu] at hwv
  linarith [mul_comm w (t - u)]
#print axioms econ_rerank

theorem econ_diff : ∀ a b x₀ x₁ e₀ e₁ y₀ y₁ : ℝ, y₀ = a + b*x₀ + e₀ → y₁ = a + b*x₁ + e₁ → y₁-y₀ = b*(x₁-x₀)+(e₁-e₀) := by
  intros
  linarith
#print axioms econ_diff

theorem econ_within : ∀ (n : ℕ) (x : Fin n → ℝ) (a : ℝ) (i : Fin n), (a+x i) - (∑ j, (a+x j))/n = x i - (∑ j, x j)/n := by
  intro n x a i
  have hn : (n : ℝ) ≠ 0 := by exact_mod_cast (Nat.ne_of_gt (Nat.zero_lt_of_lt i.isLt))
  rw [Finset.sum_add_distrib]
  simp only [Finset.sum_const, Finset.card_univ, Fintype.card_fin, nsmul_eq_mul]
  field_simp
  ring
#print axioms econ_within

theorem econ_did : ∀ t₀ t₁ u₁ c₀ c₁ : ℝ, u₁-t₀ = c₁-c₀ → (t₁-t₀)-(c₁-c₀) = t₁-u₁ := by
  intros
  linarith
#print axioms econ_did

theorem econ_pretrend : ∀ t₀ t₁ u₁ c₀ c₁ δ : ℝ, |(u₁-t₀)-(c₁-c₀)| ≤ δ → |((t₁-t₀)-(c₁-c₀))-(t₁-u₁)| ≤ δ := by
  intro t₀ t₁ u₁ c₀ c₁ δ h
  have : ((t₁ - t₀) - (c₁ - c₀)) - (t₁ - u₁) = (u₁ - t₀) - (c₁ - c₀) := by ring
  rw [this]
  exact h
#print axioms econ_pretrend

theorem econ_staggered : ∀ a b g early late now : ℝ, ((b+g+now)-b)-((a+g+late)-(a+early)) = now-(late-early) := by
  intro a b g early late now
  ring
#print axioms econ_staggered

theorem econ_synth : ∀ x y z a b w : ℝ, x = w*y+(1-w)*z → a+b*x = w*(a+b*y)+(1-w)*(a+b*z) := by
  intros x y z a b w h
  subst h
  ring
#print axioms econ_synth

theorem econ_rd : ∀ r l d u : ℝ, r = u+d → l = u → r-l = d := by
  intro r l d u h1 h2
  linarith
#print axioms econ_rd

theorem econ_gmm : ∀ a b x y t w : ℝ, a^2+w*b^2 ≠ 0 → a*(x-a*t)+w*b*(y-b*t)=0 → t=(a*x+w*b*y)/(a^2+w*b^2) := by
  intro a b x y t w hne h
  field_simp
  nlinarith [mul_comm a (x - a * t), mul_comm (w * b) (y - b * t)]
#print axioms econ_gmm

theorem econ_gmmMin : ∀ a b x y t s w : ℝ, 0 ≤ w → a*(x-a*t)+w*b*(y-b*t)=0 → (x-a*t)^2+w*(y-b*t)^2 ≤ (x-a*s)^2+w*(y-b*s)^2 := by
  intro a b x y t s w hw h
  nlinarith [mul_nonneg hw (sq_nonneg (b*(s-t))), sq_nonneg (a*(s-t)), congrArg (fun z : ℝ => 2*(s-t)*z) h]
#print axioms econ_gmmMin

theorem econ_sandwich : ∀ d v a : ℝ, a ≠ 0 → d ≠ 0 → (a^2*v)/(a*d)^2 = v/d^2 := by
  intro d v a ha hd
  field_simp
#print axioms econ_sandwich

theorem econ_score : ∀ k n p : ℝ, 0 < n → 0 < p → p < 1 → k/p-(n-k)/(1-p)=0 → p = k/n := by
  intro k n p hn hp hp1 h
  have hp' : p ≠ 0 := ne_of_gt hp
  have hp1' : 1 - p ≠ 0 := by linarith
  have hn' : n ≠ 0 := ne_of_gt hn
  have h' : k / p - (n - k) / (1 - p) = 0 := h
  have h1 : k * (1 - p) - (n - k) * p = 0 := by
    have := mul_ne_zero hp' hp1'
    field_simp at h'
    nlinarith [h', mul_pos hp (by linarith : (0 : ℝ) < 1 - p)]
  have hkp : k = n * p := by nlinarith
  field_simp
  linarith
#print axioms econ_score

theorem econ_ridge : ∀ x y r : ℝ, 0 < x → 0 ≤ y → 0 ≤ r → y/(x+r) ≤ y/x := by
  intro x y r hx hy hr
  apply div_le_div_of_nonneg_left hy hx
  linarith
#print axioms econ_ridge

theorem econ_quantile : ∀ a b m x : ℝ, a ≤ m → m ≤ b → |a-m|+|b-m| ≤ |a-x|+|b-x| := by
  intro a b m x ha hb
  rw [abs_of_nonpos (sub_nonpos.mpr ha), abs_of_nonneg (sub_nonneg.mpr hb)]
  linarith [neg_le_abs (a-x), le_abs_self (b-x)]
#print axioms econ_quantile

theorem econ_slutsky : ∀ (x y : ℕ → ℝ) (a b : ℝ), Tendsto x atTop (𝓝 a) → Tendsto y atTop (𝓝 b) → b ≠ 0 → Tendsto (fun n => x n / y n) atTop (𝓝 (a/b)) := by
  intro x y a b hx hy hb
  exact hx.div hy hb
#print axioms econ_slutsky

theorem econ_delta : ∀ t h : ℝ, (t+h)^2-t^2-2*t*h = h^2 := by
  intro t h
  ring
#print axioms econ_delta

theorem econ_remainder : ∀ (a b : ℕ → ℝ) (c : ℝ), Tendsto a atTop (𝓝 c) → Tendsto b atTop (𝓝 0) → Tendsto (fun n => a n * b n) atTop (𝓝 0) := by
  intro a b c ha hb
  have h := ha.mul hb
  simp only [mul_zero] at h
  exact h
#print axioms econ_remainder

theorem econ_concentration : ∀ p v ε : ℝ, 0 < ε → p*ε^2 ≤ v → p ≤ v/ε^2 := by
  intro p v ε hε hpv
  have hε2 : 0 < ε^2 := by positivity
  rw [le_div_iff₀ hε2]
  linarith
#print axioms econ_concentration

theorem econ_ci : ∀ x m s z : ℝ, 0 < s → (|(x-m)/s| ≤ z ↔ x-z*s ≤ m ∧ m ≤ x+z*s) := by
  intro x m s z hs
  rw [abs_le, le_div_iff₀ hs, div_le_iff₀ hs]
  constructor
  · rintro ⟨h, g⟩
    constructor <;> linarith
  · rintro ⟨h, g⟩
    constructor <;> linarith
#print axioms econ_ci

theorem econ_cluster : ∀ a b : ℝ, (a+b)^2 = a^2+b^2+2*a*b := by
  intro a b
  ring
#print axioms econ_cluster

theorem econ_jackknife : ∀ n x m : ℝ, 1 < n → (n-1)*(m-(n*m-x)/(n-1)) = x-m := by
  intro n x m hn
  have hn1 : n - 1 ≠ 0 := by linarith
  field_simp
  ring
#print axioms econ_jackknife

theorem econ_ar : ∀ r y u v : ℝ, r*(r*y+u)+v - r^2*y = r*u+v := by
  intro r y u v
  ring
#print axioms econ_ar

theorem econ_stationary : ∀ m a r : ℝ, r ≠ 1 → m = a+r*m → m=a/(1-r) := by
  intro m a r hr hm
  field_simp
  linarith
#print axioms econ_stationary

theorem econ_impulse : ∀ r : ℝ, |r| < 1 → Tendsto (fun n : ℕ => r^n) atTop (𝓝 0) := by
  intro r hr
  exact tendsto_pow_atTop_nhds_zero_of_abs_lt_one hr
#print axioms econ_impulse

theorem econ_forecast : ∀ e v d : ℝ, e=0 → 0 ≤ v → v ≤ v+2*d*e+d^2 := by
  intro e v d he hv
  subst he
  nlinarith [sq_nonneg d]
#print axioms econ_forecast

theorem econ_revision : ∀ p r y x : ℝ, 0 < p → 0 < r → x ≤ y → x ≤ x+p/(p+r)*(y-x) ∧ x+p/(p+r)*(y-x) ≤ y := by
  intro p r y x hp hr hxy
  constructor
  · have hpr : p + r > 0 := by linarith
    have hpr' : p / (p + r) ≥ 0 := by positivity
    nlinarith
  · have hpr : p + r > 0 := by linarith
    have key : p / (p + r) ≤ 1 := by
      rw [div_le_one hpr]
      linarith
    nlinarith
#print axioms econ_revision

theorem econ_growth : ∀ a b c : ℝ, a ≠ 0 → b ≠ 0 → (1+(b-a)/a)*(1+(c-b)/b)-1 = (c-a)/a := by
  intro a b c ha hb
  field_simp
  ring
#print axioms econ_growth

theorem econ_warp : ∀ (A : Type) (u : A → ℝ) (x y : A), u x > u y → ¬ u y ≥ u x := by
  intro A u x y h
  linarith
#print axioms econ_warp

theorem econ_choice : ∀ p q x y b : ℝ, y < x → b*x-p > b*y-q → (p-q)/(x-y) < b := by
  intro p q x y b hyx hbxy
  have hd : x - y > 0 := by linarith
  rw [div_lt_iff₀ hd]
  linarith
#print axioms econ_choice

theorem econ_demand : ∀ a b p : ℝ, 0 < b → 0 < p → b*p < a → -(b*p)/(a-b*p) < 0 := by
  intro a b p hb hp hbp
  apply div_neg_of_neg_of_pos
  · linarith [mul_pos hb hp]
  · linarith
#print axioms econ_demand

theorem econ_markup : ∀ p c e : ℝ, 0 < p → 1 < e → (p-c)/p = 1/e → c = p*(1-1/e) := by
  intro p c e hp he h
  have hpe : p ≠ 0 := ne_of_gt hp
  have hee : e ≠ 0 := by linarith
  field_simp at h ⊢
  linarith
#print axioms econ_markup

theorem econ_welfare : ∀ a b c d w : ℝ, 0 ≤ w → w ≤ 1 → a ≤ c → b ≤ d → w*a+(1-w)*b ≤ w*c+(1-w)*d := by
  intro a b c d w hw0 hw1 hac hbd
  nlinarith
#print axioms econ_welfare

theorem econ_gravity : ∀ a b c : ℝ, b ≠ 0 → c ≠ 0 → (a*c)/(b*c)=a/b := by
  intro a b c hb hc
  field_simp
#print axioms econ_gravity

theorem econ_civilian : (835 : ℝ) + 24 = 859 := by
  norm_num
#print axioms econ_civilian

theorem econ_jobless : (2.7 : ℝ) < 100*24/859 ∧ (100 : ℝ)*24/859 < 2.8 := by
  constructor <;> norm_num
#print axioms econ_jobless

theorem econ_pooled : (100 : ℝ)*(0+24)/(477+859) = 300/167 := by
  norm_num
#print axioms econ_pooled

theorem econ_vacancy : (87 : ℝ)/600 > (71 : ℝ)/944 := by
  norm_num
#print axioms econ_vacancy

theorem econ_income : (51763 : ℝ) - 47868 = 3895 := by
  norm_num
#print axioms econ_income

theorem econ_overlap : (51763 : ℝ)-14455 ≤ 47868+12999 ∧ (47868 : ℝ)-12999 ≤ 51763+14455 := by
  constructor <;> norm_num
#print axioms econ_overlap
