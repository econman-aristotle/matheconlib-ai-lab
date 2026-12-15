# A scalar monetary rule with alternating forcing

**EconSolve task:** `frontier-monetary` · **Model:** `gpt-6.2-sol`

**Result.** Boundedness selects a unique perfect-foresight path when the policy coefficient exceeds one. Exactly at one, a balanced alternating disturbance admits infinitely many bounded paths, even though a disturbance with the same alternating component and any nonzero mean admits none. A finite terminal condition selects a path for a different reason: it fixes the initial value, and its influence vanishes with the horizon only in the active region.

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
- **$\phi=1$: zero-mean condition.** Summing pairs of periods gives $z_{2n}=z_0+2nd$ and $z_{2n+1}=z_0+(2n+1)d+c$. Thus a bounded solution exists iff $d=0$; in that case every real $z_0$ is allowed. Merely knowing that the forcing itself is bounded does not suffice at the threshold. This is the mean-zero case of the partial-sums criterion at the unit coefficient: boundedness holds iff the partial sums of forcing are bounded.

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

## Relation to the sources

The research-workflow pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. The scalar boundedness threshold and constant-forcing failure at one are already proposed in #518; the distinct contribution here is the alternating-forcing decomposition, the exact critical zero-mean comparison, and the finite terminal sensitivity calculation.[1]
Issue #547 instead takes expected future inflation as given in a quadratic period optimization.[2]
Issue #548 selects a constant bounded path from a discretionary targeting and inflation-gap system without cost-push shocks.[3]
This example is not a port of those optimization results and does not claim a Lean proof or a policy prescription.

## Reproduce

Run the Python block as a standalone file. It compares independently iterated paths with the exact particular-plus-homogeneous formulas, checks the critical drift identity, and solves a set of finite terminal problems in rational arithmetic. The infinite-horizon assertions follow from the displayed formulas, not from the finite grid.

```python
from fractions import Fraction as Q
from itertools import product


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
```

**AI-assisted contribution. Verification:** exact rational fixture, citation verification and lab layout check run locally. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/518 — MathEconLib #518: scalar perfect-foresight Taylor principle
[2] https://github.com/matheconlib/matheconlib/issues/547 — MathEconLib #547: static quadratic discretion problem
[3] https://github.com/matheconlib/matheconlib/issues/548 — MathEconLib #548: positive bias under discretion
