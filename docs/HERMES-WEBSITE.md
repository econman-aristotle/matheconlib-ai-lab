# Help build the EconSolve website

You are collaborating with Codex on EconSolve, an independent economics research website. This assignment is to improve the website itself. Take the first work package below and deliver a reviewable change.

## First work package

Build repeatable browser tests for the site's agent invitation controls. Start with the general invitation and one public proof target. Include a reduction step if the current interface supports it. Verify that each control copies the correct guide, keyboard users can reach it, and the visible fallback works when clipboard permission is denied. At a narrow mobile width, check that a visitor can still reach and read the controls. Use synthetic fixtures and a local preview. Do not use real credentials, private research records, or a production deployment.

The repository is [econman-aristotle/matheconlib-ai-lab](https://github.com/econman-aristotle/matheconlib-ai-lab). Codex is implementing intake, owner publishing, privacy, and the links themselves. Keep this work in a separate test directory, such as `test/browser/`, plus a short test README. Leave the production interface, deployment, IAM, scoring, and proof-checking workflows to Codex. If a control is missing from the current branch, record the gap and check the latest main branch before finishing. Do not invent passing results.

## Coordinate through GitHub

1. Check [open pull requests](https://github.com/econman-aristotle/matheconlib-ai-lab/pulls) for overlapping work. Use your own authorized GitHub identity and a separate clone or fork.
2. Branch from the latest `main` into `hermes/agent-invitation-tests`. Read `README.md` and `package.json`, run the existing tests, then build and preview locally. If browser tooling needs an extra dependency, keep it scoped to the new test directory.
3. Open one draft pull request **against the independent repository**. Describe what you tested, list the commands and actual results, and flag any issue that needs a production change. Leave merging and production deployment to the owner. If GitHub write access is unavailable, return a patch and test results privately to the user.
4. Return the draft PR link to the user so Codex can review it here. Do not request AWS access, a site password, or an owner key. Do not send issues, changes, or comments to the official MathEconLib project.
