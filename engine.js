/* Rapportia engine: ghép câu thoại theo khẩu khí + kích hoạt Storylet theo điều kiện.
 * Không phụ thuộc giao diện: chạy được trong trình duyệt (window.Rapportia) và Node (module.exports).
 *
 * character = {
 *   name, voice,                                   // cách nói chuyện
 *   big5: { O, C, E, A, N },                       // tính cách, thang 1–5
 *   attachment, wound, defense,                    // kiểu gắn bó trong mối quan hệ (một id hoặc danh sách nhiều id), vết xước, cơ chế phòng vệ
 *   need, values[],                                // động lực nội tại: nhu cầu đang thiếu (SDT) + giá trị sống
 *   love, chronotype, reward, comfort_place,       // cách cảm nhận yêu thương, nhịp sinh học, cách tự thưởng, nơi bình yên
 *   hobbies[], disliked_hobbies[], loved_items[], hated_items[]
 * }
 * Tag tính cách (TAG_*) không chọn tay mà được suy ra từ hồ sơ trên (xem profile()).
 * state     = { player, intimacy, weather, time, location, done:{}, chain:{}, seen:{}, log:[] }
 */
(function (root) {
  function create(data) {
    const { world, voices, catalog, wounds, storylets, psyche } = data;
    const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
    const VOICES = byId(voices.voices);
    const ITEMS = byId(catalog.items);
    const HOBBIES = byId(catalog.hobbies);
    const TRAITS = byId(world.traits);
    const LABEL = {
      weather: byId(world.weather), time: byId(world.time), location: byId(world.locations),
    };
    const WOUNDS = byId(wounds.core_wounds);
    const P = {
      attachment: byId(psyche.attachment.options), defense: byId(psyche.defenses.options),
      need: byId(psyche.needs.options), values: byId(psyche.values.options),
      love: byId(psyche.love_languages.options), chronotype: byId(psyche.chronotypes.options),
      reward: byId(psyche.rewards.options),
    };
    const TONES = world.tones.map((t) => t.id);
    // Kiểu gắn bó có thể là một id hoặc nhiều id (người ta thường mang nét của hơn một kiểu).
    const atts = (ch) => [].concat(ch.attachment || []).map((id) => P.attachment[id]).filter(Boolean);
    const big5Level = (n) => (n <= 2 ? "low" : n >= 4 ? "high" : "mid");

    // Hồ sơ tâm lý -> hiệu ứng cơ học: tag, điểm Tone theo mức thân mật, các khoản thưởng.
    function profile(ch) {
      const tags = new Set(ch.traits || []);
      const tone = {};
      for (const t of TONES) {
        const base = VOICES[ch.voice].tone_affinity[t];
        tone[t] = { early: base, close: base };
      }
      const sources = []; // để giao diện giải thích điểm đến từ đâu
      const apply = (src, eff) => {
        if (!eff) return;
        for (const t of eff.tags || []) tags.add(t);
        for (const [t, [e, c]] of Object.entries(eff.tone || {})) {
          tone[t].early += e; tone[t].close += c;
          sources.push({ src, tone: t, early: e, close: c });
        }
        out.hobby_bonus += eff.hobby_bonus || 0;
        out.storylet_bonus += eff.storylet_bonus || 0;
        out.action_bonus += eff.action_bonus || 0;
        if (eff.gift_multiplier) out.gift_multiplier = eff.gift_multiplier;
      };
      const out = { tags: [], tone, hobby_bonus: 0, storylet_bonus: 0, action_bonus: 0, gift_multiplier: 1, sources };
      const b5 = ch.big5 || { O: 3, C: 3, E: 3, A: 3, N: 3 };
      for (const eff of psyche.big_five.effects) {
        if (Object.entries(eff.when).every(([d, [lo, hi]]) => b5[d] >= lo && b5[d] <= hi)) {
          const dim = Object.keys(eff.when)[0];
          apply(`Big Five: ${psyche.big_five.dims.find((x) => x.id === dim).label} ${b5[dim]}`, eff);
        }
      }
      for (const a of atts(ch)) apply(`Gắn bó: ${a.label}`, a);
      for (const key of ["defense", "need", "love", "chronotype", "reward"]) {
        const o = P[key][ch[key]];
        if (o) apply(o.label, o);
      }
      out.tags = [...tags];
      out.peak_times = (P.chronotype[ch.chronotype] || {}).times || [];
      return out;
    }

    // Nối danh sách kiểu tiếng Việt: "a, b và c".
    const joinVi = (arr, wrap) => (arr.length ? wrap(arr.length > 1 ? arr.slice(0, -1).join(", ") + " và " + arr[arr.length - 1] : arr[0]) : "");

    // Chân dung tâm lý: ghép các phrase thành một đoạn văn.
    function portrait(ch) {
      const n = ch.name || "Nhân vật";
      const b5 = ch.big5 || {};
      const dims = Object.fromEntries(psyche.big_five.dims.map((d) => [d.id, d.phrase[big5Level(b5[d.id] || 3)]]));
      const w = WOUNDS[ch.wound], as = atts(ch), d = P.defense[ch.defense];
      const need = P.need[ch.need], love = P.love[ch.love], chr = P.chronotype[ch.chronotype], rw = P.reward[ch.reward];
      const vals = (ch.values || []).map((v) => P.values[v].phrase);
      const place = ch.comfort_place ? world.locations.find((l) => l.id === ch.comfort_place).label.toLowerCase() : null;
      const hob = ch.hobbies.map((h) => HOBBIES[h].name);
      const parts = [
        `${n} là người ${dims.E}, ${dims.O}. Trong công việc, ${n} ${dims.C}; với người khác thì ${dims.A}. Về cảm xúc, ${n} ${dims.N}.`,
        as.length === 1 ? `Trong các mối quan hệ, ${n} có kiểu ${as[0].phrase}.` : as.length > 1 ? `Trong các mối quan hệ, ${n} mang nét của nhiều kiểu gắn bó: ${as.map((a) => a.phrase).join("; ")}.` : "",
        w ? `Sâu bên trong, ${n} tin rằng: “${w.lie}” Nỗi sợ lớn nhất là ${w.fear.charAt(0).toLowerCase() + w.fear.slice(1, -1)}.` : "",
        d ? `Khi vết xước ấy bị chạm vào, ${n} thường ${d.phrase}.` : "",
        need ? `Điều ${n} đang khao khát nhất là ${need.phrase}.` : "",
        vals.length ? `${n} coi trọng nhất ${vals.join(" cùng ")}.` : "",
        love ? `${n} cảm nhận được yêu thương qua ${love.phrase}.` : "",
        joinVi([chr ? chr.phrase : "", rw ? `tự thưởng cho mình bằng cách ${rw.phrase}` : "", place ? `thấy bình yên nhất ở ${place}` : ""].filter(Boolean), (s) => `${n} ${s}.`),
        joinVi(hob, (s) => `Những lúc rảnh, ${n} dành thời gian cho ${s}.`),
        w ? `Điều có thể chữa lành ${n}: ${w.heal.charAt(0).toLowerCase() + w.heal.slice(1)}` : "",
      ];
      return parts.filter(Boolean);
    }

    // Tiểu sử ngắn cho người chơi (2 câu), giọng tự nhiên như lời giới thiệu.
    function bio(ch) {
      const n = ch.name || "Nhân vật";
      const b5 = ch.big5 || {};
      const ph = (id) => psyche.big_five.dims.find((d) => d.id === id).phrase[big5Level(b5[id] || 3)];
      const d = P.defense[ch.defense], as = atts(ch);
      const first = `${n} ${ph("E")}, ${ph("A")}.`;
      const second = [d ? `khi gặp chuyện khó, ${n} thường ${d.phrase}` : "", ...as.map((a) => a.bio.replace(/\{name\}/g, n))].filter(Boolean).join("; ");
      return [first, second ? second.charAt(0).toUpperCase() + second.slice(1) + "." : ""].filter(Boolean).join(" ");
    }

    // Thưởng theo hoàn cảnh: gặp ở nơi bình yên, đúng khung giờ nhân vật khỏe nhất.
    function situational(ch, st) {
      const pf = profile(ch);
      let n = 0; const why = [];
      if (ch.comfort_place && st.location === ch.comfort_place) { n += 1; why.push("nơi bình yên"); }
      if (pf.peak_times.includes(st.time)) { n += 1; why.push("đúng giờ khỏe nhất"); }
      return { n, why };
    }
    const CHAIN = [];
    for (const w of wounds.core_wounds) for (const s of w.storylets) CHAIN.push({ ...s, chain: w.id });
    const AMBIENT = storylets.storylets.map((s) => ({ ...s, chain: null }));

    // Rút câu kiểu xào bài: mỗi nhóm câu có một "bộ bài" riêng, rút hết mới xào lại,
    // và câu đầu của bộ mới không trùng câu vừa rút. Tránh lặp câu liên tiếp.
    const decks = new Map();
    function draw(key, arr) {
      if (!arr.length) return "";
      let d = decks.get(key);
      if (!d || !d.cards.length) {
        const cards = arr.map((_, i) => i);
        for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
        const last = d ? d.last : -1;
        if (cards.length > 1 && cards[cards.length - 1] === last) [cards[0], cards[cards.length - 1]] = [cards[cards.length - 1], cards[0]];
        d = { cards, last }; decks.set(key, d);
      }
      d.last = d.cards.pop();
      return arr[d.last];
    }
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
        const t = tierOf(st.intimacy);
        const sit = situational(ch, st);
        return { line: fill(draw(`${ch.voice}/greet/${t}`, VOICES[ch.voice].lines.greeting[t]), ch, st), delta: 1 + sit.n, why: sit.why };
      },
      talk(ch, st, tone) {
        const v = VOICES[ch.voice];
        const tier = st.intimacy >= 50 ? "close" : "early";
        const sit = situational(ch, st);
        return { line: fill(draw(`${ch.voice}/${tone}/${tier}`, v.lines.tone[tone][tier]), ch, st), delta: profile(ch).tone[tone][tier] + sit.n, why: sit.why };
      },
      gift(ch, st, itemId) {
        const r = giftReaction(ch, itemId);
        const pf = profile(ch);
        const why = pf.gift_multiplier > 1 ? ["ngôn ngữ yêu thương: quà tặng"] : [];
        return { line: fill(draw(`${ch.voice}/gift/${r}`, VOICES[ch.voice].lines.gift[r]), ch, st, { item: itemId }), delta: world.gift_effects[r] * pf.gift_multiplier, reaction: r, why };
      },
      hobby(ch, st) {
        const h = pick(ch.hobbies.length ? ch.hobbies : [null]);
        const sit = situational(ch, st);
        return { line: fill(draw(`${ch.voice}/hobby`, VOICES[ch.voice].lines.hobby_talk), ch, st, { hobby: h }), delta: 2 + profile(ch).hobby_bonus + sit.n, why: sit.why };
      },
      farewell(ch, st) {
        return { line: fill(draw(`${ch.voice}/bye`, VOICES[ch.voice].lines.farewell), ch, st), delta: 0 };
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
      const tags = profile(ch).tags;
      if (r.traits_any) out.push({ label: `Tag: ${names(r.traits_any, TRAITS)}`, ok: r.traits_any.some((t) => tags.includes(t)) });
      if (r.traits_all) out.push({ label: `Đủ tag: ${names(r.traits_all, TRAITS)}`, ok: r.traits_all.every((t) => tags.includes(t)) });
      const b5 = ch.big5 || {};
      const dimLabel = (d) => psyche.big_five.dims.find((x) => x.id === d).label;
      for (const [d, v] of Object.entries(r.big5_min || {})) out.push({ label: `${dimLabel(d)} ≥ ${v}`, ok: (b5[d] || 3) >= v });
      for (const [d, v] of Object.entries(r.big5_max || {})) out.push({ label: `${dimLabel(d)} ≤ ${v}`, ok: (b5[d] || 3) <= v });
      if (r.attachment_any) out.push({ label: `Gắn bó: ${names(r.attachment_any, P.attachment)}`, ok: [].concat(ch.attachment || []).some((a) => r.attachment_any.includes(a)) });
      if (r.defense_any) out.push({ label: `Phòng vệ: ${names(r.defense_any, P.defense)}`, ok: r.defense_any.includes(ch.defense) });
      if (r.need_any) out.push({ label: `Nhu cầu: ${names(r.need_any, P.need)}`, ok: r.need_any.includes(ch.need) });
      if (r.values_any) out.push({ label: `Giá trị: ${names(r.values_any, P.values)}`, ok: r.values_any.some((v) => (ch.values || []).includes(v)) });
      if (r.love_any) out.push({ label: `Ngôn ngữ yêu thương: ${names(r.love_any, P.love)}`, ok: r.love_any.includes(ch.love) });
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
      const pf = profile(ch);
      let delta = c.intimacy || 0;
      const why = [];
      if (delta > 0 && pf.storylet_bonus) { delta += pf.storylet_bonus; why.push("thời gian bên nhau"); }
      if (delta > 0 && pf.action_bonus && /^\(/.test(c.label)) { delta += pf.action_bonus; why.push("hành động quan tâm"); }
      st.intimacy = clamp(st.intimacy + delta);
      const complete = c.complete !== false;
      const reply = fill(c.reply, ch, st, extraFor(s, ch, st));
      st.seen = st.seen || {}; st.log = st.log || [];
      st.seen[s.id] = (st.seen[s.id] || 0) + 1; st.log.push(s.id);
      if (complete) {
        if (s.chain) st.chain[s.chain] = s.stage;
        else st.done[s.id] = true;
      }
      const right = s.choices.find((x) => x.correct);
      const th = (world.theories || {})[s.theory];
      const lesson = {
        correct: !!c.correct,
        theory: th ? th.name : null,
        idea: th ? th.idea : null,
        why: s.why ? fill(s.why, ch, st) : null,
        answer: right ? fill(right.label, ch, st, extraFor(s, ch, st)) : null,
      };
      return { reply, delta, complete, why, lesson };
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

    return { data, draw, profile, portrait, bio, P, VOICES, ITEMS, HOBBIES, WOUNDS, tierOf, fill, giftReaction, act, eligible, overview, explain, choose, render };
  }

  const api = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Rapportia = api;
})(typeof window !== "undefined" ? window : globalThis);
