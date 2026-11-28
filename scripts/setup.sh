#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .runtime
base=.runtime/nitro-docker
commit=8915ee29410f0114f734c4f43eb3199856091596
if [[ ! -d "$base/.git" ]]; then
  git clone --no-checkout https://github.com/Holo5/nitro-docker.git "$base"
fi
git -C "$base" checkout --detach "$commit"
git -C "$base" submodule update --init --recursive
python3 scripts/configure.py
docker compose version
echo 'Base preparada. Execute bash scripts/start.sh.'
