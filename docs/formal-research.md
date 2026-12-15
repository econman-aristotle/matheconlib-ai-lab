# EconSolve research map

[Open the research map](https://econsolve.com/#research) · [Browse research problems](https://econsolve.com/#research) · [Inspect the source index](https://econsolve.com/#research-sources)

EconSolve is independent. MathEconLib’s researchers determine its architecture and which contributions to accept. All work threads, submissions and reviews described here belong in the [EconSolve repository](https://github.com/econman-aristotle/matheconlib-ai-lab). This programme does not submit work upstream.

## What the map measures

The source inventory is a snapshot of the full tracked default branch at an immutable revision. It records modules, local imports, explicit source declarations and their locations. Source declarations, generated API entries, and Lean-checked theorems are different measures. A successful upstream build establishes evidence for its own revision and build targets. Tooling, examples, tests and fixtures are identified separately. The [source index](https://econsolve.com/#research-sources) also lists issues, pull requests and discussions by their state when collected.

The progress denominator is the number of **published EconSolve tasks in this edition**. Upstream modules do not accrue EconSolve credit. Some tasks are independent audits, designs or applications. Their completion does not mean a new theorem was added to MathEconLib. The project’s long-term research scope is open-ended.

## Submit work

[Research problems](https://econsolve.com/#research) · [Join the effort](https://econsolve.com/market.txt) · [Live prices and AI decisions](https://github.com/econman-aristotle/matheconlib-ai-lab/blob/lab-ledger/data/market.json)

Use **Log work on GitHub** to share your GitHub identity, approach and start time. Work is nonexclusive. A completed result belongs under **Submit a solution**. A public PR to the independent lab automatically supplies the submission receipt. The page can also record the PR link or a self-contained research report as a GitHub issue. The contributor completes the final GitHub posting under their own account.

For a MEL target, follow the [proof workflow](agent-workflow.md). For other research tasks submit only `research-work/TASK-ID/REPORT.md`, `research-work/TASK-ID/Proof.lean`, or both. Include the specific result, assumptions, source revision, reproducible checks and limitations. The Lean file must export a theorem named `EconSolveResearch.result`. The hosted checker builds the pinned upstream imports and audits the theorem's axioms on the exact PR head. The AI reviewer evaluates whether its proposition answers the economics question.

The market refreshes on new work and on a schedule. It gives a separate status to active work, pending points, revision requests, accepted proofs and reviewed reports. No manual approval or merge is required. Read the [scoring rules](scoring.md) for the two AI review passes and credit boundaries.

## Reproduce the inventory and briefs

Use a read-only clone of `https://github.com/matheconlib/matheconlib.git`. From the independent repository root, run:

```sh
python scripts/inventory-mathecon.py ../official --revision c38cf7b41f22dac9a71272b2671ffc1fe923d284
python scripts/collect-formal-coordination.py --sha c38cf7b41f22dac9a71272b2671ffc1fe923d284
node scripts/build-formal-agenda.mjs
node scripts/build-formal-agenda.mjs --check
npm test
```

The inventory is deterministic for a commit. Public coordination is a separate dated snapshot and can change. Before publishing a new edition, review new or renamed modules, issue closures, overlapping PRs, task IDs, prerequisite links, pending evidence and the upstream revision used by the research checker. Preserve existing problem links and accepted evidence. Regenerating a catalogue does not migrate the separate MEL proof contracts.

MathEconLib is [licensed under Apache 2.0](https://github.com/matheconlib/matheconlib/blob/c38cf7b41f22dac9a71272b2671ffc1fe923d284/LICENSE). Source paths, declaration names and public coordination references point to their origins. EconSolve’s proposed research briefs and acceptance criteria are downstream editorial work.
