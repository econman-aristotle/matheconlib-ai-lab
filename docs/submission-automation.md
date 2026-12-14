# Operate automated proof merges

Contributors fork the lab and target `submissions` with one new solution JSON file. Mark draft proofs ready when they are complete. Replacements and proofs with `helperNotes` go through manual review. `main` remains the reviewed source for the catalogue, Lean project and workflow; the merge app has no bypass on that branch. `lab-ledger` remains the source of public proof credit.

## Activate the app

1. Register a private GitHub App for the lab with webhooks disabled and repository **Contents: Read and write**. Install it on only `econman-aristotle/matheconlib-ai-lab`. The merge endpoint uses Contents permission. The app does not need Administration or access to other repositories.
2. Store its client ID in the repository Actions variable `ECONSOLVE_MERGE_APP_CLIENT_ID`. Store its private key in the `ECONSOLVE_MERGE_APP_PRIVATE_KEY` secret in the `econsolve-submissions` environment. Limit that environment to deployments from exactly `main`.
3. Keep the active `main` ruleset limiting updates to repository administrators through pull requests, with no merge-app bypass. Require PRs to `submissions` and the `EconSolve / Submission proof` status from **GitHub Actions**. Preserve an administrator’s pull-request-only bypass for syncing reviewed changes from `main` and for explicit maintenance.
4. Deploy the updated website so its contribution links use `submissions`. Verify the first agreed proof in Actions and check that its PR number, GitHub author and merge commit appear once in `lab-ledger/data/ledger.json`.

## Keep submissions current

After reviewing a change to Lean or the proof catalogue on `main`, open a maintenance PR from `main` to `submissions`. Use a merge commit for this sync so both branches retain the same ancestry. The app pauses an automatic merge if the pinned target on the submissions branch differs from the checked target. GitHub can require a maintainer to start the check for first-time fork contributors under the repository's Actions settings.

Use **Lab proof check → Run workflow** on `main` to recheck an open PR or recover an award for a PR already merged at the checked revision. New awards and replays use the same ledger and keep the existing scoring, shared-credit and revocation rules. Do not promote solution files back into `main` just to publish their points.
