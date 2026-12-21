# `validation-all-purchase-prices` — a flatter scarcity curve and the zero-baseline endpoint

**AI-assisted contribution. Verification:** pinned-source inspection, Git merge-ancestry and live PR changed-path checks, the lab report layout check, and the embedded exact Python fixture. The changed model is proved below by hand; no new Lean compilation, remote checker result, or maintainer acceptance is claimed.

## Model and domain

The brief asks for a changed-scale example with proved domain and strategy conditions, then a separate endpoint calculation.[1] The lab accepts a report for this task; the research workflow pins MathEconLib at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, which is the source revision used here.[2][3]

Change **only the scarcity slope** from `α = 1` to `α = 1/4`. Keep two independent private values uniform on `[0,2]`, the strict highest-purchase prize rule (ties leave the prize unallocated), scarcity intercept `φ̄ = 3`, and production cost `c = 0` per unit, with no additional prize-production charge. First keep the original posted price `p = 2`; then vary price holding those primitives fixed to check the candidate optimum and the endpoint. The fixed-price original is `UniformTwoBidder.model` with `strategy(v)=1/6+v/2`; its expected aggregate purchases and actual monetary profit are `4/3` and `8/3`.[4][6]

For the changed auction, the resale schedule is `φ(B)=3−B/4`: affine, continuous and strictly decreasing. The posted price must be positive. Against the common strategy `β`, a real purchase `b` pays the seller `p b` and receives resale value `b φ(b+β(W))`, where `W` is the opponent's value. The strict allocation indicator is measurable and in `[0,1]`; signed real deviations are used just as in the original example, so the best-response result also covers the nonnegative-purchase restriction. The product law has measurable, pointwise bounded types with common lower and upper bounds `0,2`, and both marginals are atomless. The pin's `UniformProbability.independent_values`, `identical_values`, `value_mem`, `noAtoms_value`, `hasPDF_value`, `cdf_value` and `integral_value` supply precisely the unchanged probability facts: `F(v)=v/2` on the support and `E[V]=1`.[5][6]

The benchmark sign and scale are fixed independently of the posted price: for `0≤v≤2`, `b_AP(v) = vF(v) − ∫₀ᵛ F(t)dt = v²/4`, hence `√b_AP(v)=v/2` and `M=E[√b_AP(V)]=1/2`. These are the `Auction.allPayBid_uniform` specialization and the moment used by `Auction.expectedSqrtAllPayBid`; the benchmark is not the purchase strategy. The pin's references distinguish the standard benchmark from Kominers's all-purchase analysis.[7][10][12]

## Prove the strategy before using the interior formula

Use the candidate `β(v)=a+v` on `[0,2]` (and its affine extension as a real function). The slope is the natural scale `√b_AP(v)/√α=v`; we verify the candidate independently of the interior theorem. The strategy is continuous, measurable, strictly increasing and bounded on the type support. Its mean is `μ=a+1`, and each bidder's purchases, quadratic net cost at a fixed deviation, and realized equilibrium receipts are integrable. Independence gives the same opponent law at each own value, including endpoints via the constant belief on the support. The exact interim net cost is

`C(b)=p b−b E[φ(b+β(W))]=b²/4+K b`, with `K=p−3+(a+1)/4`.

This is the same quadratic as `LinearScarcityAuction.K_linear` and `p_strat_eq_quadratic`.[8] Requiring the unconstrained cost minimizer for type zero to be the minimum prescribed purchase gives `a=−2K`. Solving against the *same* strategy yields `a=(11−4p)/3`, `K=−a/2`, so the strict interior domain of this construction is **`0<p<11/4`**. Equivalently `3−p > (n−1)√α M = 1/4`. The requirement `p>0` comes from the specification; extending the formula beyond `11/4` does not produce an interior strategy.[4][10]

Here is the incentive proof, valid also at `a=0`. Strict allocation and atomlessness give `q(b)=clip((b−a)/2,0,1)` even at `b=a` or `a+2`. Write `x=b−a`; then `C(b)=(x²−a²)/4`. At the prescribed bid, `U(v)=(a²+v²)/4`. For every real `b`, subtract the deviation payoff `v q(b)−C(b)` from `U(v)`:

| Deviation | Utility loss relative to `β(v)` |
|---|---:|
| `x≤0` | `(v²+x²)/4` |
| `0≤x≤2` | `(x−v)²/4` |
| `x≥2` | `((2−v)²+x²−4)/4` |

Each loss is nonnegative for every `v∈[0,2]`; in particular a deviation to another supported type `w` loses `(v−w)²/4`. At `v=0`, `U(0)=a²/4=K²/(4α)`. Thus both bidders satisfy the type-deviation condition and, more strongly, optimality against every real bid. For `0<p<11/4`, `K<0` and the full `LinearScarcityAuction.IsInteriorRegimeStrategy` contract holds (measurability, strict monotonicity on the type interval, representative-bidder type IC, strict `K<0`, and that lowest-type utility). The probability and auction structure assumptions are as above; integrability follows from bounded purchases and is not an additional field of this contract.[6][8][10]

## Interior quantity, receipts and optimum

At `p=2`, the resulting strategy is **`β(v)=1+v`**, `μ=2`, `K=−1/2` and `U(0)=1/4`, with purchases in `[1,3]`. The contracts of `LinearScarcityAuction.interior_regime_strategy_eq_allPayBid`, `expectedAggregateBid_eq_interiorMeanQuantity` and `bundledProfit_eq_sellerProfitInterior` now apply mathematically. They predict `β(v)=−K/(2α)+√b_AP(v)/√α`, `Q(p)=2(3−p)/(3α)+4M/(3√α)=(8/3)(7/2−p)`, and `Π(p)=(p−c)Q(p)`. Independently, linearity of expectation gives `Q=E[β(V₀)+β(V₁)]=2(a+1)=4`, and gross seller receipts at `p=2` give **`Π=8`**. The bridge `Auction.bundledProfit_eq_integral_profit` concerns the monetary mechanism's transfers, not the scalar bidders' net costs.[10][11]

The formula's unique maximizer is `p*=(3+0+2√α M)/2=7/4`, with exact gap `(8/3)(p−7/4)²`. The strict condition for the optimizer is `3−c>2n√α M=1`, and `0<7/4<11/4`; substituting into the proved strategy gives `a=4/3`, `K=−2/3` and `U(0)=4/9`. Thus this price is realized by a verified interior strategy with **`β(v)=4/3+v`, `Q=14/3`, `Π=49/6`**. At `p=2` the exact profit loss relative to `p*` is `1/6`. The pin's `AllPurchase.optimalPriceInterior_in_interior_regime`, `sellerProfitInterior_optimal_sub`, and `LinearScarcityAuction.bundledProfit_eq_interior_optimum_iff` separate algebraic maximization from attaining it in the auction. The named upper bound is for supplied interior strategies; neither it nor this calculation compares all equilibrium regimes or establishes uniqueness of the entire auction equilibrium.[10]

## Endpoint: positive price, zero baseline

At **`p=11/4`**, compute separately with `β(v)=v`, `μ=1`, `K=11/4−3+1/4=0`, `U(0)=0` and `C(b)=b²/4`. The three loss inequalities still apply with `a=0`; thus monotonicity, integrability and even unrestricted best-response optimality survive. Here the boundary form `LinearScarcityAuction.boundary_regime_strategy_auction` has `K≥0`, the zero lowest-type utility hypothesis, nonnegative strategy and nonnegative induced all-pay bid (the same benchmark, since `q(β(v))=v/2`); its root is `√(b_AP(v)/α)=v`.[9]

Direct integration and the gross receipt identity therefore still prove **`Q=2`, `Π=11/2`**. The numerical root, quantity and profit agree with evaluating the interior expressions at the endpoint, but the interior auction-level theorems do **not** prove these endpoint identifications: they require `K<0`, while equality holds in the price cutoff. The algebraic profit gap identity still holds there since it needs only `α>0` and `n≥1`; the observed gap is `49/6−11/2=8/3`, with actual endpoint receipts identified by the separate argument. Just above the endpoint the continuation has `a<0`, `K>0`; this is a failure of the interior contract, not a claim of nonexistence of boundary equilibria.[9][10][11]

## Exact execution

Run the following single block with Python 3, or use the campaign report checker to extract and run it. It integrates the continuous uniform law using exact rational antiderivatives (not Monte Carlo), compares the seller's two accounting routes under actual equilibrium purchases, and checks the piecewise incentive identity at exact test points including both joins and off-range negative and large bids. The inequalities for every real bid are established by the proof above, not inferred from a grid.

```python
from fractions import Fraction as F
from itertools import product
from math import isqrt

N, TOP, PHI, COST = 2, F(2), F(3), F(0)

def uniform_poly(*coeffs):
    # Coefficients in ascending powers for an integral divided by TOP.
    return sum(c * TOP**k / (k+1) for k, c in enumerate(coeffs))

def fixture(alpha, p, expected):
    root = F(isqrt(alpha.numerator), isqrt(alpha.denominator))
    assert root > 0 and root**2 == alpha and p > 0
    # b_AP(v) = v * v/TOP - integral(t/TOP, t=0..v).
    ap_coeff = 1/TOP - 1/(2*TOP)
    assert ap_coeff == F(1, 4)
    moment = uniform_poly(F(0), F(1, 2))
    slope = F(1, 2)/root
    # Solve K = -2 alpha a using the mean of this very strategy.
    a = (PHI - p - alpha*slope*uniform_poly(F(0), F(1))) / (3*alpha)
    mu = uniform_poly(a, slope)
    second = uniform_poly(a*a, 2*a*slope, slope*slope)
    K = p-PHI+alpha*mu
    assert K == -2*alpha*a
    cutoff = PHI - (N-1)*root*moment
    assert (K < 0) == (p < cutoff)
    assert (K == 0) == (p == cutoff)
    assert a >= 0
    q_total = 2*mu
    profit = (p-COST)*q_total
    p_star = (PHI+COST+2*root*moment)/2
    q_alg = N*(PHI-p)/(alpha*(N+1)) + 2*N*moment/((N+1)*root)
    opt_alg = N/(alpha*(N+1))*(p_star-COST)*(PHI+2*root*moment-p_star)
    assert q_total == q_alg
    assert opt_alg-profit == N/(alpha*(N+1))*(p-p_star)**2
    # E[B^2] uses independence. Compare gross receipts to net costs plus resale.
    resale = PHI*q_total - alpha*(2*second+2*mu**2)
    net = 2*(alpha*second + K*mu)
    assert net+resale-COST*q_total == profit
    span = slope*TOP
    assert alpha*span**2 == 1
    for v, x in product(map(F, (0, '1/3', 1, '5/3', 2)),
                        (-a-1, -span, F(0), span/3, span/2, span, span+1)):
        b = a+x
        q = min(F(1), max(F(0), x/span))
        utility = v*v/4 + alpha*a*a
        loss = utility - (v*q - (alpha*b*b + K*b))
        identity = (v*v/4 + alpha*x*x if x <= 0 else
                    alpha*(x-slope*v)**2 if x <= span else
                    (TOP-v)**2/4 + alpha*(x*x-span*span))
        assert loss == identity >= 0
        bid = a+slope*v
        assert v*v/TOP - (alpha*bid**2 + K*bid) == utility
        assert alpha*(bid-a)**2 == ap_coeff*v*v
    signature = (a, slope, mu, K, alpha*a*a, q_total, profit)
    assert signature == tuple(map(F, expected))
    print(f'alpha={alpha}, p={p}: a,slope,mean,K,U0,Q,profit = '
          + ', '.join(map(str, signature)))
    return cutoff, p_star

fixture(F(1), F(2), ('1/6','1/2','2/3','-1/3','1/36','4/3','8/3'))
cutoff, optimum = fixture(F(1,4), F(2), (1,1,2,'-1/2','1/4',4,8))
assert (cutoff, optimum) == (F(11,4), F(7,4))
fixture(F(1,4), optimum, ('4/3',1,'7/3','-2/3','4/9','14/3','49/6'))
fixture(F(1,4), cutoff, (0,1,1,0,0,2,'11/2'))
assert F(11,4) + F(1,100) > cutoff
assert (11-4*(cutoff+F(1,100)))/3 < 0
print('Exact baseline, changed-scale interior and optimum, and K=0 endpoint passed.')
```

## Coordination and scope

The catalogue snapshot is dated 2026-12-11. In the 2026-12-14 GitHub read, upstream issue #46 was still open, but its original “neither imports it nor proves a statement linking the two” pricing observation predates merged #122 (`b0c6f35c648a3f20b00b7d8d074b8c491ab83932`), which changed `OptimalPricing.lean` and added the uniform probability and two-bidder examples. Issue comments and timeline point to #122 and its welfare companion #121 (`51b63c50c335d97ccb45d9021d04992bfa37fc9d`); both merge commits are ancestors of the pin.[13][17][18]

Issue #239 is closed; its original seller-transfer problem is not the pinned interpretation.[14]
PR #271 (`67ff24ca6fcd31963f03997487486129b7fbc7f9`) merged and was reverted by #297 (`f379e22088caa905e95701e1f820696a4c40b01c`).[19][20]
PR #298 (`918fb6063990042d5c1ac98237e8bf9e3e601e82`) landed the reviewed repair and touched `Spec`, `BidderModel`, `OptimalPricing`, `RevenueDecomposition` and the uniform example.[21]
All three merge commits are ancestors of the pin; the inspected sources explicitly separate gross receipts and resale.[4][11]
The migration issue #278 remains open.[16]
The broader design issue #272 also remains open; its December 5 prototype comment reports the **original** `β(v)=1/6+v/2` and receipts `8/3`, not the scale and endpoint used here.[15]

Merged #485 (`e11023ea79861540308f225233368feebf8d4e4d`) is an ancestor of the pin and updated the uniform example for per-bidder atomlessness. In the live 100-open-PR changed-path scan (drafts included), #487 was the only PR touching an `AllPurchase` path: it was open/non-draft at `ac5056144a27703f4284f40568ec08e485ddd39b`, changing `BidderModel`, `Interim`, `ExplicitSolutions` and `LinearScarcity` among its 12 files. Its conditional-belief example is correlated, not this independent pricing validation; no merge is attributed to it. A Git diff from the pin to observed upstream `main` (`084f860affe32ba568c666b9fceceeeb7cc7591d`) found no changed paths in the all-purchase auction modules, mechanism or examples.[22][27]

The local downstream baseline listed no PR or proof target for this ID. The fresh lab scan found no exact task in issue results, no matching artifact among 20 current PRs (three drafts; complete changed-file listings), no `research-work/` path on live `main` (`915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`), and no receipt or exact match in the acceptance register or public review index. This is a report-only local validation, not a public submission or acceptance.[23][24][25][26]

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-all-purchase-prices.md
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/AllPurchase/Basic.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/AllPurchase/UniformProbability.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/AllPurchase/UniformTwoBidder.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/UniformDistribution.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/LinearScarcity.lean
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/ExplicitSolutions.lean
[10] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/OptimalPricing.lean
[11] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/RevenueDecomposition.lean
[12] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/AuctionReferences.md
[13] https://github.com/matheconlib/matheconlib/issues/46
[14] https://github.com/matheconlib/matheconlib/issues/239
[15] https://github.com/matheconlib/matheconlib/issues/272
[16] https://github.com/matheconlib/matheconlib/issues/278
[17] https://github.com/matheconlib/matheconlib/pull/121
[18] https://github.com/matheconlib/matheconlib/pull/122
[19] https://github.com/matheconlib/matheconlib/pull/271
[20] https://github.com/matheconlib/matheconlib/pull/297
[21] https://github.com/matheconlib/matheconlib/pull/298
[22] https://github.com/matheconlib/matheconlib/pull/487
[23] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[24] https://github.com/econman-aristotle/matheconlib-ai-lab/issues?q=validation-all-purchase-prices
[25] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[26] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[27] https://github.com/matheconlib/matheconlib/pull/485
