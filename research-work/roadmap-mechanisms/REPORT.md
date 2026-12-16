# Mechanism roadmap audit: incentives and seller receipts at a null type

**EconSolve:** `roadmap-mechanisms` · report-only revision on PR #16 · coordination checked 2026-12-16 UTC.[1][3][50]

**Result: two different comparisons.** With **one fixed joint prior**, changing only the conditional belief at a null type can change conditional seller receipts (from `5/4` to `3/2`) without changing prior-average receipts (`4/3`). With **two different joint priors** and the same marginals, neither conditional nor prior-average receipts are generally invariant. In the smooth example below, the same truthful auction yields `941/768` versus `931/768` at type `5/4`, and `79/60` versus `27/20` on average. The auction’s statewise weak dominance of truth survives both changes.

**AI-assisted contribution. Verification:** read-only GitHub coordination and source checks at the research pin; exact-rational Python fixture below and lab artifact-layout validation. No Lean theorem is submitted or checked here.

## Which parts of the roadmap shipped?

The December 11 coordination snapshot records #223 as open; the roadmap’s deterministic-core and all-purchase rows still described work as unmerged.[5][59]
The two workstreams landed separately on November 24: the deterministic core in #337 and the corrected accounting in #298.[13][17]
The earlier #271 was reverted by #297.[23][42]
Both merges are ancestors of the research checker pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; the scoped auction, mechanism, single-parameter and Bayesian source paths and worked examples are unchanged at observed upstream main `40a8432016f76d2e86188c573b47de343b50baba`.[3][34][61]

- **Deterministic incentives and exit.** `Mechanism.IsDSICWith` compares complete consequences at a fixed true profile against arbitrary opponents’ actions. `IsExPostICWith` instead fixes opponents’ intended strategies. Neither uses a prior or an outside-option utility.[24]
  At the pin, `PostedPriceUtility.truthful_participation` compares truthful utility with the actual abstention payoff `wealthUtility 2`. The true high and low types value the good at 2 and 0 respectively, and buying costs 1. `Mechanism.toStrategicGame_payoff` fixes the true type and evaluates the outcome and signed transfer selected by the action. With utility `w/(1+w)`, purchase yields 3/4 or 1/2; abstention yields 2/3 for either type. High buys and low abstains, without any beliefs about opponents.[26][27]
  The ordinal priority example likewise compares against actual exit, not a normalized zero. The generic outside-option interface in #237 is separate. Open #367 already covers report-map transport and the private-values converse; it is not the all-purchase accounting repair.[9][16][25]
- **All-purchase accounting and conditional incentives.** At the pin, the bidder pays gross `p bᵢ`, where `bᵢ` is its purchase. `AllPurchaseSpec.utility_eq` subtracts net cost `(p−φ(B))bᵢ` from prize value, where `B` is total purchases and `φ(B)` is per-unit resale value; `revenue_eq` gives seller receipts `pB`. This is pointwise accounting, not an incentive or participation assertion. `expectedSellerRevenue` and `expectedNetCost` average different functions of the same profile, and splitting expectations needs the corresponding integrability premises. The pinned two-bidder example at zero production cost has expected purchases 4/3 and actual seller receipts 8/3 under its specified strategy.[28][29][30]
  Open #487 addresses the separate #212 conditional BIC/IR adapter using a correlated, positive-mass test type; open #339 addresses guarded interim best response.[6][18][19]
  Current #437, #707 and draft #709 concern finite conditional expectations, finite-prior belief construction and payoff agreement at positive-mass types, respectively. None is used as an imported result in this report.[54][55][56]
  Open #762 proves monotonicity of a slice average in the observed signal for **one** affiliated weight function and a fixed monotone payoff. Its worked example averages a rival signal; it does not compare two priors with equal marginals or compute the auction’s gross receipts.[63]
- **Open integration question.** The #272 thread calls for a shared interim quantity/net-cost menu while preserving actual monetary receipts. It explicitly proposes the two-atom, no-winner-on-ties ordinary auction on `[1,2]`, and reports a local prototype using selected beliefs. No open implementation PR linked from that thread or `SingleParameter.Menu` in the audited main tree was found. The regression below tests the choice of belief contract, not the architecture or the already proposed baseline calculation. The neighboring lab reports compare two sale formats or perturb all-purchase scarcity; neither tests null-row identification of conditional gross receipts.[10][57][58]

## What the prior does and does not identify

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

## Same marginals do not mean the same prior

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

## Reproduce

In a disposable read-only clone of MathEconLib, use `git merge-base --is-ancestor` to test both merge commits (`f62a7ab35482a60258939fdaa3b2069374151aa4`, `918fb6063990042d5c1ac98237e8bf9e3e601e82`) against the pin above.[13][17][34]
Compare pin and observed main with `git diff --exit-code` scoped to `MathEconLib/Auction`, `MathEconLib/Mechanism`, `MathEconLib/GameTheory/Strategic/Bayesian`, `MathEconLib/SingleParameter`, `MathEconLibExamples/Mechanism`, `MathEconLibExamples/AllPurchase`, and `MathEconLibTest/Auction`.[34][61]
Read the #272 timeline and exact changed files of the open PRs as evidence, not executable inputs.[10][16][18]

Run this standard-library Python fixture. It computes receipts from both buyers’ actual transfers, checks the equality criterion from independently computed utility and tie mass, integrates the continuous examples, enumerates statewise deviations and reconstructs every feasible point on the test lattice. A second calculation directly integrates the two smooth densities against the actual transfers, independently of the survival-law calculation. The analytic arguments above, not the finite enumerations, establish the identified sets.

```python
from fractions import Fraction as F
from itertools import product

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
[61] https://github.com/matheconlib/matheconlib/tree/40a8432016f76d2e86188c573b47de343b50baba
[62] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/bcddf59a5970a4c4125f0a34a94ab9ebc609ff09/data/market.json — Exact-head market review on 7d45cab
[63] https://github.com/matheconlib/matheconlib/pull/762/files/c75ea16eabfbeac043dc0d848ceebe813e06c4ae — Affiliation slice-average review, inspected head
