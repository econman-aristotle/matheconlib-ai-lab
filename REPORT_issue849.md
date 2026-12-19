# Issue 849 — Share capped allocation feasibility with finite Lorenz curves

## Provenance

- Upstream pin: `959822bc` (`matheconlib/matheconlib`, main)
- Issue: [#849](https://github.com/matheconlib/matheconlib/issues/849) — depends on the first implementation for #842 (PR #78); references the Finite Lorenz API (#595)
- Fixture: `fixture_issue849.py` (this PR), 23 checks, all passing

## What the issue asks for

Move `QuadraticKnapsack.IsFeasible` and `exists_isFeasible_iff` to
`QuadraticKnapsack/Feasibility.lean` (the original knapsack import reexports
both). Two direct proofs:

- **Scaling witness**: when total capacity is positive, s = X / Σ c_k ∈ [0, 1]
  and v = s·c is feasible.
- **Zero capacity**: at Σ c_k = 0 the zero allocation is the only feasible point.

The predicate then serves `FinDist.partialWeights`:
`partialWeights_nonempty_iff` gives exact nonemptiness for masses in [0, 1],
pinned through `import MathEconLib`. The existing membership statement and
proportional witness keep their signatures.

## What the fixture checks

| # | Check | Result |
|---|-------|--------|
| 1 | Feasibility criterion at every boundary: X=0, X=Σc_k feasible; X>Σc_k, X<0 infeasible; negative cap empties the set even when 0 ≤ X ≤ Σc_k holds; empty caps ⇒ only X=0 feasible | PASS |
| 2 | Proportional witness s·c is feasible and sums to X, never exceeding a cap (200 random caps) | PASS |
| 3 | Witness scales every cap by the same factor s = X/Σc | PASS |
| 4 | Zero capacity: X=0 feasible, X>0 infeasible; witness is None (zero allocation used) | PASS |
| 5 | partialWeights nonempty for masses 0, 0.25, 0.5, 1 in [0, 1] (n=3) | PASS |
| 6 | partialWeights nonempty for masses between 1 and n (bounded by n, not 1) | PASS |
| 7 | Mass > n and mass < 0 infeasible | PASS |
| 8 | Proportional partial-weights witness lies in [0,1]^n and sums to the mass | PASS |
| 9 | Mass 0 witness is the zero vector; mass 1 witness saturates | PASS |
| 10 | Membership statement: proportional witness in [0,1]^n sums to m (100 random) | PASS |
| 11 | Shared predicate: CEA allocations (inline water-filling solver) feasible exactly under the criterion (200 random estates) — the predicate is the single source for both consumers | PASS |

## Structure

The feasibility criterion (nonnegative caps, 0 ≤ X ≤ Σ c_k) is one predicate
serving three consumers: the knapsack optimum (#842), the CEA water-filling
(#848), and `FinDist.partialWeights` (this issue). The proportional witness
s = X/Σc is the constructive half of `exists_isFeasible_iff`; the zero-capacity
branch is the degenerate case where the zero allocation is the only feasible
point. `partialWeights_nonempty_iff` inherits the criterion: nonemptiness is
exact for masses in [0, 1] because the proportional witness (m, 0, …, 0) or
the equal-split witness (m/n, …, m/n) lands in [0,1]^n exactly when
0 ≤ m ≤ n.

## How to run

```
python fixture_issue849.py
```

Exit code 0 = all 23 checks pass. Deterministic (seeds 849/850/851); stdlib only.