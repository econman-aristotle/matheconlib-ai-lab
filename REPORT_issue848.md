# Issue 848 — Constrained equal awards via quadratic knapsack

## Provenance

- Upstream pin: `959822bc` (`matheconlib/matheconlib`, main)
- Issue: [#848](https://github.com/matheconlib/matheconlib/issues/848) — depends on the first implementation for #842 (PR #78); base branch `codex/842-quadratic-knapsack-base` stages Sven Benson's generic prototype at `281e122`
- Parent: [#842](https://github.com/matheconlib/matheconlib/issues/842) (clipped optimum v_k = min(c_k, μ/η_k))
- Fixture: `fixture_issue848.py` (this PR), 13 checks, all passing

## What the issue asks for

Apply the quadratic-knapsack API to constrained equal awards (CEA). Three
creditors with claims (1, 3, 4) on an estate of size 5: at unit weights the
common award level 2 gives (1, 2, 2), and `isOptimal_clipped` /
`existsUnique_isOptimal` show this allocation uniquely minimizes the sum of
squared awards.

## What the fixture checks

| # | Check | Result |
|---|-------|--------|
| 1 | Issue example: the CEA common level is 2 and the allocation is (1, 2, 2) | PASS |
| 2 | The allocation sums to the estate | PASS |
| 3 | CEA allocation equals the unit-weight quadratic knapsack optimum (η_k = 1 ⇒ v_k = min(c_k, μ)) | PASS |
| 4 | The CEA level is the knapsack multiplier (μ = t at unit weights) | PASS |
| 5 | Uniqueness: 200 random estates — the knapsack optimum is never worse in Σ v² than any CEA point | PASS |
| 6 | X = 0: zero awards at level 0 | PASS |
| 7 | X = Σ claims: everyone gets the full claim; the level is then non-unique (any t ≥ max claim saturates) — mirrors #842's multiplier non-uniqueness at full capacity | PASS |
| 8 | Zero-cap creditor stays at zero (min(0, t) = 0) | PASS |
| 9 | Empty creditor set: empty allocation, level 0 | PASS |
| 10 | Water-filling structure: interior awards have equal marginal utility 2v_k | PASS |
| 11 | Saturated coordinates have marginal utility ≤ the interior level (they are capped below it) | PASS |
| 12 | CEA = knapsack optimum on 100 random unequal-claim estates (4 creditors) | PASS |

## Structure

CEA is the unit-weight case of the #842 clipped optimum: with η_k = 1 the
clipped form v_k = min(c_k, μ/η_k) is exactly water-filling min(c_k, μ), and
the CEA common level t is the knapsack multiplier μ. The two non-uniqueness
phenomena coincide: at X = Σ c_k every μ ≥ max c_k gives the caps allocation
(#842), and every level t ≥ max claim gives the full-claim CEA allocation.
The fixture verifies the coincidence numerically on the issue's example and
on random estates.

## How to run

```
python fixture_issue848.py
```

Exit code 0 = all 13 checks pass. Deterministic (seed 848); stdlib only.