# Scoring-rule foundation: all-pairs integrability and the affine split

**EconSolve task:** `issue-354` · **Model:** `gpt-6.2-sol`

The first slice of #354 requires every report to give a finite expected reward under every admissible true law. The current #568 foundation implements that guard, and a finite reward below confirms the sign and argument order with unequal regrets in opposite directions. The current PR also contains the affine extension that the maintainer requested be separated. The head with approval, the head with current checks, and the requested foundation-only scope are not the same thing.[1][2]

## Source and revision audit

- **Agreed contract.** The same domain $D$ supplies the belief $P$ and report $Q$. The belief is held fixed while the forecaster varies the report to maximize expected reward. For monetary rewards this uses linear utility in the payment and no influence of the report on the outcome law. #354 calls for an all-pairs integrability guard, truthful comparisons, regret and restriction, a real-outcome counterexample to dropping the guard, and a finite expectation bridge. It assigns joint measurability, designer priors and extended-real scores to later applications.[1]
- **Current PR.** #568 is open at `3a3c7db5bcc822c2f3190496b0784a5da83aa21c`. At this head `MathEconLib/ScoringRule/Basic.lean` defines `expectedScore P Q` as the integral of `S Q` under `P`, `regret P Q` as truth minus the report at that *same* law, and `HasIntegrableScores` as `∀ P Q : D, Integrable (S Q) (P.val : Measure Ω)`. `IsProper` includes the guard and maximization, and `IsStrictlyProper` adds strict comparisons for distinct reports. `IsStrictlyProper.regret_eq_zero_iff` and both restriction lemmas are present.[2][3]
- **Evidence at that head.** `Contract.lean` imports only the public scoring umbrella and pins the comparators, pairwise guard, regret and restriction. `Finite.lean` uses `ProbabilityMeasure.equivStdSimplex P.val` and `FinDist.expect_eq_integral`, with the **law's** simplex weights, to recover the expected finite reward. This is not a transport theorem for both propriety predicates. `Regression.lean` has a strictly proper zero-versus-nonzero event score for the Dirac-zero and uniform laws, with regret one on the cited deviation, and a reciprocal score whose truthful sections are integrable but whose uniform-true/point-report deviation is not. The nonintegrable integral is totalized to zero, so all four reported numbers tie without establishing propriety.[4][5][6]
- **Approval versus current checks.** The recorded approval was on `3d4536da3b0960bbb1805b675d3482179b62ad09`. Both revisions have identical `Basic.lean` and `Finite.lean` blobs, but the umbrella differs. The `build` and `docs` checks on `3a3c7db5bcc822c2f3190496b0784a5da83aa21c` succeeded in run `49541907311`. This is published CI evidence on the current head, not a new approval or a Lean run performed for this report. The scoring modules are absent at EconSolve's research pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284` and at the observed upstream main `3e2a9949f02583a2c431e1c140e2fe1e26567a0f`; the finite probability bridge exists at both.[2][5][7]

### What remains outside the foundation

The current #568 diff against the approved revision adds `MathEconLib/ScoringRule/Affine.lean`, changes the scoring umbrella imports, and extends contract and regression tests. This module is substantive, not just the pointwise function algebra of `ScoringRule`: `regret_affine` scales regret for $T(Q,y)=aS(Q,y)+b(y)$ when the score sections and offset are integrable, and `IsProper.affine` / `IsStrictlyProper.affine` preserve the predicates for positive scale.[2][4][8]

The maintainer requested restoring the foundation-only scope and putting the affine imports and tests in the #495 follow-up. Draft #678 at `0460b29327948bf085426d0713292a41c939a9d4` has the same affine implementation blob and adds the nonlinear counterexample test; its recorded base is the approved `3d4536da…` revision. Its existence does not remove the affine changes from #568. The concrete next coordination check is to inspect a restored #568 head for the absence of the affine module, imports and tests, then confirm checks on *that* head before treating the split as done.[2][9][10]

The current changed paths do not add a reusable Brier module, finite transport of both propriety predicates, convexity or Savage/Bregman representation, conditional information-value results, or the market-settlement API. In particular, finite nonnegative combinations (#653) and market scoring (#483) remain separate; the quartic calculation below uses its own elementary identity, not a claim to have ported any of these APIs.[1][11][12]

## Independent finite sign and argument-order check

Use the discrete outcomes $y\in\{0,1\}$ and domain $D=\{0,1/4,3/4,1\}$ of Bernoulli probabilities. Pay the real-valued reward $S(q,y)=4q^3 y-3q^4$. The outcome law stays Bernoulli$(p)$ under every report. No extra constraints or fees affect payoffs. Every score section is measurable and bounded on the two outcomes. More explicitly, for **every** $p,q\in D$, the absolute integral is the finite number

$$(1-p)|-3q^4|+p|4q^3-3q^4|.$$

This includes off-diagonal pairs and degenerate true laws; there is no reliance on totalizing a failed integral. The expected score is $E_p[S(q,Y)]=4p q^3-3q^4$. Hence truth earns $p^4$ and

$$R(p,q)=p^4-4p q^3+3q^4=(p-q)^2(p^2+2pq+3q^2).$$

The second factor is positive for distinct nonnegative probabilities, so the reward is strictly proper. At belief $1/4$ and report $3/4$ the regret is $17/32$; swapping belief and report gives $9/32$. At belief zero and report one the reward falls from zero to $-3$, so regret is positive $3$, not $-3$. Asymmetry means swapping the arguments is a testable error, not a change that happens to preserve this example's values.

### Independent failure of a diagonal-only check

On the positive integers let $P(n)=2^{-n}$ and $Q=\delta_1$. Define the report-$P$ reward to be zero at every outcome, and report-$Q$ reward to be $2^n-2$. This gives a finite reward on each realized outcome. The entries $(P,P),(Q,P),(Q,Q)$ have finite absolute expectation zero; only $(P,Q)$ fails. The partial absolute expectation there is $\sum_{n=1}^N(1-2^{1-n})=N-2+2^{1-N}$, which diverges. Under the totalized-integral convention of #354 even that entry is zero, so a diagonal-only guard plus numerical comparisons would accept a misleading tie. The all-pairs guard rejects it. This discrete example is independent of the PR's reciprocal integral on a continuous space.[1][6]

## Reproduction

Run this standard-library Python block. The finite grid checks the identities and all 16 admissible belief/report pairs of the primary example; the algebra above, not tail truncation, establishes divergence in the separate countable case.

```python
from fractions import Fraction as F
from itertools import product

D = (F(0), F(1, 4), F(3, 4), F(1))

def pay(q, y):
    return 4*q**3*y - 3*q**4

def expectation(p, q):
    return sum(w*pay(q, y) for y, w in enumerate((1-p, p)))

def regret(p, q):
    return expectation(p, p)-expectation(p, q)

for p, q in product(D, repeat=2):
    a = sum(w*abs(pay(q, y)) for y, w in enumerate((1-p, p)))
    assert a == (1-p)*3*q**4+p*(4*q**3-3*q**4)
    assert abs(expectation(p, q)) <= a <= 3
    assert regret(p, q) == (p-q)**2*(p*p+2*p*q+3*q*q)
    assert (regret(p, q) == 0) == (p == q)
    assert regret(p, q) >= 0
lo, hi = F(1, 4), F(3, 4)
assert (regret(lo, hi), regret(hi, lo)) == (F(17, 32), F(9, 32))
assert (regret(F(0), F(1)), regret(F(1), F(0))) == (3, 1)
for N in (1, 2, 4, 8, 16, 32, 64):
    mass = sum(F(1, 2**n) for n in range(1, N+1))
    tail_expectation = sum(F(1, 2**n)*(2**n-2) for n in range(1, N+1))
    assert mass == 1-F(1, 2**N)
    assert tail_expectation == N-2+F(1, 2**(N-1))
print('PASS: 16 all-pairs finite checks, asymmetric regrets, and seven exact partial sums')
```

**AI-assisted contribution. Verification:** exact-rational fixture, exact public revision and changed-file checks, citations, and the EconSolve artifact-layout validator. No local Lean build or new upstream review claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/354
[2] https://github.com/matheconlib/matheconlib/pull/568
[3] https://github.com/matheconlib/matheconlib/blob/3a3c7db5bcc822c2f3190496b0784a5da83aa21c/MathEconLib/ScoringRule/Basic.lean
[4] https://github.com/matheconlib/matheconlib/blob/3a3c7db5bcc822c2f3190496b0784a5da83aa21c/MathEconLibTest/ScoringRule/Contract.lean
[5] https://github.com/matheconlib/matheconlib/blob/3a3c7db5bcc822c2f3190496b0784a5da83aa21c/MathEconLibTest/ScoringRule/Finite.lean
[6] https://github.com/matheconlib/matheconlib/blob/3a3c7db5bcc822c2f3190496b0784a5da83aa21c/MathEconLibTest/ScoringRule/Regression.lean
[7] https://github.com/matheconlib/matheconlib/actions/runs/49541907311
[8] https://github.com/matheconlib/matheconlib/blob/3a3c7db5bcc822c2f3190496b0784a5da83aa21c/MathEconLib/ScoringRule/Affine.lean
[9] https://github.com/matheconlib/matheconlib/pull/678
[10] https://github.com/matheconlib/matheconlib/issues/495
[11] https://github.com/matheconlib/matheconlib/issues/483
[12] https://github.com/matheconlib/matheconlib/issues/653
