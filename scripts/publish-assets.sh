#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
compose=(docker compose -f .runtime/nitro-docker/docker-compose.yaml)
base=.runtime/nitro-docker/nitro/nitro-converter/assets
python3 - "$base" <<'PY'
import json, pathlib, sys
root = pathlib.Path(sys.argv[1])
for name in ("ExternalTexts", "FurnitureData", "ProductData", "FigureData", "FigureMap", "EffectMap"):
    file = root / "gamedata" / (name + ".json")
    with file.open() as stream:
        data = json.load(stream)
    if not data:
        raise SystemExit(f"Empty asset: {file}")
    print(f"OK {file.name}")
PY
"${compose[@]}" exec -T nitro bash -c 'rsync -r /app/nitro-converter/assets/ /app/nitro-assets/'
bash scripts/check-assets.sh
