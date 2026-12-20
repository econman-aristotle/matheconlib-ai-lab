# validation-bellman: A switching cost and a policy tie in equipment replacement

**AI-assisted contribution.** The exact rational fixture below checks both feasible action scores and the Bellman equation. See verification below for the distinction between those checks, any local Lean checking, and official review.

## Model and result

Keep the equipment replacement example’s two states, deterministic transitions, both actions feasible in each state, and all rewards except the cost of replacing a bad machine. The economic timing is observe condition, choose an action, collect its reward, and then enter the next state. The planner maximizes an infinite discounted sum with $0\le\beta<1$ and bad-state replacement cost $c\ge 0$; the formula below is valid algebraically for arbitrary real $c$. This cost is the **net immediate cost** in the bad state, not a payment deducted again from future output. At $c=1,\beta=1/2$ the primitives agree with the pinned example.[2]

| Current state | Operate: reward, next state | Replace: reward, next state |
|---|---|---|
| Good $G$ | $2,G$ | $0,G$ |
| Bad $B$ | $0,B$ | $-c,G$ |

The exact Bellman equations give

$$V_G=\frac{2}{1-\beta},\quad c^*=\frac{2\beta}{1-\beta},\quad V_B=\max(0,c^*-c).$$

At $G$, both actions lead to $G$, so operation wins by exactly $2$, independent of $c$. At $B$, replacement has objective $c^*-c$, operation has objective $\beta V_B$. If $c<c^*$, then $V_B>0$ and replacement is strictly optimal because $\beta<1$. If $c>c^*$, then $V_B=0$ and operation beats replacement. At $c=c^*$ both scores are zero. Thus operate in $G$ and use the strict comparison in $B$, with either policy at equality. At $\beta=1/2$, costs $1,2,3$ give bad-state values $1,0,0$ and, respectively, replace, tie, and operate. At $\beta=0$, the threshold is zero and only today's reward matters.

## Why the certificate suffices

In the pinned `FiniteDecisionProblem`, `objective` evaluates each feasible action and `bellman_eq_of_isMax` identifies the maximum when a feasible maximizer is exhibited. The displayed values satisfy the two-state equation using both action scores, and `eq_valueFunction` makes the fixed point unique via `bellman_contractingWith`. A value is not a selector: at the threshold two different stationary policies attain the same value. No claim of a unique policy follows from the uniqueness of the fixed point.[1]

For completeness, with a selected feasible maximizing action the one-period equalities telescope to equality of the discounted rewards plus continuation. For any other feasible sequence the corresponding one-period inequalities telescope to an upper bound. The reward sequence is bounded on this finite table and the terminal continuation has absolute value at most $\beta^N\max(|V_B|,|V_G|)$, which vanishes. That argument certifies lifetime optimality even though the pinned implementation itself stops at Bellman equality.[1][2][4]

I inspected the research pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284` and compared the Bellman and replacement-example paths to upstream `main` sampled on December 14, 2026 (`084f860affe32ba568c666b9fceceeeb7cc7591d`); they were unchanged. Open upstream #614 adds action certificates from the residual of an approximate value at a fixed model, not this exact cost-comparison result. Issue #469 discusses general lifetime verification; the argument here uses only a concrete two-state table. No report or proof for this exact downstream task ID appeared in the checked lab PR paths or acceptance index.[3][4]

## Reproduce

Run the following Python 3 fixture. It checks exact values, verifies that both greedy predicates have the stated weak inequalities, and evaluates every stationary policy at the tie rather than treating a choice of tie-break as an economic prediction.

```python
from fractions import Fraction as F


def objective(v, beta, cost, s, replace):
    reward = ((0, -cost), (2, 0))[s][replace]
    return reward + beta*v[s or replace]


for beta in (F(0), F(1, 4), F(1, 2), F(7, 8)):
    good = F(2)/(1-beta)
    threshold = beta*good
    for cost in sorted({F(0), max(F(0), threshold-F(1, 3)), threshold, threshold+F(1, 3)}):
        v = (max(0, threshold-cost), good)
        bad_pair, good_pair = (tuple(objective(v, beta, cost, s, a) for a in (0, 1)) for s in (0, 1))
        assert (max(bad_pair), max(good_pair)) == v
        assert good_pair[0]-good_pair[1] == 2
        assert (bad_pair[0] == v[0]) == (threshold <= cost)
        assert (bad_pair[1] == v[0]) == (cost <= threshold)
        if cost == threshold:
            assert bad_pair == (0, 0)
            # If policy replaces in G, the good-state payoff stream is zero.
            # Otherwise it is 2 every period. A B-state replacement then leads to G.
            for replace_good in (False, True):
                for replace_bad in (False, True):
                    policy_good = F(0) if replace_good else good
                    policy_bad = -cost + beta*policy_good if replace_bad else F(0)
                    assert policy_good <= v[1] and policy_bad <= v[0]
                    assert ((policy_good, policy_bad) == (good, F(0))) == (not replace_good)

beta = F(1, 2)
expected = ((1, (F(1, 2), F(1))), (2, (F(0), F(0))), (3, (F(0), F(-1))))
for cost, pair in expected:
    v = (max(0, 2-cost), F(4))
    assert tuple(objective(v, beta, F(cost), 0, a) for a in (0, 1)) == pair
    print(f'cost={cost}; bad value={v[0]}; operate/replace={pair}')
print('All exact checks passed.')
```

## Verification

The embedded Python fixture passed with exact arithmetic. The companion `Proof.lean` also compiled locally against the research checker’s upstream pin with Lean 4.36.0 and warnings treated as errors. A separate audit confirmed `EconSolveResearch.result` is a theorem and depends only on `propext`, `Classical.choice`, and `Quot.sound`. This was a direct local equivalent of the lab’s Lean check, not an official GitHub check, merge, or maintainer acceptance.

## Sources

[1] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/DynamicProgramming/Bellman.lean
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/DynamicProgramming/EquipmentReplacement.lean
[3] https://github.com/matheconlib/matheconlib/pull/614
[4] https://github.com/matheconlib/matheconlib/issues/469
