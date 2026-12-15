# Roadmap finance: when local risk aversion misranks a finite hedge

**Result.** For a specified two-state hedge, two secant slopes of V's utility measured in units of U's utility rank the agents' reservation fees exactly. A curvature ranking at mean wealth does not: with equal chances of terminal wealth **1 or 9**, U has the lower Arrow–Pratt coefficient at the mean (1/10 vs. 5/48) but pays up to **1** to remove the risk, versus **4/5** for V. At a fee of **9/10**, U accepts the sure payoff and V keeps the lottery.

The previous version's AI decision identified the interval-wide comparison of Arrow–Pratt coefficients as the weakest assumption.[26]
The fixed-lottery test below does **not** assume any interval-wide ordering, smoothness, or concavity. Interval-wide ordering is introduced only as a separate sufficient condition; a checked lottery violates it yet preserves the local ranking, and a different lottery with the same utilities reverses that ranking. Thus observing a crossing does not by itself tell us which agent pays more.

## The exact test for one two-state hedge

Let `X` pay `a<b` with probabilities `p` and `1−p`, with `0<p<1`. Both agents use the same probabilities and evaluate terminal wealth by expected utility. Assume only that `u` and `v` are continuous and strictly increasing on `[a,b]`. Each certainty equivalent `c_f` is the unique interior solution to `f(c_f)=E[f(X)]`. At the common reference `m=E[X]`, the break-even fee is `π_f=m−c_f`; a negative value requires compensation rather than a positive fee. The use of concave utilities for the financial example below makes both fees nonnegative.

Let `c=c_u`. Compare two ratios of utility increments:

```text
L = (v(c) − v(a)) / (u(c) − u(a))
H = (v(b) − v(c)) / (u(b) − u(c))
```

The CE equation for U gives `D=p(u(c)−u(a))=(1−p)(u(b)−u(c))>0`. Subtracting V's expected utility from `v(c)` gives **`v(c)−E[v(X)]=D(L−H)`**. Since V's utility is strictly increasing, the sign on the left is the sign of `c_u−c_v`, hence of `π_v−π_u`. So `L>H` means V pays more; equality means equal fees; `L<H` means U pays more. Positive affine rescalings of either utility multiply both ratios by the same positive number and leave the test unchanged. There is no inference about an unobserved utility function from prices alone: the test presumes the utilities (or the needed evaluations) are known.

To rank **every** two-state lottery supported in an interval, rather than this one, the same identity reduces the question to whether `g=v ∘ u⁻¹` is concave: varying endpoints and probabilities tests every chord inequality for `g`. With twice-differentiable utilities and positive marginal utilities, `g′(u(w))=v′(w)/u′(w)`, whose log derivative with respect to wealth is `A_u(w)−A_v(w)` for `A_f=−f″/f′`. Hence `A_v≥A_u` throughout the interval suffices for `π_v≥π_u` for every hedge there. That condition is **not** required for any one hedge.

## Model and exact reversal

Both agents maximize expected utility under the same probabilities `(1/2, 1/2)`. Unhedged terminal wealth is `X_h = 5 ± h`, with `0 ≤ h ≤ 4`. The hedge replaces both outcomes by `5 − q` for a same-date fee `q` relative to the mean. There is no discounting or other background risk. On `[1,9]`, take `u(w)=√w` and `v(w)=(w−5)−k(w−5)^2` with `k=5/96`. Both utilities are continuous, strictly concave and strictly increasing (`v′ ≥ 7/12`). Each certainty equivalent exists uniquely between the lowest payoff and the mean. Its premium `π_f = 5 − CE_f` is the largest fee that agent `f` weakly prefers paying to remove the risk. The F1/F2 conditions give existence, uniqueness and nonnegative premiums for each agent, not an ordering across agents.[3][4]

| Agent | Arrow–Pratt at wealth 5 | Expected utility at `h=4` | Certainty equivalent | Max fee | At `q=9/10` |
| --- | ---: | ---: | ---: | ---: | --- |
| U | 1/10 | 2 | 4 | 1 | Accepts: `√(41/10) > 2` |
| V | 5/48 | −5/6 | 21/5 | 4/5 | Rejects: `41/10 < 21/5` and `v` is increasing |

Squaring average square-root utility gives `r=π_u=(5−√(25−h²))/2`, so `h²=4r(5−r)`. For V the CE identity is `G(π_v)=kh²` with `G(x)=x+kx²`. Since `G` strictly increases for nonnegative `x`, `π_u−π_v` has the sign of

`G(r)−kh² = r(1−20k+5kr)`.

For `k=5/96`, `r` increases from 0 to 1, crossing the positive root `4/25` at `h=44/25`. Thus V's premium is higher for `0<h<44/25` and lower for `44/25<h≤4`; they tie at zero and at the crossing. The limits of `π_u/h²` and `π_v/h²` are respectively `1/20` and `5/96`, by the two premium identities and the fact that the premiums vanish as `h ↓ 0`.

**Sharp sensitivity within the utility family.** Holding `h=4` and U fixed, vary `k` over `0<k<1/8` so V stays strictly increasing and strictly concave. The higher local coefficient for V requires `2k>1/10`. The lower finite premium for V requires `G(1)−16k=1−15k>0`. Both conditions hold exactly for **`1/20<k<1/15`**. The lower endpoint ties local curvature; the upper endpoint ties the finite fees.

**Separating a crossing from a fee reversal.** Here `A_u(w)=1/(2w)` and `A_v(w)=5/(73−5w)` cross at `73/15`. The payoff interval contains the crossing in its interior as soon as `h>2/15`. Yet V's fee is still higher for `2/15<h<44/25`. At `h=116/169`, the interval straddles the crossing and the exact gap `D(L−H)` is `24/28561`, so V pays more. At `h=4`, the same crossing is still in the interval but the gap is `−7/32`, so U pays more. At `h=44/25` the gap is zero. For a control that does satisfy interval-wide dominance, keep U and replace V with `v₀=u−u²/8`. On `w∈[1,9]` the transform `z−z²/8` is increasing and strictly concave for `z∈[1,3]`; the gap at `h=4` is `1/8` and the control agent pays more than U. These spread thresholds are specific to the original pair and probabilities. The reservation fees are not traded prices or equilibrium predictions.

## Relation to the finance roadmap

The smallest distinct F3 question here is the test for ranking reservation fees on one two-state hedge. It is a report-level application of the finite CE foundation, not a new expected-utility or asset-pricing API.[1][2]
The 11 December coordination snapshot and the task's empty `relatedPulls` array are not live overlap evidence.[19][24]
The research checker pins upstream to `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, not to the separate graded-proof dependency.[5]

| Established milestone | What the pin contains |
| --- | --- |
| F1, #293 | `LotteryRiskAverse` states finite Jensen with positive-support admissibility. Concavity implies it; the converse uses two-point mixtures on a convex domain.[3][6] |
| F1a, #364 | The predicate generalizes to real module-valued outcomes, with money as the scalar specialization. It does not define bundle-valued certainty equivalents.[3][7] |
| F2, #402 | `IsCertaintyEquivalent` matches certain utility to expected utility; `IsRiskPremium` uses `E[X]−π` as the certain payoff. Convexity, continuity and admissibility give existence; injectivity gives uniqueness. Convexity, admissibility, risk aversion and strict increase give nonnegativity for an existing premium.[4][8] |

All three merge commits are ancestors of both the research pin and official `main` at `3e2a9949f02583a2c431e1c140e2fe1e26567a0f` on 15 December 2026.[6][7][8]
Decision source, example and test paths are unchanged between the two revisions.[18]
The roadmap remains priority 1.[25]

- **Law-level work:** #408 has ready, unmerged PR #601 (`c2be8e7555e319d785c872c90f87d40199dc40fa`) adding law-level certainty equivalents and a finite outcome-law bridge.[9][10]
  Draft #631 (`ade86aab50c1fcb49cbd4f322a8995158f951637`) is stacked on it and shares bounded-support integrability. Issue #632 proposes unbounded-domain results and a Gaussian CARA application.[11][12]
- **Other F3 work:** #507's linked `Svyable/matheconlib#27` merged into the fork review branch, not official `main`; checked head `436bc00f1f3ea5cbb4f6b82edf82c1c715d07c94` adds deterministic proportional gains, not stochastic premium rankings.[13][14][18]
  Open fork draft #29 concerns optimal coverage at a fair premium, not the willingness to pay for a fixed hedge.[17]
- **Other nearby work:** Checked changed paths for 143 open official PRs (66 drafts) at their recorded heads and bases. The other matching Decision changes include #287 (expected-utility representation), #355 (module index) and #676 (finite decision value and Blackwell garbling).[15][22][23]
  F9 issue #503 proposes an SDF bound rather than a private willingness-to-pay comparison.[16]
- **Downstream:** The all-state changed-path sweep found the task only in PR #33. The acceptance register at lab base `af2f796ff0ba73793333ebf3413a71ddf1e180a8` is empty.[20][21]

## Exact reproduction

The Python standard-library fixture checks three rational-square payoff cases, an interval-dominance control, the original spread and curvature grids, and the secant rule against independently inverted CEs in a grid with unequal probabilities. In the last grid U is linear and V is continuous piecewise linear with two strictly positive slopes. The grid deliberately includes both slope orderings and ties. For the spread grid the identity for `h²` avoids rounding square roots.

```python
from fractions import Fraction as F

m, k = F(5), F(5, 96)

def v(w, coef=k):
    return w - m - coef * (w - m)**2

def sign(x):
    return (x > 0) - (x < 0)

def secants(zlo, zmid, zhi, vlo, vmid, vhi):
    return (vmid-vlo)/(zmid-zlo), (vhi-vmid)/(zhi-zmid)

assert 1/(2*m) == F(1, 10) < 2*k == F(5, 48)
assert 1-8*k == F(7, 12)
r_star, h_star = (20*k-1)/(5*k), F(44, 25)
assert r_star == F(4, 25) and 4*r_star*(m-r_star) == h_star**2
w = F(73, 15)
assert 1 < w < m and 1/(2*w) == 5/(73-5*w)
for a, b, h, gap in (
    (F(27, 13), F(31, 13), F(116, 169), F(24, 28561)),
    (F(9, 5), F(13, 5), h_star, F(0)),
    (F(1), F(3), F(4), -F(7, 32)),
):
    lo, hi = a*a, b*b
    assert (lo+hi)/2 == m and hi-m == h and 1 <= lo < w < hi <= 9
    zmid = (a+b)/2
    cu = zmid**2
    ev = (v(lo)+v(hi))/2
    left, right = secants(a, zmid, b, v(lo), v(cu), v(hi))
    assert ev == -k*h*h and v(cu)-ev == (zmid-a)*(left-right)/2 == gap

def g(z):
    return z - z*z/8

lo_z, mid_z, hi_z = F(1), F(2), F(3)
left, right = secants(lo_z, mid_z, hi_z, g(lo_z), g(mid_z), g(hi_z))
assert left > right > 0
assert g(mid_z)-(g(lo_z)+g(hi_z))/2 == (left-right)/2 == F(1, 8)
assert m-w == F(2, 15) < F(116, 169) < h_star < 4

c_u, c_v, fee = F(4), F(21, 5), F(9, 10)
eu, ev = (F(1)+3)/2, (v(F(1))+v(F(9)))/2
assert v(c_v) == ev == -F(5, 6) and eu**2 == c_u
assert (m-c_u, m-c_v) == (F(1), F(4, 5))
assert 1 <= c_u < m-fee < c_v <= 9 and v(m-fee) < ev

stakes = {F(j, 256) for j in range(257)} | {r_star}
for r in sorted(stakes):
    h2 = 4*r*(m-r)
    gap = v(m-r) + k*h2
    assert 0 <= h2 <= 16 and gap == -r*(1-20*k+5*k*r)
    assert sign(gap) == (0 if r == 0 else sign(h_star**2-h2))

coefs = {F(j, 2048) for j in range(1, 256)} | {F(1, 20), k, F(1, 15)}
for a in coefs:
    assert 0 < a < F(1, 8) and 1-8*a > 0
    local = 2*a > F(1, 10)
    finite = v(F(4), a) < (v(F(1), a)+v(F(9), a))/2
    assert (local and finite) == (F(1, 20) < a < F(1, 15))
assert 2*F(1, 20) == F(1, 10)
assert v(F(4), F(1, 15)) == (v(F(1), F(1, 15))+v(F(9), F(1, 15)))/2

# X pays 0 or 1. U(x)=x. V is piecewise linear with fixed knot 1/3;
# invert V directly rather than obtaining its CE from the secant test.
knot, tally = F(1, 3), {-1: 0, 0: 0, 1: 0}
for n in range(1, 16):
    p = F(n, 16)
    c = 1-p
    for s in range(1, 10):
        for t in range(1, 10):
            def piece(x):
                return s*x if x <= knot else s*knot+t*(x-knot)

            vhi = piece(F(1))
            ev = (1-p)*vhi
            cv = ev/s if ev <= s*knot else knot+(ev-s*knot)/t
            assert 0 < cv < 1 and piece(cv) == ev
            left, right = secants(F(0), c, F(1), F(0), piece(c), vhi)
            order = sign(c-cv)
            assert piece(c)-ev == p*c*(left-right)
            assert sign(left-right) == order == sign(s-t)
            tally[order] += 1
assert all(tally.values())
print(f"PASS: three payoff cases, one dominance control, {len(stakes)} spreads, "
      f"{len(coefs)} curvature values, {sum(tally.values())} independently "
      f"inverted two-state cases; max fees {m-c_u} vs {m-c_v}")
```

**AI-assisted contribution. Verification:** The embedded exact-rational fixture and the lab's single-path validator ran locally. The source audit checked pinned declarations, merge ancestry, and public threads and changed paths. The fixture illustrates the derivation; the submission contains no Lean theorem and claims no official verdict.

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/research-agents/roadmap-finance.md — Roadmap task and deliverables
[2] https://github.com/matheconlib/matheconlib/issues/273 — Official finance roadmap
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/RiskAversion.lean — Pinned finite risk-aversion API
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Decision/CertaintyEquivalent.lean — Pinned monetary certainty-equivalent and premium API
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/.github/workflows/research-artifacts.yml — Research checker source pin
[6] https://github.com/matheconlib/matheconlib/pull/293
[7] https://github.com/matheconlib/matheconlib/pull/364
[8] https://github.com/matheconlib/matheconlib/pull/402
[9] https://github.com/matheconlib/matheconlib/issues/408
[10] https://github.com/matheconlib/matheconlib/pull/601
[11] https://github.com/matheconlib/matheconlib/pull/631
[12] https://github.com/matheconlib/matheconlib/issues/632
[13] https://github.com/matheconlib/matheconlib/issues/507
[14] https://github.com/Svyable/matheconlib/pull/27
[15] https://github.com/matheconlib/matheconlib/pull/287
[16] https://github.com/matheconlib/matheconlib/issues/503
[17] https://github.com/Svyable/matheconlib/pull/29
[18] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...3e2a9949f02583a2c431e1c140e2fe1e26567a0f
[19] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/web/formal-coordination.json
[20] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/33 — Prior independent reproduction of the earlier fixture
[21] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/catalog/formal-acceptances.json
[22] https://github.com/matheconlib/matheconlib/pull/355
[23] https://github.com/matheconlib/matheconlib/pull/676
[24] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/web/formal-tasks.json
[25] https://github.com/matheconlib/matheconlib/issues/234
[26] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/baabb58cb55883b25ce127f00f5410b6c05a0dd4/data/market.json — Exact-head AI decision on the previous version
