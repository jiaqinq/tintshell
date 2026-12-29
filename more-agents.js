// Pure theme exporters. No filesystem access, settings blocks or client commands.
(() => {
  'use strict';

  // Hermes' skin template and hermes_cli/skin_engine.py define these colors.
  // Use one palette and let Hermes adapt it to the terminal's background.
  const hermesRoles = {
    bg: ['background', 'completion_menu_bg', 'completion_menu_meta_bg'],
    surface: ['status_bar_bg', 'completion_menu_current_bg', 'completion_menu_meta_current_bg',
      'selection_bg', 'voice_status_bg'],
    text: ['banner_text', 'ui_text', 'prompt', 'status_bar_text'],
    muted: ['banner_dim', 'banner_border', 'ui_border', 'session_border', 'status_bar_dim'],
    accent: ['ui_accent', 'banner_accent', 'input_rule', 'status_bar_strong', 'session_label'],
    syntax: ['banner_title', 'response_border', 'ui_label', 'shell_dollar', 'ui_warn', 'status_bar_warn'],
    success: ['ui_ok', 'status_bar_good'],
    danger: ['ui_error', 'status_bar_bad', 'status_bar_critical']
  };

  function hermes(theme) {
    const slug = typeof theme?.id === 'string' && theme.id.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').slice(0, 48).replace(/^-+|-+$/g, '');
    const stem = (slug || 'tintshell') + '-hermes';
    const label = typeof theme?.name === 'string' && theme.name
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff\ufffe\uffff]/gu, ' ')
      .trim();
    // JSON-quoted strings are valid YAML double-quoted scalars. Quoting also
    // prevents #RRGGBB values from being interpreted as YAML comments.
    const lines = ['name: ' + JSON.stringify(stem),
      'description: ' + JSON.stringify(label || stem), 'colors:'];
    for (const [role, fields] of Object.entries(hermesRoles)) {
      const value = theme?.[role];
      if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
        throw new TypeError('主题颜色 ' + role + ' 必须是 #RRGGBB 格式。');
      }
      for (const field of fields) lines.push('  ' + field + ': "' + value + '"');
    }
    return { content: lines.join('\n') + '\n', filename: stem + '.yaml',
      mime: 'application/yaml;charset=utf-8' };
  }

  function build(target, theme) {
    if (target === 'hermes') return hermes(theme);
    throw new RangeError('不支持的主题导出格式。');
  }

  const api = Object.freeze({ build });
  globalThis.MoreExports = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
