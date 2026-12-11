/* Rapportia engine: ghép câu thoại theo khẩu khí + kích hoạt Storylet theo điều kiện.
 * Không phụ thuộc giao diện: chạy được trong trình duyệt (window.Rapportia) và Node (module.exports).
 *
 * character = { name, voice, traits[], hobbies[], loved_items[], hated_items[], disliked_hobbies[], wound }
 * state     = { player, intimacy, weather, time, location, done:{}, chain:{}, seen:{}, log:[] }
 */
(function (root) {
  function create(data) {
    const { world, voices, catalog, wounds, storylets } = data;
    const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
    const VOICES = byId(voices.voices);
    const ITEMS = byId(catalog.items);
    const HOBBIES = byId(catalog.hobbies);
    const TRAITS = byId(world.traits);
    const LABEL = {
      weather: byId(world.weather), time: byId(world.time), location: byId(world.locations),
    };
    const WOUNDS = byId(wounds.core_wounds);
    const CHAIN = [];
    for (const w of wounds.core_wounds) for (const s of w.storylets) CHAIN.push({ ...s, chain: w.id });
    const AMBIENT = storylets.storylets.map((s) => ({ ...s, chain: null }));

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const cap = (s) => s.replace(/^([\s"“(.…]*)(\p{L})/u, (m, a, b) => a + b.toUpperCase());

    function tierOf(intimacy) {
      return world.intimacy_tiers.find((t) => intimacy >= t.min && intimacy <= t.max).id;
    }

    function fill(text, ch, st, extra = {}) {
      const v = VOICES[ch.voice];
      const hobby = HOBBIES[extra.hobby || ch.hobbies[0]];
      const fav = ITEMS[ch.loved_items[0]];
      const map = {
        "{player}": st.player || "Cậu",
        "{name}": ch.name || "Nhân vật",
        "{self}": v.pronouns.self, "{Self}": cap(v.pronouns.self),
        "{you}": v.pronouns.you, "{You}": cap(v.pronouns.you),
        "{item}": extra.item ? ITEMS[extra.item].name : (fav ? fav.name : "món quà"),
        "{hobby}": hobby ? hobby.name : "sở thích riêng",
        "{fav_item}": fav ? fav.name : "món quà",
      };
      let out = text;
      if (out.includes("{date_scene}")) out = out.replace("{date_scene}", hobby ? hobby.date_scene : "");
      out = out.replace(/\{[A-Za-z_]+\}/g, (k) => (k in map ? map[k] : k));
      // Viết hoa chữ đầu chuỗi và sau dấu . ! ? (không viết hoa sau dấu "..." vì đó là ngắt quãng giữa câu).
      out = cap(out).replace(/((?<![.…])[.!?]\s+["“]?)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
      return out;
    }

    function giftReaction(ch, itemId) {
      const it = ITEMS[itemId];
      if (ch.hated_items.includes(itemId)) return "hate";
      if (ch.loved_items.includes(itemId)) return "love";
      if (it.hobbies.some((h) => ch.disliked_hobbies.includes(h))) return "dislike";
      if (it.hobbies.some((h) => ch.hobbies.includes(h))) return "like";
      return "neutral";
    }

    const clamp = (n) => Math.max(0, Math.min(100, n));

    const actions = {
      greet(ch, st) {
        const L = VOICES[ch.voice].lines.greeting[tierOf(st.intimacy)];
        return { line: fill(pick(L), ch, st), delta: 1 };
      },
      talk(ch, st, tone) {
        const v = VOICES[ch.voice];
        const L = v.lines.tone[tone][st.intimacy >= 50 ? "close" : "early"];
        return { line: fill(pick(L), ch, st), delta: v.tone_affinity[tone] };
      },
      gift(ch, st, itemId) {
        const r = giftReaction(ch, itemId);
        const L = VOICES[ch.voice].lines.gift[r];
        return { line: fill(pick(L), ch, st, { item: itemId }), delta: world.gift_effects[r], reaction: r };
      },
      hobby(ch, st) {
        const h = pick(ch.hobbies.length ? ch.hobbies : [null]);
        return { line: fill(pick(VOICES[ch.voice].lines.hobby_talk), ch, st, { hobby: h }), delta: 2 };
      },
      farewell(ch, st) {
        return { line: fill(pick(VOICES[ch.voice].lines.farewell), ch, st), delta: 0 };
      },
    };

    // Từng điều kiện của ổ khóa -> [{label, ok}]
    function explain(s, ch, st) {
      const r = s.requires || {};
      const out = [];
      const names = (ids, dict) => ids.map((x) => (dict[x] ? dict[x].label || dict[x].name : x)).join(" / ");
      if (s.chain) {
        out.push({ label: `Vết xước: ${WOUNDS[s.chain].label}`, ok: ch.wound === s.chain });
        const prev = s.stage - 1;
        if (prev > 0) out.push({ label: `Đã xong cảnh ${prev} của chuỗi`, ok: (st.chain[s.chain] || 0) >= prev });
      }
      if (r.intimacy_min != null) out.push({ label: `Thân mật ≥ ${r.intimacy_min}`, ok: st.intimacy >= r.intimacy_min });
      if (r.intimacy_max != null) out.push({ label: `Thân mật ≤ ${r.intimacy_max}`, ok: st.intimacy <= r.intimacy_max });
      if (r.weather) out.push({ label: `Thời tiết: ${names(r.weather, LABEL.weather)}`, ok: r.weather.includes(st.weather) });
      if (r.time) out.push({ label: `Thời điểm: ${names(r.time, LABEL.time)}`, ok: r.time.includes(st.time) });
      if (r.location) out.push({ label: `Địa điểm: ${names(r.location, LABEL.location)}`, ok: r.location.includes(st.location) });
      if (r.traits_any) out.push({ label: `Tag: ${names(r.traits_any, TRAITS)}`, ok: r.traits_any.some((t) => ch.traits.includes(t)) });
      if (r.traits_all) out.push({ label: `Đủ tag: ${names(r.traits_all, TRAITS)}`, ok: r.traits_all.every((t) => ch.traits.includes(t)) });
      if (r.hobby_any) out.push({ label: `Sở thích: ${names(r.hobby_any, HOBBIES)}`, ok: r.hobby_any.some((h) => ch.hobbies.includes(h)) });
      return out;
    }

    const isDone = (s, st) => {
      if (s.chain) return (st.chain[s.chain] || 0) >= s.stage;
      if (s.once !== false) return !!st.done[s.id];
      const log = st.log || [], last = log.lastIndexOf(s.id);
      return last >= 0 && log.length - 1 - last < (s.cooldown || 0); // đang trong thời gian chờ
    };
    // Mảnh lặp lại xoay vòng qua các sở thích của nhân vật.
    const extraFor = (s, ch, st) => (ch.hobbies.length ? { hobby: ch.hobbies[((st.seen || {})[s.id] || 0) % ch.hobbies.length] } : {});

    // Danh sách Storylet đang mở khóa, đã lọc biến thể (mỗi chuỗi chỉ lấy biến thể ưu tiên cao nhất của cảnh kế tiếp).
    function eligible(ch, st) {
      const ok = (s) => !isDone(s, st) && explain(s, ch, st).every((c) => c.ok);
      const chainNext = CHAIN.filter((s) => s.chain === ch.wound && s.stage === (st.chain[s.chain] || 0) + 1 && ok(s))
        .sort((a, b) => b.priority - a.priority).slice(0, 1);
      const amb = AMBIENT.filter(ok);
      return [...chainNext, ...amb].sort((a, b) => (b.chain ? 100 : 0) + b.priority - ((a.chain ? 100 : 0) + a.priority));
    }

    // Toàn bộ kho kèm trạng thái khóa, dùng để soi xem vì sao mảnh nào chưa mở.
    function overview(ch, st) {
      return [...CHAIN.filter((s) => s.chain === ch.wound), ...AMBIENT].map((s) => ({
        s, conds: explain(s, ch, st), done: isDone(s, st),
      }));
    }

    function choose(ch, st, s, choiceIdx) {
      const c = s.choices[choiceIdx];
      st.intimacy = clamp(st.intimacy + (c.intimacy || 0));
      const complete = c.complete !== false;
      const reply = fill(c.reply, ch, st, extraFor(s, ch, st));
      st.seen = st.seen || {}; st.log = st.log || [];
      st.seen[s.id] = (st.seen[s.id] || 0) + 1; st.log.push(s.id);
      if (complete) {
        if (s.chain) st.chain[s.chain] = s.stage;
        else st.done[s.id] = true;
      }
      return { reply, delta: c.intimacy || 0, complete };
    }

    function render(s, ch, st) {
      return {
        title: s.title,
        chain: s.chain ? WOUNDS[s.chain].label : null,
        stage: s.stage || null,
        variant: s.variant || null,
        text: s.text.map((t) => fill(t, ch, st, extraFor(s, ch, st))),
        choices: s.choices.map((c) => ({ tone: c.tone, label: fill(c.label, ch, st, extraFor(s, ch, st)) })),
      };
    }

    function act(name, ch, st, arg) {
      const r = actions[name](ch, st, arg);
      st.intimacy = clamp(st.intimacy + r.delta);
      return r;
    }

    return { data, VOICES, ITEMS, HOBBIES, WOUNDS, tierOf, fill, giftReaction, act, eligible, overview, explain, choose, render };
  }

  const api = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Rapportia = api;
})(typeof window !== "undefined" ? window : globalThis);
