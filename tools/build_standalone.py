#!/usr/bin/env python3
"""Đóng gói thành file HTML độc lập (mở trực tiếp, không cần server):
  dist/rapportia-playtest.html  <- index.html (bàn thiết kế)
  dist/rapportia-play.html      <- play.html (trang chơi)
  dist/rapportia-editor.html    <- editor.html (biên tập nhân vật)
Chạy: python3 tools/build_standalone.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
files = {"world": "world.json", "voices": "voices.json", "catalog": "catalog.json",
         "wounds": "core_wounds.json", "storylets": "storylets.json", "psyche": "psyche.json",
         "characters": "characters.json"}
data = {k: json.loads((ROOT / "data" / f).read_text(encoding="utf-8")) for k, f in files.items()}
blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")

def inline(src, out):
    html = (ROOT / src).read_text(encoding="utf-8")
    html = html.replace('<script src="engine.js"></script>',
                        f"<script>window.RAPPORTIA_DATA = {blob};</script>\n<script>\n{(ROOT / 'engine.js').read_text(encoding='utf-8')}\n</script>")
    html = html.replace('<script src="impact.js"></script>', f"<script>\n{(ROOT / 'impact.js').read_text(encoding='utf-8')}\n</script>")
    html = html.replace('<script src="art.js"></script>', f"<script>\n{(ROOT / 'art.js').read_text(encoding='utf-8')}\n</script>")
    html = html.replace('href="play.html"', 'href="rapportia-play.html"').replace('href="editor.html"', 'href="rapportia-editor.html"')
    o = ROOT / "dist" / out
    o.parent.mkdir(exist_ok=True)
    o.write_text(html, encoding="utf-8")
    print(f"Đã tạo {o.relative_to(ROOT)} ({o.stat().st_size // 1024} KB)")

inline("index.html", "rapportia-playtest.html")
inline("play.html", "rapportia-play.html")
inline("editor.html", "rapportia-editor.html")
