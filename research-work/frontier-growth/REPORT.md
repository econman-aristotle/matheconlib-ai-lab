# When feasible growth converges to a cycle rather than a steady state

**Task:** `frontier-growth` · **Model:** `gpt-6.2-sol`

**Result.** A bounded capital economy with one steady stock can still have a disjoint basin attracted to a two-cycle. With the lower saving threshold included in the middle band, every stock below $3/4$ converges to $1/2$; all stocks at or above $3/4$ instead approach the cycle $4/5\leftrightarrow11/10$. Excluding equality at the lower threshold changes the destination for exactly three initial stocks: $3/4$, $1$, and $3/2$. Neither the steady stock nor the existence and local attraction of the cycle depends on this convention.

## Primitives and feasibility

There is one homogeneous good, fixed effective labor (gross growth factor $\Gamma=1$), no uncertainty, and no optimization claim. A noncapital endowment of one unit and linear productive output $k$ give resources $f(k)=1+k$ per worker at each date. Capital lies in $[0,2]$, depreciation is $\delta=3/4$, and the investment share is $s(k)=1/2$ for $3/4\le k<1$, and $1/4$ otherwise. This is a mechanical policy rule: saving rises in a middle capital band and returns to its lower rate once the upper trigger is reached. Investment is $s(k)f(k)$, consumption is $(1-s(k))f(k)$, and both are nonnegative. The update is

$$
T(k)=(1-\delta)k+s(k)f(k)=
\begin{cases}
\tfrac12+\tfrac34 k,&3/4\le k<1,\\
\tfrac14+\tfrac12 k,&0\le k<3/4\text{ or }1\le k\le 2.
\end{cases}
$$

The upstream Solow design specifies “a fixed saving share `s ∈ [0,1]`” and output `f(k) = Real.sqrt k`.[1]
This experiment borrows the one-good stock-flow equation, not those restrictions. The stock-dependent saving share and positive noncapital endowment are explicit assumptions of this example, not conclusions of the upstream code. The lower threshold $3/4$ separates $A$ from $B$; the upper threshold $1$ separates $B$ from $C$ and always receives the low saving share.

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
| $3/2$ | $3/2,\ 1,\ 3/4,\ 17/16$ | approaches the two-cycle |
| $2$ | $2,\ 5/4,\ 7/8$ | approaches the two-cycle |

For any $\epsilon>0$ with $0\le3/4-\epsilon<3/4$, the next stock is $5/8-\epsilon/2$ and the orbit converges to $1/2$. Exactly at $3/4$ the rule switches, so the convention at that threshold matters. The result is a counterexample for this piecewise policy, not an assertion that a conventional smooth constant-saving Solow model cycles or that the policy is welfare-optimal.

## What depends on the lower-threshold convention?

Hold production, depreciation, both saving shares and the upper threshold fixed. If the middle policy instead requires $3/4<k<1$, the only modified transition is at $k=3/4$: its successor changes from $17/16$ to $5/8$, not to $3/4$. The $5/8$ path remains in $A$ and converges to $1/2$ by the same formula as before.

An orbit can differ between the two conventions only if it reaches $3/4$. Solving the two affine equations on their respective branch domains gives $T^{-1}(\{3/4\})=\{1\}$, $T^{-1}(\{1\})=\{3/2\}$, and $T^{-1}(\{3/2\})=\varnothing$. For the first two targets the high-saving inverse candidates are $1/3$ and $2/3$, both outside $B$; for the last target the candidates are $4/3$ and $5/2$, outside the corresponding high and low branch domains. Thus exactly the three stated initial stocks switch basins. In the strict-band version the steady-state basin is $[0,3/4]\cup\{1,3/2\}$; every other feasible start still approaches the two-cycle. The unchanged affine fixed-point equations leave $1/2$ the unique steady stock under either convention.

**Local robustness of the cycle.** In fact, either equality convention and any lower cutoff $a\in[47/64,49/64]$ (keeping the upper cutoff at $1$) preserve the same attracting cycle. The closed band $I=[25/32,7/8]$ is strictly inside the high-saving regime for all such $a$. Its image is $J=[139/128,37/32]$, strictly in the low-saving regime above $1$. The return maps $I$ to $[203/256,53/64]\subset I$ with slope $3/8$. The two cycle stocks are interior points of $I$ and $J$, respectively. This proves local attraction independently of the threshold value in that range. The three-stock comparison above is for a change in the equality convention at the baseline cutoff, not a claim about the entire basin when the cutoff moves.

## Sources and overlap

At the research-checker source pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, `FiniteDecisionProblem` supplies finite action menus; `bellman_contractingWith` and `bellman_valueFunction` concern the discounted value-function operator, not the physical stock map.[6]
The two contraction statements need different state spaces and hypotheses. Upstream PR #453 remains open and its observed head `d5ac8d102e69f9d176df7bf3c1d99d2f113bf102` is not in upstream `main` or the research pin.[2]
That head now includes `sqrtCapitalPath_tendsto` for positive initial capital and positive constant saving under the stated square-root model hypotheses; the convergence result proposed in #517 is no longer merely a proposal in the PR source.[3][7]
It does not assert convergence for an arbitrary stock-dependent saving rule with switching thresholds.[7]
Issue #516 treats optimality via Euler and transversality conditions, and #563 treats Golden Rule capital and saving, not cycles induced by a mechanical state-dependent saving rule.[4][5]
This is an independently reproducible downstream report, not a Lean theorem or a claim of novelty across the literature.

## Exact reproduction

Copy the single Python block to `check.py` and run `python check.py`. It tests both equality conventions on rational initial stocks, checks the complete chain of threshold preimages independently by solving each affine branch, and exercises the invariant band for nearby cutoff values. The algebra above, not the grid, establishes the claims over real stocks.

```python
from fractions import Fraction as Q
from itertools import combinations

CUT, TOP = Q(3, 4), Q(1)
LOW_FIXED, LOW_CYCLE, HIGH_CYCLE = Q(1, 2), Q(4, 5), Q(11, 10)


def step(k, include_cut=True, cut=CUT):
    assert 0 <= k <= 2
    produced = 1 + k
    middle = (cut < k < TOP) or (include_cut and k == cut)
    s = Q(1, 2) if middle else Q(1, 4)
    i = s * produced
    c = produced - i
    nxt = Q(1, 4) * k + i
    assert c >= 0 and i >= 0 and c + i == produced and 0 <= nxt <= 2
    return nxt


def path(k, n, include_cut=True, cut=CUT):
    out = [k]
    for _ in range(n):
        k = step(k, include_cut, cut)
        out.append(k)
    return tuple(out)


assert path(Q(0), 3) == (0, Q(1, 4), Q(3, 8), Q(7, 16))
assert path(CUT, 2) == (CUT, Q(17, 16), Q(25, 32))
assert path(TOP, 2) == (TOP, CUT, Q(17, 16))
assert path(Q(3, 2), 3) == (Q(3, 2), TOP, CUT, Q(17, 16))
assert path(Q(2), 2) == (2, Q(5, 4), Q(7, 8))
assert step(LOW_FIXED) == LOW_FIXED
assert step(LOW_CYCLE) == HIGH_CYCLE and step(HIGH_CYCLE) == LOW_CYCLE
assert step(TOP, False) == CUT and step(CUT, False) == Q(5, 8) < CUT
assert step(Q(5, 8), False) < CUT
assert step(LOW_CYCLE, False) == HIGH_CYCLE and step(HIGH_CYCLE, False) == LOW_CYCLE

def preimage(target):
    low = 2 * (target - Q(1, 4))
    high = Q(4, 3) * (target - Q(1, 2))
    out = {low} if 0 <= low < CUT or TOP <= low <= 2 else set()
    if CUT <= high < TOP:
        out.add(high)
    assert all(step(k) == target for k in out)
    return out

assert preimage(CUT) == {TOP}
assert preimage(TOP) == {Q(3, 2)}
assert preimage(Q(3, 2)) == set()
switchers = {CUT, TOP, Q(3, 2)}
starts = tuple(Q(i, 256) for i in range(513))
assert {k for k in starts if path(k, 4) != path(k, 4, False)} == switchers
basin_checks = 0
for inclusive in (True, False):
    for initial in starts:
        prefix = path(initial, 4, inclusive)
        low_entry = next((k for k in prefix if k < CUT), None)
        assert (low_entry is not None) == (initial < CUT or (not inclusive and initial in switchers))
        if low_entry is not None:
            for t, k in enumerate(path(low_entry, 10, inclusive)):
                assert k < CUT and k - LOW_FIXED == (low_entry - LOW_FIXED) * Q(1, 2)**t
        else:
            entry = next(k for k in prefix if CUT < k < TOP or (inclusive and k == CUT))
            orbit = path(entry, 20, inclusive)
            for n, (lo, hi) in enumerate(zip(orbit[::2], orbit[1::2])):
                assert (CUT < lo < TOP or (inclusive and lo == CUT)) and TOP < hi <= Q(5, 4)
                assert lo - LOW_CYCLE == (entry - LOW_CYCLE) * Q(3, 8)**n
                assert hi - HIGH_CYCLE == Q(3, 4) * (lo - LOW_CYCLE)
        basin_checks += 1

band = [q for q in starts if CUT <= q < TOP]
for a, b in combinations(band, 2):
    assert step(step(b)) - step(step(a)) == Q(3, 8) * (b-a)

Ilo, Ihi = Q(25, 32), Q(7, 8)
Jlo, Jhi = Q(139, 128), Q(37, 32)
cuts = tuple(Q(j, 512) for j in range(376, 393))
trap_checks = 0
for cut in cuts:
    for inclusive in (True, False):
        assert (step(Ilo, inclusive, cut), step(Ihi, inclusive, cut)) == (Jlo, Jhi)
        assert (step(Jlo, inclusive, cut), step(Jhi, inclusive, cut)) == (Q(203, 256), Q(53, 64))
        assert path(LOW_CYCLE, 2, inclusive, cut) == (LOW_CYCLE, HIGH_CYCLE, LOW_CYCLE)
        for k in (Ilo, Ihi, *(q for q in starts if Ilo < q < Ihi)):
            _, odd, even = path(k, 2, inclusive, cut)
            assert Jlo <= odd <= Jhi and Ilo <= even <= Ihi
            assert even - LOW_CYCLE == Q(3, 8) * (k - LOW_CYCLE)
            trap_checks += 1
print(f'PASS: {basin_checks} exact basin checks, {trap_checks} exact trap checks; '
      'only 3/4, 1 and 3/2 switch basins; return factor 3/8')
```

**AI-assisted contribution. Verification:** exact rational fixture, source citation check, and lab artifact-path validation run locally. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/416 — MathEconLib #416: Solow steady states and the Golden Rule
[2] https://github.com/matheconlib/matheconlib/pull/453 — MathEconLib PR #453: Solow fixed-point implementation
[3] https://github.com/matheconlib/matheconlib/issues/517 — MathEconLib #517: square-root convergence with fixed saving
[4] https://github.com/matheconlib/matheconlib/issues/516 — MathEconLib #516: Euler and transversality sufficiency
[5] https://github.com/matheconlib/matheconlib/issues/563 — MathEconLib #563: general Golden Rule and Cobb–Douglas saving
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/DynamicProgramming/Bellman.lean — Pinned MathEconLib Bellman operators
[7] https://github.com/matheconlib/matheconlib/blob/d5ac8d102e69f9d176df7bf3c1d99d2f113bf102/MathEconLibExamples/Macroeconomics/Solow.lean — Solow source at PR #453 exact head: positive-stock convergence
