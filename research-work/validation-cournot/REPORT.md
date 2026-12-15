# `validation-cournot` — An asymmetric cost increase shuts down one firm

**AI-assisted contribution. Verification:** read-only inspection at the research workflow's upstream pin; a hand derivation of the inequalities below; and the exact-rational Python fixture and report-path check run locally with the campaign checker. No new Lean compilation, proof-integrity audit, remote checker verdict, or maintainer acceptance is claimed.

## Model and result

The EconSolve task asks for a change in the linear model, a stationary-output and feasibility calculation, each firm's profit change, and a check at zero output.[1][22]

Two firms choose quantities simultaneously, with complete information. Each firm's action is a real number in `[0, ∞)`, including zero, with no capacity or further feasibility restriction. Inverse demand is untruncated: `P(Q) = a − bQ`, with `a = 20`, `b = 2`, and `Q = q₁ + q₂`. Each firm has cost `Cᵢ(qᵢ) = kᵢqᵢ`, no fixed cost, and profit `πᵢ(q) = qᵢ(P(Q) − kᵢ)`. Change costs from `(2, 2)` to `(2, 14)`, holding demand and the number of firms fixed. The nonnegative quantity domain and untruncated price rule match the pinned module; the firm-specific cost vector is the downstream extension.[4]

| At the certified profile | Before: `k = (2, 2)` | After: `k = (2, 14)` | After minus before |
|---|---:|---:|---:|
| Firm 1 output | `3` | `9/2` | `+3/2` |
| Firm 2 output | `3` | `0` | `−3` |
| Total output | `6` | `9/2` | `−3/2` |
| Market price | `8` | `11` | `+3` |
| Firm 1 profit | `18` | `81/2` | `+45/2` |
| Firm 2 profit | `18` | `0` | `−18` |

## Stationarity, feasibility, and the all-deviations check

Fix rival output `r = qⱼ` and set `Aᵢ = a − kᵢ − br`. Replacing only firm `i`'s quantity by `x` makes the new total `r + x`. Its profit is `Aᵢx − bx²`. With `b > 0`, the unrestricted stationary point is `Aᵢ/(2b)` because the first derivative is `Aᵢ − 2bx` and the second derivative is `−2b`. If `Aᵢ > 0`, completing the square proves optimality at this positive point. If `Aᵢ ≤ 0`, every `x > 0` earns `Aᵢx − bx² < 0`, while zero earns zero. Thus the unique best response is `max(0, Aᵢ/(2b))`. A zero derivative is not required at a lower-bound optimum.

Solving the two real first-order conditions `2q₁ + q₂ = (a − k₁)/b` and `q₁ + 2q₂ = (a − k₂)/b` gives `((a − 2k₁ + k₂)/(3b), (a − 2k₂ + k₁)/(3b))`. Before the cost change, this is `(3, 3)`, both coordinates positive. After it, this is `(5, −1)`, infeasible for firm 2. Do not merely replace the negative coordinate with zero: firm 1's best response to zero is `9/2`, not `5`. At `(9/2, 0)`, firm 2's `A₂` is `−3`, so its conditional real stationary point is `−3/4`, while its right-hand derivative at zero is `−3`. Firm 1's `A₁` is `18`, so its conditional stationary point is `9/2`. More generally, holding `k₁ = 2` fixed, `(9/2, 0)` satisfies the two best responses exactly when `k₂ ≥ 11`; at equality the right derivative is zero but any positive deviation still loses `2x²`.

For Nash, the condition is `πᵢ(q) − πᵢ(q[i ← x]) ≥ 0` for **every** feasible `x`, with the rival fixed. This is the inequality expressed by `MathEconLib.GameTheory.StrategicGame.isNash_iff`.[21]

| Profile | Deviating firm | Exact gap for `x ≥ 0` | Gap at `x = 0` |
|---|---|---:|---:|
| Before `(3, 3)` | Either | `2(x − 3)²` | `18` |
| After `(9/2, 0)` | 1 | `2(x − 9/2)²` | `81/2` |
| After `(9/2, 0)` | 2 | `2x² + 3x` | `0` |

To obtain the first two rows, expand `πᵢ(q) − πᵢ(q[i ← x]) = πᵢ(q) − Aᵢx + bx²` and use `Aᵢ = 2bqᵢ`. The last row uses `π₂(q) = 0` and `A₂ = −3`. Every gap is nonnegative and is zero only at the incumbent quantity, so both profiles are strict Nash equilibria on the stated domain. For firm 2 after the shock, the same inequality would fail on unrestricted real actions: the negative stationary output `−3/4` earns `9/8`, but that action is not feasible.

**Concrete feasible deviations.** At the new profile, firm 2's deviation to `1/2` raises total output to `5`, lowering price from `11` to `10`; its profit becomes `(1/2)(10−14) = −2`, versus zero at shutdown. Conversely the old quantities `(3, 3)` are **not** Nash at the new costs: firm 2 earns `−18` there and can increase its profit by `18` by choosing zero against `q₁ = 3` (total output `3`, recomputed price `14`). At the old quantities, the cost shock alone moves profits from `(18, 18)` to `(18, −18)`; the subsequent move to the new equilibrium changes them by `(+45/2, +18)`, yielding the net changes in the first table. This distinguishes a unilateral deviation from comparing equilibria across two games.

## Scope of the pinned source and live overlap

The live catalog row matched the brief and its source revision. The research workflow resolves MathEconLib to `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; it is the research pin, not a pin inferred from a graded exercise.[1][22][3]

At that commit `MathEconLib.Competition.Cournot.profit` takes one scalar cost `k` and computes `qᵢ(a − b∑ⱼqⱼ − k)`. Each asymmetric payoff here is the same expression evaluated with its own `kᵢ`; this does not turn the existing common-cost `game` into a vector-cost game. The `game` uses `StrategicGame.comapActions` to restrict `unconstrainedGame` to nonnegative quantities.[4][21]

At the same pin, `symmetricQuantity` gives `(a − k)/(b(n+1))` and `symmetricQuantity_nonneg` supplies feasibility under `0 < b` and `k ≤ a`. `symmetricQuantity_payoff_gap` is the scalar square identity, and `symmetric_payoff_gap` uses a genuine profile update that changes total output. `unconstrained_symmetricProfile_isNash` uses only positive `b` in the real-action game; `symmetricProfile_isNash` also requires `k ≤ a` to make the common-cost profile feasible. The symmetric theorems therefore apply to the baseline analytically but do not certify the asymmetric corner. The pinned tests cover the compact symmetric benchmark, zero at `k = a`, unconstrained negative output above the intercept, and a deviation that changes price; none of those is the one-firm shutdown here.[4][20]

Read-only GitHub observations, 2026-12-14 UTC:

- Issue #193 is open. Its body distinguishes an agreed design direction from pending implementation; the development milestone includes zero output and firm-specific costs, and the issue timeline cross-references #295, #121, #176, #386, and #478. Git ancestry confirmed that the #295 merge `b2c1842adbecd3e7a7230b4b6cdba6c071071a5f`, which added `MathEconLib/Competition/Cournot/Linear.lean` and its regression file, is in the research pin.[6][8]
- The separate #121 merge `51b63c50c335d97ccb45d9021d04992bfa37fc9d` is also in the pin; its changed paths include `MathEconLib/Auction/AllPurchase/WelfareDecomposition.lean`, where the common-cost core is reused for the editions-only benchmark. The observed default-branch head `084f860affe32ba568c666b9fceceeeb7cc7591d` was 30 commits ahead of the pin; the compare listed no changed Cournot paths.[9][17]
- The paginated open PR listing and file inventory agreed on all 100 PRs, including drafts. #478 was open and touched the same `Linear.lean` and its regression file, but addresses a change in firm count via a symmetric coalition merger. #176 was an open draft in `MathEconLibExamples/GameTheory/Cournot.lean` and its tests, using the bounded symmetric duopoly `[0,1]` for compact mixed Nash. Neither is a change in just one incumbent's cost.[25][10][12]
- Open #386 adds `MathEconLib/Competition/Cournot/MultiMarket.lean` and separate examples/tests; its proposed potential certificate assumes a feasible global maximizer. Issue #434 is open and tracks the bridge between #386 and open #403; its thread reports a local combined prototype, not a merge.[11][7][18]
- #403 lists `shutdown_isNash` in `MathEconLibExamples/Competition/Cournot/Potential.lean` for **all** firms at zero under common cost `a ≤ k`. Draft #449 also touches that example and stacks a deviation-quiver bridge on #403. These are distinct from deriving and certifying the asymmetric profile with one firm active.[18][19]
- The downstream baseline recorded no `validation-cournot` PR. Fresh reads of lab `main` (`915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`), the changed paths of all 20 PRs including drafts, and the two lab issues found no exact submission. The acceptance register and public research index contained no receipt or activity for this task.[23][24][13]
- The public index was read at `lab-ledger` head `4c1d966845516f95786062412f72c6d1daa22f28`. The closest lab PRs were open #8 (`solutions/MEL-004.json`, fixed symmetric deviation identity) and #9 (`solutions/MEL-003.json`, common cost cut); neither supplies the asymmetric boundary or profit comparison.[14][15][16]

## Reproduce the exact fixture

Run the block with Python 3 (standard library only). The coefficient checks compare the payoff difference from the model against each claimed gap as an identity in `x`, not as a sampled grid. The inequalities on the continuum and the distinctions between domains are justified by the argument above.

```python
from fractions import Fraction as F

A, B = F(20), F(2)
old_cost = (F(2), F(2))
new_cost = (F(2), F(14))


def price(q):
    return A - B * sum(q)


def profit(q, cost):
    return tuple(x * (price(q) - k) for x, k in zip(q, cost))


def margin_against_rival(q, cost, i):
    return A - cost[i] - B * q[1 - i]


def replace(q, i, x):
    return tuple(x if j == i else q[j] for j in range(2))


def stationary(cost):
    return tuple((A - 2 * cost[i] + cost[1 - i]) / (3 * B) for i in range(2))


def best_response(q, cost, i):
    return max(F(0), margin_against_rival(q, cost, i) / (2 * B))


def gap_coefficients(q, cost, i):
    # Constant, linear, quadratic coefficients of incumbent minus deviation payoff.
    return profit(q, cost)[i], -margin_against_rival(q, cost, i), B


def twice_squared_distance(center):
    return 2 * center**2, -4 * center, F(2)


before = stationary(old_cost)
real_after = stationary(new_cost)
assert (before, real_after) == ((3, 3), (5, -1))
for q, cost in ((before, old_cost), (real_after, new_cost)):
    assert all(margin_against_rival(q, cost, i) == 2 * B * q[i] for i in range(2))
assert min(before) > 0 > min(real_after)

clipped = tuple(max(F(0), x) for x in real_after)
after = (best_response(clipped, new_cost, 0), F(0))
assert clipped == (5, 0) and after == (F(9, 2), 0) and clipped != after
assert min(after) == 0
for q, cost in ((before, old_cost), (after, new_cost)):
    assert all(best_response(q, cost, i) == q[i] for i in range(2))
assert tuple(after[i] - before[i] for i in range(2)) == (F(3, 2), -3)
assert (sum(before), sum(after), price(before), price(after)) == (6, F(9, 2), 8, 11)

assert all(gap_coefficients(before, old_cost, i) == twice_squared_distance(F(3)) for i in range(2))
assert gap_coefficients(after, new_cost, 0) == twice_squared_distance(F(9, 2))
assert gap_coefficients(after, new_cost, 1) == (0, 3, 2)
threshold_cost = (F(2), F(11))
assert gap_coefficients(after, threshold_cost, 1) == (0, 0, 2)
assert best_response(after, (F(2), F(10)), 1) > 0
for q, cost in ((before, old_cost), (after, new_cost)):
    assert all(profit(replace(q, i, F(0)), cost)[i] == 0 for i in range(2))

p0, p1 = profit(before, old_cost), profit(after, new_cost)
assert (p0, p1) == ((18, 18), (F(81, 2), 0))
assert tuple(p1[i] - p0[i] for i in range(2)) == (F(45, 2), -18)
positive = replace(after, 1, F(1, 2))
assert min(positive) >= 0 and (price(positive), profit(positive, new_cost)[1]) == (10, -2)
negative = replace(after, 1, F(-3, 4))
assert negative[1] < 0 and profit(negative, new_cost)[1] == F(9, 8)
zero = replace(before, 1, F(0))
held = profit(before, new_cost)
assert held == (18, -18) and min(zero) == 0 and price(zero) == 14
assert profit(zero, new_cost)[1] - held[1] == 18

print("Stationarity: (3,3) feasible; (5,-1) infeasible. Certified post-shock: (9/2,0).")
print("Profits (18,18) -> (81/2,0); changes (+45/2,-18). All gap coefficients match.")
print("Firm 2: positive feasible deviation earns -2 at the new profile; zero gains 18 at the old profile under new costs.")
```

## Limits

This is a local report about a constant-marginal-cost, untruncated linear model with no capacity limits, not a new upstream theorem, a welfare comparison, or a claim that all Cournot games are unique. A price floor, fixed costs, or capacity constraints change the optimization problem. The upstream guidance requires a compiling application for a new or materially changed upstream main result; this study changes no upstream theorem and the downstream brief and protocol explicitly permit a standalone report.[5][1][2]

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-cournot.md
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Competition/Cournot/Linear.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/CONTRIBUTING.md
[6] https://github.com/matheconlib/matheconlib/issues/193
[7] https://github.com/matheconlib/matheconlib/issues/434
[8] https://github.com/matheconlib/matheconlib/pull/295
[9] https://github.com/matheconlib/matheconlib/pull/121
[10] https://github.com/matheconlib/matheconlib/pull/478
[11] https://github.com/matheconlib/matheconlib/pull/386
[12] https://github.com/matheconlib/matheconlib/pull/176
[13] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[14] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[15] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/8
[16] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/9
[17] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[18] https://github.com/matheconlib/matheconlib/pull/403
[19] https://github.com/matheconlib/matheconlib/pull/449
[20] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibTest/Competition/Cournot.lean
[21] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/GameTheory/Strategic/Basic.lean
[22] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json
[23] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[24] https://github.com/econman-aristotle/matheconlib-ai-lab/issues
[25] https://github.com/matheconlib/matheconlib/pulls
