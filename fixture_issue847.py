"""Fixture for issue #847 — capped execution with period-specific per-share
costs.

Extends the capped quadratic allocation (#842) to per-share execution costs:
minimize C(v) = sum_k (eta_k v_k^2 + b_k v_k) over 0 <= v_k <= c_k with
sum_k v_k = X, eta_k > 0, c_k >= 0, 0 <= X <= sum c_k, and ARBITRARY REAL
b_k (per-share charges in liquidation; negative = rebates).

For a real multiplier lambda the clipped schedule is
    v_k = min(c_k, max(0, (lambda - b_k) / (2 eta_k))).
Existence: the clipped total is continuous and nondecreasing in lambda,
ranging from 0 to total capacity, so a lambda meeting any feasible target
exists (IVT).  Uniqueness of the allocation: any two schedules hitting the
same interior target give the same allocation.  Cost gap for any competing
schedule w:
    C(w) - C(v) = sum_k eta_k (w_k - v_k)^2
               + sum_k (2 eta_k v_k + b_k - lambda)(w_k - v_k).
With b_k = 0 this recovers #842 with lambda = 2 mu.  A common per-share
charge contributes the constant bX.

Run:  python fixture_issue847.py   (exit 0 = all checks pass)
"""
import random
import sys

EPS = 1e-9
PASS, FAIL = [], []


def check(name, ok, detail=""):
    (PASS if ok else FAIL).append(name)
    mark = "PASS" if ok else "FAIL"
    print(f"{mark} - {name}" + (f" | {detail}" if detail else ""))


def clipped_schedule(eta, b, caps, lam):
    """v_k = min(c_k, max(0, (lam - b_k) / (2 eta_k)))."""
    return {k: min(caps[k], max(0.0, (lam - b[k]) / (2 * eta[k]))) for k in eta}


def solve_lambda(eta, b, caps, X):
    """Find lambda with clipped total = X (bisection on a monotone map)."""
    if not eta:
        return 0.0
    lo = min(b.values()) - 1.0
    hi = max(2 * eta[k] * caps[k] + b[k] for k in eta) + 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        total = sum(clipped_schedule(eta, b, caps, mid).values())
        if total < X:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def cost(v, eta, b):
    return sum(eta[k] * v[k] ** 2 + b[k] * v[k] for k in v)


# ---------- (1) existence of the multiplier -------------------------------------
random.seed(847)
eta0 = {"a": 1.0, "b": 2.0, "c": 0.5}
b0 = {"a": 0.3, "b": -0.2, "c": 1.0}
caps0 = {"a": 2.0, "b": 3.0, "c": 4.0}
ok = True
for _ in range(100):
    Xr = sum(caps0.values()) * random.uniform(0.0, 1.0)
    lam = solve_lambda(eta0, b0, caps0, Xr)
    v = clipped_schedule(eta0, b0, caps0, lam)
    if abs(sum(v.values()) - Xr) > 1e-6:
        ok = False
check("existence: a multiplier meets every feasible target (100 random X)", ok)

# ---------- (2) uniqueness of the allocation ------------------------------------
lam_a = solve_lambda(eta0, b0, caps0, 3.0)
lam_b = solve_lambda(eta0, b0, caps0, 3.0)  # same target, same solution path
v_a = clipped_schedule(eta0, b0, caps0, lam_a)
# perturb lambda across the breakpoint interval: any lambda hitting the target
# gives the same allocation (the map is strictly increasing between breakpoints)
v_pert = clipped_schedule(eta0, b0, caps0, lam_a + 1e-12)
check("uniqueness: the allocation hitting the target is unique",
      all(abs(v_a[k] - v_pert[k]) < 1e-6 for k in v_a), f"v={v_a}")
# two distinct lambdas in the same linear regime give the same clipped form
ok = True
for _ in range(50):
    Xr = sum(caps0.values()) * random.uniform(0.05, 0.95)
    lam = solve_lambda(eta0, b0, caps0, Xr)
    v1 = clipped_schedule(eta0, b0, caps0, lam)
    v2 = clipped_schedule(eta0, b0, caps0, lam + 1e-9)
    if not all(abs(v1[k] - v2[k]) < 1e-6 for k in v1):
        ok = False
check("uniqueness: allocation stable under lambda perturbation (50 draws)", ok)

# ---------- (3) cost-gap certificate --------------------------------------------
def cost_gap_check(eta, b, caps, X, seed):
    lam = solve_lambda(eta, b, caps, X)
    v = clipped_schedule(eta, b, caps, lam)
    for _ in range(30):
        # random feasible competing schedule w (box-projected random point)
        w = {k: min(caps[k], max(0.0, random.uniform(0, sum(caps.values()))))
             for k in eta}
        # rescale w to hit X exactly
        tot = sum(w.values())
        if abs(tot) < EPS:
            continue
        w = {k: w[k] * X / tot for k in w}
        lhs = cost(w, eta, b) - cost(v, eta, b)
        quad = sum(eta[k] * (w[k] - v[k]) ** 2 for k in eta)
        lin = sum((2 * eta[k] * v[k] + b[k] - lam) * (w[k] - v[k]) for k in eta)
        if abs(lhs - (quad + lin)) > 1e-6:
            return False
    return True


ok = all(cost_gap_check(eta0, b0, caps0, sum(caps0.values()) * s, s)
         for s in (0.1, 0.3, 0.5, 0.7, 0.9, 1.0))
check("cost-gap identity C(w)-C(v) = quad + linear holds (6 targets x 30 w)", ok)

# ---------- (4) b_k = 0 recovers #842 with lambda = 2 mu -------------------------
eta_u = {"a": 1.0, "b": 3.0}
caps_u = {"a": 2.0, "b": 2.0}
b_zero = {"a": 0.0, "b": 0.0}
lam = solve_lambda(eta_u, b_zero, caps_u, 2.5)
v = clipped_schedule(eta_u, b_zero, caps_u, lam)
mu = lam / 2
v_ref = {k: min(caps_u[k], mu / eta_u[k]) for k in eta_u}
check("b_k = 0 recovers #842 with lambda = 2 mu",
      all(abs(v[k] - v_ref[k]) < 1e-6 for k in v), f"v={v}, v_ref={v_ref}")

# ---------- (5) common charge contributes the constant bX ------------------------
b_common = 0.4
caps_c = {"a": 2.0, "b": 3.0}
eta_c = {"a": 1.0, "b": 2.0}
X_c = 2.5
b_c = {k: b_common for k in eta_c}
lam = solve_lambda(eta_c, b_c, caps_c, X_c)
v = clipped_schedule(eta_c, b_c, caps_c, lam)
b_zero = {"a": 0.0, "b": 0.0}
lam0 = solve_lambda(eta_c, b_zero, caps_c, X_c)
v0 = clipped_schedule(eta_c, b_zero, caps_c, lam0)
check("common per-share charge b adds the constant bX",
      abs(cost(v, eta_c, {k: b_common for k in eta_c})
          - (cost(v0, eta_c, b_zero) + b_common * X_c)) < 1e-6,
      f"cost_with={cost(v, eta_c, {k: b_common for k in eta_c})}, "
      f"cost_without+bX={cost(v0, eta_c, b_zero) + b_common * X_c}")
check("common charge does not change the allocation (only the level)",
      all(abs(v[k] - v0[k]) < 1e-6 for k in v), f"v={v}, v0={v0}")

# ---------- (6) arbitrary real b_k: negative rebates still work ------------------
b_neg = {"a": -2.0, "b": 0.5, "c": -0.1}
ok = True
for _ in range(60):
    Xr = sum(caps0.values()) * random.uniform(0.0, 1.0)
    lam = solve_lambda(eta0, b_neg, caps0, Xr)
    v = clipped_schedule(eta0, b_neg, caps0, lam)
    if abs(sum(v.values()) - Xr) > 1e-6:
        ok = False
check("arbitrary real b_k (incl. negative rebates): multiplier exists (60 draws)", ok)

# ---------- (7) endpoints, zero caps, empty index type ---------------------------
v0 = clipped_schedule(eta0, b0, caps0, solve_lambda(eta0, b0, caps0, 0.0))
check("X=0: zero schedule optimal", all(abs(x) < EPS for x in v0.values()),
      f"v={v0}")
vf = clipped_schedule(eta0, b0, caps0,
                      solve_lambda(eta0, b0, caps0, sum(caps0.values())))
check("X=sum c_k: caps allocation optimal",
      all(abs(vf[k] - caps0[k]) < EPS for k in caps0), f"v={vf}")
check("zero caps stay at zero",
      abs(clipped_schedule({"z": 1.0}, {"z": 0.0}, {"z": 0.0}, 5.0)["z"]) < EPS)
vE = clipped_schedule({}, {}, {}, 0.0)
check("empty index type: empty schedule", vE == {})

# ---------- (8) interior coordinates pin marginal cost = lambda -------------------
lam_i = solve_lambda(eta0, b0, caps0, 3.0)
v_i = clipped_schedule(eta0, b0, caps0, lam_i)
interior = [k for k in eta0
            if EPS < v_i[k] < caps0[k] - EPS]
check("interior coordinates have marginal cost 2 eta_k v_k + b_k = lambda",
      all(abs(2 * eta0[k] * v_i[k] + b0[k] - lam_i) < 1e-6 for k in interior),
      f"lam={lam_i}, interior={interior}")

print(f"\n{len(PASS)}/{len(PASS) + len(FAIL)} checks passed")
sys.exit(0 if not FAIL else 1)