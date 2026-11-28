#!/usr/bin/env python3
import json
import re
from pathlib import Path

root = Path(".runtime/nitro-docker/nitro/nitro-assets/gamedata")
overlay = json.loads(Path("localization/pt-BR.json").read_text(encoding="utf-8"))
specific = json.loads(Path("localization/pt-BR-by-file.json").read_text(encoding="utf-8"))
labels = json.loads(Path("localization/pt-BR-labels.json").read_text(encoding="utf-8"))
prefixes = ("navigator.", "inventory.", "catalog.", "messenger.", "friend.", "friendbar.", "extendedprofile.", "widget.", "memenu.", "achievements.", "generic.", "avatar.", "room.", "toolbar.", "group.", "profile.", "quests.")
target = Path("cms/localization")
target.mkdir(parents=True, exist_ok=True)
originals = {name: json.loads((root / name).read_text(encoding="utf-8-sig"))
             for name in ("ExternalTexts.json", "UITexts.json")}
tokens = lambda value: sorted(re.findall(r"%[A-Za-z0-9_]+%", value))
unknown = set(overlay) - set().union(*(data.keys() for data in originals.values()))
if unknown:
    raise SystemExit("Unknown translation keys: " + ", ".join(sorted(unknown)))
prepared = {}
errors = []
for name, data in originals.items():
    matched = {key: labels[value] for key, value in data.items()
               if key.startswith(prefixes) and isinstance(value, str) and value in labels}
    local = {**matched, **overlay, **specific.get(name, {})}
    if set(specific.get(name, {})) - data.keys():
        errors.append("Unknown file-specific keys: " + name + ": " + ", ".join(sorted(set(specific.get(name, {})) - data.keys())))
    count = 0
    for key in data.keys() & local.keys():
        if not isinstance(data[key], str) or tokens(data[key]) != tokens(local[key]):
            errors.append(f"{name}: invalid interpolation: {key}: {data[key]!r} -> {local[key]!r}")
            continue
        data[key] = local[key]
        count += 1
    prepared[name] = (data, count)
items = json.loads(Path("localization/pt-BR-items.json").read_text(encoding="utf-8"))
for name in ("FurnitureData.json", "ProductData.json"):
    data = json.loads((root / name).read_text(encoding="utf-8-sig"))
    rows = (data["roomitemtypes"]["furnitype"] + data["wallitemtypes"]["furnitype"]
            if name == "FurnitureData.json" else data["productdata"]["product"])
    count = 0
    for row in rows:
        for field in ("name", "description"):
            value = row.get(field)
            if isinstance(value, str) and value in items:
                translated = items[value]
                if tokens(value) != tokens(translated):
                    errors.append(f"{name}: invalid interpolation: {value!r}")
                    continue
                if translated != value:
                    row[field] = translated
                    count += 1
    prepared[name] = (data, count)
    print(f"{name}: {count} translated fields / {len(rows)} items")
if errors:
    raise SystemExit("\n".join(sorted(errors)))
for name, (data, count) in prepared.items():
    path = target / name
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(path)
    if name in originals:
        print(f"{name}: {count} translated keys / {len(data)}")
