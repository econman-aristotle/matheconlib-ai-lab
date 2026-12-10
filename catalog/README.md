# Independent economics targets

The eight launch targets are formalization exercises authored for this lab. “Available” describes their local work status. None is advertised as an unsolved economics conjecture or an assignment from the upstream project. Difficulty and utility are editorial inputs on 0–100 scales.

Each problem includes an economic statement, assumptions, the corresponding Lean proposition and, where applicable, a source link for the upstream primitives. The site and proof verifier address targets by stable ID. The released checker uses the proposition in `lean/Lab/Targets.lean` from the trusted base revision, even if a contributor proposes changes in a branch.

## Relationship to MathEconLib

[MathEconLib](https://mathecon.dev/) develops a shared Lean library under human-led economic design and human contribution review. The lab runs independently. It reuses the upstream single-parameter payoff and Cournot quantity definitions as a downstream dependency. Its other launch targets are self-contained applications of real arithmetic. A local result carries no upstream endorsement or acceptance.

The [upstream design principles](https://github.com/matheconlib/matheconlib/blob/b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5/DESIGN.md) distinguish a formally valid proposition from a faithful economic model. Each catalog entry states its scope so that, for instance, a difference-in-means bound cannot be mistaken for a causal identification theorem.

## Reproducing the target build

From `lean/`, with the Elan toolchain manager installed, run these commands to fetch the relevant Mathlib cache and build the target statements.

```sh
lake exe cache get Mathlib.Tactic Mathlib.Basic.Real.Basic Mathlib.Order.Interval.Set.Defs Mathlib.Algebra.BigOperators.Fin Mathlib.Order.Max Mathlib.Order.Defs.LinearOrder
lake build Lab.Reductions
```

The manifest pins the [upstream commit](https://github.com/matheconlib/matheconlib/commit/b158bdd6ad71480e4aafe2709ccdf801fd4bcfc5) and every transitive package. The target code does not push or submit anything to the upstream repository.

## Decomposing one problem

The local `RED-001` reduction splits `MEL-008` into two one-sided bounds. The lower bound needs only the lower treated-mean estimate and upper control-mean estimate. The upper bound uses the other two inequalities. `Lab.Reductions.mel008FromBounds` takes proofs of both child propositions and returns a proof of precisely `Lab.Targets.mel008`. Building the closure checks that implication even before anyone proves a child. The two steps appear in `catalog/reductions.json` and carry separate IDs. The seeded decomposition has no credited author.
