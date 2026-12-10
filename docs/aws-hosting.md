# Release EconSolve to AWS

[EconSolve](https://main.d1y0ib0adsleqs.amplifyapp.com/) runs on the `main` branch of the **EconSolve** Amplify Hosting app in `us-east-1`. The site requires a password. The [independent public GitHub repository](https://github.com/econman-aristotle/matheconlib-ai-lab) hosts its source code, formal Lean targets and proof ledger. The private suggestion queue and owner-posted problems stay in AWS.

## Build and package

Use Node.js 22 or newer in a checkout of the intended release. From the repository root, run the tests and build the files allowed in the Amplify release.

~~~sh
npm test
npm run build:aws
~~~

The `econsolve-private-intake` CloudFormation stack supplies the data service. Its API URL is safe to include in the browser build. Private records stay in DynamoDB, and the viewer and owner keys stay outside the build. On Windows, run the following in the same checkout using the AWS CLI profile authorized for this account.

~~~powershell
$apiUrl = aws cloudformation describe-stacks --stack-name econsolve-private-intake --region us-east-1 --profile codex --query "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue | [0]" --output text
if ($LASTEXITCODE -ne 0 -or $apiUrl -notmatch '^https://[a-z0-9-]+\.execute-api\.us-east-1\.amazonaws\.com/?$') { throw 'Could not verify the intake API URL.' }
$config = 'export const INTAKE_API_URL = ' + (ConvertTo-Json -InputObject $apiUrl.TrimEnd('/') -Compress) + ';'
[System.IO.File]::WriteAllText((Join-Path (Get-Location) 'out/aws/site/runtime-config.js'), $config, [System.Text.UTF8Encoding]::new($false))
Compress-Archive -Path 'out/aws/site/*' -DestinationPath 'out/aws/econsolve.zip' -Force
Get-FileHash -Algorithm SHA256 'out/aws/econsolve.zip'
~~~

## Publish and verify the private site

1. In Amplify, confirm password protection is enabled on the production branch. The site username is `econsolve`. The shared viewer key is stored in AWS Systems Manager Parameter Store at `/econsolve/intake/viewer`. Keep the separate `/econsolve/intake/owner` key for executive use. See [private access](private-access.md) for sign-in and sharing instructions.
2. Upload `out/aws/econsolve.zip` through manual deployment to the existing protected branch. Keep the deployment ID, commit ID and ZIP digest. If a release fails, redeploy a previously verified private ZIP and leave access controls enabled.
3. In a signed-out session, check the site root and a direct asset such as `/problems.json`. Both should return HTTP 401. After sign-in, open the research desk and test the appropriate viewer and owner controls. A plain API request for `/problems` or `/suggestions` must return no research data. A private problem's agent link may show generic instructions until the agent supplies its own authorized credential.
4. Check that each public formal target links to a specific raw GitHub agent guide. The public [general instructions](https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/AGENT.md) work without the website password. Private briefs, submissions and credentials do not belong in this repository or its issues.

The GitHub Pages workflow deploys a generic redirect from the old address. Its only published file is `index.html` and it forwards the original URL fragment to AWS. The application build is uploaded only to the protected Amplify branch.
