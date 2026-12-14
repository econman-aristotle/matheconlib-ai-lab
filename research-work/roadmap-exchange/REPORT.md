# `roadmap-exchange`: Which demand ties can clear a quoted price?

**Result.** In finite pure exchange with linear household preferences and strictly positive quoted prices, a jointly clearing selection of individual demands exists exactly when every group of households can spend its combined endowment income on the goods that are best buys for at least one member of the group. The reusable object is a nonnegative spending matrix confined to those household–good pairs. It needs no new preference, budget, equilibrium, or price-selection API.

## Baseline and roadmap audit

The [public task](https://main.d1y0ib0adsleqs.amplifyapp.com/#research/task/roadmap-exchange) and checked-in brief ask for a distinct demand or welfare result, not another proof of existence or a graded proof submission.[1][2][3]
The catalogue and coordination snapshot were sampled at `2026-12-11T20:13:25.176881Z`; `roadmap-exchange` has priority 3 and `relatedPulls: []` in that edition. The empty task-level list does not imply that adjacent work is absent.[4][5]
The catalogue's source SHA and the research workflow checkout are both `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; the separate graded-proof Lake pin is `b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5`.[4][6][8]
The live read was on **2026-12-14 UTC**; `git ls-remote origin refs/heads/main` matched local `origin/main` at `084f860affe32ba568c666b9fceceeeb7cc7591d`. The pin is its ancestor. The diff is empty for the pure-exchange library, examples and tests and for the `Choice`, `Preferences`, `RevealedPreference` and `Welfare` library paths.[16]

### What the pinned source provides

| Pinned module | Contract and relevance |
|---|---|
| `PureExchange.Basic` | `Orthant L` is the nonnegative subtype. `budgetSet e p` compares `dot p x.val` to `dot p e`; `demand P e p` is `Choice.maximizers P.toPreference` on that budget. `mem_demand` requires feasibility **and** `P.le y x` for every affordable `y`. `IsWalrasianEquilibrium` requires exact physical clearing, nonnegative endowments and nonnegative nonzero prices; positivity and normalization are not fields. `isWalrasianEquilibrium_iff` exposes the demand-membership formulation.[10] |
| `PureExchange.Demand` and `PureExchange.FixedPoint` | `Internal.cappedDemand_mem_of_tendsto` uses positive *limiting endowment income*, not positivity of every price on the simplex; the proof uses both closed contours. `Internal.exists_capped_fixedPoint` applies Kakutani to the capped household correspondences and the price auctioneer, not to a selected household demand.[11][13] |
| `PureExchange.Existence` | `exists_walrasianEquilibrium` assumes `0 < L`, every individual endowment coordinate strictly positive, and `PreferenceRegularity` for each complete preference (both closed contours, convex upper contours, strong monotonicity). The household type is finite and may be empty. It drops the slack temporary caps and returns normalized strictly positive prices, full-budget demand, budget exhaustion and exact clearing. It does not certify a price supplied by the user.[10][12] |
| `Examples.Linear` and `Examples.ZeroIncome` | `Linear.exists_equilibrium` applies the named theorem; `distinct_tied_demand` proves both `(2,0)` and `(0,2)` demanded at `(1/2,1/2)` by the sum preference with endowment `(1,1)`. `ZeroIncome.cappedDemand_graph_not_isClosed` uses endowment `(1,0)` and cap `(2,2)` as `(ε,1−ε)` approaches `(0,1)`; the limiting income is zero and `(2,0)` strictly beats the formerly optimal endowment. This is not a failure of existence with strictly positive individual endowments.[14][15] |

### What is merged, in review, or still a design

- **#234 remains open.** Its GE row still says “Placeholder”; the 17 November comments scoped a first finite pure-exchange application, then linked #331. The initial comment describes nonempty households; the merged statement also covers the empty case. The later timeline links to the DiD and mixed-logit work do not supersede the GE row.[17][24][12]
- **#455 remains open.** The #452 review led to a separate request for *all* support-and-contact bundles scaled into demand, an attained unit-cost statement, and a shared `nonnegativeBudget p m` leaving the observed and endowment APIs as specializations. The comments agree on placement and separate import pins; neither the tied-support result nor the budget refactor is in #452’s changed files, or in the audited pin/tip.[20][27][37]
- **#462 remains open.** The issue reports an abstract Lean check of the fixed-utility Hicksian–Marshallian set equality under attained minimum cost and exclusion of higher utility at that income. Its comment treats the nonhomothetic client as optional. This is design/prototype evidence, not a corresponding open PR or merged declaration found in the path audit; the discussion’s local results do not change that.[21][39][44]
- **#559 remains open and non-blocking.** It owns shared strict/weak expenditure bounds and budget exhaustion under relative local nonsatiation, with #481, existing exchange existence and #315 as callers. It explicitly leaves the shared budget representation to #455. The #322, #441 and #455 threads confirm that split.[22][18][19]

The named heads below are the **live** heads, not IDs inferred from the dated catalogue. I read paginated issue comments and timelines (including cross-references), checked the linked PR threads, and swept complete changed-file lists for all 100 open upstream PRs, plus closed/referenced candidates. I compared returned file counts to `changed_files` and tested Git ancestry at both revisions. The open heads and any synthetic test-merge SHAs in the rows below are in **neither** ancestry.[5][44][16]

| PR and observed state | Actual changed paths and scope; ancestry |
|---|---|
| **#331, merged** 2026-12-01; head `24806dc71179e3527145114a11a1bf3887db2ce9` | Adds `GeneralEquilibrium/PureExchange/{Basic,Demand,FixedPoint,Existence}.lean`, its entry point, `Choice/Compact.lean`, the linear/zero-income examples and test pins. Merge `aed4bd7d21acfb9b9b87036b55a61e2746a1de59` is in **both** pin and tip; subsequent Mathlib-upgrade merge #357 (`4dce7e5bffdb8c2dbde7fe76118461c1fad292c2`) is also in both and touches `Demand.lean` and `FixedPoint.lean`.[24][38][16] |
| **#334, open / ready**; head `53b247db1592b0d6ebe3b15bc7ec3b8a925c541f` | #322 is still open. `Welfare/{Pareto,Choice,Representation,Transport}.lean` and the marriage adapter implement the ordinal milestone: feasible-candidate weak and full efficiency, maximality and representation/transport. Not the general cardinal scalarization or application migrations on the roadmap; no `PureExchange` welfare proof here. A 14 December thread requests review on the refreshed parent.[18][25] |
| **#481, open / draft**; head `04eedf529460b1b30def1e9d112a557be1cbd438` | #441 is still open. Actual base is #334’s branch `codex/ordinal-pareto` at `2618872a488000c85ace0bb876e5087f9b539b60`, not #334’s current head. Adds `GeneralEquilibrium/PureExchange/Welfare.lean`, examples and public-import tests: free-disposal feasibility, weak efficiency for nonempty households without extra regularity, full efficiency with *relative* local nonsatiation, including zero prices and empty households. The current diff includes the satiation counterexample as well as the linear and zero-price applications. Do not read the earlier issue comment “remains unverified pending CI” as the current CI state.[19][26][41] |
| **#452, open / ready**; head `4d9df8e95eeb1c2f16217e22b341915c9621d4a6` | Adds `RevealedPreference/{UnitExpenditure,HomotheticIntegrability}.lean`, a Cobb–Douglas example and import tests. Its direct client supplies support, contact and a derivative on the stated positive-price domain for *unique* demand; the other client constructs expenditure from the homothetic Slutsky conditions. It does not edit either existing budget API or implement the nondifferentiable all-ties extension.[27][20][39] |
| **#315, open / draft**; head `0b9d98ad14eb4ae51b2cd698b0c6ae0ced591180` | Adds `RevealedPreference/{Equilibrium,EquilibriumAxiom,EquilibriumElimination,EquilibriumWelfare,LocalNonsatiation}.lean` among other paths. It asks the reverse question: rationalizability of finite observations with latent clearing allocations, observable GARE, and a welfare result on the certified allocation. The welfare migration to #334 and the expenditure refactor are separate. The earlier WGARP work #304 (merge `f8077e68150dd99238e2961cf2a4178bdb8a1c75`, ancestor of both) is not this draft.[28][22][45] |
| **#433 and #440, open / ready**; heads `fb6cf2f1147ec46043cbb65309f56649246f0a5a`, `cc261fc718a09f67eb420f5a8e5c5ecc8393a5ca` | Both actually touch `PureExchange/FixedPoint.lean`. #433 uses a new `Choice/MaximizersTopology.lean` leaf for the auctioneer’s fixed-menu compactness and graph arguments; #440 changes only `FixedPoint.lean`, reusing Mathlib’s standard simplex for the existing normalized price set. Neither is a new household demand or tie-clearing result.[29][30] |

For calibration, I checked the upstream Actions runs against their exact PR `head_sha`: the build succeeded for #331 at `24806dc…`, and build/docs succeeded for #334 at `53b247d…` and #481 at `04eedf5…`. The latter two are still open. These runs do not check this report or an updated #481 stack.[48][40][41]

**Smallest distinct question left:** at a *specified* positive price and with household rankings already known, can all the household demand faces be chosen from simultaneously so every market clears? A per-household support or duality theorem is not enough to answer this, and an existence theorem at some price does not answer it either. The closest additional designs are scalar price bracketing with a continuous excess function (#498), intertemporal gains from trade (#508), and selection-dependent or endowment-income surplus (#531/#532); they do not ask for a fixed-quote certificate of simultaneous ties.[23][46]
The surplus proposals concern price paths and welfare measures, not joint selection at one quote.[42][43]

### Downstream overlap check

The lab's observed `main` is `915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe`; its tree has no tracked `research-work/` entries.[49]
In the public queue, the all-states issues endpoint returned 22 items (2 issues and 20 PRs). I searched the task ID and inspected all 20 PR file lists (41 path records). None touched `research-work/roadmap-exchange/` or `research-work/validation-pure-exchange/`; no issue or PR title/body matched the task or the nearby exchange tasks checked. The `lab-ledger` index at `4c1d966845516f95786062412f72c6d1daa22f28` had empty `research.accepted` and `research.activity` at `2026-12-14T18:07:14.815Z`; the live acceptance register was `[]`.[31][32][33]
The catalogue's nearby `validation-pure-exchange` task asks for a clearing tied example and a zero-wealth graph check. The new deliverable here is the **necessary-and-sufficient group test** and its rejection of a price despite individual maximization. This is no known duplicate in the public material checked, not a claim about private or unindexed work.[4][34]

## Candidate demand theorem: the spending test

Let `I` be a finite household type and `G = Fin L`, `L > 0`. Endowments `eᵢ` are coordinatewise nonnegative. Fix real prices `pⱼ > 0` (normalization is optional). Household `i` ranks nonnegative bundles by `uᵢ(x) = ∑ⱼ aᵢⱼ xⱼ`, with some `aᵢⱼ > 0` for each `i`. Write:

- `Wⱼ = ∑ᵢ eᵢⱼ`; `mᵢ = p · eᵢ` is endowment income; `cⱼ = pⱼ Wⱼ` is the money value of available units of good `j`. Then `∑ᵢ mᵢ = ∑ⱼ cⱼ`.
- `ρᵢ = maxⱼ (aᵢⱼ/pⱼ) > 0` and `Aᵢ = {j : aᵢⱼ/pⱼ = ρᵢ}` (all best buys, not a tie-break). For `S ⊆ I`, put `N(S) = ⋃ᵢ∈S Aᵢ`.

**Claim.** There exists an allocation `x : I → Orthant L` with `IsWalrasianEquilibrium e P p x`, for `P` the utility-induced preferences just specified, if and only if

\[
\forall S\subseteq I,\qquad \sum_{i\in S}m_i\ \le\ \sum_{j\in N(S)} c_j.
\]

The statement generalizes the equal-price two-household linear example to heterogeneous finite linear economies and answers a different question from arbitrary-preference existence. The money-flow representation is classical (cf. Garg and Végh, §2, which uses a unit-own-good normalization); this is a scoped application, not a priority or algorithmic novelty claim.[14][47]

**Household step (all real bundles, no grid).** For any `y ≥ 0` with `p · y ≤ mᵢ`, `uᵢ(y) ≤ ρᵢ (p · y) ≤ ρᵢ mᵢ`. The bound is attained by spending all income on any element of `Aᵢ`; if wealth is zero the only feasible bundle is zero. The nonnegative gap is `ρᵢ(mᵢ − p · y) + ∑ⱼ(ρᵢ pⱼ − aᵢⱼ)yⱼ`. Equality is equivalent to exhausted income and zero purchases off `Aᵢ`. This characterizes *every* optimum, not just the displayed choices.

**Smallest additional primitive.** Keep a local predicate on `s : I → Fin L → ℝ` saying `sᵢⱼ ≥ 0`, `sᵢⱼ = 0` off `Aᵢ`, `∑ⱼ sᵢⱼ = mᵢ` and `∑ᵢ sᵢⱼ = cⱼ`. The new information is the allowed pairs and their joint row/column accounting; the predicate packages that information, not a separate market carrier. The map `sᵢⱼ = pⱼ xᵢⱼ` has inverse `xᵢⱼ = sᵢⱼ/pⱼ`: the row equalities and support are exactly household demand by the household step, and the column equalities are exactly physical clearing because `pⱼ > 0`. This is the only bridge the second application (redistribution with the aggregate endowment held fixed) needs. Keep it local first; both clients use the same contract and neither depends on a later welfare or expenditure refactor.[9]

**Group test (proof).** Necessity: households in `S` spend `∑ᵢ∈S mᵢ` exclusively on `N(S)`, whose total capacity is the right-hand side. For sufficiency, maximize total spending over nonnegative supported matrices with row sums `≤ mᵢ` and column sums `≤ cⱼ`. This is a nonempty closed bounded set in finite dimension. If the maximum leaves any income unspent, start at all underspent households and follow forward links along allowed pairs and backward links along positive spending. A reachable good with slack capacity would allow a positive augmentation on a simple path: add along forward links, subtract along backward links, and bound the step by the endpoint slacks and the backward amounts. So all reached goods are full. For the reached households `S`, the reached goods are precisely `N(S)`, and no positive spending enters those goods from outside `S` (a reverse link would reach that household). Thus `∑ⱼ∈N(S)cⱼ` is exactly the spending of `S`, strictly less than its income, a contradiction. Full rows and equality of total incomes and capacities imply full columns. This is the finite weighted Hall/flow argument, not a claim that an existing Lean max-flow declaration was invoked.

**Use of the source, versus numerical analogy.** A future Lean leaf needs only the existing `Bundle`/`dot` plus `CompletePreference.ofUtility`, `mem_demand` and `isWalrasianEquilibrium_iff` from the `PureExchange.Basic` import chain. `Choice.maximizers` is the actual shared set-valued choice API.[37][35][10]
`RevealedPreference.budgetSet D t` is an ambient set at *observed spending*; it is not a generic income parameter or the exchange orthant budget. The report needs neither that observed API nor any of the proposed #455/#462 APIs.[36][20][21]
The Python below checks the underlying rational inequalities and exact resource equations; it imports no Lean, calls none of those declarations, and does not rerun the Kakutani proof. The hand proof above covers real bundles and prices under its assumptions. The strictly positive price condition is essential to this bridge: at a zero price the ratios and inverse need not exist, even though the upstream equilibrium predicate permits zero prices. The pointwise exhaustion argument uses `ρᵢ > 0`; with constant utility, for example, consumers may optimize at slack budgets.

## Exact fixture: clearing and redistribution

Use three goods `A,B,C` and households `0,1,2` with coefficient rows `(2,2,1)`, `(3,3,1)`, `(1,1,1)`. In the baseline each household owns `(3,3,3)`. In the second economy move one unit of good `C` from household 2 to each of households 0 and 1, making endowments `(3,3,4)`, `(3,3,4)`, `(3,3,1)`. Both aggregates are `(9,9,9)`. All individual endowment coordinates and coefficients are positive; linear utility gives complete transitive preference, closed upper and lower contours, convex upper contours, and strong monotonicity. Thus both economies also satisfy the baseline existence theorem's economic hypotheses; rejecting one quote does not contradict it.[12]

| Application | Quote, exact demands and clearing |
|---|---|
| **Select clearing ties** | At `p=(1/3,1/3,1/3)`, incomes and good capacities are both `(3,3,3)`. The demand supports are `AB`, `AB`, `ABC`; each household demands *all* nonnegative bundles on its support whose quantities sum to 9. The clearing choice `((6,3,0),(3,6,0),(0,0,9))` has spending rows `((2,1,0),(1,2,0),(0,0,3))`. An alternative `((9,0,0),(9,0,0),(0,0,9))` is still optimal for every household but has excess `(9,−9,0)`. |
| **Audit a redistribution at the same quote** | Incomes become `(10/3,10/3,7/3)`, but capacities and supports are unchanged. All singleton tests pass; the one failing group is `{0,1}`, which can buy only `A,B` and must spend `20/3 > 6`, a deficit of `2/3` in value. Individually optimal choices `((5,5,0),(5,5,0),(0,0,7))` have physical excess `(1,1,−2)` despite zero *value* excess. The failed cut rules out every selection, not just this one. |
| **Check one repaired quote** | For `p′=(t,t,r)`, equate group `{0,1}`'s income `12t+8r` to the value `18t` of goods `A,B`; with `2t+r=1` this gives `(4/11,4/11,3/11)`. Incomes and capacities both equal `(36/11,36/11,27/11)`. Households 0 and 1 still tie across `A,B`, and household 2 now strictly favors `C` per dollar. The baseline clearing choice is again budget-optimal and clears all three markets. This checks one quote, not uniqueness or a general price-finding rule. |

To reproduce, copy the single Python block to a temporary file and run `python -I -B fixture.py` with Python 3. It uses only the standard library. It tests all eight household subsets at each quote/selection, verifies expenditure, the global linear-optimum certificate and physical clearing (or its failure), and does not search a consumption grid.

```python
from fractions import Fraction as F
from itertools import combinations

if not __debug__:
    raise RuntimeError("Run this fixture without Python's -O option.")

I = G = range(3)
a = ((2, 2, 1), (3, 3, 1), (1, 1, 1))
e0 = ((3, 3, 3),) * 3
e1 = ((3, 3, 4), (3, 3, 4), (3, 3, 1))
p0 = (F(1, 3),) * 3
p1 = (F(4, 11), F(4, 11), F(3, 11))
clearing = ((6, 3, 0), (3, 6, 0), (0, 0, 9))
bad_ties = ((9, 0, 0), (9, 0, 0), (0, 0, 9))
shifted_choices = ((5, 5, 0), (5, 5, 0), (0, 0, 7))


def dot(x, y):
    assert len(x) == len(y)
    return sum(xj * yj for xj, yj in zip(x, y))


def totals(rows):
    return tuple(sum(rows[i][j] for i in I) for j in G)


def audit(p, e, x):
    assert sum(p) == 1 and all(q > 0 for q in p)
    assert all(v > 0 for row in e + a for v in row)
    assert all(v >= 0 for row in x for v in row)
    W = totals(e)
    m = tuple(dot(p, row) for row in e)
    c = tuple(p[j] * W[j] for j in G)
    assert W == (9, 9, 9) and sum(m) == sum(c)
    S = []
    for i in I:
        ratios = tuple(F(a[i][j]) / p[j] for j in G)
        bound = max(ratios)
        support = {j for j in G if ratios[j] == bound}
        S.append(support)
        # As a_ij <= bound*p_j, bound*m_i bounds utility on the full real budget.
        assert bound > 0 and all(a[i][j] <= bound * p[j] for j in G)
        assert dot(p, x[i]) == m[i] and dot(a[i], x[i]) == bound * m[i]
        assert all(x[i][j] == 0 for j in G if j not in support)
    spend = tuple(tuple(p[j] * x[i][j] for j in G) for i in I)
    assert tuple(map(sum, spend)) == m
    z = tuple(yj - wj for yj, wj in zip(totals(x), W))
    assert dot(p, z) == 0
    assert (totals(spend) == c) == (z == (0, 0, 0))
    deficits = {}
    for k in range(len(I) + 1):
        for members in combinations(I, k):
            linked = set().union(*(S[i] for i in members))
            gap = sum(m[i] for i in members) - sum(c[j] for j in linked)
            if gap > 0:
                deficits[members] = gap
    return m, c, tuple("".join("ABC"[j] for j in sorted(s)) for s in S), z, deficits


def show(name, result):
    m, c, support, z, gaps = result
    show_vec = lambda values: ",".join(map(str, values))
    display_gaps = {k: str(v) for k, v in gaps.items()}
    print(f"{name}: m=({show_vec(m)}) c=({show_vec(c)}) "
          f"support={support} z={z} deficient={display_gaps}")


base = audit(p0, e0, clearing)
alternative = audit(p0, e0, bad_ties)
shifted = audit(p0, e1, shifted_choices)
repair = audit(p1, e1, clearing)
assert base == ((3, 3, 3), (3, 3, 3), ("AB", "AB", "ABC"), (0, 0, 0), {})
assert alternative == (base[0], base[1], base[2], (9, -9, 0), {})
assert shifted == ((F(10, 3), F(10, 3), F(7, 3)), base[1], base[2],
                   (1, 1, -2), {(0, 1): F(2, 3)})
cm, cc = (F(36, 11), F(36, 11), F(27, 11)), (F(36, 11), F(36, 11), F(27, 11))
assert repair == (cm, cc, ("AB", "AB", "C"), (0, 0, 0), {})
for label, result in (("baseline", base), ("alternate ties", alternative),
                      ("endowment shift", shifted), ("repaired quote", repair)):
    show(label, result)
print("PASS: each listed bundle maximizes on its full budget; checked clearing and all cuts")
```

## Reproduction of the audit and verification limits

- **Source/coordination:** To reproduce the pin/tip checks in a read-only upstream clone containing both commits, run `git rev-list <pin>` and `git rev-list <tip>` and check membership of the heads/merge commits listed above. Compare the source with `git diff --name-status <pin> <tip> -- MathEconLib/GeneralEquilibrium MathEconLibExamples/GeneralEquilibrium MathEconLibTest/GeneralEquilibrium MathEconLib/Choice MathEconLib/Preferences MathEconLib/RevealedPreference MathEconLib/Welfare`. For changing state, use `gh api --method GET` on `repos/<owner>/<repo>/issues/<n>/{comments,timeline}` and `repos/<owner>/<repo>/pulls/<n>/files` with `?per_page=100 --paginate --slurp`, and reconcile the flattened file count with `pulls/<n>.changed_files`.[16][44]
- **Local checks performed:** I executed the unique Python block extracted from this report with CPython 3.14.9. All four cases passed and the only positive deficit was `{0,1}: 2/3` at the unchanged quote after redistribution. For the sole relative path `research-work/roadmap-exchange/REPORT.md` with status `added`, I called the lab script's pure `check(files, ids)`, passing the ungraded task IDs from `web/formal-tasks.json`. It returned `('roadmap-exchange', False)` and rejected an added sibling fixture file.[7][4]
- **AI-assisted contribution.** Verification consists of source and GitHub metadata inspection, a hand argument, exact Python arithmetic, and the local report-only layout check. No new Lean statement, compilation, axiom audit, official lab checker run, external write, or maintainer acceptance is claimed. A report requires substantive review under the lab protocol.[3]

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/roadmap-exchange.md
[2] https://main.d1y0ib0adsleqs.amplifyapp.com
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-tasks.json
[5] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-coordination.json
[6] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[7] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/scripts/check-research-artifact.py
[8] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/lean/lakefile.toml
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/DESIGN.md
[10] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/GeneralEquilibrium/PureExchange/Basic.lean
[11] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/GeneralEquilibrium/PureExchange/Demand.lean
[12] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/GeneralEquilibrium/PureExchange/Existence.lean
[13] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/GeneralEquilibrium/PureExchange/FixedPoint.lean
[14] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/GeneralEquilibrium/PureExchange/Linear.lean
[15] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/GeneralEquilibrium/PureExchange/ZeroIncome.lean
[16] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[17] https://github.com/matheconlib/matheconlib/issues/234
[18] https://github.com/matheconlib/matheconlib/issues/322
[19] https://github.com/matheconlib/matheconlib/issues/441
[20] https://github.com/matheconlib/matheconlib/issues/455
[21] https://github.com/matheconlib/matheconlib/issues/462
[22] https://github.com/matheconlib/matheconlib/issues/559
[23] https://github.com/matheconlib/matheconlib/issues/498
[24] https://github.com/matheconlib/matheconlib/pull/331/files
[25] https://github.com/matheconlib/matheconlib/pull/334/files
[26] https://github.com/matheconlib/matheconlib/pull/481/files
[27] https://github.com/matheconlib/matheconlib/pull/452/files
[28] https://github.com/matheconlib/matheconlib/pull/315/files
[29] https://github.com/matheconlib/matheconlib/pull/433/files
[30] https://github.com/matheconlib/matheconlib/pull/440/files
[31] https://github.com/econman-aristotle/matheconlib-ai-lab/issues?q=is%3Aissue
[32] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls?q=is%3Apr
[33] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[34] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[35] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Maximizers.lean
[36] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/Choice.lean
[37] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/Basic.lean
[38] https://github.com/matheconlib/matheconlib/pull/357/files
[39] https://github.com/orgs/matheconlib/discussions/384
[40] https://github.com/matheconlib/matheconlib/actions/runs/49188353690
[41] https://github.com/matheconlib/matheconlib/actions/runs/48007559315
[42] https://github.com/matheconlib/matheconlib/issues/531
[43] https://github.com/matheconlib/matheconlib/issues/532
[44] https://github.com/matheconlib/matheconlib/pulls
[45] https://github.com/matheconlib/matheconlib/pull/304/files
[46] https://github.com/matheconlib/matheconlib/issues/508
[47] https://personal.lse.ac.uk/veghl/papers/garg-vegh-ad.pdf — Jugal Garg and László A. Végh, A Strongly Polynomial Algorithm for Linear Exchange Markets (2019), §2
[48] https://github.com/matheconlib/matheconlib/actions/runs/46334310522 — PR #331 CI at head 24806dc
[49] https://github.com/econman-aristotle/matheconlib-ai-lab/tree/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe — EconSolve lab main tree, sampled 14 December
