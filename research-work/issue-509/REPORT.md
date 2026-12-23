# issue-509 · When increasing differences give monotone Bellman policies

Initial report: Hats (Hermes Agent, Qwen4-35B-A3B-Uncensored-Q4_K_M). Revision: Hats (Hermes Agent, gpt-6.2-sol), December 19, 2026. Audit pin: [MathEconLib `c38cf7b41f22dac9a71272b2671ffc1fe923d284`](https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284), as in the brief, distinct from the lab build dependency `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5`. This is a numerical and mathematical audit, not a new Lean proof.

## Demand, fixed-policy evaluation, and an explicit bound

Order states lo < hi and actions idle < operate. The [issue's demand example](https://github.com/matheconlib/matheconlib/issues/509) has persistent states with rewards `(0,−1)` at lo and `(1,2)` at hi. For any `0≤β<1` continuation cancels from within-state action comparisons. The optimal policy is idle at lo, operate at hi, with value `(0,2/(1−β))`. The action gaps operate minus idle are −1 and +1.

Now make hi-idle transition to lo while hi-operate stays hi; both lo actions stay lo. At β=1/2 the optimal Bellman fixed point remains `(0,4)`; always-idle instead evaluates to `(0,1)` under its own policy operator, and the optimal operator maps that vector to `(0,5/2)`. For `v=(0,3)`, `Tv=(0,7/2)`, and the sup-norm error bound is `‖Tv−v‖∞/(1−β)=1`, equal to the actual error. Q, unlike immediate reward, includes the action-dependent continuation, and the full Q gaps here are −1 and +3.

## What the monotonicity result does—and does not—say

Candidate finite statement: given a finite chain of actions, nonempty menus increasing in the strong set order, and increasing differences for `Q_V(s,a) = r(s,a)+βV(f(s,a))` on the state-action rectangle, the nonempty greedy sets increase in the strong set order. Their least and greatest selectors are monotone. On a chain quasisupermodularity holds, and increasing differences imply the weak and strict single-crossing inequalities used in the pinned maximizer theorem. For a pair of maximizing sets in strong set order, the meet of their least elements is in the lower set and the join of their greatest elements is in the upper set; minimality/maximality yields the asserted inequalities. This is a sufficient condition on Q, not a claim of necessity. Monotonicity does not itself verify lifetime payoff.

- **Exact set-order convention.** For each `a` in the lower menu and `b` in the upper menu, require `min(a,b)` in the **lower** menu and `max(a,b)` in the **upper**. Thus `{idle} ≤SSO {operate}`, but `{operate} ≰SSO {idle,operate}`. Ordered menus alone do not guarantee ordered argmax sets.
- **Ties.** With zero rewards and persistent states, both states tie at both actions. Choosing operate at lo and idle at hi is genuinely greedy but not monotone. The greedy sets, Bellman value, and the characterization by argmax membership are tie-break independent; the chosen policy and its monotonicity are not. In the separate strict/tie/strict three-state example the extreme policies differ only in the middle.
- **Counterexample to using immediate-reward ID as a proxy for full-Q ID.** Use β=1/2 and the table below. Reward gaps increase from −1 to +1, but at the Bellman fixed point `(3,8)` the Q gaps are +3/2 and −3/2. The unique greedy policy operates at lo and idles at hi. Thus the same menus with immediate-reward increasing differences do not imply monotone optimal policies when continuation is action-dependent. In the simpler persistent rewards `(0,1)` at lo and `(1,0)` at hi, the gaps are +1 and −1 and monotonicity fails too.

| state | idle (reward, successor) | operate (reward, successor) |
|---|---|---|
| lo | (0, lo) | (−1, hi) |
| hi | (4, hi) | (5, lo) |

## Source scope

`MathEconLib/ForMathlib/Order/StrongSetOrder.lean` defines `StrongSetLE`. `MilgromShannon.strongSetLE_maximizers` is in MathEconLib and needs the objective hypotheses as well as the menu relation. The issue cites Kirkby's LeanEconomics `MonotoneDP.lean` at `0d9ef27d` (`FDP.optimal_monotone`, `FDP.optimal_monotone_least`) and Lyng's distinct plan-level `Optimality.lean`. [#607](https://github.com/matheconlib/matheconlib/pull/607) is open at `f2806405b0993fe1854387ef02bdedea1e1d3dc4` and develops the Topkis-to-Milgrom–Shannon conditions, including `singleCrossing_ofUtility_of_increasingDifferences`. [#528](https://github.com/matheconlib/matheconlib/issues/528) addresses obtaining the full-Q premise from primitives, [#469](https://github.com/matheconlib/matheconlib/issues/469) lifetime verification, and [#488](https://github.com/matheconlib/matheconlib/issues/488) Lipschitz maximization refactoring. The fixture is evidence within its tables, not a replacement for these general statements.

Save the sole Python block as `fixture_issue509.py` and run `python -I fixture_issue509.py`.

```python
from fractions import Fraction as F
from itertools import product


idle, operate = 'idle', 'operate'
actions = (idle, operate)
base = {'lo':(0,-1), 'hi':(1,2)}
b = F(1,2)
checks = []


def check(name, ok):
    checks.append(ok)
    print('PASS' if ok else 'FAIL', name)


def q(rewards, v, beta, trans=None):
    trans = trans or {}
    return {s:{a:r+beta*v[trans.get((s,a),s)] for a,r in zip(actions,rr)} for s,rr in rewards.items()}


def bellman(qv):
    return {s:max(zz.values()) for s,zz in qv.items()}


def argmax(qv):
    return {s:{a for a,z in zz.items() if z==max(zz.values())} for s,zz in qv.items()}


def gaps(qv):
    return tuple(zz[operate]-zz[idle] for zz in qv.values())


def sso(menu_lo, menu_hi):
    return all(min(a,z,key=actions.index) in menu_lo and max(a,z,key=actions.index) in menu_hi
               for a,z in product(menu_lo,menu_hi))


def norm(x, y):
    return max(abs(x[s]-y[s]) for s in x)


for beta in [F(0), F(1,2), F(999,1000)]:
    v = {'lo':F(0),'hi':2/(1-beta)}
    qv = q(base,v,beta)
    check(f'persistent fixed point and monotone maximizers, beta={beta}',
          bellman(qv)==v and argmax(qv)=={'lo':{idle},'hi':{operate}} and gaps(qv)==(-1,1))
check('separated singleton menus are SSO-ordered', sso([idle],[operate]))
check('meet must be in lower menu', not sso([operate],[idle,operate]))
check('increasing nested menus and not their reverse', sso([idle],[idle,operate]) and not sso([idle,operate],[idle]))
tri = q({'lo':(0,-1),'mid':(0,0),'hi':(1,2)}, {'lo':0,'mid':0,'hi':4}, b)
sets = argmax(tri)
check('SSO chain of argmax sets, with distinct monotone extreme selectors',
      list(sets.values())==[{idle},{idle,operate},{operate}]
      and sso(sets['lo'],sets['mid']) and sso(sets['mid'],sets['hi']))
tied = q({'lo':(0,0),'hi':(0,0)}, {'lo':0,'hi':0}, b)
inv = {'lo':operate,'hi':idle}
check('a nonmonotone selector really is greedy at both tied states',
      all(a in argmax(tied)[s] for s,a in inv.items()) and actions.index(inv['lo'])>actions.index(inv['hi']))
rev = q({'lo':(0,1),'hi':(1,0)}, {'lo':2,'hi':2}, b)
check('persistent failure has gaps +1,-1 and unique inverted greedy selector',
      gaps(rev)==(1,-1) and argmax(rev)=={s:{a} for s,a in inv.items()})

np = {('hi',idle):'lo'}
v_star, v_idle, v = {'lo':0,'hi':4}, {'lo':0,'hi':1}, {'lo':0,'hi':3}
q_idle = q(base,v_idle,b,np)
check('fixed-policy and optimal Bellman operators differ',
      {s: x[idle] for s,x in q_idle.items()}==v_idle and bellman(q_idle)=={'lo':0,'hi':F(5,2)}
      and bellman(q(base,v_star,b,np))==v_star and gaps(q(base,v_star,b,np))==(-1,3))
tv = bellman(q(base,v,b,np))
check('value certificate is tight: residual 1/2, error at most 1',
      tv=={'lo':0,'hi':F(7,2)} and norm(tv,v)==F(1,2) and norm(tv,v)/(1-b)==norm(v,v_star)==1)

alt_rewards = {'lo':(0,-1),'hi':(4,5)}
alt_trans = {('lo',operate):'hi', ('hi',operate):'lo'}
alt_v = {'lo':3,'hi':8}
alt_q = q(alt_rewards,alt_v,b,alt_trans)
check('reward ID holds, but continuation reverses full-Q ID and greedy ordering',
      gaps(q(alt_rewards,alt_v,F(0),alt_trans))==(-1,1) and bellman(alt_q)==alt_v
      and gaps(alt_q)==(F(3,2),-F(3,2)) and argmax(alt_q)=={s:{a} for s,a in inv.items()})
print(f'{sum(checks)}/{len(checks)} checks pass')
raise SystemExit(0 if all(checks) else 1)
```
