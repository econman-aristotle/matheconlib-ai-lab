# `validation-choice-completions`: the unique completion drops a contract without reducing demand

**AI-assisted contribution. Verification:** exact enumeration of all eight menus and all 4,096 choice rules on the three-contract carrier; EconSolve artifact layout check; targeted Lean 4.36.0 compilation and separate axiom audit of `EconSolveResearch.result` at MathEconLib revision `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. No remote checker run or maintainer acceptance is claimed.[2][3]

## Question and model

The brief asks for a same-counterparty example, the substitute hull and envelope, a proof that a candidate is or is not a completion, and separate checks of IRC and the law of aggregate demand.[1][13]
Use the buyer from Hatfield–Kominers (2025), Example 6.1, as already instantiated in MathEconLib's `ChoiceFunction.Counterexamples.Completion` under different names: our `a`, `a′`, `b` are its `a`, `b`, `c`.[31]
The original and completed rules and the hull's failure as a completion are already in `MathEconLibTest.Choice.CompletionCounterexamples`; the results here are the explicit hull–envelope comparison, the identification of both envelopes with the **unique** substitutable completion, and the separate demand check.[31]

There is one buyer and two counterparties. Contracts `a` and `a′` are alternative terms with one counterparty; `b` comes from the other. A set is feasible iff it does not contain both `a` and `a′` (injectivity of the counterparty map on that set). All eight subsets of `X = {a,a′,b}` are allowed **menus**. The buyer's actual choice `C(Y)` is the highest-ranked available feasible bundle under the strict ranking

`{a,b} ≻ {a′} ≻ {a} ≻ {b} ≻ ∅ ≻ {a′,b}`.

The ordering of `{a}` and `{b}` is immaterial because `{a,b}` dominates both whenever both are available. The last bundle is below the outside option. This is the maximization model of `ChoiceFunction.ofFeasibleBundleOrder`; the Lean client implements the three-contract formula directly, rather than instantiating the preference constructor. No tie breaking, utilities over infeasible bundles, or market mechanism is assumed.[12]

## All eight menus

Write `H` for `C.substituteHull`, `U` for `substituteEnvelope partner C`, and `D(Y) = Y \ {b}` if `a′ ∈ Y`, otherwise `Y`. The library puts an offered contract in `H(Y)` if `C` chooses it on **some superset** of `Y`; it puts an offered contract in `U(Y)` if `C` chooses it on **every feasible subset** of `Y` containing it (`mem_substituteHull`, `mem_substituteEnvelope`).[6][7]

| Menu `Y` | Feasible menu? | `C(Y)` | `H(Y)` | `U(Y) = D(Y)` |
|---|---|---|---|---|
| ∅ | yes | ∅ | ∅ | ∅ |
| `{a}` | yes | `{a}` | `{a}` | `{a}` |
| `{a′}` | yes | `{a′}` | `{a′}` | `{a′}` |
| `{b}` | yes | `{b}` | `{b}` | `{b}` |
| `{a,a′}` | no | `{a′}` | `{a,a′}` | `{a,a′}` |
| `{a,b}` | yes | `{a,b}` | `{a,b}` | `{a,b}` |
| `{a′,b}` | yes | `{a′}` | `{a′,b}` | `{a′}` |
| `{a,a′,b}` | no | `{a,b}` | `{a,b}` | `{a,a′}` |

**Hull.** Every offered `a` or `b` has the superset `X` as a witness. For `a′`, every proper menu that contains it already chooses it, but the full menu does not, and it has no strict superset. Thus `H` is the identity except that it drops `a′` from `X`.

**Envelope.** An offered `a` or `a′` is chosen on every feasible submenu containing it. The only feasible submenu that rejects an offered contract is `{a′,b}`, where `b` is rejected. Hence precisely the menus containing both `a′` and `b` lose `b` under `U`, so `D = U`. As witnesses of incomparability, `b ∈ H({a′,b}) \ U({a′,b})` and `a′ ∈ U(X) \ H(X)`.

## Completion verdict and the obstruction

The library's `C.IsCompletionOf partner D` requires, at every `Y`, either `D(Y) = C(Y)` or **the chosen set `D(Y)`** contains two distinct contracts with the same counterparty. `SubstitutablyCompletable` adds substitutability of that same witness; `HasConsistentSubstitutableCompletion` also adds its IRC. An infeasible menu by itself does not license a different feasible output.[5]

- **Accept `D`.** On each feasible menu, it agrees with `C`. On the two infeasible menus, it returns `{a,a′}`, which is not injective under the counterparty map. Its only rejection is `b` in the presence of `a′`: that rejection persists under menu enlargement. Thus it meets `IsCompletionOf` and `Substitutable`. The completed choice is auxiliary, not a proposal to sign both versions of a contract.
- **Reject `H` as a completion.** It chooses `{a′,b}` on the feasible menu `{a′,b}`; the chosen set is feasible but differs from `C({a′,b}) = {a′}`. This violates `IsCompletionOf.eq_of_injOn_menu` even though `H` is a substitutable enlargement.[5][6]
- **Uniqueness.** Let `E` be any substitutable completion, without assuming IRC or demand monotonicity. On `{a′,b}` it must reject `b`, so by substitutability it rejects `b` at `X`. Since `C(X) = {a,b}`, equality is impossible. Therefore the completion disjunction forces `E(X) = {a,a′}`, the only remaining infeasible choice. Contracting to `{a,a′}` forces both contracts to remain chosen. All other menus are feasible and force exact agreement with `C`. Thus `E = D`.
- **Residual obstruction: preservation of original contracts, not of their number.** Full-menu acceptance requires dropping `b`. No substitutable completion can be an enlargement. Equivalently, `H ≰ U` violates the necessary sandwich in `enlarging_substitutable_completion_iff_sandwich`; that criterion only covers *enlarging* completions.[7]
  `C` also fails feasible contraction: `b ∈ C(X) ∩ {a′,b}` but `b ∉ C({a′,b})`. This gives failure of `C ≤ U` via `le_substituteEnvelope_iff` and of unilateral substitutability via `unilaterallySubstitutable_iff_le_substituteEnvelope` (the finite-valuedness, feasibility and IRC hypotheses hold here).[7]
  This rejection is **not** a certificate of bare noncompletability: deleting the witnessed rejected contract `b` from `X` leaves the infeasible residual `{a,a′}`. That misses the feasible-residual hypothesis in `not_substitutablyCompletable_of_rejectionEvidence`.[9]

## IRC and aggregate demand are separate checks

- **IRC (`Consistent`).** For `C`, deleting only unchosen contracts leaves the strict maximizer available, and the set of competitors only shrinks. For `D`, the only strict deletion `D(Y) ⊆ V ⊊ Y` is the removal of `b` from a menu containing `a′`. The blocker stays, so choosing after the deletion returns the same set. Therefore `D` witnesses `HasConsistentSubstitutableCompletion`. With substitutes and IRC it is path independent; since `D = U`, taking `U.pathIndependentMinorant` leaves `D` unchanged. Thus `pathIndependentEnvelope partner C = D` as well.[5][8][10]
- **Law of aggregate demand (`SizeMonotone`).** For both rules, the empty menu yields zero and every nonempty menu yields at least one. `C` chooses two exactly when both `a` and `b` are offered. `D` chooses two exactly when `a` and at least one of `a′` or `b` are offered. Both conditions persist under expansion and no choice exceeds two, so neither cardinality can fall. In particular `{a,b} ⊂ X` changes `D`'s chosen identities from `{a,b}` to `{a,a′}` without changing its size. The Lean proof uses an injection from `D(Y)` to `D(Z)` when `a′` enters the menu, mapping `b` to `a′` and fixing the other contracts. The two are not both selected in the smaller menu in that case.[8]
- The hull happens to satisfy both IRC and LAD here as well (check the table), but still is not a completion. This result neither proves nor contradicts the pinned note's distinct four-contract example ruling out **every** demand-preserving substitutable completion. That example and the finite rejection-witness bound are presented there as mathematical proofs, not completed Lean formalizations.[4]

## Pinned source and public overlap

- The deployed row matched the campaign copy (catalogue coordination timestamp `2026-12-11T20:13:25.176881Z`). The lab's research workflow pins `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; this is the source used for declarations and Lean, not the MEL checker environment.[1][3][13]
  Upstream #47 remains open as a tracker for checked applications; this is a concrete downstream client, not a new headline theorem upstream.[30]
- The #38 timeline shows closure by merged PR #103; #103 supplies the general choice conditions, hull, completion predicates and the preexisting counterexample. The #138 timeline shows closure on #174 and reopening on the same day; the issue remains open, but #174 supplied the many-to-one existence interface using jointly substitutable and IRC completions. Git ancestry put both merges (`ad2423b9f5b6c5f560671ef127c782f0d9c3047b`, `6167e4396511963ae7bec5aba26eaf7df477b8d5`) at the pin.[14][15][16]
  #138 is market-level work and does not make the three-contract choice exercise an outcome, strategy-proofness, or stability claim.[15][17]
- #275 merged the envelope, rejection evidence, path-independent minorant and examples (`3ec7a46a7659354d3bf5b0b5063225f4cac6ad8c`). #289 subsequently generalized the path-independent envelope APIs (`63432c920a6f54a19ac62ac6af92211001a33974`): `hasConsistentSubstitutableCompletion_iff_pathIndependentEnvelope_isCompletionOf` no longer takes original-rule IRC, whereas `substitutablyCompletable_iff_substituteEnvelope_isCompletionOf` still does. Both merges are ancestors of the pin. The upstream example's `envelope_eq_allChoice` and `complements_not_completable` are different fixtures, not the computation above.[18][19][11]
  The upstream note reports the historical build/audit at `52255e6e83e5e48d615244962af405654f1aa1d1`; that is not the final #275 head or the research pin, and is not evidence for this deliverable.[4][29]
- On 14 December 2026, upstream `main` was `084f860affe32ba568c666b9fceceeeb7cc7591d`, a descendant of the pin; no source differences appeared in `MathEconLib/Choice`, its choice examples/tests, or the follow-up note. An audit reconciled all 100 live open PR numbers/heads with the path inventory and checked the changed-head diff. Draft #279 adds cumulative-offer invariants and a choice idempotence lemma; draft #358 adds roster-level uniform preservation, not this completion test.[20][21][22]
  Neither draft was merged at the pin or the observed `main`; the latter adds no patch to the audited choice paths.[21][23]
- Downstream `main` remained `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`. The 20 live PR heads and their changed paths matched the campaign baseline; none touched this task's `research-work/` path, and there were zero closed PRs. Lab #19 (head `457cdbf700603599072f3f792207012bf2e18e0a`) concerns agreement along reachable cumulative-offer histories, not the hull/envelope or demand check for this rule. The task issue search, register and public research index at ledger revision `4c1d966845516f95786062412f72c6d1daa22f28` showed no submission/receipt for this task.[24][25][28]
  Neither a local Lean check nor an absent duplicate amounts to acceptance.[2][26][27]

## Reproduce the finite certificate

Run the following Python 3 block (standard library only, no network). It computes original choices by ranking, hull by supersets, and envelope by feasible submenus. It then compares every menu to the table and independently enumerates **all** deterministic menu-to-submenu rules, even rules that select duplicate counterparties. IRC and LAD are evaluated independently. A rule that was not a completion is not discarded until after the completion predicate itself is evaluated.

```python
from itertools import combinations, product

X = frozenset(('a', 'p', 'b'))  # p denotes a-prime

def subsets(s):
    xs = tuple(sorted(s))
    return [frozenset(c) for n in range(len(xs) + 1) for c in combinations(xs, n)]

S = subsets(X)
N = [(v, y) for v in S for y in S if v <= y]
z, a, p, b, ap, ab, pb = map(frozenset, ('', 'a', 'p', 'b', 'ap', 'ab', 'pb'))
rank = (ab, p, a, b, z, pb)

def feasible(s):
    return not ap <= s

assert set(rank) == {s for s in S if feasible(s)}
C = {y: next(s for s in rank if s <= y) for y in S}
H = {y: frozenset(x for x in y if any(y <= w and x in C[w] for w in S)) for y in S}
U = {y: frozenset(x for x in y if all(x in C[v] for v in S if x in v <= y and feasible(v)))
     for y in S}
D = {y: y - b if p <= y else y for y in S}
rows = [(z,z,z,z), (a,a,a,a), (p,p,p,p), (b,b,b,b), (ap,p,ap,ap),
        (ab,ab,ab,ab), (pb,p,pb,p), (X,ab,ab,ap)]
assert {y for y, *_ in rows} == set(S)
assert all((C[y], H[y], U[y]) == (c, h, u) for y, c, h, u in rows)
assert U == D and H[pb] - U[pb] == b and U[X] - H[X] == p

def completion(f):
    return all(f[y] == C[y] or not feasible(f[y]) for y in S)

def substitutes(f):
    return all(f[y] & v <= f[v] for v, y in N)

def irc(f):
    return all(f[v] == f[y] for v, y in N if f[y] <= v)

def lad(f):
    return all(len(f[v]) <= len(f[y]) for v, y in N)

assert all(feasible(C[y]) for y in S)
assert (completion(C), substitutes(C), irc(C), lad(C)) == (True, False, True, True)
assert (completion(H), substitutes(H), irc(H), lad(H)) == (False, True, True, True)
assert (completion(D), substitutes(D), irc(D), lad(D)) == (True, True, True, True)
assert b <= C[X] and not b <= D[X] and not feasible(X - b)
assert feasible(pb) and b <= (pb - C[pb])

total, count, sub_count, enlarge_count = 0, 0, 0, 0
for values in product(*(subsets(y) for y in S)):
    total += 1
    f = dict(zip(S, values))
    if completion(f):
        count += 1
        if substitutes(f):
            sub_count += 1
            enlarge_count += int(all(C[y] <= f[y] for y in S))
            assert f == D and irc(f) and lad(f)
assert (len(S), len(N), total, count, sub_count, enlarge_count) == (8, 27, 4096, 6, 1, 0)
print(f'{len(S)} menus; {len(N)} nested pairs; {total} rules; {count} completions; '
      f'{sub_count} substitutable completion (IRC and LAD); {enlarge_count} enlarging.')
print('Hull fails on {p,b}; the unique completion drops b on {a,p,b}.')
```

**Formal scope.** The sibling `Proof.lean` checks the completion disjunction, the exact hull formula, equality of the candidate to both envelopes, LAD, existence with IRC, uniqueness among substitutable completions, rejection of the hull, incomparability of hull and envelope, and absence of a substitutable enlargement. The targeted audit built the required MathEconLib modules from pinned source in a private workspace, compiled the submitted file with `-DwarningAsError=true`, and verified in a separate import that `EconSolveResearch.result` is a theorem depending only on `propext`, `Classical.choice`, and `Quot.sound`. The Python check verifies the full table and finite enumeration, not the Lean declaration. No general LAD criterion for completions or new market theorem is asserted.[2][3]

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-choice-completions.md
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/SubstitutableCompletionFollowup.md
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Matching/Completion.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/SubstituteHull.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Matching/SubstituteEnvelope.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Conditions.lean
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Matching/CompletionEvidence.lean
[10] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Matching/PathIndependentEnvelope.lean
[11] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Choice/SubstituteEnvelope.lean
[12] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Matching/Preferences.lean
[13] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json
[14] https://github.com/matheconlib/matheconlib/issues/38
[15] https://github.com/matheconlib/matheconlib/issues/138
[16] https://github.com/matheconlib/matheconlib/pull/103/files
[17] https://github.com/matheconlib/matheconlib/pull/174/files
[18] https://github.com/matheconlib/matheconlib/pull/275/files
[19] https://github.com/matheconlib/matheconlib/pull/289/files
[20] https://github.com/matheconlib/matheconlib/pull/279/files
[21] https://github.com/matheconlib/matheconlib/pull/358/files
[22] https://github.com/matheconlib/matheconlib/pulls
[23] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[24] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[25] https://github.com/econman-aristotle/matheconlib-ai-lab/issues?q=validation-choice-completions
[26] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[27] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[28] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/19/files
[29] https://github.com/matheconlib/matheconlib/actions/runs/41660821485
[30] https://github.com/matheconlib/matheconlib/issues/47
[31] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibTest/Choice/CompletionCounterexamples.lean
