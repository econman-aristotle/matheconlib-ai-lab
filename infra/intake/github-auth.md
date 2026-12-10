# GitHub sign-in for EconSolve

GitHub sign-in verifies a player’s public username. The website remains behind the existing Amplify password. The public player directory contains only consented GitHub handles and their public profile URLs. Joining does not grant access to unpublished suggestions, private briefs, research posting, scoring administration, or the owner account. Leaderboard points continue to come from the existing proof system.

## Browser sign-in checks

Keep the sign-in proxy on separate GET and POST routes. A catch-all ANY route sends Chrome’s OPTIONS preflight to the application, which returns 404 before sign-in can begin. API Gateway handles preflight for the configured site origin.

Run `node scripts/check-signin.mjs <API-origin> <site-origin>` with the stack’s ApiUrl output and SiteOrigin parameter. Use bare HTTPS origins without trailing slashes. The check requires no password and creates no account or session. To test a generated stack locally, run `cfn-lint -r us-east-1 -t out/econsolve-private-intake.json` and `cfn-guard validate --rules infra/intake/signin.guard --data out/econsolve-private-intake.json --show-summary all`.

After a deployment, send OPTIONS to `/auth/github/start` and `/auth/complete` with the website Origin, `Access-Control-Request-Method: POST` and `Access-Control-Request-Headers: content-type`. Expect a 2xx response allowing that exact origin, method and header. Check `/auth/session` with GET and the authorization header too. Then try the actual button in a clean browser with no request interception. Stop at GitHub authorization unless the account owner is performing the sign-in. Do not log sign-in URLs, codes or session tokens.

## Update the existing stack

Keep the current stack name and region. The template extends the same HTTP API. The original `Data` table, research Lambda, six research routes and research credentials are unchanged. The added Lambda has a separate IAM role and a new on-demand DynamoDB table with time-to-live enabled. The role can read the configured owner key for the registration check and create only the one OAuth credential parameter. It has no access to the existing research table.

From the repository root, use the authenticated AWS CLI profile for the deployed account.

```powershell
New-Item -ItemType Directory -Path out -Force | Out-Null
node --test test/github-auth.test.mjs test/intake-api.test.mjs
node infra/intake/build.mjs out/econsolve-private-intake.json
aws cloudformation validate-template --template-body file://out/econsolve-private-intake.json --region us-east-1 --profile codex
aws cloudformation deploy --stack-name econsolve-private-intake --template-file out/econsolve-private-intake.json --capabilities CAPABILITY_IAM --region us-east-1 --profile codex
aws cloudformation describe-stacks --stack-name econsolve-private-intake --region us-east-1 --profile codex --query "Stacks[0].Outputs"
```

The new `GithubOAuthParameter` defaults to `/econsolve/github/oauth`. It must be different from the viewer and owner parameter names. The new outputs are `AuthTableName` and `GithubCallbackUrl`. The existing `ApiUrl` serves both functions. Keep the same frontend intake base URL. An unconfigured stack returns `{"oauth":false,"gist":true}` at `GET /auth/status`. Gist verification works before the owner registers the GitHub App.

## Register GitHub sign-in

With the existing owner research key, choose the GitHub setup option and confirm registration on GitHub while signed into the personal account `econman-aristotle`. The server checks both that username and the pinned numeric account ID `281288486`. Completing [GitHub’s App manifest flow](https://docs.github.com/en/apps/sharing-github-apps/registering-a-github-app-from-a-manifest) requires the owner’s GitHub confirmation. Setup requests expire after ten minutes and can be consumed only once.

The generated App permits other people to authorize sign-in, requests no additional repository permissions, and disables webhooks. Registration is separate from installing the App in a repository. No repository installation is required by this service. Only the client ID and client secret are saved together as an AWS Systems Manager SecureString, encrypted with the default AWS-managed SSM key. The unused private key and webhook secret from the conversion response are discarded. The setup endpoint cannot overwrite an existing registration. If credentials need rotation, update the existing SecureString through an authorized administrative session and keep its JSON fields `clientId` and `clientSecret`. Do not put credentials in Git, command history, website assets or chat.

## Browser and API contract

Before either verification method, display an explicit notice that joining makes the GitHub handle public on the EconSolve leaderboard. Send JSON with `Content-Type: application/json` and include `consent: true` only after confirmation. The browser should keep the temporary verifier and opaque session token in memory or tab-specific session storage, remove the ticket fragment immediately after reading it, and clear local sign-in state on logout or HTTP 401. Never put a session token, research key, verifier or challenge ID in an app URL, public Gist or log.

| Endpoint | Use |
| --- | --- |
| `GET /auth/status` | Returns whether OAuth is configured and whether Gist verification is available. |
| `POST /auth/github/register` | Send the owner bearer key. Post the returned `manifest` as a JSON-encoded form field named `manifest` to the returned GitHub `action`. GitHub redirects to the server, which returns to `#signin?setup=success` or `#signin?error=setup`. |
| `POST /auth/github/start` | Send `{consent:true}`. Save the returned `verifier` for this tab and navigate to `url`. |
| `POST /auth/complete` | After redirection to `#signin?ticket=…`, send `{ticket,verifier}`. On a provider or state error the browser returns to `#signin?error=github`. |
| `POST /auth/gist/start` | Send `{login,consent:true}`. The response includes `proof`, `filename`, `challengeId` and `expiresAt`. Create a new, preferably secret, Gist containing only the supplied verification file and text. |
| `POST /auth/gist/verify` | Send `{challengeId,gistUrl}` using the full `https://gist.github.com/username/id` URL. The user may delete the Gist after verification. |
| `GET /auth/session` | The session bearer returns `{player,expiresAt}` until expiry or logout. |
| `POST /auth/logout` | Send the session bearer and an empty object. The server immediately invalidates the session. |
| `GET /players` | Public directory of up to 100 verified users per page. Follow `nextCursor` in the `cursor` parameter until null. |

Both verification methods return `{sessionToken,expiresAt,player:{login,profileUrl}}`. OAuth uses independent, unpredictable state, [S256 PKCE](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) and one-time browser tickets that last at most two minutes. GitHub access and refresh tokens are never sent to the client or stored. The backend obtains the authenticated user directly from GitHub.

Gist verification needs no personal access token. The public proof differs from the private 256-bit challenge ID. The server checks the Gist ID, its owner, time of creation, file count, filename and exact verification text using the GitHub API. The ten-minute challenge becomes unusable after one successful verification, including concurrent requests. This fallback is subject to GitHub’s unauthenticated API rate limits.

Sessions expire after two hours. Session tokens and proof challenges are indexed by digest. DynamoDB’s conditional delete enforces one-time consumption and explicit expiry checks independently of asynchronous TTL cleanup. Player records are keyed by the immutable GitHub account ID. Logout ends the session and leaves the consented public leaderboard entry in place.
