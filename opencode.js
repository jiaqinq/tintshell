// OpenCode terminal themes. Ordinary script or CommonJS, loaded after color.js.
// V2 https://opencode.ai/docs/themes/
// Required fields https://github.com/anomalyco/opencode/blob/v2.7.0/packages/theme/src/tui/schema.ts
// V1 https://opencode.ai/v1/docs/themes/ and https://opencode.ai/v1/docs/theme.json
(() => {
  'use strict';

  const roles = ['bg', 'surface', 'text', 'muted', 'accent', 'syntax', 'success', 'danger'];
  const blend = (a, b, amount) => globalThis.SkinColor.mix(a, b, amount).toUpperCase();
  const brightness = color => globalThis.SkinColor.contrast(color, '#000000');
  const onColor = color => brightness(color) >= Math.sqrt(21) ? '#000000' : '#FFFFFF';

  // Step 400 holds the source color. Move towards opposite lightness poles
  // on each side so even very saturated colors follow the mode's direction.
  function ramp(color, dark) {
    const front = dark ? '#FFFFFF' : '#000000';
    const back = dark ? '#000000' : '#FFFFFF';
    return {
      100: blend(color, front, .76), 200: blend(color, front, .48),
      300: blend(color, front, .22), 400: color, 500: blend(color, back, .26),
      600: blend(color, back, .5), 700: blend(color, back, .69),
      800: blend(color, back, .81), 900: blend(color, back, .91),
    };
  }

  function hues(p, dark, warning) {
    // Keep a separate accent scale, since a custom accent need not be blue.
    const seeds = {
      gray: p.muted, red: p.danger, orange: blend(warning, p.danger, .35),
      yellow: warning, green: p.success,
      cyan: blend(dark ? '#6EE5F5' : '#006A7B', p.success, .2),
      blue: blend(dark ? '#85BEFF' : '#224DB3', p.accent, .2),
      purple: blend(dark ? '#CBA6FA' : '#7640AF', p.syntax, .2),
      accent: p.accent,
    };
    const hue = {};
    for (const [name, color] of Object.entries(seeds)) hue[name] = ramp(color, dark);
    hue.interactive = '$hue.accent';
    hue.neutral = '$hue.gray';
    return hue;
  }

  function common(p, dark) {
    const { bg, surface, text, muted, accent, syntax, success, danger } = p;
    return {
      warning: blend(dark ? '#FFD077' : '#875000', syntax, .14),
      high: blend(surface, text, .045),
      border: blend(bg, muted, .58),
      syntax: {
        comment: muted, keyword: syntax, function: accent, variable: text, string: success,
        number: syntax, type: accent, operator: syntax, punctuation: text,
      },
      markdown: {
        text, heading: accent, link: accent, linkText: syntax, code: syntax,
        blockQuote: muted, emphasis: syntax, strong: text, horizontalRule: muted,
        listItem: accent, listEnumeration: syntax, image: accent, imageText: syntax, codeBlock: text,
      },
      diff: {
        text: { added: success, removed: danger, context: text, hunkHeader: accent },
        background: { added: blend(bg, success, .13), removed: blend(bg, danger, .13), context: bg },
        highlight: { added: success, removed: danger },
        lineNumber: {
          text: muted,
          background: { added: blend(bg, success, .07), removed: blend(bg, danger, .07) },
        },
      },
    };
  }

  function v2(p, shared, dark) {
    const { text, bg, surface, muted, accent, danger, success, syntax } = p;
    const selection = blend(bg, accent, .24);
    const textActions = {}, fills = {};
    for (const [variant, color] of Object.entries({ primary: accent, secondary: text, destructive: danger })) {
      const inverse = onColor(color);
      textActions[variant] = {
        base: color, $hovered: color, $focused: inverse, $pressed: inverse, $selected: inverse, $disabled: muted,
      };
      fills[variant] = {
        base: 'transparent', $hovered: surface, $focused: color, $pressed: color, $selected: color, $disabled: 'transparent',
      };
    }
    const messages = {}, backgrounds = {};
    for (const [kind, color] of Object.entries({ error: danger, warning: shared.warning, success, info: accent })) {
      messages[kind] = { base: color, muted: blend(color, text, .28) };
      backgrounds[kind] = { base: blend(bg, color, .08) };
    }
    const base = {
      categorical: ['accent', 'green', 'orange', 'cyan', 'purple', 'red', 'blue', 'yellow'],
      text: {
        base: text, muted, faint: blend(muted, bg, .22), selection: text,
        action: textActions, formfield: { base: text, $disabled: muted }, feedback: messages,
      },
      background: {
        base: bg, selection,
        raised: { base: surface, high: shared.high, max: blend(surface, text, .095) },
        action: fills, formfield: { base: surface, $focused: shared.high }, feedback: backgrounds,
      },
      border: { base: shared.border },
      scrollbar: { base: muted },
      diff: shared.diff,
      find: {
        text: { current: onColor(syntax) },
        background: { match: blend(bg, syntax, .18), current: syntax },
      },
      syntax: shared.syntax,
      markdown: shared.markdown,
      '@dialog': { background: { base: surface, formfield: { base: bg } } },
    };
    // A single designed mode is valid. OpenCode falls back to the supplied
    // mode when the terminal requests the other one.
    return { base, [dark ? 'dark' : 'light']: { hue: hues(p, dark, shared.warning) } };
  }

  function v1(p, shared) {
    const { diff, syntax, markdown } = shared;
    const theme = {
      primary: p.accent, secondary: p.syntax, accent: p.accent, error: p.danger,
      warning: shared.warning, success: p.success, info: p.accent,
      text: p.text, textMuted: p.muted, selectedListItemText: onColor(p.accent),
      background: p.bg, backgroundPanel: p.surface, backgroundElement: shared.high,
      border: shared.border, borderActive: p.accent, borderSubtle: blend(p.bg, p.muted, .32),
      diffAdded: diff.text.added, diffRemoved: diff.text.removed,
      diffContext: diff.text.context, diffHunkHeader: diff.text.hunkHeader,
      diffHighlightAdded: diff.highlight.added, diffHighlightRemoved: diff.highlight.removed,
      diffAddedBg: diff.background.added, diffRemovedBg: diff.background.removed,
      diffContextBg: diff.background.context, diffLineNumber: diff.lineNumber.text,
      diffAddedLineNumberBg: diff.lineNumber.background.added,
      diffRemovedLineNumberBg: diff.lineNumber.background.removed,
    };
    for (const [group, tokens] of Object.entries({ syntax, markdown })) {
      for (const [key, color] of Object.entries(tokens)) {
        // V1 abbreviates emphasis to markdownEmph.
        const suffix = key === 'emphasis' ? 'Emph' : key[0].toUpperCase() + key.slice(1);
        theme[group + suffix] = color;
      }
    }
    return { theme };
  }

  function build(target, input) {
    if (target !== 'opencode' && target !== 'opencode-v1') throw new RangeError('未知的 OpenCode 主题版本');
    const p = {};
    for (const key of roles) {
      const value = input?.[key];
      if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
        throw new TypeError('主题颜色 ' + key + ' 必须是 #RRGGBB 格式。');
      }
      p[key] = value.toUpperCase();
    }
    const id = input.id;
    const stem = typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,71}$/i.test(id) ? id : 'tintshell-custom';
    const bg = brightness(p.bg), fg = brightness(p.text);
    const dark = fg === bg ? bg < 4.58 : fg > bg;
    const shared = common(p, dark);
    const document = target === 'opencode' ? v2(p, shared, dark) : v1(p, shared);
    return {
      filename: stem + '-' + target + '.json',
      mime: 'application/json;charset=utf-8',
      content: JSON.stringify(document, null, 2) + '\n',
    };
  }

  const api = Object.freeze({ build });
  globalThis.OpenCodeExports = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
