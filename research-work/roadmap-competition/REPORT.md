# roadmap-competition: test the proposed shared architecture for competition models

**Status: not submitted.** `Proof.lean` compiles against the pinned revision; its axioms are only `propext`, `Classical.choice` and `Quot.sound`.

- **Source revision:** `matheconlib/matheconlib` @ `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, committed 2026-12-11, toolchain `leanprover/lean4:v4.36.0`
- **Upstream status read:** 2026-12-14
- **Artifacts:** `REPORT.md`, `Proof.lean` (exports `EconSolveResearch.result`); the exact rational checks are in the appendix as `check_deviation.py`

## Question investigated

Issue #193 proposes an additive aggregative layer, `A(s) = ∑ⱼ hⱼ(sⱼ)` with `uᵢ(s) = vᵢ(sᵢ, A(s))`. It also proposes one shared deviation formula:

`A(s[i ← a]) = hᵢ(a) + ∑_{j≠i} hⱼ(sⱼ)`

This report asks four things:

1. Does the formula hold for a Cournot deviation and for a public-good or price-setting deviation?
2. Which primitives and payoff evaluations are really shared?
3. What is already in review?
4. What is the smallest distinct question left?

## 1. Recomputing the aggregate after one deviation

| Model | Contribution `hᵢ` | Reduced payoff `vᵢ(sᵢ, A)` | Aggregate after `i` deviates to `x` | Equilibrium payoff gap |
|---|---|---|---|---|
| Linear Cournot (`Cournot.Linear`) | `id` | `q(a − bQ − k)` | `x + (n−1)s*` at the symmetric profile | `b(x − s*)²` |
| Public good (#193, milestone 5) | `id` | `X − x²` | `x + X₋ᵢ` | `(x − ½)²`, whatever the opponents do |
| Linear differentiated Bertrand | `id` | `(p−c)(α − (β+γ)p + γP)` | `x + P₋ᵢ` | `β(x − p*)²` |
| Logit Bertrand (#193, milestone 6) | `exp((αᵢ−p)/μ)` | `(p−c)·hᵢ(p)/(H₀ + A)` | `hᵢ(x) + A₋ᵢ` | (not computed; not a closed form) |

**The formula holds in all four models.** `check_deviation.py` (appendix) checks it in exact rational arithmetic for Cournot with n ∈ {1, 2, 3, 5}, the public-goods benchmark and linear Bertrand with n = 3. It checks the logit case in floating point, with relative error 2.2e-16. The script also checks #193's duopoly benchmark: profit 1/9, and profit `1/9 − (q − 1/3)²` against a rival at 1/3.

It also checks the regression #193 asks for. If the price is held fixed at its equilibrium level, the Cournot "gap" becomes `b·s*(s* − x)`. That differs from the true gap and makes every `x > s*` look profitable. The aggregate must be recomputed after the deviation.

## 2. What is actually shared

**Shared, and already in the library.** The deviation formula is `Finset.sum_update_univ` in `MathEconLib/ForMathlib/FinsetUpdate.lean`. It is stated without subtraction over any `AddCommMonoid`, which is the form #193 asks for. With nonlinear `hᵢ` it needs one extra rewrite, `Function.apply_update`. It is used in:

- `Auction/AllPurchase/LinearScarcity.lean:215`
- `Auction/AllPurchase/RevenueDecomposition.lean:412`
- PR #386 (open), through a private wrapper `sum_apply_update` that restates it with subtraction and needs `ℝ`.

**Not shared, but duplicated.** `Cournot/Linear.lean`, in `symmetric_payoff_gap`, proves the same aggregate update again by hand in about 15 lines (`htotal`). That proof goes through `Finset.sum_erase_add` and a cast `Nat.cast_sub` for `n − 1`. This is the one place where the Cournot core does not use the shared primitive.

**Not shared: the payoff evaluation.** After the aggregate is recomputed, each model's equilibrium argument differs:

- **Cournot:** own quantity multiplies the aggregate (`q·Q`). The gap comes from completing a square jointly in `(x, Q)` with the stationarity equation, so the opponents' total matters.
- **Public good:** the opponents' total enters additively and cancels, so the gap does not depend on opponents (dominant strategy). The shared formula does no work in the equilibrium argument.
- **Linear Bertrand:** fits the aggregative form, but `vᵢ` has to carry `−(β+γ)p` to offset the `γP` term. Own price is double-counted inside the aggregate. The representation is exact but not the natural one.
- **Logit Bertrand:** needs a constant outside-option term `H₀` that belongs to no player. It has to sit inside `vᵢ`, or the aggregate has to allow a base term.

**Takeaway:** across these models, the shared primitives are the player index, finite sum and unilateral update, and the library already has them. A shared *Nash* tool is a separate question. Exact potentials (#403) cover linear Cournot, the public-good benchmark and linear Bertrand. Logit Bertrand is generally not an exact potential game. So no one shared equilibrium theorem covers the whole family. The aggregative layer contributes representation, not equilibrium content.

## 3. Roadmap compared with present status

| Item | State on 2026-12-14 | Bearing on this task |
|---|---|---|
| #193 roadmap | Open; milestones 1–8 all unchecked | Milestone 3 (aggregative layer) has no PR |
| #247 shared evaluation | Open; design approved by Ruizsolveall on 2026-11-03 | Cournot is its named client; no implementing PR found |
| #295 linear Cournot core | Merged 2026-11-08 | Source of `Cournot.Linear` |
| #176 compact Cournot mixed-Nash | Open since 2026-10-18 | Milestone 4 benchmark not yet adapted |
| #386 multi-market Cournot | Open, updated 2026-12-09 | Has its own private aggregate-update wrapper |
| #403 exact potential games | Open, updated 2026-12-08 | Shared Nash tool for potential models |
| #449 deviation quiver | Open draft, stacked on #403 | — |
| #434 use #403 in #386 | Open | Integration waits on #403 and #386 |
| #478 merger profitability | Open, updated 2026-12-14; edits `Cournot/Linear.lean` | Touches the same file as any `htotal` cleanup |
| #489 move externalities out of Competition | Open | Affects module placement for #356 |
| Public-goods / logit-Bertrand / `AdditiveAggregativeGame` | No PR or issue found | Milestones 3, 5 and 6 untouched |
| Lab (`matheconlib-ai-lab`) | No issue, PR or `research-work/` entry found | No duplicate of this task |

## 4. Smallest distinct question left

The deviation formula needs no new work: it exists as `Finset.sum_update_univ`. The open question is this:

**Does a named `aggregate` with the contribution-map lemma (`aggregate_update`, about 6 lines, from `sum_update_univ` and `apply_update`) earn its place under DESIGN.md P2/P3?**

The evidence favors yes. At this revision it has at least three consumers: `Cournot.Linear`'s `htotal`, the AllPurchase auction files and #386's `sum_apply_update`. That meets P2's "second consumer" bar. A full `AdditiveAggregativeGame` record does not yet clear that bar: the equilibrium arguments above share nothing beyond the update lemma. `Proof.lean` proves the lemma and `EconSolveResearch.result`, which gives the Cournot and public-goods payoffs after a deviation through the single shared formula.

The `htotal` cleanup touches `Cournot/Linear.lean`, the file #478 also edits, so it should wait for #478.

## Assumptions

- Real-valued payoffs and a finite player set (`Fin n`).
- Cournot as in `Cournot.Linear`: common marginal cost, untruncated linear inverse demand, `0 < b`.
- Public good as in #193 milestone 5: `Bᵢ(X) = X`, `Cᵢ(x) = x²`, `x ∈ [0, 1]`.
- Linear Bertrand demand `α − βpᵢ + γ∑_{j≠i} pⱼ`, chosen for this report; not from upstream.
- Logit Bertrand with an outside option `H₀ > 0`; checked numerically only.

## Reproduction

```sh
git clone https://github.com/matheconlib/matheconlib.git official
git -C official checkout c38cf7b41f22dac9a71272b2671ffc1fe923d284
grep -n "sum_update_univ" -r official/MathEconLib
sed -n '/symmetric_payoff_gap/,/simpa/p' official/MathEconLib/Competition/Cournot/Linear.lean
python3 -I check_deviation.py        # save the appendix script first; prints ALL PASS
cd official && lake exe cache get
lake build MathEconLib.ForMathlib.FinsetUpdate MathEconLib.Competition.Cournot.Linear
lake env lean ../Proof.lean          # no output = success
# append `#print axioms EconSolveResearch.result` to a copy to audit axioms
gh pr view 386 -R matheconlib/matheconlib   # sum_apply_update in Cournot/MultiMarket.lean
```

## Limitations

- `Proof.lean` was checked locally on Lean 4.36.0 (macOS arm64), with `lake env lean` and with the lab's `scripts/check-research-artifact.py` (warnings as errors, theorem-kind and axiom audit), both against `c38cf7b`. The official post-merge Actions run has not happened yet. A copy with one proof step broken was rejected, so the check is live.
- `EconSolveResearch.result` is a payoff-after-deviation identity, not an equilibrium theorem. The Lean statement doesn't include the Cournot and public-goods payoff gaps.
- The payoff-gap identities for the public good and Bertrand are checked numerically, not proved in Lean.
- Upstream status is a snapshot from 2026-12-14; open PRs may have changed since.
- The search for prior work covered titles and bodies through `gh search`. Work in unlinked forks would not show up.
- Uniqueness, the corner (shutdown) equilibrium when `a < k`, and existence for logit Bertrand are out of scope.

## Appendix: `check_deviation.py`

Run with Python 3.9 or later; no dependencies. The two-price logit regression comes from [the PR review discussion](https://github.com/econman-aristotle/matheconlib-ai-lab/pull/23#issuecomment-7864920799). It checks a discrete choice, not a continuous-price optimum.

```python
"""Exact and numerical checks of aggregate deviations and payoffs.
A(s) = sum_j h_j(s_j);  A(s[i<-x]) = h_i(x) + sum_{j!=i} h_j(s_j)."""
from fractions import Fraction as F
import itertools, math, random

def agg(h, s): return sum(h[j](s[j]) for j in range(len(s)))
def upd(s, i, x): t = list(s); t[i] = x; return t
def opp(h, s, i): return sum(h[j](s[j]) for j in range(len(s)) if j != i)

ok = True
def check(name, cond):
    global ok; ok &= cond; print(("PASS " if cond else "FAIL ") + name)

ident = lambda v: v
grid = [F(k, 8) for k in range(0, 65)]

# 1. Linear Cournot (MathEconLib.Competition.Cournot.Linear): v_i(q,Q)=q(a-bQ-k)
for n, a, b, k in [(1, F(2), F(1), F(1)), (2, F(2), F(1), F(1)), (3, F(5), F(1, 2), F(1)), (5, F(7), F(3), F(2))]:
    h = [ident] * n
    s = (a - k) / (b * (n + 1))
    prof = lambda q, Q: q * (a - b * Q - k)
    base = [s] * n
    good_agg = all(agg(h, upd(base, i, x)) == x + opp(h, base, i) == x + (n - 1) * s
                   for i in range(n) for x in grid)
    gap = all(prof(s, agg(h, base)) - prof(x, agg(h, upd(base, i, x))) == b * (x - s) ** 2
              for i in range(n) for x in grid)
    # regression: holding price fixed at the equilibrium price gives a different (wrong) gap
    p_star = a - b * n * s
    fixed = [s * (p_star - k) - x * (p_star - k) for x in grid]
    wrong = any(fx != b * (x - s) ** 2 for fx, x in zip(fixed, grid))
    profitable_if_fixed = any(fx < 0 for fx in fixed)
    check(f"Cournot n={n}: aggregate update, gap b(x-s*)^2, fixed-price regression rejected",
          good_agg and gap and wrong and profitable_if_fixed)
# #193 benchmark: P=2-Q, C=q, q in [0,1]: (1/3,1/3), profit 1/9, profit 1/9-(q-1/3)^2
a, b, k = F(2), F(1), F(1); s = F(1, 3)
check("Cournot #193 duopoly: profit 1/9 and 1/9-(q-1/3)^2",
      s * (a - b * 2 * s - k) == F(1, 9) and
      all(x * (a - b * (x + s) - k) == F(1, 9) - (x - s) ** 2 for x in grid if x <= 1))

# 2. Public good (#193 milestone 5): u_i = X - x_i^2, x in [0,1], candidate (1/2,1/2)
h = [ident, ident]; base = [F(1, 2)] * 2
u = lambda x, X: X - x ** 2
pg_gap = all(u(F(1, 2), agg(h, base)) - u(x, agg(h, upd(base, i, x))) == (x - F(1, 2)) ** 2
             for i in range(2) for x in grid if x <= 1)
# opponents' aggregate cancels: the gap is the same at every opponent profile
indep = all(u(F(1, 2), F(1, 2) + y) - u(x, x + y) == (x - F(1, 2)) ** 2 for x in grid for y in grid)
check("Public good: aggregate update, gap (x-1/2)^2, independent of opponents", pg_gap and indep)

# 3a. Linear differentiated Bertrand: D_i = al - be p_i + ga sum_{j!=i} p_j
#     = al - (be+ga) p_i + ga * P  -> aggregative with h=id, v_i(p,P) = (p-c)(al-(be+ga)p+ga P)
n, al, be, ga, c = 3, F(10), F(2), F(1, 2), F(1)
v = lambda p, P: (p - c) * (al - (be + ga) * p + ga * P)
direct = lambda i, prices: (prices[i] - c) * (al - be * prices[i] + ga * sum(prices[j] for j in range(n) if j != i))
# symmetric FOC of (p-c)(al - be p + ga Y), Y = (n-1) p: al - 2 be p + be c + ga (n-1) p = 0
p_s = (al + be * c) / (2 * be - ga * (n - 1))  # best response to (n-1) rivals at p_s
base = [p_s] * n; h = [ident] * n
rep = all(v(prices[i], agg(h, prices)) == direct(i, prices)
          for prices in itertools.product([F(1), F(2), F(7, 2)], repeat=n) for i in range(n))
gapB = all(v(p_s, agg(h, base)) - v(x, agg(h, upd(base, i, x))) == be * (x - p_s) ** 2
           for i in range(n) for x in grid)
check(f"Linear Bertrand n={n}: aggregative representation exact, gap be*(p-p*)^2 (p*={p_s})", rep and gapB)

# 3b. Logit Bertrand: h_i(p)=exp((al_i-p)/mu), share_i = h_i/(H0 + A); nonlinear contribution map
random.seed(0)
al_, mu, c = [3.0, 2.5, 2.0], 0.7, 1.0
hl = [lambda p, a_=a_: math.exp((a_ - p) / mu) for a_ in al_]
vl = lambda i, p, A, H0: (p - c) * hl[i](p) / (H0 + A)
err = 0.0
for _ in range(2000):
    s = [random.uniform(1, 5) for _ in range(3)]; i = random.randrange(3); x = random.uniform(1, 5)
    lhs = agg(hl, upd(s, i, x)); rhs = hl[i](x) + opp(hl, s, i)
    err = max(err, abs(lhs - rhs) / lhs)
check(f"Logit Bertrand: aggregate update with nonlinear h_i (max rel err {err:.1e})", err < 1e-12)

# 3c. Two-price regression: the outside option changes the preferred price.
# Scale 1, own quality log(16), marginal cost 0, and rival attraction 1.
# Divide payoffs by log(2) to compare with exact rational values.
log2 = math.log(2)
mu, c = 1.0, 0.0
hl = [lambda p: math.exp((math.log(16) - p) / mu),
      lambda p: math.exp(-p / mu)]
prices = [2 * log2, 3 * log2]
totals = [agg(hl, [p, 0.0]) for p in prices]

def normalized_payoffs(outside):
    return tuple(vl(0, p, A, outside) / log2 for p, A in zip(prices, totals))

def agrees(actual, exact):
    return all(math.isclose(x, float(y), rel_tol=1e-12, abs_tol=1e-12)
               for x, y in zip(actual, exact))

with_outside = normalized_payoffs(4)
without_outside = normalized_payoffs(0)  # counterfactual: drop the outside term
check("Logit Bertrand: dropping the outside option reverses the price ranking",
      agrees(with_outside, (F(8, 9), F(6, 7))) and with_outside[0] > with_outside[1]
      and agrees(without_outside, (F(8, 5), F(2))) and without_outside[0] < without_outside[1])
check("Logit Bertrand: prices tie when outside plus rival attraction is 4",
      agrees(normalized_payoffs(3), (F(1), F(1))))

print("ALL PASS" if ok else "SOME FAILED")
if not ok:
    raise SystemExit(1)
```
