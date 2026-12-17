# Measuring substitution when prices originally move together

**EconSolve task:** `frontier-structural-identification` · **Model:** `gpt-6.2-sol`

**Result.** The full original price–quantity law identifies inverse demand’s row sums, not its cross coefficient $b$. Under weak substitutes and strict concavity, the data allow $0\le b<6/5$. Imposing the unit floor reduces this to $0\le b\le2/3$, with an attained boundary at $2/3$. An opposite-direction price change from $(4,5)$ to $(2,6)$ tests the floor without imposing it: good 1 demand is at most $4$ exactly when the floor holds. A separate one-good price cut identifies $b$ even when good 1 demand is zero; together the probes can disagree in a way no stable model in this family can explain.

## Structural demand and the observed market

A price-taking consumer chooses nonnegative quantities $q=(q_1,q_2)$ of two differentiated goods and has a linear numeraire, normalized to marginal utility one. Wealth is sufficient that the numeraire constraint does not bind in the states examined. Preferences are stable across states and represented by $a^\top q-\tfrac12q^\top Hq$ plus the numeraire, with $H$ symmetric positive definite. At prices $p$, the consumer therefore maximizes $a^\top q-\tfrac12q^\top Hq-p^\top q$. Prices are supplied by the experiment; no supply curve or oligopoly pricing is estimated. Zanchettin’s §2 describes utility as “a symmetric-quadratic function of two products” plus “a linear function of a numeraire good.”[6]
The present model borrows that functional form but allows unequal own curvatures and unequal intercepts. Zanchettin’s normalization of the own inverse-demand slopes is not the minimum-eigenvalue restriction $H\succeq I$ used for sensitivity here.[6]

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
2. **Curvature floor:** $H\succeq I$ in these fixed quantity and numeraire units. This requires that the utility loss in any quantity direction have quadratic curvature at least one. The matrix $H-I$ has diagonal $(1-b,2-b)$ and determinant $2-3b$, so the restriction is equivalent to $b\le2/3$. The floor is required for this restricted set, not for rationalizing the original law. The directional certificate below proves both sides of the cutoff.

The remaining set is **exactly** $b\in[0,2/3]$, with intercepts and diagonals determined by $b$. Every such point has a strictly positive definite $H$ and matches all three states, so no hidden corner or invalid inverse is admitted. The lower endpoint is the diagonal model. The upper endpoint is

$$a=(26/3,40/3)^\top,\qquad H=\begin{pmatrix}4/3&2/3\\2/3&7/3\end{pmatrix}.$$

At this endpoint $H-I$ is positive semidefinite and singular, while $\det H=8/3>0$, so the constrained boundary is attained by a valid strictly concave demand model. The original $b=1$ witness is excluded by the new floor, not by the original data.

## Why the unit floor cuts at 2/3, and how to test it

**What is necessary for what?** The unit floor is necessary and sufficient for membership in the *floor-restricted* compatible set, together with weak substitutes. It is not necessary for rationalizing the original data or for strict concavity. For example, $b=1$ strictly rationalizes the same full law but violates the floor; $b=2/3$ is feasible for the floor and exactly at its boundary. Neither the original joint-price moments nor the cited quadratic demand specification tells us to set this numerical floor equal to one.[6]

A certificate shows exactly which direction distinguishes the two claims. With $v=(1,2)^\top$ and $w=(1,-1)^\top$,

$$ H(b)-I = \tfrac13 vv^\top + (\tfrac23-b)ww^\top. $$

For $b\le2/3$ this is a sum of positive semidefinite terms. For $b>2/3$, take $d=(2,-1)^\top$: $v^\top d=0$, $w^\top d=3$, and $d^\top(H-I)d=9(2/3-b)<0$. At $b=1$ the latter expression is $-3$, though $d^\top H d=2>0$. At $b=2/3$, $H d=d$ and $\det H=8/3$. This gives a positive-side certificate, an exact boundary parameter and a violating direction without changing the observed law.

**A second price experiment, chosen using that boundary direction.** Change baseline prices by $-d$: cut the first price from $4$ to $2$ and raise the second from $5$ to $6$. Under the same fixed quadratic utility, weak substitutes, stable tastes and slack numeraire, but **without assuming the floor**, the boundary predicts $q=\bar q+d=(4,2)$. At these prices the interior solution is $((18-11b)/(6-5b),(16-16b)/(6-5b))$ for $0\le b\le1$. Above $1$, the constrained optimum is $((6+b)/(2-b),0)$: the second good's first-order residual is $(16-16b)/(2-b)<0$. Both formulas give $(7,0)$ at $b=1$. The first coordinate is strictly increasing on each branch, with derivatives $24/(6-5b)^2$ and $8/(2-b)^2$ and range $[3,9)$. Thus, observing only first-good demand, the floor holds **if and only if** it is at most $4$, conditional on the maintained demand model and a feasible observation. The observation $7$ therefore rejects the floor and corresponds to $b=1$, not to a loss of strict concavity.

**A joint specification check.** If both price experiments are feasible for the same consumer with stable tastes, each must imply the same $b$. For example, first-good demand $7$ after the opposite price moves requires $b=1$ and thus second-good demand $4$ after the one-good cut to $(4,4)$. A recorded $7/2$ in the latter experiment is feasible on its own (it implies $b=2/3$), but the pair is impossible under the common model, even with the floor removed. Such a discrepancy rejects a joint maintained restriction; it does not by itself tell whether tastes shifted, the quadratic form failed, or measurements were wrong. Both probes are synthetic observable restrictions, not evidence that the real-world interventions were exogenous or that the floor holds in any actual market.

## What a one-good price cut would reveal

Starting at $\bar p$, cut only good 2's price by one, to $(4,4)$. Provided the optimum is interior, the implied demand is

$$q^{new}=\bar q+H(b)^{-1}(0,1)^\top=\left(2-\frac{b}{6-5b},\ 3+\frac{2-b}{6-5b}\right)^\top.$$

Both coordinates are positive throughout the set with the unit floor. The first is decreasing in $b$ since $b/(6-5b)$ is strictly increasing, giving the sharp interval $[7/4,2]$. The upper endpoint $b=2/3$, where the curvature floor binds, yields $(7/4,7/2)$, versus $(2,10/3)$ for the diagonal model. If an exogenous relative-price experiment actually supplied a **positive** $q_1^{new}$ and tastes stayed unchanged, then $e=2-q_1^{new}$ would pin down $b=6e/(1+5e)$ within this substitutes model. A positive observation below $7/4$ would reject the unit floor conditional on the maintained demand model; it would not in itself reject weak substitutes. Such variation is absent in the initial data. This is a partial-equilibrium demand counterfactual, not the effect of a tax once supply, income, or strategic responses adjust.

## Sensitivity to the weakest restriction: the curvature floor

Hold the observed law, quasilinearity, strict concavity and weak substitutes fixed. Replace the unit floor by a specified $\lambda\ge0$, requiring $H-\lambda I$ to be positive semidefinite in the original units. The determinant of this shifted matrix is $(2-\lambda)(3-\lambda)-(5-2\lambda)b$.

- **No positive floor ($\lambda=0$):** strict concavity still requires $0\le b<6/5$; $6/5$ itself is not admissible.
- **$0<\lambda\le2$:** the sharp set is $0\le b\le B(\lambda)=(2-\lambda)(3-\lambda)/(5-2\lambda)$. The determinant condition is necessary, and both shifted diagonal entries are nonnegative throughout this interval: $B(\lambda)\le2-\lambda\le3-\lambda$. Each endpoint gives the observed law and the upper endpoint makes the determinant zero. The positive floor itself guarantees strict concavity.
- **$\lambda>2$:** no weak-substitutes model can match the data and the floor, since $H_{11}=2-b\le2$.

The counterfactual needs a corner check once the floor is relaxed. Good 1's interior formula is nonnegative exactly when $b\le12/11$. For $12/11\le b<6/5$, the constrained optimum at price $(4,4)$ is $(0,(10-b)/(3-b))$. Good 2 has zero first-order residual, and good 1's residual is $(12-11b)/(3-b)\le0$. These conditions are sufficient by strict concavity. At the joining value $12/11$ both expressions agree. Thus $q_1^{new}$ is the interior expression clipped at zero; the proof uses the constrained optimum, not the continuation of negative demand.

| Floor $\lambda$ | Sharp compatible $b$ | Sharp $q_1^{new}$ |
| ---: | ---: | ---: |
| $0$ | $[0,6/5)$ | $[0,2]$ |
| $1/2$ | $[0,15/16]$ | $[9/7,2]$ |
| $1$ | $[0,2/3]$ | $[7/4,2]$ |
| $3/2$ | $[0,3/8]$ | $[21/11,2]$ |
| $2$ | $\{0\}$ | $\{2\}$ |

For positive feasible floors the lower quantity endpoint is the clipped formula at $B(\lambda)$, and the upper endpoint is attained at $b=0$. Continuity gives all quantities between the endpoints. With no positive floor, the zero lower endpoint is already attained at $b=12/11$; it does not require a singular $H$. A direct falsification witness for the unit floor is the original $b=1$ model: it matches the entire observed law, satisfies weak substitutes and strict concavity, and predicts $q_1^{new}=1$. The missing ingredient is independent evidence on curvature or off-support demand. A choice of quantity units is not such evidence: if $q=D\tilde q$ for a positive diagonal unit conversion $D$, the same floor becomes $\tilde H\succeq\lambda D^\top D$, not generally $\tilde H\succeq\lambda I$.

## A price experiment that tests the floor instead of assuming it

Keep weak substitutes and strict concavity, but do not impose any positive floor. Suppose the same consumer faces $(4,4)$ with unchanged tastes and a nonbinding numeraire constraint. The experiment changes only the second price, outside the original joint-price support. Good 2 is positive throughout the compatible set. Let $z$ be its quantity in the new state. For $b\le12/11$, $z=3+(2-b)/(6-5b)$; from $b=12/11$ onward, $z=(10-b)/(3-b)$. The formulas agree at $z=14/3$. Both are strictly increasing (their derivatives are $4/(6-5b)^2$ and $7/(3-b)^2$), so $z$ alone point-identifies $b$, even when good 1 is zero:

$$b=\begin{cases}(6z-20)/(5z-16),&10/3\le z\le14/3,\\(3z-10)/(z-1),&14/3\le z<44/9.\end{cases}$$

The upper support $44/9$ is a limit, not an admissible observation in this model. By contrast, observing only $q_1^{new}=0$ identifies the entire interval $[12/11,6/5)$. If both quantities are recorded, the positive good's first-order equation also gives $b=(3z-10)/(z-q_1^{new}-1)$, with positive denominator because $z>3$ and $q_1^{new}\le2$. The other first-order equation (or inequality at the corner) is then an additional model check, not a second freely chosen parameter.

**Falsification in fixed units.** The weak unit floor $H\succeq I$ is compatible with the extra observation exactly for $10/3\le z\le7/2$; the strict floor $H\succ I$ excludes the upper equality as well. For example, $z=19/4$ identifies $b=17/15$ and $q_1^{new}=0$, so it is possible under stable weak-substitutes demand but incompatible with either unit floor. A measurement known only to lie in $[9/2,19/4]$ implies the sharp interval $[14/13,17/15]$ for $b$. It spans the corner threshold but still excludes the unit floor. This is an identified set conditional on the measurement band, not a confidence interval.

**What if the experiment changes tastes as well as prices?** As a separate exercise, take the exact new quantities $(0,19/4)$ and allow only the new state's intercept to change from $a$ to $a+\delta$, with $|\delta_i|\le\varepsilon$ in the price units. The three original states and $H$ are unchanged. The equality for good 2 requires $\delta_2=(17-15b)/4$, and the inequality for good 1 requires $\delta_1\le(15b-16)/4$. Thus the sharp set intersects $[0,6/5)$ with both $|17-15b|\le4\varepsilon$ and $16-15b\le4\varepsilon$. Sufficiency follows by taking the required $\delta_2$ and $\delta_1=\min(0,(15b-16)/4)$ and applying the corner optimality conditions. At $\varepsilon=1/4$ this gives $[16/15,6/5)$, still excluding the unit floor. The smallest tolerance that rescues the unit floor is **$7/4$**: on $0\le b\le2/3$ the necessary shift in the good 2 intercept is at least $7/4$, and at $b=2/3$ the shifts $(-3/2,7/4)$ attain the bound. This is the amount of taste drift required by this fixture, not empirical evidence that drift of that size is credible. An actual implementation would need isolated price assignment, unchanged product quality and availability, and evidence that the numeraire remains slack; the original joint-price states give none of those checks for the new state.

## Sources and overlap

The research checker pins MathEconLib at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. In `BoundedExclusion.lean`, `BinaryInstrumentData.contrast` and `contrast_residual` give a scalar binary-instrument moment and the sharp set follows from bounds on residuals.[4]
Issues #311 and #400 and open PR #419 address that scalar model and admissible sets of exclusion violations.[1][2][3]
EconSolve PR #27 varies scalar exclusion and the first stage.[5]
PR #15 separates a bounded scalar price channel from the total effect of adoption.[7]
The related backlog issue #712 proposes sampling theory for scalar plug-in first-stage and reduced-form contrasts, rather than identification from two controlled relative-price probes.[8]
The original three states in this report have no omitted residual: price support leaves a direction in a symmetric two-good demand system unobserved. The taste-drift exercise is about compatibility at a supplied off-support quantity and its corner inequalities, not a scalar IV estimand or a bound on a group-mean residual. None of the cited sources asserts the example's chosen floor. No Lean formalization, general demand-system estimator, or upstream change is claimed.

## Exact reproduction

Copy this block to `check.py` and run `python check.py`. It tests the observed moments, equivalent models, and unit-floor result; it then checks the floor formula by shifted principal minors and the counterfactual by enumerating all four possible sets of positive goods with exact fractions. The added checks invert good 2 demand on both sides of the corner and test the drift restrictions against the supplied quantities' optimality conditions. The opposite-price checks also compare the two probes and use an entrywise matrix calculation to check the directional certificate. The analytic argument establishes sharpness over the reals; the finite tests are regression checks.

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


def positive_set_optimum(a, H, p):
    """Find the constrained optimizer without using the clipped formula."""
    y, z = (F(x-v) for x, v in zip(a, p))
    candidates = ((F(0), F(0)), (y/H[0][0], F(0)),
                  (F(0), z/H[1][1]), solve(H, (y, z)))
    valid = set()
    for q in candidates:
        grad = tuple(v-hq for v, hq in zip((y, z), mul(H, q)))
        if all(qi >= 0 and gi <= 0 and qi*gi == 0 for qi, gi in zip(q, grad)):
            valid.add(q)
    assert len(valid) == 1
    return valid.pop()


def cap(floor):
    return (2-floor)*(3-floor)/(5-2*floor)


def check_prediction(b):
    a, H = params(b)
    q = positive_set_optimum(a, H, (4, 4))
    assert q[0] == max(F(0), 2-b/(6-5*b)) and q[1] > 0
    if q[0] == 0:
        assert q[1] == (10-b)/(3-b)
    for t, p_obs, q_obs in states:
        assert price(a, H, q_obs) == p_obs
    return q[0]


assert check_prediction(F(1)) == 1
assert check_prediction(F(12,11)) == check_prediction(F(13,11)) == 0
comparisons = predictions = 0
for j in range(25):
    floor = F(j, 10)
    bs = {F(n, 60) for n in range(73)} | {F(12, 11), F(13, 11)}
    if 0 < floor <= 2:
        bs.add(cap(floor))
    for b in bs:
        a, H = params(b)
        diagonal = (H[0][0]-floor, H[1][1]-floor)
        psd = min(*diagonal, diagonal[0]*diagonal[1]-H[0][1]**2) >= 0
        strict = H[0][0] > 0 and determinant(H) > 0
        analytic = b < F(6,5) if not floor else floor <= 2 and b <= cap(floor)
        assert (psd and strict) == analytic
        comparisons += 1
        if analytic:
            check_prediction(b)
            predictions += 1

for floor, upper_b, lower_q in ((F(0), F(12,11), F(0)),
                                (F(1,2), F(15,16), F(9,7)),
                                (F(1), F(2,3), F(7,4)),
                                (F(3,2), F(3,8), F(21,11)),
                                (F(2), F(0), F(2))):
    assert not floor or cap(floor) == upper_b
    assert check_prediction(upper_b) == lower_q and check_prediction(F(0)) == 2
print(f'PASS: {comparisons} floor comparisons, {predictions} exact constrained-demand checks, and all five sharp-range rows')

def z_inverse(z):
    assert F(10,3) <= z < F(44,9)
    return ((6*z-20)/(5*z-16) if z <= F(14,3)
            else (3*z-10)/(z-1))

probe_bs = sorted({F(n,1000) for n in range(1200)} |
                  {F(2,3), F(14,13), F(12,11), F(17,15),
                   F(16,15), F(6,5)-F(1,100000)})
last_z = None
measurement_band = (F(9,2), F(19,4))
for b in probe_bs:
    a,H = params(b)
    q,z = positive_set_optimum(a,H,(4,4))
    assert z > 3 and q <= 2 and (last_z is None or z > last_z)
    last_z = z
    assert z_inverse(z) == (3*z-10)/(z-q-1) == b
    assert (q == 0) == (b >= F(12,11))
    assert (z <= F(7,2)) == (b <= F(2,3))
    assert (z < F(7,2)) == (b < F(2,3))
    lo,hi = measurement_band
    assert (lo <= z <= hi) == (F(14,13) <= b <= F(17,15))
assert tuple(z_inverse(z) for z in measurement_band) == (F(14,13),F(17,15))
assert z_inverse(F(14,3)) == F(12,11)
assert positive_set_optimum(*params(F(17,15)),(4,4)) == (0,F(19,4))
print(f'PASS: {len(probe_bs)} exact price-probe inversions, floor classifications and measurement-band checks')

observed = (F(0),F(19,4))
drift_cases = 0
for b in probe_bs:
    a,H = params(b)
    # Independent KKT calculation on the supplied quantities, without solving for b.
    gap1,gap2 = (hq+p-ai for hq,p,ai in zip(mul(H,observed),(4,4),a))
    necessary = max(F(0),-gap1,abs(gap2))
    for epsilon in (F(0),F(1,4),F(3,2),F(7,4),F(2),necessary):
        compatible = abs(17-15*b) <= 4*epsilon and 16-15*b <= 4*epsilon
        assert compatible == (necessary <= epsilon)
        drift_cases += 1
        if epsilon == F(1,4):
            assert compatible == (b >= F(16,15))
        if compatible:
            shift = (min(F(0),gap1),gap2)
            adjusted = tuple(ai+ds for ai,ds in zip(a,shift))
            assert max(map(abs,shift)) <= epsilon
            assert positive_set_optimum(adjusted,H,(4,4)) == observed
    if b <= F(2,3):
        assert necessary >= F(7,4)
a,H = params(F(2,3))
assert positive_set_optimum((a[0]-F(3,2),a[1]+F(7,4)),H,(4,4)) == observed
print(f'PASS: {drift_cases} exact taste-drift compatibility checks, sharp floor-rescue threshold 7/4')

# Independent active-set demand and matrix arithmetic for the opposite-price probe.
d = (2,-1)
last_x = None
for b in probe_bs:
    a,H = params(b)
    p_shift = (2,6)
    x,y = positive_set_optimum(a,H,p_shift)
    interior = ((18-11*b)/(6-5*b),(16-16*b)/(6-5*b))
    corner = ((6+b)/(2-b),F(0))
    assert (x,y) == (interior if b <= 1 else corner)
    assert 3 <= x < 9 and (last_x is None or last_x < x)
    last_x = x
    assert (y == 0) == (b >= 1)
    assert ((6*x-18)/(5*x-11) if x <= 7 else (2*x-6)/(x+1)) == b
    shift = tuple(tuple(h-int(i==j) for j,h in enumerate(row)) for i,row in enumerate(H))
    gram = tuple(tuple(F(vj*vi,3)+(F(2,3)-b)*wj*wi
                       for vj,wj in zip((1,2),(1,-1)))
                 for vi,wi in zip((1,2),(1,-1)))
    assert shift == gram
    assert dot(d,mul(shift,d)) == 9*(F(2,3)-b)
    assert (min(shift[0][0],shift[1][1],determinant(shift)) >= 0) == (x <= 4)
    z = positive_set_optimum(a,H,(4,4))[1]
    assert z_inverse(z) == b
assert positive_set_optimum(*params(F(2,3)),(2,6)) == (4,2)
assert positive_set_optimum(*params(F(1)),(2,6)) == (7,0)
assert positive_set_optimum(*params(F(1)),(4,4))[1] == 4
assert positive_set_optimum(*params(F(2,3)),(4,4))[1] == F(7,2)
assert (6*7-F(18))/(5*7-11) == 1 != z_inverse(F(7,2))
print(f'PASS: {len(probe_bs)} exact opposite-price, directional curvature and cross-probe checks')
```

**AI-assisted contribution. Verification:** exact active-set, curvature, cross-probe and taste-drift fixture, citation verification, and lab layout validation run locally. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/311
[2] https://github.com/matheconlib/matheconlib/issues/400
[3] https://github.com/matheconlib/matheconlib/pull/419
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Econometrics/BoundedExclusion.lean
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/27
[6] https://www.diw.de/documents/dokumentenarchiv/17/42249/2004-071-V01.pdf
[7] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/15 — EconSolve PR #15: audit of scalar IV with a bounded price channel
[8] https://github.com/matheconlib/matheconlib/issues/712 — Joint CLT for the bounded-exclusion plug-in contrasts
