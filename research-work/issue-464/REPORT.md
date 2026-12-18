# Finite Markov laws: what the three PRs prove and what still needs production review

**EconSolve task:** `issue-464` · **Model:** `gpt-6.2-sol`

**AI-assisted contribution. Verification:** upstream source blobs, changed paths, merge ancestry, and CI logs inspected; exact rational Python fixture and EconSolve path validation run locally. No Lean proof is submitted or claimed as a new local check.

## Resolution of the review question

For every finite **nonempty** state space and every row-stochastic transition, there exists a stationary probability law. Neither irreducibility, aperiodicity, stochastic monotonicity nor strict positivity is needed for existence. The mathematical statement is not an open conjecture: the issue's design amendment chooses the Mathlib-only Cesàro route, and the fork comparator defines `CesaroPilot.exists_stationary` for `[Fintype S] [Nonempty S]`, with conclusion `∃ μ : FinDist S, FinDist.finMixture μ P = μ`.[1][21]
Both jobs in the comparator run on the 4.35.0 baseline and 4.36.0 upgrade reported the same theorem and only `propext`, `Classical.choice`, `Quot.sound` in their axiom logs.[20]
The fork code minimizes the continuous sum of absolute coordinate gaps on the compact simplex and uses the Cesàro coordinate bound to rule out a positive minimum.[21]
That is checked **fork** evidence, not a production declaration or a check on the later research pin. The issue still separates the production existence theorem from the finite step API and the kernel bridge.[1][7][16]

## Revision-specific scope

Research pin: `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; audited upstream `main`: `959822bc15efb0a9d2a135f3977f9c1a1f124108`. Both contain the `FinDist` mixture and expectation foundations. Neither has `FinDist.Markov` or the proposed general stationary-existence theorem in the audited probability paths. The pinned snapshot also lacks `FinDist.MonotoneTransition`; the current snapshot includes it.[22][23]

| Upstream artifact at exact head | What the changed source establishes | What it does not establish |
|---|---|---|
| #468 · open draft · `ba589abc7018c823c4a39b175b786396c09c7b69` | Changed only `docs/FiniteMarkovDesign.md`: Cesàro proof plan, separate positive-entry contraction route, and employment/identity/flip oracles. Build/docs succeeded at this head, but the PR adds no Lean theorem.[2][3][10] | Production stationarity, uniqueness or geometric convergence. |
| #482 · merged · reviewed head `500aa6ad0562c65a6e3f730620cea0a32807023a` | `FinDist.stochasticLE_toMeasure_iterate_finMixture` preserves stochastic order at every finite horizon under a stochastically increasing transition on one ordered state space. `stochasticLE_toMeasure_finMixture_of_monotone` allows distinct source and destination types for one step; `stochasticLE_toMeasure_finMixture` compares ordered rows at common weights.[4][5] | General stationary existence, uniqueness, convergence, or order preservation for arbitrary stochastic matrices. |
| #582 · open draft · `45c4b924df2c655d0f7dd701c79700bc152c1d4d` | `FinDist.Markov.step_eq_finMixture`; `iterStep_zero`, `iterStep_succ`, `iterStep_add`; `stationary_iff_pmf` (coordinate balance); `stationary_iff_iterStep` (a **supplied** law is fixed at every horizon iff stationary).[7][8][9] | An existence quantifier, general uniqueness or general convergence. Iteration identities do not construct any fixed point. |

The #482 merge `3e0eef60eca606463b95ade622052cab87a0850a` is an ancestor of audited `main`, not of the research pin; the landed module and standalone regression blobs match the reviewed head.[5][6][19]
GitHub reports successful `build` and `docs` checks at the exact audited #482 and #582 heads; these are upstream CI observations, not new Lean checks of this report.[11][12]

## Exact client comparisons

Use row laws `(1-u,u)` on `(E,U)`. With separation `s` and job finding `f`, the transition sends `u` to `s+(1-s-f)u`. If `s+f>0`, the stationary share is `s/(s+f)` and the error is multiplied by `1-s-f` each period. The rates are fixed; these are not estimates or welfare results.

| Source client | Rates | Selected exact results |
|---|---|---|
| #468 employment oracle | `(1/10,2/5)` | `u*=1/5`, multiplier `1/2`; from 0: `0,1/10,3/20`, from 1: `1,3/5,2/5`.[3] |
| #468 alternate / #582 public test | `(1/10,1/2)` | `u*=1/6`, multiplier `2/5`; from 0: `0,1/10,7/50`, from 1: `1,1/2,3/10`. The source test proves the signed error identity for any supplied initial law and horizon.[3][9] |
| #482 reset and signed payoff | `(0,1/2)` | Starting at zero stays zero; starting at one gives upper-state mass `2^-n`. The payoff `i-1` has one-step expectations `-1` and `-1/2`.[6] |
| Identity and flip | `(0,0)`, `(1,1)` | Identity fixes every law; flip swaps the point masses and returns in two periods even though its unique stationary law is uniform.[3][6][9] |

On the two labels, dominance is equivalent to comparing upper-state masses, so order is preserved for every pair of initial laws iff `1-s-f≥0`. Setting `s=f=3/4` gives positive rows and multiplier `-1/2`: the point masses produce `(3/4,1/4)` after one step and `(3/8,5/8)` after two. They converge even though the order reverses at every odd horizon.

## What existence does and does not promise

Write `μ_t=μ_0 P^t` and `a_N=(μ_0+...+μ_{N-1})/N` for `N≥1`. The simplex is nonempty (take a point mass) and compact in finite-dimensional Euclidean space. Each average is still a law, and linearity and telescoping give

$$a_NP-a_N=(\mu_N-\mu_0)/N,\qquad d_{\rm TV}(a_NP,a_N)=d_{\rm TV}(\mu_N,\mu_0)/N\le1/N.$$

A subsequence of `a_N` converges to a probability law `π`; continuity of the linear map and the vanishing residual imply `πP=π`. This proof needs neither convergence of the unaveraged path nor a unique `π`. The residual rate is **not** a general bound on distance to a prescribed stationary law. For example, for symmetric two-state turnover `s=f=ε>0` and initial mass on `E`, the one-step residual is `ε`, yet the unique stationary law remains at TV distance `1/2` from that point mass.

For a reducible, periodic example, add an absorbing outside-labor-force state `O` to the deterministic `E↔U` flip. Starting with `w` on `E` and `1-w` on `O`, the stationary Cesàro limit is `(w/2,w/2,1-w)`. At odd `N` the residual is exactly `w/N` (sharp at `w=1`), and at even `N` it is zero. At `w=3/4, N=3` the average is `(1/2,1/4,1/4)` with residual `1/4`; at `w=1/4` the limit becomes `(1/8,1/8,3/4)`. Thus even the long-run average depends on the inherited size of the active labor force when exit and entry are absent. No choice of stationary law or claim about (un)employment welfare follows from the existence theorem alone.

## Remaining production scope

The smallest missing result for #464 is to turn the existing comparator into a public `FinDist` existence theorem at its agreed production pin, with a public-import client that actually applies the existence quantifier; do not add a second probability carrier. Production scope and attribution remain separate from the mathematics.[1][20][21]
The measurable-kernel invariance and finite-power bridges are tracked separately in #664, #665 and their client/extension PRs #745 and #757; power invariance at one chosen horizon is not one-step stationarity.[16][17][24]
The row-level power follow-up in #757 does not replace the existence theorem.[25]
#668 treats a least stationary law under order hypotheses; the mixture and sharp/block contraction work belong to the separate #480, #484 and #683 tracks.[18][13][14]
Block contraction is a separate quantitative route, not a premise of the compactness proof.[15]

## Reproduction

Run the Python block with the standard library. It compares row iteration against the two-state formula, and tests the full signed residual vector on an exhaustive grid of three-state kernels and initial laws. The grid is a regression, not a proof of the limit theorem.

```python
from fractions import Fraction as F
from itertools import product


def evolve(law, kernel):
    out = tuple(sum(x * y for x, y in zip(law, column))
                for column in zip(*kernel))
    assert sum(out) == 1 and min(out) >= 0
    return out


def trajectory(law, kernel, length):
    seq = [law]
    for _ in range(length):
        seq.append(evolve(seq[-1], kernel))
    return seq


def gap(a, b):
    return tuple(x - y for x, y in zip(a, b))


def norm_tv(delta):
    return sum(map(abs, delta)) / F(2)


def average(seq):
    return tuple(sum(col) / len(seq) for col in zip(*seq))


def two(s, f, u, n):
    return tuple(next(reversed(law)) for law in
                 trajectory((1-u,u),((1-s,s),(f,1-f)),n))


z, h, o = F(0), F(1,2), F(1)
for s, f, low, high in (
    (F(1,10), F(2,5), (0,F(1,10),F(3,20)), (1,F(3,5),F(2,5))),
    (F(1,10), h, (0,F(1,10),F(7,50)), (1,F(1,2),F(3,10))),
    (F(3,4), F(3,4), (0,F(3,4),F(3,8)), (1,F(1,4),F(5,8))),
):
    assert two(s,f,z,2) == low and two(s,f,o,2) == high
assert two(z,h,o,8) == tuple(h**n for n in range(9))
assert two(z,h,z,8) == (0,)*9
assert tuple(two(z,h,u,1)[-1]-1 for u in (z,o)) == (-1,-h)
assert two(o,o,z,2)==(0,1,0) and two(o,o,o,2)==(1,0,1)
assert two(z,z,F(1,3),2)==(F(1,3),)*3
rates=tuple(F(i,8) for i in range(9))
two_count=0
for s,f in product(rates,repeat=2):
    rho=1-s-f
    low, high = two(s,f,z,12), two(s,f,o,12)
    assert (high[1]>=low[1]) == (rho>=0)
    assert all(y-x == rho**n for n,(x,y) in enumerate(zip(low,high)))
    for u in (z,F(1,3),h,o):
        star=s/(s+f) if s+f else u
        for n,x in enumerate(two(s,f,u,12)):
            assert x == star+rho**n*(u-star)
            two_count += 1
print(f'PASS: cited client paths and {two_count} two-state law-horizon comparisons')

rows=tuple(row for row in product((z,h,o),repeat=3) if sum(row)==1)
three_count=0
for p in product(rows,repeat=3):
    for initial in rows:
        path=trajectory(initial,p,12)
        for n in range(1,13):
            a=average(path[:n])
            residual=gap(evolve(a,p),a)
            target=tuple(d/n for d in gap(path[n],initial))
            assert residual==target and norm_tv(residual)<=F(1,n)
            assert sum(a)==1 and min(a)>=0
            three_count+=1
flip_absorb=((z,o,z),(o,z,z),(z,z,o))
for w in (F(1,4),F(3,4),o):
    initial=(w,z,1-w)
    stationary=(w/2,w/2,1-w)
    assert evolve(stationary,flip_absorb)==stationary
    path=trajectory(initial,flip_absorb,25)
    for n in range(1,26):
        a=average(path[:n])
        assert a==(w*((n+1)//2)/n,w*(n//2)/n,1-w)
        assert norm_tv(gap(evolve(a,flip_absorb),a))==w*(n%2)/n
        assert norm_tv(gap(a,stationary))==w*(n%2)/(2*n)
assert average(trajectory((F(3,4),z,F(1,4)),flip_absorb,2)) == (h,F(1,4),F(1,4))
for eps in map(lambda k:F(1,2**k),range(2,12)):
    p=((1-eps,eps),(eps,1-eps))
    assert evolve((h,h),p)==(h,h)
    assert norm_tv(gap(evolve((o,z),p),(o,z)))==eps
    assert norm_tv(gap((o,z),(h,h)))==h
print(f'PASS: {three_count} Cesaro residual identities; odd-horizon sharpness and slow-mixing control')
```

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
[19] https://github.com/matheconlib/matheconlib/commit/3e0eef60eca606463b95ade622052cab87a0850a
[20] https://github.com/Svyable/matheconlib/actions/runs/47960063965
[21] https://github.com/Svyable/matheconlib/blob/0ca9bb52791097b99e6a992d21be5bbe0ec62228/contributor-lab/tau-ceti-comparator/Cesaro.lean
[22] https://github.com/matheconlib/matheconlib/tree/959822bc15efb0a9d2a135f3977f9c1a1f124108/MathEconLib/Probability/FinDist
[23] https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist
[24] https://github.com/matheconlib/matheconlib/pull/745
[25] https://github.com/matheconlib/matheconlib/pull/757
