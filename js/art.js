// 影絵（切り絵風の人物）と背景。画像ファイルは使わず、すべてSVGで描く
window.Art = (() => {
  const RIM = '#cdb98f';
  const INK = '#040405';

  // 体（肩から下）。w は肩幅の半分
  const body = (w, belly = 0) =>
    `<path d="M${60 - w - belly},270 L${60 - w - belly * 0.6},180 Q${60 - w},140 ${60 - w},134 Q${60 - w},104 ${60 - w * 0.42},100 L${60 + w * 0.42},100 Q${60 + w},104 ${60 + w},134 Q${60 + w},140 ${60 + w + belly * 0.6},180 L${60 + w + belly},270 Z"/>`;
  const neck = (w = 7) => `<rect x="${60 - w}" y="76" width="${w * 2}" height="30" rx="4"/>`;
  const head = (rx = 17, ry = 20, cy = 60) => `<ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
  const line = (d, w = 1.6, c = RIM, op = 0.9) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;

  const people = {
    // 凛：ボブの髪、すらりと
    rin: {
      scale: 0.97,
      svg:
        head() +
        `<path d="M39,66 Q36,36 60,37 Q84,36 81,66 L82,84 Q74,86 71,74 Q60,70 49,74 Q46,86 38,84 Z"/>` +
        neck(6) + body(27) +
        line('M54,102 L60,116 L66,102', 1.2, RIM, 0.5),
    },
    // アーサー：190センチ、大きな体、蝶ネクタイ
    arthur: {
      scale: 1.0,
      svg:
        head(19, 21, 58) +
        `<path d="M42,48 Q46,34 62,35 Q78,36 79,50 Q68,42 58,43 Q48,44 42,48 Z"/>` +
        `<path d="M52,74 Q60,80 68,74 Q64,78 60,78 Q56,78 52,74 Z"/>` +
        neck(8) + body(40, 4) +
        `<path d="M50,99 L60,103 L50,108 Z M70,99 L60,103 L70,108 Z" fill="#8f2f3c"/>` +
        `<circle cx="60" cy="103" r="2.2" fill="#2f4a8f"/>`,
    },
    // 鷹宮：細身、銀縁メガネ、ベスト
    takamiya: {
      scale: 0.99,
      svg:
        head(16, 20) +
        `<path d="M43,58 Q42,37 61,37 Q79,38 78,56 Q72,45 58,46 Q49,47 43,58 Z"/>` +
        neck(6) + body(28) +
        line('M47,61 a6,5.5 0 1,0 12,0 a6,5.5 0 1,0 -12,0 M61,61 a6,5.5 0 1,0 12,0 a6,5.5 0 1,0 -12,0 M59,60 L61,60', 1.5) +
        line('M54,101 L60,110 L66,101', 1.2, RIM, 0.6) +
        line('M48,128 L60,150 L72,128', 1, RIM, 0.35),
    },
    // 九条：恰幅がよい、胸ポケットに赤いハンカチ
    kujo: {
      scale: 0.9,
      svg:
        head(19, 20, 62) +
        `<path d="M42,56 Q44,40 60,40 Q77,40 78,56 Q70,48 60,48 Q50,48 42,56 Z"/>` +
        neck(8) + body(40, 14) +
        `<path d="M74,128 L82,126 L80,133 Z" fill="#9a2a2a"/>`,
    },
    // 美羽：長い髪、大きなトートバッグ
    miu: {
      scale: 0.9,
      svg:
        `<path d="M39,62 Q38,36 60,37 Q82,36 81,62 L87,150 Q80,156 74,150 L72,104 L48,104 L46,150 Q40,156 33,150 Z"/>` +
        head(16, 19) + neck(6) + body(25) +
        `<path d="M72,150 L102,150 L98,206 L76,206 Z"/>` +
        line('M78,150 Q87,124 96,150', 1.6, RIM, 0.5),
    },
    // 千田：作務衣、頭に手ぬぐい
    senda: {
      scale: 0.95,
      svg:
        head(17, 20) + neck(7) + body(34) +
        line('M42,51 Q60,45 78,51', 3.2, RIM, 0.75) +
        line('M47,104 L60,138 M73,104 L60,138', 1.4, RIM, 0.55),
    },
    // さくら：ポニーテール
    sakura: {
      scale: 0.88,
      svg:
        `<ellipse cx="83" cy="56" rx="8" ry="20" transform="rotate(28 83 56)"/>` +
        head(16, 19) +
        `<path d="M43,58 Q43,38 60,38 Q77,38 77,58 Q70,46 60,46 Q50,46 43,58 Z"/>` +
        neck(6) + body(25),
    },
    // 西島課長：元ラグビー部、肩幅がとても広い
    nishijima: {
      scale: 0.96,
      svg:
        `<rect x="41" y="40" width="38" height="42" rx="13"/>` +
        neck(10) + body(52),
    },
  };

  function person(id) {
    const p = people[id];
    return `<svg viewBox="0 0 120 270" preserveAspectRatio="xMidYMax meet" fill="${INK}">${p.svg}</svg>`;
  }
  const scale = (id) => people[id]?.scale || 1;

  // ---- 背景 ----
  // いつも同じ並びになる「乱数」
  function rng(seed) {
    let s = seed;
    return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  }

  function cityLights(seed, y0, y1, n, op) {
    const r = rng(seed);
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = r() * 400, y = y0 + r() * (y1 - y0);
      const c = r() > 0.75 ? '#ffd9a0' : '#e8ecff';
      out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="1.6" height="1.6" fill="${c}" opacity="${(op * (0.4 + r() * 0.6)).toFixed(2)}"/>`;
    }
    return out;
  }

  // レインボーブリッジ（遠景）
  function bridge(op) {
    let dots = '';
    const pts = [];
    // ケーブルの曲線上に灯りを並べる
    const seg = (x0, y0, cx, cy, x1, y1) => {
      for (let t = 0; t <= 1.0001; t += 0.07) {
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        pts.push([x, y]);
      }
    };
    seg(10, 392, 70, 360, 122, 318);
    seg(122, 318, 200, 392, 278, 318);
    seg(278, 318, 330, 360, 390, 392);
    pts.forEach(([x, y]) => (dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.4" fill="#f4f1ff"/>`));
    return `<g opacity="${op}">
      <path d="M10,392 Q70,360 122,318 Q200,392 278,318 Q330,360 390,392" fill="none" stroke="#c9cbe6" stroke-width=".7" opacity=".6"/>
      <rect x="118" y="312" width="8" height="84" fill="#9da0c4" opacity=".55"/>
      <rect x="274" y="312" width="8" height="84" fill="#9da0c4" opacity=".55"/>
      <rect x="0" y="392" width="400" height="3" fill="#d7d9f2" opacity=".55"/>
      ${dots}
    </g>`;
  }

  function windowFrame(op) {
    return `<g fill="#000" opacity="${op}">
      <rect x="0" y="0" width="400" height="70"/>
      <rect x="130" y="0" width="6" height="560"/><rect x="264" y="0" width="6" height="560"/>
      <rect x="0" y="540" width="400" height="160"/>
    </g>`;
  }

  const bgs = {
    lounge: () => `
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#04061a"/><stop offset=".5" stop-color="#1a1c44"/>
          <stop offset=".57" stop-color="#2a2552"/><stop offset=".575" stop-color="#05071a"/><stop offset="1" stop-color="#020309"/>
        </linearGradient>
        <linearGradient id="refl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e8e2ff" stop-opacity=".18"/><stop offset="1" stop-color="#e8e2ff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill="url(#sky)"/>
      ${cityLights(7, 360, 398, 160, 0.9)}
      ${bridge(1)}
      <rect x="0" y="400" width="400" height="140" fill="url(#refl)"/>
      ${windowFrame(0.92)}
      <rect x="0" y="540" width="400" height="160" fill="#0a0806"/>
      <rect x="0" y="540" width="400" height="2" fill="${RIM}" opacity=".18"/>`,

    dark: () => `
      <rect width="400" height="700" fill="#010104"/>
      <g opacity=".35">${cityLights(7, 360, 398, 160, 0.7)}${bridge(0.6)}</g>
      ${windowFrame(1)}`,

    night: () => `
      <defs>
        <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#03040f"/><stop offset=".55" stop-color="#121433"/>
          <stop offset=".575" stop-color="#04050f"/><stop offset="1" stop-color="#010207"/>
        </linearGradient>
      </defs>
      <rect width="400" height="700" fill="url(#sky2)"/>
      <circle cx="320" cy="150" r="16" fill="#f3ead2" opacity=".85"/>
      <circle cx="320" cy="150" r="38" fill="#f3ead2" opacity=".06"/>
      ${cityLights(11, 362, 398, 110, 0.7)}
      ${bridge(0.85)}
      <rect x="0" y="420" width="400" height="2" fill="#f3ead2" opacity=".12"/>
      ${windowFrame(0.92)}
      <rect x="0" y="540" width="400" height="160" fill="#080604"/>`,

    hall: () => `
      <rect width="400" height="700" fill="#14161c"/>
      <rect x="0" y="0" width="400" height="700" fill="url(#hl)"/>
      <defs><radialGradient id="hl" cx=".5" cy=".1" r=".8"><stop offset="0" stop-color="#e9e3d0" stop-opacity=".35"/><stop offset="1" stop-color="#e9e3d0" stop-opacity="0"/></radialGradient></defs>
      <rect x="110" y="170" width="180" height="370" fill="#2a2d35"/>
      <rect x="198" y="170" width="4" height="370" fill="#14161c"/>
      <rect x="185" y="140" width="30" height="14" rx="3" fill="#e9c98a" opacity=".8"/>
      <rect x="0" y="540" width="400" height="160" fill="#0c0d10"/>`,

    cellar: () => {
      let racks = '';
      const r = rng(3);
      for (let y = 120; y < 520; y += 44) {
        racks += `<rect x="20" y="${y}" width="360" height="3" fill="#3a2a18"/>`;
        for (let x = 34; x < 370; x += 24)
          racks += `<circle cx="${x}" cy="${y - 14}" r="8" fill="#1a0f08" stroke="#6b4a26" stroke-width="1" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
      }
      return `<rect width="400" height="700" fill="#120a05"/>
        <defs><radialGradient id="cl" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#e0a050" stop-opacity=".25"/><stop offset="1" stop-color="#e0a050" stop-opacity="0"/></radialGradient></defs>
        ${racks}<rect width="400" height="700" fill="url(#cl)"/>
        <rect x="0" y="540" width="400" height="160" fill="#070402"/>`;
    },
  };

  function bg(id) {
    return `<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice">${(bgs[id] || bgs.lounge)()}</svg>`;
  }

  return { person, scale, bg };
})();
