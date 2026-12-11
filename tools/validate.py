#!/usr/bin/env python3
"""Kiểm tra dữ liệu Rapportia: ID khớp nhau, đủ số câu, placeholder hợp lệ.
Chạy: python3 tools/validate.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "data"
load = lambda n: json.loads((ROOT / n).read_text(encoding="utf-8"))

world, voices, catalog = load("world.json"), load("voices.json"), load("catalog.json")
wounds, amb = load("core_wounds.json"), load("storylets.json")

errors, warns = [], []
TONES = {t["id"] for t in world["tones"]}
TRAITS = {t["id"] for t in world["traits"]}
WEATHER = {w["id"] for w in world["weather"]}
TIME = {t["id"] for t in world["time"]}
LOCS = {l["id"] for l in world["locations"]}
HOBBIES = {h["id"] for h in catalog["hobbies"]}
ITEMS = {i["id"] for i in catalog["items"]}
PH = set(world["placeholders"]) | {"{date_scene}"}
ph_re = re.compile(r"\{[A-Za-z_]+\}")

def check_text(where, s):
    for p in ph_re.findall(s):
        if p not in PH:
            errors.append(f"{where}: placeholder lạ {p}")

# Voices
for v in voices["voices"]:
    L, n = v["lines"], 0
    for tier in ("low", "mid", "high"):
        for s in L["greeting"][tier]: check_text(v["id"], s); n += 1
    for k in ("love", "like", "neutral", "dislike", "hate"):
        for s in L["gift"][k]: check_text(v["id"], s); n += 1
    if set(L["tone"]) != TONES: errors.append(f"{v['id']}: thiếu/thừa Tone")
    for t in L["tone"].values():
        for s in t["early"] + t["close"]: check_text(v["id"], s); n += 1
    for s in L["hobby_talk"] + L["farewell"]: check_text(v["id"], s); n += 1
    if set(v["tone_affinity"]) != TONES: errors.append(f"{v['id']}: tone_affinity thiếu Tone")
    print(f"  {v['id']:<11} {v['name']:<10} {n} câu")
    if not 40 <= n <= 50: warns.append(f"{v['id']}: {n} câu (mục tiêu 40–50)")

# Player lines
PL = world.get("player_lines", {})
for t in TONES:
    if not (PL.get(t, {}).get("early") and PL.get(t, {}).get("close")): errors.append(f"player_lines thiếu {t}")

# Catalog
for h in catalog["hobbies"]:
    if h["date_spot"] not in LOCS: errors.append(f"{h['id']}: date_spot lạ")
    check_text(h["id"], h["date_scene"])
for i in catalog["items"]:
    for h in i["hobbies"]:
        if h not in HOBBIES: errors.append(f"{i['id']}: hobby lạ {h}")

def check_storylet(s, ids):
    if s["id"] in ids: errors.append(f"Trùng ID {s['id']}")
    ids.add(s["id"])
    r = s.get("requires", {})
    for key, pool in (("weather", WEATHER), ("time", TIME), ("location", LOCS),
                      ("traits_any", TRAITS), ("traits_all", TRAITS), ("hobby_any", HOBBIES)):
        for x in r.get(key, []):
            if x not in pool: errors.append(f"{s['id']}: {key} lạ {x}")
    for t in s["text"]: check_text(s["id"], t)
    for c in s["choices"]:
        if c["tone"] not in TONES: errors.append(f"{s['id']}: tone lạ {c['tone']}")
        check_text(s["id"], c["label"]); check_text(s["id"], c["reply"])

ids = set()
for w in wounds["core_wounds"]:
    stages = sorted({s["stage"] for s in w["storylets"]})
    if stages != [1, 2, 3, 4]: errors.append(f"{w['id']}: stage {stages}")
    for s in w["storylets"]: check_storylet(s, ids)
    print(f"  {w['id']:<17} {w['label']:<26} {len(w['storylets'])} cảnh (gồm biến thể)")
for s in amb["storylets"]: check_storylet(s, ids)

print(f"\nKhẩu khí: {len(voices['voices'])} | Sở thích: {len(HOBBIES)} | Vật phẩm: {len(ITEMS)} | "
      f"Core Wound: {len(wounds['core_wounds'])} | Storylet thường: {len(amb['storylets'])}")
for w in warns: print("CẢNH BÁO:", w)
for e in errors: print("LỖI:", e)
sys.exit(1 if errors else 0)
