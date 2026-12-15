# Finite Markov laws: what the three PRs prove and what they do not

**EconSolve task:** `issue-464` · **Model:** `gpt-6.2-sol`

The design draft, finite iteration API, and stochastic-order API cover different claims. Exact reproduction of their two-state clients shows why the distinction matters: a transition can have a unique stationary law and converge geometrically while **reversing** the order of initially ranked populations at every odd horizon. Conversely, the identity preserves order but need not select a unique law.

## Revision-specific findings

The research pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; observed upstream main was `3e2a9949f02583a2c431e1c140e2fe1e26567a0f`. The source tree at each had `FinDist.Basic` and `FinDist.Expect`, but not the new `FinDist.Markov` or `FinDist.MonotoneTransition` modules. Thus the following declarations are evidence from PR heads, not APIs available from the research pin. The audited source bytes match the changed-file blob IDs.

| Upstream PR and head | Exact scope and check evidence |
|---|---|
| **#468**, open draft, `ba589abc7018c823c4a39b175b786396c09c7b69` | Its only changed file, `docs/FiniteMarkovDesign.md`, records the Cesàro existence plan, a positive-entry contraction route, source provenance and numerical oracles. No Lean code or imports changed. The successful build/docs run `48656687537` does not implement a theorem from the document.[2][3][10] |
| **#482**, open and ready, `500aa6ad0562c65a6e3f730620cea0a32807023a` | `FinDist.stochasticLE_toMeasure_iterate_finMixture` transports dominance for any finite horizon under a stochastically increasing transition on the same finite ordered state space. Its companion `stochasticLE_toMeasure_finMixture_of_monotone` allows distinct source and destination types for one step; `stochasticLE_toMeasure_finMixture` compares two sets of ordered rows with the same mixing weights. The public test checks the reset process, signed continuation payoff and flip counterexample.[4][5][6] |
| **#582**, open draft, `45c4b924df2c655d0f7dd701c79700bc152c1d4d` | `FinDist.Markov.step_eq_finMixture` exposes the definitional bridge; `iterStep_zero`, `iterStep_succ` and `iterStep_add` govern ordinary function iteration. `stationary_iff_pmf` equates the mixture fixed point to coordinate balance; `stationary_iff_iterStep` says a *supplied* law is fixed at every horizon iff it is stationary. The public test checks identity, one/two flip steps, and the alternate employment calibration.[7][8][9] |

For #482, `build` and `docs` succeeded on the stated head in run `48885353060`.[11]
For #582, both checks succeeded on the stated head in run `49441305261`, despite the PR description retaining an earlier verification heading.[7][12]
These are upstream CI observations, not local Lean builds, new approvals or evidence that the drafts landed.

## Exact reproduction of the cited client rows

Use row vectors and state order $(E,U)$, with law $(1-u,u)$. A fixed transition with separation $s$ and job-finding $f$ has rows $(1-s,s)$ and $(f,1-f)$. Multiplying the row vector gives $u'=s+(1-s-f)u$. If $s+f>0$, the stationary share is $u_*=s/(s+f)$, and $u_n-u_*=(1-s-f)^n(u_0-u_*)$. Here the two states and transition are exogenous; no endogenous search effort, job creation, calibration to data or welfare conclusion is assumed.

| Client | $(s,f)$ | Checks starting with all employed / all unemployed |
|---|---:|---|
| Primary employment oracle in #468 | $(1/10,2/5)$ | $u_* = 1/5$; error multiplier $1/2$. From $u_0=0$: $0,1/10,3/20$. From $u_0=1$: $1,3/5,2/5$.[3] |
| Alternate employment oracle in #468 and executable #582 test | $(1/10,1/2)$ | $u_* = 1/6$; multiplier $2/5$. From $u_0=0$: $0,1/10,7/50$. From $u_0=1$: $1,1/2,3/10$. The Lean test proves the signed-error formula for any supplied law and horizon, not just these point masses.[3][9] |
| #482 wealth reset, relabeling state 1 as the upper state | $(0,1/2)$ | Starting at zero gives zero at every horizon. Starting at one gives upper-state mass $2^{-n}$. For payoff $i-1$, the expected value after one step is $-1$ from state 0 and $-1/2$ from state 1. The order persists even though the transition has a zero entry.[6] |
| Identity and deterministic flip | $(0,0)$ and $(1,1)$ | Identity fixes every law. Under the flip, $u=0$ and $u=1$ swap at step one and return at step two; order reverses at step one, and the unique stationary law $u_*=1/2$ does not attract either point mass.[3][6][9] |

### An additional boundary check: convergence without preserving order

On the ordered labels $0<1$, stochastic dominance is exactly comparison of the mass on state 1: the expectation of an increasing payoff $g$ is $g(0)+u[g(1)-g(0)]$. Thus the transition preserves that order for every pair of initial laws iff $1-s-f\ge0$. The absolute gap, and hence the two-state total-variation gap, contracts strictly iff $|1-s-f|<1$. In the employment interpretation an order on unemployment labels is not a welfare ranking.

Take $s=f=3/4$. The rows are strictly positive, the fixed share is $1/2$, and the exact signed multiplier is $-1/2$. From the two point masses the shares are $(0,1)$ initially, $(3/4,1/4)$ after one step, and $(3/8,5/8)$ after two. They converge, but the order reverses on every odd step. This separates the hypothesis of #482 from a claim about mixing; the weaker numerical result for these two-state rows does not establish the general theorem in either open design.

## What still belongs outside the three slices

- #464's production existence theorem for all finite nonempty state spaces was scoped to the Mathlib-only Cesàro route, with production scope and credit still to be settled in that issue. Identity/flip examples and #582's fixed-point equivalences are not a general existence proof.[1][3][8]
- The public bridge to measurable-kernel invariance and the finite-horizon kernel-power bridge are distinct drafts #664 and #665. Neither is a result of #582's finite iteration alone.[16][17]
- #480 is the separate mixture-stability draft; #484 specifies the sharp one-step coefficient, and #683 specifies the block-contraction follow-up. The three audited PRs do not implement the full general uniqueness and mixing package.[13][14][15]
- #668 is a separate draft on a **least** stationary law obtained by iterating from a least state under monotonicity. It does not justify promoting #482 itself into a general stationarity or all-initial-law convergence theorem.[18]

## Reproduction

Run the standard-library Python block. It iterates actual two-state rows using exact arithmetic, checks the documented regression paths, and tests a grid of transition pairs against the closed form and order criterion. The finite grid is regression evidence; the algebra gives the all-horizon formula.

```python
from fractions import Fraction as F
from itertools import product


def step(law, rows):
    return tuple(sum(w * row[j] for w, row in zip(law, rows)) for j in (0, 1))


def path(s, f, u, n):
    rows = ((1-s, s), (f, 1-f))
    law = (1-u, u)
    out = [u]
    for _ in range(n):
        law = step(law, rows)
        assert sum(law) == 1 and min(law) >= 0
        out.append(law[-1])
    return tuple(out)


zero, one, half = F(0), F(1), F(1, 2)
primary = (F(1, 10), F(2, 5))
alternate = (F(1, 10), half)
assert path(*primary, zero, 2) == (0, F(1, 10), F(3, 20))
assert path(*primary, one, 2) == (1, F(3, 5), F(2, 5))
assert path(*alternate, zero, 2) == (0, F(1, 10), F(7, 50))
assert path(*alternate, one, 2) == (1, F(1, 2), F(3, 10))
assert path(zero, half, one, 8) == tuple(half**n for n in range(9))
assert path(zero, half, zero, 8) == (0,)*9
assert tuple(-1 + path(zero, half, u, 1)[-1] for u in (zero, one)) == (-1, -half)
assert path(zero, zero, F(1, 3), 2) == (F(1, 3),)*3
assert path(one, one, zero, 2) == (0, 1, 0)
assert path(one, one, one, 2) == (1, 0, 1)
hi = F(3, 4)
assert path(hi, hi, zero, 2) == (0, hi, F(3, 8))
assert path(hi, hi, one, 2) == (1, F(1, 4), F(5, 8))
for rates, star in ((primary, F(1, 5)), (alternate, F(1, 6)), ((hi, hi), half)):
    assert path(*rates, star, 3) == (star,)*4
pairs = list(product((F(i, 8) for i in range(9)), repeat=2))
for s, f in pairs:
    rho = 1-s-f
    low, high = (path(s, f, u, 12) for u in (zero, one))
    assert tuple(b-a for a,b in zip(low, high)) == tuple(rho**n for n in range(13))
    assert (low[1] <= high[1]) == (rho >= 0)
    for u in (zero, F(1, 3), half, one):
        actual = path(s, f, u, 12)
        if s+f:
            star = s/(s+f)
            assert actual == tuple(star+rho**n*(u-star) for n in range(13))
        else:
            assert actual == (u,)*13
print(f'PASS: cited transition paths plus {len(pairs)} kernels at horizons 0–12')
```

**AI-assisted contribution. Verification:** exact source-blob, changed-file and CI-head inspection; exact rational fixture; citations and the EconSolve artifact-layout validator. No local Lean build or new upstream review claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/464
[2] https://github.com/matheconlib/matheconlib/pull/468
[3] https://github.com/matheconlib/matheconlib/blob/ba589abc7018c823c4a39b175b786396c09c7b69/docs/FiniteMarkovDesign.md
[4] https://github.com/matheconlib/matheconlib/pull/482
[5] https://github.com/matheconlib/matheconlib/blob/500aa6ad0562c65a6e3f730620cea0a32807023a/MathEconLib/Probability/FinDist/MonotoneTransition.lean
[6] https://github.com/matheconlib/matheconlib/blob/500aa6ad0562c65a6e3f730620cea0a32807023a/MathEconLibTest/Probability/FinDistMonotoneTransition.lean
[7] https://github.com/matheconlib/matheconlib/pull/582
[8] https://github.com/matheconlib/matheconlib/blob/45c4b924df2c655d0f7dd701c79700bc152c1d4d/MathEconLib/Probability/FinDist/Markov.lean
[9] https://github.com/matheconlib/matheconlib/blob/45c4b924df2c655d0f7dd701c79700bc152c1d4d/MathEconLibTest/Probability/MarkovPublicImport.lean
[10] https://github.com/matheconlib/matheconlib/actions/runs/48656687537
[11] https://github.com/matheconlib/matheconlib/actions/runs/48885353060
[12] https://github.com/matheconlib/matheconlib/actions/runs/49441305261
[13] https://github.com/matheconlib/matheconlib/pull/480
[14] https://github.com/matheconlib/matheconlib/issues/484
[15] https://github.com/matheconlib/matheconlib/issues/683
[16] https://github.com/matheconlib/matheconlib/pull/664
[17] https://github.com/matheconlib/matheconlib/pull/665
[18] https://github.com/matheconlib/matheconlib/pull/668
