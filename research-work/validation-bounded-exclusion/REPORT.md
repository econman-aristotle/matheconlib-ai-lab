# validation-bounded-exclusion — When a weak first stage changes the demand-slope conclusion

**AI-assisted contribution.** Evidence: the upstream source at the research pin, a sharp-set argument, and exact rational checks of the sample moments and observational witnesses. This is a report, not a new Lean formalization or a confidence set.

## Four market observations and a maintained model

The instrument $Z$ is a binary cost shifter, price $P$ is endogenous, and $Q$ is quantity. Under the four-state empirical law each row has weight $1/4$. Both groups have positive mass. Shift the two prices in the $Z=1$ group together by $\pi$, leaving all quantities unchanged:

| $Z$ | $P$ | $Q$ |
|---:|---:|---:|
| 0 | $19/2$ | $21$ |
| 0 | $21/2$ | $19$ |
| 1 | $19/2+\pi$ | $81/4$ |
| 1 | $21/2+\pi$ | $73/4$ |

Thus $(\bar P_0,\bar Q_0)=(10,20)$ and $(\bar P_1,\bar Q_1)=(10+\pi,77/4)$. With the convention $\Delta X=\bar X_1-\bar X_0$, the first stage is $\Delta P=\pi$ and the reduced form is $\rho=\Delta Q=-3/4$. The negative-$\pi$ case reverses the price shift **without** reversing the quantity contrast; that is not simply relabeling the same instrument.

Use the constant structural slope model $Q=\alpha+\beta P+\gamma Z+\varepsilon$, where $\Delta\varepsilon=0$ and $|\gamma|\le\delta$ for a fixed $\delta\ge0$. With the intercept free, one may normalize the residual's common group mean to zero. This is a bound on the mean direct contribution to quantity, conditional on the modeled price channel. It is not a restriction on every market's residual. With $U=\gamma Z+\varepsilon$, it is exactly the pinned `MeanExclusionWithin` condition $|\Delta U|\le\delta$. The target is the compatible set of constant demand slopes, not a heterogeneous-treatment LATE.[1][2][3]

## Sharp endpoints and the zero stage

Taking the difference of group means gives $\rho=\beta\pi+\gamma$. Therefore the exact compatibility inequalities are

$$|\rho-\beta\pi|\le\delta\quad\Longleftrightarrow\quad \rho-\delta\le\beta\pi\le\rho+\delta.$$

- If $\pi>0$, division preserves both inequalities: $\beta\in[(\rho-\delta)/\pi,(\rho+\delta)/\pi]$. The lower endpoint uses $\gamma=+\delta$ and the upper uses $-\delta$.
- If $\pi<0$, division reverses both: $\beta\in[(\rho+\delta)/\pi,(\rho-\delta)/\pi]$. The lower endpoint uses $\gamma=-\delta$ and the upper uses $+\delta$. The midpoint is the Wald ratio and the half-width is $\delta/|\pi|$ in both cases.
- If $\pi=0$, the inequality is independent of the slope. It admits every real $\beta$ if $|\rho|\le\delta$ and refutes the model for these moments otherwise. Lean's totalized division by zero is not a Wald estimate.[1][2]

**Observational equivalence, not just a bound.** For any compatible $\beta$, put $\alpha=\bar Q_0-\beta\bar P_0$, $\gamma=\rho-\beta\pi$, and define each $\varepsilon_i=Q_i-\alpha-\beta P_i-\gamma Z_i$. This reproduces **every** observed row, not just its means. The two residual means are zero by construction, and the direct effect is admissible. Thus the restrictions do not rule out any slope in the interval, including both endpoints, absent additional restrictions on the residual or slope. The same witness works at a zero first stage when the bound is large enough; $\gamma=\rho$ is then fixed while $\beta$ is free. It corresponds to the pinned `mem_identifiedSlopes_iff` and `meanExclusionWithin_iff_exists_directEffect`.[1]

| First stage $\pi$ | Exclusion bound $\delta$ | Exact compatible set |
|---:|---:|---|
| $3/2$ | $1/8$ | $[-7/12,-5/12]$ |
| $3/8$ | $1/8$ | $[-7/3,-5/3]$ |
| $3/8$ | $1/4$ | $[-8/3,-4/3]$ |
| $-3/8$ | $1/8$ | $[5/3,7/3]$ |
| $-3/8$ | $3/4$ | $[0,4]$ |
| $0$ | $1/8$ | empty |
| $0$ | $3/4$ | all real slopes |

At the positive weak first stage, the lower endpoint is $\beta=-7/3$. It is witnessed by $\alpha=130/3$, $\gamma=1/8$ and residuals $(-1/6,1/6,-1/6,1/6)$ in table order. Varying $\pi$ from $3/2$ to $3/8$ with $\delta=1/8$ quadruples the interval's width; it also changes its center because we kept $\rho$ fixed. If $|\rho|>\delta$, intervals as $\pi$ tends to zero can get wide **while moving away from every fixed finite slope**. That is compatible with the set becoming empty at exactly zero. Under the same assumptions, a zero slope first becomes compatible at $\delta=|\rho|$; weak relevance alone does not change that threshold.[1]

## Identification is not inference

These moments are exact for the constructed empirical law. For inference on a market population, specify a sampling or assignment mechanism, use the market or assignment cluster as the unit of independent variation, and require positive group probabilities and sufficient moments for a justified joint confidence region for $(\pi,\rho)$. Repeated observations or regional cost shocks would change the variance and clustering calculation. The structural residual restriction and choice of $\delta$ still need economic justification, such as evidence on a direct shifter channel; balance and placebo outcomes can challenge those assumptions but cannot establish them. There is no sample-size calibration from four constructed rows.

An inference route that avoids division by a weak first stage is to project a justified joint region $C$ for $(\pi,\rho)$ to $\{b:\exists(p,r)\in C,\ |r-bp|\le\delta\}$. On the event that $C$ contains the true contrasts, the projection contains the entire true compatible set. It may be unbounded. Its coverage inherits that of the chosen joint method, not this exercise. If the bound is estimated rather than fixed, account for its uncertainty too. Do not apply a Wald confidence interval or an endpoint bootstrap mechanically near zero: the pinned note's bootstrap is illustrative and explicitly not weak-IV-robust inference.[2]

## Pin, overlap, and reproduction

The research pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; `empirical_groupMean` justifies the sample averages, and `identifiedSlopes_eq_Icc` plus the zero-first-stage results give the source contract used above. Merged #380 is ancestral to both this pin and sampled upstream `main` `084f860affe32ba568c666b9fceceeeb7cc7591d`; the example and note did not change between them.[1][4][8]

The complete changed-file check of the 100 open upstream PRs found #419 touching this example, tests and note. It handles arbitrary exclusion sets in #400 and includes label-reversal tests; it is open, not part of the pinned source. This report does not reproduce its generalization. It uses a fixed symmetric bound and a changed-price example with both signed first stages and explicit row-level residual witnesses.[5][9][10]
The downstream PR paths and acceptance index had no submission for this exact validation task. The lab's separate econometrics-roadmap work is a cross-design comparison, not this fixture.[6][7][11]

The exact Python block checks both endpoints and one interior slope for each nonzero stage, two outside points, invariant relabeling, and the full residual reconstruction. It also verifies both zero-stage branches without dividing by zero. The proof above establishes sharpness for real slopes; the fixture exercises the concrete sample, not a statistical procedure.

```python
from fractions import Fraction as F


def rows(pi):
    return ((0, F(19, 2), F(21)), (0, F(21, 2), F(19)),
            (1, F(19, 2) + pi, F(81, 4)), (1, F(21, 2) + pi, F(73, 4)))


def mean(xs, z, index):
    out = [x[index] for x in xs if x[0] == z]
    assert out
    return sum(out, F(0)) / len(out)


def contrast(xs, index):
    return mean(xs, 1, index) - mean(xs, 0, index)


def interval(pi, rho, delta):
    assert delta >= 0
    if pi == 0:
        return 'all' if abs(rho) <= delta else 'empty'
    c, w = rho/pi, delta/abs(pi)
    return c-w, c+w


def witness(xs, b):
    a = mean(xs, 0, 2) - b*mean(xs, 0, 1)
    g = contrast(xs, 2) - b*contrast(xs, 1)
    residuals = [q-a-b*p-g*z for z, p, q in xs]
    for i, (z,p,q) in enumerate(xs):
        assert q == a + b*p + g*z + residuals[i]
    expanded = [(z, p, q, u) for (z,p,q), u in zip(xs,residuals)]
    assert mean(expanded,0,3) == mean(expanded,1,3) == 0
    return a, g, tuple(residuals)


for p, d, expected in (
    (F(3,2), F(1,8), (F(-7,12), F(-5,12))),
    (F(3,8), F(1,8), (F(-7,3), F(-5,3))),
    (F(3,8), F(1,4), (F(-8,3), F(-4,3))),
    (F(-3,8), F(1,8), (F(5,3), F(7,3))),
    (F(-3,8), F(3,4), (F(0), F(4))),
    (F(0), F(1,8), 'empty'),
    (F(0), F(3,4), 'all'),
):
    xs = rows(p)
    assert mean(xs,0,1) == 10 and mean(xs,1,1) == 10+p
    assert mean(xs,0,2) == 20 and mean(xs,1,2) == F(77,4)
    pi, r = contrast(xs,1), contrast(xs,2)
    assert (pi, r) == (p,F(-3,4))
    actual = interval(pi,r,d)
    assert actual == expected
    recoded = [(1-z, x, y) for z,x,y in xs]
    assert (contrast(recoded,1), contrast(recoded,2)) == (-pi,-r)
    assert interval(contrast(recoded,1),contrast(recoded,2),d) == actual
    if pi:
        lo, hi = actual
        assert lo <= hi
        g0, g1 = ((d,-d) if pi > 0 else (-d,d))
        assert witness(xs,lo)[1] == g0 and witness(xs,hi)[1] == g1
        assert witness(recoded,lo)[1] == -g0
        assert abs(witness(xs,(lo+hi)/2)[1]) <= d
        for forbidden in (lo-F(1,100),hi+F(1,100)):
            assert abs(witness(xs,forbidden)[1]) > d
    else:
        for b in (F(-13),F(0),F(11)):
            assert witness(xs,b)[1] == r
            assert (abs(r) <= d) == (actual == 'all')
    print(f'first stage={pi}; bound={d}; compatible={actual}')

assert witness(rows(F(3,8)),F(-7,3)) == (F(130,3), F(1,8),
                                           (F(-1,6),F(1,6),F(-1,6),F(1,6)))
print('All exact moment, endpoint, and observational-witness checks passed.')
```

## Sources

[1] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Econometrics/BoundedExclusion.lean
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/BoundedExclusion.md
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-bounded-exclusion.md
[4] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[5] https://github.com/matheconlib/matheconlib/pulls?q=is%3Apr+is%3Aopen
[6] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[7] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[8] https://github.com/matheconlib/matheconlib/pull/380
[9] https://github.com/matheconlib/matheconlib/pull/419
[10] https://github.com/matheconlib/matheconlib/issues/400
[11] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
