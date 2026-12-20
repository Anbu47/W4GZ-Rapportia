/* Rapportia impact: giải thích mỗi lựa chọn khi tạo nhân vật ảnh hưởng thế nào trong game.
 * Dùng chung cho bàn thiết kế (index.html) và trang biên tập (editor.html).
 *   const I = RapportiaImpact.create(engine, data);
 *   el.innerHTML = I.voice(ch, "An")  // khẩu khí: lời thoại, xưng hô, điểm Tone gốc, câu mẫu
 *   el.innerHTML = I.big5(ch) | I.attachment(ch) | I.wound(ch) | I.motivation(ch) | I.prefs(ch) | I.loveStyle(ch) | I.look(ch)
 * Mọi con số đọc thẳng từ dữ liệu (psyche.json, voices.json…), nên sửa dữ liệu là phần giải thích tự đổi theo.
 */
(function (root) {
  const CSS = `
  .imp { margin-top: 14px; border-radius: 14px; background: #f3f0ea; border: 1px solid #e5dbd0; padding: 12px 14px; font-size: 13px; line-height: 1.5; color: #3d3633; }
  .imp h4 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: .13em; color: #7a5a8a; font-weight: 800; }
  .imp ul { margin: 0; padding-left: 18px; display: grid; gap: 5px; }
  .imp li::marker { color: #b66d5a; }
  .imp b { color: #302b2a; }
  .imp .none { color: #8a817c; font-style: italic; }
  .imp .tone { display: inline-block; padding: 1px 7px; border-radius: 999px; background: #fff; border: 1px solid #e5dbd0; margin: 1px 2px; font-size: 12px; white-space: nowrap; }
  .imp .pos { color: #4f6b45; font-weight: 700; } .imp .neg { color: #a4542f; font-weight: 700; }
  .imp table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 12.5px; }
  .imp td { padding: 6px 4px; border-top: 1px solid #e5dbd0; vertical-align: top; }
  .imp td:first-child { width: 34%; color: #6d6460; font-weight: 600; padding-right: 10px; }
  .imp td:last-child { font-family: Georgia, serif; font-size: 13.5px; }
  .imp .sl { display: inline-block; padding: 1px 8px; border-radius: 999px; background: #ebe6f6; color: #5a4a8a; margin: 1px 2px; font-size: 12px; }
  @media (max-width: 560px) { .imp td:first-child { width: 40%; } }`;
  function injectCSS() {
    if (typeof document === "undefined" || document.getElementById("rapportia-impact-css")) return;
    const s = document.createElement("style"); s.id = "rapportia-impact-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  function create(E, data) {
    injectCSS();
    const { world: W, catalog: C, psyche: P, storylets: S, wounds: WD } = data;
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
    const TONE = Object.fromEntries(W.tones.map((t) => [t.id, t.label]));
    const TRAIT = Object.fromEntries(W.traits.map((t) => [t.id, t.label]));
    const TIME = Object.fromEntries(W.time.map((t) => [t.id, t.label.toLowerCase()]));
    const LOC = Object.fromEntries(W.locations.map((l) => [l.id, l.label]));
    const byId = (list) => Object.fromEntries(list.map((o) => [o.id, o]));
    const O = {
      att: byId(P.attachment.options), def: byId(P.defenses.options), need: byId(P.needs.options), val: byId(P.values.options),
      love: byId(P.love_languages.options), chr: byId(P.chronotypes.options), rw: byId(P.rewards.options),
      ls: byId(P.love_styles ? P.love_styles.options : []), bl: byId(P.bond_limits ? P.bond_limits.options : []),
    };
    const ALL_SL = [...S.storylets, ...WD.core_wounds.flatMap((w) => w.storylets.map((s) => ({ ...s, chain: w.id })))];
    const sign = (n) => `<span class="${n > 0 ? "pos" : n < 0 ? "neg" : ""}">${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n)}</span>`;
    const box = (title, items) => `<div class="imp"><h4>${title}</h4>${items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>` : ""}</div>`;
    const slChips = (list) => list.map((s) => `<span class="sl">${esc(s.title)}</span>`).join("");

    // [lúc mới quen, khi đã thân] -> chữ
    function toneMods(tone) {
      return Object.entries(tone || {}).map(([t, [e, c]]) => e === c
        ? `<span class="tone">${esc(TONE[t])} ${sign(e)}</span>`
        : `<span class="tone">${esc(TONE[t])} ${sign(e)} lúc mới quen, ${sign(c)} khi đã thân</span>`).join(" ");
    }
    const storyletsWhere = (pred) => ALL_SL.filter((s) => pred(s.requires || {}, s));
    const tagStorylets = (tag) => storyletsWhere((r) => (r.traits_any || []).includes(tag) || (r.traits_all || []).includes(tag));
    const tagLine = (tag) => {
      const sl = tagStorylets(tag);
      return `gắn tag <b>${esc(TRAIT[tag] || tag)}</b>${sl.length ? `, mở ${sl.length} Storylet: ${slChips(sl)}` : ""}`;
    };
    const fillFor = (ch, st, t, extra) => { try { return E.fill(t, ch, st, extra); } catch (e) { return t; } };

    // ---------- 1. Khẩu khí ----------
    function voice(ch, player = "Bạn") {
      const v = E.VOICES[ch.voice]; if (!v) return "";
      const L = v.lines, st = { player, intimacy: 20 };
      const count = Object.values(L.greeting).flat().length + Object.values(L.gift).flat().length +
        Object.values(L.tone).reduce((n, t) => n + t.early.length + t.close.length, 0) + L.hobby_talk.length + L.farewell.length;
      const item = (ch.loved_items || [])[0] || C.items[0].id;
      const rows = [
        ["Chào, lúc mới quen", L.greeting.low[0]],
        ["Chào, khi đã rất thân", L.greeting.high[0]],
        ["Nhận món quà rất thích", L.gift.love[0], { item }],
        ...W.tones.map((t) => [`Người chơi nói kiểu ${t.label.toLowerCase()}`, L.tone[t.id].early[0]]),
        ["Nói về sở thích", L.hobby_talk[0]],
        ["Tạm biệt", L.farewell[0]],
      ];
      const aff = W.tones.map((t) => `<span class="tone">${esc(t.label)} ${sign(v.tone_affinity[t.id])}</span>`).join(" ");
      return box("Khẩu khí ảnh hưởng thế nào", [
        `<b>Cách nói chuyện:</b> ${esc(v.description)}`,
        `<b>Lời thoại:</b> mọi câu nhân vật tự nói (chào hỏi, nhận quà, phản ứng với 4 Tone, nói về sở thích, tạm biệt) đều lấy từ bộ <b>${count} câu</b> riêng của khẩu khí "${esc(v.name)}". Câu được rút lần lượt như rút bài, hết cả nhóm mới lặp lại.`,
        `<b>Xưng hô:</b> nhân vật xưng "<b>${esc(v.pronouns.self)}</b>", gọi người chơi là "<b>${esc(v.pronouns.you)}</b>". Lời thoại trong mọi Storylet cũng theo cách xưng hô này.`,
        `<b>Điểm thân mật gốc</b> mỗi lần người chơi trò chuyện, trước khi cộng tính cách, kiểu gắn bó, động lực: ${aff}`,
        `<b>Không ảnh hưởng:</b> tag tính cách, Storylet nào được mở, vết xước. Lời kể trong Storylet cũng giữ nguyên.`,
      ]).replace("</ul></div>", `</ul><table>${rows.map(([k, t, ex]) => `<tr><td>${esc(k)}</td><td>${esc(fillFor(ch, st, t, ex))}</td></tr>`).join("")}</table></div>`);
    }

    // ---------- 2. Big Five ----------
    function big5(ch) {
      const b = ch.big5 || {}, items = [];
      for (const eff of P.big_five.effects) {
        const [dim, [lo, hi]] = Object.entries(eff.when)[0];
        if (!(b[dim] >= lo && b[dim] <= hi)) continue;
        const d = P.big_five.dims.find((x) => x.id === dim);
        const parts = [];
        if (eff.tone) parts.push(`điểm Tone: ${toneMods(eff.tone)}`);
        (eff.tags || []).forEach((t) => parts.push(tagLine(t)));
        if (eff.hobby_bonus) parts.push(`nói về sở thích ${sign(eff.hobby_bonus)}`);
        items.push(`<b>${esc(d.label)} ${b[dim]}</b> (từ ${lo}${hi !== lo ? ` đến ${hi}` : ""}): ${parts.join("; ")}.`);
      }
      const b5sl = storyletsWhere((r) => Object.keys({ ...(r.big5_min || {}), ...(r.big5_max || {}) }).length &&
        Object.entries(r.big5_min || {}).every(([d, v]) => (b[d] || 3) >= v) && Object.entries(r.big5_max || {}).every(([d, v]) => (b[d] || 3) <= v));
      if (b5sl.length) items.push(`<b>Storylet riêng theo tính cách:</b> mở ${slChips(b5sl)}`);
      if (!items.length) items.push(`<span class="none">Các chiều đang ở mức trung bình (3) hoặc chưa chạm ngưỡng nào: không gắn tag, không đổi điểm Tone. Kéo một chiều lên 4–5 hoặc xuống 1–2 để thấy tác động.</span>`);
      items.push(`<b>Lời giới thiệu của nhân vật</b> (thẻ hồ sơ ở trang chơi) dùng mức Hướng ngoại và Dễ chịu để tả tính cách.`);
      return box("Tính cách ảnh hưởng thế nào", items);
    }

    // ---------- 3. Gắn bó ----------
    function attachment(ch) {
      const sel = [].concat(ch.attachment || []).map((id) => O.att[id]).filter(Boolean);
      if (!sel.length) return box("Kiểu gắn bó ảnh hưởng thế nào", [`<span class="none">Chưa chọn kiểu gắn bó nào.</span>`]);
      const items = sel.map((a) => {
        const sl = storyletsWhere((r) => (r.attachment_any || []).includes(a.id));
        return `<b>${esc(a.label)}:</b> điểm Tone ${toneMods(a.tone)}${sl.length ? `; mở Storylet ${slChips(sl)}` : ""}.`;
      });
      if (sel.length > 1) items.push(`Chọn nhiều kiểu thì hiệu ứng được <b>cộng dồn</b>.`);
      items.push(`<b>Lời giới thiệu:</b> thêm câu "${esc(sel.map((a) => a.bio.replace(/\{name\}/g, ch.name || "nhân vật")).join("; "))}".`);
      return box("Kiểu gắn bó ảnh hưởng thế nào", items);
    }

    // ---------- 4. Vết xước + phòng vệ ----------
    function wound(ch) {
      const w = WD.core_wounds.find((x) => x.id === ch.wound); if (!w) return "";
      let pf = { tags: [] }; try { pf = E.profile(ch); } catch (e) {}
      const has = (s) => { const r = s.requires || {}; return (!r.traits_any || r.traits_any.some((t) => pf.tags.includes(t))) && (!r.hobby_any || r.hobby_any.some((h) => (ch.hobbies || []).includes(h))); };
      const stages = [1, 2, 3, 4].map((n) => {
        const vs = w.storylets.filter((s) => s.stage === n).sort((a, b) => b.priority - a.priority);
        const pick = vs.find(has) || vs.at(-1);
        const min = (pick.requires || {}).intimacy_min;
        const alt = vs.length > 1 ? ` <span class="none">(biến thể "${esc(pick.title)}"${pick.variant && pick.variant !== "Mặc định" ? `, ${esc(pick.variant.charAt(0).toLowerCase() + pick.variant.slice(1))}` : ""}; còn ${vs.length - 1} biến thể khác)</span>` : "";
        return `Cảnh ${n}: <b>${esc(pick.title)}</b>${min != null ? `, mở khi thân mật từ ${min}` : ""}${alt}`;
      });
      const d = O.def[ch.defense];
      const items = [
        `<b>Mở chuỗi 4 cảnh</b> theo thứ tự; chỉ chọn câu trả lời đúng theo lý thuyết mới đi tiếp, chọn câu khác thì cảnh quay lại lần sau:<br>${stages.join("<br>")}`,
        `<b>Sổ tay "Điều ${esc(ch.name || "…")} chưa kể":</b> mỗi cảnh xong hé một trang, lần lượt là vết xước, niềm tin sai lệch ("${esc(w.lie)}"), điều đang học, và hồi kết.`,
        `<b>Gợi ý cho người chơi</b> hiện dưới sổ tay: "${esc(w.route_tip.replace(/\{name\}/g, ch.name || "nhân vật"))}"`,
      ];
      if (d) items.push(`<b>Cơ chế phòng vệ "${esc(d.label)}":</b> ${(d.tags || []).map(tagLine).join("; ")}.`);
      items.push(`<b>Biến thể cảnh cao trào</b> được chọn theo các tag của nhân vật (từ tính cách và cơ chế phòng vệ) hoặc sở thích; không khớp biến thể nào thì dùng bản mặc định.`);
      return box("Vết xước và phòng vệ ảnh hưởng thế nào", items);
    }

    // ---------- 5. Động lực ----------
    function motivation(ch) {
      const items = [], n = O.need[ch.need];
      if (n) {
        const parts = [];
        if (n.tone) parts.push(`điểm Tone ${toneMods(n.tone)}`);
        if (n.hobby_bonus) parts.push(`nói về sở thích ${sign(n.hobby_bonus)}`);
        const sl = storyletsWhere((r) => (r.need_any || []).includes(n.id));
        if (sl.length) parts.push(`mở Storylet ${slChips(sl)}`);
        items.push(`<b>Nhu cầu "${esc(n.label)}":</b> ${parts.join("; ")}.`);
      }
      const vals = (ch.values || []).map((v) => O.val[v]).filter(Boolean);
      vals.forEach((v) => {
        const sl = storyletsWhere((r) => (r.values_any || []).includes(v.id));
        items.push(`<b>Giá trị "${esc(v.label)}":</b> ${sl.length ? `mở Storylet ${slChips(sl)}` : `<span class="none">chưa có Storylet riêng</span>`}.`);
      });
      if (vals.length !== 2) items.push(`<span class="none">Nên chọn đúng 2 giá trị sống.</span>`);
      items.push(`<b>Không đổi lời thoại;</b> động lực chỉ đổi điểm và mở cảnh.`);
      return box("Động lực ảnh hưởng thế nào", items);
    }

    // ---------- 6. Yêu thương & sở thích ----------
    function prefs(ch) {
      const items = [];
      const l = O.love[ch.love];
      if (l) items.push(`<b>Ngôn ngữ yêu thương "${esc(l.label)}":</b> ${esc(l.effect || "")}${l.tone ? ` (${toneMods(l.tone)})` : ""}.`);
      const c = O.chr[ch.chronotype];
      if (c) items.push(`<b>Nhịp sinh học "${esc(c.label)}":</b> gặp vào lúc ${c.times.map((t) => TIME[t]).join(" hoặc ")} thì mọi phản ứng ${sign(1)}${(c.tags || []).length ? `; ${(c.tags || []).map(tagLine).join("; ")}` : ""}.`);
      if (ch.comfort_place) items.push(`<b>Nơi bình yên "${esc(LOC[ch.comfort_place])}":</b> gặp ở đây thì mọi phản ứng ${sign(1)}; là nơi gặp đầu tiên ở trang chơi và hiện trên thẻ hồ sơ.`);
      const r = O.rw[ch.reward];
      if (r) items.push(`<b>Cách tự thưởng "${esc(r.label)}":</b> ${(r.tags || []).length ? (r.tags || []).map(tagLine).join("; ") : `<span class="none">chỉ dùng trong chân dung tâm lý, không đổi điểm</span>`}.`);
      const hob = (ch.hobbies || []).map((h) => E.HOBBIES[h]).filter(Boolean);
      if (hob.length) {
        const liked = C.items.filter((i) => i.hobbies.some((h) => ch.hobbies.includes(h))).map((i) => i.name);
        items.push(`<b>Sở thích (${hob.map((h) => esc(h.name)).join(", ")}):</b> quà liên quan được <b>thích</b> (${sign(W.gift_effects.like)})${liked.length ? `: ${esc(liked.join(", "))}` : ""}; câu "nói về sở thích" và Storylet hẹn hò xoay quanh các sở thích này.`);
      }
      const dis = (ch.disliked_hobbies || []).map((h) => E.HOBBIES[h]).filter(Boolean);
      if (dis.length) {
        const disl = C.items.filter((i) => i.hobbies.some((h) => ch.disliked_hobbies.includes(h))).map((i) => i.name);
        items.push(`<b>Chán ghét ${esc(dis.map((h) => h.name).join(", "))}:</b> quà liên quan bị <b>không thích</b> (${sign(W.gift_effects.dislike)})${disl.length ? `: ${esc(disl.join(", "))}` : ""}.`);
      }
      const mult = l && l.gift_multiplier ? l.gift_multiplier : 1;
      const lv = (ch.loved_items || []).map((i) => E.ITEMS[i]).filter(Boolean), ht = (ch.hated_items || []).map((i) => E.ITEMS[i]).filter(Boolean);
      if (lv.length) items.push(`<b>Món đồ rất thích</b> (${esc(lv.map((i) => i.name).join(", "))}): tặng được ${sign(W.gift_effects.love * mult)}, nhân vật nhảy lên vui; món đầu tiên còn được nhắc tới trong lời thoại.`);
      if (ht.length) items.push(`<b>Món đồ ghét</b> (${esc(ht.map((i) => i.name).join(", "))}): tặng bị ${sign(W.gift_effects.hate * mult)}, nhân vật buồn ra mặt.`);
      if (mult > 1) items.push(`Vì ngôn ngữ yêu thương là quà tặng, mọi hiệu ứng quà ở trên đã nhân ${mult}.`);
      return box("Yêu thương và sở thích ảnh hưởng thế nào", items);
    }

    // ---------- 7. Kiểu yêu ----------
    function loveStyle(ch) {
      const s = O.ls[ch.love_style], b = O.bl[ch.bond_limit];
      return box("Kiểu yêu ảnh hưởng thế nào", [
        s ? `<b>${esc(s.label)}:</b> ${esc(s.desc)}` : `<span class="none">Chưa chọn kiểu yêu.</span>`,
        b ? `<b>Quan hệ đi được tới:</b> ${esc(b.label)}. ${esc(b.desc)}` : "",
        `<b>Hiện tại:</b> mới hiện trên thẻ ở trang biên tập; game chưa có hồi kết nên lớp này <b>chưa đổi gì khi chơi</b>.`,
      ].filter(Boolean));
    }

    // ---------- 8. Ngoại hình ----------
    function look() {
      return box("Ngoại hình ảnh hưởng thế nào", [
        `<b>Chỉ đổi hình vẽ:</b> chân dung ở màn chọn, trong cảnh và trên thẻ hồ sơ; biểu cảm đổi theo phản ứng (vui, buồn, suy tư…).`,
        `<b>Giới tính do người chơi chọn</b> ở đầu game ("Bạn thích nam, nữ hay phi nhị nguyên?"); mỗi lựa chọn dùng kiểu tóc riêng ở đây.`,
        `<b>Không đổi</b> lời thoại, điểm số hay Storylet.`,
      ]);
    }

    return { voice, big5, attachment, wound, motivation, prefs, loveStyle, look };
  }

  const api = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RapportiaImpact = api;
})(typeof window !== "undefined" ? window : globalThis);
