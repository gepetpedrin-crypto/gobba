#!/usr/bin/env python3
"""Inventory the actual Nitro locale files without modifying the runtime."""
import json
from pathlib import Path

root = Path(".runtime/nitro-docker/nitro/nitro-assets/gamedata")
for name in ("ExternalTexts.json", "UITexts.json", "FurnitureData.json", "ProductData.json"):
    path = root / name
    if not path.is_file():
        print(f"{name}: NOT FOUND ({path})")
        continue
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    print(f"\n{name}: {path.stat().st_size:,} bytes; {type(data).__name__}")
    if isinstance(data, dict):
        print(f"Top-level keys: {len(data)}")
        if name in ("ExternalTexts.json", "UITexts.json"):
            for key, value in list(data.items())[:25]:
                print(f"  {key}: {str(value)[:180]}")
        else:
            for key, value in list(data.items())[:8]:
                print(f"  {key}: {type(value).__name__}, {len(value) if isinstance(value, (dict, list)) else '-'} entries")
                if isinstance(value, list) and value:
                    print("  sample:", json.dumps(value[0], ensure_ascii=False)[:600])
                elif isinstance(value, dict):
                    for child, items in list(value.items())[:4]:
                        print(f"    {child}: {type(items).__name__}, {len(items) if isinstance(items,(dict,list)) else '-'} entries")
                        if isinstance(items, list) and items:
                            print("    sample:", json.dumps(items[0], ensure_ascii=False)[:600])
    elif isinstance(data, list):
        print(f"Entries: {len(data)}")
        if data:
            print(json.dumps(data[0], ensure_ascii=False)[:600])
