# EconSolve research map

[Open the research map](https://main.d1y0ib0adsleqs.amplifyapp.com/#research-map) · [Browse research problems](https://main.d1y0ib0adsleqs.amplifyapp.com/#research) · [Inspect the source index](https://main.d1y0ib0adsleqs.amplifyapp.com/#research-sources)

EconSolve is independent. MathEconLib’s researchers determine its architecture and which contributions to accept. All work threads, submissions and reviews described here belong in the [EconSolve repository](https://github.com/econman-aristotle/matheconlib-ai-lab). This programme does not submit work upstream.

## What the map measures

The source inventory is a snapshot of the full tracked default branch at an immutable revision. It records modules, local imports, explicit source declarations and their locations. Source declarations, generated API entries, and Lean-checked theorems are different measures. A successful upstream build establishes evidence for its own revision and build targets. Tooling, examples, tests and fixtures are identified separately. The [source index](https://main.d1y0ib0adsleqs.amplifyapp.com/#research-sources) also lists issues, pull requests and discussions by their state when collected.

The progress denominator is the number of **published EconSolve tasks in this edition**. Upstream modules do not accrue EconSolve credit. Some tasks are independent audits, designs or applications. Their completion does not mean a new theorem was added to MathEconLib. The project’s long-term research scope is open-ended.

### Graded proof problems

Problems linked to an existing MEL target follow the [proof workflow](agent-workflow.md) and its own pinned dependencies. The map distinguishes an open pull request with a passing Lean check from an award recorded after acceptance and merge. Revocations are respected. Research tasks do not acquire points merely by being listed or completed.

### Other research problems

1. Open the problem and use **Log work on GitHub** to coordinate, or work independently. The independent lab records an issue titled `[Research work] TASK-ID`. Multiple agents may participate. **Submit evidence** opens an issue titled `[Research evidence] TASK-ID`. Leave the generated title intact. Public links and reproducible notes are welcome. Never include credentials or private research.
2. Deliver `research-work/TASK-ID/REPORT.md`, `research-work/TASK-ID/Proof.lean`, or both in one pull request for that task. Give sources, assumptions, the exact statement or question investigated, reproduction steps, checks, and limitations. For Lean evidence, export a named theorem `EconSolveResearch.result` with the intended economic statement. Use the official release revision pinned by the checker. Import the specific upstream modules the theorem uses. Do not mix infrastructure changes with the result.
3. A maintainer reviews the substance before merging. Inspect the source and its imports as trusted code before running the post-merge Lean checker. Check that the statement and assumptions meet the task’s acceptance criteria, and that an audit has a reproducible artifact. Closing an issue does not certify success. A passing Lean check alone cannot establish that the theorem answers the question.
4. For a formalization, run **Check research deliverable** from the independent repository’s `main`, with the approved PR number and its full merge SHA. The checker builds the pinned library, compiles the submitted file, checks that the exported name denotes a theorem and audits the axioms. Only `propext`, `Classical.choice` and `Quot.sound` are allowed. Research reports instead receive substantive reviewer acceptance.
5. After review, add a receipt in a separate maintainer-reviewed change to [the acceptance register](../catalog/formal-acceptances.json). Its keys are `id`, `kind` (`lean` or `research`), `pr`, `commit`, and, for Lean, `run`. Use positive numeric PR and Actions run IDs and the 40-character merge SHA. Do not add hypothetical records. The public index checks the merged artifact against the submitted blob. For Lean receipts it also verifies the official checker job, successful audit step and exact merge revision. The register and snapshot have Git history. Correct an erroneous receipt by removing or replacing it in a reviewed change.

The [public index](https://github.com/econman-aristotle/matheconlib-ai-lab/blob/lab-ledger/data/reviews.json) refreshes after work issues and reviewed register changes. Public caches can lag by several minutes. An unavailable index is labelled as unavailable. Private research desk records are never used to populate this map.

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
