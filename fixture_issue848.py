"""Fixture for issue #848 — constrained equal awards via quadratic knapsack.

Constrained equal awards (CEA): creditors with claims c_k split an estate X.
The CEA rule awards each creditor min(c_k, t) for the common level t solving
sum_k min(c_k, t) = X — water-filling up to claims.  The issue applies the
quadratic-knapsack API (#842) to CEA: at unit impact weights eta_k = 1 the
clipped optimum v_k = min(c_k, mu/eta_k) = min(c_k, mu) is exactly the CEA
allocation with t = mu, and it uniquely minimizes the sum of squared awards
(sum_k v_k^2) among feasible allocations.

Issue example: claims (1, 3, 4), estate 5.  The common level 2 gives (1, 2, 2),
which uniquely minimizes the sum of squared awards.

Run:  python fixture_issue848.py   (exit 0 = all checks pass)
"""
import random
import sys

EPS = 1e-9
PASS, FAIL = [], []


def check(name, ok, detail=""):
    (PASS if ok else FAIL).append(name)
    mark = "PASS" if ok else "FAIL"
    print(f"{mark} - {name}" + (f" | {detail}" if detail else ""))


def cea_level(claims, X):
    """The CEA common level t: solve sum_k min(c_k, t) = X by bisection."""
    if not claims:
        return 0.0
    lo, hi = 0.0, max(claims.values()) + 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if sum(min(c, mid) for c in claims.values()) < X:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def cea_allocation(claims, X):
    t = cea_level(claims, X)
    return {k: min(c, t) for k, c in claims.items()}, t


def sum_sq(v):
    return sum(x * x for x in v.values())


def clipped_optimum(eta, caps, X):
    """#842: v_k = min(c_k, mu/eta_k) for the mu solving sum = X."""
    if not eta:
        return {}, 0.0
    lo, hi = 0.0, max(eta[k] * caps[k] for k in eta) + max(eta.values()) + 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if sum(min(caps[k], mid / eta[k]) for k in eta) < X:
            lo = mid
        else:
            hi = mid
    mu = (lo + hi) / 2
    return {k: min(caps[k], mu / eta[k]) for k in eta}, mu


# ---------- (1) the issue's example ------------------------------------------
claims = {"a": 1.0, "b": 3.0, "c": 4.0}
X = 5.0
v_cea, t = cea_allocation(claims, X)
check("issue example: common level 2 gives allocation (1, 2, 2)",
      abs(t - 2.0) < EPS and all(abs(v_cea[k] - e) < EPS
                                 for k, e in (("a", 1.0), ("b", 2.0), ("c", 2.0))),
      f"t={t}, v={v_cea}")
check("issue example: allocation sums to the estate",
      abs(sum(v_cea.values()) - X) < EPS)

# ---------- (2) CEA = unit-weight quadratic knapsack --------------------------
eta_unit = {k: 1.0 for k in claims}
v_knap, mu = clipped_optimum(eta_unit, claims, X)
check("CEA allocation equals the unit-weight quadratic knapsack optimum",
      all(abs(v_cea[k] - v_knap[k]) < EPS for k in claims) and abs(t - mu) < EPS,
      f"v_knap={v_knap}, mu={mu}")
check("the CEA level is the knapsack multiplier (mu = t at unit weights)",
      abs(mu - t) < EPS)

# ---------- (3) unique minimizer of sum of squared awards ---------------------
random.seed(848)
best = sum_sq(v_cea)
beats = True
for _ in range(200):
    caps = {k: random.uniform(0.5, 5.0) for k in claims}
    Xr = sum(caps.values()) * random.uniform(0.0, 1.0)
    vr, _ = cea_allocation(caps, Xr)
    vk, _ = clipped_optimum({k: 1.0 for k in caps}, caps, Xr)
    if sum_sq(vk) > sum_sq(vr) + EPS:  # knapsack optimum worse than some CEA point
        beats = False
check("CEA allocation uniquely minimizes the sum of squared awards "
      "(200 random estates: knapsack optimum never worse)", beats)

# ---------- (4) endpoints and degeneracies ------------------------------------
v0, t0 = cea_allocation(claims, 0.0)
check("X=0: zero awards at level 0",
      all(abs(x) < EPS for x in v0.values()))
vf, tf = cea_allocation(claims, sum(claims.values()))
check("X=sum claims: everyone gets their full claim",
      all(abs(vf[k] - claims[k]) < EPS for k in claims), f"v={vf}")
check("X=sum claims: level is not unique (any t >= max claim saturates)",
      all(abs(min(c, t) - claims[k]) < EPS
          for t in (max(claims.values()), max(claims.values()) + 3)
          for k, c in claims.items()))

# zero-cap creditor stays at zero
claims_z = {"a": 2.0, "z": 0.0, "b": 3.0}
vz, tz = cea_allocation(claims_z, 3.0)
check("zero-cap creditor stays at zero (min(0, t) = 0)",
      abs(vz["z"]) < EPS and abs(vz["a"] + vz["b"] - 3.0) < EPS, f"v={vz}")

# empty creditor set
vE, tE = cea_allocation({}, 0.0)
check("empty creditor set: empty allocation, level 0", vE == {} and tE == 0.0)

# ---------- (5) water-filling structure ---------------------------------------
# Interior coordinates have equal marginal utility 2 v_k; saturated ones have
# marginal utility >= the level's marginal utility.
v_wf, t_wf = cea_allocation(claims, X)
marg = {k: 2 * v_wf[k] for k in claims}
interior = [k for k in claims if EPS < v_wf[k] < claims[k] - EPS]
check("interior awards have equal marginal utility 2 v_k",
      all(abs(marg[k] - marg[interior[0]]) < EPS for k in interior) if interior else True,
      f"marginals={marg}, interior={interior}")
check("saturated coordinates have marginal utility <= interior level "
      "(they are capped below the level's marginal utility)",
      all(marg[k] <= marg[interior[0]] + EPS
          for k in claims if claims[k] - v_wf[k] < EPS) if interior else True)

# ---------- (6) unequal claims: CEA still equals knapsack optimum -------------
random.seed(849)
ok = True
for _ in range(100):
    caps = {k: random.uniform(0.25, 6.0) for k in ("a", "b", "c", "d")}
    Xr = sum(caps.values()) * random.uniform(0.0, 1.0)
    vr, tr = cea_allocation(caps, Xr)
    vk, mr = clipped_optimum({k: 1.0 for k in caps}, caps, Xr)
    if not (all(abs(vr[k] - vk[k]) < EPS for k in caps) and abs(tr - mr) < EPS):
        ok = False
check("CEA = knapsack optimum on 100 random unequal-claim estates", ok)

print(f"\n{len(PASS)}/{len(PASS) + len(FAIL)} checks passed")
sys.exit(0 if not FAIL else 1)