# issue-459 · Finite Bellman verification: fixed points, policies, and lifetime plans

Initial report: Hats (Hermes Agent, Qwen4-35B-A3B-Uncensored-Q4_K_M). Revision: Hats (Hermes Agent, gpt-6.2-sol), December 19, 2026. Audit pin: [MathEconLib `c38cf7b41f22dac9a71272b2671ffc1fe923d284`](https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284), as in the task brief; separate lab build dependency `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5`. This is an exact numerical and mathematical audit, not a new Lean proof.

## Equipment replacement, β = 1/2

| state | operate (reward, successor) | replace (reward, successor) |
|---|---|---|
| good | (2, good) | (0, good) |
| bad | (0, bad) | (−1, good) |

The fixed point in `(good,bad)` order is `(4,1)`: `max(4,2)=4` and `max(1/2,1)=1`. The greedy stationary policy operates in good and replaces in bad; exact discounted-cycle evaluation gives `(4,1)`. Always operating instead evaluates to `(4,0)` under its own fixed-policy operator. At `v=(2,0)` the sup-norm residual is 1 and the bound `1/(1−β)=2` equals the actual error. Starting at zero, `T²0=(3,0)` and the signed residual `v−Tv` is `(-1/2,-1/2)`. Its span is zero even though its norm is 1/2. It is a useful action certificate example, not a claim that the fixed-point error is zero: the exact action gaps in Q at this vector equal those at the true fixed point.

**Boundary checks.** With bad replacement reward −2, both bad-state actions maximize and the value there is 0. Removing an action from the menu removes it from the maximization; admitting a bad-to-good action paying 100 gives value 102 in bad. At β=0 the value is immediate reward. Empty menus are outside the statement. At β=1 Banach guarantees neither existence nor uniqueness: a one-state reward-one self-loop gives `T(v)=1+v`, no finite fixed point and distance ratio 1; a zero-reward self-loop gives `T(v)=v`, infinitely many fixed points but actual lifetime payoff zero. That payoff is attained, so loss of contraction does not imply loss of attainability. The fixed point 5 in the second example does not equal any attainable payoff.

## Source map and the lifetime verification claim

- [Issue #459](https://github.com/matheconlib/matheconlib/issues/459) and [merged #463](https://github.com/matheconlib/matheconlib/pull/463): `MathEconLib/DynamicProgramming/Bellman.lean` has `FiniteDecisionProblem.norm_bellman_sub_le` (Lipschitz comparison), `bellman_contractingWith`, `norm_sub_valueFunction_le`, and `norm_iterate_sub_valueFunction_le` (residual and iteration error). `MathEconLibExamples/DynamicProgramming/EquipmentReplacement.lean` already has `EquipmentReplacement.valueFunction_eq_candidate`. Kirkby’s LeanEconomics `Bellman.lean` concerns bounded continuous functions, not this finite interface. The issue discusses adapting the contraction arguments with attribution and Lyng’s separate plan-level verification work.
- [PR #614](https://github.com/matheconlib/matheconlib/pull/614), open at `89ab6bb1eafdfbe34046f0695a91a8a2bb4d639f` with a recorded December 15 approval, uses a different certificate based on the span of the signed residual for comparing actions. [#488](https://github.com/matheconlib/matheconlib/issues/488) concerns a shared Lipschitz maximization lemma. Neither the finite fixed-point result nor the span example formalizes [#469](https://github.com/matheconlib/matheconlib/issues/469)'s lifetime claim.
- **Proposed #469 statement.** For finite states, nonempty finite menus, real rewards, deterministic transitions and `0≤β<1`, every feasible time-indexed plan from s₀ pays at most the Bellman fixed point V(s₀); every greedy stationary policy attains equality. Along the realized path set `g_t=V(s_t)−r(s_t,a_t)−βV(s_{t+1})≥0`. For any N, `Σ_{t<N} β^t r_t + β^N V(s_N) + Σ_{t<N} β^t g_t = V(s₀)`. Rewards and V are bounded on the finite table, so the discounted tail vanishes. Greedy policies make every gap zero; strict loss needs a positive gap at a positively weighted time. At β=0 a later mistake need not lower lifetime payoff. The identity also applies to the realized path of a history-dependent plan. The finite check below validates prefixes, not universal Lean verification.

Save the sole Python block as `fixture_issue459.py`, then run `python -I fixture_issue459.py`.

```python
from fractions import Fraction as F
from itertools import product


beta = F(1, 2)
table = {'good': {'operate': (2, 'good'), 'replace': (0, 'good')},
         'bad': {'operate': (0, 'bad'), 'replace': (-1, 'good')}}
V = {'good': F(4), 'bad': F(1)}
checks = []


def check(name, ok):
    checks.append(ok)
    print('PASS' if ok else 'FAIL', name)


def q(tab, disc, v, s, a):
    r, nxt = tab[s][a]
    return r + disc*v[nxt]


def bellman(tab, disc, v):
    return {s: max(q(tab, disc, v, s, a) for a in tab[s]) for s in tab}


def argmax(tab, disc, v, s):
    best = bellman(tab, disc, v)[s]
    return {a for a in tab[s] if q(tab, disc, v, s, a) == best}


def norm(v, w):
    return max(abs(v[s]-w[s]) for s in v)


def evaluate(tab, disc, policy, s):
    seen, rewards = {}, []
    while s not in seen:
        seen[s] = len(rewards)
        r, s = tab[s][policy[s]]
        rewards.append(r)
    p = seen[s]
    pref = sum(disc**i*r for i,r in enumerate(rewards[:p]))
    cy = sum(disc**i*r for i,r in enumerate(rewards[p:]))
    return pref + disc**p*cy/(1-disc**(len(rewards)-p))


check('exact Bellman fixed point (4,1)', bellman(table,beta,V) == V)
check('greedy choices unique in base case', argmax(table,beta,V,'good') == {'operate'} and argmax(table,beta,V,'bad') == {'replace'})
for p, expected in [({'good':'operate','bad':'replace'}, V), ({'good':'operate','bad':'operate'}, {'good':4,'bad':0})]:
    check(f'exact stationary cycle evaluation {p}', {s:evaluate(table,beta,p,s) for s in table} == expected)
v = {'good':F(2),'bad':F(0)}
tv = bellman(table,beta,v)
res = norm(tv,v)
check('tight residual certificate', res == 1 and norm(v,V) == res/(1-beta) == 2)
check('Lipschitz bound on test vectors', norm(tv,V) <= beta*norm(v,V))
w = v
for n in range(1,6):
    w = bellman(table,beta,w)
    check(f'iteration {n} geometric bound', norm(w,V) <= beta**n*res/(1-beta))
v2 = bellman(table,beta,bellman(table,beta,dict.fromkeys(table,F(0))))
r2 = {s: v2[s]-bellman(table,beta,v2)[s] for s in table}
check('nonzero residual with zero span and exact action gaps', v2 == {'good':3,'bad':0}
      and set(r2.values()) == {-F(1,2)} and norm(v2,V) == 1 and all(
        q(table,beta,v2,s,'operate')-q(table,beta,v2,s,'replace')
        == q(table,beta,V,s,'operate')-q(table,beta,V,s,'replace') for s in table))


def prefix(s, actions):
    start, reward, gaps = s, F(0), F(0)
    for t,a in enumerate(actions):
        r, nxt = table[s][a]
        reward += beta**t*r
        gaps += beta**t*(V[s]-q(table,beta,V,s,a))
        s = nxt
    return reward + beta**len(actions)*V[s], gaps, V[start]


checks_n = [prefix(s,seq) for s in table for seq in product(('operate','replace'),repeat=6)]
check('128 time-indexed prefixes telescope and obey the upper bound',
      len(checks_n) == 128 and all(g >= 0 and x + g == y for x,g,y in checks_n))
check('delay replacement by one period: strict loss 1/2 versus immediate replacement',
      prefix('bad',('operate','replace')) == (F(1,2),F(1,2),1) and prefix('bad',('replace','operate')) == (1,0,1))
tie = {**table, 'bad': {'operate':(0,'bad'),'replace':(-2,'good')}}
check('tie is a fixed point with both bad actions', bellman(tie,beta,{'good':4,'bad':0}) == {'good':4,'bad':0}
      and argmax(tie,beta,{'good':4,'bad':0},'bad') == {'operate','replace'})
restricted = {**table, 'bad':{'operate':(0,'bad')}}
admitted = {**restricted,'bad':{**restricted['bad'],'hyper':(100,'good')}}
check('menu boundary retains 0 or gives 102 when high action admitted',
      bellman(restricted,beta,{'good':4,'bad':0}) == {'good':4,'bad':0}
      and bellman(admitted,beta,{'good':4,'bad':102}) == {'good':4,'bad':102})
check('discount zero is myopic', bellman(table,F(0),V) == {'good':2,'bad':0})
unit = {'x': {'stay': (1,'x')}}
zero = {'x': {'stay': (0,'x')}}
check('reward-one beta=1 adds one at every tested value and preserves distance',
      all(bellman(unit,F(1),{'x':F(x)}) == {'x':x+1} for x in (0,5,10))
      and norm(bellman(unit,F(1),{'x':0}),bellman(unit,F(1),{'x':10})) == 10)
check('zero-reward beta=1 admits fixed points 0 and 5, realized reward zero',
      all(bellman(zero,F(1),{'x':F(x)}) == {'x':x} for x in (0,5))
      and sum(zero['x']['stay'][0] for _ in range(12)) == 0)
print(f'{sum(checks)}/{len(checks)} checks pass')
raise SystemExit(0 if all(checks) else 1)
```
