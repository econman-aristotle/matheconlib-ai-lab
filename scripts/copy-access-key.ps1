param(
  [Parameter(Mandatory)][ValidateSet('viewer', 'owner')][string]$Role,
  [string]$Profile = 'codex'
)
$ErrorActionPreference = 'Stop'
$command = Get-Command aws -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty Source
if (-not $command) {
  $command = Join-Path $env:LOCALAPPDATA 'Programs/Amazon/AWSCLIV2/aws.exe'
}
if (-not (Test-Path -LiteralPath $command -PathType Leaf)) { throw 'AWS CLI was not found.' }
$value = & $command ssm get-parameter --name "/econsolve/intake/$Role" --with-decryption --query Parameter.Value --output text --region us-east-1 --profile $Profile --no-cli-pager
if ($LASTEXITCODE -ne 0 -or -not $value) { throw 'Could not retrieve the key. Check your AWS CLI sign-in and Parameter Store permissions.' }
try {
  Set-Clipboard -Value $value
  Write-Output "Copied the EconSolve $Role key. Paste it into the sign-in field."
} finally { Remove-Variable value }
