# Roadmap finance: when a local risk-aversion ranking reverses

**EconSolve `roadmap-finance` · report only · public coordination checked 14 December 2026 (UTC).** The smallest distinct F3 question is whether Arrow–Pratt curvature **at mean wealth** ranks willingness to pay to remove a finite risk. It does not. In the two-state model below, the agent with higher local curvature would pay more to eliminate small risks, but less once the half-spread exceeds **44/25**. At half-spread 4, the agent with lower local curvature would pay **1**, versus **4/5** for the other agent.

## 1. What is established at the research pin

The brief asks for a post-F2 package and an overlap audit, not a graded MEL proof.[1][4]
The task and coordination files are dated `2026-12-11T20:13:25.176881Z`; the public site's task data matched the checked-in `roadmap-finance` entry, which marks F1/F1a/F2 and has `relatedPulls: []` and no `proofTarget`.[2][3][54]
The research source and checker pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; the separate graded Lake manifest's `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5` is not the baseline.[5][6]

- **F1 — finite monetary lotteries.** The [original scalar `LotteryRiskAverse`](https://github.com/matheconlib/matheconlib/blob/79793e27ec695f1d3742238993553e8267fe96c6/MathEconLib/Decision/RiskAversion.lean#L66-L68) compares `d.expect (u ∘ x) ≤ u (d.expect x)` for a supplied utility on an explicit domain, imposing membership only on positive-probability payoffs.[64]
  At the pin, [`lotteryRiskAverse_of_concaveOn`, `concaveOn_of_lotteryRiskAverse`, `lotteryRiskAverse_iff_concaveOn`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/RiskAversion.lean#L92-L114) use finite Jensen forward and two-point mixtures backward; the converse and equivalence require convexity, already included in `ConcaveOn` for the forward direction.[18][55]
  `RiskAversionExamples.coin_sqrt_le`, `zero_prob_outside_domain` and `constant_pair_riskAverse_not_concaveOn` document the monetary application and the support and convexity boundaries.[20]
- **F1a — vector outcomes, not bundle certainty equivalents.** The [current predicate and `LotteryRiskAverse.expect_comp_le`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/RiskAversion.lean#L63-L90) use `u : E → ℝ`, `[AddCommGroup E]` and `[Module ℝ E]`, with no topology or order on `E`. Money is `E := ℝ`; `expect_comp_le` handles higher-universe finite atom types.[18][56]
  [`BundleRiskAversionExamples.coin_comparison`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/BundleRiskAversion.lean#L56-L83) applies joint concavity on `[0,1]²`: the fair lottery over `(1,0)` and `(0,1)` gives utility `3/4` in expectation, versus `1` at its mean bundle.[21]
- **F2 — monetary certainty equivalents and risk premia.** [`IsCertaintyEquivalent` and `IsRiskPremium`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean#L86-L116) say `c ∈ I` and `u c = E[u(X)]`, and that `E[X] − π` is such a `c`. These are candidate predicates, not assertions of admissibility or selected functions.[19]
  [`exists_isCertaintyEquivalent` / `exists_isRiskPremium`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean#L118-L135) require convex `I`, continuity on `I`, and positive-support admissibility; [`eq_of_injOn` and the `existsUnique_*` results](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean#L137-L166) separate injectivity for uniqueness from the existence assumptions.[19]
  [`IsCertaintyEquivalent.le_expect` and `IsRiskPremium.nonneg`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean#L168-L187) need convexity, admissibility, risk aversion and strict increase, but not continuity for the sign of an existing candidate.[19]

F2's [`LotteryRiskAverse.expect_const_add_le` and `lotteryRiskAverse_iff_forall_expect_const_add_le`](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean#L189-L242) connect final wealth to a zero-mean increment using `FinDist.expect_const_add`; only the converse needs a convex domain, because the wealth formulation quantifies over base wealth in the domain.[19][65]
The pinned examples show `coin_isCertaintyEquivalent` and `coin_isRiskPremium` (`9/4` and `1/4` on the fair `1,4` coin), an inadmissible lottery satisfying the candidate equation, and why weak monotonicity does not ensure all premium candidates are nonnegative.[22]
They do not rank premiums across agents.[19][22]

## 2. What the live threads, paths, and history change

Issue #234 assigns finance priority 1; #231 is an initial design and reports a separate working prototype, not merged Finance modules. Its last comment redirects to #273.[10][12]
The open #273 still marks exactly F1/F1a/F2, and its body still describes #408 as the next agreed design. The [14 November comment](https://github.com/matheconlib/matheconlib/issues/273#issuecomment-6870893547) explicitly leaves Arrow–Pratt to F3.[11]
The dated snapshot's empty task-level pull list therefore does not describe the actual implementation history.[2][3]

| Milestone | Reviewed history and relevant changed files | Official merge result (UTC date) |
|---|---|---|
| F1 | Closed design #280; #293 added `MathEconLib/Decision/RiskAversion.lean`, `MathEconLib/Probability/FinDist/Convex.lean`, the monetary example and Decision compatibility pins. Review separated the support/Jensen helpers from the decision layer.[13][31] | 14 Nov · `79793e27ec695f1d3742238993553e8267fe96c6` |
| F1a | Closed design #361; #364 generalized `MathEconLib/Decision/RiskAversion.lean` in place, adding `MathEconLibExamples/Decision/BundleRiskAversion.lean` and updating `MathEconLibTest/Decision/Compatibility.lean`. The F2 author reported no change needed to ordinary scalar calls; the teams coordinated the shared test file before rebasing F2.[39][32][14] | 30 Nov · `323ebe62b083d317b86da242c716bb35e74a3aab` |
| F2 | #402 added `MathEconLib/Decision/CertaintyEquivalent.lean` and its example, appended the compatibility pins, and added the wealth-shift lemma in `MathEconLib/Probability/FinDist/Expect.lean`. The final review on `c6f45c41b2f9365eb9db9ec7285c0d6ddf451606` records the nonconvex example and module-valued pin; design #319 closed on 5 Dec, after the merge.[33][14] | 3 Dec · `89a4f48d87a3c6b1f57d8a378c4056c9e8a450e5` |

All three merge results are ancestors of **both** the research pin and the observed official `main`, `084f860affe32ba568c666b9fceceeeb7cc7591d`. The seven first-parent merges between the pin and tip leave all Decision core/example/test paths unchanged. The tip adds shared finite-probability support, including `FinDist.expect_sub` (#593), and #428 exports a **posted-price demand** monotonicity result through `ValueDistribution`; neither adds an Arrow–Pratt comparison or a securities pricing layer.[24][38][57]

- **Law-level CE/premia (#408) are already in review.** The 3 Dec design comments distinguish the two conversion directions (CE → premium needs mean integrability), and agree to preserve the full finite API and proofs.[15]
  The 13 Dec cross-reference in both #408 and #273 leads to #601, absent from the 11 Dec snapshot.[15][11][3]
  The PR body still says “Draft,” but the timeline records `ready_for_review` at `2026-12-14T05:00:03Z`, followed by [requests to check integrability, exact finite agreement and the public API/examples](https://github.com/matheconlib/matheconlib/pull/601#issuecomment-7688371357). Live state: open, not draft, not merged.[34]
- **Exact #601 scope.** At `c2be8e7555e319d785c872c90f87d40199dc40fa` it adds `MathEconLib/Decision/LawCertaintyEquivalent.lean`, `MathEconLib/Probability/FinDist/OutcomeLaw.lean`, and `MathEconLibExamples/Decision/LawCertaintyEquivalent.lean`; the other three paths are `MathEconLib.lean`, `MathEconLibExamples.lean`, and `MathEconLibTest/Decision/Compatibility.lean`.[34]
  The law predicates guard integrability; on a compact support interval, continuity suffices for existence and the sign result adds concavity and strict increase.[49]
  `FinDist.integral_outcomeLaw` underpins `isLawCertaintyEquivalent_outcomeLaw_iff` and `isLawRiskPremium_outcomeLaw_iff` without utility regularity; `ae_outcomeLaw_iff` gives the associated support check.[49][50]
  The continuous square-root `[0,1]` example already gives CE `4/9` and premium `1/18`.[51]
  The author confirmed in docs-only PR #426 that F2 stayed intact and the extra bridge integrates over wealth outcomes, not the finite labels.[59]
  The head is one commit past the pin, diverges from the observed tip with that pin as merge base, and the new modules are absent from both official trees.[34][66]
  Upstream Actions run `49043459876` reports successful `build` and `docs` checks against this exact PR head, not a merge or a check of this report.[61]
- **F3 (#507) has a different slice in a fork.** The [9 Dec comment](https://github.com/matheconlib/matheconlib/issues/507#issuecomment-7536365788) greenlights the derivative-free proportional-gain result, deferring the relative-risk-aversion coefficient to the shared F3 API.[17]
  The 12 Dec cross-reference points to draft `Svyable/matheconlib#27`, not an official upstream PR. The 13 Dec reference to `7782d5b90579b6a8079d1eb87069433f46f1222e` is an intermediate commit, not the current head.[17][48]
  `436bc00f1f3ea5cbb4f6b82edf82c1c715d07c94` is three commits past its review base `782b05270bb9bebeb1d71aa1844aee2f18fd1cd1`, which lies between the pin and tip; those three commits are not in official `main`.[48][24]
  The [new theorem](https://github.com/Svyable/matheconlib/blob/436bc00f1f3ea5cbb4f6b82edf82c1c715d07c94/MathEconLib/Decision/ProportionalGains.lean#L63-L73) in `MathEconLib/Decision/ProportionalGains.lean` and its test file compare deterministic utility gains from scaling consumption, not stochastic CE rankings.[48][52]
  Its matching `build` and `docs` results are fork CI only.[62]
- **Other work to leave alone.** #287 is an open F4 representation PR changing `Decision/ExpectedUtility.lean`, other Decision leaves, and shared `FinDist` files; it derives a utility representation, rather than taking two indices as given.[35]
  #605 changes only the proof of the finite expectation-difference bound.[36]
  F6–F8 propose traded payoffs, law of one price, state prices and SDFs.[11]
  F9's #503 proposes a bound on the absolute Sharpe ratio, `|E[R]−R_f|/sd(R) ≤ sd(M)/E[M]`, given `E[MR]=1`, `E[M]R_f=1`, positive `R_f` and positive return volatility.[16]
  The [9 Dec comment](https://github.com/matheconlib/matheconlib/issues/503#issuecomment-7536366157) explicitly waits for F5/F8; the thread and open-file sweep did not show an implementation of this proposal.[16][27]
  An SDF price restriction is not a monetary CE premium.

**Overlap decision.** Paginated changed files, checked against GitHub's per-PR counts and head IDs, covered 100 official open upstream PRs (32 drafts); #601 and #287 were the only matches under Decision or proposed securities/finance source directories and their example/test counterparts.[27][34][35]
The nearest insurance work is #499 and fork draft `Svyable/matheconlib#29`, which adds `MathEconLib/Decision/FairInsurance.lean` and its example to compare *coverage levels at a fair premium*.[41][58]
#521 asks when a loaded premium rules out full coverage, and #522 studies the first-order utility effect of accepting a small favorable gamble.[42][43]
Here the choice is a fixed swap versus keeping a mean-zero risk, comparing reservation fees **across utilities**. It neither repeats those results nor needs the law bridge, a new risk-aversion API, a partial-coverage optimization, or a securities market. This follows the pinned design's shared-primitives and narrow-scope guidance.[23]

**Downstream check.** At lab `main` `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`, the acceptance register is empty and the complete tree has no `research-work/` path.[8][25]
At `lab-ledger` `4c1d966845516f95786062412f72c6d1daa22f28`, the public research index has empty `accepted` and `activity` arrays (`research.asOf` `2026-12-14T18:07:14.815Z`).[9]
The all-state lab queue returned two non-PR issues and 20 PRs, all open, three draft; the exact-ID issue/PR search returned no match, and no enumerated changed path (including rename sources) is under `research-work/roadmap-finance/`.[26][28]
For example, investment PR #7 changes only `solutions/MEL-006.json`, a capital-accounting result, not a risk-premium report.[63]
This is a public overlap check at the observation date, not a claim about private work or later submissions.

## 3. F3 result: a finite-stake crossing

Let both agents use the same two-state probabilities `(1/2, 1/2)` and terminal wealth `X_h = 5 ± h`, `0 ≤ h ≤ 4`, in monetary units. Both evaluate lotteries by expected utility, over `I = [1,9]`. The utility indices are `u(w) = √w` and `v(w) = (w−5) − k(w−5)²`, with `k = 5/96`. Both are continuous, strictly increasing, and strictly concave there (`v′(9) = 7/12` is its smallest marginal utility). F1 and F2 give the relevant existence, uniqueness and nonnegativity contracts for these finite lotteries; the comparison below is not one of those contracts.[18][19]

Write `A_f(w) = −f″(w)/f′(w)` for local absolute risk aversion. At the common mean, `A_u(5) = 1/10 < A_v(5) = 5/48`. But the functions are `A_u(w) = 1/(2w)` and `A_v(w) = 5/(73−5w)`; their order crosses at `w = 73/15`. The example does not refute an Arrow–Pratt comparison that assumes an ordering over the whole relevant interval.[11]

For the fair coin, the square-root CE is the square of average utility. Its premium is `r = π_u(h) = (5 − √(25−h²))/2`, so `h² = 4r(5−r)`. For `v`, expected utility is `−kh²` and evaluating `v` at certain wealth `5−π_v` gives `π_v + kπ_v² = kh²`. The left side is strictly increasing for nonnegative premiums. Substituting `r` yields

`r + kr² − kh² = r(1 − 20k + 5kr)`.

For `h > 0`, the sign changes when `r = 4/25`, equivalently `h = 44/25`. Thus `π_v > π_u` below that positive threshold, `π_v = π_u` at it, and `π_v < π_u` above it. Both are zero at `h = 0`. The CEs are between `5−h` and `5`, so the premiums tend to zero as the spread shrinks. Dividing the two premium equations by `h²` gives limits `1/20` for `u` and `5/96` for `v`, half the respective local coefficients. Those limits get the order right near zero, but not at finite stakes.

**Payoff decision.** At `h = 4`, keeping the claim pays terminal wealth `1` or `9`. Swapping it for a sure `5−q` removes both upside and downside, with a same-date fee `q` relative to the mean. The CEs are `4` for `u` and `21/5` for `v`, so the largest acceptable fees are respectively `1` and `4/5`. A quote of `q = 9/10` gives `41/10` for sure: **`u` accepts, `v` rejects**, even though `v` has the higher coefficient at mean wealth. These are reservation fees for given preferences, not traded prices, an equilibrium, or expected excess returns.

## 4. Reproduce and verify

The one fixture below needs only Python's standard library; run it as printed or extract the sole `python` block. It checks three exact cases, including the nonzero crossing. Each pair `a,b` is chosen so the square-root utilities are rational and the monetary payoffs are `a²,b²`.

```python
from fractions import Fraction as F

m, k = F(5), F(5, 96)
def v(w):
    return w - m - k * (w - m)**2

def sign(x):
    return (x > 0) - (x < 0)

assert 1 / (2*m) == F(1, 10) < 2*k == F(5, 48)
assert 1 - 2*k*(9-m) == F(7, 12) > 0
r_star = (4*k*m - 1) / (5*k)
assert r_star == F(4, 25) and 4*r_star*(m-r_star) == F(44, 25)**2
for a, b, h0, r0, order in (
    (F(27, 13), F(31, 13), F(116, 169), F(4, 169), 1),
    (F(9, 5), F(13, 5), F(44, 25), F(4, 25), 0),
    (F(1), F(3), F(4), F(1), -1),
):
    lo, hi = a*a, b*b
    h, c_u = (hi-lo)/2, ((a+b)/2)**2
    assert 0 < a < b and 1 <= lo < hi <= 9 and (lo+hi)/2 == m and h == h0
    r = m - c_u
    assert r == r0 and h*h == 4*r*(m-r)
    eu_v = (v(lo) + v(hi))/2
    assert eu_v == -k*h*h
    gap = v(c_u) - eu_v  # sign(c_u - c_v) = sign(pi_v - pi_u)
    assert gap == -r*(1 - 4*k*m + 5*k*r) and sign(gap) == order
    print(f"h={h}: pi_u={r}; sign(pi_v-pi_u)={sign(gap):+d}")

c_u, c_v, fee = ((F(1)+3)/2)**2, F(21, 5), F(9, 10)
eu_v = (v(F(1)) + v(F(9)))/2
assert v(c_v) == eu_v and (m-c_u, m-c_v) == (F(1), F(4, 5))
assert 1 <= c_u < m-fee < c_v <= 9 and v(m-fee) < eu_v
print(f"h=4: CE_u={c_u}; CE_v={c_v}; fee={fee}: u accepts, v rejects")
```

To repeat the source audit, set `pin` and `tip` to the full SHAs in §§1–2 in a read-only official clone. Run `git merge-base --is-ancestor <merge-sha> <revision>` for each row and each revision, and `git diff --exit-code "$pin" "$tip" -- MathEconLib/Decision MathEconLibExamples/Decision MathEconLibTest/Decision`. For public coordination, paginate the GitHub issue `/comments` and `/timeline` and PR `/files`, `/reviews` and `/comments` endpoints; confirm counts and heads, then compare the resulting paths and immutable refs. For the report-only layout, in a lab checkout load `scripts/check-research-artifact.py` with `runpy.run_path`, form `ids = {t['id'] for t in agenda['tasks'] if not t.get('proofTarget')}` from `web/formal-tasks.json`, and call `check([{'filename': 'research-work/roadmap-finance/REPORT.md', 'status': 'added'}], ids)`.[7]

**AI-assisted contribution. Verification:** The extracted fixture from this report ran on Python 3.14.9 with all assertions passing (`+1, 0, −1` in ascending half-spread order). The lab's local `check()` returned `('roadmap-finance', False)` for the single report path; `False` means no `Proof.lean`. The audit checked source declarations and diffs, Git ancestry, live public threads/paths and exact CI heads; all numbered citations passed strict evidence-ledger validation. The formula in §3 is an algebraic derivation; the Python fixture is an exact finite arithmetic check, not a formal proof. No Lean elaboration, kernel or axiom audit was run for this artifact, no workflow was dispatched, and there is no maintainer acceptance or publication.[4][7]

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/roadmap-finance.md — EconSolve roadmap-finance brief
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-tasks.json — EconSolve task snapshot
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-coordination.json — EconSolve dated upstream coordination snapshot
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md — EconSolve research evidence protocol
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml — Research-only workflow pin
[6] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/lean/lake-manifest.json — Separate graded-proof dependency
[7] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/scripts/check-research-artifact.py — Local layout checker check(files, ids)
[8] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json — Downstream research acceptance register
[9] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json — Downstream public review index at the observed lab-ledger tip
[10] https://github.com/matheconlib/matheconlib/issues/234 — Design specifications: index, priorities, and missing area roadmaps
[11] https://github.com/matheconlib/matheconlib/issues/273 — Financial Economics — roadmap for Siyang's contributions
[12] https://github.com/matheconlib/matheconlib/issues/231 — Design: a finance layer
[13] https://github.com/matheconlib/matheconlib/issues/280 — Design: finite-lottery risk aversion and its equivalence to concavity
[14] https://github.com/matheconlib/matheconlib/issues/319 — Design F2: certainty equivalents and risk premia
[15] https://github.com/matheconlib/matheconlib/issues/408 — Decision: probability-law certainty equivalents and risk premia
[16] https://github.com/matheconlib/matheconlib/issues/503 — Design F9 proposal: sharp finite Hansen–Jagannathan bound
[17] https://github.com/matheconlib/matheconlib/issues/507 — Design F3 proposal: proportional consumption gains and relative risk aversion
[18] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/RiskAversion.lean — MathEconLib/Decision/RiskAversion.lean
[19] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean — MathEconLib/Decision/CertaintyEquivalent.lean
[20] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/RiskAversion.lean — MathEconLibExamples/Decision/RiskAversion.lean
[21] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/BundleRiskAversion.lean — MathEconLibExamples/Decision/BundleRiskAversion.lean
[22] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Decision/CertaintyEquivalent.lean — MathEconLibExamples/Decision/CertaintyEquivalent.lean
[23] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/DESIGN.md — DESIGN.md
[24] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d — Research pin to observed official main
[25] https://github.com/econman-aristotle/matheconlib-ai-lab/tree/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe — Observed lab main (artifact tree)
[26] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls?q=is%3Apr+is%3Aopen — Open downstream pull requests
[27] https://github.com/matheconlib/matheconlib/pulls?q=is%3Apr+is%3Aopen — Open upstream pull requests
[28] https://api.github.com/search/issues?q=repo%3Aeconman-aristotle%2Fmatheconlib-ai-lab+%22roadmap-finance%22 — Downstream public issue/PR search: exact
[31] https://github.com/matheconlib/matheconlib/pull/293 — feat(Decision): add finite-lottery risk aversion
[32] https://github.com/matheconlib/matheconlib/pull/364 — Generalize finite-lottery risk aversion to vector outcomes
[33] https://github.com/matheconlib/matheconlib/pull/402 — feat(Decision): add certainty equivalents and risk premia
[34] https://github.com/matheconlib/matheconlib/pull/601 — feat(Decision): add certainty equivalents and risk premia of probability laws
[35] https://github.com/matheconlib/matheconlib/pull/287 — feat(DecisionTheory): the von Neumann–Morgenstern expected utility theorem
[36] https://github.com/matheconlib/matheconlib/pull/605 — refactor(Probability/FinDist): simplify the expectation difference bound
[38] https://github.com/matheconlib/matheconlib/pull/428 — fix(ValueDistribution): export stochastic dominance from umbrella
[39] https://github.com/matheconlib/matheconlib/issues/361 — Design F1a: finite-lottery risk aversion over vector spaces
[41] https://github.com/matheconlib/matheconlib/issues/499 — Design: full insurance is optimal at an actuarially fair premium
[42] https://github.com/matheconlib/matheconlib/issues/521 — Design: actuarial loading excludes full insurance in finite lotteries
[43] https://github.com/matheconlib/matheconlib/issues/522 — Design: small favorable gambles and state-dependent marginal utility
[48] https://github.com/Svyable/matheconlib/pull/27 — feat(Decision): monotonicity of proportional consumption gains
[49] https://github.com/matheconlib/matheconlib/blob/c2be8e7555e319d785c872c90f87d40199dc40fa/MathEconLib/Decision/LawCertaintyEquivalent.lean — MathEconLib/Decision/LawCertaintyEquivalent.lean (PR #601 head)
[50] https://github.com/matheconlib/matheconlib/blob/c2be8e7555e319d785c872c90f87d40199dc40fa/MathEconLib/Probability/FinDist/OutcomeLaw.lean — MathEconLib/Probability/FinDist/OutcomeLaw.lean (PR #601 head)
[51] https://github.com/matheconlib/matheconlib/blob/c2be8e7555e319d785c872c90f87d40199dc40fa/MathEconLibExamples/Decision/LawCertaintyEquivalent.lean — MathEconLibExamples/Decision/LawCertaintyEquivalent.lean (PR #601 head)
[52] https://github.com/Svyable/matheconlib/blob/436bc00f1f3ea5cbb4f6b82edf82c1c715d07c94/MathEconLib/Decision/ProportionalGains.lean — MathEconLib/Decision/ProportionalGains.lean (PR #27 head)
[54] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json — Public EconSolve task data
[55] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Convex.lean — Shared finite Jensen and convex-mean statements at research pin
[56] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibTest/Decision/Compatibility.lean — Decision public-import compatibility pins at research pin
[57] https://github.com/matheconlib/matheconlib/blob/084f860affe32ba568c666b9fceceeeb7cc7591d/MathEconLib/Probability/FinDist/Expect.lean — Finite expectation API on observed upstream main
[58] https://github.com/Svyable/matheconlib/pull/29 — feat(Decision): full insurance at an actuarially fair premium
[59] https://github.com/matheconlib/matheconlib/pull/426 — docs: clarify how to choose theorem representations
[61] https://github.com/matheconlib/matheconlib/actions/runs/49043459876 — Official #601 build and docs run on the checked PR head
[62] https://github.com/Svyable/matheconlib/actions/runs/49160251516 — Fork #27 build and docs run on the checked draft head
[63] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/7 — Downstream MEL-006 submission, graded capital accounting only
[64] https://github.com/matheconlib/matheconlib/blob/79793e27ec695f1d3742238993553e8267fe96c6/MathEconLib/Decision/RiskAversion.lean — F1 original scalar declaration at the #293 merge revision
[65] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Expect.lean — Pinned finite sum and wealth-shift expectation API
[66] https://github.com/matheconlib/matheconlib/compare/084f860affe32ba568c666b9fceceeeb7cc7591d...c2be8e7555e319d785c872c90f87d40199dc40fa — Observed official main vs exact #601 head
