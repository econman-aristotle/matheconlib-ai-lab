# `validation-risk-lotteries`: equal means, tied outcomes, unequal risk premia

**Result.** Two lotteries over final wealth have the same mean, 5, but have unique certainty equivalents 4 and 121/25 under square-root utility. With the convention `premium = mean − certainty equivalent`, their premia are **+1** and **+4/25**, respectively. Under affine utility `v(w) = 2w + 3`, both certainty equivalents are 5 and both premia are zero.

**AI-assisted contribution. Verification:** pinned source inspection, read-only GitHub state and merge-ancestry checks, and a local lab artifact-path check and exact rational reproduction from the Python block below. The mathematical argument applies the pinned predicates and theorem contracts; this report is not a new kernel-checked Lean theorem, an upstream CI result, or an EconSolve acceptance.

## Assumptions and pinned contracts

This is the catalogue's ungraded Decision module validation: both the pinned brief and the deployed catalogue ask for the CE predicate with existence or uniqueness, and an affine equality check.[2][10]
The research artifact workflow pins MathEconLib at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; the lab protocol allows a report without `Proof.lean`.[11][3]
Upstream's checked-application guideline concerns new or materially changed main results presented upstream; this report neither changes such a result nor counts as such an application.[9]

Take expected utility over **final monetary wealth**, one shared utility index for all labels, with economic domain `I = [0, ∞)`. Set `u(w) = √w` on `I`, taking the total `Real.sqrt` convention (zero for negative input) when interpreting the Lean function. The type `α` indexes labels, not distinct prizes. Interpret each probability column as a `MathEconLib.Probability.FinDist α`: all entries are nonnegative and each column sums to 1. The separate outcome maps `x_A`, `x_B` give the payoffs. The pin's `FinDist.pmf`, `FinDist.expect_eq_sum` and `FinDist.expect_eq_sum_support` express expectation over all labels or just positive-mass labels.[30][12]

| Label | Mass A | Wealth A | Mass B | Wealth B |
|---|---:|---:|---:|---:|
| 0 | 1/8 | 1 | 1/5 | 4 |
| 1 | 3/8 | 1 | 3/5 | 4 |
| 2 | 1/2 | 9 | 1/5 | 9 |
| 3 | 0 | −1 | 0 | −1 |

Every positive-mass payoff is in `I`; the null label is deliberately outside `I`. For any real-valued `f`, regrouping the finite sum gives `E[f(X)] = Σ_w f(w) Σ_{a:x(a)=w} p_a`. Thus ties add mass: A is half at 1 and half at 9; B has 4/5 at 4 and 1/5 at 9. The null label changes neither moment. Removing duplicate labels *without* adding their probabilities would not represent the same lottery.

At the pin, in `MathEconLib.Decision`, `IsCertaintyEquivalent u I d x c` is `c ∈ I ∧ u c = d.expect (u ∘ x)`. `IsRiskPremium u I d x π` is that same predicate at `d.expect x − π`. The predicates themselves do not impose admissible support; this is a separate premise in the existence and sign results.[4]
`exists_isCertaintyEquivalent` needs convex `I`, `ContinuousOn u I` and positive-probability support in `I`, not monotonicity. `IsCertaintyEquivalent.eq_of_injOn` needs injectivity on `I`; `existsUnique_isCertaintyEquivalent` combines the hypotheses, and `existsUnique_isRiskPremium` is the corresponding premium result.[4]
The pinned `LotteryRiskAverse` compares `E[u(X)] ≤ u(E[X])`. Apply `lotteryRiskAverse_of_concaveOn` and specialize the vector-space outcome type to `ℝ`. For `IsRiskPremium.nonneg`, the pin also requires a convex domain, strict monotonicity, and admissibility; it does **not** assert strict positivity.[5][4]

## Application: existence, uniqueness and sign

The domain `I` is convex and `√w` is continuous and strictly increasing there: the square map is continuous and strictly increasing from `I` onto `I`, and its inverse is the square root. For `x,y ∈ I` and `λ ∈ [0,1]`, put `s = λ√x + (1−λ)√y`. Since `s ≥ 0`, the identity `λx + (1−λ)y − s² = λ(1−λ)(√x−√y)² ≥ 0` proves concavity by taking nonnegative roots. It also gives strict concavity for distinct `x,y` and `0 < λ < 1`. These facts and the support check meet the pinned existence, uniqueness and nonnegative-premium hypotheses. The pinned example `RiskAversionExamples.lotteryRiskAverse_sqrt` uses `Real.strictConcaveOn_sqrt.concaveOn` for this same utility and domain.[7]

| Lottery | `E[X]` | `m = E[√X]` | Candidate `c = m²` | `π = E[X] − c` |
|---|---:|---:|---:|---:|
| A | `(1 + 9)/2 = 5` | `(1 + 3)/2 = 2` | `4` | `1` |
| B | `(4/5)·4 + (1/5)·9 = 5` | `(4/5)·2 + (1/5)·3 = 11/5` | `121/25` | `4/25` |

In each row, `m ≥ 0`, so `c = m² ∈ I` and `u(c) = m`: this proves both conjuncts of `IsCertaintyEquivalent`. Conversely any candidate must be nonnegative and solve `√c = m`, hence must equal `m²`. This directly proves existence and uniqueness, and is the specialization of the two pinned CE contracts above. Substituting `π = 5 − c` satisfies `IsRiskPremium`; any other premium would give a different CE, so the premium is unique as well. This is exactly `isCertaintyEquivalent_iff_isRiskPremium_expect_sub` (or the dot-notation alias `IsCertaintyEquivalent.isRiskPremium`).[4]

**Why both signs are strictly positive.** Write `Y = √X` on the positive support. Then `π = E[Y²] − (E[Y])² = Σ_a p_a (Y_a − E[Y])²`. This is zero exactly when all positive-mass wealth outcomes are identical. Each lottery has two *distinct* positive-mass wealth outcomes, even after tied labels have been pooled. Thus the strict premium comes from the calculation, not from strengthening upstream's weak inequality. Since the mean is the same, B's CE exceeds A's by exactly the amount that A's premium exceeds B's: `21/25`.

**Economic check.** A is a mean-preserving spread of B under the coupling `(A,B)` with masses `1/2` at `(1,4)`, `3/10` at `(9,4)`, and `1/5` at `(9,9)`. The two marginals recover the pooled laws. Conditional on `B=4` the mean of A is `[(1/2)·1 + (3/10)·9]/(4/5) = 4`; conditional on `B=9` it is 9. Hence `E[A | B] = B`, so conditional Jensen gives weak preference for B for any concave expected-utility index on these payoffs. Square-root utility gives strict preference because the conditional law given `B=4` is nondegenerate.

## Affine equality on the same domain

Replace the utility with the **wealth-affine** index `v(w) = 2w + 3` (not an affine rescaling of `√w`). It is continuous, affine and strictly increasing on `I`. Linearity and normalization give `E[v(X)] = 2E[X] + 3 = 13 = v(E[X])` for both lotteries. This uses the real specialization of `FinDist.expect_smul` and `FinDist.expect_const_add`; the equality follows exactly, not from the weak Jensen conclusion.[12]

The mean belongs to `I`, so `v(5) = 13` proves the CE predicate at 5. Conversely `2c + 3 = 13` forces `c = 5`. Each unique premium is therefore `5 − 5 = 0`, although both lotteries still have spread in wealth. For a constant affine utility the Jensen equality still holds, but injectivity fails: every `c ≥ 0` is a CE and every `π ≤ 5` satisfies the premium predicate. In particular the zero premium exists but need not be unique, and `π = −1` is also a candidate. This distinction is why the source's sign result assumes strict rather than weak monotonicity.[4][6]

## Source and overlap audit

The catalogue's coordination snapshot is dated 2026-12-11 UTC; the following issue, PR, path and branch observations are from 2026-12-14 UTC.[10]
The checked merge commits in the first three rows are ancestors of the research pin (`git merge-base --is-ancestor`), not merely proposals or claims in closed issues.

| Upstream issue or PR | Live status and actual overlap |
|---|---|
| F1 #280 / #293 [13][14] | Issue closed; #293 merged (`79793e27ec695f1d3742238993553e8267fe96c6`). It changed `Decision/RiskAversion.lean`, the finite-expectation/convexity files and monetary examples. The issue thread clarified that `ConcaveOn` already includes domain convexity, so the forward implication needs no separate hypothesis. |
| F1a #361 / #364 [15][16] | Issue closed; #364 merged (`323ebe62b083d317b86da242c716bb35e74a3aab`). Its changes to `Decision/RiskAversion.lean` and the bundle example realize the vector-space generalization; the dated design checklist is not a pending implementation. `BundleRiskAversionExamples.coin_comparison` is joint Jensen for bundles (3/4 versus 1), not a monetary CE.[8] |
| F2 #319 / #402 [17][18] | Issue closed; #402 merged (`89a4f48d87a3c6b1f57d8a378c4056c9e8a450e5`). Its paths include the finite CE module, `FinDist/Expect.lean`, and the CE examples. The thread separates continuity (existence), injectivity (uniqueness) and strict monotonicity (sign), and the pinned declarations implement that split. `CertaintyEquivalentExamples.coin_isCertaintyEquivalent` and `.coin_isRiskPremium` give `9/4` and `1/4` for the distinct-payoff fair coin on `1,4`; the same module shows that an out-of-domain null payoff is harmless, and that the CE predicate can hold even when a positive-mass payoff is outside the domain.[6] |
| Law-level follow-up #408 / #601 [19][20][32] | Issue open; #601 open and not a draft at `c2be8e7555e319d785c872c90f87d40199dc40fa`. It adds `Decision/LawCertaintyEquivalent.lean`, `Probability/FinDist/OutcomeLaw.lean`, and law-level examples but does not change the finite CE file. Its `triple_isLawCertaintyEquivalent` already gives `25/9` for a single uniform `1,4,4` lottery. That is real overlap on tied outcomes, but not the two equal-mean finite lotteries, comparison of their positive premia, or affine control here. The law module is absent at both the pin and sampled upstream `main`.[24] |
| Related open work [21][22][23] | #287 changes shared `FinDist` paths and proposes a VNM representation theorem, not CE computation. Open issues #500 and #525 concern exponential (CARA) CEs and concavity in their payoff vectors; this report makes no entropic or representation-theorem claim. |

The open-PR sweep compared 100 current PR heads (32 drafts) with count-reconciled changed paths. Apart from #601's adjacent law files, there were no open changes to the five named CE/risk-aversion files; #287 and #605, #581, #571, #479, #435 and #182 touch shared finite-distribution files, not those five modules.[29][21][20]
The pin is an ancestor of sampled upstream `main` (`084f860affe32ba568c666b9fceceeeb7cc7591d`). Of the audited finite CE, risk-aversion, example and shared expectation paths, the only difference is `FinDist/Expect.lean`: merged #593 added `expect_sub` and simplified a proof after the pin, and open #605 further simplifies an expectation difference proof. Neither change supplies any premise or result used here.[24][33][34]

The independent lab's live `main` matched the campaign baseline `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`. Comparing its tree, 41 changed paths across all 20 lab PRs (including drafts), and issue titles/bodies gave no `validation-risk-lotteries` report, proof, or coordination thread.[31][25][26]
Neither the acceptance register at that revision nor the public index at ledger head `4c1d966845516f95786062412f72c6d1daa22f28` recorded the task.[27][28]
This is a read-time overlap check, not a guarantee about private work or future submissions.

## Exact reproduction

Run the block using standard Python 3 (no third-party dependencies). It checks normalized probabilities and admissible support, both CE and signed-premium equations, the variance identity and exact inequalities, invariance to pooling and changing a null payoff, the mean-preserving coupling, and the affine equality. The rational square-root helper deliberately handles only perfect-square rationals after truncating negative inputs to 0. The strict Jensen check uses `m² < E[X]` with both sides nonnegative; no numerical approximation to `√5` is needed. The general uniqueness argument is the proof above, not an enumeration of rational candidates.

```python
from collections import defaultdict
from fractions import Fraction as Q
from math import isqrt

A = ((Q(1, 8), Q(1)), (Q(3, 8), Q(1)), (Q(1, 2), Q(9)), (Q(0), Q(-1)))
B = ((Q(1, 5), Q(4)), (Q(3, 5), Q(4)), (Q(1, 5), Q(9)), (Q(0), Q(-1)))


def expect(rows, f):
    return sum((p * f(x) for p, x in rows), Q(0))


def pool(rows):
    masses = defaultdict(Q)
    for p, x in rows:
        if p > 0:
            masses[x] += p
    return dict(masses)


def admissible(rows):
    return all(p >= 0 and (p == 0 or x >= 0) for p, x in rows) and sum(p for p, _ in rows) == 1


def sqrt_exact(x):
    x = max(Q(0), x)
    a, b = isqrt(x.numerator), isqrt(x.denominator)
    assert a * a == x.numerator and b * b == x.denominator
    return Q(a, b)


def ce(rows, u, c):
    return c >= 0 and u(c) == expect(rows, u)


def premium(rows, u, pi):
    return ce(rows, u, expect(rows, lambda w: w) - pi)


def affine(w):
    return 2 * w + 3


assert pool(A) == {Q(1): Q(1, 2), Q(9): Q(1, 2)}
assert pool(B) == {Q(4): Q(4, 5), Q(9): Q(1, 5)}
for name, rows, eu0, c0, pi0 in (
    ('A', A, Q(2), Q(4), Q(1)),
    ('B', B, Q(11, 5), Q(121, 25), Q(4, 25)),
):
    assert admissible(rows) and any(p == 0 and x < 0 for p, x in rows)
    assert len([p for p, _ in rows if p > 0]) > len(pool(rows)) == 2
    pooled = tuple((p, x) for x, p in pool(rows).items())
    null_changed = tuple((p, x if p else Q(-100)) for p, x in rows)
    for f in (lambda x: x, sqrt_exact, affine):
        assert expect(pooled, f) == expect(null_changed, f) == expect(rows, f)
    mu, m = expect(rows, lambda x: x), expect(rows, sqrt_exact)
    c, pi = m * m, mu - m * m
    assert (mu, m, c, pi) == (5, eu0, c0, pi0)
    assert m >= 0 and c < mu and pi > 0
    assert pi == expect(rows, lambda x: (sqrt_exact(x) - m) ** 2)
    assert ce(rows, sqrt_exact, c) and premium(rows, sqrt_exact, pi)
    # At c=mu (pi=0), sqrt(mu)=m would imply mu=m*m, contradicted above.
    assert mu != m * m
    assert expect(rows, affine) == affine(mu) == 13
    assert ce(rows, affine, mu) and premium(rows, affine, Q(0))
    assert not ce(rows, affine, c) and not premium(rows, affine, pi)
    assert premium(rows, lambda _: Q(3), Q(-1))  # Loss of uniqueness/sign at slope zero.
    print(f'{name}: mean={mu}, sqrt EU={m}, CE={c}, premium={pi}; affine EU=13, CE=5, premium=0')

joint = ((Q(1, 2), Q(1), Q(4)), (Q(3, 10), Q(9), Q(4)), (Q(1, 5), Q(9), Q(9)))
assert all(p > 0 for p, _, _ in joint) and sum(p for p, _, _ in joint) == 1
assert pool((p, a) for p, a, _ in joint) == pool(A)
assert pool((p, b) for p, _, b in joint) == pool(B)
for b, mass in pool(B).items():
    assert sum(p * a for p, a, bb in joint if b == bb) == mass * b
assert Q(1) - Q(4, 25) == Q(121, 25) - Q(4) == Q(21, 25)
print('Tied masses and null payoff invariant; E[A|B]=B; premium difference=21/25')
```

## Sources

[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-risk-lotteries.md — EconSolve brief at campaign baseline
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md — EconSolve research evidence protocol
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/RiskAversion.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/CertaintyEquivalent.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/RiskAversion.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/BundleRiskAversion.lean
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/CONTRIBUTING.md
[10] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json
[11] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[12] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Expect.lean
[13] https://github.com/matheconlib/matheconlib/issues/280
[14] https://github.com/matheconlib/matheconlib/pull/293
[15] https://github.com/matheconlib/matheconlib/issues/361
[16] https://github.com/matheconlib/matheconlib/pull/364
[17] https://github.com/matheconlib/matheconlib/issues/319
[18] https://github.com/matheconlib/matheconlib/pull/402
[19] https://github.com/matheconlib/matheconlib/issues/408
[20] https://github.com/matheconlib/matheconlib/pull/601
[21] https://github.com/matheconlib/matheconlib/pull/287
[22] https://github.com/matheconlib/matheconlib/issues/500
[23] https://github.com/matheconlib/matheconlib/issues/525
[24] https://github.com/matheconlib/matheconlib/tree/084f860affe32ba568c666b9fceceeeb7cc7591d
[25] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[26] https://github.com/econman-aristotle/matheconlib-ai-lab/issues
[27] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[28] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[29] https://github.com/matheconlib/matheconlib/pulls
[30] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Basic.lean
[31] https://github.com/econman-aristotle/matheconlib-ai-lab/tree/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe
[32] https://github.com/matheconlib/matheconlib/blob/c2be8e7555e319d785c872c90f87d40199dc40fa/MathEconLibExamples/Decision/LawCertaintyEquivalent.lean
[33] https://github.com/matheconlib/matheconlib/pull/593
[34] https://github.com/matheconlib/matheconlib/pull/605
