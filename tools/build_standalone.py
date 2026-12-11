#!/usr/bin/env python3
"""Gộp index.html + engine.js + data/*.json thành một file HTML duy nhất (mở trực tiếp không cần server).
Chạy: python3 tools/build_standalone.py  ->  dist/rapportia-playtest.html
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
files = {"world": "world.json", "voices": "voices.json", "catalog": "catalog.json",
         "wounds": "core_wounds.json", "storylets": "storylets.json", "psyche": "psyche.json"}
data = {k: json.loads((ROOT / "data" / f).read_text(encoding="utf-8")) for k, f in files.items()}
html = (ROOT / "index.html").read_text(encoding="utf-8")
engine = (ROOT / "engine.js").read_text(encoding="utf-8")
blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
html = html.replace('<script src="engine.js"></script>',
                    f"<script>window.RAPPORTIA_DATA = {blob};</script>\n<script>\n{engine}\n</script>")
out = ROOT / "dist" / "rapportia-playtest.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
print(f"Đã tạo {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB)")
