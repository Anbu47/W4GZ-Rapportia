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
psy = load("psyche.json")
chars = load("characters.json")

errors, warns = [], []
TONES = {t["id"] for t in world["tones"]}
TRAITS = {t["id"] for t in world["traits"]}
WEATHER = {w["id"] for w in world["weather"]}
TIME = {t["id"] for t in world["time"]}
LOCS = {l["id"] for l in world["locations"]}
HOBBIES = {h["id"] for h in catalog["hobbies"]}
ITEMS = {i["id"] for i in catalog["items"]}
ids_of = lambda k: {o["id"] for o in psy[k]["options"]}
ATT, DEF, NEED, VAL, LOVE = ids_of("attachment"), ids_of("defenses"), ids_of("needs"), ids_of("values"), ids_of("love_languages")
DIMS = {d["id"] for d in psy["big_five"]["dims"]}
for grp in ("attachment", "defenses", "needs", "love_languages", "chronotypes", "rewards"):
    for o in psy[grp]["options"]:
        for t in o.get("tags", []):
            if t not in TRAITS: errors.append(f"psyche {o['id']}: tag lạ {t}")
        for t in o.get("tone", {}):
            if t not in TONES: errors.append(f"psyche {o['id']}: tone lạ {t}")
for e in psy["big_five"]["effects"]:
    for t in e.get("tags", []):
        if t not in TRAITS: errors.append(f"big5 effect: tag lạ {t}")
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
    if n < 40: warns.append(f"{v['id']}: {n} câu (tối thiểu 40)")

# Player lines
PL = world.get("player_lines", {})
for t in TONES:
    if not (PL.get(t, {}).get("early") and PL.get(t, {}).get("close")): errors.append(f"player_lines thiếu {t}")

# Nhân vật mẫu
VOICE_IDS = {v["id"] for v in voices["voices"]}
WOUND_IDS = {w["id"] for w in wounds["core_wounds"]}
for c in chars["characters"]:
    chk = [("voice", VOICE_IDS), ("wound", WOUND_IDS), ("defense", DEF), ("need", NEED), ("love", LOVE)]
    att = c["attachment"] if isinstance(c["attachment"], list) else [c["attachment"]]
    if not att: errors.append(f"{c['id']}: cần ít nhất một kiểu gắn bó")
    for a in att:
        if a not in ATT: errors.append(f"{c['id']}: kiểu gắn bó lạ {a}")
    for k, pool in chk:
        if c[k] not in pool: errors.append(f"{c['id']}: {k} lạ {c[k]}")
    if c.get("gender") not in ("m", "f", "n"): errors.append(f"{c['id']}: gender phải là m, f hoặc n")
    if not c.get("observe"): errors.append(f"{c['id']}: thiếu observe (chi tiết quan sát được)")
    if set(c.get("looks", {})) != {"m", "f", "n"}: errors.append(f"{c['id']}: looks cần đủ m, f, n")
    if c.get("love_style") not in {o["id"] for o in psy["love_styles"]["options"]}: errors.append(f"{c['id']}: love_style lạ")
    if c.get("bond_limit") not in {o["id"] for o in psy["bond_limits"]["options"]}: errors.append(f"{c['id']}: bond_limit lạ")
    for v in c["values"]:
        if v not in VAL: errors.append(f"{c['id']}: giá trị lạ {v}")
    for h in c["hobbies"] + c["disliked_hobbies"]:
        if h not in HOBBIES: errors.append(f"{c['id']}: sở thích lạ {h}")
    for i in c["loved_items"] + c["hated_items"]:
        if i not in ITEMS: errors.append(f"{c['id']}: vật phẩm lạ {i}")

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
                      ("traits_any", TRAITS), ("traits_all", TRAITS), ("hobby_any", HOBBIES),
                      ("attachment_any", ATT), ("defense_any", DEF), ("need_any", NEED),
                      ("values_any", VAL), ("love_any", LOVE), ("big5_min", DIMS), ("big5_max", DIMS)):
        for x in r.get(key, []):
            if x not in pool: errors.append(f"{s['id']}: {key} lạ {x}")
    for t in s["text"]: check_text(s["id"], t)
    if sum(1 for c in s["choices"] if c.get("correct")) != 1: errors.append(f"{s['id']}: cần đúng 1 câu trả lời đúng")
    if s.get("theory") not in world.get("theories", {}): errors.append(f"{s['id']}: thiếu hoặc sai lý thuyết")
    if not s.get("why"): errors.append(f"{s['id']}: thiếu lời giải thích")
    else: check_text(s["id"], s["why"])
    cor = [c for c in s["choices"] if c.get("correct")]
    if cor and any(c["intimacy"] >= cor[0]["intimacy"] for c in s["choices"] if not c.get("correct")): errors.append(f"{s['id']}: câu đúng phải nhiều điểm nhất")
    for c in s["choices"]:
        if c["tone"] not in TONES: errors.append(f"{s['id']}: tone lạ {c['tone']}")
        check_text(s["id"], c["label"]); check_text(s["id"], c["reply"])

ids = set()
for w in wounds["core_wounds"]:
    for d in w.get("suggested_defenses", []):
        if d not in DEF: errors.append(f"{w['id']}: phòng vệ lạ {d}")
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
