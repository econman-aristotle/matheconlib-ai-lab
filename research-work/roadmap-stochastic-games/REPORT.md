# A continuation value is not an equilibrium certificate

EconSolve task: `roadmap-stochastic-games` · report-only revision · 18 December 2026 (UTC)

**AI-assisted contribution. Verification:** public source and PR-path inspection, the lab report-path validator, and the exact-rational fixture below. The derivations are mathematical prose, not a Lean proof. No independent review or acceptance is claimed for this revision.

## Result and response to review

The published review of `c59d2b3` flagged “the identification of a minimax value with a cross-payoff bound for the same game.”[40]
Here is a direct falsification test: at the old equilibrium continuation, comparing the old table to **itself** gives a signed change of zero, although the level of its minimax value is 2. The crossed inequality below is not an equation for that level and it cannot certify a strategy profile.

The two cash-flow regimes give three different tests:

| Object | What varies | Result |
|---|---|---|
| Fixed-profile check within the old game | The minimizing firm deviates for one date from the incumbent, then both resume it | Firm 0's payoff drops from 2 to $3/2$: an incumbent can pay the equilibrium value and still be exploitable. |
| One-step backup comparison | Change two cash transfers; keep the supplied continuation $(2,0)$ fixed | Value $2\to1$, a change of $-1$. |
| Lifetime equilibrium comparison | Change the same transfers and solve the discounted game again | Value $2\to2/3$, a change of $-4/3$. |

All menus and transition probabilities are held fixed across regimes. The last row has its own Bellman and deviation certificate; the crossed one-step bound does not establish it.

## 1. What is in review, and what is at the pin

The EconSolve brief requires an explicit finite-state game, fixed-profile evaluation, a comparison with static and Bayesian representations, and a reconciliation with current upstream work.[28]
The dated task catalog points to priority 3 and leaves `relatedPulls` empty; the separate dated coordination snapshot already lists the fixed-profile draft #578.[2][15][29]
Issue #254’s December 13 comment says that “#390 doesn't define the value as a function and doesn't bound how much it changes with the payoffs” and explicitly locates the estimate in the contraction follow-up, not in #491.[3]
That same thread separates the finite-history mining example from the discounted zero-sum track; its pathwise block-count argument is a different model and theorem.[3]

| Item | Status and scope checked December 18 |
|---|---|
| #254, #491, #578 | The design and first-slice issues remain open.[3][4] PR #578 is a draft at `c626272c72f73671f0ee3f07d199e91ecc1985b7`; `mixedTransitionRow`, `expect_mixedTransitionRow`, and `finiteExpectedPayoff_eq_discountedContinuation` implement fixed-profile row/payoff identities, not Shapley contraction or history-dependent security. Build and docs checks passed at that head.[7][20] |
| #472, #473, #557, #666 | The finite expectation and mixture identities from #472/#473 are merged and present at the research pin.[5][6][13] #557 is open and ready at `8b0af5f852d7588b8722a6961f35c8ce81cb1eb1`, not a pinned import of `FinDist.productD_pure`.[8][13][34] #666 is a stacked draft at `906c236a6c65d666132df7154c957b1908e3645b`: its own changed path is the continuation test file, where it adds a pure-profile transition-row check and uses the point-mass product law; it does not add a value-change result.[35] |
| Static minimax and saddle comparisons | Merged #390 supplies existence of a finite mixed saddle and equality of the two security expressions on finite nonempty menus. Its `Minimax.lean` blob is identical at the pin and checked main.[9][13][34] Open #435 gives a static zero-sum equilibrium/saddle bridge; its stacked draft #581’s `IsSaddlePointOn.value_eq` compares saddle values **of one function**.[10][11] Open #429 and draft #591 concern compact-action minimax, while draft #592 applies the static same-game comparison to examples.[12][30][31] |
| Adjacent roadmaps | #193 separates sequential competition and timing/refinement; #223 separates dynamic mechanisms and information arrival. Neither is needed for a public-state game without private types.[18][19] The merged single-agent Bellman API is a proof pattern, not a second-player security theorem.[21] |

The research workflow pins MathEconLib at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; current upstream `main` was inspected separately at `13da770af142da1cf6df6700f54a498a6872da29`. Neither tree contains the draft stochastic continuation module or the named point-mass product lemma in `FinDist/Simplex.lean`.[13][34][41]
This is source inspection, not a local build. The distinct downstream addition is a transfer perturbation on fixed action menus and transition rows. The signed one-step comparison and the recomputed lifetime saddle answer different questions; neither reimplements the fixed-profile API. In the lab, this report revises PR #18, the only same-path submission found across open, draft and closed PRs; the register contains no acceptance for it.[42][38]

## 2. Public-state model: contest over a renewable license

There are two firms. Firm 0 maximizes the net transfer and firm 1 receives its negative. This is a toy zero-sum transfer game, not an empirical model of license markets. The states are `Live` and `Closed`, initially `Live`. Both firms observe the current state and past states/actions. At a live date they simultaneously choose from **Challenge/Defer** and **Defend/Concede**, respectively; neither observes the other's current random draw. They receive the transfer, then the public next state is sampled from the action-dependent law below. `Closed` is absorbing, with one null action each and zero cash flow. No types, private signals, or correlation device enter. The objective is the expected unnormalized discounted sum with common factor $\beta=1/2$ and weight one on the current transfer.

| Live: (transfer to firm 0, probability of remaining live) | Defend | Concede |
|---|---:|---:|
| Challenge | $(7/2,\;1/2)$ | $(-1,\;1)$ |
| Defer | $(1,\;0)$ | $(5/2,\;1/2)$ |

A stationary independent strategy draws fresh random actions from its state-specific distribution each date. Let $p$ be the probability of Challenge, $q$ of Defend. Behavioral deviations may instead use the entire public history but cannot observe the other player's current randomization before acting.

## 3. Evaluate a fixed pair, then test deviations

For any finite state space and fixed stationary independent pair $\sigma$, write $\mu_\sigma(a\mid s)=\prod_i\sigma_i(a_i\mid s)$. Set

$$
K_\sigma(s,s')=\sum_a\mu_\sigma(a\mid s)P(s'\mid s,a),\qquad
\bar r_\sigma(s)=\sum_a\mu_\sigma(a\mid s)r(s,a).
$$

Exchanging the finite sums shows that averaging $Q_v(s,a)=r(s,a)+\beta\sum_{s'}P(s'\mid s,a)v(s')$ yields $\bar r_\sigma+\beta K_\sigma v$. This algebraic identity does not need discounting. For actual discounted evaluation, bounded rewards and $0\le\beta<1$ give the uniformly convergent series $V_\sigma=\sum_{t\ge0}\beta^t K_\sigma^t\bar r_\sigma$. It solves $V_\sigma=\bar r_\sigma+\beta K_\sigma V_\sigma$ uniquely: $K_\sigma$ is stochastic, hence nonexpansive in sup norm. Neither a stationary initial law nor irreducibility is assumed.

At $p=q=1/2$, the expected live transfer is $3/2$ and retention is $1/2$, so $V_\sigma(\mathrm{Live})=3/2+V_\sigma(\mathrm{Live})/4=2$ and $V_\sigma(\mathrm{Closed})=0$. The continuation payoffs at that vector give the live matrix

$$
A=\begin{pmatrix}4&0\\1&3\end{pmatrix}.
$$

Against $p=1/2$, Concede once and revert to the incumbent: firm 0 gets $3/2$, not 2. Always conceding lowers its value further to $6/5$. In contrast, $p_A=1/3, q_A=1/2$ equalize the two opposing pure deviations on both sides at value 2. Linearity extends the check to mixed deviations; `Closed` is trivial. Ignoring continuation and solving only the stage transfer matrix instead gives $13/8$.

**What the existing representations preserve.** A `StrategicGame` at each supplied state and continuation vector represents the matrix $Q_v$; `FiniteMixedStrategy`, `finiteExpectedPayoff`, `FinDist.productD`, `finMixture` and `expect` cover independent mixing and finite averaging, not a dynamic law or the recursion that selects $v$.[13][22]
Putting complete policies in a static normal form requires supplying the already-evaluated lifetime payoff. Restricting that normal form to stationary policies restricts deviations, and evaluating only one start does not verify every public history. In `BayesianGame`, a pure strategy maps own type to action, and a finite common prior supplies conditioning on that type; the measurable beliefs API describes opponents’ types given one’s own.[13]
One could use the current public state as a common type in a one-period snapshot (with explicit action menus). That would not make a privately known static type into an endogenous future state or authorize conditioning on future transitions.

**What an equilibrium theorem additionally needs.** For the finite public-state class, the Shapley operator takes the mixed minimax value of each $Q_v(s,\cdot)$.[9][32]
The next section gives the static sensitivity bound; stochastic rows imply $\|Q_v-Q_w\|_\infty\le\beta\|v-w\|_\infty$, so the corresponding value operator is a contraction on the complete finite-dimensional sup-norm space. This gives a unique value fixed point, not unique strategies. Choose an attaining mixed saddle at every state for that fixed point. For every legal public history, the one-date conditional expected transfer plus discounted continuation is bounded above by the current value against the incumbent minimizing strategy, and bounded below against the maximizing strategy. Multiply by $\beta^t$, take expectations and telescope; the bounded terminal term tends to zero. Thus the policies secure the value even against nonanticipating history-dependent deviations, after any legal history. The fixed-profile identity alone does not provide any of these optimizing inequalities. This is not sequential equilibrium for a private-history game.

## 4. Cross-payoff estimate for genuinely different tables

Let $A,B$ be two real payoff tables with the **same finite nonempty menus**. Extend each bilinearly to independent mixed actions, with row maximizing and column minimizing. For $G=A,B$, let $(x_G,y_G)$ be any mixed saddle with value $v_G$; optimal strategies and supports may differ. Put $D=B-A$ on the same menus. Then

$$
D(x_A,y_B)\ \le\ v_B-v_A\ \le\ D(x_B,y_A).
$$

For the lower bound, $A(x_A,y_B)\ge v_A$ by the row security strategy of $A$, and $B(x_A,y_B)\le v_B$ by the column security strategy of $B$. Subtract at **the same crossed pair**. In the other direction $A(x_B,y_A)\le v_A$ and $B(x_B,y_A)\ge v_B$. Each crossed difference is a probability-weighted average of differences in pure cells. Thus, for $m=\min_{ij}D_{ij}$ and $M=\max_{ij}D_{ij}$, $m\le v_B-v_A\le M$, and in particular $|v_B-v_A|\le\max_{ij}|D_{ij}|$. The lower and upper bounds both equal the same signed shift when $D$ is constant. No equality between a crossed payoff and either value is assumed. Attained finite saddles justify the crossing; the coarser signed interval also follows by monotonicity and translation of max–min alone. In library terms, apply the existing finite mixed saddle theorem and `FinDist` expectations; this is not the single-table `value_eq` use case.[5][9][11]

**Example with a support switch.** Keep the transition rows, discount, action sets, and supplied continuation $(2,0)$ fixed. Increase the Defer/Defend transfer by 1 and decrease the Defer/Concede transfer by 2 (firm 1 always receives the negative). Then

$$
B=\begin{pmatrix}4&0\\2&1\end{pmatrix},\qquad
D=\begin{pmatrix}0&0\\1&-2\end{pmatrix}.
$$

The pure pair (Defer, Concede) secures the new backup value 1: the Defer row guarantees at least 1, and Concede caps firm 0's payoff at 1. The signed pure-cell range $[-2,1]$ does not identify the direction. The lower crossed pair uses old $p_A=1/3$ and new $q_B=0$ to give $-4/3$; the upper uses new $p_B=0$ and old $q_A=1/2$ to give $-1/2$. The actual backup change, $-1$, is strictly inside. Using just the old saddle pair gives $D(x_A,y_A)=-1/3$, which is not the new value change and is outside the crossed interval. This compares two **one-step backup** values at a common continuation vector. The next section recomputes the dynamic fixed point rather than assuming it is 1. Neither comparison prices changes in feasible menus or private information.

## 5. Recompute the lifetime game under the new cash transfers

Write $z$ for a trial live-state continuation, with the closed-state continuation fixed at zero. The changed cash transfers are $r'(\text{Defer},\text{Defend})=2$ and $r'(\text{Defer},\text{Concede})=1/2$. Substituting the **unchanged** transition probabilities gives the matrix

$$
Q'_z=\begin{pmatrix}
7/2+z/4 & -1+z/2\\
2 & 1/2+z/4
\end{pmatrix}.
$$

Taking the security value at the old trial $z=2$ gives 1. It does not solve $z=\operatorname{val}(Q'_z)$. To find a lifetime value, try Defer and Concede: their cash stream is worth $(1/2)/(1-1/4)=2/3$ because the license survives each such date with probability $1/2$. Substituting $z=2/3$ gives

$$
Q'_{2/3}=\begin{pmatrix}11/3&-2/3\\2&2/3\end{pmatrix}.
$$

Defer guarantees **at least** $2/3$ against either column; Concede guarantees **at most** $2/3$ against either row. The large Challenge/Defend entry is consistent with both security inequalities. These bounds establish a saddle at the candidate continuation and therefore the value equation. The contraction and public-history telescoping argument in Section 3 then give the unique lifetime value and security against history-dependent deviations. No stage-game Nash assumption is used. In this example the old and new lifetime values differ by $-4/3$; the fact that this equals one endpoint of Section 4's backup interval is numerical coincidence, not the method of proof.

**How far can the pure certificate be used?** Keep the other revised cash transfers fixed and write $c$ for the Defer/Concede transfer. That particular stationary pair must then have live value $z_c=4c/3$. Its row guarantees the candidate exactly when $2\ge z_c$; its column caps the candidate exactly when $-1+z_c/2\le z_c$. Thus the pair secures the lifetime value on the closed interval $c\in[-3/2,3/2]$. At the lower endpoint Challenge ties against Concede; at the upper endpoint Defend ties against Defer. Below the interval Challenge is a profitable one-date deviation; above it Defend is profitable for the minimizing firm. This is a range for this **particular** pure certificate, not an equilibrium classification outside it.

## 6. Reproduce

Copy the following fixture into `check_game.py` and run `python -B check_game.py` with assertions enabled and stdlib only. It solves both static security envelopes independently, then uses those envelopes at each date of finite-horizon backward induction in both cash-flow regimes. It also checks live/closed accounting, the transfer-window boundaries, and the geometric sum for the new pure pair. The local calculations do not check a Lean theorem.[43]

```python
from fractions import Fraction as F
from itertools import product

beta = F(1, 2)
r = ((F(7, 2), F(-1)), (F(1), F(5, 2)))
k = ((F(1, 2), F(1)), (F(0), F(1, 2)))
cells = tuple(product(range(2), repeat=2))
pure = (F(0), F(1))


def table(fn):
    return tuple(tuple(fn(i, j) for j in range(2)) for i in range(2))


def pay(m, p, q):
    return sum((p, 1-p)[i] * (q, 1-q)[j] * m[i][j] for i, j in cells)


def continuation(live, closed=F(0)):
    return table(lambda i, j: r[i][j] + beta * (
        k[i][j] * live + (1-k[i][j]) * closed))


def evaluate(p, q):
    # Propagate survival mass forward; solve the sum independently.
    reward, retention = pay(r, p, q), pay(k, p, q)
    exact = reward / (1 - beta * retention)
    survival, discount, cash = F(1), F(1), F(0)
    for _ in range(12):
        cash += discount * survival * reward
        survival *= retention
        discount *= beta
        assert cash + discount * survival * exact == exact
    assert pay(continuation(exact), p, q) == exact
    return exact


def candidates(f, g):
    h0, h1 = f(F(0))-g(F(0)), f(F(1))-g(F(1))
    if h0 == h1:
        return pure
    z = h0 / (h0-h1)
    return pure + ((z,) if 0 < z < 1 else ())


def prices(m):
    # Compute the two envelopes independently, including ties and pure optima.
    ps = candidates(lambda p: pay(m, p, 0), lambda p: pay(m, p, 1))
    qs = candidates(lambda q: pay(m, 0, q), lambda q: pay(m, 1, q))
    lower, p = max((min(pay(m, z, j) for j in pure), z) for z in ps)
    upper, q = min((max(pay(m, i, z) for i in pure), z) for z in qs)
    assert lower == upper
    return p, q, lower


def cross(a, b, ap, bp):
    p, q, av = ap
    s, t, bv = bp
    d = table(lambda i, j: b[i][j]-a[i][j])
    lo, hi = pay(d, p, t), pay(d, s, q)
    edges = [d[i][j] for i, j in cells]
    assert min(edges) <= lo <= bv-av <= hi <= max(edges)
    return (lo, hi), pay(d, p, q)


a = continuation(F(2))
assert a == ((4, 0), (1, 3))
assert evaluate(F(1, 2), F(1, 2)) == 2
assert pay(a, F(1, 2), 0) == F(3, 2)
assert evaluate(F(1, 2), F(0)) == F(6, 5)
assert prices(r)[2] == F(13, 8)
assert prices(continuation(F(3)))[2] == F(71, 32)
assert prices(continuation(F(3), F(1)))[2] == F(5, 2)
assert prices(continuation(F(1), F(-1)))[2] == F(3, 2)
ap = prices(a)
assert ap == (F(1, 3), F(1, 2), F(2))
assert evaluate(*ap[:2]) == 2

b = ((F(4), F(0)), (F(2), F(1)))
bp = prices(b)
assert bp == (0, 0, 1)
band, old_mix = cross(a, b, ap, bp)
assert band == (F(-4, 3), F(-1, 2))
assert old_mix == F(-1, 3) > band[1]
assert cross(b, a, bp, ap)[0] == (-band[1], -band[0])
assert max(abs(b[i][j]-a[i][j]) for i, j in cells) == 2

# Constant shifts attain both signed bounds, including on tied games below.
for shift in (F(-2), F(3)):
    shifted = table(lambda i, j: a[i][j] + shift)
    assert cross(a, shifted, ap, prices(shifted))[0] == (shift, shift)

# Full pair sweep; excludes neither pure/degenerate nor tied cases.
small = [((i, j), (z, w)) for i, j, z, w in product(map(F, (-1, 0, 1)), repeat=4)]
points = {m: prices(m) for m in small}
count = 0
for g, h in product(small, repeat=2):
    cross(g, h, points[g], points[h])
    count += 1
assert count == 6561
print('Fixed profile value 2; one-shot deviation 3/2; persistent deviation 6/5.')
print('Same continuation: value 2 -> 1; cross interval [-4/3, -1/2]; old-mix change -1/3.')
print(f'PASS: independent exact security envelopes and signed cross bounds on {count:,} ordered table pairs.')

# Change cash transfers only; do not insert the fixed point into the solver.
def revised_stage(c):
    return (r[0], (F(2), c))


def revised_backup(v, c=F(1, 2)):
    cash = revised_stage(c)
    return table(lambda i, j: cash[i][j] + beta*k[i][j]*v)


def backward(reward, terminal, steps):
    x = terminal
    for _ in range(steps):
        m = table(lambda i, j: reward[i][j] + beta*k[i][j]*x)
        x = prices(m)[2]
    return x


# The same table has a level of 2 and a change of 0.
assert ap[2] == 2 and cross(a, a, ap, ap)[0] == (0, 0)
assert revised_backup(F(2)) == b and prices(revised_backup(F(2)))[2] == 1
v = F(2, 3)
m = revised_backup(v)
assert m == ((F(11, 3), F(-2, 3)), (F(2), F(2, 3)))
assert min(m[1]) == max(m[i][1] for i in range(2)) == prices(m)[2] == v
# Independent geometric sum for actually playing Defer and Concede.
assert F(1, 2) / (1 - beta*k[1][1]) == v
assert v - ap[2] == F(-4, 3) and bp[2] - ap[2] == -1

# Use unrestricted finite-horizon minimax, not the candidate regime, at each date.
prefixes = 0
for terminal, n in product((F(0), F(1), F(2)), range(17)):
    for x, cash in ((F(2), r), (v, revised_stage(F(1, 2)))):
        val = backward(cash, terminal, n)
        assert abs(val-x) <= beta**n * abs(terminal-x)
        if cash != r and terminal <= 1:
            assert val == v + (terminal-v)/4**n
        prefixes += 1
assert prefixes == 102

# Verify both weak boundaries and both failures just outside the range.
window = 0
for step in range(-20, 21):
    c = F(step, 10)
    candidate = 4*c/3
    cm = revised_backup(candidate, c)
    pure_secure = min(cm[1]) == max(cm[i][1] for i in range(2)) == candidate
    assert pure_secure == (F(-3, 2) <= c <= F(3, 2))
    if pure_secure:
        assert prices(cm)[2] == candidate
    elif c < F(-3, 2):
        assert cm[0][1] > candidate
    else:
        assert cm[1][0] < candidate
    window += 1
assert window == 41
print('Lifetime equilibrium value 2 -> 2/3 (change -4/3); fixed-continuation backup change -1.')
print(f'PASS: {prefixes} finite-horizon minimax checks and {window} transfer-window checks, including both tie endpoints.')
```

Observed output:

```text
Fixed profile value 2; one-shot deviation 3/2; persistent deviation 6/5.
Same continuation: value 2 -> 1; cross interval [-4/3, -1/2]; old-mix change -1/3.
PASS: independent exact security envelopes and signed cross bounds on 6,561 ordered table pairs.
Lifetime equilibrium value 2 -> 2/3 (change -4/3); fixed-continuation backup change -1.
PASS: 102 finite-horizon minimax checks and 41 transfer-window checks, including both tie endpoints.
```

## Sources

[2] https://github.com/matheconlib/matheconlib/issues/234 — MathEconLib priority index #234
[3] https://github.com/matheconlib/matheconlib/issues/254 — Stochastic/sequential design issue #254 and thread
[4] https://github.com/matheconlib/matheconlib/issues/491 — Continuation-payoff first slice #491
[5] https://github.com/matheconlib/matheconlib/pull/472 — Merged finite-mixture expectation and expectation error bound #472
[6] https://github.com/matheconlib/matheconlib/pull/473 — Merged finite-mixture composition and pure laws #473
[7] https://github.com/matheconlib/matheconlib/pull/578 — Draft stationary mixed-profile continuation #578
[8] https://github.com/matheconlib/matheconlib/pull/557 — Draft dependent point-mass product law #557
[9] https://github.com/matheconlib/matheconlib/pull/390 — Merged finite minimax #390
[10] https://github.com/matheconlib/matheconlib/pull/435 — Static zero-sum equilibrium/saddle equivalence #435
[11] https://github.com/matheconlib/matheconlib/pull/581 — Draft common saddle value #581
[12] https://github.com/matheconlib/matheconlib/pull/592 — Draft static minimax examples refactor #592
[13] https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284 — Immutable MathEconLib source and checker pin
[15] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-tasks.json — Dated EconSolve task catalog at immutable lab revision
[18] https://github.com/matheconlib/matheconlib/issues/193 — Competition roadmap #193
[19] https://github.com/matheconlib/matheconlib/issues/223 — Mechanism-design roadmap #223
[20] https://github.com/matheconlib/matheconlib/actions/runs/48705383090 — Remote #578 pull-request CI on head c626272c
[21] https://github.com/matheconlib/matheconlib/pull/463 — Merged single-agent finite Bellman example #463
[22] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/DESIGN.md — Pinned shared-library design principles
[28] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/research-agents/roadmap-stochastic-games.md — Exact EconSolve agent brief
[29] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-coordination.json — Dated EconSolve coordination snapshot
[30] https://github.com/matheconlib/matheconlib/pull/429 — Open compact minimax #429
[31] https://github.com/matheconlib/matheconlib/pull/591 — Draft compact minimax saddle bridge refactor #591
[32] https://doi.org/10.1073/pnas.39.10.1095 — Shapley (1953), Stochastic Games
[34] https://github.com/matheconlib/matheconlib/tree/13da770af142da1cf6df6700f54a498a6872da29 — Current upstream tree inspected 2026-12-18
[35] https://github.com/matheconlib/matheconlib/pull/666 — Stacked pure-transition and continuation regression
[38] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/18 — Existing downstream research PR and discussion
[40] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/e2507d1b32bc532aec96005d81d52db0e5490c7e/data/market.json — Market review on the exact prior PR #18 head c59d2b3
[41] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/d518d8a930b4fb8ce2111487b05d1731613d963c/.github/workflows/research-artifacts.yml — Current research-check workflow and pinned upstream revision
[42] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/d518d8a930b4fb8ce2111487b05d1731613d963c/catalog/formal-acceptances.json — Current formal acceptance register
[43] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/d518d8a930b4fb8ce2111487b05d1731613d963c/docs/formal-research.md — Current EconSolve research protocol
