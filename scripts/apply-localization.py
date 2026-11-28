#!/usr/bin/env python3
import json
import re
from pathlib import Path

root = Path(".runtime/nitro-docker/nitro/nitro-assets/gamedata")
overlay = json.loads(Path("localization/pt-BR.json").read_text(encoding="utf-8"))
specific = json.loads(Path("localization/pt-BR-by-file.json").read_text(encoding="utf-8"))
target = Path("cms/localization")
target.mkdir(parents=True, exist_ok=True)
originals = {name: json.loads((root / name).read_text(encoding="utf-8-sig"))
             for name in ("ExternalTexts.json", "UITexts.json")}
tokens = lambda value: sorted(re.findall(r"%[A-Za-z0-9_]+%", value))
unknown = set(overlay) - set().union(*(data.keys() for data in originals.values()))
if unknown:
    raise SystemExit("Unknown translation keys: " + ", ".join(sorted(unknown)))
prepared = {}
for name, data in originals.items():
    local = {**overlay, **specific.get(name, {})}
    if set(specific.get(name, {})) - data.keys():
        raise SystemExit("Unknown file-specific keys: " + name)
    count = 0
    for key in data.keys() & local.keys():
        if not isinstance(data[key], str) or tokens(data[key]) != tokens(local[key]):
            raise SystemExit("Invalid interpolation: " + key)
        data[key] = local[key]
        count += 1
    prepared[name] = (data, count)
for name, (data, count) in prepared.items():
    path = target / name
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(path)
    print(f"{name}: {count} translated keys / {len(data)}")
