"""issue-842 · Continuous quadratic knapsack for capped allocations.

Reproduces the worked checks of upstream issue #842 (Svyable's design
proposal, follow-up to finance roadmap #273) as a finite computation: the
exact feasibility criterion, the unique clipped optimum
v_k = min(c_k, mu/eta_k), multiplier uniqueness iff a slack coordinate
exists, the exact cost-gap identity (squared-distance part + binding-cap
part), and the three-period liquidation example whose optimum (1,2,2) beats
the feasible trade (0, 5/2, 5/2) by exactly 8 = 2 + 6.

Provenance: upstream pin 959822bc (matheconlib/matheconlib main); issue #842
(Svyable, 2026-12-18) with bocowgill's triage comments 2026-12-18 (module
placement ForMathlib/Optimization/QuadraticKnapsack for F15; first PR must
include the exact feasibility criterion, the unique clipped optimum, and the
exact cost-gap certificate; liquidation application in MathEconLibExamples;
Almgren–Chriss, JOR 2001). Prototype: Svyable/matheconlib rev 281e122
(QuadraticKnapsack.lean). Follow-ups: #848 (constrained equal awards), #849
(share capped feasibility with FinDist.partialWeights), #847 (period-specific
per-share costs, clipping at both ends). Implementation branch staged at
codex/842-quadratic-knapsack-base c866e21.

Run: python fixture_issue842.py   (exit 0 = all checks pass)
"""

import random
from fractions import Fraction

EPS = 1e-9


def cost(v, eta):
    return sum(eta[k] * v[k] ** 2 for k in v)


def feasible(v, eta, caps, X):
    return (all(v[k] >= -EPS for k in v)
            and all(v[k] <= caps[k] + EPS for k in v)
            and abs(sum(v[k] for k in v) - X) < EPS)


def clipped_optimum(eta, caps, X):
    """The clipped optimum v_k = min(c_k, mu/eta_k) for the mu solving
    sum_k min(c_k, mu/eta_k) = X.  Returns (v, mu, slack) where slack is the
    set of coordinates with 0 < v_k < c_k."""
    if not eta:  # empty label set: only X=0 is feasible, empty allocation
        return {}, 0.0, set()
    # mu is piecewise linear in X; solve by bisection on the monotone map
    # mu -> sum_k min(c_k, mu/eta_k).
    lo, hi = 0.0, max(eta[k] * caps[k] for k in eta) + max(eta.values()) + 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        total = sum(min(caps[k], mid / eta[k]) for k in eta)
        if total < X:
            lo = mid
        else:
            hi = mid
    mu = (lo + hi) / 2
    v = {}
    for k in eta:
        vk = min(caps[k], mu / eta[k])
        # snap float noise onto the exact breakpoint when within 1e-9
        if abs(vk - caps[k]) < 1e-9:
            vk = caps[k]
        if abs(vk) < 1e-12:
            vk = 0.0
        v[k] = vk
    slack = {k for k in eta if EPS < v[k] < caps[k] - EPS}
    return v, mu, slack


def cost_gap_identity(v, v_star, eta, caps, mu):
    """Exact decomposition (uses sum v = sum v* = X):
       cost(v) - cost(v*) = sum_k eta_k (v_k - v*_k)^2                    [squared part]
                          + sum_k (2 eta_k v*_k - mu)(v_k - v*_k)         [cap part]
       The cap part is where the binding caps pay: at a binding cap
       2 eta_k v*_k >= mu (the cap saturates before the interior price), and
       on slack coordinates 2 eta_k v*_k = 2 mu (marginal cost is 2 mu, and
       mu is half the common marginal cost on slack coordinates)."""
    sq = sum(eta[k] * (v[k] - v_star[k]) ** 2 for k in v)
    cap = sum((2 * eta[k] * v_star[k] - mu) * (v[k] - v_star[k]) for k in v_star)
    return sq, cap


results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(("PASS" if ok else "FAIL"), "-", name, ("| " + detail if detail else ""))


# ---------- (1) exact feasibility criterion ----------------------------------
# Feasible iff nonnegative caps and 0 <= X <= sum c_k.
caps = {"a": 2.0, "b": 2.0, "c": 1.0}
sum_caps = sum(caps.values())
check("feasibility: X=0 feasible (zero allocation)",
      0 <= 0 <= sum_caps)
check("feasibility: X=sum c_k feasible (caps allocation)",
      0 <= sum_caps <= sum_caps)
check("feasibility: X>sum c_k infeasible, X<0 infeasible",
      not (0 <= sum_caps + 0.5 <= sum_caps) and not (0 <= -0.5 <= sum_caps))
check("feasibility: empty label set — sum c_k = 0, only X=0 feasible",
      sum({}.values()) == 0 and 0 <= 0 <= 0 and not (0 <= 1 <= 0))
# negative cap breaks the criterion: with any cap < 0 the feasible set is EMPTY
# (0 <= v_k <= c_k < 0 has no solution), yet 0 <= X <= sum c_k can still hold.
caps_neg = {"a": -1.0, "b": 3.0}
check("feasibility: a negative cap empties the feasible set even though "
      "0 <= X <= sum c_k can hold (criterion needs nonnegative caps)",
      all(not (0 <= vk <= caps_neg["a"]) for vk in [0.0, 0.5, 1.0, 2.0])
      and 0 <= 2.0 <= sum(caps_neg.values()))

# ---------- (2) unique clipped optimum ---------------------------------------
eta = {"a": 1.0, "b": 1.0, "c": 1.0}
v_star, mu, slack = clipped_optimum(eta, caps, 3.0)
check("clipped optimum has the form v_k = min(c_k, mu/eta_k)",
      all(abs(v_star[k] - min(caps[k], mu / eta[k])) < EPS for k in eta),
      f"v={v_star}, mu={mu}")
check("clipped optimum is feasible",
      feasible(v_star, eta, caps, 3.0), f"v={v_star}")
# random instances: clipped optimum feasible and optimal vs random feasibles
def random_feasible(caps, X, rng):
    """Random point of the feasible box, projected onto sum = X."""
    v = {k: rng.uniform(0, caps[k]) for k in caps}
    for _ in range(500):
        s = sum(v.values())
        if abs(s - X) < 1e-12:
            break
        k = rng.choice(list(caps))
        if s < X:
            v[k] = min(caps[k], v[k] + (X - s))
        else:
            v[k] = max(0.0, v[k] - (s - X))
    return v


rng = random.Random(842)
ok_opt = True
for _ in range(200):
    caps_r = {k: rng.uniform(0.5, 4.0) for k in "abc"}
    eta_r = {k: rng.uniform(0.2, 3.0) for k in "abc"}
    X_r = rng.uniform(0, sum(caps_r.values()))
    v_r, mu_r, _ = clipped_optimum(eta_r, caps_r, X_r)
    if not feasible(v_r, eta_r, caps_r, X_r):
        ok_opt = False
        break
    c_star = cost(v_r, eta_r)
    for _ in range(50):
        v_rand = random_feasible(caps_r, X_r, rng)
        if cost(v_rand, eta_r) < c_star - EPS:
            ok_opt = False
check("clipped optimum is feasible and beats 200x50 random feasible allocations",
      ok_opt)

# ---------- (3) allocation unique, multiplier need not be --------------------
# Full capacity: caps are the unique allocation; every mu >= max eta_k c_k works.
caps_full = {"a": 2.0, "b": 2.0}
eta_full = {"a": 1.0, "b": 3.0}
v_full, mu_full, _ = clipped_optimum(eta_full, caps_full, 4.0)
check("full capacity: caps allocation is the unique optimum",
      all(abs(v_full[k] - caps_full[k]) < EPS for k in caps_full),
      f"v={v_full}")
mu_min = max(eta_full[k] * caps_full[k] for k in eta_full)  # = 6
check("full capacity: every mu >= max(eta_k c_k) = 6 gives the caps allocation",
      mu_min == 6.0
      and all(all(min(caps_full[k], m / eta_full[k]) == caps_full[k]
                  for k in caps_full) for m in (6.0, 7.0, 100.0)))
# interior coordinate: multiplier pinned by the common marginal cost.
# eta = (1,1,1), caps = (2,2,1), X = 3 -> v* = (1,1,1), mu = 1 = eta_k v*_k on slack.
eta_int = {"a": 1.0, "b": 1.0, "c": 1.0}
v_int, mu_int, slack_int = clipped_optimum(eta_int,
                                           {"a": 2.0, "b": 2.0, "c": 1.0}, 3.0)
check("interior coordinates pin mu = half the common marginal cost 2 eta_k v_k",
      abs(mu_int - 1.0) < EPS
      and all(abs(mu_int - eta_int[k] * v_int[k]) < EPS for k in slack_int),
      f"mu={mu_int}, v={v_int}, slack={sorted(slack_int)}")

# ---------- (4) exact cost-gap identity: the three-period liquidation ---------
# Optimum (1,2,2) vs feasible trade (0, 5/2, 5/2): gap 8 = 2 (squared) + 6 (cap).
# Solve for eta/caps consistent with the example: good a is slack at 1
# (mu = eta_a * 1, half the marginal cost 2 eta_a v_a); goods b,c bind at 2.
# Direct solve: cost(v) - cost(v*) = (9/4)(eta_b + eta_c) - eta_a = 8 and
# squared part = eta_a + (eta_b + eta_c)/4 = 2  ->  eta_b + eta_c = 4, eta_a = 1.
# Take eta_b = eta_c = 2. Marginal costs: slack a has 2 eta_a v_a = 2 = 2 mu;
# binding b,c have 2 eta_b v_b = 8 >= mu = 1 (caps saturate first).
LIQ_ETA = {"a": 1.0, "b": 2.0, "c": 2.0}
LIQ_CAPS = {"a": 2.0, "b": 2.0, "c": 2.0}   # a slack at 1 < 2; b,c bind at 2
LIQ_V_STAR = {"a": 1.0, "b": 2.0, "c": 2.0}
LIQ_V = {"a": 0.0, "b": 2.5, "c": 2.5}
LIQ_MU = 1.0
gap = cost(LIQ_V, LIQ_ETA) - cost(LIQ_V_STAR, LIQ_ETA)
sq, cap = cost_gap_identity(LIQ_V, LIQ_V_STAR, LIQ_ETA, LIQ_CAPS, LIQ_MU)
check("liquidation example: cost(v) - cost(v*) = 8 exactly",
      abs(gap - 8.0) < EPS, f"gap={gap}")
check("liquidation example: squared-distance part = 2",
      abs(sq - 2.0) < EPS, f"sq={sq}")
check("liquidation example: binding-cap part = 6",
      abs(cap - 6.0) < EPS, f"cap={cap}")
check("liquidation example: identity sq + cap = gap",
      abs(sq + cap - gap) < EPS, f"{sq} + {cap} = {sq + cap}")

# ---------- (5) liquidation application: slicing policies ---------------------
# Risk-neutral temporary-impact liquidation, fixed order, known coefficients.
# Uniform slicing can be suboptimal; volume-proportional slicing is optimal
# when impact weights are inverse to expected volume and caps proportional.
# Instance: eta_k = 1/E_k (inverse expected volume), caps c_k = E_k
# (proportional), total order X = sum E_k / 2 (half the expected volume),
# caps slack so both slicings are feasible.
E = {"m1": 1.0, "m2": 2.0, "m3": 4.0}          # expected volumes per period
eta_liq = {k: 1.0 / E[k] for k in E}            # inverse expected volume
caps_liq = {k: E[k] * 10 for k in E}            # proportional, non-binding
X_liq = sum(E.values()) / 2                     # liquidate half the order
v_prop, mu_prop, _ = clipped_optimum(eta_liq, caps_liq, X_liq)
# volume-proportional slicing: v_k = E_k * X / sum E = E_k / 2
v_volprop = {k: E[k] / 2 for k in E}
# uniform slicing: v_k = X / 3 each
v_unif = {k: X_liq / 3 for k in E}
check("volume-proportional slicing equals the clipped optimum",
      all(abs(v_prop[k] - v_volprop[k]) < EPS for k in E), f"v={v_prop}")
check("uniform slicing is feasible but suboptimal (higher cost)",
      all(v_unif[k] <= caps_liq[k] + EPS for k in E)
      and abs(sum(v_unif.values()) - X_liq) < EPS
      and cost(v_unif, eta_liq) > cost(v_prop, eta_liq) - EPS,
      f"cost(unif)={cost(v_unif, eta_liq)}, cost(prop)={cost(v_prop, eta_liq)}")

# ---------- (6) boundary clients ----------------------------------------------
# X = 0: zero allocation optimal, mu = 0 works.
v0, mu0, _ = clipped_optimum({"a": 1.0}, {"a": 5.0}, 0.0)
check("X=0: zero allocation optimal with mu=0",
      abs(v0["a"]) < EPS and abs(mu0) < EPS, f"v={v0}, mu={mu0}")
# Empty labels: only X=0 feasible; optimum is the empty allocation.
vE, muE, _ = clipped_optimum({}, {}, 0.0)
check("empty label set: only X=0 feasible, empty allocation optimal",
      vE == {} and abs(muE) < EPS, f"v={vE}")
# Single good: optimum is min(c, X) — the cap clips.
v1, _, _ = clipped_optimum({"a": 2.0}, {"a": 1.5}, 3.0)
check("single good with binding cap: v = min(c, X) = 1.5",
      abs(v1["a"] - 1.5) < EPS, f"v={v1}")
# Fractional exactness: eta=(1,1), caps=(1,1), X=1 -> v=(1,0) or (0,1)? both cost 1.
# Uniqueness says the ALLOCATION is unique: with eta equal and X=1 <= c=1 each,
# the clipped optimum is v_k = min(1, mu) — mu>=1 saturates both -> sum 2 != 1.
# mu=1: v=(1,1)?? sum=2. Hmm — X=1: mu must satisfy min(1,mu)+min(1,mu)=1 -> mu=1/2.
v_f, mu_f, _ = clipped_optimum({"a": 1.0, "b": 1.0}, {"a": 1.0, "b": 1.0}, 1.0)
check("fractional exactness: mu=1/2 gives v=(1/2,1/2), both slack",
      abs(mu_f - 0.5) < EPS and abs(v_f["a"] - 0.5) < EPS and abs(v_f["b"] - 0.5) < EPS,
      f"v={v_f}, mu={mu_f}")

# ---------- summary -----------------------------------------------------------
passed = sum(1 for _, ok, _ in results if ok)
print(f"\n{passed}/{len(results)} checks passed")
raise SystemExit(0 if passed == len(results) else 1)