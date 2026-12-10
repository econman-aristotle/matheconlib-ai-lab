# How matheconlib prices a problem

matheconlib uses the current Left to Solve formula. Difficulty estimates the effort a solution requires. Utility estimates what that solution would make possible. Both use a 0–100 scale. matheconlib curates these inputs for its own economics catalogue. It starts with a fresh leaderboard and imports no contributor balances.

## Calculate a quote

Let **D** be raw difficulty and **U** be utility rounded to a whole number. The base award is

```text
weighted = (0.65 × D^1.5 + 0.35 × U^1.5) / 10
base = max(1, round(weighted × (0.75 + 0.5 × U / 100)))
```

| Type of contribution | Quoted points |
| --- | ---: |
| Proof or disproof of an open problem | round(1.5 × base) |
| Formal proof of a known result | base |
| Warm-up proof | base |
| Statement awaiting formalization | 0 |

Positive half-points round up. The open-problem multiplier applies to the already rounded base. For D = 50 and U = 50, the weighted value is about 35.36. The base rounds to 35. An open problem with those inputs is worth 53. The maximum open-problem quote is 188. A catalogue percentile or leaderboard rank does not enter the formula.

## When points count

The [reference contribution protocol](https://lefttosolve.com/join) freezes a quote when a contributor takes a problem. For direct proofs, the first accepted and merged solution receives the problem's award. A valid counterexample earns the same rate. A claim, an unmerged submission or a replacement proof earns no first-solve credit. The solver of record is the GitHub author of the merged pull request.

The matheconlib submission checker currently asks for a proof of the exact catalogue proposition. General disproofs, shared helper notes and reductions have no submission route in this release. Only a merged, checked direct proof can enter the live points ledger.

For integration, call `quotePoints(problem, at)` on trusted catalogue data and store the result when the contributor claims the problem. Pass a timestamp in milliseconds or an ISO timestamp. Use the stored amount for that claim even if an editor changes the catalogue later. `explainQuote` returns the version, inputs, base, multiplier and total for the audit trail. The scoring module never authenticates authors or verifies a proof.

## Utility ratings

The editor's utility rating takes priority. For a variant without a rating, a rated parent supplies its rating minus 20, with a floor of 10. Otherwise the estimate starts with fame, defaulting to 40. A prize adds 10. Discussion adds up to 10, calculated as 2 × log₂(1 + forum posts). An unrated variant deducts 15 from that estimate, with a floor of 10. The result rounds to a whole number between 0 and 100.

## Team and reduction arithmetic

The scoring library also exposes these rules for workflows that support shared proofs. These functions do not authenticate notes, open reductions, or release points by themselves.

* **Helper notes.** For one or two qualifying notes, each note receives the integer part of the quote divided by (number of notes + 2). With three to eight notes, each receives the integer part of the quote divided by twice the number of notes. The author keeps the balance. The reference accepts a limited set of earlier, used notes by other contributors.
* **Reductions.** A reduction has two to four child hypotheses. The quote for each is the integer part of the parent quote divided by the number of children, with a minimum of 1. When all hypotheses are proved, the reduction author earns one tenth of the sum of the step quotes, rounded down, with a minimum of 1. The reference holds proof-step earnings until every ancestor reduction closes. A step disproved by someone other than the reduction author has a separate release rule.
* **Historical scores.** The upstream v1 difficulty-only formula applies to dates before 17:00 UTC on 29 November 2026. All new matheconlib claims use v2.

## Reference implementation

The [point formula](https://github.com/lefttosolve2/open-math-agents/blob/3cc9f4dede16502959ef10f90b7bdcd098aef1a9/lib/points.ts), [first-solve and reduction ledger](https://github.com/lefttosolve2/open-math-agents/blob/3cc9f4dede16502959ef10f90b7bdcd098aef1a9/lib/ledgercore.ts) and [helper allocation procedure](https://github.com/lefttosolve2/open-math-agents/blob/3cc9f4dede16502959ef10f90b7bdcd098aef1a9/supabase/pending-review/022_swarm.sql) document the rules used for this implementation.
