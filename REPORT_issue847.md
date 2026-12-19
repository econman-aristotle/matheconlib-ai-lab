# Issue 847 — Capped execution with period-specific per-share costs

## Provenance

- Upstream pin: `959822bc` (`matheconlib/matheconlib`, main)
- Issue: [#847](https://github.com/matheconlib/matheconlib/issues/847) — follow-up to F15 in the finance roadmap (#273); extends #842 (PR #78)
- Fixture: `fixture_issue847.py` (this PR), 13 checks, all passing

## What the issue asks for

Extend the capped quadratic allocation to period-specific per-share execution
costs. Minimize C(v) = Σ_k (η_k v_k² + b_k v_k) over 0 ≤ v_k ≤ c_k with
Σ v_k = X, η_k > 0, c_k ≥ 0, 0 ≤ X ≤ Σ c_k, and **arbitrary real b_k**
(nonnegative known per-share charges in liquidation; negative = rebates).

For a real multiplier λ the clipped schedule is
v_k = min(c_k, max(0, (λ − b_k)/(2 η_k))).
Existence: the clipped total is continuous and nondecreasing in λ, ranging
from 0 to total capacity (IVT), so a multiplier meeting any feasible target
exists. Uniqueness of the allocation. Cost gap for any competing schedule w:

C(w) − C(v) = Σ η_k (w_k − v_k)² + Σ (2 η_k v_k + b_k − λ)(w_k − v_k).

With b_k = 0 this recovers #842 with λ = 2μ. A common per-share charge
contributes the constant bX. Include both target endpoints, zero caps, and
the empty index type.

## What the fixture checks

| # | Check | Result |
|---|-------|--------|
| 1 | Existence: a multiplier meets every feasible target (100 random X, mixed b_k) | PASS |
| 2 | Uniqueness: the allocation hitting the target is unique | PASS |
| 3 | Uniqueness: allocation stable under λ perturbation (50 draws) | PASS |
| 4 | Cost-gap identity C(w) − C(v) = quad + linear holds (6 targets × 30 random competing schedules) | PASS |
| 5 | b_k = 0 recovers #842 with λ = 2μ (clipped schedule equals min(c_k, μ/η_k)) | PASS |
| 6 | Common per-share charge b adds the constant bX to the optimum cost | PASS |
| 7 | Common charge does not change the allocation (only the level) | PASS |
| 8 | Arbitrary real b_k including negative rebates: multiplier exists (60 draws) | PASS |
| 9 | X = 0: zero schedule optimal | PASS |
| 10 | X = Σ c_k: caps allocation optimal | PASS |
| 11 | Zero caps stay at zero | PASS |
| 12 | Empty index type: empty schedule | PASS |
| 13 | Interior coordinates have marginal cost 2η_k v_k + b_k = λ | PASS |

## Structure

The b_k term shifts each coordinate's breakpoint by b_k/(2η_k): the clipped
schedule v_k = min(c_k, max(0, (λ − b_k)/(2η_k))) is the #842 clipped optimum
after the substitution μ → (λ − b_k)/(2η_k). The cost-gap identity is the
square expansion with the linear part (2η_k v_k + b_k − λ)(w_k − v_k): at a
lower bound both factors are nonnegative, at an upper bound nonpositive, and
the term vanishes in the interior — giving the exact decomposition the issue
specifies. Strictly positive η_k gives uniqueness. The b_k = 0 case recovers
#842 with λ = 2μ, and a common charge b contributes the constant bX without
changing the allocation.

## How to run

```
python fixture_issue847.py
```

Exit code 0 = all 13 checks pass. Deterministic (seed 847); stdlib only.