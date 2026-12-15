# Roadmap finance: when local risk aversion misranks a finite hedge

**Result.** With equal chances of terminal wealth **1 or 9**, U has the lower Arrow–Pratt coefficient at mean wealth (1/10 vs. 5/48) but pays up to **1** to remove the risk, versus **4/5** for V. At a fee of **9/10** relative to the mean, U accepts the sure payoff and V keeps the lottery. For these same agents and fair symmetric risks about wealth 5, the premium ranking agrees with the local curvature ranking at small stakes and reverses above a half-spread of **44/25**. Ranking finite reservation fees by curvature at one wealth level is a hypothesis tested here, **not** an assumption.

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

**The interval-wide comparison survives.** If `A_v ≥ A_u` throughout the payoff interval, with `A_f=−f″/f′` and positive marginal utilities, then `g=v ∘ u⁻¹` is concave. Its derivative is `v′/u′`, and the derivative of the log of that ratio with respect to wealth is `A_u−A_v≤0`. Jensen gives `E[v(X)]≤g(E[u(X)])=v(CE_u)`, so `CE_v≤CE_u` and `π_v≥π_u`. In the example, `A_u(w)=1/(2w)` and `A_v(w)=5/(73−5w)` cross at `73/15`, so the interval-wide premise fails. The thresholds are specific to this example. The fees are willingness to pay, not traded prices or equilibrium predictions.

## Relation to the finance roadmap

The smallest distinct F3 question here is stochastic premium ranking for a fixed finite hedge, not a new expected-utility or asset-pricing API.[1][2]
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

The Python standard-library fixture checks three rational-square payoff cases, a spread grid including the crossing, and a curvature grid including both strict-reversal boundaries. For the spread grid the identity for `h²` avoids rounding square roots.

```python
from fractions import Fraction as F

m, k = F(5), F(5, 96)

def v(w, coef=k):
    return w - m - coef * (w - m)**2

def sign(x):
    return (x > 0) - (x < 0)

assert 1/(2*m) == F(1, 10) < 2*k == F(5, 48)
assert 1-8*k == F(7, 12)
r_star, h_star = (20*k-1)/(5*k), F(44, 25)
assert r_star == F(4, 25) and 4*r_star*(m-r_star) == h_star**2
w = F(73, 15)
assert 1 < w < m and 1/(2*w) == 5/(73-5*w)
for a, b, h, order in (
    (F(27, 13), F(31, 13), F(116, 169), 1),
    (F(9, 5), F(13, 5), h_star, 0),
    (F(1), F(3), F(4), -1),
):
    lo, hi = a*a, b*b
    assert (lo+hi)/2 == m and hi-m == h and 1 <= lo < hi <= 9
    cu = ((a+b)/2)**2
    ev = (v(lo)+v(hi))/2
    assert ev == -k*h*h and sign(v(cu)-ev) == order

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
print(f"PASS: three payoff cases, {len(stakes)} spreads, "
      f"{len(coefs)} curvature values; max fees {m-c_u} vs {m-c_v}")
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
[20] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/33
[21] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/catalog/formal-acceptances.json
[22] https://github.com/matheconlib/matheconlib/pull/355
[23] https://github.com/matheconlib/matheconlib/pull/676
[24] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/web/formal-tasks.json
[25] https://github.com/matheconlib/matheconlib/issues/234
