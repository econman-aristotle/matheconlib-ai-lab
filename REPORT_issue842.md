# Issue 842 — Continuous quadratic knapsack for capped allocations

## Provenance

- Upstream pin: `959822bc` (`matheconlib/matheconlib`, main)
- Issue: [#842](https://github.com/matheconlib/matheconlib/issues/842) (Svyable, 2026-12-18), follow-up to the finance roadmap (#273)
- Triage: bocowgill, 2026-12-18 — module placement `ForMathlib/Optimization/QuadraticKnapsack` (F15, no Finance/ hierarchy); first PR must include the exact feasibility criterion, the unique clipped optimum, and the exact cost-gap certificate; liquidation application in MathEconLibExamples
- Prototype: `Svyable/matheconlib` rev `281e122` (`QuadraticKnapsack.lean`); implementation branch staged at `codex/842-quadratic-knapsack-base` c866e21
- Reference: Almgren & Chriss, "Optimal execution of portfolio transactions", JOR 2001
- Fixture: `fixture_issue842.py` (this PR), 21 checks, all passing at the time of writing

## What the issue asks for

A continuous knapsack problem with nonnegative impact weights η_k, per-good
caps c_k, and a fixed total X: minimize Σ η_k v_k² over 0 ≤ v_k ≤ c_k with
Σ v_k = X. The issue proposes three headline results plus a liquidation
application:

1. **Exact feasibility criterion** — feasible iff caps are nonnegative and
   0 ≤ X ≤ Σ c_k.
2. **Unique clipped optimum** — v_k = min(c_k, μ/η_k) for the μ ≥ 0 solving
   Σ min(c_k, μ/η_k) = X. The allocation is unique; the multiplier is unique
   iff a slack coordinate exists (μ = half the common marginal cost 2η_k v_k
   on slack coordinates).
3. **Exact cost-gap certificate** — an identity decomposing any feasible
   allocation's excess cost into a squared-distance part and a binding-cap
   part.
4. **Liquidation application** — risk-neutral temporary-impact liquidation
   with fixed order and known coefficients (Almgren–Chriss): uniform slicing
   can be suboptimal; volume-proportional slicing is optimal when impact
   weights are inverse to expected volume and caps are proportional to it.

## What the fixture checks

| # | Check | Result |
|---|-------|--------|
| 1 | Feasibility: X=0 feasible (zero allocation); X=Σc_k feasible (caps allocation); X>Σc_k and X<0 infeasible | PASS |
| 2 | Empty label set: Σc_k = 0, only X=0 feasible, empty allocation optimal | PASS |
| 3 | A negative cap empties the feasible set even though 0 ≤ X ≤ Σc_k can hold — the criterion genuinely needs nonnegative caps | PASS |
| 4 | Clipped optimum has the form v_k = min(c_k, μ/η_k) and is feasible | PASS |
| 5 | Clipped optimum beats 200×50 random feasible allocations (random caps/weights/total, box-projected feasible points) | PASS |
| 6 | Full capacity: caps allocation is the unique optimum; every μ ≥ max(η_k c_k) = 6 gives the same allocation (multiplier not unique) | PASS |
| 7 | Interior coordinates pin μ = half the common marginal cost 2η_k v_k (μ = 1 on the slack coordinates a,b) | PASS |
| 8 | Liquidation example: cost(v) − cost(v*) = 8 exactly for the issue's three-period example | PASS |
| 9 | Cost-gap certificate: squared-distance part = 2, binding-cap part = 6, and 2 + 6 = 8 | PASS |
| 10 | Volume-proportional slicing equals the clipped optimum when η_k ∝ 1/E_k and caps ∝ E_k | PASS |
| 11 | Uniform slicing is feasible but suboptimal (cost 2.382 vs 1.75) | PASS |
| 12 | X=0: zero allocation optimal with μ=0 | PASS |
| 13 | Single good with binding cap: v = min(c, X) | PASS |
| 14 | Fractional exactness: μ = 1/2 gives v = (1/2, 1/2), both slack | PASS |

## The three-period liquidation example, reconstructed

The issue states: optimum (1,2,2) vs feasible trade (0, 5/2, 5/2) with cost
gap 8 = 2 (squared-distance part) + 6 (binding-cap part), marginal cost
2η_k v_k, and μ = half the common marginal cost on slack coordinates. The
fixture solves for the instance consistent with those numbers:

- η = (1, 2, 2), caps = (2, 2, 2), X = 5, μ = 1.
- Optimum v* = (1, 2, 2): good a is slack at 1 (marginal cost 2·1·1 = 2 = 2μ,
  so μ = 1 is half the common marginal cost); goods b,c bind at 2 with
  marginal cost 8 ≥ μ (caps saturate before the interior price).
- Trade v = (0, 5/2, 5/2): cost 25 vs 17, gap exactly 8.
- Certificate: squared part Σ η_k(v_k − v*_k)² = 1 + 1/2 + 1/2 = 2; cap part
  Σ (2η_k v*_k − μ)(v_k − v*_k) = (−1) + 3.5 + 3.5 = 6. Sum = 8. ✓

## Liquidation application

With E = (1, 2, 4) expected volumes per period, η_k = 1/E_k (inverse expected
volume) and caps proportional to E (non-binding), X = ΣE/2:

- Volume-proportional slicing v = (0.5, 1, 2) equals the clipped optimum
  (μ = 1/2): the issue's optimality claim holds exactly.
- Uniform slicing v = (7/6, 7/6, 7/6) is feasible but costs 2.382 vs 1.75 —
  uniform slicing is suboptimal, as claimed.

## Follow-ups noted in the issue

- #848 — constrained equal-awards example (same clipped structure, welfare
  objective instead of quadratic cost)
- #849 — share capped feasibility with FinDist.partialWeights
- #847 — period-specific per-share costs, clipping at both ends

## How to run

```
python fixture_issue842.py
```

Exit code 0 = all 21 checks pass. Deterministic (seed 842); no dependencies
beyond the standard library.