# Contribution credit

EconSolve combines [verified Lean awards](scoring.md) with a separate [register of reviewed contributions](../web/player-awards.mjs). A new player starts at zero. The public roster includes GitHub contributors, authors of open and closed issues and pull requests, commenters and reviewers in [the independent lab](https://github.com/econman-aristotle/matheconlib-ai-lab). The signed-in service can also add verified GitHub participants before they submit work. Automated bot accounts are excluded.

## Choose a scope

Use the leaderboard’s **Claim on GitHub** link for your task. Check for earlier work on the same version and wait for a moderator to confirm the scope. Then use **Submit evidence** and link the confirmed claim. Make the work reproducible with public materials. Never post private research, credentials or restricted datasets in an issue.

| Work | Points | Evidence needed |
| --- | ---: | --- |
| Independent recheck | 8 | Rebuild one merged Lean proof or disproof at its exact commit. Include the command, toolchain, checker result and an independent economic interpretation or discrepancy report. The original solver and credited helpers are ineligible. |
| Known result | 20 | Independently reconstruct a result from the literature. Supply a precise citation, assumptions, derivation, check and limitations. A summary or an existing lab proof does not qualify. |
| Atlas verification | 12 | Reproduce a published Atlas measure, comparison or export. Record the source table, vintage, geography, estimate, margin of error and reproducible verification steps. A documented discrepancy also qualifies. |
| New Atlas layer or spatial tool | 24 | Deliver a substantial new Atlas layer, integrated spatial dataset or geoprocessing capability. Link the merged implementation, public provenance, reuse terms, coordinate system, coverage and version. Include reproducible tests with expected geographic outputs, missing-data behavior and at least one edge case. |
| Data collection | 6 | Deliver a distinct reusable collection. Include public provenance, reuse terms, retrieval date, definitions, units and quality checks. Rows and individual fields do not count as separate submissions. |

The first eight catalogue targets pay 22–49 Lean points. These fixed amounts reflect the work each reviewer must reproduce. A documented collection costs less to check than a full result. A recheck adds a second line of evidence for an existing result. Atlas verification also requires geographic and uncertainty checks. A new layer or spatial tool earns 24 points because it combines sourced data, implementation and reproducible spatial testing. Routine map checks earn the verification rate. Ordinary website construction, style changes and relabeling existing layers earn no spatial development points.

A single issue, approval or scope earns one award. A contributor's earlier confirmed claim takes precedence over copies. A moderator should reject a duplicate, close an abandoned claim explicitly or agree on a distinct scope before another person starts. A copied verification cannot take a share of an independent reviewer's award. No points accrue from joining, commenting, opening a PR or requesting review.

## Review and publish a decision

1. Check the submitting GitHub account, the confirmed claim, the evidence, and the [existing register](../web/player-awards.mjs). Review the substance independently. A person cannot award themselves. The owner must authorize any additional moderator through a separate reviewed change to the moderator list, pinning their GitHub login and numeric ID. Until such a moderator exists, the owner cannot receive these additional awards.
2. Choose one canonical target. Use the target ID, an @ sign and the full 40-character merge SHA for a lab recheck. For a known result, use its existing catalogue ID or its publication ID, theorem number and version. Atlas scopes include dataset, vintage, geography and measure. Collection scopes identify one dataset and release. Reject renamed duplicates and attempts to resubmit an existing proof or claim. Check for previous credit even if the proposed type differs.
3. Merge the submitted PR or resolve the submission issue. Post a new, unedited approval comment on that exact submission. Use the following single-line format, replacing the bracketed fields.

~~~text
EconSolve credit | [record-id] | [kind] | [points] | [canonical target]
~~~

4. Add an entry to reviewedAwards in [the reviewed register](../web/player-awards.mjs). Record a unique string id, login and numeric userId, kind (recheck, known, atlas, layer or collection), target, numeric issue and approvalComment IDs, reviewer and numeric reviewerId, GitHub’s exact comment creation timestamp as reviewedAt, and the fixed points. Keep private correspondence out of this file. Existing Lean balances stay in the independent proof ledger.
5. From a trusted checkout run the commands below. Inspect changes to the data and the verifier separately. The public read check uses an authenticated GitHub CLI session, never a browser token. Merge the register change only after the checks and the human review succeed. The next site release includes the award. Submitting an issue cannot change the score directly.

~~~sh
node --test test/players.test.mjs
node scripts/check-player-awards.mjs
~~~

To withdraw credit, preserve the original record, add revokedAt as an ISO timestamp and record a public correction reason in the reviewed change. Recheck credit also disappears when its underlying result is revoked. The display reuses the saved proof ledger when its live source is unavailable and labels that state. A correction can only appear after that source or the saved snapshot refreshes.

## Refresh public identities

Visiting the leaderboard refreshes public GitHub participation automatically. The current page session shares in-flight requests and limits automatic refreshes to once every ten minutes. **Refresh GitHub players** also lets you request a fresh list manually. Each refresh uses a bounded number of public API calls, includes submitted reviews and retains the previous list on errors. To regenerate the versioned offline snapshot in a trusted checkout, run the following command and review the diff before publishing.

~~~sh
node scripts/refresh-players.mjs
~~~

The snapshot stores public usernames, numeric account IDs, activity categories and the public proof fields needed for totals and provenance. It excludes issue text, comment bodies, account email addresses, private intake requests and login secrets. GitHub activity alone changes membership in the directory and never awards points.
