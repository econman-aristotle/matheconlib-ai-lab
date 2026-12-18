# roadmap-dynamic-programming: When a Bellman fixed point verifies lifetime payoff

**AI-assisted contribution.** Verification: pinned-source and exact-head changed-path inspection, Git ancestry, report-layout validation, and the exact rational fixture below. This is a research report; no new Lean result is claimed.

## Finding

Stochastic transitions do not invalidate the vanishing-continuation step. With bounded continuation values and a discount strictly below one it holds even under history-dependent randomized policies. With unbounded values, almost-sure extinction is not enough: a rare surviving path can exactly offset discounting in expectation. A uniform, policy-independent drift bound gives a sufficient condition that does not rely on a finite state space. The earlier review concerned expected continuation under stochastic transitions.[24]
The current revision separates a sufficient geometric drift certificate from a direct tail check: a stochastic asset can have verified optimal lifetime payoff even when no geometrically contracting weight controls its continuation value.

## From the recursion to a verified lifetime payoff

The research workflow pins MathEconLib at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. Its `FiniteDecisionProblem` uses deterministic transitions and nonempty finite state-specific menus, not a finite global action type.
`objective_le_bellman` gives a feasible-action comparison, `exists_bellman_eq` gives attainment, and `bellman_valueFunction` and `eq_valueFunction` give the unique fixed point on a finite state type for $0\le\beta<1$.[1][5]
The pinned equipment client checks the value table $(1,4)$ in bad/good order, zero discount and exclusion of an infeasible reward; it does not state the lifetime-payoff theorem.[2]

For the mathematical comparison, take countable states, nonempty finite feasible menus, and known Markov rows $P(\cdot\mid s,a)$ (a probability law, not signed weights). Rewards $r(s,a)$ are immediate; the realized state is observed before the action. A policy may randomize using observed history but may not anticipate the next draw; conditional on that history and the current action, the next-state law must be the stated row. Start at a specified $s_0$. For a candidate Bellman solution $V$ with finite row moments, let $d(s,a)=V(s)-r(s,a)-\beta PV(s,a)$, where $PV(s,a)=\sum_{s'}P(s'\mid s,a)V(s')$. Bellman maximization gives $d\ge 0$ on the feasible graph. Conditional expectation and summation give, for any feasible policy and finite $N$ with the requisite integrability,

$$V(s_0)-E\Big[\sum_{t<N}\beta^t r(S_t,A_t)\Big]-\beta^N E[V(S_N)]=\sum_{t<N}\beta^t E[d(S_t,A_t)].$$

No stationarity or ergodicity of the process is needed. Absolute integrability of the discounted reward series and $\beta^N E|V(S_N)|\to0$ allow passage to the limit. The inequality supplies the upper bound for every feasible history policy; statewise attainment supplies one stationary greedy policy with zero slack, simultaneously for all starts. Under a greedy policy with absolutely summable expected rewards, the signed discounted terminal mean must tend to zero if the lifetime payoff is to equal $V(s_0)$; the absolute-moment condition used here is stronger. The resulting claim is a greatest attained expected payoff, not just a fixed point of one stationary policy's evaluator. Ties need not yield a unique policy. When $\beta=0$ only the first reward matters. An open menu with one state, self-transition and rewards $a\in(0,1)$ has a supremal value $1/(1-\beta)$ but no policy attaining it; a Lipschitz bound for the supremum alone is not an attainment theorem.

**Finite states versus an unbounded state space.** On finite states with finite menus, bounded rewards and continuation give the two limit conditions for every policy; it makes no difference whether the rows are point masses or stochastic. For the countable case, let $W\ge1$ be finite at each state. If on every feasible state–action pair $PW\le \kappa W$, $|r|\le RW$, $|V|\le CW$, and $\beta\kappa<1$, the tower property gives $E[W(S_N)]\le \kappa^N W(s_0)$ for every policy. Thus the terminal absolute moment is at most $C(\beta\kappa)^N W(s_0)$ and total expected absolute discounted rewards are bounded by $RW(s_0)/(1-\beta\kappa)$. This is sufficient, not necessary; in particular a loose drift majorant can fail the bound even when the actual terminal moments vanish. If existence as well as verification is needed, on the complete space of functions with finite $\sup_s |V(s)|/W(s)$ the same row comparison and finite-menu maximum make the Bellman map a contraction with modulus $\beta\kappa$. The reward bound makes it a self-map.

## Exact boundary and a positive-payoff client

**Failure at the drift boundary.** On live levels $n\ge0$, the sole action advances to $n+1$ with probability $1/2$ and exits to a zero absorbing state otherwise; rewards are all zero. With $\beta=1/2$, $V(n)=4^n$ and $V(\mathrm{exit})=0$ satisfy the pointwise Bellman equation. Survival to $N$ has probability $2^{-N}$, so $\beta^N V(S_N)$ goes to zero almost surely (eventual exit) but its expectation from level 0 is **exactly 1** for every $N$. Expected lifetime payoff is zero, not one. For $W(n)=1+4^n$, $W(\mathrm{exit})=1$, the least uniform drift coefficient is 2 (the live-row ratio approaches 2 as $n$ grows), so $\beta\kappa=1$. The unbounded candidate cannot be treated as the bounded value of the zero-reward model.

**Working unbounded client.** Now let a live asset earn $\lambda^n$ if continued, with the same survival row, or $3\lambda^n$ if redeemed, in which case it exits for sure. With $\rho=\lambda/4<1$, substituting $V(n)=v\lambda^n$ reduces the maximum to $v=\max\{3,1+\rho v\}$, so $v=\max\{3,(1-\rho)^{-1}\}$. Starting from level zero: redeem strictly at $\lambda=2$, either action at $8/3$, and continue strictly at $3$. For the unshifted weight $W(n)=\lambda^n$ with $W(\mathrm{exit})=1$, the best uniform drift coefficient is $(1+\lambda)/2$ for $\lambda\ge2$, so that test fails at $\lambda=3$. The shifted weight $W(n)=1+\lambda^n$, with $W(\mathrm{exit})=1$, gives $PW/W\le\max(1,\lambda/2)$ under both actions and certifies all three cases. Independently, the only way to remain live is to continue and survive every prior date; hence $E[|V(S_N)|]\le v(\lambda/2)^N$ from level zero. The same geometric bound with coefficient 3 controls expected absolute rewards. This distinguishes a failure of one drift certificate from a failure of verification.

## A check that does not require geometric drift

The review of `e42150d1` says: “The weakest assumption is the uniform drift bound that is not sufficient to handle the unbounded state space case.”[26]
A drift inequality alone is indeed not enough: the weight must dominate rewards and the candidate, and the discounted drift coefficient must be strictly below one. The complete set of hypotheses above is sufficient. The following positive-payoff example shows a stronger limitation: **verification can work even when no weight dominating the candidate can give a geometric drift certificate**.

**What to check instead.** For nonnegative terminal payoff $f$, define $Kf(s)=\max_{a}P f(s,a)$ over feasible actions. Where the finite iterates are finite, backward induction gives $\beta^N K^N|V|(s)=\sup_\pi E_s^\pi[\beta^N|V(S_N)|]$: condition on the first action for the upper bound, and choose a maximizing action at each state and remaining horizon for attainment. This is exactly the policy-uniform absolute terminal envelope **from that start**, not a sup over all initial states and not a necessary condition for every signed-payoff verification theorem. Its convergence to zero plus a separate absolute reward bound is one direct route to verification. To justify it empirically would require restrictions on transition tails and feasible actions beyond a finite observed panel; in the synthetic model below the exact feasible rows and reward schedule are supplied.

**Same survival mechanism, slower tail.** Keep the half-discount and half-survival continuation row from the working asset example. At a live level $n$, let $v(n)=4^n/(n+1)$ with $v(\mathrm{exit})=0$. Continuing pays $r(n)=4^n/((n+1)(n+2))$ and uses the survival row; redeeming pays $v(n)/2$ and exits immediately. At the absorbing exit the reward is zero. The continuing Bellman action value is $r(n)+v(n+1)/4=v(n)$, strictly above redemption. For any feasible policy from $n$, remaining live through $N$ dates has probability at most $2^{-N}$, because it requires all $N$ survival draws and no redemption. Always continuing attains that bound. Thus the exact terminal envelope is

$$\beta^N K^N v(n)=\frac{4^n}{n+N+1}.$$

The envelope vanishes, even though it decays only as $1/(N+1)$ from level zero. Rewards are nonnegative and Bellman slack is nonnegative, so the finite expected cash sum is at most $v(n)$ for every feasible policy. Monotone convergence gives absolute summability in expectation; no drift bound was used. Always continuing is greedy and attains $v(n)$, also obtained by telescoping the expected cash installments $4^n/((n+t+1)(n+t+2))$. Any positive probability of redeeming at a live date incurs strictly positive expected discounted slack at that date.

**Why changing the weight cannot help here.** If $v\le CW$ for a finite weight $W$ and $PW\le\kappa W$ along the always-continue policy with $\beta\kappa<1$, its terminal value from level zero would be bounded by $CW(0)(\beta\kappa)^N$. No such exponential can dominate $1/(N+1)$ for all $N$. So failure applies to every candidate-dominating weight under this constant-coefficient test, even without asking the weight to dominate rewards or to handle redemption. It does not rule out a nongeometric estimate; the exact envelope supplies one.

**Which fixed point is the lifetime value?** Holding the cash rewards and both actions fixed, all $v_c(n)=v(n)+c4^n$ for $c\ge0$, with zero at exit, still solve the pointwise Bellman equation: the added term cancels in the continuation equation and does not make redemption preferable. Always continuing earns the same cash payoff $v(n)$ for all candidates, but the signed discounted terminal expectation converges to $c4^n$. The direct terminal condition selects $c=0$ within this family; no claim about other function classes is needed.

## Separate sensitivity check: two transition laws

Keep the finite equipment problem's rewards and menus unchanged, and change only the good/operate row to fail with probability $\epsilon$.[2]
More generally, replacing each deterministic row by $(1-\epsilon)\delta_{f(s,a)}+\epsilon Q_{s,a}$ with probability rows $Q_{s,a}$ moves its continuation at the old $V_0$ by at most $\beta\epsilon\operatorname{span}(V_0)$. The maximum over the unchanged menu preserves this bound; the new contraction then gives $\|V_\epsilon-V_0\|_\infty\le \beta\epsilon\operatorname{span}(V_0)/(1-\beta)$. The pinned finite expectation-error API is relevant to the row comparison, but does not by itself state this two-operator result.[6][12]
At $\epsilon=1/4$ the values move to $(2/3,10/3)$, an exact sup-norm movement $2/3$ against a bound $3/4$; at $\epsilon=1$ the bad-state actions tie. This compares two models, not a residual-span certificate for a trial value in one model.[10]

## Roadmap and non-overlap

The dated coordination snapshot is from December 11; I compared it with the research pin, the upstream issues and linked PR file lists, and upstream `main` at `2f74b4ccac8cf1cb1557054d5030a842ac1ee3a7`.[13][25]
The earlier delta includes covariance and stochastic-dominance work in the finite-distribution library, not a new Bellman verification theorem.[25]
A refresh at `57fc65def5762a78b5ffb27eb81093167740a659` found no further default-branch changes to the Bellman, equipment, or probability paths; the new changes concern mixed-game integrability and its tests.[27]

| Workstream | Current boundary |
|---|---|
| Deterministic baseline | #459 scopes the contraction slice separately from policy verification; merged #463 is in the pin, and its Bellman and equipment source files are unchanged at the audited main. #469 scopes `IsGreatest` over deterministic feasible plans, not an unbounded stochastic theorem.[1][3][5] The still-open #614 adds `secondIterate_policy` and residual action certificates, not a general lifetime plan API.[4][10] |
| Finite stochastic | #624 is merged on upstream main **after** the pin. The added `StochasticBellman` file exposes `contracts`, `fixed`, the Dirac bridge, and `uniform_policy` for a bound against a finite-horizon optimum; these are not an expected-current-value verification under countable-state drift.[15][23] #474 still scopes finite **stationary** stopping and its IID client separately from lifetime interpretation.[7] |
| Shared comparison | The earlier fork #4 was a finite-menu integration; the official shared supremum-bound leaf #494 has since landed after the pin. Open #649 uses the bound in existing deterministic and stochastic contraction proofs; it does not change the economic contract.[8][9][11] Its exact current patch is distinct from draft #768's discounted subinterval certificate and open #622's inspection-payoff example.[16][17][18] |
| Independent lab | #76 and #26 cover deterministic verification and an equipment certificate; #18 addresses finite two-player profile evaluation/incentives. None is this single-agent, unbounded stochastic tail test. This changes the existing exact-path submission on PR #31 rather than duplicating it.[19][20][21] |

The smallest distinct question is where to put an **expected discounted terminal-value condition** when moving beyond the already-landed finite stochastic model: state it per policy in an abstract verification lemma, then offer either a direct bound on the finite-horizon terminal envelope or a uniform geometric drift corollary when comparing all feasible policies. A modeling review should decide which histories are observable, whether the row is fixed or chosen by an adversary, and whether the desired conclusion is value domination, attained payoff, or selection of a policy at ties. The mathematics here neither imports the post-pin API into the submission nor proposes an upstream implementation.

## Reproduce

Run both embedded Python 3 fixtures independently. The first covers the original asset and equipment comparisons. It compares a history-dependent randomized tree against independent mass aggregation in the asset model, checks every redeem/continue schedule up to seven dates, verifies the zero-reward extinction example directly, and evaluates each stationary policy of the equipment model by its two linear equations before checking Bellman maximization and the perturbation bound.

```python
from fractions import Fraction as F
from itertools import product

beta = p = F(1, 2)
EXIT = None


def q(n, redeem):
    if n is EXIT or redeem:
        return ((EXIT, F(1)),)
    return ((EXIT, 1-p), (n+1, p))


def tree(lam, v, policy, horizon):
    def value(n):
        return 0 if n is EXIT else v*lam**n

    totals = [F(0) for _ in range(3)]  # prefix cash, terminal value, Bellman slack
    def visit(hist, mass, discount, cash, slack):
        tag, *states = hist
        n = states[-1]
        if len(states) == horizon+1:
            for j, x in enumerate((cash, discount*value(n), slack)):
                totals[j] += mass*x
            return
        stop = policy(tag, len(states)-1)
        for redeem, a_mass in ((True, stop), (False, 1-stop)):
            if a_mass == 0:
                continue
            row = q(n, redeem)
            reward = 0 if n is EXIT else (3 if redeem else 1)*lam**n
            defect = value(n) - reward - beta*sum(w*value(m) for m, w in row)
            assert defect >= 0
            for m, w in row:
                visit((*hist, m), mass*a_mass*w, discount*beta,
                      cash+discount*reward, slack+discount*defect)
    for tag in (0, 1):
        visit((tag, 0), F(1, 2), F(1), F(0), F(0))
    return tuple(totals)


def live_mass_formula(lam, v, policy, horizon):
    # Closed form using the probability of remaining live for each initial signal.
    rho = beta*p*lam
    cash = tail = F(0)
    for tag in (0, 1):
        for t in range(horizon):
            still_live = F(1)
            for k in range(t):
                still_live *= 1-policy(tag, k)
            cash += rho**t * still_live * (1+2*policy(tag, t))/2
        still_live = F(1)
        for k in range(horizon):
            still_live *= 1-policy(tag, k)
        tail += v*rho**horizon*still_live/2
    return cash, tail


def tagged(tag, t):
    return F(1 + (t + tag) % 3, 4)


scenarios = ((F(2), F(3), 'redeem'), (F(8, 3), F(3), 'tie'), (F(3), F(4), 'continue'))
count = 0
for lam, v, label in scenarios:
    rho = beta*p*lam
    gains = 3-(1+rho*v)
    assert ('redeem' if gains > 0 else 'continue' if gains < 0 else 'tie') == label
    assert max(F(3), 1+rho*v) == v
    assert beta*max(1, p*lam) < 1
    for n in range(9):
        w = lambda m: 1 if m is EXIT else 1+lam**m
        for action in (False, True):
            assert sum(prob*w(m) for m, prob in q(n, action)) <= max(1, p*lam)*w(n)
    for h in range(1, 8):
        for stops in product((0, 1), repeat=h):
            rule = lambda _tag, t: F(stops[t])
            cash, tail, slack = tree(lam, v, rule, h)
            assert (cash, tail) == live_mass_formula(lam, v, rule, h)
            assert cash+tail+slack == v and 0 <= tail <= v*rho**h
            if stops == ((1 if label == 'redeem' else 0),)*h or label == 'tie':
                assert slack == 0
            count += 1
        cash, tail, slack = tree(lam, v, tagged, h)
        assert (cash, tail) == live_mass_formula(lam, v, tagged, h)
        assert cash+tail+slack == v
        count += 1
print(f'PASS: {count} asset horizon-policy comparisons; values 3, 3, 4 and redeem/tie/continue')

for n in range(10):
    assert beta*sum(prob*(0 if m is EXIT else 4**m) for m, prob in q(n, False)) == 4**n
live_law = {0: F(1)}
for h in range(17):
    assert sum(live_law.values()) == 1 and live_law.get(h) == p**h
    assert beta**h*sum(prob*4**n for n, prob in live_law.items() if n is not EXIT) == 1
    next_law = {}
    for n, mass in live_law.items():
        for m, prob in q(n, False):
            next_law[m] = next_law.get(m, 0)+mass*prob
    live_law = next_law
print('PASS: 17 extinction horizons; expected discounted terminal value 1, zero cash payoff')


def eval_policy(rows, rewards, policy):
    # Solve the two linear equations of the chosen policy independently of Bellman maximization.
    m = tuple(tuple(F(s == t)-beta*rows[s][policy[s]][t] for t in range(2)) for s in range(2))
    a, b = m[0]
    c, d = m[1]
    x, y = rewards[0][policy[0]], rewards[1][policy[1]]
    return ((d*x-b*y)/(a*d-b*c), (a*y-c*x)/(a*d-b*c))


rewards = ((0, -1), (2, 0))  # bad/good; operate/replace
old = (F(1), F(4))
for k in range(33):
    eps = F(k, 32)
    rows = (((F(1), F(0)), (F(0), F(1))), ((eps, 1-eps), (F(0), F(1))))
    policies = tuple(product(range(2), repeat=2))
    vv = tuple(eval_policy(rows, rewards, policy) for policy in policies)
    v = tuple(max(x[s] for x in vv) for s in range(2))
    objectives = tuple(tuple(rewards[s][a]+beta*sum(w*x for w, x in zip(rows[s][a], v))
                             for a in range(2)) for s in range(2))
    assert tuple(map(max, objectives)) == v and v in vv
    assert v == (beta*(8-2*eps)/(2+eps)-1, (8-2*eps)/(2+eps))
    movement, bound = max(abs(x-y) for x, y in zip(v, old)), 3*eps
    assert movement <= bound
    if eps == F(1, 4):
        assert (v, movement, bound) == ((F(2, 3), F(10, 3)), F(2, 3), F(3, 4))
    if eps == 1:
        assert v == (0, 2) and len(set(objectives[0])) == 1
print('PASS: 33 equipment transition laws, all stationary policies; at 1/4 movement 2/3 <= 3/4')
```

**Slow-tail check.** The second fixture compares backward terminal maximization with the exact envelope, evaluates every first-redemption date by an independent backward cash calculation, and cross-checks a randomized rule using forward probability masses and a mixture of first-redemption dates. It verifies finite identities; the argument above proves the limits and rules out geometric drift.

```python
from fractions import Fraction as F

b = F(1, 2)


def candidate(n, c=0):
    return F(4**n, n+1) + c*4**n


def reward(n, redeem):
    return F(4**n, 2*(n+1) if redeem else (n+1)*(n+2))


def terminal_dp(n, horizon, c):
    # Backward optimize the terminal-only payoff with zero paid at exit.
    v = candidate(n+horizon, c)
    for _ in range(horizon):
        v = b*max(F(0), v/2)
    return v


def backward(n, actions, c):
    # Independently evaluate the reward-plus-terminal payoff and cash-only payoff.
    v, cash = candidate(n+len(actions), c), F(0)
    for t, redeem in reversed(tuple(enumerate(actions))):
        v = reward(n+t, redeem) + (0 if redeem else b*v/2)
        cash = reward(n+t, redeem) + (0 if redeem else b*cash/2)
    return cash, v-cash


cases = 0
for n in (0, 2, 7):
    for c in (F(0), F(1, 3), F(2)):
        for h in range(25):
            assert reward(n+h, False) + b*candidate(n+h+1, c)/2 == candidate(n+h, c)
            assert reward(n+h, True) < candidate(n+h, c)
            envelope = F(4**n, n+h+1) + c*4**n
            assert terminal_dp(n, h, c) == envelope
            for first_redeem in range(h+1):
                k = first_redeem  # h denotes no redemption in the window.
                actions = tuple(t == k for t in range(h))
                cash, tail = backward(n, actions, c)
                expected_cash = candidate(n)-F(4**n, n+k+1)
                if k < h:
                    expected_cash += F(4**n, 2*(n+k+1))
                assert cash == expected_cash and 0 <= cash <= candidate(n)
                assert tail == (envelope if k == h else 0)
                if k == h:
                    assert cash+tail == candidate(n, c)
                cases += 1

# Forward mass/transfer accounting for an independent time-varying randomized rule.
n, h, c = 2, 21, F(1, 3)
live, absorbed, cash = F(1), F(0), F(0)
mixture_cash, mixture_tail, first_redeem_mass = F(0), F(0), F(1)
for t in range(h):
    stop = F(1+t % 4, 5)
    cash += b**t*live*(stop*reward(n+t, True)+(1-stop)*reward(n+t, False))
    absorbed += live*(stop+(1-stop)/2)
    live *= (1-stop)/2
    assert live+absorbed == 1
    component, _ = backward(n, tuple(s == t for s in range(h)), c)
    mixture_cash += first_redeem_mass*stop*component
    first_redeem_mass *= 1-stop
component, continuation = backward(n, (False,)*h, c)
mixture_cash += first_redeem_mass*component
mixture_tail = first_redeem_mass*continuation
assert cash == mixture_cash < candidate(n)
assert b**h*live*candidate(n+h, c) == mixture_tail < terminal_dp(n, h, c)
print(f'PASS: {cases} slow-tail policy/candidate comparisons plus randomized mass accounting')
print('Level 0 at N=24: cash =', backward(0, (False,)*24, 0)[0],
      '; terminal =', terminal_dp(0, 24, 0),
      '; terminal with harmonic shift 1/3 =', terminal_dp(0, 24, F(1, 3)))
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
[15] https://github.com/matheconlib/matheconlib/blob/98238dfb0b64417551df18e64bf7e5b4ffe7ebd2/MathEconLib/DynamicProgramming/StochasticBellman.lean
[16] https://github.com/matheconlib/matheconlib/pull/649
[17] https://github.com/matheconlib/matheconlib/pull/768
[18] https://github.com/matheconlib/matheconlib/pull/622
[19] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/f863d141ab0b1c421e2d215a7f0a755fa6d7c60b/research-work/issue-459/REPORT.md
[20] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/195fc8b73b8fdfa1d55d41576e64f927c1a427b5/research-work/validation-bellman/REPORT.md
[21] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/79cc8a2b96a5eb818fb5983ad668cc6277ceb754/research-work/roadmap-stochastic-games/REPORT.md
[23] https://github.com/matheconlib/matheconlib/pull/624
[24] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/8025f071a286f938ffbcad9c0df4ff67a8c6eb66/data/market.json
[25] https://github.com/matheconlib/matheconlib/compare/98238dfb0b64417551df18e64bf7e5b4ffe7ebd2...2f74b4ccac8cf1cb1557054d5030a842ac1ee3a7 — Upstream delta since the earlier audit
[26] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/11d1eaaf6d1087c160a9af91ef2df39334015782/data/market.json — Exact-head market decision on e42150d1
[27] https://github.com/matheconlib/matheconlib/compare/2f74b4ccac8cf1cb1557054d5030a842ac1ee3a7...57fc65def5762a78b5ffb27eb81093167740a659 — Upstream changes since the previous audit
