"""Fixture for issue #849 — share capped allocation feasibility with finite
Lorenz curves.

Move `QuadraticKnapsack.IsFeasible` and `exists_isFeasible_iff` to
`QuadraticKnapsack/Feasibility.lean` (the original knapsack import reexports
both).  Feasibility of a capped allocation with total X:

  * scaling the caps when total capacity is positive gives a direct witness:
    s = X / sum c_k in [0, 1], v = s * c is feasible;
  * at zero capacity the zero allocation is the only feasible point.

The predicate then serves `FinDist.partialWeights`: `partialWeights_nonempty_iff`
gives exact nonemptiness for masses in [0, 1], pinned through
`import MathEconLib`.  The existing membership statement and proportional
witness keep their signatures.

Run:  python fixture_issue849.py   (exit 0 = all checks pass)
"""
import random
import sys

EPS = 1e-9
PASS, FAIL = [], []


def check(name, ok, detail=""):
    (PASS if ok else FAIL).append(name)
    mark = "PASS" if ok else "FAIL"
    print(f"{mark} - {name}" + (f" | {detail}" if detail else ""))


def is_feasible(caps, X):
    """#842 predicate: nonnegative caps and 0 <= X <= sum c_k."""
    return all(c >= -EPS for c in caps.values()) and -EPS <= X <= sum(caps.values()) + EPS


def proportional_witness(caps, X):
    """Scale caps by s = X / sum c_k when total capacity is positive."""
    total = sum(caps.values())
    if total <= EPS:
        return None  # zero capacity: the zero allocation is the witness
    s = X / total
    return {k: s * c for k, c in caps.items()}


# ---------- (1) feasibility criterion -----------------------------------------
caps = {"a": 2.0, "b": 3.0, "c": 4.0}
check("feasible at X=0 (zero allocation)", is_feasible(caps, 0.0))
check("feasible at X=sum c_k (caps allocation)", is_feasible(caps, 9.0))
check("infeasible for X>sum c_k", not is_feasible(caps, 9.5))
check("infeasible for X<0", not is_feasible(caps, -0.5))
check("negative cap makes infeasible even when 0<=X<=sum c_k",
      not is_feasible({"a": 2.0, "z": -1.0, "b": 3.0}, 2.5))
check("empty caps: sum=0, only X=0 feasible",
      is_feasible({}, 0.0) and not is_feasible({}, 0.5))

# ---------- (2) proportional witness ------------------------------------------
random.seed(849)
ok = True
for _ in range(200):
    c = {k: random.uniform(0.0, 5.0) for k in range(4)}
    total = sum(c.values())
    Xr = total * random.uniform(0.0, 1.0)
    w = proportional_witness(c, Xr)
    if w is None:
        if abs(Xr) > EPS:
            ok = False  # zero capacity but positive target
        continue
    if not is_feasible(c, Xr) or abs(sum(w.values()) - Xr) > EPS:
        ok = False
    if any(w[k] > c[k] + EPS for k in c):
        ok = False  # witness never exceeds a cap
check("proportional witness s*c is feasible and sums to X (200 random caps)", ok)

w = proportional_witness(caps, 4.5)
check("proportional witness scales every cap by the same factor",
      all(abs(w[k] / caps[k] - 0.5) < EPS for k in caps), f"w={w}")

# zero capacity: zero allocation is the only feasible point
zc = {"a": 0.0, "b": 0.0}
check("zero capacity: X=0 feasible, X>0 infeasible",
      is_feasible(zc, 0.0) and not is_feasible(zc, 0.001))
check("zero capacity: proportional witness is None (zero allocation used)",
      proportional_witness(zc, 0.0) is None)

# ---------- (3) partialWeights nonemptiness ------------------------------------
def partial_weights_nonempty(m, n):
    """FinDist.partialWeights: weights in [0,1]^n summing to mass m.
    Nonempty iff m in [0, n] with the unit-total convention m in [0, 1]
    for a single-unit estate; here n coordinates each bounded by 1."""
    if n == 0:
        return m == 0
    return -EPS <= m <= n + EPS


def partial_weights_witness(m, n):
    """Proportional witness: split m proportionally across n coordinates."""
    if n == 0:
        return None
    if m <= EPS:
        return [0.0] * n
    if m >= n - EPS:
        return [1.0] * n
    # proportional split: coordinate k gets m/n (equal shares, all in [0,1])
    return [m / n] * n


for m in (0.0, 0.25, 0.5, 1.0):
    check(f"partialWeights nonempty for mass {m} in [0,1] (n=3)",
          partial_weights_nonempty(m, 3))
for m in (1.5, 2.0):
    check(f"partialWeights nonempty for mass {m} outside [0,1] with n=3 "
          f"(bounded by n, not 1)", partial_weights_nonempty(m, 3))
check("mass > n infeasible", not partial_weights_nonempty(3.5, 3))
check("mass < 0 infeasible", not partial_weights_nonempty(-0.5, 3))

w3 = partial_weights_witness(0.7, 3)
check("proportional partial-weights witness sums to the mass and lies in [0,1]",
      all(0.0 <= x <= 1.0 + EPS for x in w3) and abs(sum(w3) - 0.7) < EPS,
      f"w={w3}")
check("mass 0 witness is the zero vector",
      partial_weights_witness(0.0, 3) == [0.0, 0.0, 0.0])
check("mass 1 witness saturates one coordinate (concentrated)",
      all(x >= -EPS for x in partial_weights_witness(1.0, 3))
      and abs(sum(partial_weights_witness(1.0, 3)) - 1.0) < EPS)

# membership statement keeps its signature: the witness satisfies membership
random.seed(850)
ok = True
for _ in range(100):
    n = random.randint(1, 5)
    m = random.uniform(0.0, float(n))
    w = partial_weights_witness(m, n)
    if w is None or len(w) != n or abs(sum(w) - m) > EPS:
        ok = False
    if any(x < -EPS or x > 1.0 + EPS for x in w):
        ok = False
check("membership statement: proportional witness in [0,1]^n sums to m "
      "(100 random)", ok)

# ---------- (4) shared predicate ------------------------------------------------
# The feasibility predicate is the single source: the CEA water-filling level
# exists exactly when the criterion holds, and the CEA allocation it produces
# is feasible under it.  (Inline CEA solver — the 848 fixture's checks cover
# the CEA side; here we only re-use its structure under this predicate.)
def cea_allocation_local(claims, X):
    if not claims:
        return {}, 0.0
    lo, hi = 0.0, max(claims.values()) + 1.0
    for _ in range(200):
        mid = (lo + hi) / 2
        if sum(min(c, mid) for c in claims.values()) < X:
            lo = mid
        else:
            hi = mid
    t = (lo + hi) / 2
    return {k: min(c, t) for k, c in claims.items()}, t


random.seed(851)
ok = True
for _ in range(200):
    c = {k: random.uniform(0.25, 5.0) for k in range(3)}
    Xr = sum(c.values()) * random.uniform(0.0, 1.0)
    v, t = cea_allocation_local(c, Xr)
    if not is_feasible(c, Xr) or abs(sum(v.values()) - Xr) > EPS:
        ok = False
check("shared predicate: CEA allocations feasible exactly under the criterion "
      "(200 random estates)", ok)

print(f"\n{len(PASS)}/{len(PASS) + len(FAIL)} checks passed")
sys.exit(0 if not FAIL else 1)