# EconSolve `roadmap-networks`: Where the common graph layer stops

**Recommendation.** Reuse Mathlib `Digraph` for directed support and `Quiver` where edge identity matters. Do not introduce a common economic-network structure. A seller-to-buyer contract is an offer the endpoints may select; a Leontief input-to-output edge is a technological requirement. Both can be projected to directed adjacency, but neither contract stability nor output requirements can be reconstructed from that projection.

**Revision on the existing PR.** The exact-head AI review raises whether an edge can be “fully reconstructed from a directed adjacency matrix without considering the specific economic meaning of the edge.”[37]
An adjacency matrix can reconstruct the simple support graph it encodes. It cannot reconstruct the economic model or decide stability or production feasibility. Section 6 strengthens both counterexamples: hold all offered contracts and their prices fixed and vary only a conversion cost; hold a reciprocal pair of production edges fixed and vary only the technical coefficients.

**AI-assisted contribution. Verification:** pinned source and Git ancestry inspection, paginated public coordination audit, exact-arithmetic fixtures, and local report-layout validation. The matrix-support lemma is proved in prose. No Lean compilation or new hosted AI verdict is claimed.

## 1. Roadmap, source pins and overlapping review

The [public task](https://main.d1y0ib0adsleqs.amplifyapp.com/#research/task/roadmap-networks) asks for two small networks, their edge semantics, an inventory of reusable foundations, and a live overlap check.[1][3] The lab edition records coordination as of **2026-12-11 20:13 UTC** and no direct `relatedPulls` for this task.[3] Its inventory and research-proof workflow pin MathEconLib `c38cf7b41f22dac9a71272b2671ffc1fe923d284`; that revision pins Mathlib `fc4f59e577feb1a4956671bc04ac18aaaf8cd842`. This is the research pin, not the older MathEconLib dependency used for the graded MEL exercises.[3][4][36]

On **2026-12-18 UTC**, roadmap #234 was still open at priority 3, “scope a specification”; the October 27 follow-up did not authorize implementing a broad graph layer.[5]
The matching roadmap #136 still sequences the directed-contract foundations #152 before the frictionless, possibly cyclic transfers work #153, with acyclicity scoped to the supply-chain result rather than the carrier.[6][7][8]
The production issue #444 is a separate proposal for an input-output example and a weighted truncation certificate.[9]
The formation issue #475 proposes undirected pairwise consent and asymmetric endpoint values.[10]
Both are open design discussions, not merged implementations.[9][10]

| Scope | Verified state and implication |
| --- | --- |
| Roadmap process | PR #587 is now merged on the audited default branch. It changes a roadmap issue template and contributor guidance, not network code. PR #331, linked from #234, merged before the pin and is about **pure exchange**, not production networks.[22][23][38] |
| Two-sided contract infrastructure | The #136 checklist still groups #261 and #279 under “draft implementation,” but #261 merged the cumulative-offer processes and finite termination before the research pin.[6][24] Draft PR #279 adds feasibility and individual rationality; draft #358 constructs roster completions. These workstreams are not a general trading network or its existence theorem.[25][26] |
| Reusable directed paths | PR #381 merged the quiver path-potential infrastructure for Rochet. PR #405 is open with changes requested on its follow-ups; #387 is a draft concerning finite cycle/path reductions for mechanisms; #449 is a draft adapting quivers to **deviations between action profiles**. Reuse generic path operations; do not reproduce these potential APIs or reinterpret their edges as contracts or input requirements.[27][28][29] The deviation-quiver bridge is separate.[30] |
| Active adjacent contract work | Open #436 builds a report-indexed proposer mechanism with separated seller/buyer roles. Stacked drafts #799 (seller-optimal adapter) and #802 (admissible coalitional report changes) advance that two-sided work, not joint incident choice over buying and selling. Their changed contract modules are not in the unchanged pinned `Matching/Contracts` tree.[39][40][41] |
| This cross-model question | The December 18 issue timelines and changed-path sweep of 227 upstream open PRs (including drafts) found the adjacent work above, but no identified implementation PR for #152, #153, #444 or #475.[7][8][9] At audited `main` `13da770af142da1cf6df6700f54a498a6872da29`, `Matching/Contracts` has the same Git tree as at the pin; matching examples changed in the classical marriage track, not in `SellerParticipation`. The earlier and current pinned-to-live comparisons are distinct snapshots.[10][31][38] A targeted source search found no new model in the named trading-network or Leontief paths. This is a bounded overlap finding, not a novelty claim. |
| Downstream coordination | This revises the existing report-only PR #17, which is also its evidence receipt.[37][43] The historical reviewed index and acceptance file are separate from the active market.[32][33] The current base acceptance file has no registered result for this task; the 57-PR local audit of open, draft and closed lab paths found only #17 for this ID.[34][42] The catalogue lists separate tasks `issue-152`, `issue-153`, `issue-444` and `issue-475`; this report asks what their graph projections preserve, without claiming to complete those tasks.[3] |

## 2. Audit of reusable APIs

| At the research pin | What to reuse and what does not carry over |
| --- | --- |
| Mathlib `Digraph V` | `Adj : V → V → Prop` retains orientation and permits self-loops, but discards parallel-arrow identity and labels.[16] |
| Mathlib `Quiver V`, `Quiver.Path` | `Hom : V → V → Type` can retain multiple arrows per ordered pair. `Path.length` and `Path.comp` provide walks, including zero length and repeated vertices. `Path.weight` multiplies weights; `Path.addWeight` adds them. Reuse these rather than inventing paths.[17][18][19] |
| Mathlib `Matrix` and `SimpleGraph` | `Matrix.mul_apply` and `Matrix.mulVec` already supply coefficient composition and output accounting. `SimpleGraph.edge`, sup and sdiff match the undirected formation proposal. `SimpleGraph.adjMatrix_pow_apply_eq_card_walk` is the pertinent undirected, unweighted precedent, not the statement for a directed real matrix.[20][21][35] |
| MathEconLib `Matching.Contracts.Basic` and `Choice` | `Market B S X` has seller and buyer endpoint maps from `X`, distinct role-indexed choice families, and support fields. Parallel contracts are already possible through identity in `X`. `buyerSide`, `sellerSide`, `IndRational`, `Blocks`, `Stable`, `PairwiseStable` and generic `ChoiceFunction` rationality conditions are reuse candidates. `ChoiceFunction.Substitutable` is a contraction test on one menu; it does not encode the separate same-side and cross-side requirements of trading networks.[7][12][13] |
| Matching fixed points, feasibility and comparative statics | `StableFixedPoints` supplies `deferredAcceptanceOperator` and `exists_stable` under substitutability and IRC; `FixedPointConvergence` gives finite iteration to extremal states with finite contracts. `StableOrder` packages the fixed-point states and stable outcomes. `ManyToOne` adds `SellersUnitDemand`, `ManyToOneFeasible` and `ofSellerPreferences`; `Market.ruralHospitals` in `RuralHospitals` adds cardinality invariance under its hypotheses including size monotonicity. These results concern the two-sided carrier, not a firm's joint buy/sell bundle.[12] |
| Participation and path-potential examples | `SellerParticipation` distinguishes nonattainment from an attained outside option in a two-sided market. On the graph side, `Quiver.HasNoNegativeCycle` and `pathPotential` use **additive** path weights. Neither provides the joint intermediary's choice below or a multiplicative Leontief output calculation.[14][15] |

Setting `B = S` in `Market B S X` alone is insufficient: `choiceB` and `choiceS` still choose separately, with their respective support requirements. For general trading, reuse the choice data on *joint* incident menus and use the bipartite/no-dual-role case for a bridge back to the existing `Market`. This is a design recommendation, not a claimed API or equivalence theorem.[7][12][13]

## 3. Trading: the offered contract is the edge

Take supplier **S**, intermediary **M** and customer **B**. There are two possible one-unit input contracts from S to M, `c` at price 2 and `h` at price 6, and one one-unit output contract `g` from M to B at price 5. The arrow points in the direction of delivery, not payment. Contracts are fixed offers here, not an endogenously priced competitive equilibrium of #153.[7][8]

S has capacity one and unit cost 1. B values the output at 7. M can buy at most one input, can convert it into output at zero extra cost, can buy a backup input outside the model for 6 if selling without `c` or `h`, and has no value for an unused input. Its net payoffs for the feasible local bundles `∅, {c}, {h}, {g}, {c,g}, {h,g}` are respectively `0, −2, −6, −1, 3, −1`. Every agent selects its uniquely best feasible subset of the incident offers; outside payoff is zero. Utility is quasilinear at the stipulated prices. Local choices depend only on incident contracts.

Use the finite joint-choice analogue of `Market.Blocks`: a nonempty set of new contracts blocks if every involved agent chooses all its new contracts from the union of the outcome and the proposed set. Individual rationality requires each agent to choose its incident part of the outcome.[12]

- With menu `{c,h,g}`, the empty outcome is individually rational and has no singleton blocker, but `{c,g}` blocks. M rejects either contract on its own and accepts both together. The only stable outcome is `{c,g}`: S would choose `h` instead of `c` when offered both, but M keeps `{c,g}`, so `h` cannot block.
- Delete the cheap offer `c`, leaving `{h,g}`. The only individually rational outcome is now empty, and it is stable: M rejects every proposed nonempty block. The unlabelled directed support is unchanged: `S → M → B` in both menus.

**Primitive required:** an edge is an identifiable element of the contract menu, with terms and a joint incident choice rule. A `Quiver` view can use the fiber `{x : X // seller x = i ∧ buyer x = j}` as its arrows. Forgetting to `Digraph.Adj := ∃ x, seller x = i ∧ buyer x = j` is useful for topology but loses both menu distinctions and the data required to test blocking. The example does not test full substitutability or general stable-outcome existence. The absence of a singleton blocker here is also **not** formation pairwise stability.[7][10][12]

## 4. Production: the edge is a technical coefficient

Use three sectors S, M and B. Write `A[i,j]` for units of input *i* required per unit of output *j*, as in #444. Draw `i → j` for `A[i,j] > 0` (the physical input direction). A final-demand increment at *j* induces upstream requirements at *i*, so the calculation traces that arrow backward. The fixed recipe is not an offer and has no price, partner choice or blocking condition. Assume a finite nonnegative technology, no capacity constraint, no input substitution, and exogenous final demand.[9]

Only `A[S,M] = 1/2` and `A[M,B] = b` are positive. Set `d = (0,0,1)` and compare `b = 1/3` with `b = 2/3`. Both satisfy the proposed productivity certificate with `w = (1,1,1)`, `q = 2/3`, `D = 1`. Here `A³ = 0`, so the unique real solution of `x = d + A x` is exactly `x = d + A d + A² d = (b/2,b,1)`: the two technologies require `(1/6,1/3,1)` and `(1/3,2/3,1)`, respectively. The two-term approximation `d + A d = (0,b,1)` omits the upstream requirement `b/2`. The directed support, even including length-two reachability, is identical in both cases.

**Primitive required:** retain the nonnegative coefficient matrix. Multiplying along the two-edge walk gives the induced requirement; an unweighted graph cannot give the amount. The example checks one finite nilpotent technology family, not the general productivity or truncation theorem in #444.[9][21]

## 5. Smallest distinct result: what support actually preserves

For a finite index set and an entrywise nonnegative real matrix `A`, make the **support graph** `G` with `G.Adj i j` iff `0 < A[i,j]`. For every `k ≥ 0`,

$$
(A^k)_{ij} > 0\quad\Longleftrightarrow\quad
\text{there is a directed walk of exactly }k\text{ edges from }i\text{ to }j\text{ in }G.
$$

**Proof.** At `k = 0`, the identity entry is positive exactly for `i = j`, as is existence of a zero-edge walk. For the step, `(A^(k+1))[i,j] = Σₜ (A^k)[i,t] A[t,j]`, with all factors nonnegative (matrix powers preserve entrywise nonnegativity by the same multiplication formula). The finite sum is positive iff one summand is positive, which requires and suffices for both factors to be positive. Apply induction and append `t → j`. There is no cancellation. The result allows loops and cycles, and needs neither acyclicity nor a productivity certificate. It identifies where the `k`-step requirements can be strictly positive, not their sizes. With signed coefficients, cancellations can invalidate the implication from walks to positivity.

**Recommendation for an implementation trial:** use the existing `Digraph` adjacency for both views; if a walk term is needed, give its adjacency proof a local `Quiver` wrapper and use `Path.length`.[16][18]
Keep the matrix-support lemma local until a second client needs it. That is distinct from #444's existence/error-bound proof and does not intrude on #152's choice/stability work.[7][9]
Inspect the existing unweighted walk-count precedent first.[20]
The additions would be local adapters and a positivity lemma, not a shared payoff, edge-weight, stability or equilibrium API.[11]
If formation is added later, keep #475's link undirected; its two directed values attach to the endpoints' payoffs, not to two directed links.[10][35]

## 6. What even a fixed edge set cannot tell us

### Trading: same offers and terms, different stable outcomes

The earlier comparison deleted one parallel contract. To separate the effect of edge multiplicity from the effect of preferences, now keep **all three offers, their endpoints, their directed edge identities, capacities and transfers** fixed. Change only M's real conversion cost from zero to $k\ge 0$ when M uses a contracted input to deliver `g`. Delivery with the outside input still costs 6. Thus the two joint bundles now pay $3-k$ and $-1-k$ to M; its standalone payoffs are unchanged. At indifference between `∅` and `{c,g}`, fix a deterministic choice of either trade or no trade.

Only `∅` and, when chosen by M, `{c,g}` can be individually rational. All other nonempty feasible bundles give M strictly less than its outside payoff; the larger bundle with both inputs violates capacity. When M chooses `{c,g}`, the suppliers and customer also choose their respective parts, and `{c,g}` blocks `∅`. The sole unused offer `h` cannot block `{c,g}` because M keeps the incumbent bundle. Otherwise no admissible nonempty block departs from `∅`. Consequently:

| M's conversion cost | Unique stable outcome at the stipulated tie rule |
| --- | --- |
| $0\le k<3$ | `{c,g}`; blocking of `∅` requires both offers |
| $k=3$ | `{c,g}` if M chooses trade at the tie; `∅` otherwise |
| $k>3$ | `∅` |

The two strict cases require no tie assumption. Since the full contract quiver and the transaction prices coincide, not even a price-labelled quiver determines whether the same candidate outcome `∅` is stable. One cannot recover the joint incident choice rule by keeping the edge labels alone. This is a counterexample to identification by topology, not a claim that adjacency cannot be reconstructed from a matrix that already records it.

### Production: same reciprocal edges, different existence of a feasible plan

For two sectors put $A=\begin{pmatrix}0&a\\ b&0\end{pmatrix}$, where $a,b>0$, and hold final demand at $d=(0,1)$. The directed support is the same reciprocal pair for every such matrix. Gross outputs at material balance satisfy $x_1=a x_2$ and $x_2=1+b x_1$. Thus a nonnegative balance exists exactly when $ab<1$, with output $x=(a,1)/(1-ab)$. Indeed, even a weak material-balance inequality $x\ge d+Ax$ implies $(1-ab)x_2\ge 1$, so waste cannot produce a feasible nonnegative plan when $ab\ge 1$. When $ab<1$, the same inequalities show the equality solution is the least feasible plan coordinate by coordinate.

This boundary also separates the weighted productivity certificates in the #444 formulation.[9]
For $ab<1$, choose $w_2=1$ and $a<w_1<1/b$. Then $q=\max\{a/w_1,bw_1\}<1$ gives $Aw\le q w$ and $d\le w$. Conversely, any such positive weight vector and $q<1$ require $ab\le q^2<1$ by multiplying the two inequalities. At $a=1/2$, taking $b=1,2,3$ holds every unweighted walk fixed but yields, respectively, gross output $(1,2)$, inconsistent real balance, and the inadmissible algebraic solution $(-1,-2)$. This is a fixed-support identification result for a two-sector cycle, not the general truncation theorem in #444.[9]

## 7. Reproduction and limits

- Inspect the declared research pin in the workflow and the upstream `lake-manifest.json`; check the named modules on a detached checkout of that revision.[4][12][36]
- For the coordination snapshot, use `gh issue view NUMBER -R matheconlib/matheconlib --comments` and `gh api --paginate repos/matheconlib/matheconlib/issues/NUMBER/timeline` for #234, #152, #153, #444 and #475. Cross-check current states and actual paths with `gh pr list -R matheconlib/matheconlib --state open --limit 250 --json number,title,isDraft,files`, plus `gh pr view` on the numbered PRs above. Compare the pinned tree with `13da770af142da1cf6df6700f54a498a6872da29`; the public coordination queries will change over time.[3][5][38]
- Save each Python block below as a separate file and run each with Python 3 **without** `-O`. The first fixture reproduces the baseline examples. It checks every feasible outcome and proposed block for the two contract menus, exact rational production and certificates, and support vs. independently enumerated walks for 81 two-sector matrices across lengths 0–4, including loops, cycles and absent edges. This finite check is separate from the hand proof and is not Lean evidence.[2]

```python
from fractions import Fraction as F
from itertools import combinations, product


def subsets(xs):
    xs = tuple(sorted(xs))
    return [frozenset(z) for k in range(len(xs) + 1) for z in combinations(xs, k)]


E = frozenset()
c, h, g = (frozenset(x) for x in ('c', 'h', 'g'))
endpoints = {'c': ('S', 'M'), 'h': ('S', 'M'), 'g': ('M', 'B')}
values = {'S': {E: 0, c: 1, h: 5},
          'M': {E: 0, c: -2, h: -6, g: -1, c | g: 3, h | g: -1},
          'B': {E: 0, g: 2}}


def incident(i, a):
    return frozenset(e for e in a if i in endpoints[e])


def choose(i, a):
    feasible = [(v, bundle) for bundle, v in values[i].items() if bundle <= a]
    best = max(v for v, _ in feasible)
    maximizers = [bundle for v, bundle in feasible if v == best]
    assert len(maximizers) == 1
    return maximizers[0]


def audit(menu):
    result = {}
    for a in subsets(menu):
        if all(choose(i, a) == incident(i, a) for i in values):
            result[a] = {z for z in subsets(menu - a) if z and
                         all(incident(i, z) <= choose(i, a | z) for i in values)}
    return result


def support(menu):
    return {endpoints[e] for e in menu}


rich, reduced = c | h | g, h | g
assert support(rich) == support(reduced) == {('S', 'M'), ('M', 'B')}
assert audit(rich) == {E: {c | g}, c | g: set()}
assert audit(reduced) == {E: set()}
print('Trading: same support; unique stable bundles {c,g} and empty; joint block only.')


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def mul(a, b):
    return tuple(tuple(dot(row, col) for col in zip(*b)) for row in a)


def mv(a, v):
    return tuple(dot(row, v) for row in a)


def plus(a, b):
    return tuple(x + y for x, y in zip(a, b))


z, one = F(0), F(1)
d, w, q, D = (z, z, one), (one, one, one), F(2, 3), one
matrices = []
for b, expected in ((F(1, 3), (F(1, 6), F(1, 3), one)),
                    (F(2, 3), (F(1, 3), F(2, 3), one))):
    a = ((z, F(1, 2), z), (z, z, b), (z, z, z))
    matrices.append(a)
    assert all(t >= 0 for row in a for t in row)
    assert all(0 < wi and 0 <= di <= D * wi for wi, di in zip(w, d))
    assert 0 <= q < 1 and D >= 0 and all(y <= q * wi for y, wi in zip(mv(a, w), w))
    assert mul(mul(a, a), a) == ((z, z, z),) * 3
    x2 = plus(d, mv(a, d))
    x = plus(x2, mv(a, mv(a, d)))
    assert x2 == (z, b, one) and x == expected and x == plus(d, mv(a, x))
    print('Production: b =', b, '; x2 =', tuple(map(str, x2)), '; x =', tuple(map(str, x)))
assert [[t > 0 for row in a for t in row] for a in matrices] == [[False, True, False,
                                                                 False, False, True,
                                                                 False, False, False]] * 2


def walk(a, i, j, k):
    if k == 0:
        return i == j
    for internal in product(range(len(a)), repeat=k - 1):
        path = (i, *internal, j)
        if all(a[u][v] > 0 for u, v in zip(path, path[1:])):
            return True
    return False


n = 0
for x, y, z, t in product((F(0), F(1, 2), F(1)), repeat=4):
    a = ((x, y), (z, t))
    p = ((one, F(0)), (F(0), one))
    for k in range(5):
        for i, j in product(range(2), repeat=2):
            assert (p[i][j] > 0) == walk(a, i, j, k)
            n += 1
        p = mul(p, a)
assert n == 1620
print('Support:', n, 'matrix-entry/walk comparisons passed.')
```

The second fixture enumerates individually rational outcomes and potential blocking sets for both tie selections at 25 conversion costs. It separately compares the production boundary with independent exact row reduction at 256 coefficient pairs, and tests a weight certificate in every productive case. No part of this fixture relies on code from a PR or calls a solver service.

```python
from fractions import Fraction as F
from itertools import combinations, product


def powerset(items):
    return tuple(frozenset(s) for n in range(len(items) + 1)
                 for s in combinations(items, n))


# The offers, incidence, and prices are held fixed throughout.
prices = {'c': (2, 'S', 'M'), 'h': (6, 'S', 'M'), 'g': (5, 'M', 'B')}
all_bundles = powerset(tuple(prices))
zero = frozenset()
trade = frozenset(('c', 'g'))
people = ('S', 'M', 'B')


def local(who, bundle):
    return frozenset(e for e in bundle if who in prices[e][1:])


def utility(agent, bundle, k):
    if agent == 'S':
        if len(bundle) > 1:
            return None
        return sum(prices[e][0] - 1 for e in bundle)
    if agent == 'B':
        return sum(7 - prices[e][0] for e in bundle)
    inputs = bundle - {'g'}
    if len(inputs) > 1:
        return None
    cost = sum(prices[e][0] for e in inputs)
    if 'g' in bundle:
        cost += k if inputs else 6
    return (5 if 'g' in bundle else 0) - cost


def choices(agent, menu, k, trade_first):
    ranked = []
    for bundle in powerset(tuple(sorted(local(agent, menu)))):
        u = utility(agent, bundle, k)
        if u is not None:
            tie = len(bundle) if trade_first else -len(bundle)
            ranked.append(((u, tie), bundle))
    best = max(score for score, _ in ranked)
    winners = [bundle for score, bundle in ranked if score == best]
    assert len(winners) == 1
    return winners.pop()


contract_cases = 0
for k, trade_first in product((F(n, 4) for n in range(25)), (False, True)):
    rational = set()
    stable = set()
    for outcome in all_bundles:
        if not all(choices(a, outcome, k, trade_first) == local(a, outcome)
                   for a in people):
            continue
        rational.add(outcome)
        blocks = [z for z in all_bundles if z and not (z & outcome) and
                  all(local(a, z) <= choices(a, outcome | z, k, trade_first)
                      for a in people)]
        if not blocks:
            stable.add(outcome)
    profitable = k < 3 or (k == 3 and trade_first)
    assert rational == ({zero, trade} if profitable else {zero})
    assert stable == ({trade} if profitable else {zero})
    contract_cases += 1
assert contract_cases == 50
print('Fixed contract identities and prices:', contract_cases, 'cost/tie cases passed.')


def eliminate(augmented):
    """Generic exact two-equation row reduction, independent of a*b formula."""
    mat = [list(row) for row in augmented]
    pivot = 0
    for col in range(2):
        pivot_row = next((r for r in range(pivot, 2) if mat[r][col]), None)
        if pivot_row is None:
            continue
        mat[pivot], mat[pivot_row] = mat[pivot_row], mat[pivot]
        mat[pivot] = [v / mat[pivot][col] for v in mat[pivot]]
        for r in range(2):
            if r != pivot:
                m = mat[r][col]
                mat[r] = [x - m*y for x, y in zip(mat[r], mat[pivot])]
        pivot += 1
    if any(not x and not y and rhs for x, y, rhs in mat):
        return 'inconsistent', None
    assert pivot == 2
    return 'unique', tuple(row[-1] for row in mat)


counts = dict(productive=0, critical=0, nonproductive=0)
for a, b in product((F(n, 4) for n in range(1, 17)), repeat=2):
    status, x = eliminate(((F(1), -a, F(0)), (-b, F(1), F(1))))
    cycle = a*b
    if cycle < 1:
        assert status == 'unique' and x == (a/(1-cycle), 1/(1-cycle))
        assert min(x) >= 0 and x == (a*x[-1], 1+b*x[0])
        w1 = (a + 1/b)/2
        q = max(a/w1, b*w1)
        assert 0 <= q < 1 and a <= q*w1 and b*w1 <= q
        counts['productive'] += 1
    elif cycle == 1:
        assert status == 'inconsistent' and x is None
        counts['critical'] += 1
    else:
        assert status == 'unique' and max(x) < 0
        counts['nonproductive'] += 1
assert sum(counts.values()) == 256 and min(counts.values()) > 0
assert eliminate(((F(1), -F(1,2), F(0)), (-F(1), F(1), F(1)))) == ('unique', (1,2))
assert eliminate(((F(1), -F(1,2), F(0)), (-F(2), F(1), F(1)))) == ('inconsistent', None)
assert eliminate(((F(1), -F(1,2), F(0)), (-F(3), F(1), F(1)))) == ('unique', (-1,-2))
print('Fixed bidirectional production support:', sum(counts.values()), 'row-reduction cases;', counts)
```

## Sources

[1] https://main.d1y0ib0adsleqs.amplifyapp.com
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/docs/formal-research.md
[3] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/web/formal-tasks.json
[4] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/.github/workflows/research-artifacts.yml
[5] https://github.com/matheconlib/matheconlib/issues/234
[6] https://github.com/matheconlib/matheconlib/issues/136
[7] https://github.com/matheconlib/matheconlib/issues/152
[8] https://github.com/matheconlib/matheconlib/issues/153
[9] https://github.com/matheconlib/matheconlib/issues/444
[10] https://github.com/matheconlib/matheconlib/issues/475
[11] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/DESIGN.md
[12] https://github.com/matheconlib/matheconlib/tree/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Matching/Contracts
[13] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Choice/Conditions.lean
[14] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/Matching/SellerParticipation.lean
[15] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/ForMathlib/Combinatorics/Quiver/Path/Potential.lean
[16] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Combinatorics/Digraph/Basic.lean
[17] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Combinatorics/Quiver/Basic.lean
[18] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Combinatorics/Quiver/Path.lean
[19] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Combinatorics/Quiver/Path/Weight.lean
[20] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Combinatorics/SimpleGraph/AdjMatrix.lean
[21] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Data/Matrix/Mul.lean
[22] https://github.com/matheconlib/matheconlib/pull/587
[23] https://github.com/matheconlib/matheconlib/pull/331
[24] https://github.com/matheconlib/matheconlib/pull/261
[25] https://github.com/matheconlib/matheconlib/pull/279
[26] https://github.com/matheconlib/matheconlib/pull/358
[27] https://github.com/matheconlib/matheconlib/pull/381
[28] https://github.com/matheconlib/matheconlib/pull/405
[29] https://github.com/matheconlib/matheconlib/pull/387
[30] https://github.com/matheconlib/matheconlib/pull/449
[31] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...70f8df4ef8ab9c07010a126df501bd98e11137c7
[32] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/419d03f67ee0d404dd0658db524da29552cd76de/data/reviews.json
[33] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[34] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[35] https://github.com/leanprover-community/mathlib4/blob/fc4f59e577feb1a4956671bc04ac18aaaf8cd842/Mathlib/Combinatorics/SimpleGraph/Operations.lean
[36] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/lake-manifest.json
[37] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/9e2d95f78faec72597340a7aff28a76d70de3c8c/data/market.json
[38] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...13da770af142da1cf6df6700f54a498a6872da29
[39] https://github.com/matheconlib/matheconlib/pull/799
[40] https://github.com/matheconlib/matheconlib/pull/802
[41] https://github.com/matheconlib/matheconlib/pull/436
[42] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/af2f796ff0ba73793333ebf3413a71ddf1e180a8/catalog/formal-acceptances.json
[43] https://github.com/econman-aristotle/matheconlib-ai-lab/pull/17
