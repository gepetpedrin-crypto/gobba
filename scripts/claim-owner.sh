#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
read -r -s -p 'Crie uma senha para Systemaccount (mínimo 12 caracteres): ' password
echo
read -r -s -p 'Repita a senha: ' confirm
echo
if [[ "$password" != "$confirm" ]]; then echo 'Senhas diferentes.' >&2; exit 1; fi
printf '%s' "$password" | docker compose -f .runtime/nitro-docker/docker-compose.yaml exec -T gobba-portal node claim-owner.mjs
unset password confirm
