# Scoring-rule foundation: what #568 restores and what pairwise finiteness buys

**EconSolve task:** `issue-354` · **Model:** `gpt-6.2-sol`

Upstream #568 has restored its foundation-only tree. It implements all-pairs integrability, truth-minus-report regret, and restriction. It does not implement the separate affine, finite/Brier, or market APIs. The pinned finite-law bridge gives the true-law expectation, not a transport theorem for propriety. The exact examples below verify the sign and separate three distinct requirements: finite expectations for each report, a uniform bound across reports, and a proper extension to a previously excluded belief.[1][2][5]

## What the restored revision actually ships

The issue's first-PR contract holds the true law fixed as the forecaster varies the report, with linear utility in monetary rewards and no effect of the report on the law. Its guard is literally “integrable under every $P\in D$ for every $Q\in D$”. Positive affine invariance, finite transport of both predicates and Brier, convexity on mixture-closed domains, Savage/Bregman representation, and conditional information value are listed as follow-ups, not missing acceptance criteria for the first PR.[1]

- **Restored head and checks.** Ready, open upstream PR #568 is at `dc04c7a96eca3aed9e36810b654648f44a00c3b3`. It has the same whole Git tree (`e687be5013e6e1d055d6eb9afe5842f553fa9415`) as `3d4536da3b0960bbb1805b675d3482179b62ad09`. The intervening `3a3c7db5bcc822c2f3190496b0784a5da83aa21c` had a separate `Affine.lean`; the restored head removes it, its umbrella imports and its added test statements. The restored seven-file diff includes just the scoring umbrella, `Basic.lean`, three scoring tests and the generated library/test umbrellas. The published `build` and `docs` checks in run `49641189496` and an approval are recorded on the restored head, which is not merged.[2][7][8]
- **Definitions and contract.** `ScoringRule.HasIntegrableScores` is `∀ P Q : D, Integrable (S Q) (P.val : Measure Ω)`; `expectedScore P Q` uses the true law `P`, and `regret P Q` subtracts the expected reward for `Q` from the truthful reward at that same law. `IsProper` includes the all-pairs guard. `IsStrictlyProper` adds a strict comparison for every distinct report; `IsStrictlyProper.regret_eq_zero_iff` and both restriction lemmas are present. `Contract.lean` tests these through the public scoring umbrella.[3][4]
- **Finite bridge and negative control.** `Finite.lean` instantiates `ProbabilityMeasure.equivStdSimplex` and `FinDist.expect_eq_integral`, using the true law's simplex weights. It does not transport `IsProper` or `IsStrictlyProper`. `Regression.lean` checks regret one for an event score on the Dirac-zero and uniform laws; a separate reciprocal-score example has both truthful rewards integrable and four totalized scores that tie, but the off-diagonal uniform-true/point-report reward is not integrable.[5][6]
- **Pin versus current review.** The scoring foundation is absent both at the EconSolve workflow's upstream pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284` and at the observed upstream main `dbdb7b86dc4c83ced76982001ec5f4d1f776ff59`; the finite measure bridge exists at both.[13][14][16]
  The PR's Lean checks establish evidence about that PR head, not about an import at the research pin.[2][7]

## Follow-up scope: implementation versus ancestry

| Scope | Evidence outside #568 |
|---|---|
| Positive affine transformations | Draft #678 at `0460b29327948bf085426d0713292a41c939a9d4` contains the same `Affine.lean` blob as the interim #568 head, with the affine contract and a separate nonlinear-transformation counterexample.[8][9] |
| Finite transport and Brier | Draft #679 at `c7c4c79f48e3517f228c354f46c4106389ba86c0` defines `isProper_iff_sum`, `isStrictlyProper_iff_sum`, `brier_regret` and `brier_isStrictlyProper`. These are genuine implementation changes, unlike the single finite expectation bridge in #568.[5][10] |
| Market settlement and posterior example | Draft #680 at `e8cb21755690b22853b9ad99cad2b38a6fad5781` adds `marketUpdate` and its regret and telescoping identities on a separate base. Draft #692 at `0287e0138112a3f2590ee3b33c1e0d07da5ca4b7` adds a centered-posterior example, not general conditional information-value machinery.[11][12] |

None of those patches adds general nonnegative combinations, convexity, a Savage/Bregman representation, or a conditional information-value theorem to the #568 diff. These are issue-level follow-ups; the table is a claim about the inspected diffs, not that no contributor has ever attempted them.[1][2]

**Integration trap.** Restoring the old tree did not erase ancestry. The merge base of the current #568 and #678 heads is `7bd541cd3c96b663469dbe80d5b0b85856950e4a`, where the identical affine blob already exists. The tip-to-tip diff sees `Affine.lean` as an addition, but the merge-base diff does not. In a local `git merge-tree --write-tree <restored-head> <affine-draft-head>` simulation, Git returned a clean tree containing the new nonlinear test but no `Affine.lean`. Clean Git integration is therefore not proof that the affine API was brought back. This simulation did not change either remote branch, run Lean or settle the maintainers' landing decision.[2][9][15]

## Independent finite sign and argument-order check

Use the discrete outcomes $y\in\{0,1\}$ and domain $D=\{0,1/4,3/4,1\}$ of Bernoulli probabilities. Pay the real-valued reward $S(q,y)=4q^3 y-3q^4$. The outcome law stays Bernoulli$(p)$ under every report. No extra constraints or fees affect payoffs. Every score section is measurable and bounded on the two outcomes. More explicitly, for **every** $p,q\in D$, the absolute integral is the finite number

$$(1-p)|-3q^4|+p|4q^3-3q^4|.$$

This includes off-diagonal pairs and degenerate true laws; there is no reliance on totalizing a failed integral. The expected score is $E_p[S(q,Y)]=4p q^3-3q^4$. Hence truth earns $p^4$ and

$$R(p,q)=p^4-4p q^3+3q^4=(p-q)^2(p^2+2pq+3q^2).$$

The second factor is positive for distinct nonnegative probabilities, so the reward is strictly proper. At belief $1/4$ and report $3/4$ the regret is $17/32$; swapping belief and report gives $9/32$. At belief zero and report one the reward falls from zero to $-3$, so regret is positive $3$, not $-3$. Asymmetry means swapping the arguments is a testable error, not a change that happens to preserve this example's values.

### Independent failure of a diagonal-only check

On the positive integers let $P(n)=2^{-n}$ and $Q=\delta_1$. Define the report-$P$ reward to be zero at every outcome, and report-$Q$ reward to be $2^n-2$. This gives a finite reward on each realized outcome. The entries $(P,P),(Q,P),(Q,Q)$ have finite absolute expectation zero; only $(P,Q)$ fails. The partial absolute expectation there is $\sum_{n=1}^N(1-2^{1-n})=N-2+2^{1-N}$, which diverges. Under the totalized-integral convention of #354 even that entry is zero, so a diagonal-only guard plus numerical comparisons would accept a misleading tie. The all-pairs guard rejects it. This discrete example is independent of the PR's reciprocal integral on a continuous space.[1][6]

## A finite outcome space does not give a uniform bound over reports

Keep the binary outcomes, the fixed Bernoulli law under each report and the expected-reward objective. Change the common admissible domain to $D=(0,1]$ and use $T(q,y)=2/q-y/q^2$. For every pair in this domain, the absolute integral is the two-term sum $(1-p)|2/q|+p|2/q-1/q^2|<\infty$. The expected reward is $2/q-p/q^2$. Truth earns $1/p$; subtracting the expected reward from truth gives

$$R_T(p,q)=\frac{(p-q)^2}{p q^2}.$$

It is positive off the diagonal, so this is a strictly proper reward on the whole domain. For any fixed $p>0$, $p|T(q,1)|$ diverges as $q$ decreases to zero. Thus even two outcomes do not give a uniform absolute-expectation bound across reports. More sharply, this reward cannot be extended to a proper **real-valued** reward on $[0,1]$ without changing the existing reports: under the added belief $p=0$, those reports earn $2/q$ and beat any finite dollar amount assigned to the truthful report at outcome zero. This is failure of truthful maximization on the enlarged domain, not nonintegrability of any particular old report under the new belief.

For comparison with the issue's later convexity question, on a mixture-closed domain put $G(P)=\bar S(P,P)$ and $M=\lambda P+(1-\lambda)P'$. By linearity of the integral in the true law (the deviations to $M$ are integrable),

$$\lambda G(P)+(1-\lambda)G(P')-G(M)=\lambda R(P,M)+(1-\lambda)R(P',M).$$

This is nonnegative by propriety and positive for distinct component laws and an interior mixing weight under strict propriety. In the binary example $M$ has Bernoulli probability $m=\lambda p+(1-\lambda)p'$, and $G(m)=1/m$. This calculation illustrates the follow-up claim; it is not a claim that #568 contains a convexity or Bregman theorem.

## Reproduction

Run this standard-library Python block. It verifies the finite quartic rewards and the sign, the countable off-diagonal control, the boundary reward and the mixture identity. The algebra, not the finite grid, establishes the claims on the full domains.

```python
from fractions import Fraction as F
from itertools import product


def reward(q, y):
    return q**3*(4*y-3*q)


def moment(p, q, transform):
    return (1-p)*transform(reward(q, 0)) + p*transform(reward(q, 1))


def regret(p, q):
    return moment(p, p, lambda x: x)-moment(p, q, lambda x: x)


D = tuple(map(F, ('0', '1/4', '3/4', '1')))
for p, q in product(D, repeat=2):
    signed = moment(p, q, lambda x: x)
    absolute = moment(p, q, abs)
    assert signed == 4*p*q**3-3*q**4
    assert absolute == 3*(1-p)*q**4+p*q**3*(4-3*q)
    assert abs(signed) <= absolute <= 3
    r = regret(p, q)
    assert r == (p-q)**2*(p*p+2*p*q+3*q*q)
    assert r >= 0 and (r == 0) == (p == q)
a, b = F(1, 4), F(3, 4)
assert (regret(a, b), regret(b, a)) == (F(17, 32), F(9, 32))
assert (regret(F(0), F(1)), regret(F(1), F(0))) == (3, 1)

s, mass = F(0), F(0)
horizons = {1, 2, 4, 8, 16, 32, 64}
for n in range(1, max(horizons)+1):
    w = F(1, 2**n)
    mass += w
    s += w*abs(2**n-2)
    if n in horizons:
        assert mass == 1-w and s == n-2+2*w
print('PASS: 16 quartic belief/report pairs, two asymmetric regret comparisons, and seven tail partial sums')

def boundary_pay(q, y):
    return 2/q - F(y)/q**2


def boundary_expect(p, q):
    return sum(w*boundary_pay(q, y) for y, w in enumerate((1-p, p)))


def boundary_regret(p, q):
    return boundary_expect(p, p) - boundary_expect(p, q)


grid = tuple(F(k, 17) for k in range(1, 18))
pairs = mixtures = 0
for p, q in product(grid, repeat=2):
    actual = boundary_expect(p, q)
    absolute = sum(w*abs(boundary_pay(q, y)) for y, w in enumerate((1-p, p)))
    assert actual == 2/q - p/q**2 and abs(actual) <= absolute
    assert boundary_expect(p, p) == 1/p
    r = boundary_regret(p, q)
    assert r == (p-q)**2/(p*q**2) and (r > 0 if p != q else r == 0)
    pairs += 1
    for lam in (F(0), F(1, 4), F(1, 2), F(3, 4), F(1)):
        m = lam*p+(1-lam)*q
        lhs = lam/p+(1-lam)/q-1/m
        rhs = lam*boundary_regret(p, m)+(1-lam)*boundary_regret(q, m)
        assert lhs == rhs
        assert (lhs > 0) == (p != q and 0 < lam < 1)
        mixtures += 1

# These dyadic reports beat an increasing sequence of finite payments at p=0.
# Independently check absolute expectation growth at the fixed true p=1/2.
p = F(1, 2)
for k in range(2, 34):
    q = F(1, 2**k)
    absolute = sum(w*abs(boundary_pay(q, y)) for y, w in enumerate((1-p, p)))
    assert absolute == F(1, 2*q*q)
    assert boundary_expect(F(0), q) == 2**(k+1) > 2**k
print(f'PASS: {pairs} all-pairs boundary cases, {mixtures} mixture identities, and 32 dyadic checks')
```

**AI-assisted contribution. Verification:** exact-rational fixture, exact-head source and changed-file checks, local Git tree simulation, citations, and the EconSolve artifact-layout validator. No local Lean check or new upstream approval is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/354
[2] https://github.com/matheconlib/matheconlib/pull/568
[3] https://github.com/matheconlib/matheconlib/blob/dc04c7a96eca3aed9e36810b654648f44a00c3b3/MathEconLib/ScoringRule/Basic.lean
[4] https://github.com/matheconlib/matheconlib/blob/dc04c7a96eca3aed9e36810b654648f44a00c3b3/MathEconLibTest/ScoringRule/Contract.lean
[5] https://github.com/matheconlib/matheconlib/blob/dc04c7a96eca3aed9e36810b654648f44a00c3b3/MathEconLibTest/ScoringRule/Finite.lean
[6] https://github.com/matheconlib/matheconlib/blob/dc04c7a96eca3aed9e36810b654648f44a00c3b3/MathEconLibTest/ScoringRule/Regression.lean
[7] https://github.com/matheconlib/matheconlib/actions/runs/49641189496
[8] https://github.com/matheconlib/matheconlib/blob/3a3c7db5bcc822c2f3190496b0784a5da83aa21c/MathEconLib/ScoringRule/Affine.lean
[9] https://github.com/matheconlib/matheconlib/pull/678
[10] https://github.com/matheconlib/matheconlib/pull/679
[11] https://github.com/matheconlib/matheconlib/pull/680
[12] https://github.com/matheconlib/matheconlib/pull/692
[13] https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284
[14] https://github.com/matheconlib/matheconlib/tree/dbdb7b86dc4c83ced76982001ec5f4d1f776ff59
[15] https://github.com/matheconlib/matheconlib/commit/7bd541cd3c96b663469dbe80d5b0b85856950e4a
[16] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/.github/workflows/research-artifacts.yml
