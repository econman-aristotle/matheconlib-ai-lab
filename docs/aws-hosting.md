# Release EconSolve to AWS

[EconSolve](https://main.d1y0ib0adsleqs.amplifyapp.com/) runs on the `main` branch of the **EconSolve** Amplify Hosting app in `us-east-1`. Anyone can browse the public catalogue and Census Atlas without signing in. The [independent public GitHub repository](https://github.com/econman-aristotle/matheconlib-ai-lab) hosts its source code, formal Lean targets and proof ledger. The private suggestion queue and owner-posted problems stay in AWS.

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

## Publish and verify the public site

1. Confirm that password protection is off for both the Amplify app and its production branch. Only the private research API needs viewer and owner keys. See the [research access instructions](private-access.md).
2. Upload the verified ZIP to the existing `main` branch. Record the deployment ID, commit ID and ZIP digest. For a rollback, use a previously verified public build and check the access controls again.
3. In a fresh browser, verify that the homepage and `/problems.json` return HTTP 200. Check that anonymous requests to the separate intake API at `/problems` and `/suggestions` return HTTP 401 or 403. Test private briefs with the viewer key and publishing with the owner key.
4. Check that each public formal target links to a specific raw GitHub agent guide. The public [general instructions](https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/AGENT.md) are available to everyone. Private briefs, submissions and credentials do not belong in this repository or its issues.

The GitHub Pages workflow deploys a generic redirect from the old address. Its only published file is `index.html` and it forwards the original URL fragment to AWS. The application build is uploaded only to the production Amplify branch.

## Releases with the Census Atlas

For an Atlas release, first build the data archive described in [Census Atlas data and coverage](census-data.md). Run `npm test` and `npm run build:aws`. Use `scripts/package-atlas.py` in place of the basic ZIP command above. It checks the static asset list, verifies the county partitions and includes the national GIS and survey downloads. Supply the three public `ApiUrl` stack outputs. They contain no access keys.

~~~sh
python scripts/package-atlas.py --site out/aws/site --archive out/census/atlas-data --destination out/aws/econsolve-atlas.zip --intake INTAKE_API_URL --census CENSUS_API_URL --bulk BULK_API_URL
~~~

The stack names are `econsolve-private-intake`, `econsolve-census`, and `econsolve-census-bulk`, respectively. Upload this ZIP to the existing production branch. While signed out, check a county GeoJSON file and verify the same county's map, estimates, and CSV export. GitHub does not host the Census archive or the intake database.

For the globe, run `python scripts/collect-globe.py` with the official inputs listed in [globe data](globe-data.md). Run `python scripts/collect-globe.py --verify-only` before packaging. The renderer, license, and initial NASA imagery tiles are bundled, so opening the globe does not require a global imagery token. The pinned MapLibre distribution can be reproduced with `python scripts/vendor-maplibre.py`.
