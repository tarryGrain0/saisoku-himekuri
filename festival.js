// Scrolling backdrop of December events. Each scene is drawn in a 400x860
// viewBox whose region (50,280)-(350,665) sits exactly behind the calendar,
// so artwork is placed in the strips that stay visible around it.
(() => {
  "use strict";

  const VIEW_W = 400;
  const VIEW_H = 860;
  const HOLE_X = 50;
  const HOLE_Y = 280;
  const HOLE_W = 300;
  const GROUND_Y = 770;

  const INK = "#3b2a20";
  const SKIN = "#f2c9a0";
  const RED = "#d2452c";
  const WHITE = "#f6f0e2";

  const f = (n) => Number(n.toFixed(1));
  const SMALL_KANA = new Set("ぁぃぅぇぉっゃゅょァィゥェォッャュョ");

  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // SVG has no reliable vertical writing, so stack one glyph per line.
  function vtext(text, x, y, size, fill, { step = size * 1.12, cls = "f-sign" } = {}) {
    return [...text].map((ch, i) => {
      const cy = f(y + i * step);
      let extra = "";
      let cx = x;
      let py = cy;
      if (ch === "ー") extra = ` transform="rotate(90 ${x} ${f(cy - size * 0.36)})"`;
      if (SMALL_KANA.has(ch)) { cx = f(x + size * 0.14); py = f(cy - size * 0.14); }
      return `<text class="${cls}" x="${cx}" y="${py}" font-size="${size}" fill="${fill}" text-anchor="middle"${extra}>${ch}</text>`;
    }).join("");
  }

  function quadPoint([x0, y0], [x1, y1], [x2, y2], t) {
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
  }

  function along(p0, p1, p2, count, draw) {
    return Array.from({ length: count }, (_, i) => draw(quadPoint(p0, p1, p2, (i + 0.5) / count), i)).join("");
  }

  function polygonPoints(cx, cy, r, sides, rotation = 0) {
    return Array.from({ length: sides }, (_, i) => {
      const a = rotation + (i / sides) * Math.PI * 2;
      return `${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`;
    }).join(" ");
  }

  function starPath(cx, cy, outer, inner) {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? inner : outer;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      return `${f(cx + Math.cos(a) * r)},${f(cy + Math.sin(a) * r)}`;
    });
    return `M${pts.join("L")}Z`;
  }

  // Utility pole on the left edge; its wires run to the next scene's pole.
  function pole(night = false) {
    const wood = night ? "#2f2824" : "#5a4636";
    return `
      <rect x="3" y="110" width="10" height="662" fill="${wood}"/>
      <rect x="3" y="110" width="3" height="662" fill="#fff" opacity=".08"/>
      <rect x="-16" y="168" width="48" height="5" fill="${wood}"/>
      <circle cx="-12" cy="165" r="3" fill="#e8e2d6"/><circle cx="28" cy="165" r="3" fill="#e8e2d6"/>
      ${[330, 380, 430, 480].map((y, i) => `<rect x="${i % 2 ? 12 : -2}" y="${y}" width="6" height="2.5" fill="#777"/>`).join("")}
      <rect x="0" y="560" width="16" height="64" fill="${night ? "#d8d2c6" : "#f4efe4"}" stroke="${INK}" stroke-width="1"/>
      ${vtext("丸福商店", 8, 574, 10, "#2b2320", { step: 14 })}`;
  }

  function wires(night = false) {
    const color = night ? "#16121a" : "#3b3430";
    return `<path d="M-12 166 Q200 206 388 166 M28 166 Q214 212 428 166" fill="none" stroke="${color}" stroke-width="1.3"/>`;
  }

  function face(cx, cy, { mood = "smile", cheeks = false } = {}) {
    const eyes = mood === "happy" || mood === "drunk"
      ? `<path d="M${cx - 4.5} ${cy} q1.6 -1.8 3.2 0 M${cx + 1.3} ${cy} q1.6 -1.8 3.2 0" stroke="${INK}" stroke-width="1.1" fill="none"/>`
      : `<circle cx="${cx - 3}" cy="${cy}" r="1.1" fill="${INK}"/><circle cx="${cx + 3}" cy="${cy}" r="1.1" fill="${INK}"/>`;
    const mouth = mood === "drunk"
      ? `<ellipse cx="${cx}" cy="${cy + 4.4}" rx="2.4" ry="1.6" fill="#8a2c22"/>`
      : `<path d="M${cx - 2.6} ${cy + 3.6} q2.6 2.6 5.2 0" stroke="${INK}" stroke-width="1.1" fill="none"/>`;
    const blush = cheeks ? `<circle cx="${cx - 5}" cy="${cy + 2.6}" r="2" fill="#ef7f6e" opacity=".75"/><circle cx="${cx + 5}" cy="${cy + 2.6}" r="2" fill="#ef7f6e" opacity=".75"/>` : "";
    return eyes + mouth + blush;
  }

  function lantern(x, y, char) {
    return `
      <circle cx="${x}" cy="${y + 28}" r="38" fill="url(#fx-glow)"/>
      <path d="M${x} ${y - 6} V${y}" stroke="#1d1512" stroke-width="1.5"/>
      <rect x="${x - 9}" y="${y}" width="18" height="5" fill="#1d1512"/>
      <path d="M${x - 17} ${y + 5} Q${x - 23} ${y + 28} ${x - 17} ${y + 51} H${x + 17} Q${x + 23} ${y + 28} ${x + 17} ${y + 5} Z" fill="url(#fx-lantern)"/>
      ${[14, 24, 34, 44].map((dy) => `<path d="M${x - 19.5} ${y + dy} Q${x} ${y + dy + 3} ${x + 19.5} ${y + dy}" stroke="#7a160c" stroke-width=".8" fill="none" opacity=".45"/>`).join("")}
      <rect x="${x - 9}" y="${y + 51}" width="18" height="5" fill="#1d1512"/>
      <text class="f-sign" x="${x}" y="${y + 36}" font-size="21" fill="#1d1512" text-anchor="middle">${char}</text>`;
  }

  function balloon(x, y, color, label, bannerTop) {
    const height = [...label].length * 16 + 14;
    return `
      <path d="M${x} ${y + 17} V${bannerTop}" stroke="#6b5a4a" stroke-width="1"/>
      <circle class="o" cx="${x}" cy="${y}" r="17" fill="${color}"/>
      <ellipse cx="${x - 6}" cy="${y - 6}" rx="5" ry="3" fill="#fff" opacity=".45"/>
      <rect x="${x - 11}" y="${bannerTop}" width="22" height="${height}" fill="#f8f3e8" stroke="${RED}" stroke-width="2"/>
      ${vtext(label, x, bannerTop + 19, 13, "#c7362a", { step: 16 })}`;
  }

  function snowDrifts(seed, y = 766) {
    const rand = seeded(seed);
    let d = `M-2 ${y + 8}`;
    for (let x = -2; x < 402; x += 22) d += ` Q${f(x + 11)} ${f(y - 4 - rand() * 5)} ${f(x + 22)} ${y + 2}`;
    return `<path d="${d} V${y + 14} H-2 Z" fill="#f4f7fb"/>`;
  }

  function stars(seed, count, area) {
    const rand = seeded(seed);
    return Array.from({ length: count }, () => {
      const x = area.x + rand() * area.w;
      const y = area.y + rand() * area.h;
      const r = 0.6 + rand() * 1.3;
      return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#fff" opacity="${f(0.45 + rand() * 0.55)}"/>`;
    }).join("");
  }

  function kadomatsu(left) {
    return `<g transform="translate(${left - 348} 0)">
      <path class="o" d="M366 610 L366 720 H382 L382 604 Z" fill="#5b8a3a"/>
      <path class="o" d="M366 610 L382 604 L382 612 Z" fill="#d7e6a6"/>
      <path class="o" d="M352 640 L352 720 H366 L366 634 Z" fill="#679a43"/>
      <path class="o" d="M352 640 L366 634 L366 642 Z" fill="#d7e6a6"/>
      <path class="o" d="M382 650 L382 720 H396 L396 644 Z" fill="#679a43"/>
      <path class="o" d="M382 650 L396 644 L396 652 Z" fill="#d7e6a6"/>
      ${[356, 368, 380, 392].map((x, i) => `<path d="M${x - 10} ${712 - (i % 2) * 6} l10 -8 l10 8 l-10 -3 z" fill="#2e5e3c"/>`).join("")}
      ${[[350, 704], [354, 700], [396, 702]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#d23c2a"/>`).join("")}
      <rect class="o" x="348" y="716" width="52" height="56" fill="url(#fx-straw)"/>
      <path d="M348 730 H400 M348 756 H400" stroke="#6b4426" stroke-width="3"/>
    </g>`;
  }

  const DEFS = `
    <defs>
      <pattern id="fx-stripe-rw" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="7" height="10" fill="${RED}"/><rect x="7" width="7" height="10" fill="${WHITE}"/></pattern>
      <pattern id="fx-stripe-pink" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="7" height="10" fill="#e9879d"/><rect x="7" width="7" height="10" fill="#fff6f0"/></pattern>
      <pattern id="fx-kouhaku" width="20" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#d23c2a"/><rect x="10" width="10" height="10" fill="#fbf7ef"/></pattern>
      <pattern id="fx-wrap" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fbf6ea"/><path d="M0 8 L8 0" stroke="#c7362a" stroke-width="1.4"/><circle cx="2" cy="2" r=".9" fill="#2f4c7e"/></pattern>
      <pattern id="fx-lattice" width="7" height="14" patternUnits="userSpaceOnUse"><rect width="7" height="14" fill="#ffd27a"/><rect width="1.6" height="14" fill="#4a3326"/></pattern>
      <pattern id="fx-straw" width="8" height="6" patternUnits="userSpaceOnUse"><rect width="8" height="6" fill="#d9b56a"/><path d="M0 5 H8" stroke="#a9853f" stroke-width="1"/></pattern>
      <radialGradient id="fx-lantern" cx=".45" cy=".42" r=".65"><stop offset="0" stop-color="#ff9a68"/><stop offset=".55" stop-color="#e2452b"/><stop offset="1" stop-color="#a3261a"/></radialGradient>
      <radialGradient id="fx-glow"><stop offset="0" stop-color="#ff8a52" stop-opacity=".45"/><stop offset="1" stop-color="#ff8a52" stop-opacity="0"/></radialGradient>
      <radialGradient id="fx-warm"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
      <radialGradient id="fx-hinode"><stop offset="0" stop-color="#fffbe8"/><stop offset=".55" stop-color="#ffd25a"/><stop offset="1" stop-color="#ff9a3c"/></radialGradient>
      <radialGradient id="fx-dawn"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset=".45" stop-color="#ffc56e" stop-opacity=".35"/><stop offset="1" stop-color="#ffb35a" stop-opacity="0"/></radialGradient>
      <radialGradient id="fx-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a0"/><stop offset=".7" stop-color="#f7a24f"/><stop offset="1" stop-color="#f08a3e"/></radialGradient>
    </defs>`;

  const shiwasu = () => `
    ${pole()}
    <path d="M8 192 Q204 236 400 192" fill="none" stroke="#5a4636" stroke-width="1.3"/>
    ${along([8, 192], [204, 236], [400, 192], 15, ([x, y], i) => `<path d="M${f(x - 7)} ${f(y)} h14 l-7 15 z" fill="${["#d2452c", "#f0b43c", "#2f6fb3", WHITE, "#4c9a5b"][i % 5]}"/>`)}
    ${wires()}
    <path d="M12 228 L66 244 M334 244 L396 228" stroke="#5a4636" stroke-width="1.3"/>
    <rect class="o" x="64" y="238" width="272" height="34" rx="2" fill="#f8f2e4"/>
    <text class="f-sign" x="203" y="264" font-size="23" fill="#c7362a" text-anchor="middle" letter-spacing="4">歳末大売出し</text>

    <path d="M22 298 V772" stroke="#8a6a48" stroke-width="3"/>
    <path d="M16 304 H50" stroke="#8a6a48" stroke-width="3" stroke-linecap="round"/>
    <rect x="24" y="306" width="23" height="190" fill="${RED}"/>
    ${[316, 356, 396, 436, 476].map((y) => `<rect x="20.5" y="${y}" width="5" height="8" fill="${WHITE}"/>`).join("")}
    ${vtext("大売出し", 35.5, 342, 17, "#fff", { step: 21 })}

    <rect class="o" x="338" y="560" width="70" height="212" fill="#d8c29d"/>
    <rect class="o" x="370" y="572" width="24" height="80" fill="#f6efe0"/>
    ${vtext("八百屋", 382, 594, 14, "#2b2320", { step: 19 })}
    <path class="o" d="M328 676 H410 L416 700 H322 Z" fill="url(#fx-stripe-rw)"/>
    <rect x="340" y="700" width="68" height="36" fill="#5b4636" opacity=".35"/>
    <path class="o" d="M374 736 L366 706 L372 704 L380 735 Z" fill="#f6f4ec"/>
    <path d="M370 706 l-6 -10 M372 704 l2 -11 M371 705 l9 -8" stroke="#4c8a3a" stroke-width="2.4" stroke-linecap="round"/>
    <path class="o" d="M386 736 L384 704 L390 703 L393 735 Z" fill="#f6f4ec"/>
    <path d="M387 704 l-4 -10 M389 703 l5 -9" stroke="#4c8a3a" stroke-width="2.4" stroke-linecap="round"/>
    <rect class="o" x="338" y="736" width="30" height="34" fill="#b0824e"/>
    <rect class="o" x="370" y="736" width="34" height="34" fill="#b0824e"/>
    ${[[345, 733], [353, 731], [361, 733], [349, 726], [357, 725]].map(([x, y]) => `<circle class="o" cx="${x}" cy="${y}" r="4.6" fill="#f08a24"/>`).join("")}
    <circle class="o" cx="398" cy="730" r="9" fill="#8cbf5a"/>
    <rect class="o" x="344" y="748" width="20" height="11" fill="#fff"/>
    <text class="f-sign" x="354" y="757" font-size="7.5" fill="#c7362a" text-anchor="middle">特価</text>

    <rect class="o" x="60" y="722" width="122" height="6" fill="#8a5a35"/>
    <rect x="62" y="728" width="118" height="42" fill="url(#fx-kouhaku)"/>
    <rect class="o" x="96" y="736" width="50" height="24" fill="#fbf8f0"/>
    <text class="f-sign" x="121" y="753" font-size="12.5" fill="#c7362a" text-anchor="middle">福引所</text>
    <path d="M78 722 L92 702 L106 722" stroke="#6b4426" stroke-width="3" fill="none"/>
    <polygon class="o" points="${polygonPoints(92, 700, 19, 8, Math.PI / 8)}" fill="#c7362a"/>
    <polygon points="${polygonPoints(92, 700, 11, 8, Math.PI / 8)}" fill="#e46a48"/>
    <circle cx="92" cy="700" r="3" fill="#f0c24c"/>
    <path d="M92 700 L116 688" stroke="#6b4426" stroke-width="3" stroke-linecap="round"/>
    <circle class="o" cx="117" cy="687" r="3.4" fill="#f0c24c"/>
    <circle class="o" cx="122" cy="718" r="3.4" fill="#f2c94c"/>
    <path class="o" d="M146 720 q0 -15 10 -17 q10 2 10 17 z" fill="#e8b93a"/>
    <path d="M156 703 L150 690" stroke="#6b4426" stroke-width="3.2" stroke-linecap="round"/>

    <path d="M220 712 h22 M214 724 h24 M222 736 h18" stroke="#8b7a68" stroke-width="2" stroke-linecap="round"/>
    <path d="M276 744 L262 755 L252 750" stroke="${SKIN}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="250" cy="751" rx="5.5" ry="2.2" fill="#6b4426"/>
    <path d="M288 744 L300 757 L300 767" stroke="${SKIN}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="303" cy="768" rx="6" ry="2.2" fill="#6b4426"/>
    <path d="M278 714 L263 725" stroke="#2c2826" stroke-width="7" stroke-linecap="round"/>
    <circle cx="261" cy="727" r="3.2" fill="${SKIN}"/>
    <path class="o" d="M273 712 Q284 704 295 711 L302 743 Q286 751 268 747 Z" fill="#2c2826"/>
    <path d="M279 711 L293 713 L289 745 L282 745 Z" fill="#d9822b"/>
    <path d="M293 714 L307 724" stroke="#2c2826" stroke-width="7" stroke-linecap="round"/>
    <circle cx="309" cy="725" r="3.2" fill="${SKIN}"/>
    <circle class="o" cx="289" cy="699" r="9" fill="${SKIN}"/>
    <path d="M283 694 q3 -2.5 7 -1" stroke="#fff" stroke-width="1.6" fill="none" opacity=".7"/>
    <circle cx="293" cy="698" r="1.1" fill="${INK}"/>
    <ellipse cx="295" cy="703.5" rx="1.7" ry="1.3" fill="#8a2c22"/>
    <path d="M277 690 q-2.4 4.4 0 5.6 q2.4 -1.2 0 -5.6 z" fill="#7cc0ef"/>
    <path d="M272 698 q-2 3.6 0 4.6 q2 -1 0 -4.6 z" fill="#7cc0ef"/>`;

  const bonus = () => `
    ${balloon(28, 200, RED, "御歳暮承ります", 236)}
    ${balloon(372, 188, "#f0b43c", "冬のボーナス大奉仕", 226)}
    ${pole()}${wires()}
    <rect class="o" x="44" y="420" width="312" height="352" fill="#e7d9bd"/>
    <rect x="44" y="664" width="312" height="9" fill="#b9a587"/>
    <rect class="o" x="62" y="690" width="86" height="60" fill="#ffe2a0"/>
    <rect class="o" x="252" y="690" width="86" height="60" fill="#ffe2a0"/>
    <rect class="o" x="70" y="724" width="28" height="22" fill="url(#fx-wrap)"/>
    <rect x="80" y="724" width="8" height="22" fill="#fff"/>
    ${vtext("御歳暮", 84, 731, 5.4, "#c7362a", { step: 6.2 })}
    <rect class="o" x="104" y="712" width="32" height="34" fill="#2f4c7e"/>
    <path d="M120 712 V746 M104 729 H136" stroke="#f0c24c" stroke-width="2"/>
    <path d="M114 708 q6 -6 6 4 q0 -10 6 -4" stroke="#f0c24c" stroke-width="2" fill="none"/>
    <rect class="o" x="262" y="726" width="34" height="20" fill="#f6f0e2"/>
    <rect class="o" x="266" y="708" width="26" height="18" fill="#c7362a"/>
    <path d="M279 708 V746" stroke="#f0c24c" stroke-width="2"/>
    <rect class="o" x="302" y="716" width="28" height="30" fill="url(#fx-wrap)"/>
    <rect class="o" x="302" y="700" width="22" height="12" fill="#fff"/>
    <text class="f-sign" x="313" y="709" font-size="7" fill="#c7362a" text-anchor="middle">特選</text>
    <rect class="o" x="164" y="694" width="72" height="78" fill="#3a3330"/>
    <path d="M200 694 V772" stroke="#8b7f70" stroke-width="2"/>
    <path d="M172 700 L186 700 L176 760 L168 760 Z M206 700 L220 700 L210 760 L204 760 Z" fill="#fff" opacity=".08"/>
    <path class="o" d="M154 676 H246 L252 692 H148 Z" fill="#c7362a"/>
    <text class="f-sign" x="200" y="688.5" font-size="10.5" fill="#fff" text-anchor="middle" letter-spacing="2">丸福百貨店</text>
    <rect x="44" y="752" width="312" height="20" fill="#bfae92"/>

    <path d="M112 746 L111 767 M123 746 L125 767" stroke="${SKIN}" stroke-width="3.4"/>
    <path d="M107 768 h7 M121 768 h7" stroke="#5a2a2a" stroke-width="3" stroke-linecap="round"/>
    <path class="o" d="M108 709 Q117 704 126 709 L131 749 H103 Z" fill="#9a5b74"/>
    <rect class="o" x="104" y="716" width="26" height="19" fill="url(#fx-wrap)"/>
    <path d="M117 716 V735 M104 725.5 H130" stroke="#c7362a" stroke-width="1.6"/>
    <circle cx="105" cy="726" r="2.6" fill="${SKIN}"/><circle cx="129" cy="726" r="2.6" fill="${SKIN}"/>
    <circle class="o" cx="117" cy="699" r="8" fill="${SKIN}"/>
    <path class="o" d="M108.5 700 q-2.5 -11 8.5 -12 q11 1 8.5 12 q-2 -6 -8.5 -6 q-6.5 0 -8.5 6 z" fill="#2b2320"/>
    ${[[110, 692], [114, 689], [120, 689], [124, 692]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#2b2320"/>`).join("")}
    ${face(117, 700)}

    <g transform="translate(34 0)">
    <path d="M206 746 L204 767 M218 746 L222 767" stroke="#3d3a40" stroke-width="5" stroke-linecap="round"/>
    <path d="M199 768 h8 M219 768 h8" stroke="#1f1a18" stroke-width="3" stroke-linecap="round"/>
    <path class="o" d="M202 708 Q212 703 222 708 L228 748 H196 Z" fill="#8a7d6c"/>
    <path d="M207 708 L212 716 L217 708 Z" fill="${WHITE}"/>
    <path d="M212 709 L209.5 720 L212 726 L214.5 720 Z" fill="#c7362a"/>
    <path d="M203 712 L198 733" stroke="#8a7d6c" stroke-width="6" stroke-linecap="round"/>
    <rect class="o" x="188" y="731" width="17" height="12" rx="2" fill="#6b4426"/>
    <path d="M221 711 L232 693" stroke="#8a7d6c" stroke-width="6" stroke-linecap="round"/>
    <g transform="rotate(14 236 682)">
      <rect class="o" x="229" y="671" width="14" height="21" fill="#f4ead2"/>
      ${vtext("賞与", 236, 680, 7, "#c7362a", { step: 8.5 })}
    </g>
    <circle class="o" cx="212" cy="698" r="8" fill="${SKIN}"/>
    ${face(212, 699, { mood: "happy" })}
    <ellipse class="o" cx="212" cy="691" rx="12" ry="3" fill="#4b3a2e"/>
    <path class="o" d="M204 691 Q204 681 212 681 Q220 681 220 691 Z" fill="#5b4636"/>
    <rect x="204.5" y="687" width="15" height="2.5" fill="#2b2320"/>
    <path d="M194 684 l-6 -3 M195 692 l-7 0 M228 704 l7 1" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>
    </g>`;

  const kanji = () => {
    const leaves = (cx, cy, seed, spread = 34) => {
      const rand = seeded(seed);
      return Array.from({ length: 16 }, () => {
        const r = 9 + rand() * 11;
        const x = Math.min(VIEW_W - r, Math.max(r, cx + (rand() - 0.5) * spread * 2));
        const y = cy + (rand() - 0.5) * spread * 2.4;
        const color = ["#c8432b", "#e0702e", "#e9a23b", "#b5352a"][Math.floor(rand() * 4)];
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${color}"/>`;
      }).join("");
    };
    return `
      ${pole()}${wires()}
      <path d="M-2 266 C60 254 118 222 152 200 L248 200 C282 222 340 254 402 266 Z" fill="#5a3c2a"/>
      <path d="M-2 266 C60 254 118 222 152 200 M402 266 C340 254 282 222 248 200" stroke="#7a5639" stroke-width="2.4" fill="none"/>
      <path d="M40 252 C110 236 150 222 200 222 C250 222 290 236 360 252 M90 238 C140 226 170 216 200 216 C230 216 260 226 310 238" stroke="#4a3022" stroke-width="1.4" fill="none" opacity=".7"/>
      <path d="M146 199 H254" stroke="#3a281c" stroke-width="8" stroke-linecap="round"/>
      <path d="M140 194 q-6 -8 2 -12 l6 10 z M260 194 q6 -8 -2 -12 l-6 10 z" fill="#3a281c"/>
      <rect x="-2" y="264" width="404" height="9" fill="#7c5a3c"/>
      ${Array.from({ length: 45 }, (_, i) => `<rect x="${i * 9}" y="273" width="4" height="5" fill="#e9dcc0"/>`).join("")}

      <path d="M10 772 C16 640 12 520 26 360" stroke="#5a3a26" stroke-width="8" fill="none"/>
      <path d="M24 420 L50 392 M20 500 L-6 470" stroke="#5a3a26" stroke-width="4"/>
      ${leaves(22, 330, 7)}${leaves(30, 450, 11, 26)}
      <path d="M392 772 C386 640 392 520 380 340" stroke="#5a3a26" stroke-width="8" fill="none"/>
      ${leaves(382, 320, 19)}
      ${[[70, 300], [334, 310], [120, 690], [24, 640], [376, 690]].map(([x, y], i) => `<path d="M${x} ${y} l4 -4 l4 4 l-4 5 z" fill="${["#c8432b", "#e9a23b"][i % 2]}" transform="rotate(${i * 37} ${x + 4} ${y})"/>`).join("")}

      <rect x="-2" y="752" width="404" height="320" fill="#3c5a37"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${i * 50 + 2}" y="752" width="8" height="320" fill="#6b4426"/>`).join("")}
      <rect x="-2" y="790" width="404" height="6" fill="#7b5130"/>
      <rect x="-2" y="836" width="404" height="6" fill="#7b5130"/>

      <rect x="236" y="652" width="4" height="92" fill="#6b4426"/>
      <rect x="320" y="652" width="4" height="92" fill="#6b4426"/>
      <rect class="o" x="240" y="656" width="80" height="80" fill="#fbf8f0"/>
      <text class="f-brush" x="280" y="727" font-size="66" fill="#1d1a18" text-anchor="middle">速</text>
      <circle cx="252" cy="730" r="1.6" fill="#1d1a18"/><circle cx="309" cy="668" r="1.2" fill="#1d1a18"/>

      <path class="o" d="M184 712 Q196 704 208 712 L214 744 H178 Z" fill="#5b3f7a"/>
      <path d="M186 713 L208 738 L200 744 L184 724 Z" fill="#d9a63e"/>
      <path d="M204 714 L219 706 M204 722 L227 714" stroke="#5b3f7a" stroke-width="6" stroke-linecap="round"/>
      <path d="M208 692 L238 722" stroke="#c9a36b" stroke-width="5" stroke-linecap="round"/>
      <path d="M235 718 Q246 722 247 734 Q236 732 233 722 Z" fill="#1d1a18"/>
      <circle cx="219" cy="705" r="3" fill="${SKIN}"/><circle cx="227" cy="713" r="3" fill="${SKIN}"/>
      <circle class="o" cx="194" cy="700" r="8.5" fill="${SKIN}"/>
      <path d="M188 696 q3 -2.4 6.6 -1.2" stroke="#fff" stroke-width="1.5" fill="none" opacity=".7"/>
      <circle cx="198.5" cy="700" r="1.1" fill="${INK}"/>
      <path d="M196 705 h4" stroke="${INK}" stroke-width="1.1"/>

      <rect x="-2" y="716" width="404" height="5" fill="#8a5a35"/>
      <rect x="-2" y="731" width="404" height="3.5" fill="#8a5a35"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${i * 50 + 1}" y="714" width="5" height="32" fill="#6b4426"/>`).join("")}
      <rect class="o" x="-2" y="744" width="404" height="10" fill="#9b6b3f"/>

      <path d="M362 700 V744 M388 700 V744" stroke="#6b4426" stroke-width="3"/>
      <rect class="o" x="356" y="560" width="38" height="142" fill="#fbf8f0"/>
      <rect x="359.5" y="563.5" width="31" height="135" fill="none" stroke="#c7362a" stroke-width="1.4"/>
      ${vtext("今年の漢字", 375, 588, 16, "#1d1a18", { step: 21, cls: "f-mincho" })}`;
  };

  const bonenkai = () => `
    ${stars(3, 26, { x: 0, y: 120, w: 400, h: 90 })}
    <rect class="o" x="352" y="282" width="56" height="490" fill="#2c2640"/>
    ${[[360, 300], [384, 300], [360, 340], [384, 380], [360, 420]].map(([x, y]) => `<rect x="${x}" y="${y}" width="12" height="16" fill="#ffd27a" opacity=".8"/>`).join("")}
    <rect x="364" y="448" width="30" height="132" rx="3" fill="#1a1626" stroke="#ff6fb1" stroke-width="1.5"/>
    ${vtext("スナック", 379, 474, 15, "#ff9fd0", { step: 27 })}
    <rect x="364" y="448" width="30" height="132" rx="3" fill="none" stroke="#ff6fb1" stroke-width="6" opacity=".18"/>
    ${pole(true)}${wires(true)}
    <path d="M8 204 Q204 236 400 204" fill="none" stroke="#1d1512" stroke-width="1.6"/>
    ${lantern(112, 222, "忘")}${lantern(204, 228, "年")}${lantern(296, 222, "会")}

    <rect class="o" x="28" y="560" width="324" height="212" fill="#3a2a22"/>
    <rect x="28" y="664" width="324" height="10" fill="#22170f"/>
    <rect class="o" x="54" y="690" width="88" height="58" fill="url(#fx-lattice)"/>
    <rect class="o" x="260" y="690" width="72" height="58" fill="url(#fx-lattice)"/>
    <circle cx="276" cy="712" r="7" fill="#6b3a22" opacity=".55"/><circle cx="300" cy="716" r="7" fill="#6b3a22" opacity=".55"/>
    <path d="M283 702 v-8 h7 v8 z" fill="#f2c94c" opacity=".8"/>
    <rect x="158" y="676" width="84" height="4" fill="#8a6a48"/>
    <rect x="160" y="722" width="80" height="50" fill="#f0b45a"/>
    <path d="M160 722 h80 M180 722 v50 M200 722 v50 M220 722 v50" stroke="#8a5a35" stroke-width="2"/>
    ${[0, 1, 2].map((i) => `<rect x="${161 + i * 27}" y="680" width="25" height="40" fill="#22325a"/>`).join("")}
    ${vtext("居", 173.5, 706, 15, WHITE)}${vtext("酒", 200.5, 706, 15, WHITE)}${vtext("屋", 227.5, 706, 15, WHITE)}
    <circle cx="200" cy="740" r="60" fill="url(#fx-warm)"/>
    <path d="M256 680 V686" stroke="#1d1512" stroke-width="1.4"/>
    <rect x="250" y="686" width="12" height="4" fill="#1d1512"/>
    <rect x="248" y="690" width="16" height="34" rx="7" fill="url(#fx-lantern)"/>
    ${vtext("焼鳥", 256, 704, 9, "#1d1512", { step: 11 })}
    <rect class="o" x="334" y="751" width="44" height="19" fill="#e2b12a"/>
    <rect class="o" x="338" y="732" width="40" height="19" fill="#e2b12a"/>
    ${[344, 352, 360, 368].map((x) => `<rect x="${x}" y="722" width="4.5" height="12" rx="2" fill="#5a3418"/>`).join("")}

    <path d="M16 752 V772 M40 752 V772" stroke="#8a6a48" stroke-width="3"/>
    <rect class="o" x="12" y="600" width="32" height="154" fill="#f3eee2"/>
    ${vtext("忘年会", 28, 624, 15, "#c7362a", { step: 18 })}
    ${vtext("承ります", 28, 682, 11, "#2b2320", { step: 14 })}

    <g transform="rotate(-8 104 770)">
      <path d="M98 742 L106 768 M110 742 L100 768" stroke="#3d3a40" stroke-width="5" stroke-linecap="round"/>
      <path d="M100 769 h8 M94 769 h8" stroke="#1f1a18" stroke-width="3" stroke-linecap="round"/>
      <path class="o" d="M93 708 Q104 703 115 708 L118 744 H90 Z" fill="#f1ece2"/>
      <path class="o" d="M93 708 L90 744 H97 L101 712 Z M115 708 L118 744 H111 L107 712 Z" fill="#4a4f63"/>
      <path d="M114 712 L127 734" stroke="#f1ece2" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M127 734 V744" stroke="#c7362a" stroke-width="1"/>
      <rect class="o" x="120" y="744" width="16" height="11" fill="#e8d6a8"/>
      <path d="M128 744 V755 M120 749.5 H136" stroke="#c7362a" stroke-width="1.2"/>
      <path d="M95 712 L84 696" stroke="#f1ece2" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="83" cy="694" r="3" fill="${SKIN}"/>
      <circle class="o" cx="104" cy="699" r="8.5" fill="${SKIN}"/>
      ${face(104, 700, { mood: "drunk", cheeks: true })}
      <rect x="95.5" y="692" width="17" height="3.6" fill="#c7362a"/>
      <path d="M112 693 q8 -2 10 -8 M112 695 q9 2 12 -3" stroke="#c7362a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </g>
    <text class="f-sign" x="132" y="690" font-size="10" fill="#fff" transform="rotate(-12 132 690)">ヒック</text>
    <path d="M74 706 q4 -6 8 0 t8 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".7"/>`;

  const toji = () => `
    <circle cx="300" cy="238" r="27" fill="url(#fx-sun)"/>
    ${[[88, 200], [116, 214], [146, 196]].map(([x, y]) => `<path d="M${x - 7} ${y - 3} q4 -3 7 2 q3 -5 7 -2" stroke="#2b2320" stroke-width="2" fill="none" stroke-linecap="round"/>`).join("")}
    ${pole()}${wires()}
    <path d="M354 772 L360 190 H384 L390 772 Z" fill="#8b8178"/>
    <path d="M360 190 H384" stroke="#5d5650" stroke-width="5"/>
    ${[240, 320, 420, 520].map((y) => `<path d="M${357 + (y - 190) * 0.006} ${y} H${387 - (y - 190) * 0.006}" stroke="#6d655d" stroke-width="3"/>`).join("")}
    ${vtext("松の湯", 372, 352, 15, WHITE, { step: 20 })}
    ${[[368, 176, 9], [352, 164, 11], [330, 158, 13], [304, 154, 15], [276, 156, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ece4d8" opacity=".75"/>`).join("")}

    <rect class="o" x="52" y="560" width="300" height="212" fill="#cdb78f"/>
    ${[680, 696, 712, 728, 744, 760].map((y) => `<path d="M52 ${y} H150 M250 ${y} H352" stroke="#a08560" stroke-width="1.5"/>`).join("")}
    <rect x="52" y="664" width="300" height="9" fill="#6b4c32"/>
    <rect x="160" y="676" width="80" height="4" fill="#6b4426"/>
    <rect x="162" y="722" width="76" height="50" fill="#f3d79a"/>
    <path d="M200 722 V772" stroke="#8a6a48" stroke-width="2"/>
    <rect x="163" y="680" width="36" height="44" fill="#22325a"/><rect x="201" y="680" width="36" height="44" fill="#22325a"/>
    <text class="f-sign" x="200" y="713" font-size="30" fill="${WHITE}" text-anchor="middle">ゆ</text>
    <path d="M258 756 V772 M280 756 V772" stroke="#6b4426" stroke-width="3"/>
    <rect class="o" x="252" y="686" width="34" height="72" fill="#f6d65a"/>
    ${vtext("本日", 263, 702, 9, "#2b2320", { step: 11 })}
    ${vtext("ゆず湯", 276, 702, 12, "#c7362a", { step: 15 })}
    <circle class="o" cx="264" cy="738" r="7" fill="#f2b630"/>
    <path d="M264 731 q4 -4 7 -2 q-3 3 -7 2" fill="#4c8a3a"/>
    <path class="o" d="M300 770 q-2 -16 16 -16 q18 0 16 16 z" fill="#3e6b3a"/>
    <path d="M316 755 V770 M308 757 q-2 6 0 13 M324 757 q2 6 0 13" stroke="#2c4f2a" stroke-width="1.2" fill="none"/>
    <path d="M314 754 q2 -5 6 -6" stroke="#5a3a26" stroke-width="2" fill="none"/>

    <path d="M104 744 L101 766 M114 744 L118 766" stroke="#f1ece2" stroke-width="3.4"/>
    <path d="M96 768 h9 M114 768 h9" stroke="#6b4426" stroke-width="3" stroke-linecap="round"/>
    <path class="o" d="M98 709 Q109 704 120 709 L123 746 H95 Z" fill="#2f4c7e"/>
    <path d="M100 709 L109 726 L118 709" stroke="#f1ece2" stroke-width="2" fill="none"/>
    <path d="M118 712 L126 726" stroke="#2f4c7e" stroke-width="6" stroke-linecap="round"/>
    <ellipse class="o" cx="132" cy="730" rx="11" ry="5" fill="#f2c94c"/>
    <path d="M124 728 q8 -6 16 0" fill="#fff"/>
    <circle class="o" cx="109" cy="699" r="8" fill="${SKIN}"/>
    <path class="o" d="M101 698 q0 -10 8 -10 q8 0 8 10 q-3 -4 -8 -4 q-5 0 -8 4 z" fill="#2b2320"/>
    ${face(109, 700, { mood: "happy" })}
    <path d="M98 708 q-4 10 2 16" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;

  const christmas = () => {
    const rand = seeded(42);
    const ornaments = [[22, 486], [44, 492], [14, 560], [52, 568], [30, 548], [8, 636], [44, 642], [60, 650], [24, 700], [56, 716], [4, 714], [36, 724]]
      .map(([x, y], i) => `<circle class="o" cx="${x}" cy="${y}" r="4.2" fill="${["#e0483a", "#f2c94c", "#4f8fe0", "#e0483a"][i % 4]}"/>`).join("");
    const cotton = Array.from({ length: 12 }, () => `<ellipse cx="${f(-6 + rand() * 76)}" cy="${f(500 + rand() * 240)}" rx="${f(4 + rand() * 4)}" ry="2.6" fill="#fff" opacity=".92"/>`).join("");
    return `
      ${stars(9, 20, { x: 0, y: 120, w: 400, h: 80 })}
      ${pole(true)}${wires(true)}
      <path d="M8 198 Q204 236 400 198" fill="none" stroke="#141020" stroke-width="1.2"/>
      ${along([8, 198], [204, 236], [400, 198], 22, ([x, y], i) => {
        const color = ["#ff5a4e", "#ffd24a", "#57c785", "#5aa8ff"][i % 4];
        return `<circle cx="${f(x)}" cy="${f(y + 4)}" r="7.5" fill="${color}" opacity=".28"/><circle cx="${f(x)}" cy="${f(y + 4)}" r="3.2" fill="${color}"/>`;
      })}
      <path d="M110 220 V244 M290 220 V244" stroke="#141020" stroke-width="1.2"/>
      <rect x="84" y="244" width="232" height="30" rx="3" fill="#c7362a" stroke="#f2c94c" stroke-width="2"/>
      <text class="f-sign" x="200" y="266" font-size="17" fill="#fff" text-anchor="middle" letter-spacing="2">メリークリスマス</text>
      <path d="M86 246 q57 -8 114 -2 q57 -6 114 2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>

      <rect class="o" x="206" y="600" width="180" height="172" fill="#f2e4cf"/>
      <rect x="206" y="664" width="180" height="9" fill="#d3b896"/>
      <path class="o" d="M204 676 H388 L394 694 H198 Z" fill="url(#fx-stripe-pink)"/>
      <path d="M200 676 q20 -6 40 0 q20 -6 40 0 q20 -6 40 0 q20 -6 40 0 q20 -6 50 0" stroke="#fff" stroke-width="4" fill="none"/>
      <rect class="o" x="222" y="700" width="120" height="54" fill="#fff0c8"/>
      <rect class="o" x="264" y="742" width="40" height="5" fill="#e2c8a0"/>
      <rect class="o" x="262" y="722" width="44" height="20" fill="#fffaf2"/>
      <path d="M262 726 q5.5 4 11 0 q5.5 4 11 0 q5.5 4 11 0 q5.5 4 11 0" stroke="#f3b8c4" stroke-width="2" fill="none"/>
      ${[268, 278, 290, 300].map((x) => `<circle cx="${x}" cy="720" r="3.2" fill="#e0483a"/>`).join("")}
      <path d="M284 718 l-5 -10 h10 z" fill="#e0483a"/><circle cx="284" cy="704" r="3" fill="#fff"/><circle cx="284" cy="709" r="2.4" fill="${SKIN}"/>
      <rect class="o" x="228" y="716" width="26" height="30" fill="#fff"/>
      ${vtext("予約", 241, 727, 8.5, "#c7362a", { step: 10 })}
      <rect class="o" x="356" y="560" width="30" height="96" fill="#fff6f0"/>
      ${vtext("洋菓子", 371, 584, 15, "#b4405a", { step: 22 })}

      <path d="M34 418 L66 500 H2 Z M34 466 L80 580 H-12 Z M34 534 L92 660 H-24 Z M34 606 L102 742 H-34 Z" fill="#2f6b45"/>
      <path d="M34 418 L66 500 H50 Z M34 466 L80 580 H62 Z M34 534 L92 660 H72 Z M34 606 L102 742 H80 Z" fill="#3f8a57"/>
      <path d="M8 488 L60 496 M-6 566 L72 574 M-18 646 L84 654 M-28 728 L94 736" stroke="#f2c94c" stroke-width="2" stroke-dasharray="4 3" fill="none"/>
      ${ornaments}${cotton}
      <path d="${starPath(34, 414, 12, 5)}" fill="#f7d24a" stroke="${INK}" stroke-width="1.2"/>
      <rect x="28" y="742" width="12" height="14" fill="#6b4426"/>
      <path class="o" d="M14 752 H54 L50 772 H18 Z" fill="#c7362a"/>
      <rect x="15" y="756" width="38" height="3" fill="#f2c94c"/>

      <path d="M160 744 L157 766 M171 744 L175 766" stroke="#3d3a40" stroke-width="5" stroke-linecap="round"/>
      <path d="M152 768 h8 M172 768 h8" stroke="#1f1a18" stroke-width="3" stroke-linecap="round"/>
      <path class="o" d="M154 708 Q165 703 176 708 L181 748 H149 Z" fill="#6b4a33"/>
      <path d="M156 708 q9 6 18 0 l2 6 q-11 6 -22 0 z" fill="#c7362a"/>
      <path d="M176 712 L186 730" stroke="#6b4a33" stroke-width="6" stroke-linecap="round"/>
      <path d="M187 730 V738" stroke="#c7362a" stroke-width="1"/>
      <rect class="o" x="178" y="738" width="20" height="15" fill="#fff"/>
      <path d="M188 738 V753 M178 745.5 H198" stroke="#c7362a" stroke-width="1.6"/>
      <circle class="o" cx="165" cy="698" r="8" fill="${SKIN}"/>
      ${face(165, 699, { mood: "happy", cheeks: true })}
      <path class="o" d="M157 692 L165 670 L173 692 Z" fill="#f2c94c"/>
      <path d="M159 686 L171 686 M161 680 L169 680" stroke="#c7362a" stroke-width="2"/>
      <circle cx="165" cy="669" r="3" fill="#fff"/>

      ${snowDrifts(5)}
      <path d="M200 676 q90 -8 194 0" stroke="#fff" stroke-width="3" fill="none" opacity=".9"/>`;
  };

  const toshinose = () => `
    ${pole()}${wires()}
    <path d="M12 226 L74 240 M326 240 L396 226" stroke="#5a4636" stroke-width="1.3"/>
    <rect class="o" x="72" y="236" width="256" height="36" rx="2" fill="#f8f2e4"/>
    ${vtext("町内会", 90, 249, 8.5, "#2b2320", { step: 9.4 })}
    <text class="f-sign" x="210" y="263" font-size="21" fill="#c7362a" text-anchor="middle" letter-spacing="3">餅つき大会</text>

    <rect x="40" y="688" width="320" height="84" fill="url(#fx-kouhaku)"/>
    <path d="M40 688 H360" stroke="#2b2320" stroke-width="2.4"/>
    ${[40, 120, 200, 280, 360].map((x) => `<path d="M${x} 688 q0 8 -4 12" stroke="#2b2320" stroke-width="1.4" fill="none"/>`).join("")}

    <path class="o" d="M172 734 Q176 752 182 770 H218 Q224 752 228 734 Z" fill="#9a6a3f"/>
    <path d="M175 744 H225 M178 758 H222" stroke="#6b4426" stroke-width="2.4"/>
    <ellipse class="o" cx="200" cy="734" rx="28" ry="6" fill="#7a5030"/>
    <ellipse cx="200" cy="731" rx="17" ry="5.5" fill="#fffdf8"/>
    <path d="M192 722 q-3 -5 0 -9 M200 720 q3 -5 0 -10 M208 722 q-3 -5 0 -9" stroke="#fff" stroke-width="1.6" fill="none" opacity=".8"/>

    <path class="o" d="M146 744 Q150 726 160 720 Q170 726 172 748 L176 770 H136 Z" fill="#a35a4a"/>
    <path class="o" d="M150 732 Q160 724 170 732 L172 760 H148 Z" fill="#f6f3ec"/>
    <path d="M166 730 L180 730" stroke="#f6f3ec" stroke-width="5" stroke-linecap="round"/>
    <circle cx="182" cy="730" r="3" fill="${SKIN}"/>
    <circle class="o" cx="158" cy="711" r="8" fill="${SKIN}"/>
    <path class="o" d="M149.5 710 q0 -11 8.5 -11 q8.5 0 8.5 11 l-3 -4 h-11 z" fill="#f6f3ec"/>
    ${face(159, 712)}
    <path class="o" d="M126 770 l2 -16 h18 l2 16 z" fill="#b08a5a"/>
    <ellipse cx="137" cy="755" rx="9" ry="2.4" fill="#9fd0ee"/>

    <path d="M252 744 L247 767 M262 744 L268 767" stroke="#f1ece2" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M242 768 h9 M265 768 h9" stroke="#4a3326" stroke-width="3" stroke-linecap="round"/>
    <path class="o" d="M244 708 Q256 702 268 708 L272 748 H240 Z" fill="#2f4c7e"/>
    <path d="M247 708 L252 748 M265 708 L260 748" stroke="#f1ece2" stroke-width="2.4"/>
    ${vtext("祭", 256, 736, 11, WHITE)}
    <path d="M246 714 L232 712 M248 722 L234 720" stroke="#2f4c7e" stroke-width="6" stroke-linecap="round"/>
    <path d="M238 716 L204 696" stroke="#c9a36b" stroke-width="4.4" stroke-linecap="round"/>
    <g transform="rotate(-30 202 696)"><rect class="o" x="186" y="688" width="32" height="15" rx="3" fill="#b88a55"/></g>
    <circle cx="232" cy="712" r="3" fill="${SKIN}"/><circle cx="234" cy="720" r="3" fill="${SKIN}"/>
    <circle class="o" cx="256" cy="696" r="8.5" fill="${SKIN}"/>
    <path class="o" d="M247.5 695 q0 -10 8.5 -10 q8.5 0 8.5 10 z" fill="#2b2320"/>
    <path d="M247 693 H265" stroke="#fff" stroke-width="3.4"/>
    <path d="M265 692 l5 -3 M265 694 l5 2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    ${face(254, 698)}
    <text class="f-sign" x="196" y="684" font-size="12" fill="#c7362a" transform="rotate(-8 196 684)">ぺったん！</text>

    ${kadomatsu(348)}

    <path d="M22 600 L30 772 M40 600 L48 772" stroke="#a5804f" stroke-width="3"/>
    ${[620, 650, 680, 710, 740].map((y) => `<path d="M${23 + (y - 600) * 0.047} ${y} H${41 + (y - 600) * 0.047}" stroke="#a5804f" stroke-width="2.4"/>`).join("")}
    <path class="o" d="M18 770 l-2 -18 h22 l-2 18 z" fill="#9aa0a6"/>
    <path d="M16 752 q11 -8 22 0" stroke="#5d6166" stroke-width="1.4" fill="none"/>
    <path d="M58 770 L66 690" stroke="#c9a36b" stroke-width="2.4"/>
    <path d="M66 690 l-6 -12 M66 690 l0 -14 M66 690 l6 -12 M66 690 l10 -8" stroke="#f6f0e2" stroke-width="2.4" stroke-linecap="round"/>`;

  const omisoka = () => {
    const rand = seeded(77);
    const twinkles = [[70, 170], [330, 196], [380, 300], [22, 560], [240, 150]].map(([x, y]) => `<path d="M${x} ${y - 6} L${x + 1.4} ${y - 1.4} L${x + 6} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 6} L${x - 1.4} ${y + 1.4} L${x - 6} ${y} L${x - 1.4} ${y - 1.4} Z" fill="#fff8d8"/>`).join("");
    const pine = Array.from({ length: 9 }, (_, i) => {
      const x = 4 + rand() * 46;
      const y = 150 + i * 46 + rand() * 20;
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(22 + rand() * 14)}" ry="${f(11 + rand() * 6)}" fill="${i % 2 ? "#1d3a2a" : "#244634"}"/>`;
    }).join("");
    return `
      ${stars(31, 60, { x: 0, y: 110, w: 400, h: 170 })}
      ${stars(32, 24, { x: 352, y: 280, w: 48, h: 380 })}
      ${twinkles}
      <text class="f-mincho" x="200" y="250" font-size="25" fill="#fff6e0" text-anchor="middle" letter-spacing="8">行く年 来る年</text>
      <path d="M16 772 C24 640 8 520 22 300 C26 240 14 200 20 150" stroke="#2c1f18" stroke-width="9" fill="none"/>
      ${pine}

      <rect class="o" x="288" y="600" width="116" height="172" fill="#2b2838"/>
      <rect x="288" y="664" width="116" height="9" fill="#1c1a26"/>
      <rect class="o" x="302" y="684" width="92" height="66" fill="#ffd98a"/>
      <circle cx="348" cy="716" r="58" fill="url(#fx-warm)"/>
      <rect class="o" x="310" y="704" width="38" height="32" rx="3" fill="#6b4a33"/>
      <rect x="314" y="708" width="24" height="20" rx="3" fill="#d2452c"/>
      <rect x="326" y="708" width="12" height="20" fill="#fff"/>
      <rect x="314" y="708" width="24" height="20" rx="3" fill="none" stroke="#2b2320" stroke-width="1.4"/>
      <circle cx="343" cy="713" r="2" fill="#f2c94c"/><circle cx="343" cy="721" r="2" fill="#f2c94c"/>
      <path d="M322 704 L314 690 M336 704 L344 690" stroke="#2b2320" stroke-width="1.4"/>
      <path d="M314 736 v8 M344 736 v8" stroke="#2b2320" stroke-width="2"/>
      <path class="o" d="M352 732 H392 V750 H352 Z" fill="#c7633a"/>
      <rect class="o" x="350" y="728" width="44" height="5" fill="#8a5a35"/>
      <circle class="o" cx="362" cy="724" r="4" fill="#f08a24"/><circle class="o" cx="370" cy="725" r="4" fill="#f08a24"/>
      <path class="o" d="M376 722 q8 9 16 0 z" fill="#2b2320"/>
      <path d="M380 718 q-2 -4 0 -7 M386 718 q2 -4 0 -7" stroke="#fff" stroke-width="1.3" fill="none"/>
      <path d="M348 684 V750 M302 717 H394" stroke="#6b4426" stroke-width="3"/>

      <path class="o" d="M48 668 Q120 650 196 668 L204 680 H40 Z" fill="#2a2a36"/>
      <rect x="40" y="678" width="164" height="5" fill="#4a3020"/>
      <rect x="52" y="683" width="6" height="83" fill="#4a3020"/>
      <rect x="186" y="683" width="6" height="83" fill="#4a3020"/>
      <rect x="44" y="764" width="156" height="8" fill="#7a7684"/>
      <path d="M118 683 V690" stroke="#4a3020" stroke-width="4"/>
      <path class="o" d="M102 690 Q102 686 118 686 Q134 686 134 690 L136 740 Q138 746 142 748 H94 Q98 746 100 740 Z" fill="#7a6238"/>
      ${[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => `<circle cx="${106 + c * 8}" cy="${696 + r * 7}" r="1.4" fill="#a68a52"/>`)).join("")}
      <path d="M100 720 H136 M98 740 H138" stroke="#5a4628" stroke-width="1.6"/>
      <circle cx="128" cy="730" r="4" fill="#a68a52"/>
      <path d="M160 683 V722 M206 683 V722" stroke="#c9b08a" stroke-width="1.2"/>
      <rect class="o" x="142" y="720" width="80" height="9" rx="4.5" fill="#8a6a48"/>
      <path d="M222 724 L236 728" stroke="#c9b08a" stroke-width="1.6"/>
      <path d="M238 744 L236 767 M248 744 L251 767" stroke="#1f1a18" stroke-width="5" stroke-linecap="round"/>
      <path class="o" d="M232 710 Q243 704 254 710 L258 750 H228 Z" fill="#1f1d24"/>
      <path d="M236 714 L240 744" stroke="#d9a63e" stroke-width="3"/>
      <path d="M234 716 L238 728" stroke="#1f1d24" stroke-width="6" stroke-linecap="round"/>
      <circle cx="238" cy="729" r="3" fill="${SKIN}"/>
      <circle class="o" cx="243" cy="700" r="8" fill="${SKIN}"/>
      <path d="M237 697 q3 -2.4 6.6 -1.2" stroke="#fff" stroke-width="1.5" fill="none" opacity=".6"/>
      <circle cx="239.5" cy="700" r="1.1" fill="${INK}"/>
      <path d="M78 738 q-10 -8 -10 -22 M70 742 q-16 -12 -16 -32" stroke="#fff6e0" stroke-width="1.6" fill="none" opacity=".75"/>
      <text class="f-sign" x="58" y="706" font-size="15" fill="#fff6e0" transform="rotate(-10 58 706)" text-anchor="middle">ゴォーン</text>
      ${snowDrifts(8)}`;
  };

  // Shown once the year is over, with the calendar gone, so it is composed for the whole frame.
  const shogatsu = () => {
    const crane = (x, y, flip = 1) => `
      <g transform="translate(${x} ${y}) scale(${flip} 1)">
        <path d="M-14 2 Q-4 -2 8 0 L18 -3 L10 3 Q-2 6 -14 2 Z" fill="#fffdf6"/>
        <path d="M-2 0 Q-10 -18 -26 -22 Q-14 -8 -6 2 Z M4 0 Q2 -20 -8 -30 Q8 -18 10 0 Z" fill="#fffdf6"/>
        <path d="M-26 -22 l4 4 M-8 -30 l3 5" stroke="#2b2320" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="17" cy="-3" r="1.6" fill="#d23c2a"/>
        <path d="M-14 2 L-24 6" stroke="#2b2320" stroke-width="1.2"/>
      </g>`;
    return `
      <circle cx="200" cy="236" r="190" fill="url(#fx-dawn)"/>
      <circle cx="200" cy="236" r="44" fill="url(#fx-hinode)"/>
      <text class="f-mincho" x="204" y="120" font-size="31" fill="#fff8e6" text-anchor="middle" letter-spacing="10">謹賀新年</text>
      <text class="f-mincho" x="203" y="150" font-size="12" fill="#fff3d0" text-anchor="middle" letter-spacing="5">二〇二七年 元旦</text>
      ${crane(96, 206)}${crane(318, 180, -1)}${crane(350, 222, -1)}

      <path d="M-60 610 C40 480 130 336 170 266 L230 266 C270 336 360 480 460 610 Z" fill="#3a4677"/>
      <path d="M170 266 L230 266 L262 318 Q248 308 238 324 Q224 306 212 326 Q200 308 188 324 Q176 306 162 322 Q150 310 138 318 Z" fill="#f4f7fb"/>
      <path d="M170 266 L230 266 L236 276 L164 276 Z" fill="#ffe6a8" opacity=".55"/>
      <rect x="-20" y="342" width="180" height="20" rx="10" fill="#f6d68c" opacity=".9"/>
      <rect x="40" y="370" width="120" height="14" rx="7" fill="#f6d68c" opacity=".7"/>
      <rect x="250" y="388" width="180" height="20" rx="10" fill="#f6d68c" opacity=".9"/>
      <rect x="280" y="416" width="110" height="14" rx="7" fill="#f6d68c" opacity=".7"/>

      ${[[-10, 600, 90], [70, 588, 110], [170, 604, 80], [240, 592, 110], [340, 600, 80]].map(([x, y, w]) => `
        <path d="M${x} ${y + 12} L${x + 14} ${y} H${x + w - 14} L${x + w} ${y + 12} Z" fill="#2c3352"/>
        <rect x="${x + 6}" y="${y + 12}" width="${w - 12}" height="${640 - y}" fill="#4a4258"/>
        <rect x="${x + w / 2 - 9}" y="${y + 24}" width="18" height="14" fill="#ffe2a0" opacity=".85"/>`).join("")}
      <rect x="-2" y="640" width="404" height="132" fill="#d9cdb4"/>
      <path d="M-2 640 H402" stroke="#b8a888" stroke-width="3"/>

      <path d="M86 714 Q160 520 54 278" stroke="#5a4636" stroke-width="1" fill="none"/>
      <g transform="rotate(-8 54 258)">
        <rect class="o" x="34" y="234" width="40" height="50" fill="#fbf6ea"/>
        <path d="M34 234 L74 284 M74 234 L34 284" stroke="#a5804f" stroke-width="1"/>
        <text class="f-brush" x="54" y="270" font-size="30" fill="#c7362a" text-anchor="middle">寿</text>
        <path d="M40 284 q-6 16 2 30 q8 14 0 30 M68 284 q6 16 -2 30 q-8 14 0 30" stroke="#d23c2a" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>

      ${kadomatsu(2)}${kadomatsu(346)}

      <path d="M82 744 L80 766 M92 744 L94 766" stroke="#2b2320" stroke-width="4" stroke-linecap="round"/>
      <path class="o" d="M76 712 Q87 707 98 712 L101 746 H73 Z" fill="#2f4c7e"/>
      <path d="M78 712 L87 726 L96 712" stroke="#f1ece2" stroke-width="2" fill="none"/>
      <path d="M96 716 L88 712" stroke="#2f4c7e" stroke-width="5" stroke-linecap="round"/>
      <circle cx="86" cy="713" r="2.6" fill="${SKIN}"/>
      <circle class="o" cx="87" cy="702" r="7.5" fill="${SKIN}"/>
      <path class="o" d="M79.5 701 q0 -9 7.5 -9 q7.5 0 7.5 9 q-3 -4 -7.5 -4 q-4.5 0 -7.5 4 z" fill="#2b2320"/>
      ${face(88, 703, { mood: "happy", cheeks: true })}

      <path d="M196 762 l-3 6 M206 762 l3 6" stroke="#2b2320" stroke-width="3" stroke-linecap="round"/>
      <path class="o" d="M188 714 Q200 708 212 714 L216 764 H184 Z" fill="#c7362a"/>
      ${[[194, 726], [206, 738], [196, 752], [208, 756], [190, 742]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff" opacity=".85"/>`).join("")}
      <rect x="187" y="732" width="26" height="7" fill="#f0c24c"/>
      <path class="o" d="M189 716 L178 750 L188 750 Z" fill="#c7362a"/>
      <path d="M210 718 L222 702" stroke="#c7362a" stroke-width="5.5" stroke-linecap="round"/>
      <g transform="rotate(24 224 694)">
        <rect class="o" x="218" y="676" width="13" height="22" rx="3" fill="#f6efe0"/>
        <rect x="221" y="680" width="7" height="12" fill="#e9879d"/>
        <rect x="222" y="698" width="5" height="8" fill="#8a5a35"/>
      </g>
      <circle cx="246" cy="664" r="2.6" fill="#2b2320"/>
      <path d="M246 662 l-3 -9 M246 662 l1 -10 M246 662 l5 -8" stroke-width="2" stroke-linecap="round" stroke="#d23c2a"/>
      <path d="M246 662 l1 -10" stroke="#2f6fb3" stroke-width="2" stroke-linecap="round"/>
      <circle class="o" cx="200" cy="703" r="8" fill="${SKIN}"/>
      <path class="o" d="M191.5 704 q-1 -12 8.5 -12 q9.5 0 8.5 12 l-2 -6 h-13 z" fill="#2b2320"/>
      <circle cx="208" cy="694" r="3" fill="#e9879d"/>
      ${face(200, 704, { cheeks: true })}

      <path d="M296 744 L294 766 M306 744 L308 766" stroke="#2b2320" stroke-width="4" stroke-linecap="round"/>
      <path class="o" d="M288 712 Q300 707 312 712 L316 748 H284 Z" fill="#f2c94c"/>
      ${[[294, 724], [306, 736], [298, 742]].map(([x, y]) => `<path d="M${x - 3} ${y} h6 M${x} ${y - 3} v6" stroke="#c7362a" stroke-width="1.6"/>`).join("")}
      <path d="M312 716 L320 732" stroke="#f2c94c" stroke-width="5.5" stroke-linecap="round"/>
      <circle cx="320" cy="734" r="2.6" fill="${SKIN}"/>
      <rect class="o" x="314" y="736" width="14" height="10" fill="#fff"/>
      <text class="f-sign" x="321" y="744" font-size="6" fill="#c7362a" text-anchor="middle">年賀</text>
      <circle class="o" cx="300" cy="702" r="8" fill="${SKIN}"/>
      <path class="o" d="M292 701 q0 -10 8 -10 q8 0 8 10 q-3 -4 -8 -4 q-5 0 -8 4 z" fill="#2b2320"/>
      ${face(300, 703, { mood: "happy" })}`;
  };

  const SCENES = [
    { anchor: 1, sky: ["#8fc0e0", "#f3e3c3"], road: "#8a7a66", art: shiwasu },
    { anchor: 8, sky: ["#e2865a", "#fbdcae"], road: "#7c6656", art: bonus },
    { anchor: 12, sky: ["#8ec3e6", "#eef1e6"], road: "#857563", art: kanji },
    { anchor: 18, sky: ["#1f1a3b", "#5a3352"], road: "#3e3440", art: bonenkai },
    { anchor: 22, sky: ["#d27a55", "#f6cf95"], road: "#7a6352", art: toji },
    { anchor: 24.5, sky: ["#16224a", "#3e5182"], road: "#c9d2e2", art: christmas, snow: true },
    { anchor: 28.5, sky: ["#9ec8e6", "#f2ede0"], road: "#8a7a66", art: toshinose },
    { anchor: 31, sky: ["#0b1130", "#26214b"], road: "#2f2c40", art: omisoka, snow: true },
    { anchor: 32, sky: ["#5d6fb4", "#ffd79c"], road: "#9a8a72", art: shogatsu },
  ];

  const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  SCENES.forEach((scene) => {
    scene.skyRgb = scene.sky.map(hexToRgb);
    scene.roadRgb = hexToRgb(scene.road);
  });

  const view = { root: null, stage: null, scenes: [], scale: 1, originX: 0, originY: 0, position: 0 };

  function positionFor(day) {
    if (day <= SCENES[0].anchor) return 0;
    for (let i = 1; i < SCENES.length; i += 1) {
      const prev = SCENES[i - 1].anchor;
      const next = SCENES[i].anchor;
      if (day <= next) return i - 1 + (day - prev) / (next - prev);
    }
    return SCENES.length - 1;
  }

  function measure() {
    const shell = view.root.getBoundingClientRect();
    const stage = view.stage.getBoundingClientRect();
    if (!stage.width) return;
    view.scale = stage.width / HOLE_W;
    view.originX = stage.left - shell.left - HOLE_X * view.scale;
    view.originY = stage.top - shell.top - HOLE_Y * view.scale;
    view.root.style.setProperty("--scene-w", `${VIEW_W * view.scale}px`);
    view.root.style.setProperty("--scene-h", `${VIEW_H * view.scale}px`);
    view.root.style.setProperty("--ground-top", `${view.originY + GROUND_Y * view.scale}px`);
    place(true);
  }

  function place(instant, slow = false) {
    const { root, scale, originX, originY, position } = view;
    root.classList.toggle("is-instant", instant);
    root.classList.toggle("is-slow", slow);
    view.scenes.forEach((el, i) => {
      const offset = i - position;
      el.style.transform = `translate3d(${(originX + offset * VIEW_W * scale).toFixed(2)}px, ${originY.toFixed(2)}px, 0)`;
      el.style.visibility = Math.abs(offset) < 1.9 ? "visible" : "hidden";
    });
    const from = Math.floor(position);
    const to = Math.min(from + 1, SCENES.length - 1);
    const t = position - from;
    root.style.setProperty("--sky-top", mix(SCENES[from].skyRgb[0], SCENES[to].skyRgb[0], t));
    root.style.setProperty("--sky-bottom", mix(SCENES[from].skyRgb[1], SCENES[to].skyRgb[1], t));
    root.style.setProperty("--road", mix(SCENES[from].roadRgb, SCENES[to].roadRgb, t));
    if (instant) {
      void root.offsetWidth;
      root.classList.remove("is-instant");
    }
  }

  function init(root, stage) {
    view.root = root;
    view.stage = stage;
    const scenes = SCENES.map((scene) => `
      <div class="festival-scene">
        <svg viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="none" focusable="false">${scene.art()}</svg>
        ${scene.snow ? '<div class="snowfall"></div>' : ""}
      </div>`).join("");
    root.innerHTML = `
      <svg class="festival-defs" width="0" height="0" focusable="false">${DEFS}</svg>
      <div class="festival-sky"></div>
      <div class="festival-road"></div>
      ${scenes}
      <div class="festival-shade"></div>`;
    view.scenes = [...root.querySelectorAll(".festival-scene")];
    measure();
    new ResizeObserver(measure).observe(root);
    new ResizeObserver(measure).observe(stage);
  }

  function show(day, { instant = false, slow = false } = {}) {
    view.position = positionFor(day);
    if (view.root) place(instant, slow);
  }

  window.Festival = { init, show };
})();
