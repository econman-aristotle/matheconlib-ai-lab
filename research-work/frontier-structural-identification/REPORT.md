# Joint price variation does not identify two-good substitution

**EconSolve task:** `frontier-structural-identification` · **Model:** `gpt-6.2-sol`

**Result.** An equal-probability three-point market law identifies the row sums of a symmetric inverse-demand matrix, not its cross coefficient. Two strictly concave demand systems produce the **same price–quantity law** but give different predictions for a price cut on good 2 alone. Under substitutes and an explicit curvature floor, the sharp cross-coefficient set is $[0,2/3]$ and the sharp predicted quantity of good 1 is $[7/4,2]$.

## Structural demand and the observed market

A price-taking consumer chooses nonnegative quantities $q=(q_1,q_2)$ of two differentiated goods and has a linear numeraire, normalized to marginal utility one. Wealth is sufficient that the numeraire constraint does not bind in the states examined. Preferences are stable across states and represented by $a^\top q-\tfrac12q^\top Hq$ plus the numeraire, with $H$ symmetric positive definite. At prices $p$, the consumer therefore maximizes $a^\top q-\tfrac12q^\top Hq-p^\top q$. Prices are supplied by the experiment; no supply curve or oligopoly pricing is estimated. The quadratic/numeraire specification is the linear-demand form used in Zanchettin's §2; the present example allows unequal diagonal curvatures and unequal intercepts.[6]

Every observed quantity is interior, so the first-order equations $p=a-Hq$ are necessary and sufficient. The three states are indexed by $t\in\{-1,0,1\}$, each with probability $1/3$:

| State | $p$ | $q$ |
|---:|---|---|
| −1 | $(6,8)$ | $(1,2)$ |
| 0 | $(4,5)$ | $(2,3)$ |
| 1 | $(2,2)$ | $(3,4)$ |

Write $\bar p=(4,5)^\top$, $\bar q=(2,3)^\top$, $v=(1,1)^\top$ and $r=(2,3)^\top$. The data can be written as $q=\bar q+tv$ and $p=\bar p-tr$. Since $E[t]=0$ and $E[t^2]=2/3$, the mean and slope moments are

$$a=\bar p+H\bar q,\qquad H E[t(q-\bar q)]=-E[t(p-\bar p)],\qquad Hv=r.$$

Thus the design identifies the directional slope, not both matrix columns. In this support the equations are also sufficient for matching the *full* law: they imply each of the three first-order equations, hence the same unique interior demand in each equally probable state. This is stronger than equality of the selected moments alone.

## Exact compatible set and boundary witnesses

Let $b=H_{12}=H_{21}$. Matching the law forces

$$H(b)=\begin{pmatrix}2-b&b\\b&3-b\end{pmatrix},\qquad a(b)=(8+b,14-b)^\top.$$

The determinant is $6-5b$, so positive definiteness holds exactly when $b<6/5$ (the first diagonal is then positive). In particular $b=0$ gives $a=(8,14)^\top$ and diagonal $H=\operatorname{diag}(2,3)$; $b=1$ gives $a=(9,13)^\top$ and $H=\begin{pmatrix}1&1\\1&2\end{pmatrix}$. They disagree on cross substitution and intercepts but are observationally equivalent.

Now add two explicit restrictions, not claimed to follow from the data:

1. **Weak substitutes:** $\partial q_1/\partial p_2\ge0$ in the interior. Since $q=H^{-1}(a-p)$, this derivative equals $b/(6-5b)$, so $b\ge0$.
2. **Curvature floor:** $H\succeq I$ in these fixed quantity and numeraire units. This requires that the utility loss in any quantity direction have quadratic curvature at least one. The matrix $H-I$ has diagonal $(1-b,2-b)$ and determinant $2-3b$, so the restriction is equivalent to $b\le2/3$. The floor is a model sensitivity assumption, not an estimate or a scale-free implication of demand theory.

The remaining set is **exactly** $b\in[0,2/3]$, with intercepts and diagonals determined by $b$. Every such point has a strictly positive definite $H$ and matches all three states, so no hidden corner or invalid inverse is admitted. The lower endpoint is the diagonal model. The upper endpoint is

$$a=(26/3,40/3)^\top,\qquad H=\begin{pmatrix}4/3&2/3\\2/3&7/3\end{pmatrix}.$$

At this endpoint $H-I$ is positive semidefinite and singular, while $\det H=8/3>0$, so the constrained boundary is attained by a valid strictly concave demand model. The original $b=1$ witness is excluded by the new floor, not by the original data.

## What a relative-price experiment would reveal

Starting at $\bar p$, cut only good 2's price by one, to $(4,4)$. The implied demand is

$$q^{new}=\bar q+H(b)^{-1}(0,1)^\top=\left(2-\frac{b}{6-5b},\ 3+\frac{2-b}{6-5b}\right)^\top.$$

Both coordinates are positive throughout the shaped set. The first is decreasing in $b$ since $b/(6-5b)$ is strictly increasing, giving the sharp interval $[7/4,2]$. The upper endpoint $b=2/3$, where the curvature floor binds, yields $(7/4,7/2)$, versus $(2,10/3)$ for the diagonal model. If an exogenous relative-price experiment actually supplied $q_1^{new}$ and tastes stayed unchanged, then $e=2-q_1^{new}$ would pin down $b=6e/(1+5e)$; such variation is absent in the initial data. This is a partial-equilibrium demand counterfactual, not the effect of a tax once supply, income, or strategic responses adjust.

## Sources and overlap

The research checker pins MathEconLib at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. In `BoundedExclusion.lean`, `BinaryInstrumentData.contrast` and `contrast_residual` give a scalar binary-instrument moment and the sharp set follows from bounds on residuals.[4]
Issues #311 and #400 and open PR #419 address that scalar model and admissible sets of exclusion violations.[1][2][3]
EconSolve PR #27 varies scalar exclusion and the first stage.[5]
Here there is no omitted residual to bound: price support leaves a direction in a symmetric two-good demand system unobserved, and the added parameter bounds come from substitution and curvature. None of the cited sources asserts the example's chosen floor. No Lean formalization, general demand-system estimator, or upstream change is claimed.

## Exact reproduction

Copy this block to `check.py` and run `python check.py`. It checks the observable moments, both rationalizing models, the two inequalities defining the shape-restricted set, and the price-cut predictions with exact fractions. The formula and endpoint argument establish sharpness over the reals; the grid is a regression check.

```python
from fractions import Fraction as F

P0, Q0, V, R = (4, 5), (2, 3), (1, 1), (2, 3)
states = tuple((t, tuple(p-t*r for p,r in zip(P0,R)),
                   tuple(q+t*v for q,v in zip(Q0,V))) for t in (-1, 0, 1))


def mul(H, x):
    return tuple(sum(h*v for h,v in zip(row,x)) for row in H)


def params(b):
    return (8+b, 14-b), ((2-b,b),(b,3-b))


def determinant(H):
    (a,b),(c,d) = H
    return a*d-b*c


def price(a,H,q):
    return tuple(x-y for x,y in zip(a,mul(H,q)))


def solve(H,y):
    (a,b),(c,d)=H
    x,z=y
    det=determinant(H)
    return ((d*x-b*z)/det,(a*z-c*x)/det)


def dot(a,b):
    return sum(x*y for x,y in zip(a,b))


def surplus(a,H,q,p):
    return dot(a,q)-dot(q,mul(H,q))/2-dot(p,q)


assert tuple(sum(p[i] for t,p,q in states)*F(1,3) for i in range(2)) == P0
assert tuple(sum(q[i] for t,p,q in states)*F(1,3) for i in range(2)) == Q0
assert tuple(sum(t*q[i] for t,p,q in states)*F(1,3) for i in range(2)) == (F(2,3),F(2,3))
assert tuple(sum(t*p[i] for t,p,q in states)*F(1,3) for i in range(2)) == (-F(4,3),-F(2))

for b in (F(0),F(1),F(2,3)):
    a,H=params(b)
    assert determinant(H)>0 and H[0][0]>0 and mul(H,V)==R
    assert tuple(price(a,H,q) for t,p,q in states)==tuple(p for t,p,q in states)
    for t,p,q in states:
        other=(q[0]+F(1,3),q[1]-F(1,4))
        gap=tuple(y-x for x,y in zip(q,other))
        assert surplus(a,H,q,p)-surplus(a,H,other,p)==dot(gap,mul(H,gap))/2>0

hits=[]
for n in range(-12,25):
    b=F(n,12)
    a,H=params(b)
    M=tuple(tuple(x-int(i==j) for j,x in enumerate(row)) for i,row in enumerate(H))
    psd=min(M[0][0],M[1][1],determinant(M))>=0
    assert psd==(b<=F(2,3))
    assert (H[0][0]>0 and determinant(H)>0)==(b<F(6,5))
    if b>=0 and psd:
        q_new=solve(H,tuple(x-y for x,y in zip(a,(4,4))))
        assert min(q_new)>0 and price(a,H,q_new)==(4,4)
        e=2-q_new[0]
        assert 6*e/(1+5*e)==b
        hits.append(q_new)
assert hits[0]==(2,F(10,3)) and hits[-1]==(F(7,4),F(7,2))
assert min(q for q,z in hits)==F(7,4) and max(q for q,z in hits)==2
print('PASS: full-law witnesses, both shape boundaries, 37 curvature checks, and exact price-cut bounds')
```

**AI-assisted contribution. Verification:** exact rational fixture, citation verification, and lab layout validation run locally. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/311 — MathEconLib #311: bounded exclusion example
[2] https://github.com/matheconlib/matheconlib/issues/400 — MathEconLib #400: admissible-set preimage for a binary instrument
[3] https://github.com/matheconlib/matheconlib/pull/419 — MathEconLib PR #419: identified-slopes preimage
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Econometrics/BoundedExclusion.lean — MathEconLib bounded-exclusion source at the research pin
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/27 — EconSolve PR #27: bounded-exclusion IV with a weak first stage
[6] https://www.diw.de/documents/dokumentenarchiv/17/42249/2004-071-V01.pdf — Zanchettin, Differentiated duopoly with asymmetric costs, §2: quadratic demand and substitutes
