# A scalar monetary rule with alternating forcing

**EconSolve task:** `frontier-monetary` · **Model:** `gpt-6.2-sol`

**Result.** Boundedness selects a unique perfect-foresight path when the policy coefficient exceeds one. At one, even two disturbances with the same absolute size and zero long-run mean can give opposite results: alternating signs admit infinitely many bounded paths; alternating blocks of increasing length admit none. A finite terminal condition is a different restriction: in the block example every complete-block horizon can meet the same terminal target even though no infinite path is bounded.

## Model and timing

Dates are $t=0,1,\ldots$. Let $z_t$ be the inflation gap and $i_t$ a one-period nominal rate, both in common linearized units. Impose perfect foresight, the linear Fisher relation $i_t=r_t+z_{t+1}$ with a supplied real rate $r_t$, and the policy rule $i_t=\bar r+\phi z_t+u_t$. Here $u_t$ is an exogenous policy disturbance, $\phi\ge0$, and $\bar r-r_t+u_t=d+c(-1)^t$ is deterministic and known along the path. For example, fix $r_t=\bar r$ and assign this entire sequence to $u_t$. Subtracting gives

$$z_{t+1}=\phi z_t+d+c(-1)^t.$$

The initial gap is not predetermined. Infinite-horizon admissibility means $\sup_{t\ge0}|z_t|<\infty$, not $z_t\to0$. The recurrence uses the convention of the scalar design in #518 with its forcing sign reversed ($b_t=-d-c(-1)^t$).[1]
As in that design this is a restriction on a scalar path, not a full equilibrium model; it fixes the real rate rather than deriving it, specifies no banking or fiscal closure, imposes no policy-rate floor, and does not analyze learning or forecast errors.

## Exact solution and threshold

For $\phi\ne1$, the following particular path is periodic with period dividing two:

$$p_t=\frac{d}{1-\phi}-\frac{c}{1+\phi}(-1)^t.$$

Substitution verifies the recurrence for each parity. Any two solutions differ by $w_{t+1}=\phi w_t$, so all algebraic paths are $z_t=p_t+\phi^t(z_0-p_0)$, taking the initial multiplier to be one even at $\phi=0$.

- **$0\le\phi<1$: multiplicity.** All real initial gaps give bounded paths. They agree asymptotically by parity but need not have a scalar limit when $c\ne0$.
- **$\phi>1$: uniqueness among bounded paths.** Any nonzero initial deviation from $p_0$ explodes in absolute value. Boundedness selects $p_t$; existence of many algebraic forward paths is not a failure of bounded determinacy.
- **$\phi=1$: exact condition for this two-period family.** Summing pairs of periods gives $z_{2n}=z_0+2nd$ and $z_{2n+1}=z_0+(2n+1)d+c$. Thus a bounded solution exists iff $d=0$ in this family; in that case every real $z_0$ is allowed. Zero mean is not sufficient for arbitrary bounded forcing, as the next section shows.

When $d=0$, the selected active-rule solution tends to $-(c/2)(-1)^t$ as $\phi\downarrow1$ at every fixed date, but continuity picks just one member of the critical continuum. When $d\ne0$, the level component $d/(1-\phi)$ diverges on approach to the threshold, even though the alternating amplitude stays finite.

## Two explicit paths and terminal sensitivity

Set $c=1$ and $d=0$. The first two rows use **the same coefficient and forcing**, with no condition other than boundedness. The third row shows what happens under an active rule.

| Coefficient and initial gap | $z_0,z_1,z_2,z_3,z_4$ | Admissibility |
|---|---|---|
| $\phi=1/2$, $z_0=-2/3$ | $-2/3,2/3,-2/3,2/3,-2/3$ | bounded |
| $\phi=1/2$, $z_0=0$ | $0,1,-1/2,3/4,-5/8$ | bounded and distinct |
| $\phi=2$, $z_0=-1/3$ | $-1/3,1/3,-1/3,1/3,-1/3$ | unique bounded path |

At $\phi=1$ the same forcing allows, for instance, $0,1,0,1,\ldots$ and $1,2,1,2,\ldots$. Replacing $d=0$ by $d=1$ gives $z_{2n}=z_0+2n$, disproving bounded existence without changing the alternating component.

For $\phi>0$, $\phi\ne1$ and a finite even horizon $2N>0$, imposing $z_{2N}=\tau$ gives the unique initial value $z_0=p_0+\phi^{-2N}(\tau-p_0)$. A one-unit change in the terminal condition therefore changes the initial gap by $\phi^{-2N}$. It vanishes as $N$ grows when $\phi>1$, but grows when $0<\phi<1$; at $\phi=1$ the sensitivity is one. The active bounded solution can be understood as the pointwise limit for fixed bounded terminal targets as the horizon recedes; the passive rule does not acquire determinacy just because each finite terminal problem has a unique algebraic solution. At $\phi=0$ a positive-date terminal condition cannot pin down $z_0$.

## At one: zero mean does not bound cumulative forcing

Replace $d+c(-1)^t$ by any specified deterministic forcing $f_t$ and set $\phi=1$. Write $S_0=0$ and $S_t=\sum_{j=0}^{t-1}f_j$. Telescoping gives $z_t=z_0+S_t$ for every initial gap. If $\sup_t|z_t|\le M$, then $|S_t|=|z_t-z_0|\le 2M$ at every date. Conversely, if $\sup_t|S_t|\le K$, every finite initial gap gives $\sup_t|z_t|\le |z_0|+K$. Thus bounded partial sums are **necessary and sufficient** at one. They imply zero long-run average forcing ($S_t/t\to0$), but the reverse implication fails even without a change in disturbance magnitude.

* **Paired signs.** Take $f_t=(-1)^t$. The partial sums are 0 and 1. All initial gaps give bounded paths, and $z_0=-1/2$ attains the smallest possible uniform absolute gap, $1/2$.
* **Growing balanced blocks.** For each positive integer $n$, concatenate $n$ plus ones then $n$ minus ones. Write $L_n=n(n-1)$ for the start of block $n$ and $H_n=n(n+1)$ for its end. For $0\le k\le 2n$, the sum at date $L_n+k$ is $\min(k,2n-k)$: previous blocks sum to zero, and the current block ascends one unit at a time and then descends. In particular $S_{L_n+n}=n$ and $S_{H_n}=0$. For $n\ge2$, every date $t$ in block $n$ satisfies $0\le S_t/t\le 1/(n-1)$, so this forcing has zero long-run mean too. Yet the crest values diverge, so no choice of $z_0$ can produce a bounded path. Both disturbances have $|f_t|=1$ at every date; their ordering, not the instantaneous magnitude or the long-run mean, changes existence.

The distinction is visible in a sharp finite-horizon comparison. Over dates $0$ through $H_n$, the block partial sums have minimum 0 and maximum $n$. Every path must therefore have absolute gap at least $n/2$ somewhere in that horizon: the gaps at those two dates differ by $n$. Setting $z_0=-n/2$ attains that bound on the entire prefix. For the same horizon the paired-sign minimum is $1/2$, attained by $z_0=-1/2$. In contrast, a prescribed terminal value $z_{H_n}=\tau$ selects $z_0=\tau$ for both, since both partial sums are zero at that date. The block path so selected still reaches $\tau+n$ by the crest. Steady terminal readings and a stable terminal-implied initial gap therefore do not certify a uniformly bounded path.

## Relation to the sources

The research-workflow pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`.[4]
MathEconLib's long-term scope includes monetary and fiscal theory; that scope statement is not an implemented monetary model.[5]
The scalar assumption in issue #518 is “bounded forcing,” and the proposed conclusion quantifies over every such path: exactly one bounded solution for every bounded forcing iff $\phi>1$.[1]
Kirkby's related external development formalizes `taylor_principle` and a constant-forcing failure at one, `phi_one_no_bounded_solution`, in a bounded adapted setting.[6]
Here the deterministic path, unrestricted initial gap and bounded-gap criterion isolate a narrower comparison. The growing-block witness keeps the long-run mean at zero (unlike a nonzero constant forcing) and quantifies the largest excursions that a terminal condition can miss. No stochastic conclusion or new Lean theorem is claimed.
Issue #547 instead takes expected future inflation as given in a quadratic period optimization.[2]
Issue #548 selects a constant bounded path from a discretionary targeting and inflation-gap system without cost-push shocks.[3]
This example is not a port of those optimization results and does not claim a Lean proof or a policy prescription.

## Reproduce

Run the Python block as a standalone file. In addition to the periodic formulas and terminal calculations, it builds the two sign sequences directly, checks every cumulative sum through 64 complete blocks against the closed form, and tests the exact finite-horizon amplitudes and common terminal target. The infinite-horizon assertions follow from the proofs above, not from the finite grid.

```python
from fractions import Fraction as Q
from itertools import product
from math import isqrt


def iterated(phi, d, c, x, n):
    out = [x]
    for t in range(n):
        x = phi*x + d + (c if t % 2 == 0 else -c)
        out.append(x)
    return tuple(out)


def particular(phi, d, c, t):
    assert phi != 1
    return d/(1-phi) - c*Q((-1)**t)/(1+phi)


def closed(phi, d, c, x, t):
    if phi == 1:
        return x + t*d + (c if t % 2 else 0)
    p0 = particular(phi, d, c, 0)
    return particular(phi, d, c, t) + phi**t * (x-p0)


weak, strong, zero, one = Q(1, 2), Q(2), Q(0), Q(1)
assert iterated(weak, zero, one, -Q(2, 3), 4) == (-Q(2, 3), Q(2, 3), -Q(2, 3), Q(2, 3), -Q(2, 3))
assert iterated(weak, zero, one, zero, 4) == (0, 1, -Q(1, 2), Q(3, 4), -Q(5, 8))
assert iterated(strong, zero, one, -Q(1, 3), 4) == (-Q(1, 3), Q(1, 3), -Q(1, 3), Q(1, 3), -Q(1, 3))
assert iterated(one, zero, one, zero, 4) == (0, 1, 0, 1, 0)
assert iterated(one, zero, one, one, 4) == (1, 2, 1, 2, 1)
assert iterated(one, one, one, zero, 4) == (0, 2, 2, 4, 4)

cases = 0
for phi, d, c, x in product(map(Q, (0, '1/2', '3/4', 1, '3/2', 2)),
                             map(Q, (-1, 0, 1)), map(Q, (0, 1, 2)), map(Q, (-1, 0, 1))):
    path = iterated(phi, d, c, x, 12)
    assert path == tuple(closed(phi, d, c, x, t) for t in range(13))
    if phi:
        for n in (2, 4, 6, 8):
            if phi == 1:
                start = -n*d
            else:
                start = particular(phi, d, c, 0) - particular(phi, d, c, n)/phi**n
            assert iterated(phi, d, c, start, n)[-1] == 0
            assert iterated(phi, d, c, start + 1/phi**n, n)[-1] == 1
    cases += 1
print(f'PASS: {cases} exact path cases, critical drift and finite terminal sensitivity')


def unit_path(forcing, initial):
    z = initial
    visited = [z]
    for disturbance in forcing:
        z += disturbance
        visited.append(z)
    return visited


def block_sum(t):
    completed = (isqrt(4*t + 1) - 1) // 2
    spent = t - completed*(completed+1)
    return min(spent, 2*(completed+1)-spent)


blocks = 64
block_forcing = [f for n in range(1, blocks+1) for f in (1,) * n + (-1,) * n]
paired_forcing = [1 if t % 2 == 0 else -1 for t in range(len(block_forcing))]
assert set(block_forcing) == set(paired_forcing) == {-1, 1}
block_prefix = unit_path(block_forcing, 0)
paired_prefix = unit_path(paired_forcing, 0)
for t, (s_block, s_pair) in enumerate(zip(block_prefix, paired_prefix, strict=True)):
    assert s_block == block_sum(t) and s_pair == t % 2
    completed = (isqrt(4*t + 1) - 1) // 2
    if completed:
        assert Q(s_block, t) <= Q(1, completed)

tau = Q(7, 3)
for n in range(1, blocks+1):
    end = n*(n+1)
    b_force, p_force = block_forcing[:end], paired_forcing[:end]
    b, p = unit_path(b_force, tau), unit_path(p_force, tau)
    assert (b[-1], p[-1], max(b), max(p)) == (tau, tau, tau+n, tau+1)
    assert b[n*n] == tau+n and b[n*n-n] == tau
    assert max(map(abs, unit_path(b_force, -Q(n, 2)))) == Q(n, 2)
    assert max(map(abs, unit_path(p_force, -Q(1, 2)))) == Q(1, 2)
print(f'PASS: {len(block_prefix)} prefix dates and {blocks} full-block terminal/amplitude comparisons')
```

**AI-assisted contribution. Verification:** exact rational fixture, citation verification and lab layout check run locally. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/518 — MathEconLib #518
[2] https://github.com/matheconlib/matheconlib/issues/547 — MathEconLib #547
[3] https://github.com/matheconlib/matheconlib/issues/548 — MathEconLib #548
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/.github/workflows/research-artifacts.yml — EconSolve research checker and upstream pin
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/website/src/index.njk — MathEconLib research scope at the pinned source
[6] https://github.com/LeanEconomics/MonetaryEconomics/blob/5367db12c0584a9a7aa1b8c7c134e88eec44f432/Gali/ClassicalMonetaryModel/ClassicalMonetaryModel/InterestRules.lean — Kirkby, InterestRules.lean at 5367db12
