# EconSolve private problem intake

The [GitHub sign-in guide](github-auth.md) covers verified player profiles on this same API. A player session grants no viewer or owner privileges. The authenticated research routes below continue to require the separate research keys.

The private problem board is independent of the GitHub proof catalogue and the points ledger. The browser posts research briefs directly to the HTTP API. DynamoDB stores each record. The API sends no suggestions, briefs or keys to GitHub or the official MathEconLib project.

## Authentication

The site password controls access to the Amplify website. The API separately verifies a viewer key or an owner key on every data request, including requests made directly by agents. Anyone with the owner key can read the suggestion queue, publish suggestions and post a brief directly. Give invited participants only the viewer key. These are shared credentials. They do not identify individual contributors.

Provision two distinct random secrets in the same region as the stack. Each should contain at least 32 random bytes encoded as a URL-safe token. Store them as standard SSM Parameter Store **SecureString** parameters under `/econsolve/intake/viewer` and `/econsolve/intake/owner`, using the default AWS-managed SSM encryption key. Keep secret values in a private password manager. Do not put them in source, templates, shell history, client settings, site bundles, URLs, tickets or chat prompts.

The Lambda role can read exactly those two parameter names. It caches keys in memory for up to 30 seconds. To revoke an exposed key, replace that parameter’s value. In the live deployment the viewer key is also the website password. When rotating it, update password protection for the Amplify app and its main branch as well, then verify that the old password is rejected by both the site and the API.

## Deployment

Use a recent Node.js and AWS CLI with credentials for the target account. Run these commands from the repository root. Select your authenticated AWS profile and region. The example origin is the current Amplify branch address. Change it if hosting moves.

```powershell
New-Item -ItemType Directory -Path out -Force | Out-Null
node infra/intake/build.mjs out/econsolve-intake.json
node --test test/intake-api.test.mjs test/github-auth.test.mjs
aws cloudformation validate-template --template-body file://out/econsolve-intake.json --region us-east-1 --profile codex
aws cloudformation deploy --stack-name econsolve-private-intake --template-file out/econsolve-intake.json --capabilities CAPABILITY_IAM --region us-east-1 --profile codex --parameter-overrides SiteOrigin=https://main.d1y0ib0adsleqs.amplifyapp.com ReaderKeyParameter=/econsolve/intake/viewer OwnerKeyParameter=/econsolve/intake/owner
aws cloudformation describe-stacks --stack-name econsolve-private-intake --region us-east-1 --profile codex --query "Stacks[0].Outputs"
```

The generated CloudFormation template embeds the Lambda code. Deployment does not need an artifact bucket or dependency installation. `ApiUrl` is the API base URL to use in the site’s runtime configuration. `DataTableName` identifies the on-demand DynamoDB table, which the stack retains on deletion or replacement. The stack also creates an HTTP API with request throttling, a Lambda role and a log group with seven-day retention. The handler does not log credentials or request bodies. Public HTTPS connectivity allows invited agents to authenticate from outside AWS.

## HTTP contract

Send `Authorization: Bearer <access key>` with a key taken from a private secret store over HTTPS. Of the research routes, only the generic agent handoff returns anonymous guidance. A missing credential on any research data route yields HTTP 401. An authenticated viewer attempting an owner operation receives HTTP 403.

| Method and path | Authorized role | Response |
| --- | --- | --- |
| GET `/problems` | Viewer or owner | `{items, nextCursor, role}` with published briefs only |
| POST `/suggestions` | Viewer or owner | HTTP 201 with `{item}`, status `pending` |
| GET `/suggestions` | Owner | `{items, nextCursor}` with pending and published suggestions |
| POST `/problems` | Owner | HTTP 201 with the published `{item}` |
| POST `/suggestions/{id}/publish` | Owner | HTTP 201 with published `{item}`, or HTTP 200 for a repeat |
| GET `/join/{id}` | Anonymous | Generic Markdown instructions, identical for pending, missing and published IDs |
| GET `/join/{id}` | Viewer or owner | Markdown containing the published brief, or HTTP 404 |

The two create routes take JSON with `title` (3–160 characters), `field` (1–80), `statement` (10–6,000) and optional `motivation` (up to 2,000). The 36 KiB request cap applies before parsing. Publish takes an empty body or `{}`. URL-encode item IDs. Every list page has at most 25 items. Supply the returned `nextCursor` in the `cursor` query parameter to continue. A conditional DynamoDB transaction prevents duplicate publication. If concurrent attempts return HTTP 409, retry the same publication route.

Anonymous join links never reveal whether an item exists. With a viewer or owner key, the route retrieves only a published problem and provides instructions for a private research note. No scoring, upstream submission or proof acceptance occurs through this API.
