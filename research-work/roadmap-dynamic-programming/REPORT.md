# roadmap-dynamic-programming: From a Bellman fixed point to lifetime payoff

**AI-assisted contribution.** Evidence: pinned Lean source inspection, GitHub issue/PR and Git ancestry checks, and exact rational arithmetic from the included fixture. This submission is a research report, not a new Lean verification.

## Question and conclusion

A fixed point is a function that solves a recursive equation. A lifetime verification theorem also needs (i) feasible paths whose rewards are summable, (ii) a vanishing continuation term, and (iii) a feasible selection that attains the Bellman maximum if the conclusion includes attainment. For the existing finite deterministic model, (i) and (ii) follow from finiteness and discounting, and (iii) from nonempty finite menus. None requires the global action type itself to be finite. The distinct follow-up proposed here is a bound on **changes to the transition law**, not another contraction, policy-iteration argument, or residual certificate for an unchanged operator.

## Pinned interface and verification argument

At source pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, `FiniteDecisionProblem` has state-specific nonempty finite menus, real rewards, and deterministic next states. `objective_le_bellman` compares any feasible action, `exists_bellman_eq` witnesses attainment, and `bellman_valueFunction` and `eq_valueFunction` identify the unique fixed point for a finite state type and $0\le\beta<1$. The code selects a value, not a prescribed economic tie-break.[1]

Let $s_0$ be specified, let $a_t\in\Gamma(s_t)$ be any feasible plan (not necessarily stationary), and use the transition rule $s_{t+1}=f(s_t,a_t)$. For the Bellman fixed point $V$, set $d_t=V(s_t)-r(s_t,a_t)-\beta V(s_{t+1})\ge 0$. Then for every finite $N$,

$$V(s_0)-\sum_{t<N}\beta^t r(s_t,a_t)-\beta^N V(s_N)=\sum_{t<N}\beta^t d_t.$$

This telescopes whether or not the plan is greedy. The finite feasible state–action graph bounds $|r|$ even when $A$ is infinite; the finite state set bounds $|V|$. Therefore the discounted reward series converges absolutely and the boundary term vanishes. One stationary policy, obtained by choosing a maximizing feasible action at each state, sets all $d_t=0$ for all starts. Hence $V(s_0)$ is the greatest element of the feasible payoff set (`IsGreatest`, not just a supremum). Neither the fixed point's uniqueness nor this argument implies uniqueness of the policy. At $\beta=0$, only the first feasible reward matters.

**What breaks outside the contract.** On states $s\in\mathbb N$ with a single feasible action, reward zero, transition $s\mapsto s+1$ and $\beta=1/2$, the unbounded function $v(s)=2^s$ solves the pointwise Bellman equation but every lifetime payoff is zero. The boundary term is $2^{s_0}$ at every horizon. Separately, a one-state model with actions in $(0,1)$ and reward $a$ has supremal value $1/(1-\beta)$ but no maximizing plan. This is why a supremum Lipschitz result without attainment does not, by itself, construct an optimal policy.

## Roadmap versus current evidence

The map uses the December 11 coordination snapshot against the above source revision; I also sampled upstream `main` at `084f860affe32ba568c666b9fceceeeb7cc7591d` on December 14, 2026. The two DynamicProgramming source paths cited below were unchanged between those revisions. The downstream acceptances, public research index and complete lab PR file lists showed no `research-work/roadmap-dynamic-programming/` submission in that sample. The source, issue prose, and pending PR files are different kinds of evidence.

| Workstream | What the source and review queue actually show |
|---|---|
| Contraction and worked example | The roadmap index and the #459 comments separate the first fixed-point package from policy verification. #463 is merged and ancestral to both revisions, even though the #469 issue body describes a pre-merge review head. The example checks `candidate_fixed`, `valueFunction_eq_candidate`, zero discount and an excluded infeasible reward. It explicitly does not prove lifetime verification.[1][2][3][4][5][13] |
| Deterministic lifetime plans | The #469 maintainer comment scopes a separate result over **all feasible deterministic paths** and a stationary witness attaining the bound for every start. Its cross-reference to #614 does not make #614 that proof: the open PR's files are the Bellman module, replacement example and a test, and its scope is action certificates for residual span. No general lifetime-plan API was found in the pinned DynamicProgramming module.[1][4][10] |
| Stochastic continuation | #472 is merged and ancestral to the two revisions. `FinDist.abs_expect_sub_le_of_forall` is present in `Probability/FinDist/Expect.lean`: probability rows, not arbitrary signed weights, carry a uniform continuation-value error into an expectation. #474's later comments scope stationary stop/continue and IID job search, including ties and $\beta=0$; that scope is not the deterministic payoff-set theorem or general history-dependent stochastic verification.[6][7][12] |
| Shared comparison | #488 separates the max/supremum bound from lifetime verification. The open #494 branch changes the generic `ForMathlib/Order/LipschitzSupremum.lean` helper and test, not the Bellman client. Fork draft #4 contains the deterministic client/refactor and a test-local stochastic menu integration; it is not an upstream merge.[8][9][11] |

## Distinct next result: robustness to a perturbed transition

Keep the same finite states, menus, rewards, and discount. Change only deterministic transitions to row distributions $P_\epsilon(s,a)=(1-\epsilon)\delta_{f(s,a)}+\epsilon Q_{s,a}$ with $\epsilon\in[0,1]$ and probability rows $Q_{s,a}$. Write $V_0,V_\epsilon$ for the deterministic and stochastic fixed points. Since averaging stays between the minimum and maximum of $V_0$, each feasible objective shifts by at most $\beta\epsilon\operatorname{span}(V_0)$. Taking maxima over the *same* menu preserves this error. Finally $T_\epsilon$ is a sup-norm $\beta$-contraction, so subtracting the two fixed-point equations and applying the triangle inequality gives

$$\|V_\epsilon-V_0\|_\infty\le \frac{\beta\epsilon}{1-\beta}\operatorname{span}(V_0).$$

This is about **two operators**, not #614's certification of actions using an approximate value for one operator. It needs a row-mixture bound and the contraction comparison, not a new MDP carrier or a proof about optimal policies. Keep both models on the same timing convention: realized state is observed before acting, reward is immediate, the random next state affects continuation. Subject-matter review should decide whether empirical transition uncertainty is intended as a fixed perturbation, as above, or as an adversarial choice; the latter changes the operator. A separate stochastic lifetime theorem must also settle whether to quantify over history-dependent randomized controls, what histories the decision-maker observes, and how ties are represented. In job search, distinguish a one-off terminal payoff from a perpetual wage flow before comparing reservation values.

For the pinned equipment example the bad/good values at discount $1/2$ are $1$ and $4$.[2]
If good-operation alone fails with probability $1/4$ and the other transitions are unchanged, substitution into the two Bellman equations gives bad/good values $2/3$ and $10/3$. We check every feasible objective, not just the selected action. The movement is $2/3$, bounded by $3/4$; at failure probability one, replacing and continuing tie in the bad state. These are exact calculations for a small fixture, not a theorem about actual equipment.

## Reproduce

Run the following with Python 3. It checks the finite telescope over all 128 seven-period action prefixes from each initial state, both fixed points and the transition bound, and the failure of the vanishing-tail condition in the unbounded example. The argument above, not the finite checks, establishes the quantified result.

```python
from fractions import Fraction as F
from itertools import product

beta = F(1, 2)
rewards = ((0, -1), (2, 0))  # bad/good; operate/replace
v0 = (F(1), F(4))

for start in range(2):
    for actions in product(range(2), repeat=7):
        state = start
        paid, residual = F(0), F(0)
        for t, a in enumerate(actions):
            after = int(bool(state or a))
            r = rewards[state][a]
            d = v0[state] - r - beta * v0[after]
            assert d >= 0
            paid += beta**t * r
            residual += beta**t * d
            state = after
        assert v0[start] - paid - beta**len(actions) * v0[state] == residual
        if actions == (int(not start), 0, 0, 0, 0, 0, 0):
            assert residual == 0

for eps in (F(0), F(1, 4), F(1)):
    rows = (((F(1), F(0)), (F(0), F(1))), ((eps, 1-eps), (F(0), F(1))))
    good = (8 - 2*eps) / (2 + eps)
    values = (beta * good - 1, good)
    assert values == {F(0): v0, F(1, 4): (F(2, 3), F(10, 3)), F(1): (F(0), F(2))}[eps]
    for s in range(2):
        scores = []
        for a in range(2):
            row = rows[s][a]
            assert min(row) >= 0 and sum(row) == 1
            scores.append(rewards[s][a] + beta * sum(p*x for p, x in zip(row, values)))
        assert max(scores) == values[s]
        if eps == 1 and s == 0:
            assert scores[0] == scores[1]
    actual = max(abs(x-y) for x, y in zip(values, v0))
    bound = beta*eps*(max(v0)-min(v0))/(1-beta)
    assert actual <= bound
    if eps == F(1, 4):
        assert (actual, bound) == (F(2, 3), F(3, 4))
    print(f'failure={eps}; values={values}; movement={actual}; bound={bound}')

for horizon in range(12):
    assert beta**horizon * 2**(3+horizon) == 8
print('All exact checks passed.')
```

## Sources

[1] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/DynamicProgramming/Bellman.lean
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/DynamicProgramming/EquipmentReplacement.lean
[3] https://github.com/matheconlib/matheconlib/issues/459
[4] https://github.com/matheconlib/matheconlib/issues/469
[5] https://github.com/matheconlib/matheconlib/pull/463
[6] https://github.com/matheconlib/matheconlib/pull/472
[7] https://github.com/matheconlib/matheconlib/issues/474
[8] https://github.com/matheconlib/matheconlib/issues/488
[9] https://github.com/matheconlib/matheconlib/pull/494
[10] https://github.com/matheconlib/matheconlib/pull/614
[11] https://github.com/Svyable/matheconlib/pull/4
[12] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Expect.lean
[13] https://github.com/matheconlib/matheconlib/issues/234
