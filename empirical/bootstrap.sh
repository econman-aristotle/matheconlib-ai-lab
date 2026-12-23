#!/bin/bash
set -euo pipefail
# The role can download this release, never replace it.
stage() {
  printf '{"phase":"%s","updated":"%s"}' "$1" "$(date -u +%FT%TZ)" |
    aws s3 cp - "s3://$BUCKET/state/bootstrap.json" --content-type application/json --only-show-errors
}
trap 'stage "retry at line $LINENO"' ERR
stage packages
dnf -q install -y git tar zstd python3.11 python3.11-pip gcc gcc-c++ make util-linux
python3.11 -m venv .venv
.venv/bin/pip install --disable-pip-version-check boto3==1.45.6
export PATH=/opt/lean/bin:$PATH
stage toolchain
if [ ! -x /opt/lean/bin/lean ]; then
  curl --retry 4 -fLsS https://github.com/leanprover/lean4/releases/download/v4.36.0/lean-4.36.0-linux.tar.zst -o lean.tar.zst
  echo '2b7ab1ed8b92d2e6abfaf41344823b510064dbc9c0260cac73eb496ab2dea6eb  lean.tar.zst' | sha256sum -c -
  mkdir -p /opt/lean
  tar --zstd -xf lean.tar.zst --strip-components=1 -C /opt/lean
fi
lean --version
stage dependencies
export HOME=/opt/econsolve
export XDG_CACHE_HOME=/opt/econsolve/cache
mkdir -p lean/Lab
cd lean
lake exe cache get Mathlib.Probability.Moments.SubGaussian $(awk '/^import / {print $2}' ../Preamble.lean)
lake env printenv LEAN_PATH > ../leanpath
cd ..
chmod -R a+rX lean /opt/lean
export LEAN_PATH="$(cat leanpath)"
stage verification
.venv/bin/python worker.py test
stage ready
