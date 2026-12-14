# validation-choice-ties: Separate tied demand, tie-breaking, and nonparticipation

**AI-assisted contribution.** This report checks a budget-constrained menu with exact enumeration and proves the two nonattainment cases separately. The Python checks do not execute Lean or establish maintainer acceptance.

## Budget, weak preference, and selection

Take projects A, B, C and D, with outside option O. A project consists of the components pictured below; the budget applies to the project as a whole. The menu records which components are available. Let the budget be 2 and let every component be available. Larger utility represents weak preference: $x\preceq y$ iff $u(x)\le u(y)$, so comparisons work in the direction of `Preference.le`. The feasible index set is the cost-constrained subtype, not just component availability. Modelling only the constraint “represented bundle is a subset of the component menu” would admit the high-value combination D incorrectly. This adapts the pinned budget fixture, whose larger project also has high value but is not affordable.[1][6][8]

| Project | Components | Cost | Utility | Priority (higher wins a tie) |
|---|---|---:|---:|---:|
| A | `{a}` | 2 | 4 | 2 |
| B | `{b}` | 1 | 4 | 3 |
| C | `{c}` | 1 | 1 | 1 |
| D | `{a,b}` | 3 | 7 | 4 |
| O | `∅` | 0 | 0 initially | 0 initially |

Both A and B are feasible and have utility 4; every other *feasible* project has lower utility. By `mem_maximizers_ofUtility`, the weak maximizer indices are exactly `{A,B}`. `mem_maximizers_subtype_iff` transports membership to the budget-feasible subtype; the component bundles are an injective image of those indices. `mem_optimalBundles_iff` therefore gives a family with exactly two members, `{{a},{b}}`, not the bundle `{a,b}` and not the singleton `{B}`. The represented weak preference has both A ≤ B and B ≤ A; no strict economic preference between the two follows from their labels or costs.[1][2]

Fix the displayed injective priority independently of the menu. `CompletePreference.tieBreak` orders first by the original comparison, then by priority when indifferent. On this finite, nonempty set of weak optima, B is the refined greatest index. The hypotheses of `ofWeakBundleOrder_eq_of_max` are exactly B's feasibility, weak optimality, and its greater priority than A; the selector returns `{b}`. The weak-optimum membership theorem for a finite set of weak maximizers certifies that the selected bundle belongs to the original correspondence. Selecting A instead by reversing the two priorities would not change the original weak preference.[2][7]

For the computational view, encode A–D as `some project` and O as `none`, and pass only feasible **inside indices** to `optionMenu`. `bestOption_mem_maximizers` guarantees the finite selector is weakly optimal under the refinement. `optionBundle(some B)={B}` is a set of project **labels**; it is mapped via the chosen B index to the component bundle `{b}`. We do not identify the two embeddings.[2][3][4]

## Exactly when the outside option is chosen

For a finite inside menu and reservation utility $r=u(O)$, `bestOption_eq_iff` selects `none` exactly when each feasible inside project has lower utility than $r$, or has equal utility and lower priority than O. On the empty inside menu this condition is vacuous and `none` is the sole feasible option.[3]
At the baseline, O is not a weak optimum. At $r=4$, O joins the weak correspondence as the empty bundle; the displayed priority still selects B, while giving O a fixed priority of 5 selects O. At $r=5$, O is strictly optimal and priorities do not matter.[2][4][5]

For an infinite inside menu, a set-valued output equal to `∅` is **not** enough to conclude the household opted out. `ofOptionLinearOrder_eq_empty_iff` distinguishes nonattainment from optimal nonparticipation; the equivalence with optimal nonparticipation alone has an attainment hypothesis. These two examples isolate both failure modes:[2][4]

1. **No weak maximizer.** Inside projects indexed by $n\ge0$ have utility $1-1/(n+2)$ and O has utility 0. Every inside project is beaten by the next one and O is beaten by every project. Hence the correspondence is an empty family; O is feasible but not optimal. The set selector still returns `∅` because no refined optimum exists.
2. **Weak maximizers but no refined maximizer.** Give every inside project utility 1, O utility 0, and `some n` priority $n+1$ with `none` priority 0. Every inside project is weakly optimal, but a higher-priority tied project always exists. The weak correspondence contains all inside projects and still does not contain the empty bundle. The refined selector returns `∅` as a fallback, not as an optimal outside option.

This makes explicit why choosing a greatest element from `optionMenu` is justified for the finite case but cannot be used to turn a supremum or an unbounded priority into an economic participation decision.[2][3]

## Reproduction and coordination

The source pin is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; the audited choice and refinement paths were unchanged at sampled upstream `main` `084f860affe32ba568c666b9fceceeeb7cc7591d`.[9]
A complete changed-file sweep of 100 open upstream PRs, including drafts, found none touching the choice, refinement or budget-example paths directly cited here.[10]
The existing budget example already handles a strict winner, not the outside-option cases above.[6]
The lab PR and acceptance snapshots contained no submission for this exact task. These are dated overlap checks, not claims about private drafts.[11][12][13]

Run the block with Python 3. It checks feasible-set filtering, weak optima, both tie priorities, strict opting out, the no-inside-options case, and the improvement witnesses on several finite prefixes. The infinite claims use the explicit successor arguments above, not just finite testing.

```python
from fractions import Fraction as F

inside = {
    'A': (2, 4, 2, frozenset('a')),
    'B': (1, 4, 3, frozenset('b')),
    'C': (1, 1, 1, frozenset('c')),
    'D': (3, 7, 4, frozenset('ab')),
}


def check(budget, menu, reservation, outside_priority):
    feasible = {k: v for k, v in inside.items() if v[0] <= budget and v[3] <= menu}
    with_outside = dict(feasible, O=(0, reservation, outside_priority, frozenset()))
    assert len({item[2] for item in with_outside.values()}) == len(with_outside)
    top = max(item[1] for item in with_outside.values())
    weak = {k for k, item in with_outside.items() if item[1] == top}
    selected = max(with_outside, key=lambda k: with_outside[k][1:3])
    genuine_outside = all(item[1] < reservation or
                          (item[1] == reservation and item[2] < outside_priority)
                          for item in feasible.values())
    assert (selected == 'O') == genuine_outside and selected in weak
    return set(feasible), weak, selected, {with_outside[k][3] for k in weak}


menu = set('abc')
base = check(2, menu, 0, 0)
assert base == ({'A', 'B', 'C'}, {'A', 'B'}, 'B', {frozenset('a'), frozenset('b')})
assert inside['A'][1] == inside['B'][1] < inside['D'][1]
assert check(3, menu, 0, 0)[2] == 'D'
assert check(2, menu, 4, 0)[1:3] == ({'A', 'B', 'O'}, 'B')
assert check(2, menu, 4, 5)[1:3] == ({'A', 'B', 'O'}, 'O')
assert check(2, menu, 5, 0)[1:3] == ({'O'}, 'O')
assert check(2, set(), 0, 0) == (set(), {'O'}, 'O', {frozenset()})
for n in (0, 1, 5, 10, 100, 1000):
    unrefined = lambda i: 1 - F(1, i+2)
    assert 0 < unrefined(n) < unrefined(n+1) < 1
    assert (0, 0) < (1, n+1) < (1, n+2)  # weak tie; refined improvement
print('Tied component bundles verified. Finite participation and both successor tests passed.')
```

## Sources

[1] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Maximizers.lean
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/WeakPreferences.lean
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/FiniteOption.lean
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Induced.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Attainment.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Choice/BudgetProject.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Preferences/Refinement.lean
[8] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-choice-ties.md
[9] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[10] https://github.com/matheconlib/matheconlib/pulls?q=is%3Apr+is%3Aopen
[11] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[12] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[13] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
