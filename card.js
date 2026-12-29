// Self-contained SVG artwork. No DOM, uploaded images, fonts or filesystem access.
(() => {
  'use strict';
  const tr = (zh, en) => globalThis.TintLang?.en ? en : zh;

  const roles = {
    bg: '背景', surface: '面板', text: '正文', muted: '次要文字',
    accent: '强调', syntax: '语法', success: '新增', danger: '删除',
  };
  const englishRoles = {
    bg: 'Background', surface: 'Panel', text: 'Text', muted: 'Muted',
    accent: 'Accent', syntax: 'Syntax', success: 'Added', danger: 'Removed',
  };
  const presets = ['dusk', 'ink', 'ocean', 'grove', 'dune', 'city'];
  const mono = 'Consolas, Menlo, monospace';
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  const xml = value => value.replace(/[&<>"']/g, c => entities[c]);

  function readName(value) {
    if (typeof value !== 'string') throw new TypeError(tr('缺少主题名称', 'Enter a theme name.'));
    const clean = value.replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff\ufffe\uffff]/gu, ' ');
    const name = Array.from(clean.trim()).slice(0, 28).join('').trimEnd();
    if (!name) throw new TypeError(tr('缺少主题名称', 'Enter a theme name.'));
    return name;
  }

  function heading(name) {
    // Keep emoji sequences together. Reserve the right side for the rising sun.
    const parts = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter(tr('zh', 'en'), { granularity: 'grapheme' }).segment(name), p => p.segment)
      : Array.from(name);
    const width = str => Array.from(str).reduce((n, c) => n + (/[ -~]/.test(c) ? 0.68 : 1.04), 0);
    const lines = [name];
    if (width(name) > 13) {
      let split = Math.ceil(parts.length / 2);
      while (split > 1 && width(parts.slice(0, split).join('')) > width(name) / 2 + 1) split--;
      lines.splice(0, 1, parts.slice(0, split).join('').trimEnd(), parts.slice(split).join('').trimStart());
    }
    const size = Math.min(lines.length === 1 ? 86 : 66, Math.floor(656 / Math.max(...lines.map(width))));
    return lines.map((line, i) => {
      const y = lines.length === 1 ? 248 : 209 + i * (size + 12);
      const length = Math.round(width(line) * size);
      const fit = length > 470 ? ` textLength="${length}" lengthAdjust="spacingAndGlyphs"` : '';
      return `<text x="62" y="${y}" font-size="${size}" font-weight="700"${fit}>${xml(line)}</text>`;
    }).join('\n');
  }

  function landscape(p, mix, dark) {
    const horizon = mix(p.syntax, p.accent, 0.4);
    const sun = mix(p.syntax, '#FFFFFF', dark ? 0.32 : 0.18);
    const ridge = mix(p.bg, p.accent, 0.68);
    const pine = (x, y, scale) => `<path transform="translate(${x} ${y}) scale(${scale})"
      d="M0-96L-12-62L-7-64L-19-42L-11-44L-24-23L-14-26L-29-6L-3-11V0H3V-11L27-6L15-25L23-23L10-44L18-42L7-65L12-62Z"/>`;
    return `<defs>
  <linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="${p.bg}"/><stop offset=".21" stop-color="${mix(p.bg, p.accent, 0.12)}"/>
    <stop offset=".51" stop-color="${mix(p.bg, horizon, 0.65)}"/><stop offset=".78" stop-color="${ridge}"/>
    <stop offset="1" stop-color="${p.bg}"/>
  </linearGradient>
  <radialGradient id="glow">
    <stop stop-color="${p.syntax}" stop-opacity=".69"/><stop offset="1" stop-color="${p.syntax}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="slope" x2=".25" y2="1">
    <stop stop-color="${mix(p.accent, p.bg, 0.58)}"/><stop offset="1" stop-color="${p.bg}"/>
  </linearGradient>
</defs>
<rect width="1080" height="864" fill="url(#sky)"/>
<circle cx="873" cy="260" r="281" fill="url(#glow)"/>
<g stroke="${sun}" fill="none" opacity=".48" stroke-width="1.5">
  <circle cx="873" cy="260" r="108"/><circle cx="873" cy="260" r="122" stroke-dasharray="2 8"/>
</g>
<circle cx="873" cy="260" r="83" fill="${sun}"/>
<g fill="${sun}">
  <path d="M688 162L691 175L704 178L691 181L688 194L685 181L672 178L685 175Z"/>
  <path d="M1010 191L1012 199L1020 201L1012 203L1010 211L1008 203L1000 201L1008 199Z"/>
  <circle cx="733" cy="144" r="3"/><circle cx="645" cy="201" r="2"/><circle cx="745" cy="236" r="2.4"/>
</g>
<path fill="${p.bg}" opacity=".53" d="M608 282L681 274L702 276L768 271L844 277L710 281ZM906 245L1046 228L1080 230V238ZM251 335L402 310L490 315L554 311L655 316Z"/>
<path fill="${ridge}" d="M0 302L83 345L151 331L194 353L267 363L320 355L399 389L529 351L589 358L736 289L758 294L772 286L814 304L852 335L909 349L971 318L1035 312L1080 286V644H0Z"/>
<path fill="${sun}" opacity=".48" d="M534 386L736 289L758 294L772 286L814 304L852 335L804 311L816 329L779 302L771 315L765 300L747 318L752 306L706 347L725 316L658 354Z"/>
<path fill="${mix(p.bg, p.accent, 0.46)}" d="M0 335L109 356L230 415L275 383L334 376L443 424L548 456L610 420L746 370L851 399L947 355L999 350L1080 309V604H0Z"/>
<path fill="${p.bg}" opacity=".27" d="M0 420L460 478L74 448ZM802 424L1080 398V438Z"/>
<path fill="url(#slope)" d="M0 379Q132 393 262 466L552 559L799 513L1080 365V805H0Z"/>
<g fill="${mix(p.bg, p.accent, 0.18)}">
  ${pine(10, 511, 0.9)}${pine(38, 516, 1.15)}${pine(71, 530, 0.69)}${pine(99, 548, 0.83)}
  ${pine(994, 555, 0.83)}${pine(1037, 533, 1.42)}${pine(1071, 523, 0.95)}
  <path d="M0 484L176 557L774 630L1080 486V770H0Z"/>
</g>
<g fill="${p.bg}">
  ${pine(7, 661, 1.88)}${pine(58, 690, 1.56)}${pine(89, 702, 0.94)}
  ${pine(993, 728, 1.41)}${pine(1042, 690, 1.65)}${pine(1078, 665, 2.04)}
  <path d="M0 630L136 686L813 794L1080 606V870H0Z"/>
</g>`;
  }

  function editor(p, ink, mix) {
    const keys = ['accent', 'syntax', 'success', 'danger'];
    const code = keys.map((key, i) => {
      const y = 608 + i * 51;
      return `<text x="268" y="${y}">${key}:</text>
    <rect x="514" y="${y - 23}" width="24" height="24" rx="6" fill="${p[key]}"/>
    <text x="558" y="${y}"><tspan fill="${p[key]}">"${p[key]}"</tspan>,</text>`;
    }).join('\n    ');
    const lines = Array.from({ length: 6 }, (_, i) =>
      `<text x="157" y="${557 + i * 51}">${i + 1}</text>`).join('');
    return `<rect x="96" y="433" width="888" height="444" rx="32" fill="#080921" opacity=".1"/>
<rect x="103" y="421" width="874" height="444" rx="29" fill="#080921" opacity=".14"/>
<rect x="105" y="410" width="870" height="444" rx="28" fill="${p.bg}" stroke="${mix(p.bg, ink, 0.25)}" stroke-width="2"/>
<path fill="${p.surface}" d="M106 438Q106 411 133 411H947Q974 411 974 438V490H106Z"/>
<circle cx="150" cy="451" r="9" fill="${p.danger}"/><circle cx="181" cy="451" r="9" fill="${p.syntax}"/><circle cx="212" cy="451" r="9" fill="${p.success}"/>
<path fill="none" stroke="${p.accent}" stroke-width="3.5" stroke-linejoin="round" d="M891 444L881 452L891 460M917 444L927 452L917 460M909 439L900 465"/>
<g font-family="${mono}">
  <text x="540" y="460" font-size="27" text-anchor="middle" fill="${p.text}">palette.ts</text>
  <g font-size="26" text-anchor="middle" fill="${p.muted}">${lines}</g>
  <path d="M198 528V817" stroke="${p.muted}" stroke-opacity=".26" stroke-width="2"/>
  <g font-size="36" fill="${p.text}">
    <text x="228" y="557"><tspan fill="${p.syntax}">const</tspan> <tspan fill="${p.accent}">palette</tspan> = {</text>
    ${code}
    <text x="228" y="812">} <tspan fill="${p.syntax}">as const</tspan>;</text>
  </g>
</g>`;
  }

  function swatches(p, ink) {
    return Object.entries(roles).map(([key, label], index) => {
      const x = 66 + (index % 4) * 242;
      const y = index < 4 ? 995 : 1160;
      return `<g transform="translate(${x} ${y})">
  <rect width="222" height="84" rx="15" fill="${p[key]}" stroke="${ink}" stroke-opacity=".19" stroke-width="2"/>
  <text y="125" font-size="${tr(23, 19)}" font-weight="600">${tr(label, englishRoles[key])}</text>
  <text x="222" y="125" text-anchor="end" font-family="${mono}" font-size="24">${p[key]}</text>
</g>`;
    }).join('\n');
  }

  function build(theme) {
    const { mix, contrast } = globalThis.SkinColor;
    const name = readName(theme?.name);
    const id = theme.id;
    const stem = presets.includes(id) ? id : 'custom';
    // Snapshot only the eight permitted colors. Never interpolate arbitrary
    // input into a paint attribute, a URL or the filename.
    const p = {};
    for (const key of Object.keys(roles)) {
      const value = theme[key];
      if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
        throw new TypeError(tr(`主题颜色 ${key} 必须是 #RRGGBB 格式。`, `Use #RRGGBB for the ${key} color.`));
      }
      p[key] = value.toUpperCase();
    }
    const dark = p.bg === p.text ? contrast(p.bg, '#000000') < 4.58
      : contrast(p.bg, '#000000') < contrast(p.text, '#000000');
    // Card captions stay legible even when sharing a work in progress. The
    // editor and eight swatches always use the user's unmodified palette.
    const ink = contrast(p.text, p.bg) >= 4.5 ? p.text
      : contrast('#FFFFFF', p.bg) > contrast('#000000', p.bg) ? '#FFFFFF' : '#000000';
    const sub = contrast(p.muted, p.bg) >= 3 ? p.muted : ink;
    const icon = dark ? '<path d="M876 65A16 16 0 1 0 892 87A17 17 0 0 1 876 65Z"/>'
      : '<circle cx="876" cy="80" r="9"/><path d="M876 60V65M876 95V100M856 80H861M891 80H896M862 66L866 70M886 90L890 94M862 94L866 90M886 70L890 66"/>';
    const content = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" role="img" aria-labelledby="title" font-family="Segoe UI, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif" fill="${ink}">
<title id="title">${xml(name)} · ${tr('TintShell 彩壳', 'TintShell')}</title>
<rect width="1080" height="1350" fill="${p.bg}"/>
${landscape(p, mix, dark)}
<g transform="translate(61 51) scale(1.45)">
  <path fill="${p.syntax}" d="M4 12C1 4 10 0 15 5L29 24L16 34Q7 26 4 12Z"/>
  <path fill="${p.success}" d="M14 28L17 8C19-1 31 1 30 10L25 32Z"/>
  <path fill="${p.accent}" d="M7 24L29 14C38 11 42 21 36 26L21 37Q13 42 9 34L5 29Q4 26 7 24Z"/>
  <path fill="${p.bg}" d="M23 18Q24.5 24 30 25Q24.5 26 23 32Q22 26 16 25Q22 24 23 18Z"/>
</g>
<text x="132" y="93" font-size="37" font-weight="700">TintShell</text>
${tr('<text x="310" y="92" font-size="31" font-weight="600">彩壳</text>', '')}
<g stroke="${ink}" fill="none" stroke-width="3" stroke-linecap="round">${icon}</g>
<text x="1014" y="90" text-anchor="end" font-size="26" font-weight="600">${dark ? tr('深色主题', 'Dark') : tr('浅色主题', 'Light')}</text>
${heading(name)}
${editor(p, ink, mix)}
<text x="66" y="951" font-size="33" font-weight="700">${tr('主题色板', 'Palette')}</text>
<path d="M227 940H815" stroke="${sub}" opacity=".32" stroke-width="2"/>
<text x="1014" y="949" text-anchor="end" fill="${sub}" font-size="26" font-family="${mono}">HEX / sRGB</text>
${swatches(p, ink)}
</svg>\n`;
    return { content, filename: stem + '.card.svg', mime: 'image/svg+xml;charset=utf-8' };
  }

  const api = Object.freeze({ build });
  globalThis.TintCard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
