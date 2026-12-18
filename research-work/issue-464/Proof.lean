import MathEconLib.Probability.FinDist.Basic
import Mathlib.Analysis.Normed.Group.Constructions
import Mathlib.Topology.Order.Compact

/-!
AI-assisted contribution. Downstream certificate for EconSolve issue-464.
The Cesàro strategy is from the public issue and its design amendment; the proof
below uses nested closed residual sets and the pinned finite-mixture API.
-/

open MathEconLib.Probability Set
open scoped BigOperators

namespace EconSolveResearch

variable {S : Type*} [Fintype S]

private noncomputable def step (P : S → FinDist S) (d : FinDist S) : FinDist S :=
  d.finMixture P

private noncomputable def meanPath (P : S → FinDist S) (d : FinDist S) (n : ℕ) : FinDist S :=
  FinDist.finMixture (FinDist.uniform (α := Fin (n + 1)))
    (fun k => (step P)^[k.val] d)

private theorem telescope (f : ℕ → ℝ) (n : ℕ) :
    (∑ k ∈ Finset.range n, (f (k + 1) - f k)) = f n - f 0 := by
  induction n with
  | zero => simp
  | succ k ih => rw [Finset.sum_range_succ, ih]; ring

private def defect (P : S → FinDist S) (j : S) (x : S → ℝ) : ℝ :=
  (∑ i, x i * (P i).pmf j) - x j

private theorem defect_mean (P : S → FinDist S) (d : FinDist S) (n : ℕ) (j : S) :
    defect P j (meanPath P d n).pmf =
      (↑(n + 1 : ℕ) : ℝ)⁻¹ * (((step P)^[n + 1] d).pmf j - d.pmf j) := by
  let w := FinDist.uniform (α := Fin (n + 1))
  let orbit := fun k : Fin (n + 1) => (step P)^[k.val] d
  change (FinDist.finMixture (FinDist.finMixture w orbit) P).pmf j -
    (FinDist.finMixture w orbit).pmf j = _
  rw [FinDist.finMixture_assoc]
  simp only [FinDist.finMixture_pmf w, w, FinDist.uniform_pmf, Fintype.card_fin]
  rw [← Finset.mul_sum, ← Finset.mul_sum, ← mul_sub, ← Finset.sum_sub_distrib]
  congr 1
  let f := fun k : ℕ => ((step P)^[k] d).pmf j
  have h (k : Fin (n + 1)) : ((orbit k).finMixture P).pmf j = f (k.val + 1) := by
    simp only [f, Function.iterate_succ_apply', orbit, step]
  simp only [h]
  change (∑ k : Fin (n + 1), (f (k.val + 1) - f k.val)) = f (n + 1) - f 0
  rw [Fin.sum_univ_eq_sum_range (fun k => f (k + 1) - f k), telescope]

private noncomputable def tolerance (n : ℕ) : ℝ := (↑(n + 1 : ℕ) : ℝ)⁻¹

private theorem bound_mean (P : S → FinDist S) (d : FinDist S) (n : ℕ) (j : S) :
    |defect P j (meanPath P d n).pmf| ≤ tolerance n := by
  rw [defect_mean, abs_mul, abs_of_nonneg (by positivity :
    0 ≤ (↑(n + 1 : ℕ) : ℝ)⁻¹)]
  apply mul_le_of_le_one_right (by positivity)
  exact abs_le.mpr ⟨by linarith [((step P)^[n + 1] d).nonneg j, d.pmf_le_one j],
    by linarith [((step P)^[n + 1] d).pmf_le_one j, d.nonneg j]⟩

private def admissible : Set (S → ℝ) := {x | (∀ j, 0 ≤ x j) ∧ ∑ j, x j = 1}

private theorem compact_admissible : IsCompact (admissible (S := S)) := by
  have hsum : Continuous (fun x : S → ℝ => ∑ j, x j) :=
    continuous_finsetSum Finset.univ (fun j _ => continuous_apply j)
  have hnonneg : IsClosed (⋂ j : S, {x : S → ℝ | 0 ≤ x j}) :=
    isClosed_iInter fun j => isClosed_le continuous_const (continuous_apply j)
  have heq : admissible (S := S) =
      (⋂ j : S, {x : S → ℝ | 0 ≤ x j}) ∩ {x | ∑ j, x j = 1} := by
    ext x
    simp [admissible]
  apply (isCompact_Icc (a := (0 : S → ℝ)) (b := 1)).of_isClosed_subset
  · rw [heq]
    exact hnonneg.inter (isClosed_eq hsum continuous_const)
  · intro x hx
    change (∀ j, 0 ≤ x j) ∧ ∑ j, x j = 1 at hx
    refine ⟨hx.1, fun j => ?_⟩
    change x j ≤ 1
    rw [← hx.2]
    exact Finset.single_le_sum (fun i _ => hx.1 i) (Finset.mem_univ j)

private def approximate (P : S → FinDist S) (n : ℕ) : Set (S → ℝ) :=
  admissible ∩ ⋂ j : S, {x | |defect P j x| ≤ tolerance n}

private theorem closed_approximate (P : S → FinDist S) (n : ℕ) :
    IsClosed (approximate P n) := by
  apply compact_admissible.isClosed.inter
  apply isClosed_iInter
  intro j
  have hc : Continuous (defect P j) :=
    (continuous_finsetSum Finset.univ fun i _ =>
      (continuous_apply i).mul continuous_const).sub (continuous_apply j)
  exact isClosed_le hc.abs continuous_const

/-- Arbitrary finite nonempty transition laws have a stationary `FinDist`. -/
theorem result [Nonempty S] (P : S → FinDist S) :
    ∃ d : FinDist S, d.finMixture P = d := by
  have hstep (n : ℕ) : approximate P (n + 1) ⊆ approximate P n := by
    intro x hx
    refine ⟨hx.1, mem_iInter.mpr fun j => ?_⟩
    have hj : |defect P j x| ≤ tolerance (n + 1) := mem_iInter.mp hx.2 j
    apply hj.trans
    unfold tolerance
    apply inv_anti₀ (by positivity)
    exact_mod_cast (Nat.le_succ (n + 1))
  have hne (n : ℕ) : (approximate P n).Nonempty := by
    let d := meanPath P FinDist.uniform n
    exact ⟨d.pmf, d.property, mem_iInter.mpr fun j => bound_mean P FinDist.uniform n j⟩
  have hc := closed_approximate P
  obtain ⟨x, hx⟩ := IsCompact.nonempty_iInter_of_sequence_nonempty_isCompact_isClosed
    (approximate P) hstep hne
    (compact_admissible.of_isClosed_subset (hc 0) fun _ h => h.1) hc
  have hx' (n : ℕ) := mem_iInter.mp hx n
  refine ⟨⟨x, (hx' 0).1⟩, FinDist.ext _ _ fun j => ?_⟩
  have hzero : defect P j x = 0 := by
    by_contra h
    have hpos : 0 < |defect P j x| := abs_pos.mpr h
    obtain ⟨n, hn⟩ := exists_nat_gt (|defect P j x|⁻¹)
    have hlt : tolerance n < |defect P j x| := by
      have hh : |defect P j x|⁻¹ < (↑(n + 1 : ℕ) : ℝ) :=
        hn.trans (by exact_mod_cast Nat.lt_succ_self n)
      unfold tolerance
      simpa only [inv_inv] using inv_strictAnti₀ (by positivity : 0 < |defect P j x|⁻¹) hh
    have hb : |defect P j x| ≤ tolerance n := mem_iInter.mp (hx' n).2 j
    exact (not_lt_of_ge hb) hlt
  rw [FinDist.finMixture_pmf]
  exact sub_eq_zero.mp hzero

/-- A client with periodic deterministic rows: the stationary law splits the mass equally. -/
theorem flipClient :
    ∃ d : FinDist (Fin 2),
      d.finMixture (fun i => FinDist.pure (1 - i)) = d ∧ d.pmf 0 = 1 / 2 := by
  let P : Fin 2 → FinDist (Fin 2) := fun i => FinDist.pure (1 - i)
  obtain ⟨d, hd⟩ := result P
  refine ⟨d, hd, ?_⟩
  have h := congrArg (fun law : FinDist (Fin 2) => law.pmf 0) hd
  change (d.finMixture P).pmf 0 = d.pmf 0 at h
  have hswap : (d.finMixture P).pmf 0 = d.pmf 1 := by
    rw [FinDist.finMixture_pmf, Fin.sum_univ_two]
    have h0 : (1 : Fin 2) - 0 ≠ 0 := by decide
    have h1 : (1 : Fin 2) - 1 = 0 := by decide
    simp only [P, FinDist.pure_pmf, h0, h1, ite_false, ite_true, mul_zero, mul_one, zero_add]
  rw [hswap] at h
  linarith [d.sum_pmf_two]

end EconSolveResearch
