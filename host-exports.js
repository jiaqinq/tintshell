// Standalone classic script. All conversions stay in memory.
(() => {
  'use strict';
  const roles = ['bg', 'surface', 'text', 'muted', 'accent', 'syntax', 'success', 'danger'];
  const json = 'application/json;charset=utf-8';

  function palette(theme) {
    const colors = {};
    for (const key of roles) {
      const value = theme?.[key];
      if (typeof value !== 'string' || !/^#[a-f\d]{6}$/i.test(value)) {
        throw new TypeError('主题颜色 ' + key + ' 必须是 #RRGGBB 格式。');
      }
      colors[key] = value;
    }
    return colors;
  }

  function slug(value) {
    const id = typeof value === 'string' ? value.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      .slice(0, 72).replace(/^-+|-+$/g, '') : '';
    return /^(con|prn|aux|nul|com\d|lpt\d)$/.test(id) ? 'theme-' + id : id || 'theme';
  }

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  function mix(base, tint, amount) {
    const to = rgb(tint);
    return '#' + rgb(base).map((v, i) => Math.round(v + (to[i] - v) * amount)
      .toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function luminance(hex) {
    const [r, g, b] = rgb(hex).map(byte => {
      const v = byte / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // The eight input roles do not specify a full ANSI palette. Derive the
  // missing hues and give the bright variants extra contrast on each mode.
  function ansi(p, dark) {
    const palette = {
      black: dark ? p.surface : p.text, red: p.danger, green: p.success,
      yellow: mix(dark ? '#FFD364' : '#875500', p.text, 0.12),
      blue: p.accent, purple: p.syntax, cyan: mix(p.accent, p.success, 0.5),
      white: dark ? p.text : p.surface
    };
    for (const [key, value] of Object.entries(palette)) {
      const bright = 'bright' + key[0].toUpperCase() + key.slice(1);
      palette[bright] = key === 'black' ? p.muted :
        mix(value, dark || key === 'white' ? '#FFFFFF' : '#000000', 0.25);
    }
    return palette;
  }

  function vscode(p, name, dark) {
    const colors = {
      foreground: p.text, descriptionForeground: p.muted, focusBorder: p.accent,
      errorForeground: p.danger, 'textLink.foreground': p.accent,
      'editor.background': p.bg, 'editor.foreground': p.text,
      'editorCursor.foreground': p.accent, 'editor.selectionBackground': p.accent + '40',
      'editorLineNumber.foreground': p.muted, 'editorLineNumber.activeForeground': p.accent,
      'editorGutter.addedBackground': p.success, 'editorGutter.deletedBackground': p.danger,
      'editorGutter.modifiedBackground': p.accent,
      'sideBar.background': p.surface, 'sideBar.foreground': p.text,
      'activityBar.background': p.surface, 'activityBar.foreground': p.accent,
      'panel.background': p.bg, 'input.background': p.surface, 'input.foreground': p.text,
      'button.background': p.accent, 'button.foreground': luminance(p.accent) > 0.179 ? '#000000' : '#FFFFFF',
      'tab.activeBackground': p.bg, 'tab.activeForeground': p.text,
      'tab.inactiveBackground': p.surface, 'tab.inactiveForeground': p.muted,
      'statusBar.background': p.surface, 'statusBar.foreground': p.text,
      'chat.requestBackground': p.surface, 'chat.requestBubbleBackground': p.surface,
      'chat.slashCommandForeground': p.accent, 'chat.slashCommandBackground': p.accent + '18',
      'chat.linesAddedForeground': p.success, 'chat.linesRemovedForeground': p.danger,
      // Transparent overlays let the editor retain existing decorations.
      'diffEditor.insertedLineBackground': p.success + '18',
      'diffEditor.removedLineBackground': p.danger + '18',
      'diffEditor.insertedTextBackground': p.success + '38',
      'diffEditor.removedTextBackground': p.danger + '38',
      'terminal.background': p.bg, 'terminal.foreground': p.text,
      'terminalCursor.foreground': p.accent
    };
    for (const [key, value] of Object.entries(ansi(p, dark))) {
      const hue = key[0].toUpperCase() + key.slice(1);
      colors['terminal.ansi' + hue.replace('Purple', 'Magenta')] = value;
    }
    const rule = (scope, foreground) => ({ scope, settings: { foreground } });
    return {
      $schema: 'vscode://schemas/color-theme', name, type: dark ? 'dark' : 'light', colors,
      tokenColors: [
        rule(['comment', 'punctuation.definition.comment'], p.muted),
        rule(['keyword', 'storage', 'constant.language', 'constant.numeric'], p.syntax),
        rule(['entity.name.function', 'support.function', 'entity.name.type', 'entity.name.tag'], p.accent),
        rule(['variable', 'variable.parameter'], p.text),
        rule(['string', 'markup.inserted'], p.success),
        rule(['invalid', 'markup.deleted'], p.danger)
      ]
    };
  }

  function build(target, theme) {
    const p = palette(theme);
    const id = slug(theme.id);
    if (target === 'css') {
      const declarations = roles.map(key => '  --tintshell-' + key + ': ' + p[key] + ';');
      return { content: ':root {\n' + declarations.join('\n') + '\n}\n',
        filename: id + '.css', mime: 'text/css;charset=utf-8' };
    }
    const name = typeof theme.name === 'string' && theme.name
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/gu, ' ').trim() || id;
    const bg = luminance(p.bg), fg = luminance(p.text);
    const dark = fg === bg ? bg < 0.179 : fg > bg;
    if (target === 'vscode') {
      return { content: JSON.stringify(vscode(p, name, dark), null, 2) + '\n',
        filename: id + '-color-theme.json', mime: json };
    }
    if (target === 'windows-terminal') {
      const scheme = { name, background: p.bg, foreground: p.text, cursorColor: p.accent,
        selectionBackground: mix(p.bg, p.accent, 0.25), ...ansi(p, dark) };
      return { content: JSON.stringify(scheme, null, 2) + '\n',
        filename: id + '.windows-terminal.json', mime: json };
    }
    throw new RangeError('不支持的主题导出格式。');
  }

  const api = Object.freeze({ build });
  globalThis.HostExports = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
