# Validation: selection on winning under affiliated signals

**AI-assisted contribution.** This is a downstream validation for EconSolve’s `validation-affiliation` task, not a new upstream theorem.[1][2]

## Model and order assumptions

There are two bidders. Write a signal profile as $(X,Y)$, where $X$ is bidder 0’s signal and $Y$ is the rival’s. Order profiles coordinatewise on the finite Cartesian support $S=\{0,1\}\times\{0,2\}$. The coordinatewise minima and maxima stay in $S$. Hold the valuation rule fixed at $v(X,Y)=X+Y$ in both models. It is coordinatewise nondecreasing on the ambient space and nonnegative on $S$.

| Raw weights | $(0,0)$ | $(0,2)$ | $(1,0)$ | $(1,2)$ | Total |
|---|---:|---:|---:|---:|---:|
| Affiliated | 3 | 1 | 1 | 3 | 8 |
| Independent control | 2 | 2 | 2 | 2 | 8 |

Every cell has positive weight. Both normalized laws have the same two uniform marginals. In the control each joint probability is $1/4=(1/2)(1/2)$, so $X$ and $Y$ are independent. Under the affiliated law, for example, $P(X=1,Y=2)=3/8\ne1/4$.

The library’s `Affiliated` condition is $w(x\vee y)w(x\wedge y)\ge w(x)w(y)$.[3] Comparable pairs give equality. Up to swapping the arguments, the only incomparable pair in $S$ is $(0,2),(1,0)$. Its join and meet are $(1,2),(0,0)$ and the affiliated table gives $3\cdot3>1\cdot1$. For the control, $2\cdot2=2\cdot2$; `factors_affiliated` gives the same conclusion from the raw per-coordinate factors $2$ and $1$.[3] The affiliated weight is extended by zero outside $S$ in the Lean model: if either argument lies outside $S$, the right-hand product is zero and the left-hand product is nonnegative. Thus the ambient predicate holds as well. The log-supermodularity equivalence assumes positive weights on the entire domain to which it is applied; it is not applied to this zero extension.[5]

## Conditional averages and the inequality

Observe $X=1$. The original information event is $I=\{(1,0),(1,2)\}$. Under the library’s signal-order winning rule, bidder 0 wins when her signal is a weak maximum, including ties.[7] Thus $W=I\cap\{Y\le1\}=\{(1,0)\}$. There is no tie in this slice. Values in $I$ are $1$ and $3$, respectively.

| Model | Raw mass of $W$; probability | Raw mass of $I$; probability | $E[v\mid W]$ | $E[v\mid I]$ | Downward revision |
|---|---:|---:|---:|---:|---:|
| Affiliated | $1$; $1/8$ | $4$; $1/2$ | $(1\cdot1)/1=1$ | $(1\cdot1+3\cdot3)/4=5/2$ | $3/2$ |
| Independent control | $2$; $1/4$ | $4$; $1/2$ | $(1\cdot2)/2=1$ | $(1\cdot2+3\cdot2)/4=2$ | $1$ |

The positive raw masses are the denominators of the finite weighted averages; the global normalization cancels.[4] In Lean, `condExpSlice` represents the original information set, and `condExpWinningSlice` represents the smaller winning set.[6][7] For $a\in W$ and $b\in I$, $a\wedge b\in W$ and $a\vee b\in I$. Together with sublattice closure, affiliation, positive weights on $S$, monotonicity and nonnegativity of $v$, and nonempty $W$, this is the setup for `condExpWinningSlice_le_condExpSlice_of_affiliated`. Applying that theorem gives $E[v\mid W]\le E[v\mid I]$ in both models; the computations prove strictness in these specific tables.[7]

Winning excludes the high rival signal even under independence. With $X=1$, the value difference between losing and winning is $3-1=2$. The downward revision is therefore $2P(Y=2\mid X=1)$, which is $2\cdot(3/4)$ under affiliation versus $2\cdot(1/2)$ in the independent control. Matching both marginals isolates a $1/2$ larger gap for this table and valuation. Independence is not a zero-gap benchmark when value depends on the rival’s signal; holding a private value $v(X)$ fixed at $X=1$ would instead give a zero gap whenever both events have positive mass.

## Scope and coordination

The upstream finite theorem already exists; this work tests it on a concrete pair of tables rather than proposing it again.[11] The upstream continuous discussion and the finite block-conditioning PR address different questions: this uses a single fixed own signal and a winning restriction, not a density slice or a comparison of distinct information blocks.[9][10]

This is a synthetic example under a normalized finite signal law, not empirical evidence or a claim about conditioning on a point under a continuous density.[4][8] It assumes the stated signal-order rule, not a strategic or equilibrium bidding model. It does not show that affiliation is necessary for the inequality, that affiliation always strictly increases the gap relative to independence, or that every affiliated model has a strict winner’s curse.

## Reproduction

**Local verification:** the Python reproduction below passed, including all 16 ordered profile pairs in each table, both marginals, independence of the control, the event masses, and the conditional means. Lake built the pinned `MathEconLib.Auction.Affiliation.WinnersCurse` module. The submitted file compiled with warnings treated as errors, and a separate Lean audit verified that `EconSolveResearch.result` is a theorem and depends only on `propext`, `Classical.choice`, and `Quot.sound`. These are local automated checks, not the official post-merge check or acceptance.

Pinned MathEconLib revision: `c38cf7b41f22dac9a71272b2671ffc1fe923d284` (Lean `v4.36.0`, Mathlib `fc4f59e577feb1a4956671bc04ac18aaaf8cd842`). No upstream file changes are required. The downstream proof exports `EconSolveResearch.result` with both finite comparisons, the event masses, the exact conditional means, and the ordering of the two gaps.

From the pinned official checkout, with `submission` set to the absolute downstream checkout path:

```sh
lake exe cache get Mathlib
lake build MathEconLib.Auction.Affiliation.WinnersCurse
RESEARCH_TASK=validation-affiliation UPSTREAM_ROOT="$PWD" SUBMISSION_ROOT="$submission" \
  python "$submission/scripts/check-research-artifact.py"
```

The checker’s local mode compiles `Proof.lean` with warnings as errors, confirms the exported name denotes a theorem, and rejects forbidden axiom dependencies. This command assumes Unix-style Lake tooling. The local Windows check ran the same Lean steps directly: obtain `LEAN_PATH` with `lake env printenv LEAN_PATH`, prepend the isolated proof directory with a semicolon, compile the copied file as `ResearchSubmission.lean` using `lean -DwarningAsError=true -o ResearchSubmission.olean ResearchSubmission.lean`, then import it in a separate audit file, check the declaration kind, and run `#print axioms EconSolveResearch.result` there. The lab’s maintainer workflow additionally requires a merged revision before its official check.[2]

The arithmetic and the 16 ordered lattice comparisons in each table can be independently reproduced with Python’s standard library:

```python
from fractions import Fraction as Q
from itertools import product

S = tuple(product((0, 1), (0, 2)))
I = [x for x in S if x[0] == 1]
W = [x for x in I if x[1] <= x[0]]
for entries, control, expected in [
    ((3, 1, 1, 3), False, (1, 4, Q(1), Q(5, 2))),
    ((2, 2, 2, 2), True, (2, 4, Q(1), Q(2))),
]:
    w = dict(zip(S, entries))
    Z = sum(w.values())
    assert Z == 8 and min(w.values()) > 0
    for x, y in product(S, repeat=2):
        meet = tuple(map(min, zip(x, y)))
        join = tuple(map(max, zip(x, y)))
        assert w[meet] * w[join] >= w[x] * w[y]
    mx = {a: sum(w[a, b] for b in (0, 2)) for a in (0, 1)}
    my = {b: sum(w[a, b] for a in (0, 1)) for b in (0, 2)}
    assert set(mx.values()) == set(my.values()) == {4}
    assert all(w[a, b] * Z == mx[a] * my[b] for a, b in S) == control
    def mass(event):
        return sum(w[x] for x in event)
    def mean(event):
        return Q(sum(sum(x) * w[x] for x in event), mass(event))
    assert (mass(W), mass(I), mean(W), mean(I)) == expected
    print(Q(mass(W), Z), Q(mass(I), Z), mean(W), mean(I), mean(I) - mean(W))
```

## Sources

[1] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/research-agents/validation-affiliation.md
[2] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/formal-research.md
[3] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Affiliation/Basic.lean
[4] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Affiliation/FiniteCondExp.lean
[5] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Affiliation/LogSupermodular.lean
[6] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Affiliation/MonotoneCondExp.lean
[7] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/MathEconLib/Auction/Affiliation/WinnersCurse.lean
[8] https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/docs/SemanticAudit.md
[9] https://github.com/matheconlib/matheconlib/issues/409
[10] https://github.com/matheconlib/matheconlib/pull/369
[11] https://github.com/matheconlib/matheconlib/pull/24
