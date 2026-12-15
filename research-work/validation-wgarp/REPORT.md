# `validation-wgarp` — A budget tie that preserves a revealed-preference cycle

**AI-assisted contribution.** The observation table is synthetic. The exact fixture and the symbolic arguments below distinguish the finite coherent coalitional multi-utility (CMU) representation from ordinary utility maximization; this is not a statistical test or a maintainer acceptance.

## Prices, quantities and the decisive tie

The brief asks for exact observations and the directions of the WGARP characterization used.[1] Consider one consumer, three goods, positive prices, and a nonnegative consumption set. At each observation the budget is exhausted by the observed bundle; a change in the first component of the third price vector also changes that observation's income as defined by expenditure. The observed bundles are held fixed. This is a sensitivity analysis of a rationalizability diagnostic, not an estimate of a demand response.

| Observation | Observed bundle $x_i$ | Prices $p_i$ | Income $m_i=p_i\cdot x_i$ |
|---|---:|---:|---:|
| A | $(2,1,1)$ | $(5,4,6)$ | $20$ |
| B | $(1,2,1)$ | $(6,5,4)$ | $20$ |
| C | $(1,1,2)$ | $(\theta,6,5)$, $\theta>0$ | $\theta+16$ |

For $d_{ij}=p_i\cdot(x_j-x_i)$, the signed expenditure-difference matrix is

$$D(\theta)=\begin{pmatrix}0&-1&1\\1&0&-1\\\theta-5&1&0\end{pmatrix}.$$

A weak direct edge $i\to j$ means $d_{ij}\le0$; a strict edge means $d_{ij}<0$. These signs are the **negative** of the pinned `expenditureGap`. WGARP forbids a weak direct edge and a strict direct reversal on the same pair. GARP forbids a weak **path** and a strict direct reversal.[3][18]

- **WGARP holds for every $\theta>0$.** The strict direct edges from A to B and B to C have reverse differences $1$. The only other possible edge between distinct observations, C to A, also faces a reverse difference $1$. Diagonal edges are weak, never strict.
- **GARP fails for $0<\theta\le5$.** The path B $\to$ C $\to$ A is present, while A $\to$ B is strictly affordable ($19<20$). At $\theta=5$, C's budget buys either A or C for $21$. The C-to-A edge is weak, not absent. GARP still fails because the reverse A-to-B edge of the two-link path is strict. Testing only for a strict C-to-A closing edge would give the wrong verdict at equality.
- **GARP holds for $\theta>5$.** Only the off-diagonal edges A $\to$ B and B $\to$ C remain. Closure adds A $\to$ C, but none of these comparisons has a direct reversal. Thus regular ordinary utility exists exactly for $\theta>5$ by finite Afriat.[8]

The failure below and at the boundary does not depend on concavity. Under a strictly increasing scalar utility, a strictly cheaper bundle can be increased slightly in one coordinate and remain affordable, making the corresponding comparison strict. Here we would need $u(B)>u(C)\ge u(A)>u(B)$ for $\theta\le5$. Constant utility would fit by allowing every feasible alternative to tie, but it is not strictly increasing. Above the boundary an explicit scalar certificate for all three budgets is $(v_A,v_B,v_C)=(2,1,0)$ with $(\lambda_A,\lambda_B,\lambda_C)=(1,1,\max\{1,2/(\theta-5)\})$. Substitution gives $v_j\le v_i+\lambda_i d_{ij}$ for every pair, and the lower envelope below applied to all three observations rationalizes the data. For example at $\theta=6$, the multipliers are $(1,1,2)$.

## From WGARP to a computed finite coherent CMU, and back

This applies the finite part of the Aguiar–Hjertstrand–Serrano–Evren result, in the pinned MathEconLib normal form.[2][20] `wgarp_iff_pairwise_garp` restricts the data to each ordered pair, possibly repeated. With two vertices the direct relation already contains every reachable comparison: any route to the other vertex must use the direct edge at some point. Thus the full binary check above supplies GARP for all the restricted datasets; conversely every forbidden pair would appear in its restriction. `exists_regular_pairUtility` applies finite Afriat to each pair.[4]

**Explicit pair witnesses.** The table gives $v_i,\lambda_i$ for each of the two endpoints. Reverse the order of the rows in an ordered pair without changing its utility function. For a repeated pair use $v_i=0$, $\lambda_i=1$ and the single budget plane.

| Pair | Endpoint values $v_i$ | Positive multipliers $\lambda_i$ |
|---|---|---|
| A,B | $v_A=1,v_B=0$ | $\lambda_A=\lambda_B=1$ |
| B,C | $v_B=1,v_C=0$ | $\lambda_B=\lambda_C=1$ |
| C,A | $v_C=1,v_A=0$ | $\lambda_C=1/\max\{1,5-\theta\},\lambda_A=1$ |

For C,A, the two inequalities are $0\le1+\lambda_C(\theta-5)$ and $1\le0+1$; the former holds both below and above the threshold. The inequalities in the first two rows are equalities across endpoints. For an agent indexed by ordered pair $(i,j)$, set

$$U_{ij}(y)=\min_{k\in\{i,j\}}\{v_k+\lambda_k p_k\cdot(y-x_k)\}.$$

Each positive-slope plane is continuous and strictly increasing under coordinatewise dominance; the finite lower envelope is also continuous, strictly increasing, and concave. The Afriat inequalities give $U_{ij}(x_k)=v_k$ at both endpoints. At any $y$ affordable in endpoint budget $k$, that endpoint's plane is at most $v_k$, so $U_{ij}(y)\le U_{ij}(x_k)$. This is a proof for entire budgets, not a comparison limited to the other two observed bundles. It realizes the lower-envelope step of finite Afriat explicitly.[8]

**Coherent aggregation.** For each $s\in\{A,B,C\}$ let $K_s=\{(i,j):i=s\text{ or }j=s\}$, using nine ordered-pair agents and three coalitions. Each coalition contains $(s,s)$ and two coalitions $K_s,K_t$ share $(s,t)$. Define

$$r(x,y)=\max_s\ \min_{a\in K_s}\bigl[U_a(x)-U_a(y)\bigr].$$

Every member of $K_s$ weakly favors $x_s$ over every alternative on budget $s$, so $r(x_s,y)\ge0$. This is the supplied-witness argument of `finiteCMU_rationalizes_of_coalitions` and `rowFiniteCMU_rationalizes` and matches the forward construction in `wgarp_iff_hasFiniteCoherentCMURationalization`.[5][6]

**Converse.** The finite min and max preserve joint continuity and strict increase in the first bundle. Two maximizing coalitions for $r(x,y)$ and $r(y,x)$ share an agent, whose differences bound the respective minima above and sum to zero. Thus $r(x,y)+r(y,x)\le0$, giving both sign-asymmetry implications. This is not an assertion that the scores are numerically skew symmetric on all bundles. If $x_j$ is affordable at $i$ and $x_i$ strictly cheaper at $j$, increase $x_i$ slightly to a budget-$j$ feasible $z$. Then $r(z,x_j)>r(x_i,x_j)\ge0$, hence $r(x_j,z)<0$, contradicting rationalization at $j$. This is the necessity route `FiniteCoherentCMURationalizes.wgarp` and `wgarp_of_asymmetric_strictlyIncreasing_rationalization`.[3][5][6]

**Choice interpretation.** `preferenceRationalizes_iff_mem_preferenceChoice` says that every observed $x_s$ belongs to `preferenceChoice` on its original budget: it is feasible and its comparison with each feasible alternative is nonnegative.[7] On the different menu consisting of all three observed bundles, the computed score matrix at $\theta=4$ is $\begin{pmatrix}0&1&-1\\-1&0&1\\1&-1&0\end{pmatrix}$, so none is chosen. At $\theta=5$ it is $\begin{pmatrix}0&1&0\\-1&0&1\\0&-1&0\end{pmatrix}$, so this menu chooses A. A and C tie against each other there; this is not a claim that both are chosen on the entire third budget. Nonempty choice on all observed budgets does not imply nonempty choice on every menu, and choice on this discrete menu does not rescue ordinary utility.

## Source pin and overlap

The research source is `c38cf7b41f22dac9a71272b2671ffc1fe923d284`. The v2 preprint and pinned port identify the coherent-CMU clauses used here; this report does not claim the other clauses of the six-way result, unique demand, or a fitted empirical utility.[2][19][20]
Merged PR #304 introduces the formal finite characterization and PR #345 adds examples on coherence and empty choice; both merges are in the pin and sampled upstream `main` `084f860affe32ba568c666b9fceceeeb7cc7591d`. The WGARP modules, ordinary GARP module, documentation and WGARP example are unchanged between those revisions.[10][11][12]
The pinned example already proves a three-observation separation and gives an explicit majority witness on another dataset. Here the data, computed row-coalition Afriat witness, and price threshold including the weak closing edge are different.[9]
A complete changed-path and head check of the 100 open upstream PRs found no changes under the WGARP modules or this example; draft #315 touches ordinary `GARP.lean` for a separate revealed-equilibrium project. Open design #505 concerns bounded cycle lengths and general small restrictions, not a price-perturbation certificate.[13][14][21]
The downstream PR paths, research acceptance register, and public research index had no artifact or receipt for this exact validation ID at the sampled revisions.[15][16][17]

## Reproduction

`Proof.lean` exports `EconSolveResearch.result`. For every real $\theta>0$ it checks WGARP, GARP on each ordered-pair restriction, existence of regular coherent-CMU and budget-choice witnesses, and the iff threshold $\theta>5$ for GARP and regular ordinary utility. It invokes the published bridge theorems; the particular numerical pair certificates in this report are checked by the Python fixture, not encoded as the certificate's Lean witness.

At the research pin, build `MathEconLib.RevealedPreference.WGARP.Choice`, compile the file with warnings as errors, and audit `EconSolveResearch.result` separately. The direct local equivalent passed on Lean 4.36.0; the only reported axioms were `propext`, `Classical.choice`, and `Quot.sound`. No remote checker run or acceptance is claimed.

Run this exact-arithmetic block in Python 3 with assertions enabled. It calculates the budget matrix and graph closure, verifies every ordered-pair Afriat inequality, checks coalition coherence and observed budget support, and compares the max–min scores on discrete menus. Checks at selected affordable points supplement, but do not replace, the whole-budget proofs above.

```python
from fractions import Fraction as F
from itertools import product

X = [(2, 1, 1), (1, 2, 1), (1, 1, 2)]
I = range(3)
K = [{(i, j) for i, j in product(I, repeat=2) if s in (i, j)} for s in I]
assert all(len(c) == 5 for c in K)
assert all((i, j) in K[i] & K[j] for i, j in product(I, repeat=2))


def dot(p, x):
    return sum(a*b for a, b in zip(p, x))


def closure(D, points):
    reach = {(i, j) for i, j in product(points, repeat=2) if D[i][j] <= 0}
    for k in points:
        for i, j in product(points, repeat=2):
            if (i, k) in reach and (k, j) in reach:
                reach.add((i, j))
    return reach


def garp(D, points):
    return all(D[j][i] >= 0 for i, j in closure(D, points))


def check_certificate(cert, D):
    assert all(lam > 0 for _, lam in cert.values())
    for i, j in product(cert, repeat=2):
        v, lam = cert[i]
        assert cert[j][0] <= v + lam*D[i][j]


def case(theta):
    assert theta > 0
    P = [(5, 4, 6), (6, 5, 4), (theta, 6, 5)]
    E = [[dot(p, x) for x in X] for p in P]
    D = [[E[i][j]-E[i][i] for j in I] for i in I]
    assert D == [[0,-1,1],[1,0,-1],[theta-5,1,0]]
    assert all(x > 0 for row in P+X for x in row)
    assert all(D[i][j] > 0 or D[j][i] >= 0 for i,j in product(I,repeat=2))
    assert all(garp(D, sorted({i,j})) for i,j in product(I,repeat=2))
    assert garp(D, I) == (theta > 5)
    if theta <= 5:
        assert (1,0) in closure(D,I) and D[0][1] == -1

    distinct = {(0,1):{0:(F(1),F(1)),1:(F(0),F(1))},
                (1,2):{1:(F(1),F(1)),2:(F(0),F(1))},
                (0,2):{2:(F(1),1/max(F(1),5-theta)),0:(F(0),F(1))}}
    certs = {(i,j):({i:(F(0),F(1))} if i == j else distinct[tuple(sorted((i,j)))])
             for i,j in product(I,repeat=2)}
    for c in certs.values():
        check_certificate(c, D)

    def utility(c, y):
        return min(v + lam*(dot(P[i],y)-E[i][i]) for i,(v,lam) in c.items())

    def score(x, y):
        return max(min(utility(certs[a],x)-utility(certs[a],y) for a in coalition)
                   for coalition in K)

    for a, c in certs.items():
        for i,(v,_) in c.items():
            assert a in K[i] and utility(c,X[i]) == v
    for i in I:
        e = [tuple(F(E[i][i], P[i][j]) if k == j else F(0) for k in I) for j in I]
        for y in [(0,0,0), X[i], *e, tuple(sum(z)/3 for z in zip(*e)),
                  *[X[j] for j in I if D[i][j] <= 0]]:
            assert all(yj >= 0 for yj in y) and dot(P[i],y) <= E[i][i]
            assert all(utility(certs[a],y) <= utility(certs[a],X[i]) for a in K[i])
            assert score(X[i],y) >= 0 and score(X[i],y)+score(y,X[i]) <= 0
            if theta > 5:
                g = {0:(F(2),F(1)),1:(F(1),F(1)),2:(F(0),max(F(1),F(2)/(theta-5)))}
                check_certificate(g,D)
                assert utility(g,X[i]) == g[i][0] and utility(g,X[i]) >= utility(g,y)

    scores = [[score(x,y) for y in X] for x in X]
    choice = [i for i,row in enumerate(scores) if all(c >= 0 for c in row)]
    assert choice == ([] if theta < 5 else [0])
    if theta == 4:
        assert scores == [[0,1,-1],[-1,0,1],[1,-1,0]]
    if theta == 5:
        assert scores == [[0,1,0],[-1,0,1],[0,-1,0]]
        assert E[2][0] == E[2][2] == 21
    return garp(D,I), ["ABC"[i] for i in choice]


for theta in [F(k,4) for k in range(1,33)] + [F(49999,10000),F(50001,10000)]:
    verdict, choice = case(theta)
    if theta in {4,5,6,F(49999,10000),F(50001,10000)}:
        print(f"theta={theta}: WGARP yes; GARP {verdict}; discrete CMU choice={choice}")
print("Pair witnesses, coalition support, and the ordinary-utility threshold checked exactly.")
```

## Sources

[1] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/research-agents/validation-wgarp.md
[2] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/WGARP.md
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/WGARP/Basic.lean
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/WGARP/Pairwise.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/WGARP/Characterization.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/WGARP/FiniteCMU.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/WGARP/Choice.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/Afriat.lean
[9] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLibExamples/RevealedPreference/WGARP.lean
[10] https://github.com/matheconlib/matheconlib/compare/c38cf7b41f22dac9a71272b2671ffc1fe923d284...084f860affe32ba568c666b9fceceeeb7cc7591d
[11] https://github.com/matheconlib/matheconlib/pull/304
[12] https://github.com/matheconlib/matheconlib/pull/345
[13] https://github.com/matheconlib/matheconlib/issues/505
[14] https://github.com/matheconlib/matheconlib/pulls
[15] https://github.com/econman-aristotle/matheconlib-ai-lab/pulls
[16] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/915d5e4aa146a7f4f2df6dffa237b2609a5bd2fe/catalog/formal-acceptances.json
[17] https://github.com/econman-aristotle/matheconlib-ai-lab/blob/4c1d966845516f95786062412f72c6d1daa22f28/data/reviews.json
[18] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/RevealedPreference/GARP.lean
[19] https://github.com/matheconlib/matheconlib/issues/201
[20] https://arxiv.org/abs/1906.00296v2
[21] https://github.com/matheconlib/matheconlib/pull/315
