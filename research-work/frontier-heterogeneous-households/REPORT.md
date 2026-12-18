# Two household marginals do not determine aggregate saving

**EconSolve task:** `frontier-heterogeneous-households` · **Model:** `gpt-6.2-sol`

With the same mean wealth, mean income, and even the same separate wealth and income distributions, aggregate saving can be anywhere in **$[0,1]$** in the example below. A representative household saves zero. The missing statistic is the share of households that have both high wealth and high income. For this fixed policy and transition, that share alone also determines the whole future path of aggregate saving. The report distinguishes applying the rule at mean cash from identifying mean saving with the two marginals. It also varies the saving rule and the income transition separately: an affine rule restores exact averaging, while changing the high-income persistence leaves current saving unchanged but changes next-period saving.

**Equality is a result, not an assumed restriction.** With the original cash menu and mean cash 2, the exact aggregation gap can be anything in $[0,1]$. If the feasible cash menu is instead $\{0,1,3,4\}$ and mean cash and the policy stay unchanged, the gap is bounded away from zero: its sharp interval is $[1/2,1]$. Observing positive mass on both strict sides of the kink directly rejects the mean-household shortcut; model primitives alone need not tell us which case applies.

## Model and assumptions

A unit mass of households is indexed by assets $a\in\{0,2\}$ and income $y\in\{0,2\}$. Within a period, a household receives $y$, has cash $x=a+y$ at a unit gross return on assets, and saves $s(x)=(x-2)_+$. That leaves consumption $c=\min(x,2)$ and no borrowing. QuantEcon gives the budget convention “$a_{t+1} + c_t \leq R a_t + Y_t$” and models the exogenous income driver as a Markov chain.[1]
Here $R=1$ and the budget holds with equality by construction. Neither the fixed rule nor the specific transition probabilities come from QuantEcon.
The values, target consumption of 2, and fixed rule are assumptions for this example, not estimates or an assertion that this is the optimal dynamic policy. The saving choice respects $0\le s(x)\le x$ and puts next-period wealth back in $\{0,2\}$. The mean household is a benchmark that applies the very same policy, defined on all nonnegative cash balances, to $(E[a],E[y])$; it need not be an actual household type.

Income next period depends only on this period's income, not separately on wealth or saving. Rows and columns of its transition matrix are ordered as $(0,2)$:

$$P=\begin{pmatrix}3/4&1/4\\1/4&3/4\end{pmatrix}.$$

Let $\mu$ be the joint distribution on $(0,0),(0,2),(2,0),(2,2)$. The next joint distribution is a finite mixture of transition rows: given $(a,y)$, next wealth is $a'=s(a+y)$, and next income is drawn from row $P_y$. This is the coordinate update in `FinDist.finMixture_pmf` at the pinned MathEconLib revision `c38cf7b41f22dac9a71272b2671ffc1fe923d284`.[2]
The law of total expectation for this representation is `FinDist.expect_finMixture`.[3]

## What averaging loses

Write $h=\mu(2,2)$. Only $(2,2)$ saves anything; it saves 2. Thus distributional aggregate saving is $S_D=2h$, whereas the mean household saves $S_R=(E[a]+E[y]-2)_+$. For any law with each high-type marginal equal to $1/2$, the joint law must have weights $(h,1/2-h,1/2-h,h)$ for $0\le h\le 1/2$. The means are $(1,1)$, so $S_R=0$ throughout. Every admissible $h$ is attained by its displayed weights; the interval of values for $S_D$ is therefore sharp.

| Coupling | Four joint weights in state order | Distribution $S_D$ | Mean household $S_R$ |
|---|---|---:|---:|
| Never both high | $(0,1/2,1/2,0)$ | $0$ | $0$ |
| Independent | $(1/4,1/4,1/4,1/4)$ | $1/2$ | $0$ |
| Always equal | $(1/2,0,0,1/2)$ | $1$ | $0$ |

### Exact equality condition

For any law on these four states, not only equal marginal laws, set $U=E[(x-2)_+]$ and $L=E[(2-x)_+]$. Then $E[x]-2=U-L$ and

$$S_D-S_R=U-(U-L)_+=\min(U,L).$$

**Apply the rule to positive-mass cash values only.** Equality holds if and only if all such cash values lie in $[0,2]$ or all lie in $[2,\infty)$. Either closed interval is allowed; cash precisely at 2 is in both. If there is positive mass strictly on both sides, both $U$ and $L$ are strictly positive, so the gap is strict, even when mean cash is exactly 2. On the four-state support the gap is $2\min\{\mu(0,0),\mu(2,2)\}$. For example, the equal cash lottery on $\{2,4\}$ has mean cash 3 and saves 1 under either calculation; the equal lottery on $\{0,4\}$ has mean cash 2, but saves 1 rather than 0. Nonzero dispersion alone is not the test.

Affineness is **not** imposed on the policy or on the population. The two one-sided cases are exactly those where the positive-mass cash hull lies in one affine segment. In particular the pinned `FiniteMixture.Affine.observe_mixture` says that a matrix measurement commutes with expectation under the same lottery.[6]
For the affine measurement $(a,y)\mapsto a+y$ this gives $E[x]=E[a]+E[y]$; it cannot be applied to the kinked saving rule across the threshold. The positive-part identity above handles that step directly. The source declaration is inspected, not used as a Lean proof of this result.

### Can the one-sided condition be verified from the mean?

No, in general. The one-sided support condition is **a testable characterization of equality, not a maintained assumption of the model**. With household cash observations and population weights, count positive mass strictly below and strictly above 2; ignore zero-weight types and put cash exactly at 2 in neither count. Two positive counts reject equality. One count equal to zero proves equality in the specified population. A sample with no observed crossing does not prove zero population mass. The budget convention and Markov income process motivate the setting; they do not imply a one-sided cash distribution, a threshold of 2, or the fixed policy used here.[1]

Here is what can be learned without household cash observations. Let $\mathcal X$ be the finite set of feasible cash values for the current period, whose endpoints are $L<H$. Allow zero mass at any feasible value. Fix only the cash mean $m\in[L,H]$ and a nonnegative threshold $k$; the policy is still $s(x)=(x-k)_+$. Do not fix separate wealth and income marginals in this calculation (the next section does that). For $v\le m\le w$, let $C_{v,w}(m)$ be the straight-line interpolation of $s(v)$ and $s(w)$ at $m$; if $v=w=m$, let it be $s(m)$. Let $x_-,x_+$ be the closest feasible values weakly below and above $m$. The sharp interval for the aggregation gap is

$$\left[C_{x_-,x_+}(m)-s(m),\ C_{L,H}(m)-s(m)\right].$$

Convexity puts $s$ weakly below the outer chord on $[L,H]$. It puts $s$ weakly above the affine extension of the adjacent chord outside $[x_-,x_+]$, by monotonicity of secant slopes. There are no feasible values strictly between these adjacent values; if $m$ itself is feasible, use a supporting line at $m$ instead. Take expectations of these two affine bounds. A two-point law with masses $(w-m)/(w-v)$ and $(m-v)/(w-v)$ at each indicated pair $(v,w)$ attains its bound (a point mass suffices when the pair coincides). Mixing the extremal laws preserves the mean and attains every intermediate gap. If only the interval $[L,H]$ is known, take the lower witness to be the point mass at $m$; the same upper bound applies. When $k$ is outside or at either endpoint of $[L,H]$, the saving rule is affine on the interval and both bounds are zero. A singleton cash menu also has zero gap.

On the original cash menu $\{0,2,4\}$ the lower gap is always zero, and the upper gap is $\min(m/2,(4-m)/2)$. With $m=2$, a population with cash always equal to 2 and a population split equally between cash 0 and 4 realize gaps of 0 and 1, respectively. Both can be lifted to the same separate asset and income marginals of the baseline. For a case in which a mean *can* reject equality without observing the realized cash distribution, change only the feasible cash menu to $\{0,1,3,4\}$ (asset types 0 and 1 and income types 0 and 3), retaining $k=2$ and $m=2$. Every compatible law must put positive mass on both sides; splitting equally between 1 and 3 or between 0 and 4 gives the sharp gap interval $[1/2,1]$. This second witness is a one-period diagnostic, not a claim that the altered wealth grid is invariant under saving.

### When do two marginals suffice? A sharp test with unequal gaps

For the current period only, allow arbitrary nonnegative low asset and income values $a_0,y_0$, positive gaps $A,B$ and a nonnegative cash threshold $k$. Keep the rule $s(x)=(x-k)_+$. Let $t=k-a_0-y_0$, $r=\Pr(a=a_0+A)$ and $z=\Pr(y=y_0+B)$. This is a static extension: for general gaps, the next-period assets need not stay in the initial support. The joint masses in low–low, low–high, high–low, high–high order are $(1-r-z+h,z-h,r-h,h)$. Nonnegativity gives the full feasible interval $h_-\le h\le h_+$, where $h_-=\max(0,r+z-1)$ and $h_+=\min(r,z)$.

Write $s_{ij}=s(a_0+iA+y_0+jB)$. Directly expanding the four weights gives

$$S_D(h)=(1-r-z)s_{00}+zs_{01}+rs_{10}+h\Delta,\qquad S_R=s(a_0+y_0+rA+zB),$$

where $\Delta=s_{11}-s_{10}-s_{01}+s_{00}$. The change in saving when assets rise by $A$ equals the length of the part of that cash interval strictly above the threshold. Comparing this change at high and low income gives $\Delta$ as the length of $[0,A]\cap[t-B,t]$: these are the asset increments pushed across the threshold by higher income. Equivalently,

$$\Delta=\max\{0,\min(A,B,t,A+B-t)\}.$$

Thus the sharp range is $[S_D(h_-),S_D(h_+)]$, with width $\Delta(h_+-h_-)$. For two nondegenerate marginals, the marginals alone determine mean saving exactly when the threshold is **not strictly inside** the feasible cash interval. If either marginal is degenerate the coupling is unique regardless of the threshold; this can identify $S_D$ without making it equal to $S_R$. For example, put all assets at 0, assign equal mass to incomes 0 and 4, and use $k=2$: the observed marginals identify $S_D=1$, but $S_R=0$. For nondegenerate, unequal marginals take $a_0=y_0=0$, $A=2$, $B=3$, $k=3$, $r=1/3$ and $z=3/4$. Only high–high cash yields strictly positive saving; the sharp interval is $[1/6,2/3]$ while $S_R=0$.

### How much state does the next period need?

With $z=\Pr(y=2)$, the new high-income share is $z'=1/4+z/2$. High wealth tomorrow comes only from today's high-high cell. Conditional on that cell, income stays high with probability $3/4$, so $h'=3h/4$. In fact the entire new law, in the same state order, is

$$\mu'=\big(1-z'-h/4,\ z'-3h/4,\ h/4,\ 3h/4\big).$$

Thus $(z,h)$ determines the full joint distribution **from the next period onward**, while $h$ alone determines $S_{D,t+k}=2(3/4)^k h_t$ for every $k\ge 0$. It need not carry enough information to predict income or consumption. The high-high cell is sufficient for saving because under this policy high wealth can never be reached from any other cell, and the income transition in that cell is fixed. Under a different policy or transition the same reduction need not work. With the tabulated starting laws, next aggregate saving is respectively $0,3/8,3/4$. Applying the policy to the true next-period means $(2h,1)$ still gives zero in all three cases. This comparison does not impose a separate law of motion on the representative household.

### Sensitivity: change the policy and the income process separately

Holding the policy and transition fixed *within* each coupling comparison isolates what the marginal data omit. It does not establish that the missing statistic or its persistence is invariant across specifications. To test both assumptions, let $J=1_{\{y=2\}}$, set $q=\Pr(J'=1\mid J=0)$ and $p=\Pr(J'=1\mid J=1)$, and use

$$s_{\lambda,\alpha}(x)=\lambda x+\alpha(x-2)_+,\qquad \lambda,\alpha\ge0,\quad 2\lambda+\alpha\le1.$$

Within each scenario these two policy coefficients and both transition rows are time-invariant, common to households, and independent of how their initial assets and income are coupled. The policy is weakly increasing and respects $0\le s(x)\le x$; $s(4)=4\lambda+2\alpha\le2$ keeps assets in $[0,2]$. Initial wealth still has only the two types $0,2$; after the first period intermediate assets can occur. Since $(a+2J-2)_+=aJ$ on this domain, the only extra moment needed beyond mean assets $m=E[a]$ and high-income share $z=E[J]$ is $w=E[aJ]$ for predicting mean saving and these moments. Conditional on current assets and income, saving is deterministic and the probability of high income next period is $q$ or $p$; taking expectations gives

$$\begin{aligned}
z'&=q+(p-q)z,\\
m'&=\lambda m+2\lambda z+\alpha w,\\
w'&=\lambda q(m-w)+p((\lambda+\alpha)w+2\lambda z).
\end{aligned}$$

Distributional saving is $S_D=m'$, not $m'-m$; we are reporting next assets (gross saving in the household budget), not net accumulation. The mean-household choice is $S_R=\lambda(m+2z)+\alpha(m+2z-2)_+$. The affine term cancels from $S_D-S_R$. If $\alpha=0$ equality holds for every law, and the two means suffice even along the whole future path. If $\alpha>0$ equality again holds exactly when the positive-mass cash values do not straddle 2 strictly. In the pure threshold family ($\lambda=0$), $w'=\alpha p w$. Then $w_0=2h$ on the initial two-wealth-type support and $S_{D,t}=2\alpha(\alpha p)^t h$. A transition with $p=0$ eliminates this coupling effect after date zero, even though period-zero nonidentification remains. No stationarity or lower bound on transition entries is required.

For the initial high-type marginals $(r,z)$, put $m=2r$ and $w=2h$. At any horizon the saving prediction is affine in $h$, so its extrema are attained at the two feasible couplings $h_-,h_+$. In fact the lower coupling always gives the lower saving path, even if high income is less persistent than a switch from low income. To see this, let $A_n,B_n$ be the date-$n$ expected saving attributable to one extra unit of starting assets at low and high income, respectively. Along any given income path the one-period asset multipliers are $\lambda$ and $\lambda+\alpha$; the terms due to income are unaffected by the initial asset shift. Thus $A_0=\lambda$, $B_0=\lambda+\alpha$, and

$$A_{n+1}=\lambda[(1-q)A_n+qB_n],\qquad B_{n+1}=(\lambda+\alpha)[(1-p)A_n+pB_n].$$

For $p\ge q$, $B_n\ge A_n$ follows by induction from ordered row averages. For $p<q$ and $\lambda>0$, let $C=(\lambda+\alpha)/\lambda$. If $1\le B_n/A_n\le C$, the ratio of the high-income to low-income row averages lies in $[1/C,1]$: the numerator is at least $A_n$, the denominator at most $B_n$, and the rows are oppositely ordered. Multiplying by $C$ proves the same ratio bounds at the next step. The base ratio is $C$. If $\lambda=0$, $A_n=0$ and $B_n\ge0$ directly. Moving from $h_-$ to $h_+$ transfers $2(h_+-h_-)$ units of initial mean assets from the low- to the high-income cell without changing either marginal. The sharp saving width at date $n$ is therefore $2(h_+-h_-)(B_n-A_n)$. The two endpoint laws attain the bounds and their mixtures attain every intermediate value at that date.

| Change one primitive at a time | Current and next-period distributional saving |
|---|---:|
| Equal marginals; $\lambda=1/4$, $\alpha=1/2$, $(q,p)=(1/4,3/4)$; opposed vs aligned coupling | $(1/2,1/2)$ vs $(1,7/8)$ |
| Same laws and income rows; switch off the kink ($\alpha=0$), keeping $\lambda=1/4$ | Both $(1/2,3/8)$ |
| Same aligned law and pure baseline threshold; replace $(q,p)=(1/4,3/4)$ by $(3/4,1/4)$ | $(1,3/4)$ becomes $(1,1/4)$ |

The first row has $S_R=1/2$ for both laws at date zero. With the same mixed policy and income rows, compare the opposed law with a law that starts everybody at zero assets but keeps $z=1/2$. Both have $h=0$, but their current saving is $1/2$ versus $1/4$. Thus $h$ alone stops being sufficient when the affine saving component is present. None of these comparisons reoptimizes the household policy or identifies a policy response to an income-process change.

## Overlap and limits

Upstream #464 proposes a general interface for Markov iteration and stationarity, while #514 compares monotone individually optimal saving in cash on hand to the behavior of cash under pension means testing.[4][5]
The research pin supplies the cited mixture and affine-measurement results, not this household saving model; the comparison was refreshed against upstream main `681e6261fa6e5f4b02b906759d7cae0260b52e6e`.[18]
The related open changes address finite Markov steps and stationarity (#582), the kernel-iteration bridge (#665), or order and stationary-law infrastructure (#669 and #668).[7][8][9]
The separate least-stationary-law draft and kernel-power regression do not add the household asset state.[12][10]
The related draft sequence #792 → #795 → #800 addresses convex/Lorenz order at a common mean, comparison with component means, and preservation of increasing concave order under finite mixtures, respectively.[15][13][14]
Those comparisons cover weak ordering, not the sharp feasible-menu gap at a supplied mean or the wealth–income coupling and fixed-policy forecast studied here.
EconSolve’s separate Markov report compares finite transition and stationarity results across revisions; its discounted dynamic-programming report concerns Bellman verification and deviations, not a joint asset–income saving rule.[11][16][17]
This result instead holds the policy and income process fixed and changes the *coupling* of assets and income. It derives an exact aggregation gap and tests a sufficient statistic for a specific prediction, without adding a transition API, claiming stationarity or welfare, or solving a market-clearing equilibrium. There is no Lean submission and no upstream edit.

## Reproduce

Save the block as `check.py` and run `python check.py` with standard-library Python. It enumerates all joint laws on the four states whose masses are multiples of $1/12$, independently mixes transition rows, and checks the closed-form formulas for four future periods. It then computes saving directly on 455 joint laws for each threshold-and-gap setting, groups the results by marginal pair, and checks the full observed range, policy-at-mean value, and strict-support boundary against the formulas. For this grid, fixed marginal pairs have endpoints on the same mass lattice, so those extrema are attained in the enumeration. The extension independently propagates full asset–income laws for four saving dates, starting from all 35 joint laws on the quarter-mass grid, under seven policies and sixteen income matrices. It compares the moment recursion with the direct sums at every step. It also groups the direct saving paths by the original asset and income marginals and compares every range with the endpoint paths and the difference in wealth multipliers. The final block also enumerates all one- or two-point vertices for each supplied mean, independently of the chord formula, and checks the strict-support diagnostic against directly enumerated laws. The derivations, not the finite grids, establish the claims for arbitrary real masses.

```python
from fractions import Fraction as F
from itertools import product

states = tuple(product((0, 2), repeat=2))


def policy(x):
    return max(0, x - 2)


def aggregate(mu):
    return sum(m * policy(a + y) for m, (a, y) in zip(mu, states))


def mean_choice(mu):
    return policy(sum(m * (a + y) for m, (a, y) in zip(mu, states)))


def advance(mu):
    return tuple(
        sum(m * (F(3, 4) if y == Y else F(1, 4))
            for m, (a, y) in zip(mu, states) if policy(a + y) == A)
        for (A, Y) in states
    )


counts = 0
for i, j, k in product(range(13), repeat=3):
    ell = 12 - i - j - k
    if ell < 0:
        continue
    mu = tuple(F(m, 12) for m in (i, j, k, ell))
    low_low, low_high, high_low, h = mu
    assert aggregate(mu) == 2 * h
    assert aggregate(mu) - mean_choice(mu) == 2 * min(low_low, h)
    assert (aggregate(mu) == mean_choice(mu)) == (low_low == 0 or h == 0)
    nxt = advance(mu)
    z_next = F(1, 4) + (low_high + h) / 2
    assert nxt == (1 - z_next - h / 4, z_next - 3*h / 4, h / 4, 3*h / 4)
    for horizon in range(1, 5):
        assert sum(nxt) == 1 and min(nxt) >= 0
        assert aggregate(nxt) == 2 * F(3, 4)**horizon * h
        nxt = advance(nxt)
    counts += 1

for h, now, later in ((F(0), F(0), F(0)),
                      (F(1, 4), F(1, 2), F(3, 8)),
                      (F(1, 2), F(1), F(3, 4))):
    mu = (h, F(1, 2) - h, F(1, 2) - h, h)
    assert tuple(sum(m * s[d] for m, s in zip(mu, states)) for d in (0, 1)) == (1, 1)
    assert (aggregate(mu), mean_choice(mu)) == (now, 0)
    assert (aggregate(advance(mu)), mean_choice(advance(mu))) == (later, 0)

assert counts == 455
print(f"PASS: {counts} joint laws, equality iff, four-period aggregation, and three equal-marginal witnesses")

# Direct enumeration tests the endpoint formulas without building laws from h.
from collections import defaultdict
from collections import namedtuple
Bounds = namedtuple("Bounds", "lo hi")
masses = [tuple(F(m, 12) for m in (i, j, k, 12-i-j-k))
          for i, j, k in product(range(13), repeat=3) if i+j+k <= 12]
law_checks = range_checks = settings = 0
for A, B in product((F(1, 2), F(2), F(3)), repeat=2):
    low_cash = F(1)
    cash = (low_cash, low_cash+B, low_cash+A, low_cash+A+B)
    # Half-unit thresholds from below the minimum to above the maximum.
    for k in (F(j, 2) for j in range(int(2 * (cash[-1] + 1)) + 1)):
        direct = tuple(max(0, x-k) for x in cash)
        t = k-low_cash
        slope = max(0, min(A, B, t, A+B-t))
        by_margins = defaultdict(set)
        s00, s01, s10, s11 = direct
        assert slope == s11-s10-s01+s00
        for mu in masses:
            ll, lh, hl, hh = mu
            r, z = hl+hh, lh+hh
            dist = sum(w*b for w, b in zip(mu, direct))
            cash_mean = sum(w*x for w, x in zip(mu, cash))
            rep = max(0, cash_mean-k)
            assert rep == max(0, low_cash+r*A+z*B-k)
            support = [x for w, x in zip(mu, cash) if w]
            strict = min(support) < k < max(support)
            assert dist >= rep and (dist > rep) == strict
            assert dist == (1-r-z)*s00+z*s01+r*s10+hh*slope
            by_margins[r, z].add(dist)
            law_checks += 1
        for (r, z), observed in by_margins.items():
            base = (1-r-z)*s00+z*s01+r*s10
            h_lo, h_hi = max(0, r+z-1), min(r, z)
            lo, hi = Bounds(min(observed), max(observed))
            assert (lo, hi) == (base + slope*h_lo, base + slope*h_hi)
            assert (lo < hi) == (0 < r < 1 and 0 < z < 1 and 0 < t < A+B)
            range_checks += 1
        settings += 1

# Unequal-gap and degenerate-marginal witnesses, from direct cell sums.
for cash, k, mu, expected, expected_rep in (
    ((0, 3, 2, 5), 3, (F(0), F(2, 3), F(1, 4), F(1, 12)), F(1, 6), 0),
    ((0, 3, 2, 5), 3, (F(1, 4), F(5, 12), F(0), F(1, 3)), F(2, 3), 0),
    ((0, 4, 2, 6), 2, (F(1, 2), F(1, 2), F(0), F(0)), F(1), 0),
):
    assert sum(mu) == 1 and min(mu) >= 0
    assert sum(w*max(0,x-k) for w,x in zip(mu,cash)) == expected
    assert max(0, sum(w*x for w,x in zip(mu,cash))-k) == expected_rep
print(f"PASS: {settings} settings, {law_checks} joint-law checks and {range_checks} sharp range checks; three explicit endpoint and degeneracy witnesses")

# Direct state enumeration versus the three-moment recursion.
from collections import defaultdict


def moment(law):
    return (sum(m for (a, J), m in law.items() if J),
            sum(m*a for (a, J), m in law.items()),
            sum(m*a for (a, J), m in law.items() if J))


def mixed_rule(x, lam, alpha):
    return lam*x + alpha*max(0, x-2)


def direct_step(law, lam, alpha, q, p):
    out = defaultdict(F)
    for (a, J), mass in law.items():
        x = a+2*J
        saving = mixed_rule(x, lam, alpha)
        assert 0 <= saving <= min(x, 2)
        pr = p if J else q
        for K, probability in ((False, 1-pr), (True, pr)):
            if probability and mass:
                out[saving, K] += mass*probability
    assert sum(out.values()) == 1 and min(out.values()) >= 0
    return out


def moment_step(state, lam, alpha, q, p):
    z, a, w = state
    return (q+(p-q)*z,
            lam*a+2*lam*z+alpha*w,
            lam*q*(a-w)+p*((lam+alpha)*w+2*lam*z))


def supports(weights):
    return dict(zip(product((0, 2), (False, True)), weights))


policies = ((0, 0), (0, 1), (0, F(1, 2)), (F(1, 4), F(1, 2)),
            (F(1, 4), 0), (F(1, 2), 0), (F(1, 8), F(1, 4)))
probs = (0, F(1, 4), F(3, 4), 1)
start_laws = [supports(tuple(F(u, 4) for u in (i, j, k, 4-i-j-k)))
              for i, j, k in product(range(5), repeat=3) if i+j+k <= 4]
steps = endpoints = 0
for (lam, alpha), q, p in product(policies, probs, probs):
    ranged = defaultdict(set)
    assert 0 <= 2*lam+alpha <= 1
    for initial in start_laws:
        law = initial
        state = moment(law)
        z, a, w = state
        r = a/2
        h = w/2
        direct_now = sum(m*mixed_rule(b+2*J, lam, alpha)
                         for (b, J), m in law.items())
        assert direct_now-mixed_rule(a+2*z, lam, alpha) == alpha*(w-max(0, a+2*z-2))
        if alpha == 0:
            assert direct_now == mixed_rule(a+2*z, lam, alpha)
        for n in range(4):
            law = direct_step(law, lam, alpha, q, p)
            state = moment_step(state, lam, alpha, q, p)
            assert moment(law) == state
            _, saved, _ = state
            if lam == 0:
                assert saved == 2*alpha*(alpha*p)**n*h
            ranged[r, z, n].add(saved)
            steps += 1
    low_coef, high_coef = lam, lam+alpha
    gaps = []
    for n in range(4):
        assert high_coef >= low_coef
        gaps.append(high_coef-low_coef)
        low_coef, high_coef = (lam*((1-q)*low_coef+q*high_coef),
                               (lam+alpha)*((1-p)*low_coef+p*high_coef))
    for (r, z, n), results in ranged.items():
        end_values = []
        for h in (max(0, r+z-1), min(r, z)):
            state = z, 2*r, 2*h
            for _ in range(n+1):
                state = moment_step(state, lam, alpha, q, p)
            end_values.append(state[1])
        assert (min(results), max(results)) == tuple(end_values)
        assert max(results)-min(results) == 2*(min(r, z)-max(0, r+z-1))*gaps[n]
        endpoints += 1

half = F(1, 2)
anti = supports((0, half, half, 0))
aligned = supports((half, 0, 0, half))
without_assets = supports((half, half, 0, 0))
assert moment(anti)[::2] == moment(without_assets)[::2] == (half, 0)

def saving_path(law, lam, alpha, q, p):
    first = direct_step(law, lam, alpha, q, p)
    second = direct_step(first, lam, alpha, q, p)
    return moment(first)[1], moment(second)[1]


q, p = F(1, 4), F(3, 4)
assert saving_path(anti, q, half, q, p) == (half, half)
assert saving_path(aligned, q, half, q, p) == (1, F(7, 8))
assert saving_path(without_assets, q, half, q, p)[0] == q
assert saving_path(anti, q, 0, q, p) == saving_path(aligned, q, 0, q, p) == (half, F(3, 8))
assert saving_path(aligned, 0, 1, q, p) == (1, p)
assert saving_path(aligned, 0, 1, p, q) == (1, q)
assert saving_path(aligned, 0, 1, 1, 0) == (1, 0)
assert steps == 15680 and endpoints == 11200
print(f'PASS: {steps} state-law steps and {endpoints} sharp path-range checks across {len(policies)} policies and {len(probs)**2} income matrices')

from fractions import Fraction as F
from itertools import combinations, product
from collections import defaultdict


def mean_chord(menu, cash_mean, k):
    def s(x):
        return max(0, x-k)

    def chord(a, b):
        return s(a) if a == b else ((b-cash_mean)*s(a)+(cash_mean-a)*s(b))/(b-a)

    x_lo = max(x for x in menu if x <= cash_mean)
    x_hi = min(x for x in menu if x >= cash_mean)
    return chord(x_lo, x_hi)-s(cash_mean), chord(min(menu), max(menu))-s(cash_mean)


# Independent audit: enumerate every vertex of the normalization-and-mean
# polytope. Any law with three positive cells admits a nonzero two-sided
# perturbation preserving mass and mean, so it is not a vertex.
def vertex_gaps(menu, mean, k):
    if mean in menu:
        yield F(0)
    for a, b in combinations(menu, 2):
        if a < mean < b:
            wb = (mean-a)/(b-a)
            wa = 1-wb
            assert wa*a + wb*b == mean
            yield wa*max(0, a-k) + wb*max(0, b-k) - max(0, mean-k)


mean_cases = 0
law_cases = 0
for values, k in product(((0, 2, 4), (0, 1, 3, 4), (1, 3, 5), (2,)),
                         tuple(F(i, 2) for i in range(13))):
    menu = tuple(F(x) for x in values)
    observed = defaultdict(list)
    for counts in product(range(9), repeat=len(menu)-1):
        left = 8-sum(counts)
        if left < 0:
            continue
        weights = tuple(F(c, 8) for c in (*counts, left))
        m = sum(x*w for x, w in zip(menu, weights))
        direct = sum(max(0, x-k)*w for x, w in zip(menu, weights)) - max(0, m-k)
        assert (direct > 0) == (any(w and x < k for x, w in zip(menu, weights)) and
                                any(w and x > k for x, w in zip(menu, weights)))
        observed[m].append(direct)
        law_cases += 1
    for m, estimates in observed.items():
        vertices = tuple(vertex_gaps(menu, m, k))
        assert len(vertices) > 0
        lower, upper = mean_chord(menu, m, k)
        assert (lower, upper) == (min(vertices), max(vertices))
        assert lower <= min(estimates) <= max(estimates) <= upper
        mean_cases += 1

assert mean_chord(tuple(map(F, (0, 2, 4))), F(2), F(2)) == (0, 1)
assert mean_chord(tuple(map(F, (0, 1, 3, 4))), F(2), F(2)) == (F(1, 2), 1)
print(f'PASS: {mean_cases} fixed-mean vertex comparisons and {law_cases} direct support-law checks')
```

**AI-assisted contribution. Verification:** exact rational fixtures (including 884 fixed-mean vertex comparisons, 3,328 direct support-law checks, 15,680 state-law steps and 11,200 sharp path-range checks), citation validation, and EconSolve task/path validation run locally. No Lean or remote review verdict is claimed for this revision.

## Sources

[1] https://python.quantecon.org/ifp_egm.html — QuantEcon, Optimal Savings V: assets, borrowing constraint and Markov income
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Basic.lean — MathEconLib FinDist.Basic at the research pin: finMixture and coordinate formula
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/Expect.lean — MathEconLib FinDist.Expect at the research pin: expectation of a finite mixture
[4] https://github.com/matheconlib/matheconlib/issues/464 — MathEconLib #464: finite Markov transitions and stationarity
[5] https://github.com/matheconlib/matheconlib/issues/514 — MathEconLib #514: monotone cash-on-hand savings and means testing
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Probability/FinDist/AffineObservation.lean — MathEconLib FinDist.AffineObservation at the research pin
[7] https://github.com/matheconlib/matheconlib/pull/582 — MathEconLib draft #582, changed paths checked
[8] https://github.com/matheconlib/matheconlib/pull/665 — MathEconLib draft #665, changed paths checked
[9] https://github.com/matheconlib/matheconlib/pull/669 — MathEconLib draft #669, changed paths checked
[10] https://github.com/matheconlib/matheconlib/pull/745 — MathEconLib draft #745: finite stationarity across kernel powers, regression-only diff
[11] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/a6773398c22518588c1d341d14b77e8cff273758/research-work/issue-464/REPORT.md — EconSolve #71 at the audited head: finite Markov scope and order
[12] https://github.com/matheconlib/matheconlib/pull/668 — MathEconLib draft #668: least stationary law
[13] https://github.com/matheconlib/matheconlib/pull/795 — MathEconLib draft #795: comparison with conditional component means
[14] https://github.com/matheconlib/matheconlib/pull/800 — MathEconLib draft #800: order preservation under mixtures
[15] https://github.com/matheconlib/matheconlib/pull/792 — MathEconLib draft #792: convex and Lorenz order at a common mean
[16] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/93814a92266b7f69fbc92b378bad428bd37df5f8/research-work/issue-464/REPORT.md — EconSolve #71: latest audited finite Markov scope
[17] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/f3efb8cd1b32c37380ecf6401fea5eb70170be26/research-work/roadmap-dynamic-programming/REPORT.md — EconSolve #31: discounted job-search audit
[18] https://github.com/matheconlib/matheconlib/tree/681e6261fa6e5f4b02b906759d7cae0260b52e6e — MathEconLib default-branch source audited on 17 December 2026
