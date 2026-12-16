# Matching roadmap: buyer completions agree on reachable menus

**Task:** `roadmap-matching`.[36] **Candidate:** the reachable-menu bridge for upstream #138, not the whole deferred-acceptance comparison.[6][7]

AI-assisted contribution. Verification: exact finite fixture and targeted pinned Lean compilation and axiom audit. This is an independent EconSolve research contribution, not an upstream submission or a maintainer acceptance.[2]

## Finding

**Revision.** The market review on `457cdbf7` flagged the substitutability assumption.[37]
Global substitutes does **not** require the buyer to keep every old contract already chosen after the menu expands. It requires the reverse implication for old contracts: if an old contract is chosen from the expanded menu, it must have been chosen before. A chosen contract can be displaced by a new one (`y` displaces `x` below). The pinned `Substitutable.mem_of_subset` states this contraction direction.[26]

For this comparison, impose contraction only on **valid transitions out of original empty-start histories**. For every original `Run h`, valid next batch `Q`, buyer `b`, and old own-menu contract `x`, require `x ∈ D_b(A_b ∪ Q_b)` to imply `x ∈ D_b(A_b)`. No restriction is imposed at pairs that the original process cannot visit in one valid step. This condition depends on fixed seller preferences, the original buyer rules and the incidence maps; it is not a preference-domain axiom uniform across other markets or reports. `agreement_of_reachableContraction` proves the same reachable-menu agreement with this weaker hypothesis. `EconSolveResearch.result` preserves the global-substitutes corollary.

Let `P` be the pinned cumulative-offer process, with original buyer choices `C_b`; replace each `C_b` by a substitutable completion `D_b` relative to the same seller incidence map. Keep buyer incidence and seller preferences (including the outside option) fixed. For every finite, valid history starting from no offers, and every buyer `b`, `D_b(A_b) = C_b(A_b)`, where `A_b` is the buyer's own accumulated offer menu. Agreement is about what buyers **choose**, not about whether the accumulated offer menu contains one contract per seller.[24][25][26]

Here is the induction. At the empty menu both choices are empty by containment. Suppose the held set `H(A)` agrees and has at most one contract per seller. For a valid batch `Q`, reachable contraction gives `D_b((A ∪ Q)_b) ⊆ D_b(A_b) ∪ Q_b`: any surviving old offer had to be chosen before. Each seller in `Q` was unheld globally and appears at most once in the batch, so `H(A) ∪ Q` still has at most one contract per seller. The new completed holdings are a subset of this union. Now apply `IsCompletionOf.eq_of_injOn` to the completed choice at each buyer, obtaining equality with the original choice and closing the induction.[24][25][26]

Consequently, under the same history-dependent batch policy, the two processes have the same eligibility, admissibility, productive histories, terminality, and terminal holdings. Indeed, after any common valid prefix, the only buyer-choice input to admissibility and terminality is the held set; fixed preferences and the same accumulated menus determine the rest. This also works comparing two completions by way of the original process. `Run.heldContracts_eq_rawOutcome` turns a shared terminal history into equality of the raw outcomes on a finite contract space under the same valid policy. The prefix argument itself needs neither finiteness of the contract space nor IRC, LAD, or substitutability of the original rules.[24][25][29]

**What remains:** identify a cumulative-offer run with the *seller-optimal fixed-point selection in a completed market* under explicit alignment of the reported preferences, seller choice and outside-option convention. That comparison is still distinct from upstream #141: #141 uses observable restrictions to study stability, strategy-proofness and order equivalence; the present restriction tests only old-offer retention by the completion along original valid transitions.[39]
Use `heldContracts_ofMarket` with explicit locality to compare own-menu holdings to global-menu market choice; market support alone does not give locality.[24][35]
The selector identity is not a corollary of termination or of one-way stability transfer.[6][16][27]
The bridge does not identify the original and completed stable sets, establish optimality among original stable outcomes, or allow policies or tie-breaking to vary across the comparison. This is a gap in the pinned interfaces, not a claim of novelty in the matching literature; #138 points to Hatfield–Kominers (2025), §6.1, for the completion result.[6]

## Where the hypotheses come from

| Predecessor at the pin | What it supplies, and where the example uses it |
|---|---|
| `Classical.Marriage.{Basic,DeferredAcceptance,ToContracts}` | The one-to-one case uses strict partner orders with an outside option and contracts `(seller,buyer)`. `stable_galeShapley`, `galeShapley_eq_deferredAcceptance`, and `isStableMatching_iff_stable_graphOf` identify the classical objects and their contract representation. The example keeps the outside-option discipline but has two terms for the same seller–buyer pair, so that classical embedding does not model its full offer set. [10][28] |
| `Contracts.{Basic,ManyToOne}` | Incidence and `ChoiceFunction.choose_subset` make each offer belong to the buyer's local menu and keep both rules from inventing offers. `ManyToOneFeasible` is injectivity of the seller map on **holdings**. The original buyer can employ both A and B but cannot hold both of A's terms. `ofMarket` in the raw process uses the supplied preferences, not `Market.choiceS`; comparing against a market-level DA selector will require preference/choice alignment. [10][24] |
| `Choice.Conditions`; `Choice.Matching.Completion`; `Contracts.Completion` | `Substitutable.mem_of_subset` makes rejection by `D` persistent when more offers arrive. `IsCompletionOf.eq_of_injOn` then forces agreement because *the chosen set* is feasible. `withBuyerCompletions` preserves both incidence maps and seller choices. `stable_of_withBuyerCompletions` and completion-based existence are distinct results with IRC hypotheses. [25][26][27] |
| `Contracts.CumulativeOffer.{Basic,Policies,Termination,Attainment}` and `MathEconLibExamples.Matching.SellerParticipation` | `Admissible` requires a currently unheld seller and a best fresh contract strictly above the outside option. `ValidBatch` adds one proposal per participating seller. A can return with `z` only after `x` is no longer held. Finite own menus provide attainment here; `SellerParticipation` warns that an empty choice on an infinite menu can instead mean nonattainment. Finite termination only selects a raw outcome for a fixed valid policy. [10][24][29] |
| `Contracts.{StableFixedPoints,FixedPointConvergence,StableOrder,RuralHospitals}` | These are not hypotheses of the reachable-menu lemma. They supply the next comparison target: `sellerOptimal` and its stability and order properties under substitutes and IRC, and finite top-start fixed-point iteration reaching that selection. `ruralHospitals` uses aggregate demand for cardinality invariance; such invariance does not identify particular contracts or schedules. [10][27] |

## Finite witness and a removal test

There is one buyer and two sellers. Seller A proposes `x` before `z`, with both above the outside option; B has just acceptable `y`. Under completed rule `D`, `x` and `y` compete for one slot, with `y` preferred; `z` has its own slot. Original rule `C` equals `D` except on `{x,z}` where `C` takes just `x` while `D` takes both. This is a genuine completion: the only disagreement is a duplicate seller in `D`'s choice. `D` is substitutable and both rules satisfy IRC. `C` is unilaterally substitutable but not fully substitutable: it rejects `z` from `{x,z}` and selects it after `y` is added. The failed full-substitutes comparison is outside the unilateral freshness condition because `x` and `z` share a seller.

| Batch on one valid path | Accumulated offers | Held by both rules |
|---|---|---|
| Offer `x` | `{x}` | `{x}` |
| Offer `y` | `{x,y}` | `{y}` |
| Offer `z` | `{x,y,z}` | `{y,z}` |

At the final step the **menu** is not seller-injective, but the **completed choice** is. The disagreement menu `{x,z}` is not reachable: without `y`, A is still held on `x` and cannot offer `z`. The exact finite check covered all 8 menus, 27 nested menu pairs, and all 9 valid history prefixes. The 3 terminal histories (`x → y → z`, `y → x → z`, and `{x,y} → z`) agree on `{y,z}`. This fixture does not establish schedule independence in general.

The weaker premise is strict even for a nonidentical completion with IRC on both sides. Keep every choice above except on `{z}`, where both rules now reject `z` when offered alone. The original `C` and completion `D` still differ on `{x,z}`. `D` violates global substitutes because `z` is rejected on `{z}` yet chosen on `{x,y,z}`. But no valid transition expands from `{z}`: A must offer `x` first, and whenever A actually offers `z` in this fixture, B's offer `y` is already present. The valid histories and terminal holdings stay exactly the same as before. Both rules also retain IRC.

For a removal test, keep just seller A and `x ≻ z ≻ outside`. Let `C` always reject `x` and accept `z` when present. Let `D` agree except on `{x,z}` where it holds both. Both satisfy IRC, and `D` is a completion, but `D` is not substitutable. The valid history `x → z` ends at `{z}` under `C` and `{x,z}` under `D`: removing even reachable contraction permits a rejected contract to return and defeats agreement. The contraction failure now occurs on the actual `{x} → {x,z}` menu transition, not just on an unused pair.

The independent graph check enumerates all **13,824** feasible-original/completion choice-table pairs in the three-contract market under both strict A rankings, for **27,648** pair/order cases. All **6,144** cases satisfying reachable contraction agree on all reached menus and have identical transition graphs; **5,316** of these fail global substitutes. In **16,128** cases both reachable contraction and agreement fail. The check does not assert reachable contraction is necessary, nor that any of these frequencies generalize to real markets.

## Dated roadmap versus live coordination

The November 7/10 progress note in #136 is not the December state.[4]
The lab inventory and research checker both pin `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; the coordination snapshot is `2026-12-11T20:13:25.176881Z`.[30][31]
On December 16 upstream `main` at `f3dd0b4048fba3c0f7a757b39ebaf9254ce8160d` was a descendant of the pin, with no changes in `MathEconLib/Matching`, `MathEconLib/Choice`, `MathEconLibExamples/Matching` or `MathEconLibTest/Matching`.[10][38]

| Item | Observed status and boundary |
|---|---|
| Priority and foundations | #234 puts the matching continuation at priority 1; #38 closed after #103 delivered the original framework. [3][5][13] |
| #138 and stable sets | #174 merged stable existence and one-way stability transfer under completion. #275 and #289 merged envelope and stable-set results, not comparison of selected outcomes. Open draft #358 is about one roster completion preserving stable sets across strict doctor profiles in a one-hospital model; it is not a history comparison. [14][18][19] [22] |
| #139 and cumulative offers | #199 closed unmerged after #261 merged on November 29; the four cumulative-offer modules are present at the pin.[15][16] #279 is an open draft on feasibility and individual rationality under its stated hypotheses; its `heldContracts_union_subset` and `ValidBatch.heldContracts_injOn` are the reusable one-step ingredients if it lands. At `4aed0d62` those lemmas use globally substitutable buyer rules and do not compare an original rule with its completion.[17][43] |
| Distinct classical tracks | #283's classical distributivity merged.[20] #561 is open and ready for review on seeded rejection avoidance (#148), not enumeration or seeded terminal stability.[8][23] #327 is an open draft on classical weak Pareto optimality (#156), not proposer optimality within a stable set.[9][21] |

The two-outcome comparison remains open in #138, the cumulative-offer development is tracked in #139, and the broader observable-choice conditions are tracked in #141.[6][7][39]
This is a revision of the existing lab PR, not a separate solution. The earlier fixture rerun is in its own PR thread and the linked December 15 sweep.[40][41]
These are observations of the public records, not a claim about private work.

## Reproduction and validation

- Source/overlap: `git diff --name-status c38cf7b41f22dac9a71272b2671ffc1fe923d284 f3dd0b4048fba3c0f7a757b39ebaf9254ce8160d -- MathEconLib/Matching MathEconLib/Choice MathEconLibExamples/Matching MathEconLibTest/Matching` returned no changes. Verify the merged predecessor SHAs against the pin and compare open draft changes at their actual heads.[10][38][43]
- Finite check: save the Python 3 appendix as `check_market.py` and run `python check_market.py`. The exact history enumerator checks the two positive fixtures and the removal witness. The separate menu-graph traversal checks both rankings and all allowed choice-table pairs; it is not a substitute for the general proof.
- Lean check: use Lean 4.36.0 at `c38cf7b41f22dac9a71272b2671ffc1fe923d284`, build `MathEconLib.Choice.Matching.Completion` and `MathEconLib.Matching.Contracts.CumulativeOffer.Basic`, and run `lake env lean -DwarningAsError=true <path-to-Proof.lean>`. To audit, append `#print axioms EconSolveResearch.result` and `#print axioms EconSolveResearch.agreement_of_reachableContraction` to a disposable copy and run the same command. The local targeted native compile and separate audit on this revision passed; both named theorems use only `propext`, `Classical.choice`, and `Quot.sound`. That is not the hosted checker verdict or an AI acceptance.[42]

## Executable finite-check appendix

```python
#!/usr/bin/env python3
"""Exact finite check for the EconSolve roadmap-matching report (Python 3)."""
from itertools import combinations


def subsets(xs):
    xs = tuple(xs)
    return [frozenset(t) for n in range(len(xs) + 1) for t in combinations(xs, n)]


def fmt(xs):
    return '{' + ','.join(sorted(xs)) + '}'


def feasible(chosen, seller):
    return len({seller[x] for x in chosen}) == len(chosen)


def audit_rules(xset, seller, c, d):
    menus = subsets(xset)
    assert all(f(a) <= a for f in (c, d) for a in menus)
    assert all(feasible(c(a), seller) for a in menus)
    assert all(d(a) == c(a) or not feasible(d(a), seller) for a in menus)
    nested = [(u, v) for u in menus for v in menus if u <= v]
    # Equivalent to the pinned arbitrary-superset definition of substitutes.
    subs = [all(f(v) & u <= f(u) for u, v in nested) for f in (c, d)]
    irc = [all(f(u) == f(v) for u, v in nested if f(v) <= u) for f in (c, d)]
    unilateral = all(
        x in c(v) or x not in c(v | {z})
        for x in xset for z in xset for v in menus if x in v
        and all(seller[y] != seller[x] for y in v - {x})
    )
    return subs, irc, unilateral, len(nested)


def runs(ranks, choose):
    # One buyer, everyone ranks the listed contracts strictly above nonparticipation.
    seller = {x: s for s, ranking in ranks.items() for x in ranking}
    reached, terminal = {}, {}

    def visit(history, offers):
        held = choose(offers)
        reached[history] = (offers, held)
        proposing = []
        for s, ranking in ranks.items():
            if not any(seller[x] == s for x in held):
                best = next((x for x in ranking if x not in offers), None)
                if best is not None:
                    proposing.append(best)
        if not proposing:
            terminal[history] = held
        for q in subsets(proposing)[1:]:
            visit((*history, q), offers | q)

    visit((), frozenset())
    return reached, terminal


def main():
    ranks = {'A': ('x', 'z'), 'B': ('y',)}
    seller = {x: s for s, ranking in ranks.items() for x in ranking}

    def d(menu):
        # x and y compete for one slot, y outranks x; z has a separate slot.
        return menu - {'x'} if 'y' in menu else menu

    def c(menu):
        return frozenset({'x'}) if menu == {'x', 'z'} else d(menu)

    subs, irc, unilateral, pairs = audit_rules(seller, seller, c, d)
    assert subs == [False, True] and irc == [True, True] and unilateral
    reached, terminal = runs(ranks, c)
    assert runs(ranks, d) == (reached, terminal)
    assert len(reached) == 9 and len(terminal) == 3, (len(reached), len(terminal))
    assert {held for held in terminal.values()} == {frozenset({'y', 'z'})}
    assert all(feasible(held, seller) for _, held in reached.values())
    offpath = frozenset({'x', 'z'})
    assert c(offpath) != d(offpath) and not feasible(d(offpath), seller)
    assert all(offers != offpath for offers, _ in reached.values())
    assert any(not feasible(offers, seller) for offers, _ in reached.values())
    print(f'Positive: {len(subsets(seller))} menus, {pairs} nested menu pairs, '
          f'{len(reached)} valid history prefixes, {len(terminal)} terminal histories')
    for a in subsets(seller):
        print(f'  {fmt(a):9} C={fmt(c(a)):7} D={fmt(d(a))}')
    for h, held in terminal.items():
        print('  ' + ' -> '.join(map(fmt, h)) + ' holds ' + fmt(held))

    def c_local(menu):
        return frozenset() if menu == {'z'} else c(menu)

    def d_local(menu):
        return frozenset() if menu == {'z'} else d(menu)

    subs, irc, _, _ = audit_rules(seller, seller, c_local, d_local)
    assert subs == [False, False] and irc == [True, True]
    seen, arcs = graph(ranks, c_local)
    assert frozenset({'z'}) not in seen
    assert contracts_on(arcs, d_local) and graph(ranks, d_local) == (seen, arcs)
    assert d_local(offpath) != c_local(offpath)
    assert runs(ranks, c_local) == runs(ranks, d_local) == (reached, terminal)
    print(f'Strict weakening: {len(arcs)} reachable transitions; global substitutes fails, '
          'IRC and all histories/holdings preserved')

    # Removal test: same incidence/ranking, completion property, choice containment,
    # original feasibility and IRC (on both sides); only completion substitutes is removed.
    ranks_n = {'A': ('x', 'z')}
    seller_n = {'x': 'A', 'z': 'A'}

    def c_n(menu):
        return menu & {'z'}

    def d_n(menu):
        return menu if menu == {'x', 'z'} else c_n(menu)

    subs, irc, unilateral, pairs = audit_rules(seller_n, seller_n, c_n, d_n)
    assert subs == [True, False] and irc == [True, True] and unilateral
    _, arcs_n = graph(ranks_n, c_n)
    assert (frozenset({'x'}), frozenset({'x', 'z'})) in arcs_n
    assert not contracts_on(arcs_n, d_n)
    _, tc = runs(ranks_n, c_n)
    _, td = runs(ranks_n, d_n)
    assert tc.keys() == td.keys() and len(tc) == 1
    assert next(iter(tc.values())) == {'z'} and next(iter(td.values())) == {'x', 'z'}
    print(f'Negative: {pairs} nested menu pairs; both IRC, D not substitutes; '
          'same history {x} -> {z}, different terminal holds {z} vs {x,z}')


def graph(ranks, choose):
    """Independent reachable-menu traversal; bits enumerate batches in each state."""
    seller = {contract: who for who, order in ranks.items() for contract in order}
    todo, seen, arcs = [frozenset()], set(), set()
    while todo:
        menu = todo.pop()
        if menu in seen:
            continue
        seen.add(menu)
        held_sellers = {seller[x] for x in choose(menu)}
        proposals = [next((x for x in order if x not in menu), None)
                     for who, order in ranks.items() if who not in held_sellers]
        proposals = [x for x in proposals if x is not None]
        for flags in range(1, 2 ** len(proposals)):
            expanded = menu.union(x for i, x in enumerate(proposals) if flags >> i & 1)
            arcs.add((menu, expanded))
            todo.append(expanded)
    return seen, arcs


def contracts_on(arcs, choose):
    return all(choose(new) & old <= choose(old) for old, new in arcs)


def stress():
    from itertools import product

    seller = {'x': 'A', 'z': 'A', 'y': 'B'}
    menus = subsets(seller)
    nested = [(a, b) for a in menus for b in menus if a <= b]
    options = [[(c, d) for c in subsets(a) if feasible(c, seller)
                for d in subsets(a) if c == d or not feasible(d, seller)] for a in menus]
    pairs = checks = local = strict = failure = 0
    for table in product(*options):
        c = dict(zip(menus, (v[0] for v in table))).__getitem__
        d = dict(zip(menus, (v[1] for v in table))).__getitem__
        pairs += 1
        global_sub = contracts_on(nested, d)
        for rank_a in (('x', 'z'), ('z', 'x')):
            ranks = {'A': rank_a, 'B': ('y',)}
            checks += 1
            seen, arcs = graph(ranks, c)
            reachable_sub = contracts_on(arcs, d)
            agrees = all(c(a) == d(a) for a in seen)
            assert not global_sub or reachable_sub
            if reachable_sub:
                local += 1
                strict += not global_sub
                assert agrees and graph(ranks, d) == (seen, arcs)
                assert all(feasible(d(a), seller) for a in seen)
            elif not agrees:
                failure += 1
    assert pairs == 13_824 and checks == 27_648 and 0 < strict < local < checks
    assert failure > 0
    print(f'Exhaustive: {pairs:,} completion pairs, {checks:,} pair/order cases; '
          f'{local:,} satisfy reachable contraction, '
          f'{strict:,} of those fail global substitutes; '
          f'{failure:,} cases fail both reachable contraction and agreement.')


if __name__ == '__main__':
    main()
    stress()
```

## Sources

[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md — Cited source in the original PR
[3] https://github.com/matheconlib/matheconlib/issues/234 — Cited source in the original PR
[4] https://github.com/matheconlib/matheconlib/issues/136 — Cited source in the original PR
[5] https://github.com/matheconlib/matheconlib/issues/38 — Cited source in the original PR
[6] https://github.com/matheconlib/matheconlib/issues/138 — Cited source in the original PR
[7] https://github.com/matheconlib/matheconlib/issues/139 — Cited source in the original PR
[8] https://github.com/matheconlib/matheconlib/issues/148 — Cited source in the original PR
[9] https://github.com/matheconlib/matheconlib/issues/156 — Cited source in the original PR
[10] https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284 — Cited source in the original PR
[13] https://github.com/matheconlib/matheconlib/pull/103 — Cited source in the original PR
[14] https://github.com/matheconlib/matheconlib/pull/174 — Cited source in the original PR
[15] https://github.com/matheconlib/matheconlib/pull/199 — Cited source in the original PR
[16] https://github.com/matheconlib/matheconlib/pull/261 — Cited source in the original PR
[17] https://github.com/matheconlib/matheconlib/pull/279 — Cited source in the original PR
[18] https://github.com/matheconlib/matheconlib/pull/275 — Cited source in the original PR
[19] https://github.com/matheconlib/matheconlib/pull/289 — Cited source in the original PR
[20] https://github.com/matheconlib/matheconlib/pull/283 — Cited source in the original PR
[21] https://github.com/matheconlib/matheconlib/pull/327 — Cited source in the original PR
[22] https://github.com/matheconlib/matheconlib/pull/358 — Cited source in the original PR
[23] https://github.com/matheconlib/matheconlib/pull/561 — Cited source in the original PR
[24] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Matching/Contracts/CumulativeOffer/Basic.lean — Cited source in the original PR
[25] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Matching/Completion.lean — Cited source in the original PR
[26] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Conditions.lean — Cited source in the original PR
[27] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Matching/Contracts/Completion.lean — Cited source in the original PR
[28] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Matching/Classical/Marriage/ToContracts.lean — Cited source in the original PR
[29] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Matching/Contracts/CumulativeOffer/Termination.lean — Cited source in the original PR
[30] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-tasks.json — Cited source in the original PR
[31] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml — Cited source in the original PR
[35] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/MatchingArchitecture.md — Cited source in the original PR
[36] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/roadmap-matching.md — Cited source in the original PR
[37] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/a11fc8688e7b9d508c4dd0f7225dc41dc209e028/data/market.json — Market verdict on the previous matching submission head
[38] https://github.com/matheconlib/matheconlib/tree/f3dd0b4048fba3c0f7a757b39ebaf9254ce8160d — Upstream main observed on December 16, 2026
[39] https://github.com/matheconlib/matheconlib/issues/141 — Upstream #141: observable choice restrictions and mechanism results
[40] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/19 — Existing EconSolve matching solution PR and its collaboration thread
[41] https://github.com/econman-aristotle/matheconlib-ai-lab/issues/73 — Cross-linked December 15 fixture verification sweep
[42] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/.github/workflows/research-artifacts.yml — Live pinned exact-head research checker
[43] https://github.com/matheconlib/matheconlib/blob/4aed0d624bd52248429997abdae3ce975da5afb0/MathEconLib/Matching/Contracts/CumulativeOffer/Invariants.lean — Named invariants at actual upstream draft #279 head
