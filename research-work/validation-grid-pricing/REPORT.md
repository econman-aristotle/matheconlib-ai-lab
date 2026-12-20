# `validation-grid-pricing` — Better coverage need not raise attainable profit

**AI-assisted contribution.** The seller's grid covers the feasible interval with exact radius **1**. The best grid quote is **6**, earning **7/2**, versus **85/24** at the continuous quote **11/2**. The exact loss is **1/24**; the pinned cover theorem certifies an upper bound of **7/6**. The same grid lets us distinguish reducing the worst uncovered gap from improving the seller's own price.

## Model and the exact cover

A risk-neutral seller posts one price to a single buyer with value uniform on $[2,8]$. The buyer accepts when value is at least the posted price; equality has zero probability. The seller pays an unconditional acquisition cost $c=1/2$ and retains a continuation value $r=3$ if no sale occurs. The continuous feasible price set is $[2,8]$, with $2<8$. On this interval, the survival probability is $(8-p)/6$, so the pinned seller-profit formula gives $\Pi(p)=5/2+(p-3)(8-p)/6$.[3][4]

Use $G=\{2,3,19/4,6,8\}$. All quotes are feasible, both endpoints occur, and the finite nonempty set attains a maximum. This is the nonuniform-cover comparison requested by the brief.[1]

For a nonempty sorted grid contained in $[a,b]$, the least covering radius is the maximum of the two endpoint distances and half of every consecutive gap. Indeed, each point in a gap is within half the gap of some endpoint. At its midpoint no other grid quote can be nearer; outside the extreme grid quotes the farthest points are the support endpoints. Endpoint inclusion makes both endpoint distances zero in this example, but the library's general cover theorem needs a genuine cover and feasibility, not endpoint inclusion.[2][5]

Here the gaps are $1,7/4,5/4,2$, so $\delta=1$. The midpoint $7$ of $[6,8]$ is at distance $1$ from both adjacent quotes and at least $1$ from every other quote. This proves minimality; it is not only an upper estimate on the radius.

## Attained values and the two bounds

The unconstrained stationary price $(8+3)/2=11/2$ is strictly within the feasible interval. Completing the square gives $\Pi(p)=85/24-(p-11/2)^2/6$ on that interval. Thus the continuous optimum is attained there and the grid optimum is the feasible quote nearest the stationary price. In particular $11/2$ lies between $19/4$ and $6$, which are $3/4$ and $1/2$ away respectively. The pinned `uniformOptimalPrice_eq_peak` and `isMaxOn_sellerProfit_uniformInterval` also give the continuous maximizer.[4]

| Quote | Profit |
|---:|---:|
| $2$ | $3/2$ |
| $3$ | $5/2$ |
| $19/4$ | $331/96$ |
| $6$ | $7/2$ |
| $8$ | $5/2$ |
| $11/2$ (continuous optimum) | $85/24$ |

The pinned Lipschitz constant on $[2,8]$ is $L=\max\{|8+3-2\cdot2|,|8-3|\}/(8-2)=7/6$. Apply `sellerProfit_uniformOptimalPrice_sub_mem_of_isCover`: the cover gives a quote within $\delta$ of the continuous maximizer, Lipschitz continuity controls its value loss, and the maximizing grid quote is no worse than that quote. Feasibility prevents a negative loss. Thus $0\le\Pi(11/2)-\Pi(6)\le7/6$.[2][5]

For **this example** completing the square gives the smaller upper bound $\delta^2/6=1/6$, and the actual distance $1/2$ gives the exact loss $(1/2)^2/6=1/24$. Neither bound is tight on this grid: the largest gap is elsewhere. A stationary price clipped to a nonstationary support endpoint would require a different square-only argument. The pinned public guarantee is the Lipschitz bound, and the separate open PR already proposes the general quadratic guarantee for a feasible stationary price.[5][10][11]

## If one more quote can be added

| Extra quote | Radius | Best price | Exact loss | Pinned Lipschitz bound |
|---:|---:|---:|---:|---:|
| none | $1$ | $6$ | $1/24$ | $7/6$ |
| $7$ (midpoint of largest gap) | $7/8$ | $6$ | $1/24$ | $49/48$ |
| $11/2$ (continuous optimum) | $1$ | $11/2$ | $0$ | $7/6$ |

Splitting the $[6,8]$ gap improves worst-case coverage but leaves the profit-maximizing choice and value unchanged for this seller. Adding the optimal quote changes the seller's attainable value by exactly $1/24$ without improving the global cover. For a seller facing a fixed charge for adding one quote and the stated demand, $1/24$ is the break-even charge for inserting the optimum; this does not rank the two grid changes for a different buyer distribution or an unknown optimum.

## Source pin and overlap

The research pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. The pricing architecture separates the underlying value distribution from the posted-price client; the generic cover API is a separate value comparison, not a new pricing or demand model.[2][7]
Issue #411 is closed by merged #424 (`e34d01a108553e012f27bbf287f80d8156968d7b`), ancestral to both the pin and sampled upstream `main` `084f860affe32ba568c666b9fceceeeb7cc7591d`. At the pin, the library example has the equally spaced grid $\{0,1/3,2/3,1\}$ with two tied grid optima and exact loss $1/36$. Our grid is nonuniform, has a unique grid optimum, and compares two distinct uses of one additional quote.[6][8][9]
The five Lean starting paths are unchanged between the two revisions. The architecture note did change, adding the stochastic-dominance row rather than changing the grid contract.[12]
Of 100 open PRs including 32 drafts, the complete changed-path sweep found #575 at exact head `ff8ed134c108cd4e5f25e3af710f7374ad8ebc2f` touching the grid core and example. It proposes the quadratic certificate for a stationary feasible price and its tight symmetric regression. Issue #617 separately proposes treatment of clipped endpoints. Neither is a dependency. This submission uses the existing Lipschitz theorem and a distinct grid-design comparison, not a replacement or a claim of a new general quadratic result.[10][11][13]
The downstream pull-request paths, acceptance register and public research index had no work for this exact task at the audited snapshot.[14][15][16]

## Reproduction

`Proof.lean` exports `EconSolveResearch.result`: exact minimum cover radius, feasibility and endpoint membership, the continuous and unique grid maxima, the exact loss, and the pinned Lipschitz bound. With the research pin checked out, build `MathEconLib.ValueDistribution.UniformPricingGrid` and compile with the pinned toolchain and warnings as errors. The local Lean 4.36.0 compile and separate named-theorem audit passed; the only axioms reported were `propext`, `Classical.choice`, and `Quot.sound`. The refinements in the table are checked by the fixture, not by this Lean certificate. No remote research check or maintainer acceptance is claimed.

Run the exact Python fixture below. It computes the candidate prices, payoffs, extremal covering witnesses and grid refinements. The interval argument above establishes coverage over real prices rather than just over the points tested here.

```python
from fractions import Fraction as F


a, b, r, c = F(2), F(8), F(3), F(1, 2)
G = [a, F(3), F(19,4), F(6), b]
pstar = (b+r)/2
assert a < pstar < b


def profit(p):
    assert a <= p <= b
    s = (b-p)/(b-a)
    return p*s + r*(1-s) - c


def radius(grid):
    assert grid == sorted(set(grid)) and a <= grid[0] <= grid[-1] <= b
    return max([grid[0]-a, b-grid[-1]] + [(hi-lo)/2 for lo,hi in zip(grid,grid[1:])])


def dist_to_grid(p, grid):
    return min(abs(p-q) for q in grid)


Lv = max(abs(b+r-2*a),abs(b-r))/(b-a)
assert Lv == F(7,6) and profit(pstar) == F(85,24)
assert [profit(q) for q in G] == [F(3,2),F(5,2),F(331,96),F(7,2),F(5,2)]
assert dist_to_grid(F(7), G) == radius(G) == 1
assert (pstar-G[2],G[3]-pstar) == (F(3,4),F(1,2))

for name, grid, expected in (
    ('base', G, (F(1),F(6),F(1,24),F(7,6))),
    ('split largest gap', sorted(G+[F(7)]), (F(7,8),F(6),F(1,24),F(49,48))),
    ('add stationary quote', sorted(G+[pstar]), (F(1),pstar,F(0),F(7,6))),
):
    delta = radius(grid)
    critical = [a,b] + [(lo+hi)/2 for lo,hi in zip(grid,grid[1:])]
    assert max(dist_to_grid(p,grid) for p in critical) == delta
    best = max(profit(p) for p in grid)
    winners = [p for p in grid if profit(p)==best]
    assert len(winners)==1
    for p in grid + critical + [pstar]:
        assert profit(pstar)-profit(p) == (p-pstar)**2/(b-a)
    loss = profit(pstar)-best
    assert 0 <= loss <= delta**2/(b-a) <= Lv*delta
    assert (delta,winners[0],loss,Lv*delta) == expected
    print(f'{name}: radius={delta}, optimal quote={winners[0]}, loss={loss}, Lipschitz bound={Lv*delta}')
```

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-grid-pricing.md
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ForMathlib/Topology/MetricSpace/CoverMax.lean
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ValueDistribution/Uniform.lean
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ValueDistribution/UniformPricing.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ValueDistribution/UniformPricingGrid.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/ValueDistribution/UniformPricingGrid.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/PricingArchitecture.md
[8] https://github.com/matheconlib/matheconlib/issues/411
[9] https://github.com/matheconlib/matheconlib/pull/424
[10] https://github.com/matheconlib/matheconlib/pull/575
[11] https://github.com/matheconlib/matheconlib/issues/617
[12] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[13] https://github.com/matheconlib/matheconlib/pulls
[14] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[15] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[16] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/3a509ac99ed73428178a4c01714e7d3342b35097/data/reviews.json
