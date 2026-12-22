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

theorem econ_diff : ∀ a b x₀ x₁ e₀ e₁ y₀ y₁ : ℝ, y₀ = a + b*x₀ + e₀ → y₁ = a + b*x₁ + e₁ → y₁-y₀ = b*(x₁-x₀)+(e₁-e₀) := by
  intros
  linarith
#print axioms econ_diff

theorem econ_normal : ∀ (n : ℕ) (x y : Fin n → ℝ) (b : ℝ), ∑ i, x i * y i = b * ∑ i, (x i)^2 → ∑ i, x i * (y i - b*x i) = 0 := by
  intro n x y b h
  simp only [mul_sub, Finset.sum_sub_distrib, mul_left_comm (x _) b, ← sq, ← Finset.mul_sum, h, sub_self]
#print axioms econ_normal

theorem econ_population : ∀ {Ω : Type} [MeasurableSpace Ω] (μ : Measure Ω) (x y : Ω → ℝ), Integrable x μ → Integrable y μ → (∫ i, (x i - y i) ∂μ) = (∫ i, x i ∂μ) - (∫ i, y i ∂μ) := by
  intro Ω inst μ x y hx hy
  exact integral_sub hx hy
#print axioms econ_population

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

theorem econ_slutsky : ∀ (x y : ℕ → ℝ) (a b : ℝ), Tendsto x atTop (𝓝 a) → Tendsto y atTop (𝓝 b) → b ≠ 0 → Tendsto (fun n => x n / y n) atTop (𝓝 (a/b)) := by
  intro x y a b hx hy hb
  exact hx.div hy hb
#print axioms econ_slutsky

theorem econ_gmmMin : ∀ a b x y t s w : ℝ, 0 ≤ w → a*(x-a*t)+w*b*(y-b*t)=0 → (x-a*t)^2+w*(y-b*t)^2 ≤ (x-a*s)^2+w*(y-b*s)^2 := by
  intro a b x y t s w hw h
  nlinarith [mul_nonneg hw (sq_nonneg (b*(s-t))), sq_nonneg (a*(s-t)), congrArg (fun z : ℝ => 2*(s-t)*z) h]
#print axioms econ_gmmMin

theorem econ_did : ∀ t₀ t₁ u₁ c₀ c₁ : ℝ, u₁-t₀ = c₁-c₀ → (t₁-t₀)-(c₁-c₀) = t₁-u₁ := by
  intros
  linarith
#print axioms econ_did

theorem econ_late : ∀ p a n ya yn y₁ y₀ : ℝ, 0 < p → ((a*ya+n*yn+p*y₁)-(a*ya+n*yn+p*y₀))/((a+p)-a) = y₁-y₀ := by
  intro p a n ya yn y₁ y₀ hp
  rw [add_sub_cancel_left]
  field_simp
  ring
#print axioms econ_late

theorem econ_contrast : ∀ t c a b ε : ℝ, |a-t| ≤ ε → |b-c| ≤ ε → |(a-b)-(t-c)| ≤ 2*ε := by
  intro t c a b ε ha hb
  rw [abs_le] at *
  constructor <;> linarith
#print axioms econ_contrast

theorem econ_pooled : (100 : ℝ)*(0+24)/(477+859) = 300/167 := by
  norm_num
#print axioms econ_pooled

theorem econ_vacancy : (87 : ℝ)/600 > (71 : ℝ)/944 := by
  norm_num
#print axioms econ_vacancy
