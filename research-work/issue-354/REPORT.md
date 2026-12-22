# Scoring-rule foundation: integrability before incentive comparisons

**EconSolve task:** `issue-354` · **Model:** `gpt-6.2-sol`

**Result.** A finite outcome space guarantees integrability of each real-valued score section, not a uniform bound across reports or truthful incentives. In the binary model, propriety and admission of both extreme reports together imply a sharp uniform bound. A strictly proper score can be unbounded when an endpoint is missing, and a bounded score can fail propriety. The criterion below identifies exactly when a weakly proper binary reward on an interval can add its missing endpoints without changing existing payments.

## Binary outcomes: pairwise integrability, propriety, and a sharp uniform bound

The exact-head review of `352368df` flags “the reliance on a finite outcome space to guarantee a uniform bound over reports.”[25]
The foundation does **not** impose a uniform bound: it tests absolute integrability separately for each fixed true law and report, and separately requires the truthful report to maximize expected reward.[1][3]
For binary outcomes, write the two monetary rewards as $s_0(q),s_1(q)\in\mathbb R$. At true Bernoulli probability $p$, the report does not affect the outcome law. The absolute expectation is $(1-p)|s_0(q)|+p|s_1(q)|$, finite for each $(p,q)$ without any restriction on its supremum. This uses expected money, no participation constraint, and the same domain for true laws and reports. A bounded reward need not be proper: $s_0(q)=s_1(q)=q$ lies in $[0,1]$ but type $0$ strictly prefers report $1$ to truth if both are admitted. Conversely, the strictly proper inverse-probability reward below has no uniform bound on $(0,1]$.

**What does give a uniform bound?** Suppose the reward is weakly proper on $D\subseteq[0,1]$. For admitted $p<q$, let $a=s_0(q)-s_0(p)$ and $b=s_1(q)-s_1(p)$. The two truth-versus-deviation inequalities say that the affine function $d(t)=(1-t)a+t b$ satisfies $d(p)\le0\le d(q)$. Its slope is nonnegative, so $a=d(0)\le0$ and $b=d(1)\ge0$. Consequently $s_0$ is nonincreasing and $s_1$ is nondecreasing. If the report domain contains both extreme types, then the sharp bound over **all** admitted true-law/report pairs is

$$\sup_{p,q\in D} E_p|S(q,Y)|=\max\{|s_0(0)|,|s_0(1)|,|s_1(0)|,|s_1(1)|\},\qquad 0,1\in D.$$

Indeed each coordinate lies between its endpoint values, and a true point mass with the appropriate endpoint report attains the largest absolute payment. This gives a bound for a **given** proper binary reward, not a common cap across different reward schedules; arbitrary positive monetary rescaling still preserves the incentives. It is not a claim for general outcome spaces or a new Lean theorem.

**Missing endpoint.** For an interval $D$ with positive length, a real-valued weakly proper reward can be extended to the closed interval $\overline D$ *without changing its old payments* if and only if both reward coordinates are bounded on $D$. Necessity follows from monotonicity of each coordinate between the extreme reports of the extension. For sufficiency, assign to each missing endpoint the two finite one-sided limits guaranteed by bounded monotonicity. The two-law incentive inequalities extend by taking old beliefs and reports to the new endpoints (use constant sequences for retained types); the two-term expected score is continuous in the true probability and in the two payment coordinates. This guarantees weak, not necessarily strict, propriety, and does not require score continuity at any already-admitted report. The restricted-domain example below fails this test while still passing the all-pairs integrability check everywhere on its original domain.

## All-pairs test: reject failed level integrals before comparing incentives

The earlier exact-head review of `244c0e4` concerned an apparent tie from unguarded use of a totalized integral.[23]
A zero from `integral_undef` below is a **diagnostic of an unguarded computation**, never an expected reward, a report tie on the admissible domain, or an acceptance by #568. Issue #354 states that “Mathlib’s real integral returns zero for nonintegrable functions”; #568 stores a separate guard, `∀ P Q : D, Integrable (S Q) (P.val : Measure Ω)`, as part of `IsProper`. Its regression explicitly refutes propriety for a score whose totalized values all equal zero.[1][3][6]

**What if only incentives, rather than gross score levels, are needed?** Suppose the outcome law is fixed at each feasible true law regardless of the report, all score sections are measurable and pointwise finite, and a risk-neutral decision maker compares payments without any cash or participation constraint. Fix an admissible reference report $Q_*$ before observing the outcome. The transformed payment is $S^*(Q,y)=S(Q,y)-S(Q_*,y)$, calculated **outcome by outcome before integrating**. There exists a common measurable outcome offset $b(y)$ making $S(Q,y)-b(y)$ integrable under every admissible true-law/report pair **if and only if** every difference $S(Q,\cdot)-S(Q_*,\cdot)$ is integrable under every admitted true law. Sufficiency takes $b=S(Q_*,\cdot)$; necessity subtracts two integrable transformed sections under each true law. Equivalently one may test all pairs of report differences, since two integrable differences to the same anchor have an integrable difference. In any such normalization, truthful regret is the integral of the realized truth-minus-report payment, independent of which successful normalization was used. This certifies **the transformed score**; it says nothing about existence of the original gross expected payoff. It is not #678's result that adding an already integrable offset to an all-pairs integrable score preserves propriety.[9][18]

**Exact witness on the same laws.** On positive integers use $P_\theta=(1-\theta)\delta_1+\theta P$, $P(n)=2^{-n}$, for $0\le\theta\le1$. Write $z=1\{n\ge2\}$, $p=\theta/2$, and $q=\eta/2$ for report $P_\eta$. The bounded reward $B(q,z)=2qz-q^2$ has expected value $2pq-q^2$, so regret is $(p-q)^2$ and is strict off the diagonal. Now pay $S(P_\eta,n)=B(q,z)+H(n)$ with $H(n)=2^n-2$. For every positive $\theta$ and **every** report, the absolute level integral fails: $\mathbb E_{P_\theta}[H]=+\infty$ (the sum through $N$ is $\theta(N-2+2^{1-N})$), while $B$ is bounded. At $P_0$ the gross scores are finite. Subtracting the gross score for report $P_0$ gives exactly $B$, so all normalized pairs are valid and at true $P_1$ the truthful report beats $P_0$ by **1/4**. Subtracting two totalized gross integrals instead yields $0-0=0$ there, an invalid numerical tie. The fact that the tail is common does not make the gross score proper under #568.

**Negative control.** With the same laws and bounded reward, replace the common tail by $\eta H(n)$. The payment difference of any two distinct reports now has an unbounded absolute integral under each $\theta>0$: the reverse triangle inequality bounds its absolute partial sum below by $|\eta-\eta'|\theta(N-2+2^{1-N})$ minus the bounded part. No report-independent normalization can restore the all-pairs guard for these scores, though the point-mass true law alone gives finite comparisons. Thus absolute integrability of levels, integrability of differences after a deliberate change in the transfer contract, and subtracting totalized expectations are three different tests. The exact fixture below checks the finite prefixes and named controls; divergence and the all-domain result follow from the displayed sums and bounds.

**Separate scope question.** The AI review of downstream `f1dfd0cd` correctly identifies work missing from the complete roadmap, but that work is not missing from the **first PR's contract**.
Upstream issue #354 explicitly titles the broader items “Follow-up PRs”; its approval says “keep it to the measurable-outcome foundation with finite expected scores.”[1]
The downstream acceptance criterion is to **verify which portions are outside** upstream PR #568, not to implement those portions or land upstream code.[21][22]

At `dc04c7a96eca3aed9e36810b654648f44a00c3b3`, #568 supplies the all-pairs integrability guard, truth-minus-report regret, restriction, and a regression using the existing finite expectation bridge.[2][3][5]
The affine theorem, finite propriety transport/Brier, and market update belong to separate draft diffs, not to #568 or the pinned scoring API.[9][10][11]
The additional exact client below connects these three follow-ups: positive scaling preserves truthful ordering, but scales the cash reserve; a report-independent outcome offset cancels from market transfers. In a three-outcome example, a nonuniform initial report requires worst-case net subsidy **19/18** at unit scale, versus **2/3** with the minimax uniform initial report. Neither net bound caps gross positive settlement on a sequence of alternating reports.

## What the restored revision actually ships

The issue's first-PR contract holds the true law fixed as the forecaster varies the report, with linear utility in monetary rewards and no effect of the report on the law. Its guard is literally “integrable under every $P\in D$ for every $Q\in D$”. Positive affine invariance, finite transport of both predicates and Brier, convexity on mixture-closed domains, Savage/Bregman representation, and conditional information value are listed as follow-ups, not missing acceptance criteria for the first PR.[1]

- **Restored head and checks.** Ready, open upstream PR #568 is at `dc04c7a96eca3aed9e36810b654648f44a00c3b3`. It has the same whole Git tree (`e687be5013e6e1d055d6eb9afe5842f553fa9415`) as `3d4536da3b0960bbb1805b675d3482179b62ad09`. The intervening `3a3c7db5bcc822c2f3190496b0784a5da83aa21c` had a separate `Affine.lean`; the restored head removes it, its umbrella imports and its added test statements. The restored seven-file diff includes just the scoring umbrella, `Basic.lean`, three scoring tests and the generated library/test umbrellas. The published `build` and `docs` checks in run `49641189496` and an approval are recorded on the restored head, which is not merged.[2][7][8]
- **Definitions and contract.** `ScoringRule.HasIntegrableScores` is `∀ P Q : D, Integrable (S Q) (P.val : Measure Ω)`; `expectedScore P Q` uses the true law `P`, and `regret P Q` subtracts the expected reward for `Q` from the truthful reward at that same law. `IsProper` includes the all-pairs guard. `IsStrictlyProper` adds a strict comparison for every distinct report; `IsStrictlyProper.regret_eq_zero_iff` and both restriction lemmas are present. `Contract.lean` tests these through the public scoring umbrella.[3][4]
- **Finite bridge and negative control.** `Finite.lean` instantiates `ProbabilityMeasure.equivStdSimplex` and `FinDist.expect_eq_integral`, using the true law's simplex weights. It does not transport `IsProper` or `IsStrictlyProper`. `Regression.lean` checks regret one for an event score on the Dirac-zero and uniform laws; a separate reciprocal-score example has both truthful rewards integrable and four totalized scores that tie, but the off-diagonal uniform-true/point-report reward is not integrable.[5][6]
- **Pin versus current review.** The scoring foundation is absent both at the EconSolve workflow's upstream pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284` and at upstream main `98238dfb0b64417551df18e64bf7e5b4ffe7ebd2` as checked on 2026-12-18 UTC.[13][16][26]
  Both contain `FinDist.expect_eq_integral`, although the finite-bridge file is not byte-identical between the revisions. The scoring paths remained absent across the earlier audited main revisions and this one.[14][17][24]
  None of the five audited PR heads is an ancestor of the current tip.[26]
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

On the positive integers let $P(n)=2^{-n}$ and $Q=\delta_1$. Define the report-$P$ reward to be zero at every outcome, and report-$Q$ reward to be $2^n-2$. This gives a finite reward on each realized outcome. The entries $(P,P),(Q,P),(Q,Q)$ have finite absolute expectation zero; only $(P,Q)$ fails. The partial absolute expectation there is $\sum_{n=1}^N(1-2^{1-n})=N-2+2^{1-N}$, which diverges. The unguarded totalized integral returns zero even for that entry. A numerical comparator would show 0 = 0, not an economic expectation or an admissible tie. An acceptance rule that tests only diagonal integrability could miss the failure. The actual all-pairs guard rejects this input. This discrete example is independent of the PR's reciprocal integral on a continuous space.[1][6]

## A finite outcome space does not give a uniform bound over reports

Keep the binary outcomes, the fixed Bernoulli law under each report and the expected-reward objective. Change the common admissible domain to $D=(0,1]$ and use $T(q,y)=2/q-y/q^2$. For every pair in this domain, the absolute integral is the two-term sum $(1-p)|2/q|+p|2/q-1/q^2|<\infty$. The expected reward is $2/q-p/q^2$. Truth earns $1/p$; subtracting the expected reward from truth gives

$$R_T(p,q)=\frac{(p-q)^2}{p q^2}.$$

It is positive off the diagonal, so this is a strictly proper reward on the whole domain. For any fixed $p>0$, $p|T(q,1)|$ diverges as $q$ decreases to zero. Thus even two outcomes do not give a uniform absolute-expectation bound across reports. More sharply, this reward cannot be extended to a proper **real-valued** reward on $[0,1]$ without changing the existing reports: under the added belief $p=0$, those reports earn $2/q$ and beat any finite dollar amount assigned to the truthful report at outcome zero. This is failure of truthful maximization on the enlarged domain, not nonintegrability of any particular old report under the new belief.

For comparison with the issue's later convexity question, on a mixture-closed domain put $G(P)=\bar S(P,P)$ and $M=\lambda P+(1-\lambda)P'$. By linearity of the integral in the true law (the deviations to $M$ are integrable),

$$\lambda G(P)+(1-\lambda)G(P')-G(M)=\lambda R(P,M)+(1-\lambda)R(P',M).$$

This is nonnegative by propriety and positive for distinct component laws and an interior mixing weight under strict propriety. In the binary example $M$ has Bernoulli probability $m=\lambda p+(1-\lambda)p'$, and $G(m)=1/m$. This calculation illustrates the follow-up claim; it is not a claim that #568 contains a convexity or Bregman theorem.

## One finite client for all three follow-ups: Brier market settlement

The affine draft's `regret_affine` requires an offset integrable under **each** admitted law; `IsStrictlyProper.affine` requires a **positive** scale.[9][18]
The Brier draft proves the squared-distance regret on the full finite simplex, while the market draft obtains a new-minus-incumbent payment as an affine transform with scale 1 and offset equal to minus the incumbent report's score.[10][11][19]
The latter's worked example has two outcomes and proves a sharp bound for uniform initialization; the client here optimizes the initial report in any finite dimension and distinguishes that sharp net reserve from gross positive payments.[20]

**Assumptions.** There are $K\ge2$ outcomes with the discrete sigma algebra; true laws $p$, incumbent reports $r$, and new reports $q$ range over the entire probability simplex, including vertices. Outcomes have law $p$ regardless of the report, the trader evaluates one update under linear utility, and both positive payments and charges settle in full. There are no fees, collateral constraints, reporting costs, or limits on the number of updates. A cash conversion uses one fixed $a>0$ and a finite, outcome-only offset $b(y)$.

**Audit the whole belief–report rectangle.** Set $S(q,y)=2q_y-\|q\|_2^2$. Since $S(q,y)=1-\|q-e_y\|_2^2$ and $\|q-e_y\|_2^2\le2$ on the simplex, $|S|\le1$. With $T(q,y)=aS(q,y)+b(y)$, we have $\sum_y p_y |T(q,y)|\le a+\max_y|b(y)|$ for **every** $p,q$, including off-diagonal and null-probability outcomes. Direct summation under $p$ gives $\bar S(p,q)=2p\cdot q-\|q\|_2^2$, hence $R_S(p,q)=\|p-q\|_2^2$ and $R_T(p,q)=aR_S(p,q)$. The scale and offset affect payment levels, but do not change which report maximizes expected reward. At $a=0$ every report ties, and a negative scale reverses strict preference; these are controls, not admissible cash conversions.

The update pays $T(q,y)-T(r,y)=a[S(q,y)-S(r,y)]$; the offset cancels **state by state**. Its absolute value is bounded by $2a$ for every $r,q,y$, so every true-law/incumbent/new-report triple has a finite absolute expectation. Its expected value equals $a(R_S(p,r)-R_S(p,q))$. Thus $q=p$ uniquely maximizes expected payments for a single update and earns $aR_S(p,r)\ge0$. This is not a strategic equilibrium claim about repeat trading with changing information or beliefs.

**Sharp net reserve versus gross cash paid.** Over any finite update history starting at $r$, net payments at outcome $y$ telescope to the final score minus the initial score. Since a final $q=e_y$ attains $S(e_y,y)=1$, the sharp maximum net payment at $y$ is $a(1-2r_y+\|r\|_2^2)$; the sharp reserve against every outcome is therefore

$$C_a(r)=a(1-2\min_y r_y+\|r\|_2^2).$$

The minimum coordinate is at most $1/K$ and the sum of squared masses is at least $1/K$, with equality simultaneously only at the uniform report. It follows that the unique minimizer has reserve $a(1-1/K)$. For $r=(1/6,1/3,1/2)$, the worst outcome is the first; $C_1(r)=19/18$, compared with $2/3$ at uniform initialization. At $a=3/2$ the two reserves become $19/12$ and $1$ respectively, with the same strict truthfulness ordering. If capital is capped at $1$, the asymmetric initialization requires $a\le18/19$. This uses the full report simplex; excluding the point masses can change attainment or the bound.

Now let the realized first outcome be fixed and alternate $r\to e_1\to r$ for $N$ cycles. Each pair settles $+C_a(r)$ and $-C_a(r)$. The net payment is zero but the sum of positive payments is $N C_a(r)$, with no bound as $N$ grows. This is an accounting counterexample on allowed report paths, **not** a claim that those trades are individually optimal or that the operator loses this gross amount when charges clear. It explains why the telescoping theorem alone cannot price gross cash flows.

## Reproduction

Run this standard-library Python block. It verifies the binary endpoint bound by enumerating integer payment tables before filtering for weak propriety. It also verifies the common-tail and report-specific-tail controls, the finite quartic reward and its sign, the countable off-diagonal control, the boundary reward and the mixture identity. It also enumerates every belief, incumbent and report on the denominator-six three-outcome grid, tests all outcome-specific reserve maxima, and checks the gross-versus-net counterexample. The algebra, not the finite grid, establishes the claims on the full domains.

```python
from fractions import Fraction as F
from itertools import product


def expected_binary(p, payments):
    a, b = payments
    return (1-p)*a + p*b


def regrets_binary(types, rule):
    return tuple(expected_binary(p, rule[p])-expected_binary(p, rule[q])
                 for p, q in product(types, repeat=2))


# Enumerate payment tables before checking monotonicity and the endpoint formula.
three = (F(0), F(1, 2), F(1))
checked_tables = proper_tables = 0
for six in product(range(-2, 3), repeat=6):
    rule = dict(zip(three, zip(six[::2], six[1::2])))
    checked_tables += 1
    if min(regrets_binary(three, rule)) < 0:
        continue
    proper_tables += 1
    assert all(rule[p][0] >= rule[q][0] and rule[p][1] <= rule[q][1]
               for p, q in product(three, repeat=2) if p < q)
    brute = max(expected_binary(p, tuple(map(abs, rule[q])))
                for p, q in product(three, repeat=2))
    endpoint_payments = rule[F(0)] + rule[F(1)]
    assert brute == max(map(abs, endpoint_payments))
bounded_improper = {q: (q, q) for q in three}
assert max(abs(x) for pair in bounded_improper.values() for x in pair) == 1
assert min(regrets_binary(three, bounded_improper)) == -1

# Independent controls: an omitted endpoint with finite limits and one with
# no finite settlement that keeps the old menu. No grid argument is used for
# the universal result in the report.
def normalized_binary(q):
    return (-q*q, 2*q-q*q)


endpoint_grid = (F(0), *(F(1, 2**k) for k in range(1, 15)), F(1))
for p, q in product(endpoint_grid, repeat=2):
    assert expected_binary(p, normalized_binary(p))-expected_binary(p, normalized_binary(q)) == (p-q)**2
for k in range(1, 15):
    hypothetical_truth = (-1)**k * 2**k  # finite payment at the added type 0
    q = F(1, 2**(k+1))
    inverse = (2/q, 2/q-1/q**2)
    assert expected_binary(F(0), inverse) > hypothetical_truth
    assert expected_binary(F(1, 2), tuple(map(abs, inverse))) == 1/(2*q*q)
print(f'PASS: {checked_tables} binary payment tables, {proper_tables} proper-table envelope checks, and 14 boundary controls')


def tail(n):
    return F(2**n - 2)


def weight(theta, n):
    return (1-theta)*(n == 1) + theta*F(1, 2**n)


def level(eta, n, common_tail):
    q = eta/2
    return 2*q*(n >= 2)-q*q + (1 if common_tail else eta)*tail(n)


ratios = tuple(F(i, 12) for i in range(13))
law_report_cases = 0
for theta, eta in product(ratios, repeat=2):
    p, q = theta/2, eta/2
    truth = p*p
    finite_reward = (1-p)*(-q*q) + p*(2*q-q*q)
    assert truth-finite_reward == (p-q)**2
    assert (truth > finite_reward) == (theta != eta)
    for stop in (2, 4, 8, 16, 32):
        true_tail_mass = theta*F(1, 2**stop)
        nodes = [(n, weight(theta, n)) for n in range(1, stop+1)]
        assert sum(w for n, w in nodes) + true_tail_mass == 1
        tail_sum = sum(w*tail(n) for n, w in nodes)
        assert tail_sum == theta*(stop-2+F(2, 2**stop))
        gross_abs = sum(w*abs(level(eta, n, True)) for n, w in nodes)
        assert gross_abs >= tail_sum-1
        centered = sum(w*(level(eta, n, True)-level(F(0), n, True)) for n, w in nodes)
        assert centered+true_tail_mass*(2*q-q*q) == finite_reward
        at_zero = sum(w*abs(level(eta, n, False)-level(F(0), n, False)) for n, w in nodes)
        assert at_zero >= eta*tail_sum-1
        if not theta:
            assert gross_abs == q*q and at_zero == q*q
        law_report_cases += 1

# Compare every pair of reports directly at the same true law, using one
# terminal partition (n=1, each n=2,...,16, and the collapsed bounded tail).
report_pairs = 0
for theta, left, right in product(ratios, repeat=3):
    p, l, r = theta/2, left/2, right/2
    nodes = [(n, weight(theta, n)) for n in range(1, 17)]
    net_levels = sum(w*(level(left, n, True)-level(right, n, True)) for n, w in nodes)
    net_levels += theta*F(1, 2**16)*((2*l-l*l)-(2*r-r*r))
    assert net_levels == (p-r)**2-(p-l)**2
    excess = sum(w*abs(level(left, n, False)-level(right, n, False)) for n, w in nodes)
    assert excess >= abs(left-right)*theta*(14+F(2, 2**16))-2
    report_pairs += 1

p = F(1, 2)
assert p*p == F(1, 4)
assert sum(weight(F(1), n)*abs(level(F(1), n, False)-level(F(0), n, False))
           for n in range(1, 33)) > 29
print(f'PASS: {law_report_cases} gross/centered prefix cases and {report_pairs} directed comparisons; normalization preserves the 1/4 truth advantage')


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

def points(denom):
    for i in range(denom + 1):
        for j in range(denom - i + 1):
            yield tuple(F(k, denom) for k in (i, j, denom-i-j))


def squared_distance(p, q):
    return sum((v-w)**2 for v, w in zip(p, q))


def expectation(p, pay):
    return sum(v*w for v, w in zip(p, pay))


simplex = tuple(points(6))
vertices = tuple(tuple(F(y == z) for y in range(3)) for z in range(3))
assert set(vertices) <= set(simplex)
scale, offset = F(3, 2), tuple(map(F, (5, -3, 1)))
scores = {q: tuple(2*v-sum(w*w for w in q) for v in q) for q in simplex}
def convert(pay, a):
    return tuple(a*s + b for s, b in zip(pay, offset))


cash = {q: convert(scores[q], scale) for q in simplex}
expect = {(p, q): expectation(p, scores[q]) for p, q in product(simplex, repeat=2)}
regrets = {(p, q): expect[p, p]-v for (p, q), v in expect.items()}
for p, q in expect:
    d = regrets[p, q]
    assert d == squared_distance(p, q) and (d == 0 if p == q else d > 0)
    assert expectation(p, tuple(map(abs, cash[q]))) <= scale + max(map(abs, offset))
    t = expectation(p, cash[p])-expectation(p, cash[q])
    assert t == scale*d
    if p != q:
        neg = convert(scores[q], -1)
        truth_neg = convert(scores[p], -1)
        assert expectation(p, truth_neg)-expectation(p, neg) == -d
        assert expectation(p, convert(scores[p], 0)) == expectation(p, convert(scores[q], 0))

triples = 0
for r, q in product(simplex, repeat=2):
    update = tuple(v-w for v, w in zip(cash[q], cash[r]))
    assert update == tuple(scale*(v-w) for v, w in zip(scores[q], scores[r]))
    for p in simplex:
        assert expectation(p, tuple(map(abs, update))) <= 2*scale
        assert expectation(p, update) == scale*(regrets[p, r]-regrets[p, q])
        triples += 1
assert triples == 21952
print(f'PASS: {triples} exact belief/incumbent/report market comparisons')

reserves = {}
for r in simplex:
    by_y = tuple(max(cash[q][y]-cash[r][y] for q in simplex) for y in range(3))
    assert by_y == tuple(scale*squared_distance(r, v) for v in vertices)
    assert by_y == tuple(scale*(1 - 2*w + sum(v*v for v in r)) for w in r)
    assert all(cash[v][y]-cash[r][y] == by_y[y] for y, v in enumerate(vertices))
    reserves[r] = max(by_y)

uniform = (F(1, 3),)*3
asym = (F(1, 6), F(1, 3), F(1, 2))
assert [r for r, c in reserves.items() if c == min(reserves.values())] == [uniform]
assert reserves[asym]/scale == F(19, 18) and reserves[uniform]/scale == F(2, 3)
assert (reserves[asym], reserves[uniform], scale/reserves[asym]) == (F(19, 12), 1, F(18, 19))
for n in range(1, 65):
    history = (asym, vertices[0])*n + (asym,)
    transfers = tuple(cash[v][0]-cash[w][0] for w, v in zip(history, history[1:]))
    assert sum(transfers) == 0
    assert sum(max(t, 0) for t in transfers) == n*reserves[asym]
print(f'PASS: {len(simplex)*3} sharp outcome reserves and 64 gross-vs-net settlement paths')
```

**AI-assisted contribution. Verification:** exact-rational fixtures (including the binary payment-table envelope, normalization, and nonintegrability controls), exact-head source and changed-file checks, local Git tree simulation, citations, and the EconSolve artifact-layout validator. No local Lean check or new upstream approval is claimed.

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
[17] https://github.com/matheconlib/matheconlib/tree/c70fa82aae0bc912b1fc4407a275079603beca09 — Observed upstream main
[18] https://github.com/matheconlib/matheconlib/blob/0460b29327948bf085426d0713292a41c939a9d4/MathEconLib/ScoringRule/Affine.lean — Exact affine draft source
[19] https://github.com/matheconlib/matheconlib/blob/c7c4c79f48e3517f228c354f46c4106389ba86c0/MathEconLib/ScoringRule/Brier.lean — Exact Brier draft source
[20] https://github.com/matheconlib/matheconlib/blob/e8cb21755690b22853b9ad99cad2b38a6fad5781/MathEconLibExamples/ScoringRule/Market.lean — Draft binary Brier market example
[21] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/research-agents/issue-354.md — Downstream audit scope
[22] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/21404f8cec67bc8b8ecdf7a776446d4710b66eda/data/market.json — Exact-head revision request
[23] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/b40a55cffe75179729d735f885d8c0c2b82bc65e/data/market.json — Exact-head market revision request for 244c0e4
[24] https://github.com/matheconlib/matheconlib/tree/51f76b999be77e34ab709c01b8533526584b65c9 — Refreshed upstream main
[25] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/698bb84306b145ba3307c13228007819d1ad781f/data/market.json — Exact-head review of 352368df
[26] https://github.com/matheconlib/matheconlib/tree/98238dfb0b64417551df18e64bf7e5b4ffe7ebd2 — Upstream main at refreshed scope audit
