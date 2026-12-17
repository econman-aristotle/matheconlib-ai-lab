# Mechanism roadmap audit: bidder incentives do not identify seller receipts

**EconSolve:** `roadmap-mechanisms` · report-only revision on PR #16 · coordination checked 2026-12-17 UTC.[1][3][50]

**Result.** The pinned two-bidder all-purchase example has expected gross seller receipts of `8/3`. Raising the posted price from 2 to 3 and adding 1 to per-edition resale value leaves *all* bidder payoffs and deviations unchanged, yet raises expected gross receipts to `4`. Both economies have the same prior, purchase strategy, allocation rule, interim net-cost menu and lowest-type utility. The bidder menu omits aggregate resale value; it cannot, by itself, recover gross seller revenue.

**New boundary test.** With the same gross-cash ceiling `23/9` per bidder, the price-2 equilibrium remains feasible and still yields `8/3`. At price 3, the strategy changes to `min(5/27+v/2,23/27)`, and gross receipts are `34/9`, not the uncapped `4`. Equal net costs on the common actions do not transport the equilibrium: higher types hit the cap and low types change their purchases in response. This is a change in feasible actions, not in beliefs or the tie rule.

**Scope of the revision.** On `274cb08d`, the public AI summaries disagree on the role of equal feasible actions. That hypothesis is sufficient for transporting the entire best-response problem, not required for the pointwise accounting identity and not necessary for a particular optimizer to survive a restriction. The analysis below separates those claims and solves a binding-cap control rather than merely naming a missing action.[70]
The previous scope review on `bbfea91e` concerned the source trace; the two workstreams are reconciled in Section 1. The second-price results are a separate test of the information contract, not a premise for the accounting result.[64][10]

**AI-assisted contribution. Verification:** read-only GitHub coordination, merge ancestry and source checks at the research pin; exact-rational Python fixture and lab artifact-layout validation on the report. No Lean theorem is submitted or checked here.

## 1. From deterministic incentives to all-purchase cash flows

**Deterministic incentive track.** `Mechanism.IsDSICWith` holds the true type profile fixed and varies the opponents' actions and the player's deviation. `IsExPostICWith` holds the opponents to their prescribed strategies. Neither averages over a prior nor chooses an outside option. In the pinned `PostedPriceUtility.truthful_participation` example, the strategic payoff evaluates the outcome and signed transfer at the true type; utility is `w/(1+w)`. Abstention keeps wealth 2 and yields `2/3`. Purchase at 1 yields `3/4` for value 2 and `1/2` for value 0. Thus it is rational to buy only for the high type; the comparison is with actual exit, not utility normalized to zero.[24][26][27]

**All-purchase accounting track.** The pinned `Mechanism.payment` negates the signed transfer and `Mechanism.revenue` negates the sum of those transfers. For a purchase vector `b` and total `B`, `AllPurchaseSpec.transfer_eq` sets the transfer to `−p bᵢ`; `resaleValue` puts `φ(B)bᵢ` in the bidder's outcome value, not in the seller's transfer. Thus `utility_eq` gives `vᵢ qᵢ(b) − (p−φ(B))bᵢ` while `revenue_eq` gives `pB`, including charges to bidders who lose or tie. `AllPurchaseBidderModel.toNetCostAuction` instead uses the net cost as its auxiliary payment, and `utility_toMechanism` preserves *utility*, not equality of these payment fields.[67][28][29]

**Information and outside option in the worked example.** Under independent uniform values on `[0,2]`, the pinned `UniformTwoBidder.interim_payment` obtains `b²−b/3` for a fixed own purchase `b`, averaging over the rival's strategy `β(v)=1/6+v/2`. The cutoff probability is `q(b)=clamp(b−1/6, 0, 1)`. The interim application is `BidderProblem.payoff = v*q−cost`; it is not the cash-flow identity. A zero purchase has payoff zero because the rival always purchases at least `1/6`. The lowest type can instead obtain `1/36` at purchase `1/6`; it is not legitimate to impose zero lowest-type utility. Pinned `universalIC` covers every real bid, not just mimicking a type in `[0,2]`.[30][68]


### What shipped and what remains in review

The December 11 coordination snapshot lists roadmap #223 as open, and the dated roadmap text still says deterministic IC #337 and all-purchase accounting #298 are open and unmerged.[5][59]
The PR records show that both merged separately on November 24.[13][17]
The earlier accounting PR #271 was reverted by #297.[23][42]
Both landing commits are ancestors of the research checker pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`.[13][17][34]
The scoped auction, mechanism, Bayesian, single-parameter and worked-example files were unchanged at upstream main `1ff07048564646f798756b397d2c72a7afbaf771` and remain unchanged at the refreshed main `619073b0de16a9ab61f0027f317432385acda98a`.[34][65][71]
The merge records establish delivery of the two slices, not completion of the roadmap.[5][13][17]

- **In review on the incentive side:** #367 transports deterministic IC and gives a private-values converse; it does not change all-purchase cash flows. #237's generic deterministic outside-option interface is distinct; the pinned posted-price and priority examples already show explicit exit without that interface.[16][9][25]
- **In review on the conditional side:** #487's #212 adapter tests correlated incentives at a positive-mass type, and #339 guards interim best responses. Neither implements the #272 shared accounting interface.[6][18][19]
  #437, #707 and draft #709 treat finite conditional expectation, finite-prior belief construction and agreement at positive-mass types. #762 compares slice averages for one affiliated weight function, not gross receipts across different economies. These drafts and open changes are not treated as pinned imports.[54][55][56]
  The single-weight slice comparison remains distinct from the prior comparisons below.[63]
- **Remaining accounting question under #272:** the issue proposes a common quantity/net-cost reduction, describes working local prototypes, and calls for a separate gross-receipt bridge. There is no `SingleParameter.Menu` in the audited upstream main tree and no open implementation PR linked in the paginated #272 timeline. The smallest useful acceptance test is to require the bridge to distinguish two all-purchase mechanisms that agree on the whole bidder menu.[10][65]

## 2. Smallest open test: can the shared menu recover gross receipts?

**What has to stay fixed depends on the claim.** The accounting identity is pointwise and needs no feasibility comparison. To transport the *whole* best-response problem by equality of objectives, match each bidder's feasible actions as well as prize allocation on every action profile, opponent strategy and beliefs, including no prize on highest ties. If one action set is a subset of the other, an old maximizing action that remains feasible is still optimal against the same opponent strategy. It need not survive; if opponents change actions, their induced interim menus must be evaluated again. The pinned quasilinear model has real-valued actions, with no separate gross-cash ceiling. Its `φ` is an outcome valuation, not money available to finance a purchase.[28][30]

Take the pinned primitives `p=2`, `φ(B)=3−B` and their shifted version `p'=3`, `φ'(B)=4−B`. Both prices are positive and the schedules are strictly decreasing. For every purchase profile (not only on equilibrium), the net cost in both models is `(B−1)bᵢ`. Hence valuation minus payment, all same-profile deviations, interim objectives, and the value of the zero-purchase option agree. With the same beliefs, the original all-real optimality proof transports by equality of its objective. At the profile `(1/2,1/2)` the two net costs are zero and neither bidder wins the prize, but the seller collects 2 or 3. As a control, raising price without shifting resale raises net cost by `bᵢ`; at value zero the old purchase `1/6` then yields `−5/36`, while buying zero still yields zero.

Under `β`, the total has mean `4/3` and variance `1/6`, by independence and the variance of the uniform distribution. Consequently `E[(B−1)B]=11/18`. The gross receipt identity integrates as follows; the strategy is bounded on the type support, so all the displayed components are integrable.[30][66]

| Primitives | Expected total bidder net cost | Expected aggregate resale value | Expected gross seller receipts |
|---|---:|---:|---:|
| `p=2`, `φ(B)=3−B` | `11/18` | `37/18` | `8/3` |
| `p=3`, `φ(B)=4−B` | `11/18` | `61/18` | `4` |

For two comparisons with integrable components and equal aggregate net costs in expectation, **equal expected aggregate resale value is necessary and sufficient for equal expected gross receipts**. Equality of that offset is automatic when both ordinary-auction offsets are zero, but not a consequence of IC, equal boundary utility or a matched all-purchase menu. Within a single market with known fixed `p` and observed purchases, `pB` of course remains identified. This example varies price and resale primitives together; it is neither a price change in one fixed market nor a claim that the second price maximizes revenue.

**What is distinct.** #272 already proposes keeping an offset term and documents an unmerged prototype recovering the original `8/3`.[10]
This paired test is negative evidence for any shared interface that drops the offset: even equal allocation, equal costs and equal boundary utility on the *whole* menu are insufficient.
The adjacent lab work varies the prior, adds a fee that changes boundary utility, or changes scarcity slope and reoptimizes. None keeps the complete incentive menu fixed while receipts change.[69][57][58]

### Binding-cash control: same accounting rule, different best responses

Add a **pre-resale** cash ceiling `K=23/9` for each bidder, with feasible purchases `0≤b≤K/p`. No other rule changes: values remain independent uniform on `[0,2]`, resale is a noncash valuation at purchase, and strictly highest purchase wins. At `p=2` the ceiling on quantity is `23/18>7/6`. The old unconstrained equilibrium `β(v)=1/6+v/2` therefore remains an equilibrium of the restricted game, even though the permitted deviations have changed. With the same `K` at `p=3` the cap is `c=23/27<7/6`: `β` is infeasible for `v>37/27`. Keeping the low-price strategy while integrating the new cash transfers would not be an equilibrium comparison.

For the price-3 game use a candidate `b(v)=min(a+v/2,c)`. Writing `d=c−a`, the rival's mean is `m=c−d²/2` when `0<d<1`; matching the zero-type optimum requires `2a=1−m`, or `1+2d+d²/2=3c`. At `c=23/27` this gives `d=2/3` and `a=5/27`. The rival purchase distribution has unit density on `[a,c)` and mass `1/3` at `c`, because the cap binds from `v=4/3`. The mean is `m=c−(c−a)²/2=17/27`. Even at `b=c`, the win probability is `c−a=2/3`, not 1: ties at the cap get no prize. More generally on `[0,c]` it is `(b−a)₊`. Integrating the actual payoff against the rival gives `v(b−a)₊−b²+(1−m)b`, since price 3 and resale `4−B` still imply realized net cost `(B−1)b`.

Now `1−m=2a`. For `0≤b≤a` the payoff is `a²−(b−a)²` and attains its maximum there at `a`. For `a≤b≤c` the payoff is `a²+v²/4−(b−a−v/2)²`; the maximizing point on this interval is `min(a+v/2,c)` and achieves at least the payoff at `a`. Thus the candidate is a best response for **every** type against itself, including the atom and the threshold. Purchase zero still gives zero; the lowest type buys `5/27` and obtains `25/729`, rather than the uncapped `1/36`. Simply clipping the old strategy is not a solution: against that clipped rival the zero type has the unique best response `2233/11664>1/6`, which is feasible.

Expected gross receipts are `3·2m=34/9`. The same cap leaves the price-2 receipts at `8/3`; it lowers the price-3 receipts relative to `4` without erasing their difference from the price-2 receipts. No uniqueness across all equilibria or general liquidity theorem is claimed. For the shared interface in #272, keep **feasible actions**, **bidder net-cost payoff**, and **actual transfer** distinct. The first determines what may be optimized over; the second supports incentive proofs; the third, with the actual strategy and law, determines cash receipts. A shared bidder interface should not silently identify the cash ceiling with a ceiling on net cost.[10]

## 3. Separate information test: what the prior identifies

`Auction.conditionalUtility_eq_marginal` establishes `s * A.q i r - A.p i r` for the **specified** constant `A.independentBeliefs` kernel, with independent types, a unit-interval allocation and conditional integrability.[31]
Pinned `ConditionalBeliefs` instead admits any Markov kernel disintegrating the common prior: “the disintegration identity need not determine its values on sets of marginal measure zero.” Its `ae_eq` theorem gives almost-everywhere, not pointwise, equality. The full opponent law agreeing with the marginal on the declared domain (`OpponentBeliefsInvariantOn`) is sufficient for a pointwise bridge; equality of the particular integrals suffices if only those outputs matter.[32]

Fix the benchmark rule, truthful opponent, and values/reports in `[1,2]`. A bidder of type `s` reporting `r` against `t` wins only if `r>t`, pays `t` in that event, and otherwise pays zero. If `r<t`, the opponent wins and pays `r`; a tie has zero payments and no winner. All functions used here are bounded and measurable. Let `x=3/2`. With either independent uniform prior below, replace only the focal bidder’s row at `x` by a point mass at 2. For any measurable event in the joint space, integrating the two conditional probabilities of its section gives the same answer: their difference is supported on `{x}`, which has marginal mass zero. That modification can be made to any probability law supported on `[1,2]` at `x`; singleton replacement is measurable.

| Prior and conditional row at `s=r=x` | Focal win probability | Focal expected payment | Focal interim utility | Conditional gross seller receipts | Ex-ante gross seller receipts |
|---|---:|---:|---:|---:|---:|
| Uniform on `{1,2}`, constant row | 1/2 | 1/2 | 1/4 | 5/4 | 1/2 |
| Uniform on `{1,2}`, row replaced by `δ₂` | 0 | 0 | 0 | 3/2 | 1/2 |
| Continuous uniform on `[1,2]`, constant row | 1/2 | 5/8 | 1/8 | 11/8 | 4/3 |
| Continuous uniform on `[1,2]`, row replaced by `δ₂` | 0 | 0 | 0 | 3/2 | 4/3 |

**Statewise incentives.** Truthful bidding wins when winning yields positive surplus, loses when winning would incur a loss, and yields zero when `s=t`. This is a dominance argument at every realized opponent type, before beliefs enter. Integrating any row therefore preserves weak interim optimality of truth. It need not preserve strict comparisons: at `x`, reporting 1 is strictly worse under each constant row but ties with truth under `δ₂`. The example does not change the outside-option interface or prove a general IR result.

**Exactly when do two rows give the same conditional receipts?** With truthful reports at own type `s`, the bidder’s realized utility is `(s−t)₊`. The sum of both payments is `min(s,t)` off ties and zero on ties. Pointwise, these two quantities add up to `s·1{t≠s}`. Thus for *any* probability row `ν` on `[1,2]`, writing `Uν=Eν[(s−T)₊]` and `zν=ν({s})` gives `Rν=s(1−zν)−Uν`. For two rows at the same `s`, their receipts agree if and only if `Uν + s zν` agrees. If both have no mass on ties, receipt equality is equivalent to equality of the lower partial moment `Uν`, not equality of distributions or of win probabilities. At `x`, a point mass at `5/4` and the equal mixture at 1 and 2 both produce `U=1/4, R=5/4`, but win with probabilities 1 and 1/2. If tie mass may differ, receipt equality need not identify utility: the row `δ₁` and the row `(δₓ+2δ₂)/3` both give `R=1`, while their utilities are `1/2` and 0.

The differences do not require adding an atom at a null type. Under the continuous independent uniform prior, replace the conditional row at `x` with `Uniform[1,x]` or `Uniform[x,2]`. These rows have densities, agree with the same joint law, and give conditional receipts `5/4` and `3/2` respectively. Neither is the prescribed constant uniform row. Gross receipts include the opponent’s payment, so receipts at `x` can rise even as the focal payment falls to zero.

**Average invariance within one joint prior.** For any *fixed* measurable strategy profile with integrable gross receipts, disintegration computes the same integral of the receipt function under any compatible kernel for the same joint prior. Independence and IC are not needed. Under the atomic independent prior exactly two cells of mass 1/4 pay 1; under the continuous independent prior the minimum has density `2(2−t)`, giving 4/3. These calculations use the joint law, not a selected version at a null own type.

**Sharp conditional set.** At the null type `x` when bidding truthfully, the realized pair `(U,R)` is `(x−t,t)` for `t<x`, `(0,0)` for `t=x`, and `(0,x)` for `t>x`. Every such pair obeys `U≥0` and `2U≤R≤x−U`, and integration preserves the inequalities. The vertices `(1/2,1)`, `(0,0)`, `(0,3/2)` come from point masses at 1, `x`, and 2 respectively. Every point in their triangle is attained by mixing those rows at `x` (the weight at 1 is `2U`, and that at 2 is `(R−2U)/x`). If the conditional row is additionally required to stay on `{1,2}`, its tie weight is zero and `R=x−U`. The atomic prior alone does not impose this restriction at a null row. The continuous-prior witness works despite full support; a requirement that the kernel vary weakly continuously on the full-support domain would remove the freedom, since a continuous integral against each bounded continuous test function agreeing almost everywhere agrees everywhere.

### Same marginals do not mean the same prior

**Only the following invariance is claimed: for a fixed joint prior and fixed strategies, changing a version of the conditional law on a marginal-null set leaves prior-average receipts unchanged.** It does not preserve pointwise conditional receipts. Holding the two marginals fixed while changing the joint prior does **not** in general preserve either conditional receipts or prior-average receipts. These statements respond to the exact-head AI summary, which put “across different priors with the same marginals” in the same sentence as the claimed invariance.[62]

Here is a separate comparison in which **both joint laws have strictly positive densities on the same square** and neither uses an arbitrary null-type replacement. Set `u=s−1`, `v=t−1`, and use joint density `fθ(s,t)=1+θ(2u−1)(2v−1)` on `[1,2]²` for `θ∈[−1/2,1/2]`. It is everywhere at least `1/2`. Integrating either score `2u−1` or `2v−1` on `[0,1]` gives zero, so both marginals remain uniform. Use the continuous conditional density `fθ(s,·)`, since the marginal density of `s` is 1. Each row has zero tie probability. The auction rule, values, and truthful strategies are unchanged. Independence holds at `θ=0`, not at either nonzero endpoint; the constant-independent-row result is not being applied at the endpoints.[31]

For the conditional receipt at type `s`, integrate `t` on `t<s` and `s` on `t>s`. This gives

`Rθ(s) = s − u²/2 + θ(2u−1)(u²/2−u³/3)`.

The correction is nonzero on a positive-measure set of types, so this is not a choice of version. At `s=3/2` the two rows happen to coincide, which is not enough for the two prior averages to agree. For the prior average, write `min(S,T)=1+min(u,v)` almost surely. The joint survival probability of `u,v` above `z∈[0,1]` is `(1−z)²+θ z²(1−z)²`; integrating it gives `Eθ[R]=4/3+θ/30`.

| Joint density | Conditional receipts at `s=5/4` | Conditional receipts at `s=3/2` | Prior-average receipts |
|---|---:|---:|---:|
| `θ=−1/2` | `941/768` | `11/8` | `79/60` |
| `θ=+1/2` | `931/768` | `11/8` | `27/20` |

In this family increasing `θ` raises average receipts while lowering receipts at type `5/4`. In the null-type comparison above, the joint prior is instead **identical** and only the row at `s=3/2` changes: conditional receipts change from `5/4` to `3/2` while the average stays `4/3`. The comparisons concern two different interventions on beliefs.

**Range when all couplings are permitted.** Keep the auction, truthful strategies and the two marginals fixed, but drop the smooth-density restriction. On `{1,2}²`, each diagonal probability is `a` and each off-diagonal probability is `1/2−a`; receipts are `1−2a`, with range `[0,1]`. With continuous uniform marginals, the diagonal coupling again gives zero. For `T=1+((S−1+ε) mod 1)` with `0<ε<1`, receipts are `S` except on the wrap interval of length `ε`, where they are `S−(1−ε)`, so their average is `3/2−ε(1−ε)`. Receipts are at most `S`; attaining `3/2` would require `T>S` almost surely because ties pay zero, impossible with equal means. Mixing the diagonal with sufficiently small rotations attains every value below `3/2`. The full range is `[0,3/2)`, not a range established for the smooth-density subfamily alone.

The narrow acceptance test for a shared menu is thus a positive pointwise check using the prescribed constant row, a negative test of an arbitrary compatible row, and a separate integration check for gross receipts. Pointwise bidder payoff, aggregate conditional receipts and ex-ante receipts should not share a single invariance claim.

## Reproduce locally

In a read-only clone, verify the two merge commits `f62a7ab35482a60258939fdaa3b2069374151aa4` and `918fb6063990042d5c1ac98237e8bf9e3e601e82` are ancestors of the research pin with `git merge-base --is-ancestor`.[13][17][34]
Compare the pin with observed main using `git diff --exit-code` on `MathEconLib/Auction`, `MathEconLib/Mechanism`, `MathEconLib/GameTheory/Strategic/Bayesian`, `MathEconLib/SingleParameter`, `MathEconLibExamples/Mechanism`, `MathEconLibExamples/AllPurchase`, and `MathEconLibTest/Auction`.[34][65]

Extract and run the single standard-library Python block below. It independently integrates cash transfers, verifies the original all-purchase comparisons, and checks the capped equilibrium by integrating actual payoffs across the rival's type intervals (including the atom in actions). Its final section checks the prior and null-row comparisons. The analytic identities establish the continuum results; the fixture is not a Lean proof or field evidence.

```python
from fractions import Fraction as F
from itertools import product

# Paired all-purchase audit. Compute actual transfers and private resale
# valuations independently; do not compute gross receipts from the menu.
def edition_bid(v):
    return F(1, 6) + v/2


def all_purchase(bids, values, price, intercept):
    total = sum(bids)
    prize = tuple(int(b > other) for b, other in (bids, bids[::-1]))
    paid = tuple(price*b for b in bids)
    resale = tuple((intercept-total)*b for b in bids)
    private = tuple(v*q + asset - cash for v, q, asset, cash in zip(values, prize, resale, paid))
    return prize, paid, resale, private


def rival_integral(v, b, price, intercept):
    # Split the rival's uniform type support at the prize cutoff. On each
    # resulting interval, consumption payoff is affine in the rival's type.
    cutoff = min(F(2), max(F(0), 2*b - F(1, 3)))
    payoff = F(0)
    for a, z in ((F(0), cutoff), (cutoff, F(2))):
        if a < z:
            t = (a + z)/2
            _, _, _, private = all_purchase((b, edition_bid(t)), (v, t), price, intercept)
            own, _ = private
            payoff += (z-a)/2 * own
    return payoff


specs = ((F(2), F(3)), (F(3), F(4)))
tie_bid = (F(1,2),)*2
for price, intercept in specs:
    prize, paid, resale, private = all_purchase(tie_bid, (1, 2), price, intercept)
    assert prize == (0,0) and private == (0,0) and paid == resale and sum(paid) == price
(low_price, _), (high_price, _) = specs
assert low_price*F(1,2) <= 1 < high_price*F(1,2)
assert rival_integral(F(0), F(1,6), F(3), F(3)) == -F(5,36)
assert rival_integral(F(0), F(0), F(3), F(3)) == 0

paired_deviations = 0
for k in range(33):
    v = F(k,16)
    start = edition_bid(v)
    actions = {F(j,24) for j in range(-24,73)} | {start}
    for b in sorted(actions):
        left, right = (rival_integral(v,b,p,a) for p,a in specs)
        q = min(1,max(0,b-F(1,6)))
        assert left == right == v*q - b*b + b/3
        assert left <= v*v/4 + F(1,36)
        if b == start:
            assert left == v*v/4 + F(1,36)
        if b == 0:
            assert left == 0
        paired_deviations += 1

# Tensor-product interior quadrature on the independent type square.
# Gross payments and resale values are degree at most two in either type.
quad = ((F(1,5),F(25,96)),(F(1),F(46,96)),(F(9,5),F(25,96)))
assert tuple(sum(w*t**k for t,w in quad) for k in range(4)) == tuple(F(2**k,k+1) for k in range(4))
results = []
for p, a in specs:
    net = edition = gross = F(0)
    for (v, wv), (t, wt) in product(quad, repeat=2):
        weight = wv*wt
        _, paid, resale, _ = all_purchase((edition_bid(v), edition_bid(t)), (v,t), p,a)
        net += weight*(sum(paid)-sum(resale))
        edition += weight*sum(resale)
        gross += weight*sum(paid)
    assert gross == net+edition
    results.append((net,edition,gross))
assert results == [(F(11,18),F(37,18),F(8,3)),(F(11,18),F(61,18),F(4))]
print(f'PASS: {paired_deviations} paired all-purchase deviation checks; independent transfer integrals {results}.')

# Binding pre-resale cash cap. Split the *rival type* support at the
# cap and the actual winning threshold, then evaluate monetary payoffs.
cash = F(23,9)
cap = cash/3
alpha = F(5,27)
top = F(2)
assert cash/2 > edition_bid(top) > cap
assert 2*(cap-F(1,6)) == F(37,27)


def capped_bid(v, lower):
    return min(lower+v/2, cap)


def capped_interim(v, b, lower):
    points = sorted({F(0), top, min(top,max(0,2*(b-lower))), 2*(cap-lower)})
    q = tie = utility = F(0)
    for l, r in zip(points, points[1:]):
        t = (l+r)/2
        rival = capped_bid(t, lower)
        prize, _, _, private = all_purchase((b,rival), (v,t), F(3), F(4))
        weight = (r-l)/2
        first, _ = prize
        own, _ = private
        q += weight*first
        tie += weight*(b == rival)
        utility += weight*own
    return q, tie, utility


threshold = 2*(cap-alpha)
assert threshold == F(4,3)
assert capped_interim(top,cap,alpha)[:2] == (F(2,3),F(1,3))
capped_comparisons = 0
for v in sorted({F(k,27) for k in range(55)} | {threshold}):
    optimum = capped_bid(v,alpha)
    best = capped_interim(v,optimum,alpha)[-1]
    for b in sorted({cap*F(j,120) for j in range(121)} | {alpha,optimum}):
        _, _, payoff = capped_interim(v,b,alpha)
        assert payoff == v*max(b-alpha,0)-b*b+2*alpha*b
        assert payoff <= best and (payoff == best) == (b == optimum)
        capped_comparisons += 1
assert capped_interim(F(0),F(0),alpha)[-1] == 0
assert capped_interim(F(0),alpha,alpha)[-1] == F(25,729)
naive_zero = F(2233,11664)
assert F(1,6) < naive_zero < cap
naive_gain = capped_interim(F(0),naive_zero,F(1,6))[-1] - capped_interim(F(0),F(1,6),F(1,6))[-1]
assert naive_gain == (naive_zero-F(1,6))**2 > 0

# Integrate actual charges on each rectangle of the two-type square.
parts = tuple(((l+r)/2,(r-l)/2) for l,r in ((F(0),threshold),(threshold,top)))
capped_receipts = F(0)
for (v,wv), (t,wt) in product(parts,repeat=2):
    _, paid, _, _ = all_purchase((capped_bid(v,alpha),capped_bid(t,alpha)), (v,t), F(3), F(4))
    assert max(paid) <= cash
    capped_receipts += wv*wt*sum(paid)
assert capped_receipts == F(34,9) == 6*(cap-(cap-alpha)**2/2)
print(f'PASS: {capped_comparisons} capped payoff comparisons and the naive-clipping control; capped receipts {capped_receipts}.')

lo, hi, x = F(1), F(2), F(3, 2)


def realized(s, r, t):
    won = int(r > t)
    focal_pay = t * won
    other_pay = r * (t > r)
    return won, focal_pay, s * won - focal_pay, focal_pay + other_pay


def weighted(s, r, row):
    return tuple(map(sum, zip(*(tuple(w * z for z in realized(s, r, t))
                                for t, w in row))))


atom = ((lo, F(1, 2)), (hi, F(1, 2)))
replacement = ((hi, F(1)),)
assert weighted(x, x, atom) == (F(1, 2), F(1, 2), F(1, 4), F(5, 4))
assert weighted(x, x, replacement) == (0, 0, 0, x)
assert weighted(x, lo, atom)[-2] == weighted(x, lo, replacement)[-2] == 0
for altered in (False, True):
    joint = {}
    for s, mass in ((lo, F(1, 2)), (x, F(0)), (hi, F(1, 2))):
        for t, prob in (replacement if altered and s == x else atom):
            if mass:
                joint[s, t] = mass * prob
    assert joint == {pair: F(1, 4) for pair in product((lo, hi), repeat=2)}
    assert sum(w * realized(s, s, t)[-1] for (s, t), w in joint.items()) == F(1, 2)
assert sum(realized(s, s, s)[-1] for s in (lo, hi)) == 0


def continuous_truth(s):
    q = s - lo
    p = (s**2 - lo**2) / 2
    return q, p, s*q-p, p + s*(hi-s)


assert continuous_truth(x) == (F(1, 2), F(5, 8), F(1, 8), F(11, 8))
# Independently integrate the two sides of the threshold using the transfer rule.
for s in (lo, x, hi):
    # With t < s, t pays nothing and the focal bidder pays t. With t > s,
    # the opponent pays s. Evaluate each affine branch by its interior midpoint.
    a = realized(s, s, (lo+s)/2)
    b = realized(s, s, (s+hi)/2)
    assert tuple((s-lo)*left + (hi-s)*right for left, right in zip(a, b)) == continuous_truth(s)
# Simpson integrates the quadratic conditional receipt function exactly.
assert sum(w * continuous_truth(s)[-1] for s, w in ((lo, 1), (x, 4), (hi, 1))) / 6 == F(4, 3)
# Independent check by the density of the minimum. The row replacement adds zero integral.
primitive = lambda t: 2*t*t - F(2, 3)*t**3
assert primitive(hi) - primitive(lo) == F(4, 3)
assert realized(x, lo, x)[-2] == 0
assert F(3, 4) > F(2, 3) > F(1, 2)

mid_low = (lo+x)/2
mid_high = (x+hi)/2
# Exact integrals: the transfer and utility are affine inside each half.
assert realized(x, x, mid_low)[-2:] == (F(1, 4), F(5, 4))
assert realized(x, x, mid_high)[-2:] == (0, x)
assert weighted(x, x, ((mid_low, F(1)),)) == (1, F(5, 4), F(1, 4), F(5, 4))
assert weighted(x, x, ((lo, F(1)),))[-2:] == (F(1, 2), 1)
assert weighted(x, x, ((x, F(1, 3)), (hi, F(2, 3))))[-2:] == (0, 1)

rows = 0
receipt_to_key, key_to_receipt = {}, {}
for a, b, c in product(range(17), repeat=3):
    d = 16-a-b-c
    if d < 0:
        continue
    row = tuple(zip((lo, mid_low, x, hi), (F(k, 16) for k in (a,b,c,d))))
    u, revenue = weighted(x, x, row)[-2:]
    key = sum(w*max(x-t, 0) for t,w in row) + x*F(c,16)
    assert key == u + x*F(c,16) and revenue == x-key
    assert receipt_to_key.setdefault(revenue,key) == key
    assert key_to_receipt.setdefault(key,revenue) == revenue
    rows += 1

couplings = 0
for k in range(17):
    a = F(k, 32)
    joint = {(s,t): a if s == t else F(1,2)-a
             for s,t in product((lo,hi),repeat=2)}
    for z in (lo,hi):
        assert sum(w for (s,t),w in joint.items() if s == z) == F(1,2)
        assert sum(w for (s,t),w in joint.items() if t == z) == F(1,2)
    assert sum(w*realized(s,s,t)[-1] for (s,t),w in joint.items()) == 1-2*a
    couplings += 1
    if 0 < k < 16:
        eps = F(k, 16)
        boundary = hi-eps
        # Independently integrate using the receipt rule at the two midpoints.
        left, right = (lo+boundary)/2, (boundary+hi)/2
        shift = lambda s: lo + ((s-lo+eps) % 1)
        r = (1-eps)*realized(left,left,shift(left))[-1] + eps*realized(right,right,shift(right))[-1]
        assert r == x-eps*(1-eps)
        couplings += 1

grid = tuple(lo + F(k, 16) for k in range(17))
statewise = 0
for s, r, t in product(grid, repeat=3):
    assert realized(s, s, t)[-2] >= realized(s, r, t)[-2]
    u, revenue = realized(x, x, t)[-2:]
    assert u >= 0 and 2*u <= revenue <= x-u
    statewise += 1

lattice, attainable = 0, 0
for i, j in product(range(13), range(37)):
    u, revenue = F(i, 24), F(j, 24)
    a, b = 2*u, (revenue - 2*u) / x
    tie = 1 - a - b
    feasible = 2*u <= revenue <= x-u
    assert feasible == (min(a, b, tie) >= 0)
    if feasible:
        row = ((lo, a), (x, tie), (hi, b))
        assert weighted(x, x, row)[-2:] == (u, revenue)
        assert (revenue == x-u) == (tie == 0)
        attainable += 1
    lattice += 1
print(f'PASS: {statewise} exact statewise comparisons; {lattice} lattice pairs, '
      f'{attainable} attained; {rows} probability rows and {couplings} coupling cases checked.')

# Independently integrate the smooth joint-density comparisons from transfers,
# splitting the integration at the bid. Open quadrature avoids the tie point;
# these rational weights integrate all polynomials through degree three.
def integrate_cubic(fun, a, b):
    if a == b:
        return F(0)
    h = b-a
    return h*(2*fun(a+h/4)-fun(a+h/2)+2*fun(a+3*h/4))/3


def density(a, s, t):
    return 1+a*(2*s-3)*(2*t-3)


def direct_receipt(a, s):
    f = lambda t: density(a,s,t)*realized(s,s,t)[-1]
    return integrate_cubic(f, lo, s)+integrate_cubic(f, s, hi)


smooth_rows = 0
for a in (F(k,16) for k in range(-8,9)):
    for s in (lo+F(j,16) for j in range(17)):
        assert integrate_cubic(lambda t: density(a,s,t), lo, hi) == 1
        assert integrate_cubic(lambda t: density(a,t,s), lo, hi) == 1
        for t in (lo+F(j,16) for j in range(17)):
            assert density(a,s,t) >= F(1,2)
        u = s-lo
        assert direct_receipt(a,s) == s-u*u/2+a*(2*u-1)*(u*u/2-u**3/3)
        smooth_rows += 1
    # The outer conditional integral can be quartic. Simpson's rule corrected
    # by one refinement (factor 15) integrates quartics exactly. Compare this
    # direct density-and-transfer computation to the survival-law formula.
    def simpson(left, right):
        return (right-left)*(direct_receipt(a,left) +
                             4*direct_receipt(a,(left+right)/2) +
                             direct_receipt(a,right))/6

    coarse = simpson(lo,hi)
    fine = simpson(lo,x)+simpson(x,hi)
    assert fine+(fine-coarse)/15 == F(4,3)+a/30
    assert direct_receipt(a,x) == F(11,8)
assert direct_receipt(-F(1,2), F(5,4)) == F(941,768)
assert direct_receipt(F(1,2), F(5,4)) == F(931,768)
assert F(4,3)-F(1,60) == F(79,60)
assert F(4,3)+F(1,60) == F(27,20)
print(f'PASS: {smooth_rows} exact smooth-prior rows and 17 joint receipt integrals.')
```

## Sources

[1] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/research-agents/roadmap-mechanisms.md
[3] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/formal-research.md
[5] https://github.com/matheconlib/matheconlib/issues/223
[6] https://github.com/matheconlib/matheconlib/issues/212
[9] https://github.com/matheconlib/matheconlib/issues/237
[10] https://github.com/matheconlib/matheconlib/issues/272
[13] https://github.com/matheconlib/matheconlib/pull/337
[16] https://github.com/matheconlib/matheconlib/pull/367
[17] https://github.com/matheconlib/matheconlib/pull/298
[18] https://github.com/matheconlib/matheconlib/pull/487
[19] https://github.com/matheconlib/matheconlib/pull/339
[23] https://github.com/matheconlib/matheconlib/pull/297
[24] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/DeterministicIC.lean
[25] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Mechanism/PriorityOptOut.lean
[26] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Mechanism/PostedPriceUtility.lean
[27] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/Utility.lean
[28] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Auctions/AllPurchase/Spec.lean
[29] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/BidderModel.lean
[30] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/AllPurchase/UniformTwoBidder.lean
[31] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Basic.lean
[32] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/GameTheory/Strategic/Bayesian/Measurable/Beliefs.lean
[34] https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284
[42] https://github.com/matheconlib/matheconlib/pull/271
[50] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/16
[54] https://github.com/matheconlib/matheconlib/pull/437
[55] https://github.com/matheconlib/matheconlib/pull/707
[56] https://github.com/matheconlib/matheconlib/pull/709
[57] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/74460f10ac00e16f16df289c78ead612c48f2963/research-work/validation-ipv-revenue/REPORT.md
[58] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/ad9792b0cf8f785f05de0cee70245c0594ec4b18/research-work/validation-all-purchase-prices/REPORT.md
[59] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/web/formal-coordination.json
[62] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/bcddf59a5970a4c4125f0a34a94ab9ebc609ff09/data/market.json — Exact-head market review on 7d45cab
[63] https://github.com/matheconlib/matheconlib/pull/762/files/c75ea16eabfbeac043dc0d848ceebe813e06c4ae — Affiliation slice-average review, inspected head
[64] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/dd95ec15fc057bd2e0c7e658c3d3a8b197580ec8/data/market.json — Exact-head review on bbfea91
[65] https://github.com/matheconlib/matheconlib/tree/1ff07048564646f798756b397d2c72a7afbaf771 — Observed upstream main
[66] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/AllPurchase/RevenueDecomposition.lean — Gross revenue decomposition
[67] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/Mechanism.lean — Transfer signs and revenue
[68] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/BidderProblem/Basic.lean — BidderProblem payoff
[69] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/dc15f6d77dc341da8336bd42be93febe282d6a2d/research-work/validation-conditional-auctions/REPORT.md
[70] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/d6d7f0c76cfca6113594509f95bd1be3b2d6d205/data/market.json
[71] https://github.com/matheconlib/matheconlib/tree/619073b0de16a9ab61f0027f317432385acda98a
