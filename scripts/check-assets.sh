#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for file in ExternalTexts UITexts FurnitureData ProductData FigureData FigureMap EffectMap HabboAvatarActions; do
  curl --fail --silent --show-error --max-time 30 "http://127.0.0.1:8000/assets/gamedata/$file.json" | python3 -c 'import json,sys; assert json.load(sys.stdin)'
  echo "OK $file.json"
done
echo 'JSON essenciais disponíveis. Isto não certifica todas as mobílias, figuras ou efeitos.'
