/* Rapportia art: toàn bộ hình ảnh vẽ bằng SVG, không cần tải ảnh ngoài.
 * RapportiaArt.scene(loc, time, weather)   -> SVG bối cảnh 1200×600
 * RapportiaArt.portrait(look, expr)        -> SVG nhân vật 300×420 (expr: neutral|soft|happy|sad|surprised|thinking)
 *   look.gender: m | f | n  (f: có hàng mi, môi hồng hơn; m: lông mày đậm hơn; n: trung tính)
 * RapportiaArt.item(id)                    -> SVG biểu tượng vật phẩm 64×64
 */
(function (root) {
  let uid = 0;
  const id = (p) => `${p}${++uid}`;
  const rnd = (seed) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

  // ---------- Bầu trời theo giờ ----------
  const SKY = {
    morning:   ["#bcd3e0", "#e9e4d6", "#f4d9b8"],
    afternoon: ["#93bcd8", "#dfe9ee", "#f2e4c6"],
    evening:   ["#5f5d86", "#d98f78", "#f3c48a"],
    night:     ["#151a2a", "#2b3250", "#4a4a66"],
  };
  const lit = (t) => t === "evening" || t === "night";

  function sky(t, w) {
    const g = id("sky"), c = SKY[t];
    let s = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>
      <rect width="1200" height="600" fill="url(#${g})"/>`;
    if (t === "night" && w !== "rain" && w !== "cloudy") {
      const r = rnd(7);
      for (let i = 0; i < 60; i++) s += `<circle cx="${(r() * 1200) | 0}" cy="${(r() * 300) | 0}" r="${(r() * 1.6 + .4).toFixed(1)}" fill="#fff" opacity="${(r() * .6 + .3).toFixed(2)}"/>`;
    }
    if (w !== "rain" && w !== "cloudy") {
      if (t === "night") s += `<circle cx="930" cy="110" r="70" fill="#f8eccf" opacity=".12"/><circle cx="930" cy="110" r="38" fill="#f8eccf"/><circle cx="916" cy="100" r="7" fill="#e7d9b8"/><circle cx="944" cy="122" r="5" fill="#e7d9b8"/>`;
      else if (t === "evening") s += `<circle cx="880" cy="330" r="120" fill="#ffd2a1" opacity=".25"/><circle cx="880" cy="330" r="58" fill="#f6a873"/>`;
      else s += `<circle cx="950" cy="${t === "morning" ? 150 : 95}" r="110" fill="#fff3c9" opacity=".35"/><circle cx="950" cy="${t === "morning" ? 150 : 95}" r="44" fill="#ffe6a3"/>`;
    }
    const cl = w === "cloudy" || w === "rain" ? .85 : .55;
    const cc = t === "night" ? "#5a6078" : t === "evening" ? "#f0c3b0" : "#ffffff";
    const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${cc}" opacity="${cl}"><ellipse cx="0" cy="20" rx="80" ry="26"/><ellipse cx="-40" cy="10" rx="42" ry="30"/><ellipse cx="30" cy="0" rx="52" ry="40"/><ellipse cx="80" cy="18" rx="40" ry="24"/></g>`;
    s += cloud(180, 90, 1) + cloud(600, 60, .8) + cloud(1060, 150, .7);
    if (w === "cloudy" || w === "rain") s += cloud(380, 40, 1.4) + cloud(820, 110, 1.2) + `<rect width="1200" height="600" fill="#6b7080" opacity=".18"/>`;
    return s;
  }

  // ---------- Hiệu ứng thời tiết ----------
  function weatherFx(w, area = "0,0,1200,600") {
    const [x, y, wd, h] = area.split(",").map(Number);
    if (w === "rain") {
      const r = rnd(3); let lines = "";
      for (let i = 0; i < 140; i++) {
        const lx = x + r() * wd, ly = y + r() * h * 2 - h;
        lines += `<line x1="${lx | 0}" y1="${ly | 0}" x2="${(lx - 8) | 0}" y2="${(ly + 28) | 0}"/>`;
      }
      return `<g class="fx-rain" stroke="#dfe6f2" stroke-width="2" opacity=".55" stroke-linecap="round">${lines}</g>`;
    }
    if (w === "cold") {
      const r = rnd(11); let s = "";
      for (let i = 0; i < 14; i++) { const lx = x + r() * wd, ly = y + r() * h; s += `<path d="M${lx | 0} ${ly | 0} q40 -10 90 0" stroke="#fff" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>`; }
      for (let i = 0; i < 10; i++) { const lx = x + r() * wd, ly = y + r() * h; s += `<ellipse cx="${lx | 0}" cy="${ly | 0}" rx="7" ry="3.5" fill="#c98a5a" opacity=".8" transform="rotate(${(r() * 90) | 0} ${lx | 0} ${ly | 0})"/>`; }
      return `<g class="fx-wind">${s}</g><rect x="${x}" y="${y}" width="${wd}" height="${h}" fill="#a9c4dd" opacity=".16"/>`;
    }
    return "";
  }
  const nightTint = (t) => (t === "night" ? `<rect width="1200" height="600" fill="#141a30" opacity=".38"/>` : t === "evening" ? `<rect width="1200" height="600" fill="#5a3a50" opacity=".12"/>` : "");
  const glow = (cx, cy, r, on) => (on ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffd88a" opacity=".22"/><circle cx="${cx}" cy="${cy}" r="${r * .45}" fill="#ffe7b0" opacity=".35"/>` : "");
  const lamp = (x, base, t) => `<rect x="${x - 3}" y="${base - 210}" width="6" height="210" fill="#3c3e44"/><path d="M${x - 16} ${base - 210} h32 l-6 -18 h-20 z" fill="#3c3e44"/>
    <rect x="${x - 10}" y="${base - 210}" width="20" height="6" fill="${lit(t) ? "#ffe2a0" : "#c9c3b5"}"/>${glow(x, base - 200, 70, lit(t))}`;
  const tree = (x, base, k, col = "#6f8a63") => `<g transform="translate(${x} ${base}) scale(${k})"><rect x="-9" y="-120" width="18" height="120" rx="6" fill="#5b4a3f"/>
    <circle cx="0" cy="-150" r="70" fill="${col}"/><circle cx="-45" cy="-120" r="48" fill="${col}"/><circle cx="48" cy="-118" r="46" fill="${col}"/><circle cx="-12" cy="-178" r="40" fill="#86a077" opacity=".55"/></g>`;
  const city = (base, t, col = "#6c7083") => {
    const r = rnd(5); let s = "", x = 0;
    while (x < 1200) {
      const w = 50 + r() * 80, h = 70 + r() * 170;
      s += `<rect x="${x | 0}" y="${(base - h) | 0}" width="${w | 0}" height="${h | 0}" fill="${col}"/>`;
      if (lit(t)) for (let wy = base - h + 12; wy < base - 14; wy += 22) for (let wx = x + 8; wx < x + w - 12; wx += 18) if (r() > .55) s += `<rect x="${wx | 0}" y="${wy | 0}" width="8" height="10" fill="#ffd98a" opacity=".9"/>`;
      x += w + 4;
    }
    return s;
  };
  // Cửa sổ nhìn ra ngoài (cho cảnh trong nhà)
  function windowView(x, y, w, h, t, wth, arch) {
    const c = id("win");
    const shape = arch ? `<path d="M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} Z"/>` : `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    return `<defs><clipPath id="${c}">${shape}</clipPath></defs>
      <g clip-path="url(#${c})"><g transform="translate(${x} ${y}) scale(${w / 1200} ${h / 600})">${sky(t, wth)}${city(600, t, "#7d8296")}${weatherFx(wth)}</g></g>
      <g fill="none" stroke="#5a463c" stroke-width="10">${shape.replace("/>", ' fill="none"/>')}</g>
      <line x1="${x + w / 2}" y1="${y + (arch ? w / 2 : 0)}" x2="${x + w / 2}" y2="${y + h}" stroke="#5a463c" stroke-width="7"/>
      <line x1="${x}" y1="${y + h * .58}" x2="${x + w}" y2="${y + h * .58}" stroke="#5a463c" stroke-width="7"/>`;
  }
  function shelf(x, y, w, rows, seed) {
    const r = rnd(seed), cols = ["#b66d5a", "#73816a", "#c9a46e", "#5f6f8a", "#8a5f7a", "#d9c7a8", "#4f6b62"];
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${rows * 70 + 14}" fill="#6d5244"/>`;
    for (let i = 0; i < rows; i++) {
      const ry = y + 10 + i * 70; let bx = x + 10;
      s += `<rect x="${x + 6}" y="${ry}" width="${w - 12}" height="60" fill="#3f2f28"/>`;
      while (bx < x + w - 22) {
        const bw = 10 + r() * 12, bh = 38 + r() * 20;
        s += `<rect x="${bx | 0}" y="${(ry + 60 - bh) | 0}" width="${bw | 0}" height="${bh | 0}" fill="${cols[(r() * cols.length) | 0]}" rx="1.5"/>`;
        bx += bw + 1.5 + (r() > .9 ? 10 : 0);
      }
      s += `<rect x="${x + 4}" y="${ry + 60}" width="${w - 8}" height="8" fill="#8a6a56"/>`;
    }
    return s;
  }

  // ---------- 8 bối cảnh ----------
  const SCENES = {
    bus_stop: (t, w) => `${sky(t, w)}${city(430, t)}
      ${tree(120, 440, .9)}${tree(1110, 440, .75)}
      <rect y="430" width="1200" height="40" fill="#b9ada0"/><rect y="470" width="1200" height="130" fill="#6b6762"/>
      <g fill="#e8e1d4" opacity=".7">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${60 + i * 200}" y="530" width="90" height="8" rx="4"/>`).join("")}</g>
      <rect x="250" y="250" width="12" height="182" fill="#44464c"/><rect x="630" y="250" width="12" height="182" fill="#44464c"/>
      <path d="M232 238 H660 L640 262 H252 Z" fill="#4c4f57"/>
      <rect x="268" y="270" width="356" height="120" fill="#cfe1ea" opacity="${lit(t) ? .35 : .45}" stroke="#44464c" stroke-width="5"/>
      <rect x="300" y="290" width="120" height="64" fill="${lit(t) ? "#ffe3a8" : "#f3ead9"}" stroke="#44464c" stroke-width="4"/>
      <text x="360" y="328" font-family="Inter, sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="#44464c">TUYẾN 21</text>
      <rect x="300" y="394" width="300" height="12" rx="5" fill="#5a4c44"/><rect x="320" y="404" width="8" height="28" fill="#5a4c44"/><rect x="572" y="404" width="8" height="28" fill="#5a4c44"/>
      <rect x="820" y="230" width="8" height="200" fill="#44464c"/><circle cx="824" cy="230" r="30" fill="#2f6f9a" stroke="#fff" stroke-width="5"/><text x="824" y="238" font-family="Inter, sans-serif" font-size="22" font-weight="800" fill="#fff" text-anchor="middle">B</text>
      ${nightTint(t)}${lamp(1000, 432, t)}${lit(t) ? `<rect x="300" y="290" width="120" height="64" fill="#ffe3a8" opacity=".5"/>` : ""}${weatherFx(w)}`,

    park: (t, w) => `${sky(t, w)}
      <path d="M0 360 Q300 300 600 350 T1200 330 V600 H0 Z" fill="#8fa07f"/><path d="M0 420 Q400 380 800 420 T1200 410 V600 H0 Z" fill="#7a9168"/>
      ${tree(160, 430, 1.15, "#5f7d56")}${tree(380, 400, .8)}${tree(1040, 440, 1.25, "#5f7d56")}
      <ellipse cx="760" cy="470" rx="170" ry="34" fill="#87a9bf"/><ellipse cx="760" cy="466" rx="130" ry="20" fill="#a7c4d4" opacity=".7"/>
      <path d="M560 600 Q620 500 520 430 T560 360" stroke="#d9ccb5" stroke-width="70" fill="none" opacity=".9"/>
      <g><rect x="250" y="470" width="190" height="14" rx="5" fill="#6d5244"/><rect x="250" y="446" width="190" height="10" rx="5" fill="#6d5244"/><rect x="262" y="484" width="9" height="34" fill="#3f3a38"/><rect x="420" y="484" width="9" height="34" fill="#3f3a38"/></g>
      ${[...Array(26)].map((_, i) => `<circle cx="${(i * 47 + 20) % 1200}" cy="${520 + (i * 37) % 70}" r="5" fill="${["#e8a3a3", "#f3d27a", "#ffffff"][i % 3]}"/>`).join("")}
      ${nightTint(t)}${lamp(900, 470, t)}${weatherFx(w)}`,

    cafe: (t, w) => `${sky(t, w)}${city(300, t, "#8a8ea0")}
      <rect x="0" y="120" width="1200" height="380" fill="#d9c2a5"/>
      <rect x="0" y="120" width="1200" height="20" fill="#bfa384"/>
      <rect x="140" y="210" width="560" height="260" fill="${lit(t) ? "#f7d79c" : "#efe6d4"}" stroke="#5a463c" stroke-width="12"/>
      <g opacity=".85"><rect x="170" y="380" width="500" height="20" fill="#7a5a48"/><rect x="190" y="300" width="60" height="80" fill="#b66d5a"/><circle cx="330" cy="330" r="26" fill="#73816a"/><rect x="400" y="320" width="18" height="60" fill="#5a463c"/><rect x="380" y="306" width="58" height="16" rx="4" fill="#5a463c"/>
        <circle cx="560" cy="250" r="16" fill="#fff3d0" opacity="${lit(t) ? 1 : .5}"/><line x1="560" y1="210" x2="560" y2="234" stroke="#5a463c" stroke-width="3"/></g>
      <path d="M110 170 H730 L760 215 H80 Z" fill="#b66d5a"/>${[...Array(10)].map((_, i) => `<path d="M${110 + i * 62} 170 h31 l6 45 h-31 z" fill="#f4e4dd"/>`).join("")}
      <rect x="800" y="190" width="220" height="280" fill="#6a4f42"/><rect x="818" y="210" width="184" height="250" fill="${lit(t) ? "#f2c98a" : "#a88b74"}" opacity=".85"/><circle cx="984" cy="340" r="7" fill="#e7cf9b"/>
      <rect x="250" y="70" width="340" height="60" rx="8" fill="#3d3430"/><text x="420" y="112" font-family="Georgia, serif" font-size="34" fill="#f4e4dd" text-anchor="middle">Cà phê Góc Nhỏ</text>
      <rect y="500" width="1200" height="100" fill="#a2968a"/>
      <g><ellipse cx="1080" cy="520" rx="60" ry="10" fill="#5a463c"/><rect x="1076" y="520" width="8" height="60" fill="#5a463c"/><rect x="1030" y="560" width="100" height="8" fill="#5a463c"/></g>
      <g><rect x="40" y="420" width="60" height="80" rx="6" fill="#a9643f"/><circle cx="70" cy="400" r="40" fill="#6f8a63"/></g>
      ${nightTint(t)}${lit(t) ? `<rect x="146" y="216" width="548" height="248" fill="#ffd88a" opacity=".28"/>` : ""}${glow(560, 250, 50, lit(t))}${weatherFx(w)}`,

    library: (t, w) => `<rect width="1200" height="600" fill="#e8dcc8"/>
      ${windowView(470, 70, 260, 330, t, w, true)}
      ${shelf(40, 60, 380, 5, 2)}${shelf(780, 60, 380, 5, 9)}
      <rect y="440" width="1200" height="160" fill="#9a7a62"/><rect y="440" width="1200" height="10" fill="#7a5c48"/>
      <rect x="300" y="460" width="600" height="26" rx="6" fill="#6d4c3c"/><rect x="330" y="486" width="16" height="90" fill="#5a3e32"/><rect x="854" y="486" width="16" height="90" fill="#5a3e32"/>
      <g><rect x="420" y="430" width="70" height="30" fill="#73816a"/><rect x="430" y="418" width="60" height="14" fill="#b66d5a"/></g>
      <g><rect x="700" y="400" width="8" height="60" fill="#3c3e44"/><path d="M670 400 h68 l-14 -34 h-40 z" fill="#2f6b52"/></g>${glow(704, 400, 90, true)}
      ${t === "night" ? `<rect width="1200" height="600" fill="#1a1e30" opacity=".22"/>` : ""}`,

    rooftop: (t, w) => `${sky(t, w)}${city(470, t, t === "night" ? "#2c3146" : "#77809a")}
      <rect y="470" width="1200" height="130" fill="#8c867f"/><rect y="470" width="1200" height="8" fill="#6f6a64"/>
      <g stroke="#3f3d3e" stroke-width="6"><line x1="0" y1="430" x2="1200" y2="430"/>${[...Array(25)].map((_, i) => `<line x1="${i * 50}" y1="430" x2="${i * 50}" y2="472"/>`).join("")}</g>
      <g><rect x="980" y="290" width="140" height="150" rx="10" fill="#9aa3ad"/><rect x="990" y="440" width="10" height="40" fill="#5c6470"/><rect x="1100" y="440" width="10" height="40" fill="#5c6470"/></g>
      <path d="M0 140 Q300 220 600 150 T1200 170" stroke="#3f3d3e" stroke-width="2" fill="none"/>
      ${[...Array(24)].map((_, i) => { const x = i * 50 + 25, y = 140 + Math.sin(i / 3.8) * 22 + (i % 2) * 6; return `<circle cx="${x}" cy="${y + 12}" r="8" fill="${lit(t) ? "#ffd98a" : "#f2ead8"}"/>${glow(x, y + 12, 26, lit(t))}`; }).join("")}
      <g><rect x="80" y="440" width="70" height="60" rx="6" fill="#a9643f"/><path d="M115 440 q-40 -60 -10 -110 q20 50 10 110 q20 -70 50 -90 q-10 60 -50 90" fill="#6f8a63"/></g>
      <rect x="240" y="500" width="260" height="70" rx="8" fill="#b66d5a" opacity=".85"/>
      ${weatherFx(w)}`,

    market: (t, w) => `${sky(t, w)}${city(380, t, "#5d6075")}
      <rect y="420" width="1200" height="180" fill="#7b6e64"/>
      <path d="M0 120 Q600 190 1200 110" stroke="#2f2a28" stroke-width="3" fill="none"/>
      ${[...Array(26)].map((_, i) => { const x = i * 47 + 10, y = 120 + Math.sin((i / 25) * Math.PI) * 60; return `<circle cx="${x}" cy="${y + 10}" r="9" fill="${["#ffd98a", "#f4a7a0", "#bfe3c5"][i % 3]}"/>${glow(x, y + 10, 24, true)}`; }).join("")}
      ${[[60, "#b66d5a"], [440, "#73816a"], [820, "#c9925a"]].map(([x, c]) => `<g><rect x="${x}" y="300" width="320" height="160" fill="#6a4f42"/>
        <path d="M${x - 20} 300 L${x + 30} 230 H${x + 290} L${x + 340} 300 Z" fill="${c}"/>${[0, 1, 2, 3, 4].map((k) => `<path d="M${x - 20 + k * 72} 300 l18 -70 h36 l-18 70 z" fill="#f4e4dd" opacity=".85"/>`).join("")}
        <rect x="${x + 14}" y="380" width="292" height="40" fill="#8a6a56"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${x + 40 + k * 48}" cy="378" r="14" fill="${["#e0884f", "#f2c14e", "#b5453a", "#7fae62"][k % 4]}"/>`).join("")}
        <rect x="${x + 30}" y="320" width="120" height="34" rx="4" fill="#f7efe1"/></g>`).join("")}
      ${[150, 360, 700, 1000].map((x, i) => `<g fill="#2f2a2a" opacity=".55"><circle cx="${x}" cy="440" r="18"/><rect x="${x - 22}" y="456" width="44" height="90" rx="20"/></g>`).join("")}
      ${nightTint(t === "night" ? "evening" : t)}${weatherFx(w)}`,

    riverside: (t, w) => `${sky(t, w)}${city(330, t, t === "night" ? "#2a3048" : "#7c86a0")}
      <rect y="330" width="1200" height="170" fill="${t === "night" ? "#253049" : t === "evening" ? "#9a7f93" : "#8fb0c6"}"/>
      ${[...Array(18)].map((_, i) => `<rect x="${(i * 89) % 1200}" y="${350 + (i * 23) % 130}" width="${40 + (i * 13) % 60}" height="3" fill="#fff" opacity=".35"/>`).join("")}
      ${lit(t) ? [...Array(16)].map((_, i) => `<rect x="${40 + i * 74}" y="${340 + (i % 4) * 12}" width="6" height="${40 + (i % 3) * 20}" fill="#ffd98a" opacity=".35"/>`).join("") : ""}
      <path d="M120 330 Q420 150 720 330" stroke="#5a524d" stroke-width="22" fill="none"/><rect x="100" y="250" width="640" height="16" fill="#5a524d"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${150 + i * 90}" y="${266}" width="6" height="${40 + Math.abs(3 - i) * 8}" fill="#5a524d"/>${glow(153 + i * 90, 250, 26, lit(t))}`).join("")}
      <rect y="490" width="1200" height="110" fill="#b2a596"/><rect y="480" width="1200" height="12" fill="#8a7d70"/>
      <g stroke="#4a4644" stroke-width="5"><line x1="0" y1="452" x2="1200" y2="452"/>${[...Array(13)].map((_, i) => `<line x1="${i * 100}" y1="452" x2="${i * 100}" y2="490"/>`).join("")}</g>
      ${tree(1080, 500, .9)}${nightTint(t)}${lamp(880, 492, t)}${weatherFx(w)}`,

    bookstore: (t, w) => `<rect width="1200" height="600" fill="#e3cfb3"/>
      ${shelf(30, 40, 300, 6, 4)}${windowView(380, 80, 420, 260, t, w, false)}${shelf(860, 40, 310, 6, 13)}
      <rect y="460" width="1200" height="140" fill="#8a6a56"/><rect y="460" width="1200" height="8" fill="#6d5244"/>
      ${[[420, 3], [520, 5], [640, 4]].map(([x, n]) => [...Array(n)].map((_, i) => `<rect x="${x + (i % 2) * 6}" y="${452 - i * 16}" width="80" height="14" rx="2" fill="${["#b66d5a", "#73816a", "#c9a46e", "#5f6f8a", "#d9c7a8"][i % 5]}"/>`).join("")).join("")}
      <g><path d="M880 470 h170 v-90 q0 -40 -40 -40 h-90 q-40 0 -40 40 z" fill="#9a4f3f"/><rect x="860" y="430" width="40" height="80" rx="16" fill="#8a4536"/><rect x="1030" y="430" width="40" height="80" rx="16" fill="#8a4536"/><rect x="890" y="455" width="150" height="40" rx="10" fill="#b0604d"/></g>
      <g transform="translate(960 448)"><ellipse cx="0" cy="0" rx="34" ry="16" fill="#e0a35a"/><circle cx="-28" cy="-8" r="13" fill="#e0a35a"/><path d="M-38 -16 l4 -12 l6 10 M-24 -20 l4 -10 l4 12" fill="#e0a35a"/><path d="M30 2 q20 4 14 -14" stroke="#e0a35a" stroke-width="6" fill="none"/></g>
      <g><rect x="230" y="380" width="8" height="90" fill="#3c3e44"/><path d="M204 380 h60 l-12 -34 h-36 z" fill="#c9925a"/></g>${glow(234, 380, 100, true)}
      ${t === "night" ? `<rect width="1200" height="600" fill="#1a1e30" opacity=".2"/>` : ""}`,
  };

  function scene(loc, time = "afternoon", weather = "sunny") {
    const f = SCENES[loc] || SCENES.park;
    return `<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${f(time, weather)}</svg>`;
  }

  // ---------- Chân dung nhân vật ----------
  // look = { skin, hair, hairStyle: short|bob|long|ponytail|curly, outfit, outfit2, glasses, accent }
  function portrait(look, expr = "neutral") {
    const L = { skin: "#f0c9a8", hair: "#3b2d29", hairStyle: "short", outfit: "#b66d5a", outfit2: "#f4e4dd", gender: "n", ...look };
    const browW = L.gender === "m" ? 7.5 : L.gender === "f" ? 5 : 6;
    const lip = L.gender === "f" ? "#a8483f" : "#7a3f34";
    const shade = "#00000014";
    let back = "", front = "";
    switch (L.hairStyle) {
      case "long":
        back = `<path d="M82 150 Q70 300 96 330 H204 Q230 300 218 150 Z" fill="${L.hair}"/>`;
        front = `<path d="M86 160 Q86 70 150 64 Q214 70 214 160 Q200 112 168 104 Q150 128 104 132 Q92 140 86 160 Z" fill="${L.hair}"/>`; break;
      case "bob":
        back = `<path d="M84 150 Q80 236 100 246 H200 Q220 236 216 150 Z" fill="${L.hair}"/>`;
        front = `<path d="M84 168 Q80 66 150 62 Q220 66 216 168 Q206 120 186 108 Q150 120 112 104 Q92 120 84 168 Z" fill="${L.hair}"/>`; break;
      case "ponytail":
        back = `<path d="M196 110 Q262 120 250 210 Q240 260 214 286 Q232 220 206 150 Z" fill="${L.hair}"/>`;
        front = `<path d="M88 150 Q86 66 150 62 Q214 66 212 150 Q196 104 150 100 Q112 102 88 150 Z" fill="${L.hair}"/>`; break;
      case "curly":
        front = [[100, 108, 28], [130, 84, 30], [166, 82, 30], [198, 104, 28], [88, 140, 20], [212, 140, 20], [150, 76, 24]]
          .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${L.hair}"/>`).join(""); break;
      default:
        front = `<path d="M88 146 Q84 70 150 64 Q216 70 212 146 Q200 108 176 100 Q168 118 132 116 Q118 104 106 112 Q94 122 88 146 Z" fill="${L.hair}"/>`;
    }
    const E = {
      neutral:   { eyes: `<ellipse cx="124" cy="164" rx="7" ry="9"/><ellipse cx="176" cy="164" rx="7" ry="9"/>`, brows: `M110 142 q14 -6 28 0 M162 142 q14 -6 28 0`, mouth: `<path d="M138 212 q12 5 24 0" stroke="#7a3f34" stroke-width="4" fill="none" stroke-linecap="round"/>` },
      soft:      { eyes: `<ellipse cx="124" cy="165" rx="7" ry="8"/><ellipse cx="176" cy="165" rx="7" ry="8"/>`, brows: `M110 142 q14 -8 28 -1 M162 141 q14 -7 28 1`, mouth: `<path d="M134 208 q16 12 32 0" stroke="#7a3f34" stroke-width="4" fill="none" stroke-linecap="round"/>`, blush: .35 },
      happy:     { eyes: `<path d="M114 168 q10 -14 20 0 M166 168 q10 -14 20 0" stroke="#2b2422" stroke-width="5" fill="none" stroke-linecap="round"/>`, brows: `M110 138 q14 -9 28 -2 M162 136 q14 -7 28 2`, mouth: `<path d="M130 204 q20 28 40 0 z" fill="#7a3f34"/><path d="M138 210 q12 10 24 0" fill="#e58f86"/>`, blush: .55 },
      sad:       { eyes: `<ellipse cx="124" cy="168" rx="6.5" ry="7"/><ellipse cx="176" cy="168" rx="6.5" ry="7"/>`, brows: `M112 146 q14 -12 26 -2 M162 144 q12 -10 26 2`, mouth: `<path d="M136 218 q14 -10 28 0" stroke="#7a3f34" stroke-width="4" fill="none" stroke-linecap="round"/>`, tear: true },
      surprised: { eyes: `<circle cx="124" cy="164" r="9"/><circle cx="176" cy="164" r="9"/>`, brows: `M110 136 q14 -10 28 -2 M162 134 q14 -8 28 2`, mouth: `<ellipse cx="150" cy="214" rx="9" ry="11" fill="#7a3f34"/>`, blush: .4 },
      thinking:  { eyes: `<ellipse cx="128" cy="164" rx="7" ry="6"/><ellipse cx="180" cy="164" rx="7" ry="6"/><path d="M116 158 h18 M168 158 h18" stroke="${L.skin}" stroke-width="5"/>`, brows: `M110 144 q14 -4 28 -2 M162 138 q14 -8 28 0`, mouth: `<path d="M140 212 h18" stroke="#7a3f34" stroke-width="4" stroke-linecap="round"/>` },
    }[expr] || {};
    const glasses = L.glasses ? `<g fill="none" stroke="#3a3330" stroke-width="4"><rect x="104" y="148" width="40" height="32" rx="10"/><rect x="156" y="148" width="40" height="32" rx="10"/><path d="M144 162 h12"/></g>` : "";
    return `<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      ${back}
      <path d="M40 420 Q46 300 150 292 Q254 300 260 420 Z" fill="${L.outfit}"/>
      <path d="M118 298 L150 340 L182 298 Q150 290 118 298 Z" fill="${L.outfit2}"/>
      ${L.accent === "headphones" ? `<path d="M96 312 q54 40 108 0" stroke="#2f3440" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="96" cy="312" r="14" fill="#2f3440"/><circle cx="204" cy="312" r="14" fill="#2f3440"/>` : ""}
      ${L.accent === "scarf" ? `<path d="M104 300 q46 30 92 0 l6 18 q-52 34 -104 0 z" fill="#73816a"/><rect x="168" y="312" width="22" height="60" rx="6" fill="#73816a"/>` : ""}
      ${L.accent === "lanyard" ? `<path d="M124 300 L148 380 L176 300" stroke="#2f6f9a" stroke-width="5" fill="none"/><rect x="134" y="376" width="30" height="38" rx="4" fill="#fff" stroke="#2f6f9a" stroke-width="3"/>` : ""}
      <rect x="132" y="240" width="36" height="56" rx="14" fill="${L.skin}"/><rect x="132" y="250" width="36" height="20" fill="${shade}"/>
      <ellipse cx="88" cy="174" rx="12" ry="18" fill="${L.skin}"/><ellipse cx="212" cy="174" rx="12" ry="18" fill="${L.skin}"/>
      <path d="M88 150 Q88 248 150 256 Q212 248 212 150 Q212 92 150 90 Q88 92 88 150 Z" fill="${L.skin}"/>
      ${E.blush ? `<ellipse cx="110" cy="196" rx="15" ry="8" fill="#e58f86" opacity="${E.blush}"/><ellipse cx="190" cy="196" rx="15" ry="8" fill="#e58f86" opacity="${E.blush}"/>` : ""}
      <g fill="#2b2422">${E.eyes}</g>
      ${expr === "neutral" || expr === "soft" || expr === "surprised" ? `<circle cx="127" cy="160" r="2.6" fill="#fff"/><circle cx="179" cy="160" r="2.6" fill="#fff"/>` : ""}
      <path d="${E.brows}" stroke="${L.hair}" stroke-width="${browW}" fill="none" stroke-linecap="round"/>
      ${L.gender === "f" && expr !== "happy" ? `<path d="M117 159 l-7 -3 M118 155 l-5 -5 M183 159 l7 -3 M182 155 l5 -5" stroke="#2b2422" stroke-width="2.5" stroke-linecap="round"/>` : ""}
      <path d="M150 176 q-4 14 0 20" stroke="#00000022" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${E.mouth.replace(/#7a3f34/g, lip)}
      ${E.tear ? `<path d="M180 178 q-5 12 0 18 q5 -6 0 -18" fill="#9cc7e8"/>` : ""}
      ${front}${glasses}
    </svg>`;
  }

  // ---------- Biểu tượng vật phẩm ----------
  const I = {
    I_OLD_NOVEL: `<rect x="14" y="12" width="36" height="44" rx="3" fill="#8a5f4b"/><rect x="18" y="12" width="4" height="44" fill="#6d4a3a"/><rect x="26" y="20" width="18" height="4" fill="#e8d9b8"/><rect x="26" y="28" width="12" height="3" fill="#e8d9b8"/><rect x="47" y="14" width="5" height="40" fill="#f4ead6"/>`,
    I_SPICE_JAR: `<rect x="20" y="22" width="24" height="32" rx="6" fill="#e9dcc6" stroke="#8a6a56" stroke-width="2"/><rect x="18" y="14" width="28" height="10" rx="3" fill="#b66d5a"/><rect x="22" y="34" width="20" height="16" rx="3" fill="#c9733a"/><circle cx="28" cy="40" r="2" fill="#7a3f22"/><circle cx="36" cy="44" r="2" fill="#5f7d3c"/>`,
    I_APRON: `<path d="M22 14 h20 v10 l10 6 v26 h-40 v-26 l10 -6 z" fill="#f4e4dd"/><path d="M12 30 h40" stroke="#b66d5a" stroke-width="3"/><g fill="#b66d5a">${[0, 1, 2].map((i) => `<rect x="${16 + i * 12}" y="34" width="6" height="22"/>`).join("")}</g><rect x="26" y="40" width="12" height="8" rx="2" fill="#fff" stroke="#b66d5a"/>`,
    I_VINYL: `<circle cx="32" cy="32" r="24" fill="#2a2628"/><circle cx="32" cy="32" r="18" fill="none" stroke="#3d383a" stroke-width="2"/><circle cx="32" cy="32" r="12" fill="none" stroke="#3d383a" stroke-width="2"/><circle cx="32" cy="32" r="7" fill="#b66d5a"/><circle cx="32" cy="32" r="2" fill="#f4e4dd"/>`,
    I_SKETCHBOOK: `<rect x="12" y="14" width="40" height="40" rx="3" fill="#73816a"/><rect x="16" y="18" width="32" height="32" fill="#fbf6ec"/><path d="M20 42 q8 -14 14 -4 q6 -10 10 2" stroke="#8a6a56" stroke-width="2" fill="none"/>${[0, 1, 2, 3, 4].map((i) => `<circle cx="${18 + i * 7}" cy="12" r="2.5" fill="none" stroke="#5c5c5c" stroke-width="1.5"/>`).join("")}`,
    I_WATERCOLOR: `<rect x="10" y="20" width="44" height="26" rx="4" fill="#fff" stroke="#8a8a8a" stroke-width="2"/>${["#e05a4f", "#f2c14e", "#5fae6e", "#4f86c6", "#9b6bc4", "#e58fb5"].map((c, i) => `<ellipse cx="${17 + (i % 3) * 15}" cy="${28 + ((i / 3) | 0) * 11}" rx="5" ry="4" fill="${c}"/>`).join("")}<path d="M46 10 l6 6 l-14 14 l-6 0 l0 -6 z" fill="#c9a46e"/>`,
    I_SUCCULENT: `<path d="M18 40 h28 l-4 16 h-20 z" fill="#c26e47"/><rect x="16" y="36" width="32" height="6" rx="2" fill="#a85a38"/><g fill="#7fae8e"><ellipse cx="32" cy="28" rx="6" ry="12"/><ellipse cx="22" cy="32" rx="5" ry="10" transform="rotate(-40 22 32)"/><ellipse cx="42" cy="32" rx="5" ry="10" transform="rotate(40 42 32)"/></g><ellipse cx="32" cy="30" rx="3" ry="7" fill="#a6cdb0"/>`,
    I_PRESSED_FLOWER: `<rect x="22" y="8" width="20" height="48" rx="2" fill="#f4ead6" stroke="#c9a46e" stroke-width="2"/><path d="M32 46 v-18" stroke="#73816a" stroke-width="2"/><g fill="#e58fb5"><circle cx="32" cy="22" r="4"/><circle cx="27" cy="25" r="4"/><circle cx="37" cy="25" r="4"/><circle cx="29" cy="30" r="4"/><circle cx="35" cy="30" r="4"/></g><circle cx="32" cy="26" r="2.5" fill="#f2c14e"/><path d="M32 56 v6" stroke="#b66d5a" stroke-width="2"/>`,
    I_FILM_CAMERA: `<rect x="8" y="20" width="48" height="30" rx="5" fill="#f2c14e"/><rect x="8" y="26" width="48" height="6" fill="#2a2628"/><circle cx="32" cy="36" r="10" fill="#2a2628"/><circle cx="32" cy="36" r="5" fill="#4f86c6"/><rect x="12" y="16" width="12" height="6" rx="2" fill="#2a2628"/><rect x="44" y="22" width="8" height="5" fill="#fff" opacity=".7"/>`,
    I_GAMEPAD: `<path d="M14 26 q-8 0 -8 12 q0 14 10 14 q6 0 10 -8 h12 q4 8 10 8 q10 0 10 -14 q0 -12 -8 -12 z" fill="#c9b6e4"/><path d="M18 34 h8 M22 30 v8" stroke="#5a4a7a" stroke-width="3" stroke-linecap="round"/><circle cx="42" cy="32" r="2.5" fill="#e58fb5"/><circle cx="47" cy="37" r="2.5" fill="#7fc1b6"/>`,
    I_COFFEE_BEANS: `<path d="M16 16 h32 l-3 40 h-26 z" fill="#c9a46e"/><rect x="16" y="12" width="32" height="8" rx="2" fill="#8a6a56"/><rect x="22" y="28" width="20" height="16" rx="3" fill="#f4ead6"/><ellipse cx="29" cy="36" rx="3" ry="4.5" fill="#5a3a28"/><ellipse cx="36" cy="36" rx="3" ry="4.5" fill="#5a3a28"/>`,
    I_HEADBAND: `<ellipse cx="32" cy="34" rx="24" ry="12" fill="none" stroke="#4f86c6" stroke-width="8"/><path d="M14 30 h36" stroke="#fff" stroke-width="2" stroke-dasharray="4 4"/>`,
    I_STAR_MAP: `<rect x="8" y="12" width="48" height="40" rx="3" fill="#2b3250"/>${[[16, 22], [26, 30], [36, 20], [46, 28], [40, 42], [20, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#ffe6a3"/>`).join("")}<path d="M16 22 L26 30 L36 20 L46 28 L40 42" stroke="#ffe6a3" stroke-width="1" fill="none" opacity=".7"/><rect x="6" y="10" width="52" height="4" rx="2" fill="#8a6a56"/><rect x="6" y="50" width="52" height="4" rx="2" fill="#8a6a56"/>`,
    I_FOUNTAIN_PEN: `<path d="M44 8 l12 12 l-26 26 l-12 -12 z" fill="#2b3250"/><path d="M18 34 l12 12 l-14 6 l-4 -4 z" fill="#c9a46e"/><path d="M12 52 l6 -6" stroke="#2a2628" stroke-width="2"/><rect x="40" y="14" width="10" height="3" fill="#c9a46e" transform="rotate(45 45 15)"/>`,
    I_CAT_WAND: `<path d="M12 56 L40 20" stroke="#8a6a56" stroke-width="4" stroke-linecap="round"/><path d="M40 20 q10 -14 16 -6 q-8 2 -10 10" fill="#e58fb5"/><path d="M40 20 q2 -14 10 -12 q-6 6 -6 14" fill="#f2c14e"/><path d="M40 20 q14 -2 14 6 q-8 -4 -14 0" fill="#7fc1b6"/>`,
    I_LETTER: `<rect x="8" y="16" width="48" height="34" rx="3" fill="#f4ead6" stroke="#c9a46e" stroke-width="2"/><path d="M8 18 L32 36 L56 18" stroke="#c9a46e" stroke-width="2" fill="none"/><path d="M32 42 c-6 -6 -12 -1 -6 4 l6 5 l6 -5 c6 -5 0 -10 -6 -4" fill="#b66d5a"/>`,
    I_SCARF: `<path d="M12 18 q20 12 40 0 v10 q-20 12 -40 0 z" fill="#b66d5a"/><rect x="34" y="26" width="12" height="28" rx="3" fill="#b66d5a"/><g stroke="#f4e4dd" stroke-width="2">${[0, 1, 2].map((i) => `<line x1="36" y1="${32 + i * 7}" x2="44" y2="${32 + i * 7}"/>`).join("")}</g><path d="M36 54 v6 M40 54 v6 M44 54 v6" stroke="#b66d5a" stroke-width="2"/>`,
    I_ENERGY_DRINK: `<rect x="20" y="10" width="24" height="46" rx="5" fill="#2a2628"/><rect x="20" y="10" width="24" height="5" rx="2" fill="#9a9a9a"/><path d="M34 20 l-8 14 h7 l-3 12 l10 -16 h-7 l4 -10 z" fill="#c6f24e"/>`,
  };
  function item(id) {
    return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${I[id] || `<circle cx="32" cy="32" r="20" fill="#e8dfd6"/>`}</svg>`;
  }

  // Bóng dáng trung tính, dùng khi người chơi chưa chọn giới tính
  function silhouette() {
    return `<svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      <path d="M40 420 Q46 300 150 292 Q254 300 260 420 Z" fill="#2c2a2e" opacity=".72"/>
      <rect x="130" y="236" width="40" height="64" rx="16" fill="#2c2a2e" opacity=".72"/>
      <ellipse cx="150" cy="168" rx="66" ry="82" fill="#2c2a2e" opacity=".72"/>
      <text x="150" y="190" text-anchor="middle" font-family="Georgia, serif" font-size="64" fill="#f4e4dd" opacity=".85">?</text></svg>`;
  }

  const api = { scene, portrait, item, silhouette, locations: Object.keys(SCENES) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RapportiaArt = api;
})(typeof window !== "undefined" ? window : globalThis);
