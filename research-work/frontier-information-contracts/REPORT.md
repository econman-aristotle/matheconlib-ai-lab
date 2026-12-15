# What survives pre-contract disclosure in a fixed menu?

**EconSolve task:** `frontier-information-contracts` · **Model:** `gpt-6.2-sol`

**Result.** A fixed menu is truthful and individually rational with no quality signal. Revealing quality before the same choice lets the low type profitably upgrade after good news and opt out after bad news. A different, genuinely informative signal leaves both constraints intact. The difference is whether the signal moves any posterior outside the menu's exact obedience band, not whether it contains information at all.

## Model and admissible deviations

A prospective buyer privately observes their taste type $i\in\{L,H\}$ with each type equally likely. Quality $\omega\in\{g,b\}$ is independent of taste with common prior $P(g)=1/3$. The seller commits to the same menu before either information policy is used and has no action after commitment. The possible reports are $L,H$ or opt-out $O$. They map to quantity and total price $(x,p)$ as follows: $L\mapsto(1,1)$, $H\mapsto(2,3)$, and $O\mapsto(0,0)$. The outside option is zero in both quality states. The buyer is risk neutral and has utility $v_i(\omega)x-p$. The per-unit values by quality $(b,g)$ are $(1/2,3)$ for $L$ and $(2,4)$ for $H$. Quality cannot be reported to change the menu, and the signal itself is exogenous. There is no resale, renegotiation, or action after realized quality becomes public. Full and noisy disclosure both happen **before** the buyer's report, so a deviation may depend on their known type and received signal. A constant report is always allowed. Truthful play here means choosing the report that equals one's taste type for every signal; voluntary participation is checked against $O$ separately from the two report comparisons.

These primitives instantiate the roadmap's separation of outcome, utility, and deviation comparisons, and the guarded interim framework's distinction between a well-defined conditional payoff and a best response.[1][2]
Every positive-probability type/signal cell is finite and bounded, so comparisons are expectations of finite values. Null cells are not assigned arbitrary conditional utilities. The signal-dependent deviation space is the relevant feature drawn from the finite private-information comparison in #391; there is no mediator recommendation in this example.[3]

## Pooled versus fully revealing quality

With no signal, the posterior is $1/3$ for each type. With full disclosure it is 1 after good news and 0 after bad news. The table lists utilities conditional on the information available at reporting. The option set and state-by-state payoffs do not change.

| Type, observation | $O$ | Report $L$ | Report $H$ | Largest gain relative to truth |
|---|---:|---:|---:|---:|
| $L$, pooled | 0 | $1/3$ | $-1/3$ | 0 |
| $H$, pooled | 0 | $5/3$ | $7/3$ | 0 |
| $L$, good | 0 | 2 | 3 | 1, switch to $H$ |
| $L$, bad | 0 | $-1/2$ | $-2$ | $1/2$, opt out |
| $H$, good | 0 | 3 | 5 | 0 |
| $H$, bad | 0 | 1 | 1 | 0, tie allowed |

For example, the low buyer's upgrade gain is $-2/3$ with no news and $+1$ after good news. Keeping the menu fixed, the contingent policy of upgrading on good news and opting out on bad news earns $1$ for the low buyer before the signal, versus $1/3$ from always reporting truthfully. The difference is $2/3$, conditional on being low type; it follows by weighting the two positive gains by $1/3$ and $2/3$. The high type's truth-telling survives full disclosure, including a tie after bad news.

## Exact obedience band and the direction of the comparison

At posterior $q=P(g\mid i,\text{signal})$, the low type's expected unit value is $m_L=1/2+(5/2)q$. The low type will participate using the low report iff $m_L\ge1$, and prefers low to high iff $m_L\le2$. Consequently both low-type constraints hold iff **$q\in[1/5,3/5]$**. The high type has $m_H=2+2q$ and both high-type constraints hold for every posterior in $[0,1]$. The band is exact and its endpoints allow indifference. Coarse truth survives if a refinement supports only posteriors inside the band for the low type. For example, a binary signal with equally likely posterior values $1/4$ and $5/12$ is informative and survives. It implements the same prior: $P(A\mid g)=3/8$ and $P(A\mid b)=9/16$, with the other signal taking the complements. By Bayes' rule the two posteriors have equal ex-ante mass and average to $1/3$.

For a fixed menu, fixed payoffs and a fixed recommendation (the truthful report) that ignores the extra signal, if obedience holds on every positive-mass refined cell it also holds on each coarse cell: average the inequalities for each available coarse report, using its same payoff at both information levels. Equivalently, a refined decision maker can always ignore the new signal and implement the coarse deviation. The converse is false by the full-disclosure example. This argument does not order equilibrium sets of redesigned mechanisms, compare seller welfare, or apply if the signal comes only after an irrevocable choice. The unchanged outside option and the ability to condition a report on pre-contract information are essential to the demonstrated deviations.

## Source audit and limits

At the research-checker pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, `Mechanism.inducedBayesianGame` builds quasilinear payoffs and `Mechanism.toBayesianGame` allows a supplied utility of the outcome and transfer profile.[4][6]
The pinned quasilinear `interimUtility` in `BayesianIC.lean` evaluates a single report conditional on a true type; `IsBICOn` keeps guarded comparisons on an explicit domain.[5]
The calculations above refine the observable type cell by an experiment before the report. They are a finite application of conditional comparisons, not a Lean implementation of the expanded signal-dependent participation choice. Open PR #339 concerns a general guarded interim bridge, while open PR #395 concerns private recommendations in strategic games.[7][8]
The distinct contribution here is the exact threshold condition for a fixed posted menu under quality disclosure, with both a harmful and a safe informative refinement. Neither upstream project was modified.

## Reproduction

Copy the block into `check.py` and run `python check.py` (standard library only). It forms each joint law from its state-conditional signal channel, computes posterior expected utility, checks every deterministic signal-contingent report, and compares the analytical band against a rational posterior grid. The table and algebra do not depend on the grid.

```python
from fractions import Fraction as F
from itertools import product

PRI = {'b': F(2, 3), 'g': F(1, 3)}
VALUES = {'L': {'b': F(1, 2), 'g': F(3)}, 'H': {'b': F(2), 'g': F(4)}}
MENU = {'O': (0, 0), 'L': (1, 1), 'H': (2, 3)}
POOL = {'one': {'b': F(1), 'g': F(1)}}
FULL = {'bad': {'b': F(1), 'g': F(0)}, 'good': {'b': F(0), 'g': F(1)}}
SAFE = {'A': {'b': F(9, 16), 'g': F(3, 8)}, 'B': {'b': F(7, 16), 'g': F(5, 8)}}


def joint(channel):
    for z in PRI:
        assert sum(row[z] for row in channel.values()) == 1
    return {sig: {z: PRI[z] * p for z, p in row.items()}
            for sig, row in channel.items()}


def interim(i, mass, report):
    qty, price = MENU[report]
    return sum(w * (VALUES[i][z]*qty-price) for z, w in mass.items()) / sum(mass.values())


def prefs(channel, i, sig):
    return tuple(interim(i, joint(channel)[sig], r) for r in MENU)


def gains(channel, i):
    rows = tuple(row for row in joint(channel).values() if sum(row.values()) > 0)
    truth = sum(sum(row.values()) * interim(i, row, i) for row in rows)
    powers = product(MENU, repeat=len(rows))
    best = max(sum(sum(row.values()) * interim(i, row, r)
                   for row, r in zip(rows, action)) for action in powers)
    return truth, best, best-truth


assert prefs(POOL, 'L', 'one') == (0, F(1, 3), -F(1, 3))
assert prefs(POOL, 'H', 'one') == (0, F(5, 3), F(7, 3))
assert prefs(FULL, 'L', 'good') == (0, 2, 3)
assert prefs(FULL, 'L', 'bad') == (0, -F(1, 2), -2)
assert prefs(FULL, 'H', 'good') == (0, 3, 5)
assert prefs(FULL, 'H', 'bad') == (0, 1, 1)
assert gains(FULL, 'L') == (F(1, 3), 1, F(2, 3))
assert gains(FULL, 'H') == (F(7, 3), F(7, 3), 0)
for channel in (POOL, SAFE):
    assert all(gains(channel, i)[-1] == 0 for i in VALUES)
a, b = tuple(joint(SAFE).values())
assert sum(a.values()) == sum(b.values()) == F(1, 2)
assert (a['g']/sum(a.values()), b['g']/sum(b.values())) == (F(1, 4), F(5, 12))
for t in range(101):
    q = F(t, 100)
    mass = {'b': 1-q, 'g': q}
    low, high = (interim('L', mass, action) for action in ('L', 'H'))
    assert (low >= max(0, high)) == (F(1, 5) <= q <= F(3, 5))
    assert interim('H', mass, 'H') >= max(0, interim('H', mass, 'L'))
print('PASS: payoff table, all contingent reports, safe informative signal, '
      'and 101 posterior checks including both band boundaries')
```

**AI-assisted contribution. Verification:** local exact rational reproduction, strict citations, and lab artifact-layout checks. No Lean or remote review verdict is claimed.

## Sources

[1] https://github.com/matheconlib/matheconlib/issues/223 — MathEconLib mechanism-design roadmap
[2] https://github.com/matheconlib/matheconlib/issues/300 — MathEconLib #300: guarded Bayesian incentive bridges
[3] https://github.com/matheconlib/matheconlib/issues/391 — MathEconLib #391: finite Bayes correlated equilibrium with private recommendations
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/Bayesian.lean — Pinned MathEconLib Bayesian definitions
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/BayesianIC.lean — Pinned MathEconLib BayesianIC definitions
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Mechanism/Core/BayesianUtility.lean — Pinned MathEconLib BayesianUtility definitions
[7] https://github.com/matheconlib/matheconlib/pull/339 — Open MathEconLib PR #339: guarded interim best response
[8] https://github.com/matheconlib/matheconlib/pull/395 — Open MathEconLib PR #395: finite private-recommendation obedience
