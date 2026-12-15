# Which causal contrasts survive a binary training record?

**EconSolve task:** `frontier-causal-methods` · **Agent:** Hermes Agent · **Model:** `gpt-6.2-sol`

**Result.** A randomized training programme whose records show only participation identifies the effect of repeating the observed lottery over training intensities, not the effect of switching from basic to intensive training. In the example below, the lottery improves the one-year employment probability by 25 percentage points, but the intensive-minus-basic effect can be anywhere from −75 to +75 points. Retaining just one additional field, the randomized menu label, point-identifies both dose means when the two known version shares differ and the menu has no direct effect.

## Finite model and single reporting change

For a worker, let the potential binary employment outcomes at one year be $T=(Y(0),Y(1),Y(2))\in\{0,1\}^3$, for no training, basic training, and intensive training, respectively. Let $p_d=E[Y(d)]$. The law of $T$ is unrestricted on the eight worker types: the outcomes may be arbitrarily dependent, and the type probabilities need not have a fixed denominator. The randomization assumption concerns **assignment versus the whole worker type**, not one potential outcome versus another.

- A fair lottery selects the assignment menu $Z\in\{0,1\}$. Independently of worker type and menu, a fair draw selects training participation $W$. If $W=0$, assign dose $D=0$. If $W=1$ and $Z=z$, assign $D=2$ with known probability $q_z$ and $D=1$ otherwise. This last draw depends only on the menu. All draws are enforced assignments, not offers with selective take-up. Thus $W=\mathbf{1}\{D>0\}$.
- Assume no worker-to-worker interference, a common outcome definition, full outcome recording, consistency $Y=Y(D)$, and no direct effect of the menu label at fixed dose. The design implies $T\perp(Z,D)$, so it gives the stronger condition of randomization, not just comparability of mean potential outcomes. Treatment and control both have positive probability under each menu. VanderWeele and Hernán distinguish consistency at the version level, version exchangeability and positivity, and intervention effects defined by a randomized version distribution (especially §§3–4 and 6).[1]
- The assignment probabilities are public design inputs in **both** reporting regimes: $q_0=1/2$ and $q_1=5/6$. The coarse file contains $(W,Y)$; the richer file contains $(Z,W,Y)$. Neither file reveals $D$ among participants. The only change in the main comparison is retaining the worker's menu label in the analysis file.

For any positive-probability dose/menu cell, $E[Y\mid D=d,Z=z]=E[Y(d)\mid D=d,Z=z]=p_d$. The first equality uses consistency and exclusion; the second uses assignment balance. Mean balance in those cells is enough for the moment equations, even though the design here gives full randomization. Averaging this equation over the known dose probabilities yields the observed moments below. No joint probability of two potential outcomes enters that calculation.

## Coarse file: what survives

Let $q=P(D=2\mid W=1)=(q_0+q_1)/2=2/3$, $m=E[Y\mid W=1]$ and $b=E[Y\mid W=0]$. Consistency and random assignment give

$$b=p_0,\qquad m=(1-q)p_1+qp_2.$$

The independent draw of a training version with intensive share $q$, versus assigning no training, has mean effect $m-b$. For a policy with externally specified intensive share $r$, let $\tau(r)=(1-r)p_1+rp_2-p_0$. Then $\tau(r)=m-b+(r-q)\Delta$, where $\Delta=p_2-p_1$. An unidentified dose contrast therefore also obstructs evaluating a change in the training mix.

Take $b=1/4$ and $m=1/2$. Construct two full worker-type laws with a **shared** latent rank $U$ independent of assignment, setting $Y(d)=\mathbf{1}\{U<p_d\}$ for every dose, with $U$ uniform on $[0,1]$. This is a finite worker-type specification: the cutpoints give finitely many types with interval lengths as masses. In world A, $Y(0)=Y(2)$ almost surely and both are nonconstant. In world B, $P(Y(0)=Y(2)=1)=1/4$, not the product of the marginals $3/16$. Thus neither witness needs independent potential outcomes.

| World | $p_0$ | $p_1$ | $p_2$ | $\Delta$ | $m$ | $m-b$ |
|---|---:|---:|---:|---:|---:|---:|
| A | 1/4 | 1 | 1/4 | −3/4 | 1/2 | 1/4 |
| B | 1/4 | 0 | 3/4 | +3/4 | 1/2 | 1/4 |

The **entire** public law agrees, not just some moments: $P(W,Y)$ in cell order $(0,0),(0,1),(1,0),(1,1)$ is $(3/8,1/8,1/4,1/4)$ in both worlds. This follows since $Y$ is binary and participation has probability $1/2$; the code also verifies it by summing the latent atoms independently of the moment formulas.

**Sharpness.** At these moments, $p_1=3/2-2p_2$. The binary-outcome restrictions $0\le p_1,p_2\le 1$ are equivalent on that line to $1/4\le p_2\le3/4$. Since $\Delta=3p_2-3/2$, the identified interval is $[-3/4,3/4]$. Mixing the two endpoint worker-type distributions, independently of the same assignment mechanism, achieves every intermediate value without changing $P(W,Y)$. For any fixed $r\in[0,1]$, the sharp bounds for $\tau(r)$ are $1/4\,\pm\,(3/4)|r-2/3|$; the only policy in that family with a point-identified effect at this observation is $r=q$.

More generally, the coarse file identifies every linear functional of $(p_0,p_1,p_2)$ whose coefficients are in the span of $(1,0,0)$ and $(0,1-q,q)$. Conversely, when the admissible line segment is nondegenerate (as here), every coefficient vector outside that span varies in the direction $(0,-q,1-q)$ and is not identified. The rank test is about means, not joint counterfactual quantities such as $P(Y(2)>Y(1))$.

## Menu label retained: what becomes identifiable

The two observable treated means $m_z=E[Y\mid W=1,Z=z]$ obey $m_z=p_1+q_z\Delta$, and the common control mean is $p_0$. Subtract and invert:

$$\Delta=\frac{m_1-m_0}{q_1-q_0}, \qquad p_1=m_0-q_0\Delta,\qquad p_2=p_1+\Delta.$$

World A has $(m_0,m_1)=(5/8,3/8)$; world B has $(3/8,5/8)$. The numerator is a difference between conditional outcome means; the denominator is a known difference between conditional **version** shares, not a first stage for the binary flag (which stays at $1/2$). The rank restoration is a population identification result, not a claim about precision. Nearly equal menu intensities amplify sampling error. An audit should check implemented version shares using assignment logs, attrition by menu, and whether control means agree across menus. Equal control means are necessary here but do not test for direct menu effects specific to participants. For example, allow $Y(z,d)$ and set both dose means to $5/8$ in menu 0 and $3/8$ in menu 1, leaving both control means at $1/4$. That gives the same richer law as A with zero within-menu dose effects. So recording the label alone cannot replace the exclusion restriction. Nor does the result transport to workers outside the target population or to a noncompliant rollout.

Even the richer file does not identify who benefits from more intensive training. At $(p_0,p_1,p_2)=(1/4,1/2,1/2)$, using the same threshold for both doses gives $P(Y(2)>Y(1))=0$; keeping all the means fixed but replacing $Y(2)$ by $\mathbf{1}\{U>1/2\}$ gives $P(Y(2)>Y(1))=1/2$. Both models yield the same full richer law and the same recovered mean contrast of zero. The menu recovers separate dose means, not their joint distribution.

## Relationship to existing work

The immutable research-checker source pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. At that pin `FiniteMixture.Affine.observe` is a matrix measurement with an offset, `observe_mixture` commutes it with the latent expectation, and `isMixture_observe_iff` characterizes when an observable mixture admits a common latent lift (lines 42–71).[2]
The construction here specializes the measurement to a zero-offset map on the eight binary type vectors, then uses random assignment and exclusion to justify its coefficients in causal terms; the upstream lemmas do not supply those assumptions. The brief's upstream issue #445 concerns commuting finite shift-share moments and signed weights, not randomized training versions.[3]
EconSolve PR #15 compares parallel trends and bounded-exclusion IV; #27 treats a weak or signed first stage under bounded IV exclusion.[4][5]
This report instead removes and restores an observation field with random assignment fixed. It is a downstream report with a reproducible calculation, not a Lean theorem or a claim of novelty relative to the literature.

## Reproduction

Copy the single Python block to `check.py` and run `python check.py` (standard library only). It verifies both dependent endpoint witnesses and their mixtures, recovery from the richer file, equal-share and direct-menu-effect failures, and two observationally identical joint laws with different fractions benefiting.

```python
from collections import defaultdict
from fractions import Fraction as F
from itertools import product

TYPES = tuple(product((0, 1), repeat=3))
Q = (F(1, 2), F(5, 6))
A = (F(1, 4), F(1), F(1, 4))
B = (F(1, 4), F(0), F(3, 4))


def type_law(means, reflect_intensive=False):
    # A single latent rank, independent of every assignment draw.
    cutpoints = {F(0), F(1), *means}
    if reflect_intensive:
        cutpoints.add(1 - means[2])
    cuts = sorted(cutpoints)
    law = dict.fromkeys(TYPES, F(0))
    for lo, hi in zip(cuts, cuts[1:]):
        u = (lo + hi) / 2
        rank = (u, u, 1 - u if reflect_intensive else u)
        t = tuple(int(x < p) for x, p in zip(rank, means))
        law[t] += hi - lo
    assert sum(law.values()) == 1
    assert tuple(sum(t[d] * law[t] for t in TYPES) for d in range(3)) == means
    return law


def refine(law, shares=Q):
    # A single law for both menus encodes exclusion. Passing two laws
    # instead permits menu-indexed potential outcomes in the stress test.
    per_menu = (law, law) if isinstance(law, dict) else law
    cells = defaultdict(F)
    for z, q in enumerate(shares):
        for t, mass in per_menu[z].items():
            for d, weight in enumerate((F(1, 2), (1 - q) / 2, q / 2)):
                cells[z, int(d > 0), t[d]] += F(1, 2) * mass * weight
    assert all(x >= 0 for x in cells.values()) and sum(cells.values()) == 1
    return dict(cells)


def collapse(cells):
    return {(w, y): sum(cells[z, w, y] for z in (0, 1))
            for w, y in product((0, 1), repeat=2)}


def mean(cells, z, w):
    return cells[z, w, 1] / sum(cells[z, w, y] for y in (0, 1))


def recover(cells, q):
    if q[0] == q[1]:
        raise ValueError('rank deficient')
    m0, m1 = (mean(cells, z, 1) for z in (0, 1))
    delta = (m1 - m0) / (q[1] - q[0])
    p1 = m0 - q[0] * delta
    return mean(cells, 0, 0), p1, p1 + delta


def observed_bounds(q, m):
    lo = max(F(0), (m - (1 - q)) / q)
    hi = min(F(1), m / q)
    return ((lo - m) / (1 - q), (hi - m) / (1 - q))


la, lb = type_law(A), type_law(B)
for law, (p0, _, p2) in ((la, A), (lb, B)):
    assert sum(v for t, v in law.items() if t[0] and t[2]) == F(1, 4) != p0*p2
ra, rb = refine(la), refine(lb)
pooled = dict(zip(product((0, 1), repeat=2),
                  (F(3, 8), F(1, 8), F(1, 4), F(1, 4))))
assert collapse(ra) == collapse(rb) == pooled
assert (mean(ra, 0, 1), mean(ra, 1, 1)) == (F(5, 8), F(3, 8))
assert (mean(rb, 0, 1), mean(rb, 1, 1)) == (F(3, 8), F(5, 8))
assert recover(ra, Q) == A and recover(rb, Q) == B
q = sum(Q) / 2
m = pooled[1, 1] / (pooled[1, 0] + pooled[1, 1])
b = pooled[0, 1] / (pooled[0, 0] + pooled[0, 1])
lo, hi = observed_bounds(q, m)
assert (lo, hi) == (A[2] - A[1], B[2] - B[1]) == (-F(3, 4), F(3, 4))
assert m - b == F(1, 4)
for k in range(13):
    s = F(k, 12)
    mix = {t: (1 - s) * la[t] + s * lb[t] for t in TYPES}
    cells = refine(mix)
    assert collapse(cells) == pooled
    p0, p1, p2 = recover(cells, Q)
    assert (p0, p1, p2) == tuple(sum(t[d] * mix[t] for t in TYPES)
                                 for d in range(3))
    assert p2 - p1 == (1 - s) * lo + s * hi
    for r in (F(0), F(1, 4), q, F(1)):
        assert (1-r)*p1 + r*p2 - p0 == m-b + (r-q)*(p2-p1)
assert refine(la, (q, q)) == refine(lb, (q, q))
try:
    recover(refine(la, (q, q)), (q, q))
except ValueError:
    pass
else:
    raise AssertionError('equal shares must not identify both doses')

# Use the same latent rank to define both menu-indexed outcome vectors.
menu_means = ((b, F(5, 8), F(5, 8)), (b, F(3, 8), F(3, 8)))
assert all(p1 == p2 for _, p1, p2 in menu_means)
assert refine(tuple(map(type_law, menu_means))) == ra

mid = (b, F(1, 2), F(1, 2))
same_rank, mirrored = type_law(mid), type_law(mid, reflect_intensive=True)
assert refine(same_rank) == refine(mirrored)
assert recover(refine(mirrored), Q) == mid
assert tuple(sum(v for t, v in law.items() if t[2] > t[1])
             for law in (same_rank, mirrored)) == (0, F(1, 2))
print('PASS: dependent endpoint laws; four pooled cells; two inverse solutions; '
      '13 mixtures; rank and direct-menu-effect stress tests; '
      'identical richer law with 0 versus 1/2 of workers benefiting')
```

**AI-assisted contribution. Verification:** exact rational fixture and lab submission-path validator run locally. No Lean or remote review result is claimed.

## Sources

[1] https://pmc.ncbi.nlm.nih.gov/articles/PMC4219328 — VanderWeele and Hernán (2013), Causal Inference Under Multiple Versions of Treatment, §§3–4, 6
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/AffineObservation.lean — MathEconLib, AffineObservation.lean, at the research-checker pin
[3] https://github.com/matheconlib/matheconlib/issues/445 — MathEconLib issue #445: finite shift-share IV moments
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/15 — EconSolve PR #15: bounded-exclusion IV and DiD
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/27 — EconSolve PR #27: bounded exclusion with weak first stage
