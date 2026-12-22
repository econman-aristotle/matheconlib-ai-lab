# EconSolve empirical economics programme

[Live syllabus](https://econsolve.com/) · [Current proofs](https://d4qjn87f9wfwb.cloudfront.net/progress.json) · [Latest independent audit](https://d4qjn87f9wfwb.cloudfront.net/audit.json)

The unit of progress is a named, fixed Lean proposition. Version 2.0 contains 100 statements in 14 topics. [Version 1](Version1.lean) contributed 64 checked proofs in ten topics. The first completed replay combined 11 launch proofs, one Bedrock pilot, 47 worker proofs and five Codex proofs. The [origin record](verified.json) preserves the first passing set even when later searches found alternatives. Version 2 replays these bodies under its expanded imports before adding new goals. The acceptance test is a successful Lean replay against the reviewed statement with no axioms beyond propext, Classical.choice and Quot.sound. Statements range from calculations to general algebraic, finite-sample and convergence results. Each counts once. A short calculation and a difficult proof carry equal weight. Complete coverage of this version leaves substantial further research.

## Scope and evidence

- [syllabus.py](syllabus.py) produces the reviewed [syllabus](../web/syllabus.json). The worker cannot edit this list. Changes require another release with a new version and digest. State is keyed by digest. Keep old records available. Port prior proofs only after confirming statement equality and checking them again.
- The econometrics sources include [MetricsLib](https://arxiv.org/abs/2612.25815), [LeanEconometrics](https://github.com/LeanEconomics/LeanEconometrics), [ELU](https://github.com/DavidRitzwoller/EconometricsLeanUtilities), MathEconLib and Formal Economics. The [index](../web/sources.json) records exact revisions, example modules and declaration names. Different projects use different toolchains. Their metadata informs the agent. Their results do not automatically earn verification credit. The original EconSolve exercises MEL-007 and MEL-008 motivate diff and contrast. Their points remain separate.
- To refresh metadata, check out each listed repository in OWNER_REPO under a working directory, fetch the pinned revisions and run `python3 empirical/sources.py DIRECTORY`. The script reads Git objects without running project code. Review proposed revision changes separately. Counts exclude lakefile.lean and .lake paths. Declaration names are lexical examples.
- The Cabell County input is the 2020–2024 American Community Survey five-year file for county 54011. See GEOIDs 54011000101 and 54011000102. Unemployment uses B23025_005E divided by B23025_003E, vacancy uses B25002_003E divided by B25002_001E, income uses B19013_001E and the published margin B19013_001M. The audit checks the file digest and all source cells including employment. These are calculations on estimates. They establish neither causal effects nor statistical significance.
- Model call and token counts reset for each syllabus version. The Bedrock supervisor uses the US inference profile for Claude Sonnet 4.6. Every prompt retrieves three checked examples by topic and statement overlap, subject to availability, plus related source metadata and the last error for that goal. This is persistent retrieval, with no change to model weights. Only passing scripts enter memory. The pattern count deduplicates exact tactic bodies. Calls and token counters cover worker responses, excluding the pilot and SDK retries.
- The model supplies only a tactic body. Lean receives a reconstructed theorem and a fixed import list. In production the checker runs as nobody in a new network namespace. The worker tests one goal at a time, rotates failed goals, backs off and checkpoints in versioned private S3 storage. Full replay runs on startup, at five-hour intervals during search and before completion. The progress feed includes every checked body. Its bundle refers to the most recent full worker replay and can lag individual proofs. Lean checks logical validity under the listed assumptions. A separate economics review must judge whether those assumptions fit an application.

## Reproduce a five-hour audit

Use the reviewed repository revision and Lean 4.36.0 from lean/lean-toolchain. Python 3.11 or later suffices for a local replay. Keep TLS verification on. Run from the checkout root in an isolated disposable environment with no AWS credentials. Treat remote content as untrusted. Run local Lean only under an unprivileged account with no secrets. The deployed supervisor also isolates network access.

```sh
mkdir -p out/audit
(cd lean && lake exe cache get $(awk '/^import / {print $2}' ../empirical/Preamble.lean))
export LEAN_PATH="$(cd lean && lake env printenv LEAN_PATH)"
python3 -B empirical/test_worker.py
python3 -B empirical/worker.py test
curl -fsSL https://d4qjn87f9wfwb.cloudfront.net/progress.json -o out/audit/progress.json
curl -fsSL https://econsolve.com/atlas-data/county/54011.json -o out/audit/54011.json
python3 -B empirical/audit.py out/audit/progress.json out/audit/54011.json out/audit
```

1. Use the AWS Core connection for stack econsolve-empirical in us-east-1. Verify the stack outputs, instance health, recent checkpoints, worker phase and model calls. A stalled heartbeat while searching warrants investigation. Compare the public feed with the previous public audit and the site's syllabus digest. Read the prior audit before changing it.
2. Check that all previously verified IDs remain present. Review new assumptions, especially denominators, support conditions and data definitions. Record new IDs, repeated failures and the actual number of stored scripts. Review tokens and costs separately. Do not infer billed cost directly from calls.
3. A successful replay creates out/audit/Replay.lean and out/audit/audit.json. Add a plain-text `summary` field of at most 500 characters to that JSON with verified count, change from the prior audit and any blockers. Publish through AWS Core S3 PutObject with the stack Bucket output, key `public/audit.json`, JSON string Body, ContentType application/json and CacheControl max-age=30,must-revalidate. S3 versioning preserves previous audits. Never edit progress.json or checkpoint state as part of an audit. On failed replay or an integrity discrepancy, preserve the last good counts, digest, IDs and asOf. Publish an accurately dated warning using those counts and report the failure.
4. Verify the updated audit via CloudFront and the [homepage](https://econsolve.com/). The browser refreshes every two minutes and labels the static fallback. No Amplify redeployment is necessary for a new audit. At completion confirm the final full replay, archive results and verify the automatic EC2 shutdown. Retain the versioned bucket and read-only feed.

## Operation and release

The stack template is [stack.yaml](stack.yaml). The EC2 instance has no inbound ports. Only the supervisor can call the specified profile and write the proof and state prefixes. The deployment identity alone uploads release code and audit summaries. The bootstrap stage appears at state/bootstrap.json. The systemd service restarts after errors. There is no daily spending cap. To suspend, stop the instance identified by the stack Instance output. To resume, start it. EBS, storage and delivery charges can continue while stopped.

Run `python3 empirical/package.py` to package the exact worker inputs into out/worker.zip. Use a fresh, immutable releases/RELEASE.zip key for each release. For a new version, stop the previous worker, update the stack release parameter and replace the worker with a fresh boot volume. Use a new logical ID for the replacement instance and update the Instance output. Changing user data on an existing volume alone does not reinstall the code. Verify phase, digest and proof replay before publishing the corresponding site. Never run two writers for a digest.

Run `npm test`, `npm run build:aws` and `python3 empirical/release.py PREVIOUS_DEPLOY_ARTIFACT.zip`. This overlays the reviewed homepage files on the previous verified production ZIP, retains all Census files and public endpoint settings, and verifies every preserved byte. Deploy out/aws/econsolve.zip to the existing EconSolve Amplify main branch after confirming the latest production job is still the source of the archive. For rollback redeploy that prior archive.

## Expansion priorities

Track textbook inventories separately from implemented modules. MetricsLib reports modules for Hansen chapters 2–13 at the pinned revision. Follow the source index and review upstream corrections before adding statements. Version 2 adds probability limits, GMM consistency, matrix regression, causal designs and inference. Further releases should cover multivariate sampling distributions, weak convergence of empirical processes, GMM efficiency, semiparametric estimation, event studies, spatial designs and reproducible published applications. For each addition record the economic interpretation, exact assumptions, upstream revision and any changes in meaning. Review overlap by mathematical claim before expanding the denominator.
