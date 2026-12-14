# Transporting a retailer’s choices across inventory systems

Task: `validation-choice-transport`. The deployed catalogue and the pinned brief ask for two explicit nested menus, transport of the chosen sets, substitutability and consistency, and a product outside the embedding’s image.[1][2]

**Result.** The retailer buys checkout A and the inventory app from both `{A, I}` and `{A, B, I}`. The new system chooses exactly the corresponding two SKU codes from either encoded menu, even when the larger menu also contains an unmapped scanner. The choice satisfies substitutability and consistency on all menus in both systems. A second contraction, which removes the winning checkout, shows why substitutability is an inclusion and why consistency needs its retention hypothesis.

**AI-assisted contribution. Verification:** Pinned source and public coordination inspected; the lab’s report-path validator and the exact, exhaustive Python fixture below were run on this report. The argument is mathematical, not a new Lean compilation or axiom audit. No maintainer acceptance is claimed.

## Model: choose products, not a set of tied bundles

Let `A` and `B` be competing checkout systems and `I` an inventory app. The legacy catalogue is `X = {A, B, I}`. A menu `S ⊆ X` lists available products. The retailer can buy any subset `T ⊆ S` with at most one checkout system, including `∅`. Prices are fixed across menus, at `p(A)=3`, `p(B)=4`, `p(I)=4`. Take the pinned retailer example’s concrete valuation `exampleValue`: value 10 per item, less 2 if `A,I` are both bought, 5 if `B,I` are both bought, and 2 if `A,B` are both bought.[7]

The last penalty is inactive under the capacity constraint. The retailer maximizes `U(T) = v(T) − ∑_{i∈T} p(i)`. This uses the example’s `surplus` objective, but imposes the capacity constraint explicitly in the maximization.[7]
The example’s `demand` takes a product menu and returns a **set of maximizing bundles**, with no checkout-capacity guard in that definition; `relaxedDemand_eq` applies to a different, unconstrained, price-seven menu.[7]
Here `C(S)` is the **unique maximizing bundle itself**, a subset of `S`. Thus it is a product-level choice function in the sense of `MathEconLib.Choice.ChoiceFunction` (`choose_subset`).[24]
The price vector is a new illustrative assumption, not an estimate or an implication of the example’s `FitsObservations` or `HasSubstitutesTriangle`.[7]

| Feasible bundle | `∅` | `{A}` | `{B}` | `{I}` | `{A,I}` | `{B,I}` |
|---|---:|---:|---:|---:|---:|---:|
| Surplus | 0 | 7 | 6 | 6 | 11 | 7 |

Adding `I` when available raises surplus by 6, 4 or 1, respectively, with no checkout, with A, or with B. Holding fixed whether `I` is bought, the ranking of checkout configurations is strictly A, B, no checkout: surpluses are `7 > 6 > 0` without `I` and `11 > 7 > 6` with it. Therefore there is a unique maximum on every legacy menu. Choose `I` whenever offered, choose A whenever offered, and choose B exactly when B is offered and A is not. The proof needs strict comparisons only between competing feasible options conditional on app inclusion; it does not assume all bundles have different surpluses.

## Proof: the rule and its transport

Write `W ⊆ V` for a smaller and larger menu. In `MathEconLib.Choice.ChoiceFunction`, `substitutable_iff_chernoff` identifies `Substitutable` with `C(V) ∩ W ⊆ C(W)` (substitution on contraction, or Sen’s α).[5]
`Consistent` is irrelevance of rejected alternatives (IRC): if `C(V) ⊆ W ⊆ V`, then `C(W) = C(V)`.[5]

- **Substitutability of `C`.** For `x ∈ C(V) ∩ W`, if `x` is I or A, it remains selected because it remains offered. If `x` is B, A was absent from `V`, so A is also absent from `W` and B is still selected. This proves Chernoff, hence the library’s substitution condition.
- **Consistency of `C`.** If `C(V) ⊆ W ⊆ V`, the maximizing bundle from `V` is still feasible in `W`. Every bundle feasible in `W` was feasible in `V`, with the same prices and surplus, so no different bundle can tie or beat that unique maximizer. Thus `C(W)=C(V)`.

The new catalogue is `Y = {301, 614, 725, 902}`, with embedding `e(A)=301`, `e(B)=614`, `e(I)=725`. The image `R={301,614,725}` excludes SKU 902, a scanner added in the new system. For a target menu `N ⊆ Y` define

> `D(N) = e[C(e⁻¹[N])]`, where `e⁻¹[N] = {x ∈ X : e(x) ∈ N}`.

Here `e[·]` denotes set image, not a change of prices, capacity or preferences. This is exactly `ChoiceFunction.map`; `mem_map_iff` describes its membership by an image witness, `mem_map` identifies membership at an embedded SKU, and `map_apply_image` proves the image-menu identity.[6]

**Transport and scanner.** Injectivity gives `e⁻¹[e[S]] = S` for every `S ⊆ X`, hence `D(e[S]) = e[C(S)]`. For arbitrary `N`, the two menus `N` and `N ∩ R` have the same preimage, so `D(N)=D(N ∩ R) ⊆ N ∩ R`. SKU 902 is never chosen, even if it is the only SKU offered (`D({902})=∅`, since `C(∅)=∅`). This is exclusion by the representation, not evidence of low value or an economic recommendation about scanners.

**Target conditions, including mixed menus.** For `W′ ⊆ V′`, put `W = e⁻¹[W′]`, `V = e⁻¹[V′]`; then `W ⊆ V`. If `y ∈ D(V′) ∩ W′`, write `y=e(x)` with `x ∈ C(V)` by the image formula. Then `x ∈ W`, so `x ∈ C(W)` and `y ∈ D(W′)`. If `D(V′) ⊆ W′`, every `x ∈ C(V)` has `e(x) ∈ W′`, so `C(V) ⊆ W`. Original consistency gives `C(W)=C(V)` and taking images gives `D(W′)=D(V′)`. These are the preservation arguments of `Substitutable.map` and `Consistent.map` at the pin.[6]
Conversely, if the target satisfies either condition, apply it to image menus `e[W] ⊆ e[V]`; injectivity and the image-menu identity pull back the Chernoff inclusion or the IRC equality. In particular a bad legacy menu pair cannot be masked by encoding its products.

## Explicit nested menus

| Menu | Offered | Chosen | Winning surplus on the legacy preimage |
|---|---|---|---:|
| `W` | `{A,I}` | `{A,I}` | 11 |
| `V` | `{A,B,I}` | `{A,I}` | 11 |
| `e[W]` | `{301,725}` | `{301,725}` | 11 |
| `e[V]` | `{301,614,725}` | `{301,725}` | 11 |
| `V⁺ = e[V] ∪ {902}` | `{301,614,725,902}` | `{301,725}` | 11 |
| Unmapped only | `{902}` | `∅` | 0 |

For `W ⊊ V`, `C(V) ∩ W = {A,I} = C(W)`, and `C(V) ⊆ W`, so this also tests IRC with its hypothesis true. For `e[W] ⊊ e[V]` and `e[W] ⊊ V⁺`, the intersection with `e[W]` and both larger-menu choices are `{301,725}`. These contractions remove a rejected checkout (and, for `V⁺`, the scanner), not a selected item.

In contrast, shrink `V` to `{B,I}`. Then the overlap `C(V) ∩ {B,I}` is only `{I}`, a **proper** subset of `C({B,I}) = {B,I}` (surplus 7). The encoded contraction from `V⁺` to `{614,725}` likewise keeps 725 and newly selects 614. IRC does not require equality in either contraction, because it removed A (SKU 301), a selected product. Thus the equalities on the primary pair do not come from incorrectly treating substitutability as monotonicity of the whole chosen set.

## Exact reproduction

Run this block with Python 3, no dependencies. It enumerates feasible bundles by exact integer surplus, checks their unique optima against the derived rule on all legacy menus, and compares the transported choice with a separate SKU-native optimizer on all target menus. The SKU-native optimizer uses the net surplus table for bundles of registered SKUs and does not call the legacy rule. Both spaces are tested on **every** nested pair, including the literal insertion form of `Substitutable` and the IRC antecedent. The explicit contractions test the direction of the inclusion and that removing a selected product is not an IRC test.

```python
from itertools import combinations


def powerset(items):
    seq = sorted(items)
    return [frozenset(c) for k in range(len(seq) + 1)
            for c in combinations(seq, k)]


def unique_best(bundles, surplus):
    values = {bundle: surplus(bundle) for bundle in bundles}
    high = max(values.values())
    winners = [bundle for bundle, value in values.items() if value == high]
    assert len(winners) == 1, (values, winners)
    return winners[0], high


A, B, I = "A", "B", "I"
X = frozenset({A, B, I})
Y = frozenset({301, 614, 725, 902})
checkout = {A, B}
e = {A: 301, B: 614, I: 725}
R = frozenset(e.values())
outsider = 902
assert set(e) == X and len(R) == len(X) and Y - R == {outsider}
prices = {A: 3, B: 4, I: 4}
penalties = [(frozenset({A, I}), 2), (frozenset({B, I}), 5),
             (frozenset({A, B}), 2)]


def net(bundle):
    return (10 * len(bundle) - sum(loss for pair, loss in penalties if pair <= bundle)
            - sum(prices[x] for x in bundle))


def legacy(menu):
    return unique_best((b for b in powerset(menu) if len(b & checkout) <= 1), net)


def rule(menu):
    return ((menu & {I}) | ({A} if A in menu else (menu & {B})))


def image(menu):
    return frozenset(e[x] for x in menu)


def preimage(menu):
    return frozenset(x for x in X if e[x] in menu)


def transported(menu):
    return image(legacy(preimage(menu))[0])


sku_surplus = {frozenset(b): v for b, v in (
    ((), 0), ((301,), 7), ((614,), 6), ((725,), 6),
    ((301, 725), 11), ((614, 725), 7),
)}


def native(menu):
    return unique_best((b for b in sku_surplus if b <= menu), sku_surplus.__getitem__)


def all_conditions(universe, choice):
    menus = powerset(universe)
    nested = guarded = strict = 0
    for small in menus:
        assert choice(small) <= small
        for big in menus:
            if not small <= big:
                continue
            nested += 1
            c_small, c_big = choice(small), choice(big)
            overlap = c_big & small
            assert overlap <= c_small
            strict += overlap < c_small
            if c_big <= small:
                guarded += 1
                assert c_small == c_big
            for x in universe:
                if x not in choice(small | {x}):
                    assert x not in choice(big | {x})
    assert strict > 0 and 0 < guarded < nested
    return len(menus), nested, guarded


for menu in powerset(X):
    assert legacy(menu)[0] == rule(menu)
    assert preimage(image(menu)) == menu
    assert transported(image(menu)) == image(legacy(menu)[0])
for menu in powerset(Y):
    direct_choice, direct_value = native(menu)
    assert direct_choice == transported(menu)
    assert direct_value == legacy(preimage(menu))[1]
    assert transported(menu) <= menu & R
    assert transported(menu) == transported(menu | {outsider}) == transported(menu & R)

W, V = frozenset({A, I}), X
assert W < V and image(W) < image(V)
assert legacy(W) == legacy(V) == (W, 11)
assert legacy(V)[0] & W == W and legacy(V)[0] <= W
Vplus = image(V) | {outsider}
assert image(W) < Vplus
assert transported(image(W)) == transported(image(V)) == transported(Vplus) == {301, 725}
assert transported(Vplus) & image(W) == transported(image(W))
assert transported(Vplus) <= image(W)
assert transported({outsider}) == frozenset() and native({outsider}) == (frozenset(), 0)
alt = frozenset({B, I})
assert alt < V and image(alt) < Vplus
assert legacy(alt) == (alt, 7)
assert legacy(V)[0] & alt == {I} < legacy(alt)[0] and not legacy(V)[0] <= alt
assert transported(Vplus) & image(alt) == {725} < transported(image(alt))
assert not transported(Vplus) <= image(alt)

old = all_conditions(X, lambda menu: legacy(menu)[0])
new = all_conditions(Y, transported)
print(f"Legacy: {old[0]} menus, {old[1]} nested pairs, {old[2]} IRC antecedents true.")
print(f"New: {new[0]} menus, {new[1]} nested pairs, {new[2]} IRC antecedents true.")
print("Primary menus choose A+I (surplus 11) -> {301, 725}; SKU 902 is never selected.")
print("Removing A activates B; I (SKU 725) is the only previously chosen item that survives.")
```

Observed: 8 legacy menus and 27 nested pairs (10 with the IRC antecedent true); 16 new-system menus and 81 nested pairs (30 with the IRC antecedent true). The counts include pairs with identical smaller and larger menus.

## Source revision, overlap and limits

- **Snapshot vs. source.** The deployed task matches the campaign snapshot, which records coordination as of `2026-12-11T20:13:25.176881Z`; the research workflow pins `c38cf7b41f22dac9a71272b2671ffc1fe923d284`.[1][2][4]
  On the GitHub read of 2026-12-14 UTC, upstream `main` was `084f860affe32ba568c666b9fceceeeb7cc7591d`.[15]
  The three cited Choice/example files had no diff against the research pin.[5][6][7]
- **Merged upstream work.** Closed design issue #38 describes market-free choice transport with property preservation; its timeline links PR #103, whose changed files include `Conditions.lean` and `Map.lean`.[12][9]
  PR #257 touched both files in its conversion to Lean modules; PR #338 added `RetailerSubstitution.lean` and its umbrella import, not a mapped-inventory client.[22][10]
  All three merge commits (`ad2423b9f5b6c5f560671ef127c782f0d9c3047b`, `691eafb68f87dcb20775c1d4cb16726c0b23092a`, `b78f458301540d36fcb0baed64242d086b74393e`, respectively) are ancestors of both the pin and observed `main`.[9][22][10]
- **Open upstream work.** The live changed-path sweep checked 100 open PRs including drafts, matched counts to `changedFiles` and number/head pairs to paginated REST, and found one touching the three exact files: draft #279, head `4aed0d624bd52248429997abdae3ce975da5afb0`.[14][11]
  Its `Conditions.lean` hunk proposes `Substitutable.idempotent` for cumulative offers; that is not the pinned `Consistent.idempotent` and neither lemma is required here.[11][5]
  Open issue #204 uses `ChoiceFunction.map` in a different problem—relabeling entire contracts markets by equivalences, with endpoints and stability—not a non-surjective product crosswalk.[13][6]
  Its discussion points back to classical marriage relabeling; referenced PR #182 was still open and unmerged, and its paths concern classical matching and supporting modules, not the three audited files.[13][23]
- **Downstream overlap.** Lab `main` was `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`. All 20 PRs returned (including drafts) were checked for complete changed-path lists; none touched `research-work/validation-choice-transport/`, and the lab issue list had no matching task thread.[16][17]
  The closest lab PR by topic, open #19 at `457cdbf700603599072f3f792207012bf2e18e0a`, has `research-work/roadmap-matching/{Proof.lean,REPORT.md}` and addresses buyer-choice agreement under completion on reachable cumulative-offer menus, not transport across SKU encodings.[20]
  The register on lab `main` and the public research index at `4c1d966845516f95786062412f72c6d1daa22f28` had no acceptance or activity for this task.[18][19]
- **What is established.** The mathematical proof gives preservation and reflection for any injective encoding of a choice function, and the finite enumerator checks this retailer’s stated menus and every other menu in both finite catalogues. This does not prove gross substitutes under varying prices, identify preferences over unmapped items, or handle two different old products sharing a SKU. The upstream headline-result guidelines and issue #47 call for a compiled application when presenting a new or materially changed headline result; this is a downstream report applying existing results, not a new headline theorem or a compiled Lean client.[8][21]
  The downstream research protocol explicitly permits a report, and the pinned Lean workflow is conditional on a Lean artifact.[3][4]

## Sources

[1] https://main.d1y0ib0adsleqs.amplifyapp.com/formal-tasks.json
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-choice-transport.md
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Conditions.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Map.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Choice/RetailerSubstitution.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/CONTRIBUTING.md
[9] https://github.com/matheconlib/matheconlib/pull/103
[10] https://github.com/matheconlib/matheconlib/pull/338
[11] https://github.com/matheconlib/matheconlib/pull/279
[12] https://github.com/matheconlib/matheconlib/issues/38
[13] https://github.com/matheconlib/matheconlib/issues/204
[14] https://github.com/matheconlib/matheconlib/pulls
[15] https://github.com/matheconlib/matheconlib/tree/084f860affe32ba568c666b9fceceeeb7cc7591d
[16] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[17] https://github.com/econman-aristotle/matheconlib-ai-lab/issues
[18] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[19] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[20] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/19
[21] https://github.com/matheconlib/matheconlib/issues/47
[22] https://github.com/matheconlib/matheconlib/pull/257
[23] https://github.com/matheconlib/matheconlib/pull/182
[24] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Basic.lean
