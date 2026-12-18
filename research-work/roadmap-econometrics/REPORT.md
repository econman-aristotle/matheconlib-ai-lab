# Bounded-exclusion IV and DiD: the observed first stage is not the causal price response

**Task:** `roadmap-econometrics`. **AI-assisted contribution. Verification:** the lab artifact-layout check and the report's exact-rational Python fixture passed locally. This is an algebraic result for a synthetic panel, not a new Lean theorem, field estimate, or confidence procedure.

## Result

A one-unit **observed cohort price gap** does not imply that adoption raised the treated cohort's price by one unit. On the same full panel law, fixing the causal response at one yields the sharp ATT interval $[-3,-1]$; fixing it at one-half changes that interval to $[-5/2,-1]$ under the same sensitivity bounds. If the causal response is entirely unknown within $[1/2,1]$, the sharp joint set is a union over those responses, not the band at an arbitrarily chosen midpoint. The IV restriction stays tied to the observed first stage; the direct-effect restriction must use the causal price response.

## 1. What is observed, what is assumed

The brief asks for observational equivalence, a restriction separating identified sets, and separation of identification from sampling.[1]
The published market reason for revision at `1854c87f` starts, “The weakest assumption is the unit price response.”[19]
We retain the original unit-response model as a special case and relax that restriction while holding all observed data fixed.

Consider two periods and a market cohort $G\in\{0,1\}$, with adoption $A=G$ in the second period. Let $G$ be fair and let $W,V,E$ be independent fair signs, independent of $G$. The unaffected baselines are $P_0=4+W$ and $Q_0=10+V$. Write $s$ for the observed first stage, $h$ for the policy-induced price change (constant across markets in this family), and $d=s-h$ for the untreated cohort price drift; the potential price and quantity schedules are

$$P_1(a)=P_0+dG+ha,\qquad Q_1(p,a)=Q_0+E+\beta(p-P_0-dG)+\gamma a+\eta G.$$

Here $\beta$ is the change in quantity per unit price holding adoption fixed; $\gamma$ is the effect of adoption holding price fixed. Centering price at the market's untreated post-period price means that $\eta$ is the gap in **untreated quantity trends**, not the gap at an imposed common price. For example, an untreated cohort price drift can reflect a cohort-specific cost or markup shift accompanied by a demand-level change that is absorbed in the centering. This is a maintained demand family, not an estimated supply model. We impose consistency, no anticipation and no interference. Cohort need not be independent of the potential paths. The treated total adoption effect is $\tau=\beta h+\gamma$; the observed quantity trend gap is $r=\tau+\eta$.

At adoption status $a=G$, every structure with $d+h=s$ and $\beta h+\gamma+\eta=r$ yields $P_1=P_0+sG$ and $Q_1=Q_0+E+rG$. With $(s,r)=(1,-2)$ the following structures generate exactly the same ordered rows, hence the same full law of $(G,P_0,P_1,Q_0,Q_1)$:

| Structure | $h$ | $d$ | $\beta$ | $\gamma$ | $\eta$ | $\tau$ |
|---|---:|---:|---:|---:|---:|---:|
| A: only the price channel | $1$ | $0$ | $-2$ | $0$ | $0$ | $-2$ |
| B: direct channel and differential trends | $1/2$ | $1/2$ | $-1$ | $-1$ | $-1/2$ | $-3/2$ |

All observed and natural potential prices and quantities for these two witnesses are positive. B violates both quantity parallel trends ($\eta=0$) and price parallel trends ($d=0$), while A satisfies both. These are different restrictions: $d=0$ is not imposed by $\eta=0$. In particular, observing $P_1-P_0=G$ state by state in the actual panel cannot identify $h$. An observation with $G=1,A=0$ is missing. An independent randomized adoption intervention in comparable treated-cohort markets could identify their mean causal price response if it reproduces the original policy and market conditions, observes prices under both assigned arms, and has consistency and no interference. Alternatively one can assume parallel **untreated price** trends, then identify the mean response from the price DiD. Since the baseline cohort means agree here, that contrast equals the post-level price gap. Neither route follows from parallel **quantity** trends or from measuring the original gap more precisely.

## 2. Sharp joint and marginal sets

Write $\Delta_G X=\mathbb E[X\mid G=1]-\mathbb E[X\mid G=0]$. The pinned bounded-exclusion example proves the undivided membership identity $\Delta_G U=\Delta_G Q_1-\beta\Delta_G P_1$ for the residual in the post-period levels model; its sample example uses $s=1$ and reduced form $-2$.[2]
Here $\Delta_G Q_1=r$ also equals $\Delta_G(Q_1-Q_0)$ because baseline quantity means agree. In the stated potential-outcome model, $\Delta_G U=\gamma+\eta-\beta d$, so an exclusion bound does not itself bound the causal direct effect.

| Source of restriction | Bound | What it constrains |
|---|---|---|
| Bounded mean exclusion in the levels IV equation | $|\Delta_G U|\le\delta$ | $|r-s\beta|\le\delta$ |
| Bounded violations of parallel untreated **quantity** trends | $|\eta|\le b$ | $|r-\tau|\le b$ |
| External bound on the direct policy effect | $|\gamma|\le\kappa$ | $|\tau-h\beta|\le\kappa$ |

For any fixed $h$ these three inequalities give the sharp joint set in this family. Necessity follows from the identities above. For sufficiency, choose $d=s-h$, $\gamma=\tau-h\beta$, and $\eta=r-\tau$, keeping the baseline and disturbance law unchanged. The observed rows are identical, including prices, and each bound holds. The proof holds over real parameters, not just a grid. In the numerical sensitivity window $\delta=b=\kappa=1$, $0\le h\le1$ and $s=1,r=-2$, the allowed $\beta$ and $\tau$ lie in $[-3,-1]$; natural potential prices are at least 3 and natural potential quantities at least 5 throughout the compatible family in that window. Thus positivity there is not an extra selection restriction.

If $h\in[\ell,u]$ and no further restriction links it to $(\beta,\tau)$, replace the third inequality by

$$\min(\ell\beta,u\beta)-\kappa\;\le\;\tau\;\le\;\max(\ell\beta,u\beta)+\kappa.$$

Indeed $h\beta$ fills the interval between its endpoint values, and adding any $\gamma\in[-\kappa,\kappa]$ fills exactly the stated interval. The same constructive sufficiency applies at endpoints, including $\beta=0$. This describes the union pointwise: different compatible pairs may use different counterfactual responses, not different responses for markets within one structure.

At $\delta=b=\kappa=1$ and $h=1$, the marginal intervals are both $[-3,-1]$ but the off-diagonal corners are infeasible. At $h=1/2$, taking the union of $[h\beta-1,h\beta+1]$ over $\beta\in[-3,-1]$ and intersecting the DiD interval gives the sharp ATT range $[-5/2,-1]$; the slope range is still $[-3,-1]$. With exact quantity parallel trends the ATT is $-2$ in both cases, but the compatible slopes are $[-3,-1]$ at $h=1$ and $[-3,-2]$ at $h=1/2$. Both witnesses above satisfy the common bounds of one. The extra restriction $\eta=0$ eliminates B without changing the observable data; the price restriction $d=0$ is a separate way to exclude B. When $h\in[1/2,1]$, $(-1,-2)$ is compatible at $h=1$ but not at the midpoint $h=3/4$; $(-1,-3)$ is infeasible throughout. Allowing an unknown response neither reduces to a midpoint plug-in nor restores every corner of the IV–DiD rectangle.

## 3. Sampling and limits

With fixed positive arm sample sizes, independently sampling whole markets with replacement in each cohort gives a DiD sampling variance of $1/n_1+1/n_0$ because each within-market change has variance one. Independent draws from each cohort-date marginal, with the same $n_g$ per date, instead give $3(1/n_1+1/n_0)$ because pre and post variances are one and two and their panel covariance is one. Post-level sample price gaps can be zero even though the population first stage is one. Using within-market price changes makes the sample gap equal to one in this fixture, but still does not recover the missing $h$. No confidence set for the joint region follows from either sampling scheme, or from the upstream bootstrap illustration or staggered-DiD results under their own assumptions.[3][13]

The result is local to the maintained linear controlled price effect and the specified dependence of potential paths on the cohort. Heterogeneous responses with a common slope admit the ATT decomposition using the treated mean response, provided the exclusion moment and restrictions are re-derived for the new law; with heterogeneous slopes, the mediated term is a mean of products, not generally the product of means. No result here justifies a LATE interpretation or taking the causal price response from the fitted cohort gap.

## 4. Source and overlap audit (2026-12-18)

- The map's dated coordination snapshot and upstream issue #234 describe a priority-3 scoping task, not a mandate for a new common interface.[1][4][14]
- #311 remains open, but PR #380 merged at `d1703fbf`, which is in the research pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`.[2][5][6]
- #400's open PR #419 at `b999918b` generalizes the admissible exclusion set; its `meanExclusionWithin_iff_exists_directEffect` decomposes the residual using an indicator coefficient equal to the residual contrast. That coefficient is not the controlled causal effect $\gamma$ in this panel.[7][8]
- The open finite LATE PR #418 at `c1f751e2` has a different estimand and requires full-profile independence, exclusion and no defiers.[9]
- Open designs #445 and #446 cover shift-share moments and Oaxaca–Blinder reference sensitivity, respectively; their issue timelines showed no linked implementation at readback.[10][11]
- #597 and open PR #598 at `e7afd3f8` address staggered DiD, including parallel-trend transport and shared-control inference. The open mixed-logit price-cut draft tests whether a stipulated price intervention and stable utility distribution fit market shares. Neither supplies the missing untreated price path for this IV–DiD panel.[12][13][24]
- The pinned and live upstream Econometrics example directory have the same Git tree at this readback. The open changes inspected above are not imports from the pinned source.[2][20]
- On the independent lab side, this is a revision on the existing PR, not another submission. Its linked campaign-scoped evidence is the PR itself; the public acceptance register contains no dated acceptance for the task at the audited base.[21][22]

The smallest remaining client is a joint finite-moment check with an external price-response input and an explicit distinction between observed moments and potential paths. A library-level interface would need another distinct client first, consistent with the pinned design guidance.[17] This report adds only the downstream client argument and executable evidence, within the research brief's artifact protocol.[18]

## 5. Exact reproduction

Save the single Python block as `verify_fixture.py` and run `python -B verify_fixture.py`. The tests recompute the cohort moments and natural counterfactuals, compare the joint bands with a sweep over independently parameterized structures, check pointwise recovery of an admissible response, and enumerate the sampling variances. The finite checks exercise the real-domain construction above; they do not replace it.

```python
from fractions import Fraction as F
from itertools import product
import unittest

S, R = F(1), F(-2)
STATES = tuple(product((0, 1), (-1, 1), (-1, 1), (-1, 1)))
A = (F(1), F(-2), F(0), F(0))  # h, beta, gamma, eta
B = (F(1, 2), F(-1), F(-1), F(-1, 2))


def row(spec, state, adoption):
    h, beta, gamma, eta = spec
    g, w, v, e = state
    p0, q0 = 4 + w, 10 + v
    untreated_price = p0 + (S - h) * g
    p1 = untreated_price + h * adoption
    q1 = q0 + e + beta * (p1 - untreated_price) + gamma * adoption + eta * g
    return g, p0, p1, q0, q1


def panel(spec, intervention=None):
    return tuple(row(spec, state, state[0] if intervention is None else intervention)
                 for state in STATES)


def mean(xs):
    xs = tuple(xs)
    return sum(xs, F(0)) / len(xs)


def gap(rows, stat):
    return mean(stat(t) for t in rows if t[0] == 1) - mean(stat(t) for t in rows if t[0] == 0)


def variance(xs):
    xs = tuple(xs)
    m = mean(xs)
    return mean((x - m) ** 2 for x in xs)


def mean_treatment_change(spec, index):
    # Counterfactual contrast *within the target cohort*, not across cohorts.
    return mean(a[index] - u[index] for a, u in zip(panel(spec, 1), panel(spec, 0)) if a[0] == 1)


class Fixture(unittest.TestCase):
    def test_same_law_different_counterfactuals(self):
        self.assertEqual(panel(A), panel(B))
        self.assertEqual(len(set(panel(A))), 16)
        for spec, target in ((A, F(-2)), (B, F(-3, 2))):
            h, beta, gamma, eta = spec
            p, u = panel(spec), panel(spec, 0)
            self.assertTrue(all(min(t[1:]) > 0 for t in p + u + panel(spec, 1)))
            self.assertEqual(gap(p, lambda t: t[2]), S)
            self.assertEqual(gap(p, lambda t: t[4]), R)
            self.assertEqual(gap(p, lambda t: t[4] - t[3]), R)
            self.assertEqual(gap(u, lambda t: t[2] - t[1]), S - h)
            self.assertEqual(gap(u, lambda t: t[4] - t[3]), eta)
            self.assertEqual(gap(p, lambda t: t[4] - beta * t[2]), gamma + eta - beta * (S - h))
            self.assertEqual(mean_treatment_change(spec, 2), h)
            self.assertEqual(mean_treatment_change(spec, 4), target)
        # Exact quantity parallel trends do not imply price parallel trends.
        parallel = (F(1, 2), F(-2), F(-1), F(0))
        self.assertEqual(panel(parallel), panel(A))
        self.assertEqual(gap(panel(parallel, 0), lambda t: t[4] - t[3]), 0)
        self.assertEqual(gap(panel(parallel, 0), lambda t: t[2] - t[1]), F(1, 2))

    def test_fixed_response_regions(self):
        bets = tuple(F(k, 4) for k in range(-16, 1))
        shifts = tuple(F(k, 8) for k in range(-12, 13))
        taus = tuple(F(k, 8) for k in range(-24, -7))
        base = panel(A)
        count = 0
        for h, low, parallel_beta_max in ((F(0), F(-1), -4), (F(1, 2), F(-5, 2), -2), (F(1), F(-3), -1)):
            # Enumerate underlying structures without using the joint-set formula.
            recovered = set()
            for beta, gamma, eta in product(bets, shifts, shifts):
                count += 1
                spec = (h, beta, gamma, eta)
                rows = panel(spec)
                if rows != base or abs(gamma) > 1:
                    continue
                untreated = panel(spec, 0)
                if abs(gap(untreated, lambda t: t[4] - t[3])) > 1:
                    continue
                if abs(gap(rows, lambda t: t[4] - beta * t[2])) > 1:
                    continue
                self.assertTrue(all(min(t[1:]) > 0 for t in rows + untreated + panel(spec, 1)))
                recovered.add((beta, mean_treatment_change(spec, 4)))
            expected = {(beta, tau) for beta, tau in product(bets, taus)
                        if abs(R - S * beta) <= 1 and abs(R - tau) <= 1 and abs(tau - h * beta) <= 1}
            # The bands are continuous; compare on the induced finite lattice.
            lattice = {(beta, h * beta + gamma) for beta, gamma in product(bets, shifts)
                       if (R - h * beta - gamma) in shifts}
            self.assertEqual(recovered, expected & lattice)
            self.assertEqual((min(t for _, t in recovered), max(t for _, t in recovered)), (low, -1))
            self.assertEqual({b for b, _ in recovered}, {F(k, 4) for k in range(-12, -3)})
            self.assertEqual({b for b, t in recovered if t == R},
                             {F(k, 4) for k in range(-12, 4 * parallel_beta_max + 1)})
        print(f"{count:,} structural candidates checked against the full observed panel")

    def test_continuous_response_projection(self):
        l, u = F(1, 2), F(1)
        count = 0
        for beta, tau, k in product((F(i, 4) for i in range(-16, 17)),
                                     (F(i, 8) for i in range(-32, 33)), (F(0), F(1, 2), F(1))):
            # Independent inversion: solve the strip for h, then intersect with
            # the external h interval; handle the zero-slope fiber without division.
            if beta:
                a, b = sorted(((tau - k) / beta, (tau + k) / beta))
                h = max(l, a)
                ok = h <= min(u, b)
            else:
                h, ok = l, abs(tau) <= k
            endpoints = l * beta, u * beta
            self.assertEqual(ok, min(endpoints) - k <= tau <= max(endpoints) + k)
            if ok:
                self.assertTrue(l <= h <= u and abs(tau - h * beta) <= k)
            count += 1
        self.assertEqual(panel((F(1), F(-1), F(-1), F(0))), panel(A))
        self.assertGreater(abs(F(-2) - F(3, 4) * F(-1)), 1)
        self.assertLess(F(-3), -1 - 1)  # tau=-3 cannot fit at beta=-1.
        print(f"{count:,} continuous-response interval comparisons")

    def test_panel_versus_independent_sampling(self):
        rows = panel(A)
        paired, independent, post_price = {}, {}, {}
        for arm in (0, 1):
            pre, post = zip(*((t[3], t[4]) for t in rows if t[0] == arm))
            self.assertEqual((variance(pre), variance(post)), (1, 2))
            self.assertEqual(mean(x * y for x, y in zip(pre, post)) - mean(pre) * mean(post), 1)
            paired[arm] = tuple(y - x for x, y in zip(pre, post))
            independent[arm] = tuple(y - x for x, y in product(pre, post))
            p = tuple(t[2] for t in rows if t[0] == arm)
            post_price[arm] = {mean(xs) for xs in product(p, repeat=2)}
        for distribution, expected in ((paired, 2), (independent, 6)):
            draws = tuple(t - c for t, c in product(distribution[1], distribution[0]))
            self.assertEqual((mean(draws), variance(draws)), (R, expected))
        self.assertTrue(post_price[0] & post_price[1])
        self.assertTrue(all(t[2] - t[1] == t[0] for t in rows))


if __name__ == "__main__":
    unittest.main(verbosity=2)
```

## Sources

[1] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/research-agents/roadmap-econometrics.md — EconSolve roadmap-econometrics brief
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Econometrics/BoundedExclusion.lean — Pinned BoundedExclusion.lean
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/BoundedExclusion.md — Pinned bounded-exclusion example and numerical bootstrap
[4] https://github.com/matheconlib/matheconlib/issues/234
[5] https://github.com/matheconlib/matheconlib/issues/311
[6] https://github.com/matheconlib/matheconlib/pull/380
[7] https://github.com/matheconlib/matheconlib/issues/400
[8] https://github.com/matheconlib/matheconlib/pull/419
[9] https://github.com/matheconlib/matheconlib/pull/418
[10] https://github.com/matheconlib/matheconlib/issues/445
[11] https://github.com/matheconlib/matheconlib/issues/446
[12] https://github.com/matheconlib/matheconlib/issues/597
[13] https://github.com/matheconlib/matheconlib/pull/598
[14] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-coordination.json — EconSolve dated public coordination snapshot
[17] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/DESIGN.md — Pinned MathEconLib design principles
[18] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/formal-research.md — EconSolve research evidence and acceptance protocol
[19] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/0a75ce458a40ea163df1697519c89203404aa407/data/market.json — Market record with exact-head revision request
[20] https://github.com/matheconlib/matheconlib/tree/57fc65def5762a78b5ffb27eb81093167740a659/MathEconLibExamples/Econometrics — Econometrics examples on upstream main at this readback
[21] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/15 — Existing PR-only submission and discussion
[22] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/catalog/formal-acceptances.json — Acceptance register at the audited lab base
[24] https://github.com/matheconlib/matheconlib/pull/603 — Open demand-inversion draft at observed head 1808b713
