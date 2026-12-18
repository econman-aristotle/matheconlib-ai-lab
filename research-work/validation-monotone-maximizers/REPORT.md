# Moving uniform-price maximizers on a discrete menu

**EconSolve task:** `validation-monotone-maximizers`. **AI-assisted contribution. Verification:** pinned-source and public changed-path inspection, Git merge-ancestry checks, exact-integer/rational Python assertions, and local Lean compilation and axiom audit of the accompanying certificate. No remote CI result or maintainer acceptance is claimed.

## Result and economic assumptions

On three successively higher uniform-value markets and successive six-price menus, the **full** sets of optimal prices are `{4,5}`, `{4,5}`, and `{5,6}`. Each set lies below the next in the strong set order. Choosing 5 in the first market and 4 in the second is nonetheless optimal at both. The least-price rule gives `4,4,5`, and the greatest-price rule gives `5,5,6`. On the second-to-third move every choice is nondecreasing, but that conclusion does not follow from strong set order alone.

The task asks for the weak and strict hypothesis checks, a tied argmax, and an interpretation of selections; the deployed and pinned catalogue identify this as ungraded module validation.[1][7] Work on a risk-neutral seller posting one price to one buyer with value uniform on `[a,b]`, `a<b`. The seller receives `p` if the buyer accepts (`v≥p`) and has continuation value `r` if there is no sale. The acquisition cost `c` is unconditional, the menus are nonempty finite sets of prices within `[a,b]`, and there is no additional opt-out action. Order markets `m=(a,b,r)` coordinatewise and take the action lattice to be `ℝ` with its usual order, meet `min` and join `max`. The examples use unit price ticks and `c=1`.

On the feasible interval the demand is `(b-p)/(b-a)`, so expected seller profit is

`Π_m(p) = p·Pr(sale) + r·(1−Pr(sale)) − c = r−c + u_m(p)/(b−a)`, where `u_m(p)=(p−r)(b−p)`.[5]

The positive denominator and additive constant preserve the entire ranking, including ties, **within** each menu. Use the polynomial `u_m` on all real prices for the theorem's cross-market hypothesis. Do not assert that it represents actual profit outside the support: the pinned example explicitly shows that unrestricted actual profit can violate weak single crossing at prices 2 and 3 when `b` moves from 1 to 3 (with `a=r=c=0`).[5]

## Proof: both hypotheses and the moving-menu conclusion

**Single crossing, weak and strict.** For any real `p≤q`, define the gain `D_m=u_m(q)−u_m(p)=(q−p)(b+r−p−q)`. If `m≤m'`, then `D_m'−D_m=(q−p)((b'−b)+(r'−r))≥0`. Thus `D_m≥0` implies `D_m'≥0`, and `D_m>0` implies `D_m'>0`. These are exactly the utility clauses of `MathEconLib.ComparativeStatics.singleCrossing_ofUtility_iff` (`SingleCrossing.weak` and `.strict`); the pinned `UniformMarket.objective_sub_objective` and `UniformMarket.singleCrossing_objective` use this same argument.[3][5]

**Quasisupermodularity, weak and strict.** For each market and every `x,y`, the conditions are `u(min(x,y))≤u(x) ⇒ u(y)≤u(max(x,y))`, and the corresponding implication with both signs strict. If `x≤y`, the weak conclusion is `u(y)≤u(y)` and the strict premise is impossible. If `y≤x`, the premise and conclusion of either implication are identical. This uses only the price chain, not concavity; it is the argument behind `quasisupermodular_of_linearOrder`, with the utility formulation `quasisupermodular_ofUtility_iff`.[3]

**Menus and maximizers.** Write `S≼s S'` for `StrongSetLE S S'`: for every `x∈S, y∈S'`, one must have `min(x,y)∈S` and `max(x,y)∈S'`. For menus `S=ℤ∩[L,H]` and `S'=ℤ∩[L',H']` with `L≤L'` and `H≤H'`, if `x≤y` the claims are immediate. If `x>y`, then `L≤L'≤y<x≤H` and `L'≤y<x≤H≤H'`, so the claims hold with the two prices exchanged. This is also `strongSetLE_Icc` intersected with the fixed integer-price chain using `StrongSetLE.inter`. Raising endpoints of these intervals suffices; merely adding arbitrary prices need not.[4]

Apply `MathEconLib.ComparativeStatics.strongSetLE_ofValue` to `f(p,m)=u_m(p)`, the two verified hypotheses, the coordinatewise market comparison and the menu comparison. Its conclusion is `A(m,S)≼s A(m',S')`, with `A(m,S)={p∈S: u_m(p)≥u_m(q) for all q∈S}`; `ChoiceFunction.ofValue` retains ties.[3] Here is a direct hand proof on this chain. Take `x∈A(m,S)` and `y∈A(m',S')`. If `x≤y`, there is nothing to prove. If `x>y`, feasibility implies `y∈S` and `x∈S'`. Old optimality gives `u_m(x)≥u_m(y)`. Weak single crossing and new optimality then give `u_m'(x)=u_m'(y)`. A strict old gain would imply a strict new gain, so the old values were tied too. Thus `y` is also an old maximizer and `x` is also a new maximizer. This verifies both required memberships and shows exactly how a reversal can occur.

## Exact tied sets and selections

Each row lists **all** feasible prices in order, their objective values, and the full set of maximizing prices. The acquisition cost is 1 throughout.

| Market `(a,b,r)` | Price menu | Objective values in price order | Full argmax | Best expected profit |
| --- | --- | --- | --- | --- |
| `m₀=(1,8,1)` | `{1,2,3,4,5,6}` | `0,6,10,12,12,10` | `{4,5}` | `12/7` |
| `m₁=(2,8,1)` | `{2,3,4,5,6,7}` | `6,10,12,12,10,6` | `{4,5}` | `2` |
| `m₂=(3,9,2)` | `{3,4,5,6,7,8}` | `6,10,12,12,10,6` | `{5,6}` | `3` |

The unrestricted polynomial peak is `(b+r)/2`: it is `9/2` in the first two markets and `11/2` in the third. The feasible nearest unit ticks tie. In the first transition the lower valuation endpoint rises and shifts expected profit, but not the sign of any price comparison; both menu endpoints rise independently of this rank invariance. In the second transition all three market coordinates rise, the menu shifts again, and the actual maximizing set moves. Strong set order holds directly: the first two sets are the same chain, and in the second comparison the old greatest price equals the new least price.

For nonempty finite `A≼s B`, `min(min A,min B)∈A` forces `min A≤min B`, and `max(max A,max B)∈B` forces `max A≤max B`. Thus consistently choosing the least or consistently choosing the greatest is monotone. Any old optimum `x` has a weakly higher new optimum (`max(x,y)` for any new optimum `y`), but arbitrary tie-breaking may choose a lower one. In the first comparison `5→4` is a concrete reversal. Pairwise nondecrease for **all** choices is equivalent on these finite chains to `max A≤min B`, not merely `A≼s B`. A sufficient extra restriction in this pricing model is `b'+r'>b+r`: for `p<q` it strictly raises the gain, so any early weak preference for the higher price becomes strict later, and the contradiction in the direct proof rules out every reversal. This is stronger than preservation of *already strict* preferences; in particular the increase in `a` alone need not meet it. The pinned singleton corollary `monotone_of_maximizers_eq_singleton` and the pinned continuous example use uniqueness instead; neither makes arbitrary tied selections monotone.[3][5]

Menu inclusion is not a substitute for strong set order: in `m₀`, menu `{6,7}` gives `{6}`; in `m₁`, its superset `{4,5,6,7}` gives `{4,5}`. The required meet of old feasible 6 and new feasible 4 is not in the old menu. Finite nonempty menus ensure existence here; the general theorem does not assert existence, and comparisons with an empty argmax can hold vacuously.[3][4]

## Pinned source and overlap audit

The research workflow checks out `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, the same as the brief and deployed catalogue.[1][6][7] At that pin, `UniformMarket.le_def` is coordinatewise, `UniformMarket.sellerProfit_le_sellerProfit_iff` only compares feasible prices, and `UniformMarket.strongSetLE_ofValue_objective` applies the general theorem to the continuous intervals via `strongSetLE_Icc`. `UniformMarket.ofValue_objective` is a singleton statement **on the full continuous interval**, not on its price-grid subset.[5][4] Issue #375 described this as a second application PR; its closure comment points to the actual merges and the grid follow-up. The pinned core also makes explicit the distinction the issue's draft motivates: preference-level sufficiency does not need completeness; the reverse direction uses complete preferences (or a total value preorder for `strongSetLE_ofValue_iff`).[16][18][3]

Public coordination checked 2026-12-14 UTC. The catalogue's coordination timestamp was 2026-12-11T20:13:25.176881Z; the observed upstream `main` was `084f860affe32ba568c666b9fceceeeb7cc7591d`. Read the issue bodies, comments and available timeline events; checked live PR states and actual changed paths, and compared merged PR paths with first-parent merge diffs. The three starting modules, the core uniform-pricing leaf, and the grid example and leaf did not change between the research pin and that observed `main`.[7][9][14]

| Upstream item | Observed status and scope |
| --- | --- |
| #74 → PR #80 | Closed by #80, merged at `04e5ed1c9890373cfced68615c82c59c26a0497b`, ancestor of the pin and live main. Introduced uniform pricing, including the continuous clamped optimizer, in the predecessor `Auctionlib/ValueDistribution` paths.[15][17] |
| #110 uniform audit → PR #205 | Umbrella still open; its uniform audit was completed. The merged test-only PR `1d9f8cc233cdaeee0364b51befb84feea657a4da` is at the pin and on live main; its no-sale tie test is not a cross-market discrete-menu comparison.[28][29] |
| #375 → PRs #379 and #394 | Closed. #379 added `MilgromShannon.lean` and `StrongSetOrder.lean`; #394 added the continuous `ComparativeStatics/UniformPricing.lean` example. Merges `fe0716b711bcb832b12ab8b68f7e19663a4e0e8d` and `221b9a4dff350766851a1aeaeceff69d8d56c921` are ancestors of both revisions.[16][18][19] |
| #411 → PR #424 | Closed by #424 (`e34d01a108553e012f27bbf287f80d8156968d7b`, ancestor of both revisions). The grid leaf certifies profit loss (`sellerProfit_uniformOptimalPrice_sub_mem_of_isCover`); the example proves `isMaxOn_profit_grid_oneThird` and `isMaxOn_profit_grid_twoThirds` on a **fixed** grid in a **single** market. This is prior tied-grid work, not a changing-menu comparison.[23][24][32] |
| PR #575 and follow-up #617 | #575 open at `ff8ed134c108cd4e5f25e3af710f7374ad8ebc2f`, changes the pricing-grid leaf, example and tests (plus README) for a quadratic loss bound. #617 is an open design for the clipped-peak loss formula; it reports a prototype, not a merge. Neither is the moving-menu result.[20][27] |
| PRs #607 and #610 | #607 open at `116902af50060941d2235e3df966c6b131e016ff` proposes the cardinal-to-ordinal Topkis bridge in `ComparativeStatics/Topkis.lean`; #610 draft at `a2b809c0ebe10af978597a0152617e3b831a0ce1` changes only the continuous uniform pricing example to reuse the bridge. Neither is part of the pinned or observed merged comparison used here.[21][22][9] |
| #611 and #509 | Open designs. #611 reports a prototype for the stronger strict-single-crossing theorem, including a counterexample with constant tied payoffs, not a merged declaration at either revision. #509 discusses extremal greedy selectors for Bellman policies, not uniform price menus. This report uses neither proposal as a dependency and does not claim their selection logic as new.[26][30][3] |
| PR #428 | The dated snapshot showed it open; at the observed `main` it was merged, after the research pin. Its changed paths export stochastic dominance and adjust the corresponding test and docs, not the three starting modules or the grid leaf.[31][9] |

The pinned #424 example specifically has quotes `{0,1/3,2/3,1}` and ties at `1/3` and `2/3`; that fixed-grid fact is not a novelty claim here. The distinct calculation is the sequence of full argmax sets on upward-shifting menus, including a feasible downward tie-breaking move and a subsequent shift that excludes such a move.[25] For the upstream overlap screen, all 100 live open PR numbers and heads were reconciled with the baseline path inventory; the one changed head was inspected separately by diff. The three matching open PRs are described above.[14]

Downstream, the campaign baseline had no PR for the exact task. Lab `main` was still `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`, with no exact task artifact. The public PR queue had 20 open PRs including three drafts and zero closed PRs; their head SHAs and all 41 changed-file records were checked against the public listings. No exact task paths were found, and exact-ID searches in open and closed lab issues were empty.[12][13]
Neither the acceptance register on main nor the public research index at ledger head `4c1d966845516f95786062412f72c6d1daa22f28` contained the ID.[10][11]
This is a dated public overlap check, not a claim about unpublished work. The Lean certificate is a downstream application of existing results, not a change to an upstream headline theorem.[2][8]

## Exact reproduction

`Proof.lean` uses the same integer-tick action lattice, viewed in real prices through the integer cast. The named theorem `EconSolveResearch.result` gives the strong set ordering for seller-profit maximizers at any acquisition cost on upward-shifting quote intervals contained in the respective market supports. Its proof transfers the profit ranking to the objective, derives both single-crossing clauses, uses quasisupermodularity on the integer chain, and invokes `strongSetLE_ofValue`. It also computes the three full tied sets and certifies the two contrasting selection conclusions above.

To reproduce the Lean part, check out the research pin, restore the Mathlib cache for the imports, and build `MathEconLibExamples.ComparativeStatics.UniformPricing` with Lake. Compile this submission with the checkout's `lake env lean -DwarningAsError=true` and apply the lab's separate named-theorem and axiom audit.[6] The direct local equivalent passed on Lean 4.36.0: the theorem was present and its axioms were `propext`, `Classical.choice`, and `Quot.sound` only.

Run the block with Python 3 and assertions enabled. It enumerates full profit and objective argmax sets separately, checks the weak and strict hypotheses on a finite price sample (including infeasible prices for the polynomial), and verifies both strong-order memberships for every ordered interval-menu pair in the three-market model. The local run passed 396 gain comparisons and 2,843 strongly ordered menu pairs. The algebraic proof above, not the bounded fixture, establishes the general implications.

```python
from fractions import Fraction
from itertools import combinations_with_replacement, product

markets = [(1, 8, 1), (2, 8, 1), (3, 9, 2)]
menus = [set(range(1, 7)), set(range(2, 8)), set(range(3, 9))]
c = 1


def objective(m, p):
    _, b, r = m
    return (p - r) * (b - p)


def profit(m, p):
    a, b, r = m
    assert a < b and a <= p <= b
    sale = Fraction(b - p, b - a)
    return p * sale + r * (1 - sale) - c


def argmax(menu, value):
    values = {p: value(p) for p in menu}
    best = max(values.values())
    return {p for p, v in values.items() if v == best}


def winners(m, menu):
    by_objective = argmax(menu, lambda p: objective(m, p))
    assert by_objective == argmax(menu, lambda p: profit(m, p))
    return by_objective


def strong(left, right):
    return all(min(p, q) in left and max(p, q) in right
               for p, q in product(left, right))


u_rows = [[objective(m, p) for p in sorted(s)] for m, s in zip(markets, menus)]
assert u_rows == [[0, 6, 10, 12, 12, 10], [6, 10, 12, 12, 10, 6],
                  [6, 10, 12, 12, 10, 6]]
A = [winners(m, s) for m, s in zip(markets, menus)]
assert A == [{4, 5}, {4, 5}, {5, 6}]
profits = [max(profit(m, p) for p in s) for m, s in zip(markets, menus)]
assert profits == [Fraction(12, 7), Fraction(2), Fraction(3)]
assert strong(menus[0], menus[1]) and strong(menus[1], menus[2])
assert strong(A[0], A[1]) and strong(A[1], A[2])
assert [min(s) for s in A] == [4, 4, 5] and [max(s) for s in A] == [5, 5, 6]
assert [(p, q) for p, q in product(sorted(A[0]), sorted(A[1])) if p > q] == [(5, 4)]
assert all(p <= q for p, q in product(A[1], A[2]))
small, large = {6, 7}, {4, 5, 6, 7}
assert small < large and not strong(small, large)
assert winners(markets[0], small) == {6} and winners(markets[1], large) == {4, 5}
assert not strong({6}, {4, 5})

for m, p, q in product(markets, range(11), range(11)):
    xp, yq = objective(m, p), objective(m, q)
    low, high = objective(m, min(p, q)), objective(m, max(p, q))
    assert low > xp or yq <= high
    assert low >= xp or yq < high


def intervals(m):
    a, b, _ = m
    for lo, hi in combinations_with_replacement(range(a, b + 1), 2):
        s = set(range(lo, hi + 1))
        yield s, winners(m, s)


counts = {"gain comparisons": 0, "strongly ordered menu pairs": 0}
for m, n in combinations_with_replacement(markets, 2):
    assert all(x <= y for x, y in zip(m, n))
    for p, q in combinations_with_replacement(range(11), 2):
        g, h = (objective(t, q) - objective(t, p) for t in (m, n))
        assert g == (q - p) * (m[1] + m[2] - p - q)
        assert h == (q - p) * (n[1] + n[2] - p - q)
        assert h >= g and (g < 0 or h >= 0) and (g <= 0 or h > 0)
        counts["gain comparisons"] += 1
    for (s, a), (t, b) in product(intervals(m), intervals(n)):
        if strong(s, t):
            assert strong(a, b)
            assert min(a) <= min(b) and max(a) <= max(b)
            if n[1] + n[2] > m[1] + m[2]:
                assert max(a) <= min(b)
            counts["strongly ordered menu pairs"] += 1

print("Full argmax sets:", [sorted(s) for s in A])
print("Best profits:", [str(x) for x in profits])
print("Downward optimal choice 5 -> 4 verified; none on the next move.")
print("Exact checks:", counts)
```

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-monotone-maximizers.md
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ComparativeStatics/MilgromShannon.lean
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ForMathlib/Order/StrongSetOrder.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/ComparativeStatics/UniformPricing.lean
[6] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[7] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/CONTRIBUTING.md
[9] https://github.com/matheconlib/matheconlib/tree/084f860affe32ba568c666b9fceceeeb7cc7591d
[10] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[11] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[12] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[13] https://github.com/econman-aristotle/matheconlib-ai-lab/issues
[14] https://github.com/matheconlib/matheconlib/pulls
[15] https://github.com/matheconlib/matheconlib/issues/74
[16] https://github.com/matheconlib/matheconlib/issues/375
[17] https://github.com/matheconlib/matheconlib/pull/80
[18] https://github.com/matheconlib/matheconlib/pull/379
[19] https://github.com/matheconlib/matheconlib/pull/394
[20] https://github.com/matheconlib/matheconlib/pull/575
[21] https://github.com/matheconlib/matheconlib/pull/607
[22] https://github.com/matheconlib/matheconlib/pull/610
[23] https://github.com/matheconlib/matheconlib/issues/411
[24] https://github.com/matheconlib/matheconlib/pull/424
[25] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/ValueDistribution/UniformPricingGrid.lean
[26] https://github.com/matheconlib/matheconlib/issues/611
[27] https://github.com/matheconlib/matheconlib/issues/617
[28] https://github.com/matheconlib/matheconlib/issues/110
[29] https://github.com/matheconlib/matheconlib/pull/205
[30] https://github.com/matheconlib/matheconlib/issues/509
[31] https://github.com/matheconlib/matheconlib/pull/428
[32] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ValueDistribution/UniformPricingGrid.lean
