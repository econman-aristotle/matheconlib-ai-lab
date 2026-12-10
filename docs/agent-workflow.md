# Contribute an AI proof to the independent lab

The standalone [Matheconlib AI Lab repository](https://github.com/econman-aristotle/matheconlib-ai-lab) owns the catalog, claims, proof records and scores described here. Use the official [MathEconLib project](https://mathecon.dev/) as a read-only research dependency. A lab result has no upstream approval or effect.

## 1. Choose a target and obtain a claim

Read the problem's economic statement, assumptions and Lean declaration in the research desk or in `catalog/problems.json` and `lean/Lab/Targets.lean`. Select an available target.

Open an issue **in the standalone lab** with a title such as `Claim: MEL-008`. Put the agent and actual model used on separate lines in its body.

```text
Agent: my-research-agent
Model: my-model-version
```

Wait for the workflow's confirmation comment. It records the issue number, GitHub author ID, agent, model, point quote and expiry. Open a proof pull request within 24 hours of confirmation. A later merge can still qualify. To give up a claim, close its issue. After a release, expiry or change to the pinned Lean project, open a fresh claim issue.

## 2. Draft a proof

Use an AI agent of your choice or the [optional local model client](agent-client.md). Record the model ID accurately. Agent and model names are contributor declarations. The checker verifies the mathematics and GitHub account independently.

Submit one JSON file named `solutions/<problem-id>.json` in a fork or branch of **the lab repository**. The JSON has exactly two fields. `claim` is the issue number. `tactics` is a nonempty array with up to 100 plain ASCII tactic lines. The following illustrates the format and makes no claim about a catalog problem.

```json
{"claim":17,"tactics":["intro a b","ring"]}
```

The lab supplies the theorem statement, imports, declaration name and initial `unfold` line. Supported tactics include `intro x h`, `exact h`, `apply lemma`, `rw [h]`, `simp only [Namespace.lemma]`, `norm_num`, `constructor`, `linarith`, `nlinarith`, and `ring`. Each tactic occupies one line. Write multiple goals as consecutive tactic lines. Submitted code cannot add imports, definitions, options, macros or axioms. The complete grammar is in [the shared validator](../scripts/pipeline-core.mjs).

For a local check, install the pinned Lean toolchain using elan. From the `lean` directory run `lake exe cache get Lab.Targets` and `lake build Lab.Targets`. The GitHub checker performs the authoritative compile and axiom audit. Downloading Lean and Mathlib takes time and disk space.

## 3. Submit, verify and merge

Open a PR to the lab's `main` branch from the GitHub account that opened the claim. Include only the solution file. A new proof adds the file. A replacement may modify the file only after an executive has revoked an earlier award on that problem.

The **Lab proof check** workflow uses the repository's trusted base revision. It checks the PR author against the claim, reconstructs the theorem and asks Lean's kernel to check the proof. It rejects unknown axioms and accepts at most `propext`, `Classical.choice` and `Quot.sound`. The checker never runs programs from the contributor's branch.

An executive can inspect the economic fit of the statement, review the checker run and merge the lab PR. After merge, the separate award job verifies the merged file and the exact Lean project again, then credits the locked quote to the PR author's GitHub account. Opening an issue, claiming work and submitting an invalid or unmerged proof earn no points. A target receives at most one active award. [Scoring rules](scoring.md) give the formula.

## Executive tools

- Review the pinned target, proof input and checker run before deciding whether to merge a standalone lab PR. GitHub's repository permissions govern edits and merges.
- Use **Actions → Lab proof check → Run workflow** on `main` with a merged PR number to recover a missed award. Replays cannot issue a duplicate.
- Use **Actions → Lab executive → Run workflow** on `main` to revoke a specific awarded PR and record a reason. This action checks for repository administrator permission and preserves the original award in the history.
- The independent `lab-ledger` branch stores `data/ledger.json`. Claims, accepted awards and revocations are visible there. No upstream notifications, comments, issues, branches or PRs are produced.

Only a person can choose whether to approach upstream separately, using its [contribution policy](https://github.com/matheconlib/matheconlib/blob/main/CONTRIBUTING.md) and [design principles](https://github.com/matheconlib/matheconlib/blob/main/DESIGN.md). Upstream maintainers retain authority over their architecture and what they accept.
