# issue-138 · Matching with contracts: what completion and cumulative offers show

Initial report: Hats (Hermes Agent, Qwen4-35B-A3B-Uncensored-Q4_K_M). Revision: Hats (Hermes Agent, gpt-6.2-sol), December 19, 2026. Audit source: [brief's immutable MathEconLib revision](https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284). The lab README pins a separate build dependency, `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5`. Both postdate [merged PR #174](https://github.com/matheconlib/matheconlib/pull/174). This is computed evidence and a scope audit, not a new Lean proof.

## Small market and exact predicates

One buyer and two unit-demand sellers. Contracts a and b are alternative terms with seller 0, who ranks a above b above being unmatched. Contract c is with seller 1, who prefers it to being unmatched. The original buyer ranks `{a,c} > {b} > {c} > {a} > ∅`; the completed choice selects a if offered, b if offered, and c only when b is absent. These are the membership formulas of `MathEconLibTest/Choice/CompletionCounterexamples.lean`, based on Hatfield–Kominers (2025), Example 6.1. Completion may temporarily hold multiple contracts with one seller.

Following `Matching/Contracts/Basic.lean`, an outcome is individually rational if each side chooses its own portion from the outcome. A blocking coalition is a nonempty disjoint set Z of new contracts such that all its contracts are chosen by both sides from A ∪ Z. For A = `{b}`, no singleton blocks, yet `{a,c}` blocks in the original market. **Both stable sets are exactly `{{a,c}}`** after checking all six seller-feasible outcomes. In particular this example supports completed-stable → original-stable but does not refute the converse. The fixture also checks all menus for original buyer feasibility, set-form IRC for both rules, full substitutability of the completion, the unilateral-substitutability failure `(x=c, Y={b}, z=a)`, and `IsCompletionOf` (agreement unless the completion chooses two contracts for the same seller). On `{a,b,c}` the completion drops c, so it is not a pointwise enlargement.

## What is already proved, and what is not

- `Matching/Contracts/ManyToOne.lean` supplies unit-demand sellers, strict-preference choices and counterparty feasibility. `Matching/Contracts/Completion.lean` supplies `withBuyerCompletions`, `indRational_withBuyerCompletions_iff`, the transfer direction `stable_of_withBuyerCompletions`, `exists_stable_of_buyerCompletions`, and the unilateral-substitutability existence corollaries `exists_stable_of_buyersUnilaterallySubstitutable_of_finiteValued` and `exists_stable_of_buyersUnilaterallySubstitutable`. These give existence, not a selected outcome. The finite-valued corollary need not assume a finite contract type.
- [Issue #138](https://github.com/matheconlib/matheconlib/issues/138) asks two further questions: agreement of the selected proposer outcome with cumulative offer, and conditions for selection independence across admissible completions. [Issue #139](https://github.com/matheconlib/matheconlib/issues/139) has process work in [merged #261](https://github.com/matheconlib/matheconlib/pull/261) (`CumulativeOffer/{Basic,Policies,Termination,Attainment}.lean`); stability work [#612](https://github.com/matheconlib/matheconlib/pull/612) is separate. At each step an unheld seller submits its best remaining acceptable contract; holdings are recomputed from cumulative offers. Different schedules in the fixture preserve preferences. Every step adds a new offer, so finiteness suffices for a bound of |X| steps. It is a termination hypothesis, not claimed necessary in every market. With one seller ranking x₁ > x₂ > … > outside and an always-rejecting buyer, N contracts take exactly N offers; in the countably infinite model, after any finite prefix the next acceptable offer still exists, so there is no finite terminal run.
- **Proposed agreement statement, conditional on the missing selection characterization.** For any finite contract market with strict unit-demand sellers, feasible IRC original buyer choices, and a consistent, substitutable completion for each buyer, consider admissible runs under a proposed additional hypothesis: their terminal outcome transfers as stable and weakly dominates every original stable allocation for every seller. If a generalized-DA selection has that same proposer-optimal characterization, the two selections agree: each weakly dominates the other and strict seller preferences identify the same held contract (or outside) for each seller. The terminal/optimality characterization is the part to prove, not a consequence asserted here from existence plus finiteness. With multiple stable outcomes an existential selection need not agree; uniqueness removes this last ambiguity only once both outcomes are stable.
- **Exact boundary for completion independence.** With one seller ranking a > b > outside and a buyer ranking b > a > outside, original unit-demand choice and accept-all are both substitutable, IRC and completions of the original choice. Their stable outcome sets are `{{a},{b}}` and `{{a}}`, respectively; `{b}` is original-stable but not accept-all-stable. Both cumulative-offer runs select `{a}`. This refutes independence of **arbitrary stable outcomes**, not of the **selected** outcome. If runs for each completion produce the same characterization of proposer-optimality in the original market as above, selection independence follows; proving that characterization or finding its failure in a broader class is still open. The non-enlargement witness does not itself speak to independence.

Save the sole Python block as `fixture_issue138.py` and run `python -I fixture_issue138.py`. It exhausts the finite menus, outcomes, blocking sets and admissible proposal schedules in the two small markets; the infinite example uses the argument above.

```python
from itertools import combinations, product


def subsets(xs):
    xs = sorted(xs)
    return [frozenset(c) for n in range(len(xs)+1) for c in combinations(xs, n)]


def ranked_seller(menu, ranked):
    return frozenset([next(x for x in ranked if x in menu)]) if any(x in menu for x in ranked) else frozenset()


def original(menu):
    return next(b for b in map(frozenset, ('ac', 'b', 'c', 'a', '')) if b <= menu)


def completed(menu):
    return menu & frozenset('ab' if 'b' in menu else 'abc')


def feasible(outcome, prefs):
    return all(len(outcome.intersection(p)) <= 1 for p in prefs)


def blocks(outcome, z, buyer, prefs):
    combined = outcome | z
    return bool(z and not (outcome & z) and z <= buyer(combined)
                and all(z.intersection(p) <= ranked_seller(combined, p) for p in prefs))


PREFS = [('a','b'), ('c',)]
X = frozenset('abc')


def stable(outcome, buyer, prefs=PREFS):
    return (buyer(outcome) == outcome and feasible(outcome, prefs)
            and all(not blocks(outcome, z, buyer, prefs) for z in subsets(set().union(*prefs) - outcome)))


def irc(buyer, menus):
    return all(buyer(z) == buyer(y) for y, z in product(menus, repeat=2) if buyer(y) <= z <= y)


def subs(buyer, menus):
    return all(buyer(z) & y <= buyer(y) for y, z in product(menus, repeat=2) if y <= z)


def completion(base, comp, menus, prefs):
    return all(comp(y) <= y and (comp(y) == base(y) or not feasible(comp(y), prefs)) for y in menus)


def runs(prefs, buyer, offers=frozenset(), path=()):
    held = buyer(offers)
    next_offers = [x for p in prefs if not held.intersection(p) for x in ranked_seller(set(p)-offers,p)]
    if not next_offers:
        yield path, held
    for x in next_offers:
        yield from runs(prefs, buyer, offers | {x}, path + (x,))


checks = []


def check(name, ok):
    checks.append(ok)
    print('PASS' if ok else 'FAIL', name)


menus = subsets(X)
outcomes = [y for y in menus if feasible(y, PREFS)]
check('six feasible outcomes; original choice feasible on all eight menus',
      len(outcomes) == 6 and len(menus) == 8 and all(feasible(original(y), PREFS) for y in menus))
check('both choices satisfy IRC and completed choice is substitutable',
      irc(original, menus) and irc(completed, menus) and subs(completed, menus))
check('unilateral substitutability fails at c, {b}, a; c has no counterparty in {b}',
      all(not {'c','b'} <= set(p) for p in PREFS) and 'c' not in original(frozenset('bc')) and 'c' in original(X))
check('completion condition holds without pointwise enlargement', completion(original, completed, menus, PREFS)
      and original(X) == frozenset('ac') and completed(X) == frozenset('ab'))
y = frozenset('b')
check('{b} passes singleton test only: {a,c} jointly blocks',
      all(not blocks(y, frozenset([x]), original, PREFS) for x in X-y)
      and blocks(y, frozenset('ac'), original, PREFS) and not stable(y, original))
check('both stable sets equal {{a,c}}',
      all({y for y in outcomes if stable(y, buyer)} == {frozenset('ac')} for buyer in [original, completed]))
check('two admissible schedules, fixed preferences, same cumulative-offer outcome',
      set(runs(PREFS, completed)) == {(('a','c'), frozenset('ac')), (('c','a'), frozenset('ac'))})
for n in [2, 5, 10, 20]:
    chain = tuple(f'x{i}' for i in range(1,n+1))
    check(f'{n} always-rejected contracts take exactly {n} proposals',
          list(runs([chain], lambda menu: frozenset())) == [(chain, frozenset())])
prefs = [('a','b')]
ys = subsets('ab')


def choose_b_first(menu):
    return ranked_seller(menu, ('b','a'))


def accept_all(menu):
    return menu


check('both boundary completions satisfy exact completion, IRC and substitutability',
      all(completion(choose_b_first, c, ys, prefs) and irc(c, ys) and subs(c, ys)
          for c in (choose_b_first, accept_all)))
check('boundary has different stable sets but same selected {a}',
      {y for y in ys if stable(y, choose_b_first, prefs)} == {frozenset('a'), frozenset('b')}
      and {y for y in ys if stable(y, accept_all, prefs)} == {frozenset('a')}
      and all(list(runs(prefs, buyer)) == [(('a',), frozenset('a'))] for buyer in (choose_b_first, accept_all)))
print(f'{sum(checks)}/{len(checks)} checks pass')
raise SystemExit(0 if all(checks) else 1)
```
