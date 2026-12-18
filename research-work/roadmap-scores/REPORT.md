# roadmap-scores — The value of a finer forecast under Brier reward

**Result.** Under the three-outcome law below, the truthful expected Brier reward is **25/72**. Reporting `(1/2, 1/2, 0)` earns **1/6**, for regret **13/72**. Observing the fine signal rather than its noisy garbling buys **23/270** expected reward units. Pooling only labels with identical posteriors costs zero. The calculation and the roadmap audit address the two criteria in the EconSolve brief.[1][2]

**AI-assisted contribution.** This is a local, report-only derivation and exact numerical check. It is not a Lean submission or an accepted EconSolve result. The checks below distinguish the local report from upstream PR evidence.[4]

## 1. Finite-law compatibility and Brier regret (package 3)

Let $\Omega$ be finite, nonempty, and discrete (every subset is measurable). The forecaster maximizes expected reward, is risk-neutral if the score is paid in money, and cannot change the outcome law by reporting. The true law $P$ and report $Q$ belong to the same admissible class $D$. Write $M(P,Q)=\int S(Q,y)\,dP(y)$, $G(P)=M(P,P)$, and $D_S(P,Q)=G(P)-M(P,Q)$. The **first** argument of $M$ and $D_S$ is the true law.[11][12][22]

**Compatibility statement.** Identify the simplex vector $p$ with $P_p=\sum_y p_y\delta_y$, let $D_f=\{p:P_p\in D\}$, and set $s(q,y)=S(P_q,y)$. On the finite discrete space all real score sections are measurable and integrable under every admissible truth. Integrating against the point masses gives $M(P_p,P_q)=\sum_y p_y s(q,y)$. Hence measurable propriety is equivalent to the finite-sum inequality $\sum_y p_y s(q,y)\le\sum_y p_y s(p,y)$ for all $p,q\in D_f$. Strict propriety is equivalent to strict inequality for each distinct pair, since the simplex equivalence identifies laws bijectively. Subtracting the two evaluations carries regret across the same bridge. This uses neither convexity of $D_f$ nor full support of individual laws.[22][35][42]

**Exact API trace.** `MathEconLib.Probability.FinDist` abbreviates `stdSimplex ℝ Ω`; `FinDist.toPMF`, `FinDist.toMeasure` and the `IsProbabilityMeasure d.toMeasure` instance send its real masses to a probability measure.[33][35]
`MeasureTheory.ProbabilityMeasure.equivStdSimplex : ProbabilityMeasure Ω ≃ stdSimplex ℝ Ω` uses `[Fintype Ω] [MeasurableSpace Ω] [DiscreteMeasurableSpace Ω]`. `FinDist.toMeasure_eq_equivStdSimplex_symm` identifies the inverse after coercion to `Measure Ω`.[35][42]
For a fixed report row use `FinDist.integrable_toMeasure d f` and then `FinDist.expect_eq_integral d f` and `FinDist.expect_eq_sum d f`. The first two use measurable singletons; the integral equality uses a complete real normed-space codomain, here `ℝ`.[34][35]
On **the head of PR #568 only**, `MathEconLib.ScoringRule D` is an `abbrev` for `D → Ω → ℝ`; `expectedScore P Q` integrates `S Q` under `P.val`, and `HasIntegrableScores` is `∀ P Q : D, Integrable (S Q) (P.val : Measure Ω)`. `isProper_iff` and `isStrictlyProper_iff` expose the guard and the weak/strict comparisons. `IsProper.expectedScore_le`, `IsStrictlyProper.expectedScore_lt`, `IsProper.regret_nonneg`, and `IsStrictlyProper.regret_eq_zero_iff` use that convention. `expectedScore_restrict` includes both arguments, and both propriety predicates survive restriction.[22]
The head's `MathEconLibTest/ScoringRule/Finite.lean` uses exactly the true law's simplex weights, `toMeasure_eq_equivStdSimplex_symm`, `expect_eq_sum` and `expect_eq_integral`. It tests expected-score equality, not both finite propriety iff statements or a Brier/information application.[23][25]

**Why the guard matters.** In the PR's real-outcome regression the laws are the point mass at zero and the uniform law on `(0,1]`. The point-mass report pays `1/y` (zero at zero); the other report pays zero. Both truthful rewards are integrable and all four *totalized* real expected scores equal zero, yet the reciprocal deviation under the uniform truth is not integrable. `integral_undef` does not make that a finite expectation. The same regression file has a separate bounded event-score example with regret one.[12][24]

**Brier.** Use $s(q,y)=2q_y-\lVert q\rVert_2^2=1-\lVert q-e_y\rVert_2^2$, the roadmap convention and a constant shift of the negative quadratic loss in Gneiting and Raftery (2007, §3.1, Example 1).[11][64]
Then $M(p,q)=2p\cdot q-\lVert q\rVert_2^2$, $G(p)=\lVert p\rVert_2^2$, and

$$
D_S(p,q)=\lVert p\rVert_2^2-2p\cdot q+\lVert q\rVert_2^2=\lVert p-q\rVert_2^2.
$$

The reward is in $[-1,1]$ since $q_y\ge0$, $\sum_y q_y^2\le1$, and the squared distance to $e_y$ is nonnegative. The square proves strict propriety, including at vertices. In the law below, $p=(1/4,5/12,1/3)$ and $q=(1/2,1/2,0)$ yield realized rewards `(1/2, 1/2, -1/2)` and exact values $M(p,q)=1/6$, $G(p)=25/72$, $D_S(p,q)=13/72$. The measure used to evaluate the deviation still assigns positive mass to the third outcome.

| Roadmap step | Additional conditions and what they do |
|---|---|
| 1–2: transformations, mixtures of scores and randomized reports | Every report row and any outcome-only offset must be integrable under every belief used. A positive scale preserves strict comparisons. For a finite nonnegative combination of proper scores on the same domain, regrets add with those weights; the combination is strict iff every distinct truth–report pair has positive regret in at least one positively weighted component. A finite report draw must not give access to extra outcome information: conditional on the forecaster's information its independent randomization averages the deterministic rewards. With a general report draw require joint measurability of the score and integrability under the report–outcome law before exchanging integrals.[11][15] |
| 4: log score (contrast, not used) | A zero report mass at an outcome of positive true mass is valid for Brier, not a finite log comparison. Use e.g. the interior simplex for real log comparisons, or specify support and zero/extended-real conventions separately. A totalized real logarithm is not that extension.[11][12] |
| 6: convexity | `FinDist.expect_mixture` (a `unitInterval` weight) and `FinDist.expect_finMixture` (finite index and outcome types) yield affinity in the **true law** for a fixed report. On a mixture-closed domain $G(p)=\sup_q M(p,q)$ is convex: truth attains the supremum and every fixed report is bounded by $G$ at both endpoints. In the measure formulation that report section must be integrable under the component laws. No affinity in the report is claimed.[11][34] |
| 7–10: representation, strictness, Bregman and strength | A finite supporting subgradient at each admissible report is needed for reconstruction from a convex potential, including on the boundary. Here $g(q)=2q$ supports on the whole ambient space and $s(q,y)=G(q)+g(q)\cdot(e_y-q)$. Regret is $G(p)-G(q)-g(q)\cdot(p-q)$. For a proper score on a convex domain a tie at distinct laws forces an affine segment of $G$, since the affine supporting row touches both laws. An affine segment conversely yields a tie by using its interior mixture as report at both endpoints. For the Brier convention the strong convexity parameter in $D_S\ge(\lambda/2)\lVert p-q\rVert_2^2$ is $\lambda=2$. An $\varepsilon$-optimal report is within $\sqrt{\varepsilon}$. No interiority, density, or extra moments are needed here.[11][64] |
| 13–15: conditional truth and value | Require admissible posteriors on positive fibers, finite scores, and Bayes plausibility (weighted means are the prior or the coarser posterior). Strict propriety gives uniqueness only where the signal occurs. Garbling additionally needs a stochastic kernel independent of the outcome conditional on the original signal. Beyond finite spaces, require an admissible measurable regular conditional law a.s., joint measurability of composed scores, and ex ante integrability for the random truthful/deviating reports and the prior baseline before using disintegration/tower. Integrability of individual deterministic rows alone does not imply these ex ante conditions.[11][12][18] |

## 2. Exact value and equality under finite garbling (packages 13–15)

Let $H$ be the fine signal, $C$ the coarse signal, $w_h=\Pr(H=h)$, and $K_{hc}$ a row-stochastic kernel that generates $C$ from $H$ independently of $Y$ given $H$. Define $p_h=\mathcal L(Y\mid H=h)$ and $p_c=\mathcal L(Y\mid C=c)$ only at positive marginal mass $w_h$ and $m_c=\sum_h w_hK_{hc}$, respectively. All supported posteriors and the prior $p$ are admissible. Let $W(X)=\sum_{x:\Pr(X=x)>0}\Pr(X=x)G(p_x)$ be the truthful expected reward when observing $X$, and $V(X)=W(X)-G(p)$ the incremental value over no signal. Reporting $r_x$ reduces $W(X)$ by $\sum_{x:\Pr(X=x)>0}\Pr(X=x)\lVert p_x-r_x\rVert_2^2$, so the posterior is the unique optimal report on positive-mass signals. In particular $V(X)=\sum_x\Pr(X=x)D_S(p_x,p)$ with only positive-mass terms, because always reporting $p$ earns $G(p)$.

**Claim.** For every finite law and such garbling,

$$
V(H)-V(C)=W(H)-W(C)=\sum_{h,c:\,w_h K_{hc}>0} w_hK_{hc}\,\lVert p_h-p_c\rVert_2^2\ge0.
$$

For $m_c>0$, Bayes' rule gives $m_c p_c=\sum_{h:w_h>0}w_hK_{hc}p_h$. Affinity in the true law then writes $m_c G(p_c)$ as the sum of $w_hK_{hc}M(p_h,p_c)$ over the positive joint cells. Since each kernel row sums to one, $W(H)$ is the parallel double sum using $G(p_h)$ instead of $M(p_h,p_c)$. Subtract and apply the Brier regret formula. A zero coarse marginal forces every joint weight in that column to be zero, so no conditional law is needed there. **Equality holds iff each supported coarse cell mixes only identical fine posteriors**, equivalently $p_H=p_C$ almost surely under the coupling. This also compares the nested observations $C$ and $(H,C)$: the latter has value $W(H)$ by conditional independence even when the noisy $C$ is not a function of $H$. The forward calculation does not need a full-support prior.

**Example.** A risk-neutral forecaster predicts demand category `(A,B,C₀)`. The joint probabilities are the integer entries divided by 24. `n` is an unreachable fine signal.

| Fine label | A | B | C₀ | Mass | Posterior |
|---|---:|---:|---:|---:|---|
| `a0` | 2 | 1 | 0 | 1/8 | `(2/3, 1/3, 0)` |
| `a1` | 2 | 1 | 0 | 1/8 | `(2/3, 1/3, 0)` |
| `b` | 2 | 4 | 0 | 1/4 | `(1/3, 2/3, 0)` |
| `c` | 0 | 4 | 8 | 1/2 | `(0, 1/3, 2/3)` |
| `n` | 0 | 0 | 0 | 0 | none needed |

Send `a0,a1` to `u`, split `b` equally between `u,v`, send `c` to `v`, and send `n` to null label `z`. The two positive coarse rows are `(5,4,0)/24` and `(1,6,8)/24`, with masses `3/8` and `5/8` and posteriors `(5/9,4/9,0)` and `(1/15,2/5,8/15)`. Every positive fine posterior has $G=5/9$. Thus $W(H)=5/9$, $W(C)=127/270$, $V(H)=5/24$, and $V(C)=133/1080$. The separate losses in `u`, `v`, `z` are `1/54`, `1/15`, `0`. A fixed fee below `23/270` in score units is worth paying to upgrade from the coarse to the fine observation; at that price the forecaster is indifferent. This is a willingness to pay for information, not a subsidy bound for market trading.

**Equality and scope.** Pool `a0,a1` but keep `b,c,n` separate: the reporting value stays unchanged even though a real label distinction is lost. A single score cannot rank all experiments. With binary prior `1/2`, let A have posteriors `(1/4,1)` with weights `(2/3,1/3)` and B have posteriors `(0,3/4)` with weights `(1/3,2/3)`. Both are feasible (multiply each posterior law by its weight to form the joint row), and both have Brier information value `1/4`. Neither garbles the other: averaging A's posteriors cannot produce B's `0`, and averaging B's cannot produce A's `1`. This is not a claim about the converse using all proper scores or decision problems.[11][18]

### Source-level route for the information calculation

These are inspected declarations and a reuse plan, not Lean calls executed by the fixture. `FinDist` denotes `MathEconLib.Probability.FinDist`.

| Step | API at the research pin |
|---|---|
| Construct joint weights and garble | Use `FinDist.nonneg` and `FinDist.sum_one` for the joint law. With experiment rows `P : Ω → FinDist H` and kernel `K : H → FinDist C`, `FinDist.finMixture (P y) K` composes the rows by `finMixture_pmf`. `toPMF_finMixture` identifies that with `PMF.bind`; the finite-sum proof needs no measurable-kernel PR.[33][35] |
| Positive fiber | On the joint type `Ω × H`, let `e` be the event `x.2 = h` with decidable membership. `probEvent e` supplies the weight, `conditionalOn e hpos` the conditional joint law, and `conditionalOn_apply` / `probEvent_conditionalOn` the mass ratios. Use `expect_conditionalOn d e hpos f` with `f x = s(r,x.1)` to get the filtered sum divided by the strictly positive event mass. `toMeasure_conditionalOn d hMeas hpos` gives `ProbabilityTheory.cond d.toMeasure e` for a measurable positive-probability event.[35][36][37] |
| Null fiber | `conditionalOnOrSelf_eq_self_of_zero` returns the original joint law, whereas Mathlib's conditional measure on a null event is zero. Do not equate them. On dependent profiles `∀ i, β i`, `probEvent_coordFiber` turns event mass into `marginalD`; `marginalD_mul_condProbD` returns the joint weight restricted to the coordinate fiber, including null fibers. The null `condProbD` is zero everywhere, not a normalized law. Reindex a product before using that API, or just split the filtered finite sum into its positive/zero cases at the pin.[35][36][38] |
| Barycenters and Jensen | `expect_finMixture` gives fixed-report affinity and `expect_mem_of_convex` puts a supported average in the simplex. `expect_comp_le_of_concaveOn` is a **concave** Jensen lemma: apply it to `-G`, not `G`. Brier's explicit squared difference yields the sharper equality condition above.[34][39] |
| Other suggested modules | `MathEconLib.Probability.FiniteMixture.Affine.observe_mixture` commutes a fixed affine observation with expectation, e.g. aggregation of **unnormalized** joint masses. Normalizing by a signal mass is not that affine map.[41] `FiniteMixture.isMixture_iff_forall_exists_dot_ge` gives joint feasibility under one common mixing law; `ComplementarySignals.each_signal_attainable` contrasts with `joint_report_infeasible` for the all-ones vector, separated by unit weights.[40][43] Those are not scoring or Blackwell theorems; the separation API is a candidate for the distinct #476 converse.[18] |

## 3. Roadmap and overlap audit, 2026-12-14 UTC

**Keep three snapshots separate.** The agenda and coordination inventory date is `2026-12-11T20:13:25.176881Z`, in lab `main` at `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`. The task is ungraded and has `relatedPulls: []`; nevertheless that same inventory lists #568 as OPEN and non-draft, with no closure link.[1][2][3]
The research map and research workflow pin upstream `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. The graded-proof Lake manifest instead uses `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5`.[5][6][7]
`git ls-remote` matched the sampled upstream `origin/main` tip `084f860affe32ba568c666b9fceceeeb7cc7591d`. The research pin is its ancestor. The full trees at both SHAs lack `MathEconLib/ScoringRule.lean`, `MathEconLib/ScoringRule/`, the scoring-rule tests, `BrierMarket.lean` and `WelfareScoring.lean`; the finding is about those Git objects, not about indexing or PR availability.[7][8]

| Issue / PR | Current evidence and overlap |
|---|---|
| #234, #397 | Both open. #234 gives scoring priority 2. #397 sequences #354, algebra/finite bridge (1–3), convex representation (6–9), and conditional truth/value (13–14), then lists Blackwell comparisons (15). The Dec 8 comment concerns forecasting and markets, not completion; the timeline also includes later links to fork #19 (Dec 12) and issue #609 (Dec 13) despite #397's Dec 8 `updated_at`.[10][11][20] |
| #354, official PR #568 | #354 is open; the Dec 8 approval assigned Sven the integrable measurable core, and the Dec 12 review request points to #568.[12][13][14] #568 is **open, non-draft, unmerged**, ready since Dec 9; two submitted review records were `COMMENTED`, and the sampled merge state was `BLOCKED`.[21] Its seven changed paths are `MathEconLib.lean`, `MathEconLibTest.lean`, `MathEconLib/ScoringRule.lean`, `MathEconLib/ScoringRule/Basic.lean` and `Contract.lean`, `Finite.lean`, `Regression.lean` under `MathEconLibTest/ScoringRule/`. The diff has the guard, score/regret/restriction, and tests, not a Brier, affine-transform, convexity, information, or market API.[21][22][23] |
| #495 (package 1) | Open. Fork draft #5 at `e81bc7e484e5606485343f7e4911907b165fa17a` contains `docs/ScoringRuleAffineInvarianceDesign.md` and `docs/test_scoring_rule_affine.py`, not a Lean module. The requested sequence is #354 foundation → #495 affine invariance → #483 market offset. That draft already covers the nonlinear cubing counterexample.[15][17][27] |
| #483 (package 38) | Open. Fork draft #2 at `ce77a1adc74197ffa0e9dfab9498fbeb98261026` has `docs/MarketScoringRulesDesign.md` and `docs/test_market_scoring_rules.py`.[16][28] Its Dec 12 timeline link points to separate open fork draft #30 at `5d7aff6a955e2682006b60aeba87c013441b4c4b`, which adds `MathEconLib/Probability/FinDist/BrierMarket.lean` and its `MathEconLibTest/Probability/BrierMarket.lean` test, plus the two umbrellas.[16][29] `expected_payout`, `expected_payout_lt_truthful`, `sum_payout` and `isBudget_iff` cover trade incentives, telescoping and subsidy, not the statistical value of a garbling.[31] |
| Fork #19, linked on #397 | **Merged in the fork**, not upstream: `21a6540d79b9ab3f8d156869d648fa6c5a7d800b` on Dec 12. The six changed files are the three `WelfareScoring.lean` library/example/test files and their umbrellas. `expectedBrier_eq` and `weighted_expectedBrier_eq` already cover the quadratic identity and related dispersion about a pooled belief. This is real algebraic overlap; the application compares agents' beliefs, not a common-prior signal coupling, null cells, or measurable-law transport.[30][32] |
| #476, #477, #609 | #476 is the open finite Blackwell design with generic decision value and separation; #477 was closed **as duplicate**, not as implemented.[18][19] #609 is a post-snapshot open proposal for shared affine support with unrestricted scalar slopes and cross-type feasibility, following #354 and #495. The pinned design document treats the shared menu as architecture, not as the scoring-rule definition. Neither design is needed for the one-score result.[9][20] |

**#568 CI is evidence for the PR, not a release.** `gh pr checks` and the Actions run/jobs API show successful build and docs on run `48414347909`, with PR `head_sha` `3d4536da3b0960bbb1805b675d3482179b62ad09`. The build job passed import lists, default targets and project sources, linters and proof integrity. This is not a Lean check of this report or of either official snapshot here.[26]
REST's provisional `merge_commit_sha` `c257d5aa349aba9910e4224d0554df66ec28be1c` is not a merge receipt while `merged_at` is null. The PR head, provisional SHA, and fork scoring commits were absent from the non-shallow ancestry walk of official `main`.[8][21]
The finite test review specifically requests the finite-sum weak/strict iff and Brier strictness in the follow-up. The bridge in §1 makes the dependency explicit without claiming an unoccupied reusable Brier implementation.[25]

### Finite infrastructure: file evidence and merge ancestry

GitHub's reported merge commits (not the PR heads) were tested with `git merge-base --is-ancestor` against both immutable upstream SHAs.[7][8]

| Official PR | Source change and status | Merge commit; pin / tip |
|---|---|---|
| #425 | `FinDist/Measure.lean` plus test/umbrella: positive-event condition/measure agreement.[44] | `badf98d24f0186127167d680c651af3221437863`; yes / yes |
| #492 | `FinDist/Measure.lean` plus test/umbrella: finite PMF pure/bind and inverse/injective results. Duplicate #493 closed unmerged.[45][46] | `bde6415be3b147d789d88b198b069b2cb67a1359`; yes / yes |
| #472 | `FinDist/Expect.lean` and `FiniteMixturePublicImport.lean`: `expect_finMixture` and the fixed-law expectation error bound.[47] | `e7fbeb7fdc7b20235b73fbfd28235305d7065169`; yes / yes |
| #473 | `FinDist/Basic.lean` and composition test/umbrella: `finMixture_assoc` and two pure-mixture laws.[48] | `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5`; yes / yes |
| #583 | Dated OPEN, merged Dec 13. `ConditionalExpect.lean`, `ConditionalOn.lean`, `Simplex.lean` plus weighted conditional test/umbrella. `probEvent_smul_expect_conditionalOnOrSelf` and `marginalD_smul_expect_conditionalOnOrSelf` are tip-only relative to the research pin.[3][49][56] | `27cf45e1ef59c7195c580f8bc8128b8b92d345cf`; no / yes |
| #593 | Merged Dec 13. `FinDist/Expect.lean` and test/umbrella: public `expect_sub` is tip-only relative to the pin. The pinned route here uses direct finite subtraction.[50][57] | `a90261954149d94d04b15faf9bb563ad17dcead4`; no / yes |

The paginated file sweep covered 100 official open PRs (739 changed-file rows) and 55 PRs in the linked fork (247 rows), including drafts.[65][66]
Related **unmerged** changes are #497 (`FinDist/Kernel.lean`, measurable kernel/mixture compatibility), #480 (draft `FinDist/MixtureStability.lean`, L1/Dobrushin stability), and #450 (draft `FinDist/Bayes.lean`, with `jointLaw`, guarded `posterior`, `expect_posterior` and `isSplitting_posterior` for persuasion). They overlap on infrastructure, not the reported Brier signal comparison.[51][52][53]
The #450 source is not in either official tree. #437 changes `ConditionalExpect.lean` for finite interim gains; #605 is a proof-only refactor of the expectation error bound in `Expect.lean`. Neither is a score implementation.[54][55][58]

**Downstream overlap.** No `research-work/` tree was present at the sampled lab `main`. The paginated lab queue contained 22 issue-API records (two actual issues and 20 PRs). All 20 PRs were open, including three drafts. The paginated file count matched `changed_files` on each PR (41 rows total), including renamed-path checks. Eight PRs touched `research-work/`, but none touched `research-work/roadmap-scores/`; there was no corresponding issue-text match.[59][60]
The public ledger at `4c1d966845516f95786062412f72c6d1daa22f28` had `research.accepted: []` and `research.activity: []` as of `2026-12-14T18:07:14.815Z`. The separate lab-main acceptance register was also `[]`. This rules out known public overlap in the sample, not offline drafts or later activity; the index can lag.[4][61][62]

**Smallest distinct question.** How much truthful Brier reward does a specified noisy garbling destroy, and exactly when does pooling labels leave it unchanged, even with a genuinely null coarse cell? The finite-law bridge and square regret are dependencies, not novelty claims. The client requires neither a new carrier nor a second foundation, market theorem, affine package, Bayes API, or general Blackwell converse. A future Lean client should reuse the scoring and posterior APIs when present in its chosen revision, not import a review branch as if it were merged.[21][25][58]

**Reproduce the read-only audit.** Use `gh api --method GET` on `repos/matheconlib/matheconlib/issues/{number}`, and its `comments` and `timeline` endpoints with `?per_page=100 --paginate`. For each official or linked fork PR, read `repos/{owner}/{repo}/pulls/{number}` and the paginated `files` endpoint; compare `draft`, `merged_at`, base repo, `head.sha`, `merge_commit_sha`, `changed_files` and `previous_filename`. For exact-head CI query `gh pr checks 568 --repo matheconlib/matheconlib` and `repos/matheconlib/matheconlib/actions/runs/48414347909` (and `/jobs`). In an official read-only clone with both commits, use `git ls-remote origin refs/heads/main`, `git ls-tree -r --name-only SHA`, `git show SHA:path`, `git rev-list SHA`, and `git merge-base --is-ancestor MERGE_SHA SHA`. For the lab use `issues?state=all`, `pulls?state=all`, per-PR files, and the ledger/register blobs cited above. This audit required no Git fetch, publication, checker dispatch or issue/PR write.[4][26][60]

## 4. Reproduction and actual checks

The fixture uses only the Python standard library and exact `Fraction` arithmetic. Run without `-O` so the assertions remain enabled. Execute the block directly from the Markdown by passing the report path:

```sh
python -B -c 'from pathlib import Path; import re,sys; p=Path(sys.argv[1]); [src]=re.findall(r"(?ms)^```python\n(.*?)^```[ \t]*$",p.read_text(encoding="utf-8")); exec(compile(src,str(p)+":fixture","exec"))' research-work/roadmap-scores/REPORT.md
```

```python
from fractions import Fraction as F
from itertools import product

ZERO = F(0)
ONE = F(1)


def mass(row):
    return sum(row, ZERO)


def law(row):
    return min(row) >= ZERO and mass(row) == ONE


def dist2(p, q):
    return sum(((x - y) ** 2 for x, y in zip(p, q)), ZERO)


def norm2(p):
    return sum((x * x for x in p), ZERO)


def reward(q, y):
    return 2 * q[y] - norm2(q)


def expected(p, q):
    return sum((py * reward(q, y) for y, py in enumerate(p)), ZERO)


def regret(p, q):
    return expected(p, p) - expected(p, q)


def marginal(joint):
    return tuple(map(mass, zip(*joint)))


def posterior_rows(joint, filler):
    return tuple(tuple(x / mass(row) for x in row) if mass(row) else filler
                 for row in joint)


def tally(joint, reports):
    return sum((py * reward(q, y) for row, q in zip(joint, reports)
                for y, py in enumerate(row)), ZERO)


def garble(joint, kernel, filler):
    assert len(joint) == len(kernel) and all(map(law, kernel))
    coarse = tuple(tuple(mass(tuple(joint[s][y] * kernel[s][c]
                                   for s in range(len(joint))))
                         for y in range(len(filler)))
                   for c in range(len(kernel[0])))
    weights_s = tuple(map(mass, joint))
    ps, pc = posterior_rows(joint, filler), posterior_rows(coarse, filler)
    wc = tuple(map(mass, coarse))
    assert sum(wc, ZERO) == ONE and marginal(joint) == marginal(coarse)
    cells = []
    for c, row in enumerate(coarse):
        mix = tuple(sum((weights_s[s] * kernel[s][c] * ps[s][y]
                         for s in range(len(joint))), ZERO)
                    for y in range(len(filler)))
        assert mix == row == tuple(wc[c] * x for x in pc[c])
        supported = [s for s in range(len(joint)) if weights_s[s] * kernel[s][c] > 0]
        assert bool(supported) == (wc[c] > 0)
        for report in (filler, pc[c], *ps):
            # Indicator-weighted payoff = mass times the conditional payoff.
            assert wc[c] * expected(pc[c], report) == expected(row, report)
        cell = sum((weights_s[s] * kernel[s][c] * regret(ps[s], pc[c])
                    for s in supported), ZERO)
        assert cell >= ZERO and (cell == ZERO) == all(ps[s] == pc[c] for s in supported)
        cells.append(cell)
    gap = tally(joint, ps) - tally(coarse, pc)
    assert gap == sum(cells, ZERO)
    direct = sum((joint[s][y] * kernel[s][c] * (reward(ps[s], y) - reward(pc[c], y))
                  for s, c, y in product(range(len(joint)), range(len(wc)), range(len(filler)))), ZERO)
    assert direct == gap
    return coarse, pc, tuple(cells), gap


def main():
    joint = tuple(tuple(F(x, 24) for x in row) for row in
                  ((2, 1, 0), (2, 1, 0), (2, 4, 0), (0, 4, 8), (0, 0, 0)))
    p = marginal(joint)
    q = (F(1, 2), F(1, 2), ZERO)
    w = tuple(map(mass, joint))
    ps = posterior_rows(joint, p)
    assert law(p) and all(map(law, ps)) and mass(w) == ONE
    assert p == (F(1, 4), F(5, 12), F(1, 3))
    assert w == (F(1, 8), F(1, 8), F(1, 4), F(1, 2), ZERO)
    assert ps[:-1] == ((F(2, 3), F(1, 3), ZERO), (F(2, 3), F(1, 3), ZERO),
                       (F(1, 3), F(2, 3), ZERO), (ZERO, F(1, 3), F(2, 3)))
    assert tuple(reward(q, y) for y in range(3)) == (F(1, 2), F(1, 2), -F(1, 2))
    truthful, deviation = expected(p, p), expected(p, q)
    assert (truthful, deviation, regret(p, q)) == (F(25, 72), F(1, 6), F(13, 72))

    n = 8
    grid = [tuple(F(x, n) for x in (i, j, n - i - j))
            for i in range(n + 1) for j in range(n + 1 - i)]
    for a, b in product(grid, repeat=2):
        assert law(a) and law(b)
        assert all(-ONE <= reward(b, y) <= ONE for y in range(3))
        assert expected(a, a) == norm2(a)
        assert expected(a, b) == 2 * sum((x * y for x, y in zip(a, b)), ZERO) - norm2(b)
        d = dist2(a, b)
        assert regret(a, b) == d >= ZERO and (d == ZERO) == (a == b)
        half = tuple((x + y) / 2 for x, y in zip(a, b))
        assert (norm2(a) + norm2(b)) / 2 - norm2(half) == d / 4

    noisy = tuple(tuple(F(x) for x in row) for row in
                  ((1, 0, 0), (1, 0, 0), (F(1, 2), F(1, 2), 0), (0, 1, 0), (0, 0, 1)))
    coarse, pc, cells, gap = garble(joint, noisy, p)
    assert coarse == ((F(5, 24), F(4, 24), ZERO),
                      (F(1, 24), F(6, 24), F(8, 24)), (ZERO,) * 3)
    assert pc[:2] == ((F(5, 9), F(4, 9), ZERO), (F(1, 15), F(2, 5), F(8, 15)))
    wf, wc = tally(joint, ps), tally(coarse, pc)
    assert (wf, wc, gap, cells) == (F(5, 9), F(127, 270), F(23, 270), (F(1, 54), F(1, 15), ZERO))
    assert wf - truthful == F(5, 24) == sum((mass(row) * regret(r, p) for row, r in zip(joint, ps)), ZERO)
    assert wc - truthful == F(133, 1080) == sum((mass(row) * regret(r, p) for row, r in zip(coarse, pc)), ZERO)
    assert (wf - truthful) == (wc - truthful) + gap
    # Fallback is irrelevant: change it on both null signals without moving the value.
    alternate = (ZERO, ZERO, ONE)
    assert p != alternate and ps[-1] != posterior_rows(joint, alternate)[-1]
    assert tally(joint, posterior_rows(joint, alternate)) == wf
    assert garble(joint, noisy, alternate)[2:] == (cells, gap)
    leaky = (q,) * len(joint)
    assert wf - tally(joint, leaky) == sum((m * regret(r, q) for m, r in zip(w, ps)), ZERO) > 0
    # Collapse only the duplicate label a0/a1; keep b, c and the null label.
    keep = (0, 0, 1, 2, 3)
    lossless = tuple(tuple(F(int(k == c)) for c in range(4)) for k in keep)
    _, _, no_loss_cells, no_loss_gap = garble(joint, lossless, p)
    assert no_loss_cells == (ZERO,) * 4 and no_loss_gap == ZERO

    # Same Brier information value is not a Blackwell comparison.
    wa, wb = (F(2, 3), F(1, 3)), (F(1, 3), F(2, 3))
    a, b = (F(1, 4), ONE), (ZERO, F(3, 4))
    for weights, post in ((wa, a), (wb, b)):
        assert mass(tuple(wt * x for wt, x in zip(weights, post))) == F(1, 2)
        assert 2 * mass(tuple(wt * (x - F(1, 2)) ** 2 for wt, x in zip(weights, post))) == F(1, 4)
    assert min(a) > min(b) and max(a) > max(b)

    print(f"simplex pairs={len(grid)**2}; G(p)={truthful}; M(p,q)={deviation}; D(p,q)={regret(p, q)}")
    print(f"W(fine)={wf}; W(coarse)={wc}; V(fine)={wf-truthful}; V(coarse)={wc-truthful}")
    print(f"garbling loss={gap}; cells={', '.join(map(str, cells))}; pooling loss={no_loss_gap}")
    print("null-filler invariance OK; equal-value noncomparable pair OK")


if __name__ == '__main__':
    main()
```

**Actual output from the extracted block (Python 3.14.9):**

```text
simplex pairs=2025; G(p)=25/72; M(p,q)=1/6; D(p,q)=13/72
W(fine)=5/9; W(coarse)=127/270; V(fine)=5/24; V(coarse)=133/1080
garbling loss=23/270; cells=1/54, 1/15, 0; pooling loss=0
null-filler invariance OK; equal-value noncomparable pair OK
```

**Layout check.** The lab's pure `check(files, ids)` returned `('roadmap-scores', False)` for the single `added` path `research-work/roadmap-scores/REPORT.md`, using IDs from ungraded `web/formal-tasks.json` entries. To reproduce, replace `LAB` and `REPORT` with the lab checkout and report paths:[2][63]

```sh
python -B -c 'from pathlib import Path; import json,runpy,sys; lab,p=map(Path,sys.argv[1:]); assert p.is_file(); ids={t["id"] for t in json.loads((lab/"web/formal-tasks.json").read_text(encoding="utf-8"))["tasks"] if not t.get("proofTarget")}; check=runpy.run_path(str(lab/"scripts/check-research-artifact.py"))["check"]; result=check([{"filename":"/".join(p.parts[-3:]),"status":"added"}],ids); assert result==("roadmap-scores",False); print(result)' LAB REPORT
```

**Limits.** Exact Python regressions, the pure layout check, Git/API inspection and a strict citation-ledger check are local evidence; the general finite identities have the separate algebraic proofs above. No Lean elaboration, build, axiom audit, downstream CI, or substantive maintainer review was run for this report.[4][63]

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/roadmap-scores.md — EconSolve brief: roadmap-scores
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-tasks.json — Dated EconSolve research catalog
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-coordination.json — Dated upstream issue/PR snapshot
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md — EconSolve research evidence and acceptance protocol
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml — Research-check workflow upstream checkout pin (L33–39)
[6] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/lean/lake-manifest.json — Separate graded-proof Lake manifest
[7] https://github.com/matheconlib/matheconlib/commit/c38cf7b41f22dac9a71272b2671ffc1fe923d284 — Upstream research pin
[8] https://github.com/matheconlib/matheconlib/commit/084f860affe32ba568c666b9fceceeeb7cc7591d — Observed upstream main commit
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/DESIGN.md — Upstream design principles: shared affine menus (L421–472)
[10] https://github.com/matheconlib/matheconlib/issues/234 — Upstream issue #234: Design specifications: index, priorities, and missing area roadmaps
[11] https://github.com/matheconlib/matheconlib/issues/397 — Upstream issue #397: Roadmap for proper scoring rules and their applications
[12] https://github.com/matheconlib/matheconlib/issues/354 — Upstream issue #354: Foundations for real-valued scoring rules on measurable outcome spaces
[13] https://api.github.com/repos/matheconlib/matheconlib/issues/comments/7505315830 — Upstream #354: design approval and assigned scope (comment 7505315830)
[14] https://api.github.com/repos/matheconlib/matheconlib/issues/comments/7644238255 — Upstream #354: December 12 review request (comment 7644238255)
[15] https://github.com/matheconlib/matheconlib/issues/495 — Upstream issue #495: Design: positive affine invariance of scoring rules (#397, package 1)
[16] https://github.com/matheconlib/matheconlib/issues/483 — Upstream issue #483: Design: market scoring rules — truthful forecast updates and bounded subsidy (#397, package 38)
[17] https://api.github.com/repos/matheconlib/matheconlib/issues/comments/7471590190 — Upstream #483: foundation → affine → market sequence (comment 7471590190)
[18] https://github.com/matheconlib/matheconlib/issues/476 — Upstream issue #476: Design: finite Blackwell information order via FinDist and observable mixtures
[19] https://github.com/matheconlib/matheconlib/issues/477 — Upstream issue #477: Design: finite Blackwell information ordering and separation converse on FinDist
[20] https://github.com/matheconlib/matheconlib/issues/609 — Upstream issue #609: Shared affine support for binary scoring and single-parameter IC
[21] https://github.com/matheconlib/matheconlib/pull/568 — Up PR #568: feat(ScoringRule): measurable-outcome proper scoring foundations (#354)
[22] https://github.com/Svyable/matheconlib/blob/3d4536da3b0960bbb1805b675d3482179b62ad09/MathEconLib/ScoringRule/Basic.lean — ScoringRule definition, integrability and regret (PR #568 head)
[23] https://github.com/Svyable/matheconlib/blob/3d4536da3b0960bbb1805b675d3482179b62ad09/MathEconLibTest/ScoringRule/Finite.lean — Finite expected-score test (PR #568 head)
[24] https://github.com/Svyable/matheconlib/blob/3d4536da3b0960bbb1805b675d3482179b62ad09/MathEconLibTest/ScoringRule/Regression.lean — Finite-reward and reciprocal regressions (PR #568 head)
[25] https://api.github.com/repos/matheconlib/matheconlib/pulls/comments/4858288883 — PR #568 review: finite-sum equivalences expressly deferred to the Brier follow-up
[26] https://github.com/matheconlib/matheconlib/actions/runs/48414347909 — PR #568: completed Lean Action CI for exact head
[27] https://github.com/Svyable/matheconlib/pull/5 — Fork PR #5: Package 1: draft positive affine invariance of scoring rules
[28] https://github.com/Svyable/matheconlib/pull/2 — Fork PR #2: Market scoring rules: sharp subsidy, incentive contracts and exact regression evidence
[29] https://github.com/Svyable/matheconlib/pull/30 — Fork PR #30: Formalize the sharp finite Brier market subsidy
[30] https://github.com/Svyable/matheconlib/pull/19 — Fork PR #19: feat(WelfareScoring): pooled Brier belief is Pareto optimal (revolution D, draft)
[31] https://github.com/Svyable/matheconlib/blob/5d7aff6a955e2682006b60aeba87c013441b4c4b/MathEconLib/Probability/FinDist/BrierMarket.lean — Fork #30 Brier market source (L35–199)
[32] https://github.com/Svyable/matheconlib/blob/21a6540d79b9ab3f8d156869d648fa6c5a7d800b/MathEconLib/WelfareScoring.lean — Fork #19 merged Brier and weighted welfare source (L135–278)
[33] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Basic.lean — FinDist, simplex mass, and finite mixtures (L47–294)
[34] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Expect.lean — Finite sum, binary mixture and finite mixture expectation (L55–122)
[35] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Measure.lean — PMF, conditioning, and integral bridges (L105–186)
[36] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/ConditionalOn.lean — Finite event masses and guarded conditioning (L49–181)
[37] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/ConditionalExpect.lean — Conditional expectation on positive events (L47–62)
[38] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Simplex.lean — Finite coordinate marginals, conditional weights, and joint mass (L56–137)
[39] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Convex.lean — Convex-hull membership, affine expectations and concave Jensen (L38–93)
[40] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/ObservableMixture.lean — Shared mixtures and support-function characterization (L54–118)
[41] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/AffineObservation.lean — Fixed affine observations of joint means (L40–79)
[42] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ForMathlib/ProbabilityMeasure.lean — ProbabilityMeasure.equivStdSimplex (L87–104)
[43] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Probability/ComplementarySignals.lean — Complementary signals: example, not a scoring-rule API (L25–37)
[44] https://github.com/matheconlib/matheconlib/pull/425 — Up PR #425: feat(Probability/FinDist): toMeasure of conditionalOn is ProbabilityTheory.cond
[45] https://github.com/matheconlib/matheconlib/pull/492 — Up PR #492: feat(FinDist): compatibility with Mathlib PMF pure and bind
[46] https://github.com/matheconlib/matheconlib/pull/493 — Up PR #493: feat(FinDist): compatibility of finite mixtures with Mathlib PMF.bind
[47] https://github.com/matheconlib/matheconlib/pull/472 — Up PR #472: feat(FinDist): finite-mixture expectation and expected-payoff error bounds
[48] https://github.com/matheconlib/matheconlib/pull/473 — Up PR #473: feat(FinDist): composition and point-mass identities for finite mixtures
[49] https://github.com/matheconlib/matheconlib/pull/583 — Up PR #583: feat(Probability/FinDist): event-weighted conditional expectations
[50] https://github.com/matheconlib/matheconlib/pull/593 — Up PR #593: feat(Probability/FinDist): expect_sub
[51] https://github.com/matheconlib/matheconlib/pull/497 — Upstream PR #497: feat(FinDist): measurable kernel compatibility for finite mixtures
[52] https://github.com/matheconlib/matheconlib/pull/480 — Upstream PR #480: feat(FinDist): finite mixture stability and Dobrushin lower-envelope bound
[53] https://github.com/matheconlib/matheconlib/pull/450 — Upstream PR #450: Port finite Bayesian persuasion and splittings (stacked on #395)
[54] https://github.com/matheconlib/matheconlib/pull/437 — Upstream PR #437: feat(GameTheory/Bayesian): finite interim payoffs as conditional expectations
[55] https://github.com/matheconlib/matheconlib/pull/605 — Upstream PR #605: refactor(Probability/FinDist): simplify the expectation difference bound
[56] https://github.com/matheconlib/matheconlib/blob/084f860affe32ba568c666b9fceceeeb7cc7591d/MathEconLib/Probability/FinDist/ConditionalExpect.lean — Main only: #583 event/coordinate weighted expectations at the observed tip (L103–133)
[57] https://github.com/matheconlib/matheconlib/blob/084f860affe32ba568c666b9fceceeeb7cc7591d/MathEconLib/Probability/FinDist/Expect.lean — Main only: #593 expect_sub at the observed tip (L163–172)
[58] https://github.com/Arthur742Ramos/matheconlib/blob/4e22753498971e6065e36436c508269566cf3eff/MathEconLib/Probability/FinDist/Bayes.lean — Draft #450: joint law, guarded posteriors, and splitting (L102–220)
[59] https://api.github.com/repos/econman-aristotle/matheconlib-ai-lab/issues?state=all&per_page=100 — EconSolve public issues sweep (REST, includes PRs)
[60] https://api.github.com/repos/econman-aristotle/matheconlib-ai-lab/pulls?state=all&per_page=100 — EconSolve PR queue (REST, includes drafts)
[61] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json — Public review ledger sampled at the immutable lab-ledger commit
[62] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json — Maintainer acceptance register at the lab main commit
[63] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/scripts/check-research-artifact.py — Lab checker pure check(files, ids) (L7–12)
[64] https://sites.stat.washington.edu/raftery/Research/PDF/Gneiting2007jasa.pdf — Gneiting and Raftery (2007), JASA 102:359–378, §3.1 and Example 1 (DOI 10.1198/016214506000001437)
[65] https://api.github.com/repos/matheconlib/matheconlib/pulls?state=open&per_page=100 — Official open PR queue, including drafts (REST)
[66] https://api.github.com/repos/Svyable/matheconlib/pulls?state=all&per_page=100 — Linked fork PR queue (REST)
