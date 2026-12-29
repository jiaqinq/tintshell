// Emit standalone theme JSON only. The browser loads color.js first.
(() => {
  'use strict';
  const commonJS = typeof module !== 'undefined' && module.exports;
  const { contrast, mix } = commonJS ? require('./color.js') : globalThis.SkinColor;
  const roles = ['bg', 'surface', 'text', 'muted', 'accent', 'syntax', 'success', 'danger'];

  // Kimi's diff tokens are foregrounds. The host terminal supplies its background.
  // https://moonshotai.github.io/kimi-code/en/customization/themes.html
  function kimi(p, name, displayName, dark, warning) {
    const strong = color => mix(color, dark ? '#FFFFFF' : '#000000', 0.25);
    return {
      name, displayName, base: dark ? 'dark' : 'light',
      colors: {
        primary: p.accent, accent: p.syntax,
        text: p.text, textStrong: strong(p.text),
        textDim: mix(p.muted, p.text, 0.25), textMuted: p.muted,
        border: p.muted, borderFocus: p.accent,
        success: p.success, warning, error: p.danger,
        diffAdded: p.success, diffRemoved: p.danger,
        diffAddedStrong: strong(p.success), diffRemovedStrong: strong(p.danger),
        diffGutter: p.muted, diffMeta: p.syntax,
        roleUser: p.accent, shellMode: p.syntax
      }
    };
  }

  // Qwen's file format uses case-sensitive flat keys. Its diff colors tint the
  // background. DiffModified is documented, but not consumed by every version.
  // https://qwenlm.github.io/qwen-code-docs/zh/users/configuration/themes/
  function qwen(p, name, warning) {
    return {
      name, type: 'custom',
      Background: p.bg, Foreground: p.text, LightBlue: mix(p.accent, p.text, 0.25),
      AccentBlue: p.accent, AccentPurple: p.syntax, AccentCyan: mix(p.accent, p.success, 0.5),
      AccentGreen: p.success, AccentYellow: warning, AccentRed: p.danger,
      Comment: p.muted, Gray: p.muted,
      DiffAdded: mix(p.bg, p.success, 0.15), DiffRemoved: mix(p.bg, p.danger, 0.15),
      DiffModified: mix(p.bg, p.accent, 0.15),
      GradientColors: [p.accent, p.syntax, p.success]
    };
  }

  function build(target, theme) {
    if (target !== 'kimi' && target !== 'qwen') throw new RangeError('不支持的主题导出格式。');
    const p = {};
    for (const key of roles) {
      const value = theme?.[key];
      if (typeof value !== 'string' || !/^#[a-f\d]{6}$/i.test(value)) {
        throw new TypeError('主题颜色 ' + key + ' 必须是 #RRGGBB 格式。');
      }
      p[key] = value;
    }
    const slug = typeof theme.id === 'string' && theme.id.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
    const stem = (slug || 'tintshell') + '-' + target;
    // Qwen accepts up to 50 UTF-16 units. Never retain half of a surrogate pair.
    const label = typeof theme.name === 'string' && theme.name
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, ' ')
      .trim().slice(0, 50).replace(/[\ud800-\udbff]$/, '').trimEnd();
    const bg = contrast(p.bg, '#000000'), fg = contrast(p.text, '#000000');
    const dark = fg === bg ? contrast(p.bg, '#FFFFFF') > bg : fg > bg;
    const warning = mix(dark ? '#FFD364' : '#875500', p.text, 0.12);
    const doc = target === 'kimi' ? kimi(p, stem, label || stem, dark, warning)
      : qwen(p, label || stem, warning);
    return { content: JSON.stringify(doc, null, 2) + '\n',
      filename: stem + '.json', mime: 'application/json;charset=utf-8' };
  }

  const api = Object.freeze({ build });
  globalThis.CnExports = api;
  if (commonJS) module.exports = api;
})();
