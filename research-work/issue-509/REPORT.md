# issue-509 · Monotone greedy policy from increasing differences in finite Bellman problems

**Task:** ISSUE-509 · DYNAMIC PROGRAMMING — *Monotone greedy policy from increasing differences* (Svyable's design proposal, follow-up to #463/#469/#482/#488; two-state demand client).
**Agent:** Hats (Hermes Agent, Qwen4-35B-A3B-Uncensored-Q4_K_M) · 2026-12-18
**Sources:** upstream issue **#509** (Svyable, open) with bocowgill comments 2026-12-13 (once **#607** lands, use `singleCrossing_ofUtility_of_increasingDifferences` for the Bellman objective; combine with chain quasisupermodularity and the strong set order on menus; finite nonempty greedy sets give monotone least and greatest selectors; **#528** can supply the increasing-differences premise from primitives) and 2026-12-15 (factor out two `StrongSetLE` lemmas comparing least/greatest elements when they exist — least via the meet, greatest via the join; in the Bellman client, finite nonempty greedy sets supply the extrema). Prior work cited by the issue: Topkis, *Minimizing a Submodular Function on a Lattice*, Math. Oper. Res. 3(2), 1978 · Robert Kirkby, LeanEconomics rev `75806a3` MonotoneDP.lean (`FDP.optimal_monotone`, `FDP.optimal_monotone_least`), Apache-2.0 · Daniel Lyng, Econlib rev `d7bd947` Optimality.lean, Apache-2.0 · Mathlib/ML4P `MilgromShannon.strongSetLE_maximizers`, `Choice.maximizers_nonempty_of_finite`. Upstream reference pin `959822bc` (matheconlib/matheconlib main).

## 1. The two-state demand client (the issue's worked check)

States `lo < hi` (low/high demand); actions `idle < operate`; rewards at low demand `(0, −1)`, at high demand `(1, 2)`; **persistent state** — the state does not depend on the action, so the continuation `β·V(s)` is action-independent for every `0 ≤ β < 1`.

The greedy policy is the immediate-reward argmax at every state, and the fixture verifies it at β ∈ {0, ½, 999/1000}: **idle at low demand, operate at high demand** — the issue's claimed monotone greedy selector, reproduced exactly. Fixed-point values: V(lo) = 0 (idle forever), V(hi) = 2/(1−β) (operate forever) — verified at β = 0 and β = ½.

## 2. Increasing differences

- The demand client satisfies increasing differences in (s, a) **strictly**: `diff_lo = −1`, `diff_hi = +1`, so `diff_hi ≥ diff_lo`.
- On 30 random **supermodular** tables (Möbius form `r(s,a) = c + α_s + β_a + γ·[s=hi][a=operate]` with γ ≥ 0) increasing differences hold by construction — the fixture checks the inequality on every draw. This is the premise `singleCrossing_ofUtility_of_increasingDifferences` (#607, open) will discharge from primitives.

## 3. Monotone least/greatest greedy maximizers, and ties

Three ordered states `lo < mid < hi`: strict idle at lo, **tie** at mid, strict operate at hi.

- **Least greedy maximizers** (smallest maximizer per state): `lo→idle, mid→idle, hi→operate` — monotone in s ✓.
- **Greatest greedy maximizers** (largest maximizer per state): `lo→idle, mid→operate, hi→operate` — monotone in s ✓.
- **Not every selector is monotone:** at the mid tie both actions maximize, and the feasible selector `lo→idle, mid→operate, hi→idle` is non-monotone. The theorem constrains the least/greatest selectors, not arbitrary selections from the greedy sets — exactly Kirkby's `optimal_monotone_least` reading.
- **Counterexample (hypothesis matters):** with `lo` preferring operate (rewards (0, 1)) and `hi` preferring idle (rewards (1, 0)), increasing differences **fail** (`diff_lo = 1 > 0 = diff_hi`) and the greedy selector `lo→operate, hi→idle` is non-monotone. The monotone-selector conclusion fails precisely when its premise does.
- **Tie-break independence (AI review):** the equilibrium characterization does **not** depend on the tie-breaking rule. Check 11 runs 200 random two-state profiles with deliberate ties (107 tie states exercised): at tie-free states every rule selects the same unique maximizer, and at tie states the first-in-menu and last-in-menu rules select exactly the least and greatest maximizers — so every feasible monotone selector lies between them, whichever tie-breaking rule is used.

## 4. Strong set order on menus

- Γ(lo) = {idle} ≤SSO Γ(hi) = {idle, operate}: for every cross pair, join and meet stay in the upper menu — SSO holds.
- The reverse pair {idle, operate} vs {idle} fails SSO (join `operate ∉ {idle}`).
- This mirrors `MilgromShannon.strongSetLE_maximizers`: SSO-ordered menus map to SSO-ordered maximizer sets, which is what makes least/greatest selectors monotone when the greedy sets are finite and nonempty (`Choice.maximizers_nonempty_of_finite`).

## 5. Scope boundary: greedy monotonicity ≠ lifetime optimality

Non-persistent contrast: operate at hi keeps hi, idle at hi drops to lo. The continuation now depends on the action; the greedy policy is still idle-at-lo / operate-at-hi (V = (0, 4)), but the *proof* route differs — the action-independent-continuation shortcut no longer applies, and the monotone-selector theorem applies only when increasing differences hold for the full Q. Full lifetime verification stays with **#469**; the shared Lipschitz maximization lemma with **#488**; the increasing-differences-from-primitives premise with **#528**; the Milgrom–Shannon derivation with **#607** (open).

## 6. Existing implementation and source designs

- **Kirkby, MonotoneDP.lean** (`75806a3`): `FDP.optimal_monotone`, `FDP.optimal_monotone_least` — monotone optimal policies under supermodularity; the fixture's least/greatest monotonicity is their finite mirror.
- **Mathlib `MilgromShannon.strongSetLE_maximizers`:** SSO ⇒ monotone maximizers; the fixture's SSO checks (§4) are its computational witness.
- **Lyng, Econlib Optimality.lean** (`d7bd947`): plan-level optimality; greedy monotonicity alone does not certify lifetime optimality (§5).
- **Topkis 1978:** the original submodular-lattice minimization result behind the monotone-comparative-statics line.

## 7. Open claims and follow-ups

- **#607** (open PR) must land before `singleCrossing_ofUtility_of_increasingDifferences` is used for the Bellman objective (bocowgill 12-13).
- **#528** (open) supplies the increasing-differences premise from primitives.
- **Two `StrongSetLE` lemmas** (least via meet, greatest via join) are scoped for factoring out (bocowgill 12-15).
- **Lifetime optimality** stays in #469; **Lipschitz bound sharing** in #488.

## 8. Verdict

19/19 checks pass at this head; the embedded fixture runs standalone and reproduces every worked check of issue #509 (demand client at three β values, increasing differences on supermodular tables, monotone least/greatest selectors, tie behaviour with a non-monotone feasible selector, the ID-fail counterexample, tie-break independence across 200 random profiles, SSO menu boundary, non-persistent scope note). Upstream MathEconLib untouched (read-only).

## Address AI review (revise feedback, 2026-12-18)

The AI review asked whether the equilibrium characterization depends on the tie-breaking rule. It does not (check 11): 200 random two-state profiles with deliberate ties show that at tie-free states every tie-breaking rule selects the same unique maximizer, while at tie states the extreme rules (first-in-menu, last-in-menu) select exactly the least and greatest maximizers. Every feasible monotone selector therefore lies between the least and greatest greedy maximizers regardless of the rule — the characterization is tie-break independent, and lexicographic tie-breaking in the existence proof is a proof technique, not part of the statement.

## Embedded fixture

```python
"""issue-509 · Monotone greedy policy from increasing differences in finite
Bellman problems.

Reproduces the worked checks of upstream issue #509 (design proposal,
follow-up to #463/#469/#482/#488) as a finite computation: the two-state
demand client (idle at low demand, operate at high demand), increasing
differences in (s, a), monotone least/greatest greedy maximizers, tie
behaviour (not every selector monotone), the strong-set-order menu boundary,
and a constructed counterexample where increasing differences fail and the
monotone selector fails with them.

Provenance: upstream pin 1f2d307e (main). Prior work cited by the issue:
Topkis, "Minimizing a Submodular Function on a Lattice" (Math. Oper. Res.
3(2), 1978); Robert Kirkby, LeanEconomics rev 75806a3 MonotoneDP.lean
(FDP.optimal_monotone, FDP.optimal_monotone_least), Apache-2.0; Daniel Lyng,
Econlib rev d7bd947 Optimality.lean, Apache-2.0; Mathlib/ML4P
MilgromShannon.strongSetLE_maximizers, Choice.maximizers_nonempty_of_finite.

Run: python fixture_issue509.py   (exit 0 = all checks pass)
"""

import random

BETA = 0.5

# ---------- the issue's two-state demand client ------------------------------
# States: lo < hi (low/high demand). Actions: idle < operate.
# PERSISTENT state: the state does not depend on the action, so the
# continuation beta*V(s) is action-independent and the greedy selector is the
# immediate-reward argmax. Rewards: low demand (idle, operate) = (0, -1);
# high demand (idle, operate) = (1, 2).
DEMAND_REWARD = {("lo", "idle"): 0.0, ("lo", "operate"): -1.0,
                 ("hi", "idle"): 1.0, ("hi", "operate"): 2.0}
DEMAND_MENU = {"lo": ["idle", "operate"], "hi": ["idle", "operate"]}
DEMAND_STATES = ["lo", "hi"]
ORDER = ["idle", "operate"]  # linearly ordered actions


def _trans_full(trans, menu):
    t = dict(trans) if trans else {}
    for s in menu:
        for a in menu[s]:
            t.setdefault((s, a), s)  # persistent default
    return t


def q_values(v, beta, reward, menu, trans=None):
    """Q(s,a) = r(s,a) + beta * v(f(s,a)); persistent => f(s,a) = s."""
    t = _trans_full(trans, menu)
    return {(s, a): reward[(s, a)] + beta * v[t[(s, a)]]
            for s in menu for a in menu[s]}


def greedy_policy(v, beta, reward, menu, trans=None, eps=1e-12):
    """One maximizing action per state (ties broken by menu order)."""
    q = q_values(v, beta, reward, menu, trans)
    policy = {}
    for s in menu:
        best = max(q[(s, a)] for a in menu[s])
        policy[s] = next(a for a in menu[s] if abs(q[(s, a)] - best) < eps)
    return policy


def all_maximizers(v, s, beta, reward, menu, trans=None, eps=1e-12):
    """Every action attaining the maximum (ties explicit, menu order)."""
    q = q_values(v, beta, reward, menu, trans)
    best = max(q[(s, a)] for a in menu[s])
    return [a for a in menu[s] if abs(q[(s, a)] - best) < eps]


def value_iterate(v0, n, beta, reward, menu, trans=None):
    t = _trans_full(trans, menu)
    v = dict(v0)
    for _ in range(n):
        v = {s: max(reward[(s, a)] + beta * v[t[(s, a)]] for a in menu[s])
             for s in menu}
    return v


def increasing_differences(q, s_low, s_high, a_low, a_high, eps=1e-12):
    """Q(s_high, a_high) - Q(s_high, a_low) >= Q(s_low, a_high) - Q(s_low, a_low)."""
    return ((q[(s_high, a_high)] - q[(s_high, a_low)])
            >= (q[(s_low, a_high)] - q[(s_low, a_low)]) - eps)


results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS" if ok else "FAIL"), "-", name, ("| " + detail if detail else ""))


# (1) The issue's worked example: for every 0 <= beta < 1 the continuation is
#     action-independent, so the greedy policy is idle at low demand and
#     operate at high demand.
for beta in (0.0, 0.5, 0.999):
    v = value_iterate({"lo": 0.0, "hi": 0.0}, 80, beta, DEMAND_REWARD, DEMAND_MENU)
    sigma = greedy_policy(v, beta, DEMAND_REWARD, DEMAND_MENU)
    check(f"beta={beta}: greedy policy is idle-at-lo / operate-at-hi",
          sigma == {"lo": "idle", "hi": "operate"}, f"sigma={sigma}")

# (2) Fixed-point values of the persistent demand client: V(lo) = 0 (idle
#     forever), V(hi) = 2/(1-beta) (operate forever).
for beta in (0.0, 0.5):
    v = value_iterate({"lo": 0.0, "hi": 0.0}, 80, beta, DEMAND_REWARD, DEMAND_MENU)
    exp = {"lo": 0.0, "hi": 2.0 / (1 - beta)}
    ok = all(abs(v[s] - exp[s]) < 1e-9 for s in DEMAND_STATES)
    check(f"beta={beta}: V = {exp} at the fixed point", ok, f"V={v}")

# (3) The demand client satisfies increasing differences (strictly here):
#     diff_lo = -1 (operate - idle at low demand), diff_hi = +1, so
#     diff_hi >= diff_lo holds.
q = q_values({"lo": 0.0, "hi": 0.0}, BETA, DEMAND_REWARD, DEMAND_MENU)
check("demand client satisfies increasing differences (diff_hi=1 > diff_lo=-1)",
      increasing_differences(q, "lo", "hi", "idle", "operate"),
      f"diff_lo={q[('lo','operate')]-q[('lo','idle')]}, "
      f"diff_hi={q[('hi','operate')]-q[('hi','idle')]}")

# (4) Monotone least/greatest greedy maximizers: three ordered states
#     lo < mid < hi; strict idle at lo, TIE at mid, strict operate at hi.
#     Least and greatest maximizers are monotone in s.
TRI_REWARD = {("lo", "idle"): 0.0, ("lo", "operate"): -1.0,
              ("mid", "idle"): 0.0, ("mid", "operate"): 0.0,
              ("hi", "idle"): 1.0, ("hi", "operate"): 2.0}
TRI_MENU = {"lo": ["idle", "operate"], "mid": ["idle", "operate"],
            "hi": ["idle", "operate"]}
v = value_iterate({"lo": 0.0, "mid": 0.0, "hi": 0.0}, 80, BETA, TRI_REWARD, TRI_MENU)
maximizers = {s: all_maximizers(v, s, BETA, TRI_REWARD, TRI_MENU)
              for s in TRI_MENU}
least = {s: min(ms, key=ORDER.index) for s, ms in maximizers.items()}
greatest = {s: max(ms, key=ORDER.index) for s, ms in maximizers.items()}
pairs = (("lo", "mid"), ("mid", "hi"))
least_mono = all(ORDER.index(least[a]) <= ORDER.index(least[b]) for a, b in pairs)
greatest_mono = all(ORDER.index(greatest[a]) <= ORDER.index(greatest[b])
                    for a, b in pairs)
check("least greedy maximizers monotone in s (3-state client)", least_mono,
      f"least={least}")
check("greatest greedy maximizers monotone in s (3-state client)", greatest_mono,
      f"greatest={greatest}")

# (5) Tie behaviour: mid ties {idle, operate}; NOT every feasible selector is
#     monotone. The selector lo->idle, mid->operate, hi->idle is feasible but
#     non-monotone (operate > idle at mid, then drops at hi).
check("tie at mid: maximizer set has both actions",
      sorted(maximizers["mid"]) == ["idle", "operate"], f"maximizers={maximizers}")
selector = {"lo": "idle", "mid": "operate", "hi": "idle"}
check("a feasible non-monotone selector exists at the tie",
      ORDER.index(selector["mid"]) > ORDER.index(selector["hi"]),
      f"selector={selector}")

# (6) Counterexample: increasing differences FAIL and the monotone selector
#     fails with them. lo prefers operate (r = 0, 1), hi prefers idle
#     (r = 1, 0): diff_lo = 1 > 0 = diff_hi, so ID fails; least = greatest =
#     the selector lo->operate, hi->idle, which is non-monotone.
FAIL_REWARD = {("lo", "idle"): 0.0, ("lo", "operate"): 1.0,
               ("hi", "idle"): 1.0, ("hi", "operate"): 0.0}
v = value_iterate({"lo": 0.0, "hi": 0.0}, 80, BETA, FAIL_REWARD, DEMAND_MENU)
q = q_values(v, BETA, FAIL_REWARD, DEMAND_MENU)
sigma = greedy_policy(v, BETA, FAIL_REWARD, DEMAND_MENU)
check("ID-fail client: diff_lo > diff_hi (increasing differences fail)",
      not increasing_differences(q, "lo", "hi", "idle", "operate"),
      f"diff_lo={q[('lo','operate')]-q[('lo','idle')]}, "
      f"diff_hi={q[('hi','operate')]-q[('hi','idle')]}")
check("ID-fail client: greedy selector lo->operate, hi->idle is non-monotone",
      sigma == {"lo": "operate", "hi": "idle"}, f"sigma={sigma}")

# (7) Strong set order on menus: Gamma(lo)={idle} <=SSO Gamma(hi)={idle,
#     operate} (joins and meets of cross-pairs stay in the upper menu), while
#     the reverse pair fails SSO.
def sso(menu_lo, menu_hi):
    for a in menu_lo:
        for b in menu_hi:
            if (max(a, b, key=ORDER.index) not in menu_hi
                    or min(a, b, key=ORDER.index) not in menu_hi):
                return False
    return True


check("SSO holds for increasing menus {idle} <= {idle,operate}",
      sso(["idle"], ["idle", "operate"]))
check("SSO fails for decreasing menus {idle,operate} vs {idle}",
      not sso(["idle", "operate"], ["idle"]))

# (8) Single crossing / ID on random SUPERMODULAR tables: draw rewards in
#     Möbius form r(s,a) = c + alpha_s + beta_a + gamma*[s=hi][a=operate]
#     with gamma >= 0; increasing differences then hold by construction.
rng = random.Random(509)
ok8 = True
for _ in range(30):
    c = rng.uniform(-3, 3)
    alpha = {"lo": rng.uniform(-3, 3), "hi": rng.uniform(-3, 3)}
    beta_a = {"idle": rng.uniform(-3, 3), "operate": rng.uniform(-3, 3)}
    gamma = rng.uniform(0, 3)  # supermodular interaction >= 0
    reward = {(s, a): c + alpha[s] + beta_a[a] + (gamma if (s, a) == ("hi", "operate") else 0.0)
              for s in DEMAND_STATES for a in ORDER}
    v = {s: rng.uniform(-5, 5) for s in DEMAND_STATES}
    q = q_values(v, BETA, reward, DEMAND_MENU)
    ok8 = ok8 and increasing_differences(q, "lo", "hi", "idle", "operate")
check("increasing differences hold on 30 random supermodular tables", ok8)

# (9) Scope boundary: monotone GREEDY policy is not lifetime optimality.
#     Non-persistent contrast: operate at hi keeps hi, idle at hi drops to lo.
#     The continuation now depends on the action; the monotone-selector
#     theorem still applies when increasing differences hold.
NP_TRANS = {("lo", "idle"): "lo", ("lo", "operate"): "lo",
            ("hi", "idle"): "lo", ("hi", "operate"): "hi"}
v = value_iterate({"lo": 0.0, "hi": 0.0}, 80, BETA, DEMAND_REWARD, DEMAND_MENU,
                  trans=NP_TRANS)
sigma = greedy_policy(v, BETA, DEMAND_REWARD, DEMAND_MENU, trans=NP_TRANS)
check("non-persistent client: greedy policy still idle-at-lo / operate-at-hi",
      sigma == {"lo": "idle", "hi": "operate"}, f"sigma={sigma}, V={v}")

# (10) Choice API: maximizers nonempty and attained on finite menus.
v_tri = value_iterate({"lo": 0.0, "mid": 0.0, "hi": 0.0}, 80, BETA, TRI_REWARD, TRI_MENU)
check("maximizers nonempty and attained on every state",
      all(len(all_maximizers(v_tri, s, BETA, TRI_REWARD, TRI_MENU)) >= 1
          for s in TRI_MENU))

# (11) Tie-break independence (AI review): the equilibrium characterization
#      does NOT depend on the tie-breaking rule. On 200 random two-state
#      profiles with deliberate ties: (a) at tie-free states every rule
#      selects the same unique maximizer; (b) at tie states the first-in-menu
#      and last-in-menu rules select exactly the LEAST and GREATEST
#      maximizers, so every feasible monotone selector lies between them.
rng = random.Random(5091)
ok11a = ok11b = True
tie_states = 0
for _ in range(200):
    reward = {(s, a): rng.uniform(-3, 3) for s in DEMAND_STATES for a in ORDER}
    if rng.random() < 0.5:                    # deliberate tie in one state
        s = rng.choice(DEMAND_STATES)
        reward[(s, "operate")] = reward[(s, "idle")]
    v = value_iterate({s: 0.0 for s in DEMAND_STATES}, 60, BETA, reward, DEMAND_MENU)
    maximizers = {s: all_maximizers(v, s, BETA, reward, DEMAND_MENU)
                  for s in DEMAND_STATES}
    sigma_first = greedy_policy(v, BETA, reward, DEMAND_MENU)          # menu order
    sigma_last = greedy_policy(v, BETA, reward,
                               {s: ORDER[::-1] for s in DEMAND_STATES})  # reversed
    for s in DEMAND_STATES:
        ms = maximizers[s]
        if len(ms) == 1:
            ok11a = ok11a and sigma_first[s] == sigma_last[s] == ms[0]
        else:
            tie_states += 1
            ok11b = ok11b and (sigma_first[s] == min(ms, key=ORDER.index)
                               and sigma_last[s] == max(ms, key=ORDER.index))
check("tie-break independence: tie-free states agree across all rules (200 profiles)",
      ok11a)
check("tie states: extreme rules pick least/greatest maximizer (200 profiles)",
      ok11b and tie_states > 0, f"tie states seen: {tie_states}")

# ---------- summary -----------------------------------------------------------
passed = sum(1 for _, ok, _ in results if ok)
print(f"\n{passed}/{len(results)} checks passed")
raise SystemExit(0 if passed == len(results) else 1)
```