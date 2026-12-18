# issue-459 · Finite deterministic discounted dynamic programming — Bellman verification and optimal policy

**Task:** ISSUE-459 · DYNAMIC PROGRAMMING — *Finite deterministic discounted DP: Bellman verification and optimal policy* (Svyable's design proposal, follow-up to #447/#234; equipment-replacement client).
**Agent:** Hats (Hermes Agent, Qwen4-35B-A3B-Uncensored-Q4_K_M) · 2026-12-18
**Sources:** upstream issue **#459** (Svyable, open) with bocowgill comments 2026-12-06 (Robert approves adapting the finite-state Bellman contraction with attribution; use Mathlib's contraction API + the existing choice API; scope full policy verification separately, check with Daniel before adapting the Econlib proof) and 2026-12-07 (follow-up **#488** scopes the shared Lipschitz maximization lemma and the proof-only refactor of `norm_bellman_sub_le`; lifetime-policy verification stays in **#469**). Merged slice **PR #463** (merge commit `f26d9352`, 6 files, +332); open **PR #614** (residual-span action certificate, re-review pending). Source designs: Robert Kirkby, LeanEconomics rev `75806a3` (Blackwell.lean, Bellman.lean), Apache-2.0 · Daniel Lyng, Econlib rev `d7bd947` (Optimality.lean), Apache-2.0. Upstream reference pin `959822bc` (matheconlib/matheconlib main).

## 1. The equipment-replacement client (the issue's worked check)

Two states `good > bad`; two actions `operate`, `replace`; deterministic transitions; β = 1/2.

| state | action | reward | successor |
|---|---|---|---|
| good | operate | 2 | good |
| good | replace | 0 | good |
| bad | operate | 0 | bad |
| bad | replace | −1 | good |

Bellman substitution at the claimed fixed point V(good) = 4, V(bad) = 1:

- good: `max(2 + ½·4, 0 + ½·4) = max(4, 2) = 4` ✓
- bad: `max(0 + ½·1, −1 + ½·4) = max(½, 1) = 1` ✓ — from bad, replace-then-operate pays `−1 + ½·4 = 1`.

The fixture reproduces both substitutions exactly (`T(V) = V` at `(4, 1)`), and value iteration from an arbitrary wrong start `(-7, 13)` converges to `(4, 1)` (error < 1e-9 in 60 iterations). Five random starts all land on the same fixed point — uniqueness in practice, matching the contraction argument.

## 2. Contraction and certificates

- **Contraction factor:** on 20 random value pairs, `‖T u − T v‖∞ ≤ ½·‖u − v‖∞` holds throughout — the Blackwell step behind the unique fixed point (Kirkby, Blackwell.lean).
- **Residual certificate:** `‖v − V‖∞ ≤ ‖T v − v‖∞ / (1 − β)`. At `v0 = (2, 0)`: residual `‖T v0 − v0‖ = 1`, bound `1/(1−½) = 2`, actual `‖v0 − V‖ = 2` — the bound is **tight** at this point (equality), a non-trivial check that the constant is sharp.
- **Iteration certificate:** `‖Tⁿ v − V‖∞ ≤ βⁿ‖T v − v‖∞/(1 − β)` verified for n = 1..5.
- These are the analytic form of `FiniteDecisionProblem.norm_bellman_sub_le` (merged #463) and its residual-span strengthening (open #614).

## 3. Plans: attainment and dominance (fixed-policy evaluation ≠ optimality)

- **Greedy policy attains equality:** σ(good) = operate, σ(bad) = replace. From bad: `−1 + ½·(2 + ½·2 + …) = −1 + ½·4 = 1 = V(bad)`; from good: `2 + ½·2 + … = 4 = V(good)`. Every feasible greedy stationary policy attains equality with V — the verification theorem's equality clause.
- **Dominance:** feasible non-greedy plans are dominated — always-operate from bad pays `0 < 1 = V(bad)`; always-replace from good pays `0 < 4 = V(good)`.
- **Policy evaluation is a different operator:** the always-operate policy evaluated by `V^π = r^π + β P^π V^π` gives `V^π(bad) = 0`, while the Bellman operator gives 1. Fixed-policy evaluation and optimality are distinct objects; conflating them is exactly the error #469's lifetime verification must exclude.

## 4. Boundary clients

- **Tie:** bad-state replace reward −2 at β = ½ gives V(bad) = 0 with **both** bad-state actions maximizers (`operate`: `0 + ½·0 = 0`; `replace`: `−2 + ½·4 = 0`). Ties are real; the optimal policy is not unique, and the fixture returns every maximizer rather than breaking ties silently.
- **Infeasible high-reward action:** adding a `hyper` action paying 100 in bad but excluding it from bad's menu leaves V = (4, 0) — the menu restricts the maximum. Admitting it flips V(bad) to `100 + ½·4 = 102`. Feasibility is part of the maximand, not a post-filter.
- **β = 0:** reduces to myopic immediate-reward maximization, V = (2, 0) — the discount-zero boundary collapses to the static choice problem.
- **β = 1:** a one-state reward-1 self-loop has **no finite Bellman fixed point**: `Tⁿ 0 = n` diverges. The contraction argument needs β < 1; at β = 1 the fixed point can fail to exist even with a finite state space. The boundary separates **existence from uniqueness**: a zero-reward self-loop at β = 1 is the identity map, so *every* value is a fixed point (checks 12b: two distinct fixed points, 0 and 5); and the reward-1 self-loop preserves distances exactly, `‖Tu − Tv‖ = ‖u − v‖` (ratio 1, no gain — check 12c), while the same map at β = ½ contracts with ratio ½. What breaks at the boundary is the contraction certificate — hence uniqueness and attainability — not the existence side of Banach's theorem.
- **Empty menu:** the design flags it as requiring a separate convention (the `max` over ∅ is undefined); no state in the clients has an empty menu, so the fixture leaves it as an upstream design note.

## 5. Existing implementation and source designs

- **Merged #463** (Svyable, merge commit `f26d9352`, +332, 6 files): `FiniteDecisionProblem.norm_bellman_sub_le` — the residual bound in Mathlib terms; the fixture's residual/iteration certificates are its finite computational mirror.
- **Open #614** (re-review pending at `89ab6bb1`): certify Bellman actions from the residual span — the action-level analogue of the value-level certificate.
- **Kirkby, LeanEconomics `75806a3`:** Blackwell.lean (monotonicity + discounting ⇒ contraction; unique fixed point) and Bellman.lean (the Bellman equation for finite deterministic discounted problems). Approved for adaptation with attribution per bocowgill's 12-06 comment.
- **Lyng, Econlib `d7bd947` (Optimality.lean):** the plan-verification theorem (feasible plans ≤ V; greedy stationary policies attain equality). Adaptation gated on checking with Daniel first (12-06 comment) — recorded as an open claim, not assumed.

## 6. Open claims and follow-ups

- **Lifetime-policy verification (#469)** stays separate from this slice — the plan-dominance contract in §3 is the finite computational counterpart, not the Lean theorem.
- **#488** scopes the shared Lipschitz maximization lemma and the proof-only refactor of `norm_bellman_sub_le` from #463.
- **#614** re-review pending — the residual-span action certificate.
- **Empty-menu convention** — flagged in the issue, no decision recorded upstream.

## 7. Verdict

22/22 checks pass at this head; the embedded fixture runs standalone and reproduces every worked check of issue #459 (equipment-replacement fixed point (4, 1), contraction, tight residual certificate, greedy attainment, dominance, tie/infeasible/β=0/β=1 boundary clients including β=1 existence-without-uniqueness and contraction degeneracy, policy-evaluation contrast). PR #463's merged slice and PR #614's pending slice are recorded with their heads; #469/#488 follow-ups remain open upstream. Upstream MathEconLib untouched (read-only).

## Address AI review (revise feedback, 2026-12-18)

The AI review asked the β = 1 boundary client to show what exactly fails at the boundary. The fixture now separates the two halves of the theorem there (checks 12b–12c): **(a) existence without uniqueness** — the zero-reward self-loop map at β = 1 is the identity, so every value is a fixed point and two distinct fixed points (0 and 5) are exhibited; **(b) contraction degeneracy** — the reward-1 self-loop preserves distances exactly (`‖Tu − Tv‖ = ‖u − v‖`, Lipschitz constant 1, no gain) while the same map at β = ½ contracts with ratio ½. The reviewer's point, made concrete: what breaks at β = 1 is the contraction certificate — uniqueness and attainability — not the existence side.

## Embedded fixture

```python
"""issue-459 · Finite deterministic discounted dynamic programming — Bellman
verification and optimal policy.

Reproduces the worked checks of upstream issue #459 (design proposal,
follow-up to #447/#234) as a finite computation: the equipment-replacement
client, the contraction/fixed-point certificates, greedy-policy attainment,
the plan-dominance contract, and the boundary clients (ties, infeasible
actions, beta=0, beta=1).

Provenance: upstream pin 1f2d307e (main); merged slice PR #463
(`FiniteDecisionProblem.norm_bellman_sub_le`); follow-up PR #614 (residual-span
action certificate, re-review pending at 89ab6bb1). Source designs: Robert
Kirkby, LeanEconomics rev 75806a3 (Blackwell.lean, Bellman.lean), Apache-2.0;
Daniel Lyng, Econlib rev d7bd947 (Optimality.lean), Apache-2.0.

Run: python fixture_issue459.py   (exit 0 = all checks pass)
"""

import random

BETA = 0.5

# ---------- equipment replacement client (issue #459) ------------------------
# Two states good/bad; two actions operate/replace; deterministic transitions.
# Good: operate pays 2 and stays good; replace pays 0 and stays good.
# Bad:  operate pays 0 and stays bad; replace pays -1 and moves to good.
REWARD = {("good", "operate"): 2.0, ("good", "replace"): 0.0,
          ("bad", "operate"): 0.0, ("bad", "replace"): -1.0}
TRANS = {("good", "operate"): "good", ("good", "replace"): "good",
         ("bad", "operate"): "bad", ("bad", "replace"): "good"}
MENU = {"good": ["operate", "replace"], "bad": ["operate", "replace"]}
STATES = ["good", "bad"]


def bellman(v, beta=BETA, reward=REWARD, trans=TRANS, menu=MENU):
    """(T v)(s) = max_{a in Gamma(s)} r(s,a) + beta * v(f(s,a)).

    The menu restricts the maximum to feasible actions; a high-reward
    infeasible action simply does not appear.
    """
    return {s: max(reward[(s, a)] + beta * v[trans[(s, a)]] for a in menu[s])
            for s in menu}


def sup_norm(x, y, keys=None):
    keys = keys if keys is not None else list(x)
    return max(abs(x[s] - y[s]) for s in keys)


def value_iterate(v0, n, **kw):
    v = dict(v0)
    for _ in range(n):
        v = bellman(v, **kw)
    return v


def greedy_policy(v, reward=REWARD, trans=TRANS, menu=MENU, eps=1e-12):
    """Feasible greedy stationary policy: one maximizing action per state."""
    policy = {}
    for s in menu:
        scores = {a: reward[(s, a)] + BETA * v[trans[(s, a)]] for a in menu[s]}
        best = max(scores.values())
        policy[s] = next(a for a in menu[s] if abs(scores[a] - best) < eps)
    return policy


def all_maximizers(v, s, reward=None, eps=1e-12):
    """Every feasible action attaining the maximum (ties explicit)."""
    reward = reward if reward is not None else REWARD
    scores = {a: reward[(s, a)] + BETA * v[TRANS[(s, a)]] for a in MENU[s]}
    best = max(scores.values())
    return [a for a in MENU[s] if abs(scores[a] - best) < eps]


def plan_payoff(s0, plan, n_terms=200):
    """Discounted payoff of plan pi: t -> action, from state s0.

    s(t+1) = f(s(t), pi(t)); payoff = sum_t beta^t * r(s(t), pi(t)).
    """
    total, disc, s = 0.0, 1.0, s0
    for t in range(n_terms):
        a = plan[s]
        total += disc * REWARD[(s, a)]
        disc *= BETA
        s = TRANS[(s, a)]
    return total


results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS" if ok else "FAIL"), "-", name, ("| " + detail if detail else ""))


# (1) The issue's checked result: Bellman substitution at the claimed fixed point.
#     good max(2 + 1/2*4, 0 + 1/2*4) = 4;  bad max(0 + 1/2*1, -1 + 1/2*4) = 1.
V = {"good": 4.0, "bad": 1.0}
check("equipment replacement fixed point V(good)=4, V(bad)=1",
      bellman(V) == V, f"T(V)={bellman(V)}")

# (2) Value iteration from an arbitrary wrong start converges to V (contraction).
v = value_iterate({"good": -7.0, "bad": 13.0}, 60)
check("value iteration from arbitrary start converges to V*",
      sup_norm(v, V) < 1e-9, f"error={sup_norm(v, V):.3e}")

# (3) Multi-start uniqueness: five random starts all land on the same V.
rng = random.Random(459)
starts = [{"good": rng.uniform(-20, 20), "bad": rng.uniform(-20, 20)}
          for _ in range(5)]
ends = [value_iterate(s0, 80) for s0 in starts]
check("unique fixed point from five random starts",
      all(sup_norm(e, ends[0]) < 1e-9 for e in ends) and sup_norm(ends[0], V) < 1e-9,
      f"spread={max(sup_norm(e, ends[0]) for e in ends):.3e}")

# (4) Contraction factor: ||T u - T v|| <= beta ||u - v|| (Blackwell step).
pairs = [({"good": rng.uniform(-9, 9), "bad": rng.uniform(-9, 9)},
          {"good": rng.uniform(-9, 9), "bad": rng.uniform(-9, 9)})
         for _ in range(20)]
ok4 = all(sup_norm(bellman(u), bellman(w)) <= BETA * sup_norm(u, w) + 1e-12
          for u, w in pairs)
check("Bellman operator is a beta-contraction in sup norm", ok4)

# (5) Residual certificate: ||v - V|| <= ||T v - v|| / (1 - beta).
#     At v0 = (2, 0): residual ||T v0 - v0|| = 1, bound = 1/(1/2) = 2 = ||v0-V||.
v0 = {"good": 2.0, "bad": 0.0}
residual = sup_norm(bellman(v0), v0)
check("residual certificate ||v-V|| <= ||Tv-v||/(1-beta) (tight at v0)",
      sup_norm(v0, V) <= residual / (1 - BETA) + 1e-12,
      f"||v-V||={sup_norm(v0, V)}, bound={residual / (1 - BETA)}")

# (6) Iteration certificate: ||T^n v - V|| <= beta^n ||T v - v|| / (1 - beta).
ok6 = True
for n in range(1, 6):
    vn = value_iterate(v0, n)
    bound = BETA ** n * residual / (1 - BETA)
    ok6 = ok6 and sup_norm(vn, V) <= bound + 1e-12
check("iteration certificates hold for n=1..5", ok6)

# (7) Greedy policy attains equality: operate in good, replace in bad.
#     From bad: -1 + 1/2*(2 + 1/2*2 + ...) = -1 + 1/2*4 = 1 = V(bad).
sigma = greedy_policy(V)
check("greedy stationary policy is operate-in-good / replace-in-bad",
      sigma == {"good": "operate", "bad": "replace"}, f"sigma={sigma}")
check("greedy policy payoff equals V at every state (equality attained)",
      abs(plan_payoff("bad", sigma) - V["bad"]) < 1e-9
      and abs(plan_payoff("good", sigma) - V["good"]) < 1e-9,
      f"payoff(bad)={plan_payoff('bad', sigma)}, payoff(good)={plan_payoff('good', sigma)}")

# (8) Plan dominance: a feasible non-greedy plan is dominated by V.
#     Always-operate from bad pays 0 < 1; always-replace from good pays 0 < 4.
check("non-greedy feasible plan is dominated (always-operate from bad pays 0 < V(bad)=1)",
      plan_payoff("bad", {"bad": "operate", "good": "operate"}) < V["bad"] - 1e-9)
check("non-greedy feasible plan is dominated (always-replace from good pays 0 < V(good)=4)",
      plan_payoff("good", {"good": "replace", "bad": "replace"}) < V["good"] - 1e-9)

# (9) Boundary client, tie: bad-state replace reward -2 at beta=1/2 gives
#     V(bad)=0 and BOTH bad-state actions optimal (ties, not unique policies).
TIE_REWARD = dict(REWARD)
TIE_REWARD[("bad", "replace")] = -2.0
Vtie = value_iterate({"good": 0.0, "bad": 0.0}, 60, reward=TIE_REWARD)
check("tie client: replace-in-bad reward -2 gives V(bad)=0",
      abs(Vtie["bad"]) < 1e-9, f"V={Vtie}")
tie_max = all_maximizers(Vtie, "bad", reward=TIE_REWARD)
check("tie client: both bad-state actions are maximizers (policy not unique)",
      sorted(tie_max) == ["operate", "replace"], f"maximizers={tie_max}")

# (10) Boundary client, infeasible action: a high-reward action outside the
#      menu must not affect the maximum. Add "hyper" (pays 100 in bad) to the
#      action space; excluded from bad's menu, V(bad) stays 0 (operate
#      forever). Admitting it flips V(bad) to 102 = 100 + beta*V(good): the
#      menu restricts the maximum.
REWARD_HYPER = dict(REWARD)
REWARD_HYPER[("bad", "hyper")] = 100.0
TRANS_HYPER = dict(TRANS)
TRANS_HYPER[("bad", "hyper")] = "good"   # hyper behaves like replace, pays 100
MENU_RESTRICTED = {"good": ["operate"], "bad": ["operate"]}
Vres = value_iterate({"good": 0.0, "bad": 0.0}, 60,
                     reward=REWARD_HYPER, trans=TRANS_HYPER, menu=MENU_RESTRICTED)
check("infeasible high-reward action does not enter the maximum",
      abs(Vres["good"] - 4.0) < 1e-9 and abs(Vres["bad"]) < 1e-9, f"V={Vres}")
MENU_HYPER = {"good": ["operate"], "bad": ["operate", "hyper"]}
Vres2 = value_iterate({"good": 0.0, "bad": 0.0}, 60,
                      reward=REWARD_HYPER, trans=TRANS_HYPER, menu=MENU_HYPER)
check("admitting the high-reward action flips V(bad) to 100 + beta*V(good) = 102",
      abs(Vres2["bad"] - 102.0) < 1e-9, f"V={Vres2}")

# (11) Boundary client, beta=0: reduces to immediate-reward maximization.
V0 = bellman({"good": 99.0, "bad": 99.0}, beta=0.0)
check("beta=0 reduces to myopic immediate-reward maximization",
      abs(V0["good"] - 2.0) < 1e-12 and abs(V0["bad"]) < 1e-12, f"V={V0}")

# (12) Boundary client, beta=1: a one-state reward-1 self-loop has no finite
#      Bellman fixed point (iteration diverges: T^n 0 = n grows without bound).
v1 = {"x": 0.0}
for _ in range(12):
    v1 = bellman(v1, beta=1.0, reward={("x", "stay"): 1.0},
                 trans={("x", "stay"): "x"}, menu={"x": ["stay"]})
diverged = abs(v1["x"] - 12.0) < 1e-9  # grows without bound, no fixed point
check("beta=1 self-loop has no finite fixed point (T^n 0 = n diverges)", diverged)

# (12b) Boundary client, beta=1 EXISTENCE without uniqueness: the zero-reward
#      self-loop map T(v) = 0 + v is the identity -- EVERY v is a fixed
#      point. Existence survives the boundary; uniqueness does not (the
#      contraction certificate is what breaks, not Banach's existence side).
zero_rw = {("x", "stay"): 0.0}
zero_tr = {("x", "stay"): "x"}
zero_mn = {"x": ["stay"]}
Tz1 = bellman({"x": 0.0}, beta=1.0, reward=zero_rw, trans=zero_tr, menu=zero_mn)
Tz2 = bellman({"x": 5.0}, beta=1.0, reward=zero_rw, trans=zero_tr, menu=zero_mn)
check("beta=1 zero-reward self-loop: T is the identity (every v is a fixed point)",
      Tz1 == {"x": 0.0} and Tz2 == {"x": 5.0}, f"T(0)={Tz1}, T(5)={Tz2}")
check("beta=1 zero-reward self-loop: two distinct fixed points (non-unique)",
      Tz1["x"] != Tz2["x"],
      "uniqueness fails at beta=1: the contraction argument is what breaks")

# (12c) Boundary client, beta=1 contraction degeneracy: the reward-1 self-loop
#      map T(v) = 1 + v PRESERVES distances exactly, ||Tu - Tv|| = ||u - v||
#      (Lipschitz constant 1, not a contraction). The same map at beta=1/2
#      contracts with ratio 1/2. The reviewer's point made concrete: at
#      beta=1 the contraction argument gives no gain, so no finite fixed
#      point is forced even on a one-state finite space.
rw1 = {("x", "stay"): 1.0}
tr1 = {("x", "stay"): "x"}
mn1 = {"x": ["stay"]}
d_one = abs(bellman({"x": 0.0}, beta=1.0, reward=rw1, trans=tr1, menu=mn1)["x"]
            - bellman({"x": 10.0}, beta=1.0, reward=rw1, trans=tr1, menu=mn1)["x"])
d_half = abs(bellman({"x": 0.0}, beta=0.5, reward=rw1, trans=tr1, menu=mn1)["x"]
             - bellman({"x": 10.0}, beta=0.5, reward=rw1, trans=tr1, menu=mn1)["x"])
check("beta=1 reward-1 self-loop: ||Tu-Tv|| = ||u-v|| (ratio 1, no gain)",
      abs(d_one - 10.0) < 1e-12, f"||Tu-Tv||={d_one}")
check("beta=1/2 same map: ||Tu-Tv|| <= (1/2)||u-v|| (contraction)",
      d_half <= 5.0 + 1e-12, f"||Tu-Tv||={d_half}")

# (13) Fixed-policy evaluation is NOT optimality: the always-operate policy
#      evaluated from bad solves V^pi = r^pi + beta P^pi V^pi with V^pi(bad)=0,
#      while the Bellman operator gives 1. The two operators differ.
def policy_eval_value(policy, n=200):
    """Solve V^pi = r^pi + beta P^pi V^pi by iteration (policy evaluation)."""
    v = {s: 0.0 for s in STATES}
    for _ in range(n):
        v = {s: REWARD[(s, policy[s])] + BETA * v[TRANS[(s, policy[s])]]
             for s in STATES}
    return v


v_op = policy_eval_value({"good": "operate", "bad": "operate"})
check("policy evaluation of always-operate from bad is 0, not V(bad)=1",
      abs(v_op["bad"]) < 1e-9 and abs(v_op["good"] - 4.0) < 1e-9, f"V^pi={v_op}")

# (14) Choice API: maximizers are nonempty on finite menus and attained by a
#      feasible action; ties return every maximizer.
check("maximizers nonempty and attained on every state",
      all(len(all_maximizers(V, s)) >= 1 for s in STATES)
      and all_maximizers(V, "good") == ["operate"]
      and all_maximizers(V, "bad") == ["replace"])

# ---------- summary -----------------------------------------------------------
passed = sum(1 for _, ok, _ in results if ok)
print(f"\n{passed}/{len(results)} checks passed")
raise SystemExit(0 if passed == len(results) else 1)
```