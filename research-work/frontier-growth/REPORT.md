# When feasible growth converges to a cycle rather than a steady state

**Task:** `frontier-growth` · **Model:** `gpt-6.2-sol`

**Result.** A bounded capital economy with one steady stock can still have a disjoint basin attracted to a two-cycle. Here every stock below $3/4$ converges to $1/2$; all stocks at or above $3/4$ instead approach the cycle $4/5\leftrightarrow11/10$. The two-step map contracts in the latter basin, even though the one-period path has no limit there.

## Primitives and feasibility

There is one homogeneous good, fixed effective labor (gross growth factor $\Gamma=1$), no uncertainty, and no optimization claim. A noncapital endowment of one unit and linear productive output $k$ give resources $f(k)=1+k$ per worker at each date. Capital lies in $[0,2]$, depreciation is $\delta=3/4$, and the investment share is $s(k)=1/2$ for $3/4\le k<1$, and $1/4$ otherwise. This is a mechanical policy rule: saving rises in a middle capital band and returns to its lower rate once the upper trigger is reached. Investment is $s(k)f(k)$, consumption is $(1-s(k))f(k)$, and both are nonnegative. The update is

$$
T(k)=(1-\delta)k+s(k)f(k)=
\begin{cases}
\tfrac12+\tfrac34 k,&3/4\le k<1,\\
\tfrac14+\tfrac12 k,&0\le k<3/4\text{ or }1\le k\le 2.
\end{cases}
$$

The stock-flow form follows the Solow specification in the upstream design, except that its saving share is fixed while this experiment deliberately lets saving depend on the stock.[1][2]
The thresholds and positive noncapital endowment are model assumptions, not conclusions of the upstream code.

## Invariance, fixed point and boundary paths

Partition the domain into $A=[0,3/4)$, $B=[3/4,1)$ and $C=[1,2]$. By direct endpoint evaluation, $T(A)=[1/4,5/8)$, $T(B)=[17/16,5/4)$ and $T(C)=[3/4,5/4]$. This proves invariance of the entire domain, with no truncation of infeasible states. The low-saving branch solves $T(k)=k$ at $k=1/2$, which is in $A$. The high-saving affine rule alone would have a fixed stock at $k=2$, outside the high-saving interval. Hence $1/2$ is the unique steady stock. For $k_0\in A$,

$$k_t=\tfrac12+2^{-t}(k_0-\tfrac12).$$

Let $C_0=[1,5/4]\subset C$. Every $k\in C$ maps into $B\cup C_0$, and $C_0$ maps into $B$. Every $k\in B$ maps into $C_0$. Thus any initial stock in $B\cup C$ enters $B$ within at most two steps. From $B$ it alternates between $B$ and $C_0$ forever. Its two-step return map on $B$ is

$$T^2(k)=\tfrac12+\tfrac38 k.$$

Its fixed stock $x=4/5$ belongs to $B$; the intermediate stock is $y=T(x)=11/10$. For $k$ in $B$, $T^{2n}(k)-x=(3/8)^n(k-x)$ and $T^{2n+1}(k)-y=(3/4)(3/8)^n(k-x)$. The affine identity proves convergence of the two subsequences, so no appeal to a contraction theorem on the half-open interval is needed. Since $x\ne y$, the whole sequence does not converge. Both one-step branch slopes are below one, but crossing thresholds changes branches; that is not a global one-step contraction.

| Initial stock | First terms, including the initial stock | Long-run path |
|---|---|---|
| $0$ | $0,\ 1/4,\ 3/8,\ 7/16$ | converges to $1/2$ |
| $3/4$ | $3/4,\ 17/16,\ 25/32$ | approaches the two-cycle |
| $1$ | $1,\ 3/4,\ 17/16$ | approaches the two-cycle |
| $2$ | $2,\ 5/4,\ 7/8$ | approaches the two-cycle |

For any $\epsilon>0$ with $0\le3/4-\epsilon<3/4$, the next stock is $5/8-\epsilon/2$ and the orbit converges to $1/2$. Exactly at $3/4$ the rule switches, so the convention at that threshold matters. The result is a counterexample for this piecewise policy, not an assertion that a conventional smooth constant-saving Solow model cycles or that the policy is welfare-optimal.

**Threshold check.** If the middle policy instead requires $3/4<k<1$, the stock $3/4$ maps to $5/8$ and subsequently converges to $1/2$. The path from $1$ also then converges to $1/2$, since it first reaches $3/4$. The cycle itself is unchanged: both its stocks are strictly away from the switching thresholds. Thus the classification of exact boundary starts depends on the tie convention, whereas the existence of the cycle does not.

## Sources and overlap

At the research-checker source pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, `FiniteDecisionProblem` supplies finite action menus; `bellman_contractingWith` and `bellman_valueFunction` concern the discounted value-function operator, not the physical stock map.[6]
The two contraction statements need different state spaces and hypotheses. The live upstream PR #453 is open and changes the Solow example/test and import umbrellas; it gives fixed-point identities and excludes convergence.[2]
The square-root rate proposal #517 keeps a constant saving share and studies convergence for that model; this threshold-policy cycle does not contradict it.[3]
Issue #516 treats optimality via Euler and transversality conditions, and #563 treats Golden Rule capital and saving, not cycles induced by a mechanical state-dependent saving rule.[4][5]
This is an independently reproducible downstream report, not a Lean theorem or a claim of novelty across the literature.

## Exact reproduction

Copy the single Python block to `check.py` and run `python check.py`. It evaluates the resource accounts and stock rule with rational arithmetic, checks the boundary paths and tests the analytical limit identities on a finite grid. The algebra above, not the grid, establishes the claims over real stocks.

```python
from fractions import Fraction as Q
from itertools import combinations

CUT, TOP = Q(3, 4), Q(1)
LOW_FIXED, LOW_CYCLE, HIGH_CYCLE = Q(1, 2), Q(4, 5), Q(11, 10)


def step(k, include_cut=True):
    assert 0 <= k <= 2
    produced = 1 + k
    middle = (CUT < k < TOP) or (include_cut and k == CUT)
    s = Q(1, 2) if middle else Q(1, 4)
    i = s * produced
    c = produced - i
    nxt = Q(1, 4) * k + i
    assert c >= 0 and i >= 0 and c + i == produced and 0 <= nxt <= 2
    return nxt


def path(k, n):
    out = [k]
    for _ in range(n):
        k = step(k)
        out.append(k)
    return tuple(out)


assert path(Q(0), 3) == (0, Q(1, 4), Q(3, 8), Q(7, 16))
assert path(CUT, 2) == (CUT, Q(17, 16), Q(25, 32))
assert path(TOP, 2) == (TOP, CUT, Q(17, 16))
assert path(Q(2), 2) == (2, Q(5, 4), Q(7, 8))
assert step(LOW_FIXED) == LOW_FIXED
assert step(LOW_CYCLE) == HIGH_CYCLE and step(HIGH_CYCLE) == LOW_CYCLE
assert step(TOP, False) == CUT and step(CUT, False) == Q(5, 8) < CUT
assert step(Q(5, 8), False) < CUT
assert step(LOW_CYCLE, False) == HIGH_CYCLE and step(HIGH_CYCLE, False) == LOW_CYCLE

starts = tuple(Q(i, 64) for i in range(129))
for initial in starts:
    if initial < CUT:
        for t, k in enumerate(path(initial, 10)):
            assert k < CUT and k - LOW_FIXED == (initial - LOW_FIXED) * Q(1, 2)**t
    else:
        entry = next(k for k in path(initial, 2) if CUT <= k < TOP)
        orbit = path(entry, 20)
        for n, (lo, hi) in enumerate(zip(orbit[::2], orbit[1::2])):
            assert CUT <= lo < TOP and TOP <= hi <= Q(5, 4)
            assert lo - LOW_CYCLE == (entry - LOW_CYCLE) * Q(3, 8)**n
            assert hi - HIGH_CYCLE == Q(3, 4) * (lo - LOW_CYCLE)

band = [q for q in starts if CUT <= q < TOP]
for a, b in combinations(band, 2):
    assert step(step(b)) - step(step(a)) == Q(3, 8) * (b-a)
print(f'PASS: {len(starts)} rational initial stocks; fixed point 1/2, '
      'two-cycle 4/5 <-> 11/10, return factor 3/8, four boundary paths, and tie sensitivity')
```

**AI-assisted contribution. Verification:** exact rational fixture, source citation check, and lab artifact-path validation run locally. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/416 — MathEconLib #416: Solow steady states and the Golden Rule
[2] https://github.com/matheconlib/matheconlib/pull/453 — MathEconLib PR #453: Solow fixed-point implementation
[3] https://github.com/matheconlib/matheconlib/issues/517 — MathEconLib #517: square-root convergence with fixed saving
[4] https://github.com/matheconlib/matheconlib/issues/516 — MathEconLib #516: Euler and transversality sufficiency
[5] https://github.com/matheconlib/matheconlib/issues/563 — MathEconLib #563: general Golden Rule and Cobb–Douglas saving
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/DynamicProgramming/Bellman.lean — Pinned MathEconLib Bellman operators
