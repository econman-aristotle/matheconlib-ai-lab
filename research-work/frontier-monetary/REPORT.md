# When does a scalar Taylor rule select a bounded path?

**EconSolve task:** `frontier-monetary` · **Model:** `gpt-6.2-sol`

**Result.** Uniform boundedness of inflation is a separate admissibility condition, not an implication of the policy equation. With bounded forcing and a coefficient above one, exactly one path passes that condition. A weaker discounted terminal condition can still select a unique path when forcing grows, but that path can be unbounded. With coefficient 2 and forcing $(3/2)^t$, the selected gap is $-2(3/2)^t$: its discounted gap tends to zero, yet no uniformly bounded path exists.

## Model specification and admissibility

Dates are $t\in\mathbb N$ starting at zero. The inflation gap $z_t$ and nominal rate $i_t$ are in consistent linearized units. With perfect foresight, impose $i_t=r_t+z_{t+1}$ for supplied real rates $r_t$, and the policy rule $i_t=\bar r+\phi z_t+u_t$ for a constant $\phi\ge0$ and supplied disturbances $u_t$. Write $f_t=\bar r-r_t+u_t$ so that $z_{t+1}=\phi z_t+f_t$. The initial gap $z_0$ is free, and each real $z_0$ generates exactly one algebraic path. In the fixtures set $r_t=\bar r$ and $u_t=f_t$.

1. **Bounded forcing (input premise):** there is a finite $F\ge0$ with $|f_t|\le F$ for **every** date. The baseline alternating shocks have $F=1$, as do the growing balanced blocks below. MathEconLib issue #518 explicitly assumes “with φ≥0 and bounded forcing b:ℕ→ℝ”; this report uses $f_t=-b_t$.[1]
2. **Uniformly bounded inflation (admissibility test):** there is a finite $M\ge0$ such that $|z_t|\le M$ for **every** date, including date zero. Here $M$ may depend on the path; it need not be announced or common across initial conditions. This is the path restriction under review.[8]
3. **Other selection tests:** a *prescribed band* fixes $M$ before solving; a *finite terminal target* imposes $z_T=\tau$ at one date; for $\phi>1$ a *discounted terminal limit* imposes $z_T/\phi^T\to0$. None of these defines uniform boundedness. In particular, a discounted terminal limit is weaker than uniform boundedness, and meeting a single finite terminal target does not certify the earlier gaps.

This is a deterministic, partial-equilibrium closure with a supplied real rate. The band and terminal tests are alternative mathematical restrictions, not a policy-rate floor, a welfare condition, or a theory of expectation formation. Unbounded paths below are diagnostics outside the maintained class; their large gaps are not quantitative predictions from a linearized model.

## Two solutions under the same rule

For $f_t=d+c(-1)^t$ and $\phi\ne1$, the particular solution is $p_t=d/(1-\phi)-c(-1)^t/(1+\phi)$. Direct substitution gives the rule at each parity; the difference of any two solutions is multiplied by $\phi$ each period. Hence every algebraic path is $z_t=p_t+\phi^t(z_0-p_0)$ (the time-zero multiplier is one, also at $\phi=0$). For $0\le\phi<1$ all initial gaps are bounded. For $\phi>1$ only $z_0=p_0$ is bounded. At $\phi=1$ the formula instead gives $z_{2n}=z_0+2nd$ and $z_{2n+1}=z_0+(2n+1)d+c$; boundedness in this family holds for all initial gaps if $d=0$, and for none otherwise.

| $\phi$, $z_0$; all rows use $f_t=(-1)^t$ | Gaps at $t=0,1,2,3,4$ |
|---|---|
| $1/2,-2/3$ | $-2/3,2/3,-2/3,2/3,-2/3$ |
| $1/2,0$ | $0,1,-1/2,3/4,-5/8$ |
| $2,-1/3$ | $-1/3,1/3,-1/3,1/3,-1/3$ |

At $\phi=1/2$ the two displayed paths are uniformly bounded by $2/3$ and $4/3$, respectively, by the particular-plus-homogeneous formula. At $\phi=2$ the displayed alternating path is bounded by $1/3$.

For any bounded forcing and $\phi>1$, the absolutely convergent series $z_t^*=-\sum_{k\ge0}\phi^{-(k+1)}f_{t+k}$ solves the recurrence by shifting the sum, and its norm is at most $\sup_t |f_t|/(\phi-1)$. A nonzero homogeneous difference rules out a second bounded path. For $\phi<1$, forward iteration from zero has norm at most $\sup_t |f_t|/(1-\phi)$, and adding any homogeneous path preserves boundedness. At $\phi=1$, $z_t=z_0+S_t$ where $S_0=0$ and $S_t=\sum_{k<t}f_k$. Some path is bounded iff the partial sums are bounded: $|S_t|=|z_t-z_0|$, and a bounded $S_t$ works for every finite $z_0$. Zero long-run mean is necessary there, not sufficient.

## Does a discounted terminal limit certify uniform boundedness?

No. Fix $\phi>1$. Summing the recurrence after dividing each transition by $\phi^{t+1}$ gives

$$\frac{z_T}{\phi^T}=z_0+\sum_{k=0}^{T-1}\frac{f_k}{\phi^{k+1}}.$$

A discounted-limit path exists exactly when the displayed series of weighted shocks converges, and is then unique: set $z_0$ equal to minus the sum. Equivalently, solving the finite problem with terminal gap zero gives precisely the negative partial sums as initial gaps. For uniformly bounded forcing, the tail formula above guarantees an actual path bound; **convergence of the weighted shocks alone does not**. Conversely any solution bounded by $M$ necessarily satisfies $|f_t|=|z_{t+1}-\phi z_t|\le(1+\phi)M$ at all dates. Thus, for $\phi>1$, bounded forcing is both necessary and sufficient for a bounded path to exist. The bound is not inferred from a few observed dates or from the terminal limit.

To verify what happens when the input premise fails, change only the specified shocks to $f_t=g^t$ with $g>0$, leaving $\phi$ and the initial-gap freedom unchanged:

| Shock growth | Uniformly bounded path? | Discounted terminal limit? |
|---|---|---|
| $0<g\le1$ | Yes, unique | Yes, same path |
| $1<g<\phi$ | No: forcing itself is unbounded | Yes, unique but unbounded |
| $g\ge\phi$ | No | No: the weighted partial sums diverge |

For $g<\phi$, direct substitution gives the selected path $z_t=-g^t/(\phi-g)$ and the exact discounted gap $-(g/\phi)^t/(\phi-g)$. At $g=\phi$, the weighted forcing term is the constant $1/\phi$; for $g>\phi$ it grows. No choice of finite $z_0$ can cancel either divergent partial sum. Compare $g=1$ with $g=3/2$ at $\phi=2$: the first selects $z_t=-1$ (a uniform bound of 1), while the second selects $z_t=-2(3/2)^t$ and fails **every** finite band. For the latter, the zero-terminal path at $T$ starts at $-2+2(3/4)^T$, approaches the selected path at each fixed date, and nevertheless differs from it by $2(3/2)^T$ at the terminal date. Stable estimates of the initial gap obtained by increasing $T$ are not evidence of a bounded inflation path.

There is a different failure even with bounded forcing: at $\phi=2$ and $f_t=(-1)^t$, the path from $z_0=0$ is $-(-1)^t/3+2^t/3$. It obeys the same recurrence but has discounted limit $1/3$, not zero; it is inadmissible. The path from $z_0=-1/3$ has bound $1/3$ and discounted limit zero. Here the selection rejects a wrong initial gap, rather than rejecting the entire forcing process.

## Exact band test and why terminal selection differs

For $\phi>0$ and any finite horizon $T$, define $D_{ij}=\sum_{k=i}^{j-1}\phi^{j-1-k}f_k$ for $0\le i<j\le T$. The **smallest feasible half-width**, attained by at least one initial gap, is

$$M_T=\max_{0\le i<j\le T}\frac{|D_{ij}|}{1+\phi^{j-i}}\quad (M_0=0).$$

**Necessity:** $z_j=\phi^{j-i}z_i+D_{ij}$, so any band containing both gaps must satisfy $|D_{ij}|\le(1+\phi^{j-i})M$. **Sufficiency:** let $b_t$ be the time-$t$ iterate from $z_0=0$. Each time imposes the closed initial-gap interval $I_t=[(-M-b_t)/\phi^t,(M-b_t)/\phi^t]$. Two such intervals intersect iff $|b_j-\phi^{j-i}b_i|\le (1+\phi^{j-i})M$, exactly the displayed test. Pairwise intersection of finitely many real intervals means their maximum lower endpoint is no larger than their minimum upper endpoint. Any initial gap between them works. On an infinite horizon the minimum is $M_\infty=\sup_T M_T$ if finite: at that width the feasible intersections are nested nonempty closed subsets of $I_0=[-M_\infty,M_\infty]$. If the supremum is infinite there is no bounded path. At $\phi=0$ every $z_{t+1}=f_t$, so the minimal width over a prefix is just the largest absolute forced gap (zero for the empty forcing prefix).

A terminal target $z_T=\tau$ fixes $z_0=(\tau-b_T)/\phi^T$ when $\phi>0$. Its sensitivity to $\tau$ is $\phi^{-T}$, but the chosen $z_0$ still has to belong to every $I_t$ to satisfy the band. Example: with $\phi=2$ and shocks $(+1,-1)$, the band $M=1/2$ is feasible, and $\tau=1/2$ lies in it. Nevertheless the unique terminal path has $z_1=3/4$, outside the band. When $\phi>1$ and terminal targets stay bounded, the terminal paths converge to $z_t^*$ at each fixed date: the error at $t\le T$ is $(\tau-z_T^*)\phi^{t-T}$. This is not uniform through the terminal date unless the terminal error itself vanishes.

## Ordering the same shocks

Compare **paired signs** $+,-,+,-,\dots$ with **growing balanced blocks**: for each $n=1,2,\dots$, append $n$ plus ones followed by $n$ minus ones. Both have $|f_t|=1$. In block $n$ the partial sums range from 0 to $n$ and end at 0 (at time $H_n=n(n+1)$). Within block $n\ge2$, $0\le S_t/t\le 1/(n-1)$, so the long-run mean of the block forcing is zero, just as for paired signs.

* **Paired signs:** the adjacent-pair bound alone gives $M_T\ge1/(1+\phi)$ for $T\ge1$ when $\phi>0$ (at zero the forced next gap has modulus one). The path $z_t=-(-1)^t/(1+\phi)$ attains it at every date, including at one. At one the initial gaps $0$ and $1$ also give distinct bounded paths, but neither minimizes the band.
* **Growing blocks:** the $n$ consecutive plus signs give the lower bound $M_{H_n}\ge |\sum_{k=0}^{n-1}\phi^k|/(1+\phi^n)$. If $\phi\ne1$ this tends to $1/|1-\phi|$; the backward bounded solution above one and the forward zero-initial solution below one attain the corresponding infinite-horizon upper bound. At one, $D_{ij}=S_j-S_i$, so $M_{H_n}=n/2$ exactly, attained by $z_0=-n/2$. No bounded path exists at one in this block case. Nevertheless at each complete-block horizon, both forcings have $S_{H_n}=0$, so the same terminal target selects the same initial gap $z_0=\tau$. That terminal path under growing blocks still reaches $\tau+n$.

Thus at $\phi=2$ the band $M=1/2$ admits the paired path and excludes the block path, even though each forcing has a unique bounded path. In fact at $\phi=2$ just **two** consecutive plus shocks already require width at least $3/5$. Near one from above, the paired path stays uniformly small while the block path's necessary band diverges. This is an ordering effect, not a change in shock size, long-run mean, initial-gap freedom, or policy coefficient.

## Source boundary and reproducibility

The research checker pins MathEconLib to `c38cf7b41f22dac9a71272b2671ffc1fe923d284`.[4]
Its research scope lists monetary and fiscal theory; the scope text is not a theorem.[5]
Issue #518 gives the general bounded-forcing result and the constant-forcing obstruction at one; Kirkby's linked `taylor_principle` and `phi_one_no_bounded_solution` address an adapted-process model.[1][6]
Issues #547 and #548 concern a quadratic period choice and a bounded discretion path under different assumptions, respectively.[2][3]
The extensions are the test separating a discounted terminal limit from uniform boundedness, the sharp prescribed-band test, and the equal-mean ordering witness. None is a Lean formalization or a claim about stochastic expectations.

Run the Python block as a standalone file. It independently compares the pair formula with backward interval propagation and direct forward paths for short ternary shocks, exercises the endpoint and zero-coefficient cases, and tests the two sign processes through 64 complete blocks. It also solves finite zero-terminal problems by backward iteration and checks the exact discounted and undiscounted paths for geometric shocks on both sides of the two thresholds and at equality. The infinite-horizon results are proved above, not inferred from a finite grid.

```python
from fractions import Fraction as Q
from itertools import product


def path(phi, shocks, start):
    out = [start]
    for u in shocks:
        out.append(phi * out[-1] + u)
    return out


def pair_radius(phi, shocks):
    best = Q(0)
    for i in range(len(shocks)):
        d, a = Q(0), Q(1)
        for k in range(i, len(shocks)):
            d, a = phi * d + shocks[k], phi * a
            best = max(best, abs(d) / (1 + a))
    return best


def backward_starts(phi, shocks, m):
    lo, hi = -m, m
    for u in reversed(shocks):
        if not phi:
            if not lo <= u <= hi:
                return None
            lo, hi = -m, m
        else:
            lo, hi = max(-m, (lo - u) / phi), min(m, (hi - u) / phi)
            if lo > hi:
                return None
    return lo, hi


def envelope_minimum(phi, shocks):
    # Independent primal solution: minimize the upper envelope of +/- z_t(x).
    intercept = path(phi, shocks, Q(0))
    slope = [u - v for u, v in zip(path(phi, shocks, Q(1)), intercept)]
    # The max of the upward lines meets the max of the downward lines.
    # With phi=0, flat lines may also be active; include them in evaluation.
    candidates = [(v + w) / (-a - b)
                  for a, v in zip(slope, intercept)
                  for b, w in zip(slope, intercept) if a + b]
    return min(max(map(abs, path(phi, shocks, x))) for x in candidates)


phis = tuple(map(Q, ('0', '1/2', '3/4', '1', '3/2', '2')))
nshort = 0
for phi, n in product(phis, range(6)):
    for shocks in product((-1, 0, 1), repeat=n):
        m = pair_radius(phi, shocks)
        assert m == envelope_minimum(phi, shocks)
        lo, hi = backward_starts(phi, shocks, m)
        for x in (lo, hi, (lo + hi) / 2):
            assert max(map(abs, path(phi, shocks, x))) == m
        if m:
            assert backward_starts(phi, shocks, m - Q(1, 1000)) is None
        if phi:
            tau = Q(2, 3)
            end_zero = path(phi, shocks, Q(0))[-1]
            x = (tau - end_zero) / phi**n
            assert path(phi, shocks, x)[-1] == tau
            assert path(phi, shocks, x + 1 / phi**n)[-1] == tau + 1
        nshort += 1
print(f'PASS: {nshort} exact band cases (pair bound, envelope minimum, backward feasibility)')

paired_four = (1, -1, 1, -1)
assert path(Q(1, 2), paired_four, -Q(2, 3)) == [-Q(2, 3), Q(2, 3), -Q(2, 3), Q(2, 3), -Q(2, 3)]
assert path(Q(1, 2), paired_four, Q(0)) == [0, 1, -Q(1, 2), Q(3, 4), -Q(5, 8)]
assert path(Q(2), paired_four, -Q(1, 3)) == [-Q(1, 3), Q(1, 3), -Q(1, 3), Q(1, 3), -Q(1, 3)]
assert path(Q(2), (1, -1), -Q(1, 8)) == [-Q(1, 8), Q(3, 4), Q(1, 2)]
assert backward_starts(Q(2), (1, -1), Q(1, 2)) is not None
assert pair_radius(Q(2), (1, 1)) == Q(3, 5)

block, paired = [], []
target = Q(7, 3)
for n in range(1, 65):
    block += [1] * n + [-1] * n
    paired += [1, -1] * n
    end = n * (n + 1)
    assert len(block) == len(paired) == end
    zb, zp = path(1, block, target), path(1, paired, target)
    assert (min(zb), max(zb), zb[-1]) == (target, target + n, target)
    assert (min(zp), max(zp), zp[-1]) == (target, target + 1, target)
    assert max(map(abs, path(1, block, -Q(n, 2)))) == Q(n, 2)
    assert max(map(abs, path(1, paired, -Q(1, 2)))) == Q(1, 2)
    if n >= 2:
        for t in range(end - 2*n, end + 1):
            assert 0 <= (zb[t] - target) / t <= Q(1, n - 1)
    # Independent iteration over a long positive run establishes the finite lower
    # bound that tends to the sharp infinite radius on either side of one.
    for phi in (Q(1, 2), Q(3, 2), Q(2)):
        run_sum = path(phi, [1] * n, Q(0))[-1]
        req = run_sum / (1 + phi**n)
        lim = 1 / abs(1 - phi)
        decay = min(phi**n, phi**(-n))
        assert req == lim * (1 - decay) / (1 + decay)
        if n > 1:
            assert req > 1 / (1 + phi)
        assert max(map(abs, path(phi, paired_four, -1 / (1 + phi)))) == 1 / (1 + phi)
print('PASS: 64 balanced-block horizons, paired signs, terminal counterexample, and sharp-radius limit witnesses')


def zero_terminal_start(phi, shocks):
    # Independent finite boundary solve; no weighted series in this routine.
    z = Q(0)
    for u in reversed(shocks):
        z = (z - u) / phi
    return z


nboundary = 0
for phi, g, horizon in product(
    (Q(5, 4), Q(3, 2), Q(2), Q(3)),
    (Q(1, 2), Q(1), Q(9, 8), Q(5, 4), Q(3, 2), Q(2), Q(3), Q(4)),
    range(1, 17),
):
    shocks = tuple(g**t for t in range(horizon))
    start = zero_terminal_start(phi, shocks)
    assert path(phi, shocks, start)[-1] == 0
    assert start == -sum(u / phi**(t + 1) for t, u in enumerate(shocks))
    if g < phi:
        actual = path(phi, shocks, -1 / (phi - g))
        expected = [-g**t / (phi - g) for t in range(horizon + 1)]
        assert actual == expected
        assert (start - actual[0]) == (g / phi)**horizon / (phi - g)
        assert actual[-1] / phi**horizon == -(g / phi)**horizon / (phi - g)
        if g <= 1:
            assert max(map(abs, actual)) == 1 / (phi - g)
        else:
            assert abs(actual[-1]) > abs(actual[0])
            # Bernoulli lower bounds for the expanding path and decaying tail.
            assert g**horizon >= 1 + horizon * (g - 1)
            assert (phi / g)**horizon >= 1 + horizon * (phi / g - 1)
    elif g == phi:
        assert start == -horizon / phi
    else:
        assert -start > horizon / phi if horizon > 1 else -start == 1 / phi
    if g > 1:
        # An arbitrary band that contains date zero can already fail later.
        # No initial value in the band can absorb the last shock at this width.
        m = shocks[-1] / (2 * (1 + phi))
        assert backward_starts(phi, shocks, m) is None
    nboundary += 1

for horizon in range(1, 17):
    shocks = tuple((-1)**t for t in range(horizon))
    rejected = path(Q(2), shocks, Q(0))
    admitted = path(Q(2), shocks, -Q(1, 3))
    assert max(map(abs, admitted)) == Q(1, 3)
    assert (rejected[-1] - admitted[-1]) / 2**horizon == Q(1, 3)
    assert abs(rejected[-1] / 2**horizon - Q(1, 3)) == Q(1, 3 * 2**horizon)
print(f'PASS: {nboundary} exact discounted-limit cases and 16 bounded-forcing controls')
```

**AI-assisted contribution. Verification:** exact rational fixture, citation verification, and report layout checked locally. No Lean check applies.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/518 — MathEconLib #518
[2] https://github.com/matheconlib/matheconlib/issues/547 — MathEconLib #547
[3] https://github.com/matheconlib/matheconlib/issues/548 — MathEconLib #548
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/.github/workflows/research-artifacts.yml — EconSolve research checker and upstream pin
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/website/src/index.njk — MathEconLib research scope at the pinned source
[6] https://github.com/LeanEconomics/MonetaryEconomics/blob/5367db12c0584a9a7aa1b8c7c134e88eec44f432/Gali/ClassicalMonetaryModel/ClassicalMonetaryModel/InterestRules.lean — Kirkby, InterestRules.lean at 5367db12
[8] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/c2831c8ceefe25fee384302eb133457c771dd350/data/market.json — EconSolve market review of PR #62 at 0daad8da
