// Terminal color schemes only. No client, environment or filesystem access.
(() => {
  'use strict';

  // ANSI slots 0–7, followed by their bright variants in the same order.
  const hues = ['black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white'];
  const slots = hues.concat(hues.map(key => 'bright' + key[0].toUpperCase() + key.slice(1)));
  const plain = 'text/plain;charset=utf-8';

  function ghostty(s, colors) {
    return [
      'background = ' + s.background,
      'foreground = ' + s.foreground,
      'cursor-color = ' + s.cursorColor,
      'cursor-text = ' + s.background,
      'selection-background = ' + s.selectionBackground,
      'selection-foreground = ' + s.foreground,
      ...colors.map((color, index) => 'palette = ' + index + '=' + color)
    ].join('\n') + '\n';
  }

  function kitty(s, colors) {
    return [
      'background ' + s.background,
      'foreground ' + s.foreground,
      'cursor ' + s.cursorColor,
      'cursor_text_color ' + s.background,
      'selection_background ' + s.selectionBackground,
      'selection_foreground ' + s.foreground,
      ...colors.map((color, index) => 'color' + index + ' ' + color)
    ].join('\n') + '\n';
  }

  function alacritty(s, colors) {
    const group = offset => Object.fromEntries(hues.map((key, index) =>
      [key === 'purple' ? 'magenta' : key, colors[offset + index]]
    ));
    const tables = {
      primary: { background: s.background, foreground: s.foreground },
      cursor: { text: s.background, cursor: s.cursorColor },
      selection: { text: s.foreground, background: s.selectionBackground },
      normal: group(0),
      bright: group(8)
    };
    return Object.entries(tables).map(([name, table]) => [
      '[colors.' + name + ']',
      ...Object.entries(table).map(([key, color]) => key + ' = "' + color + '"')
    ].join('\n')).join('\n\n') + '\n';
  }

  function iterm2(s, colors) {
    // A single iTerm preset is a flat property list keyed by color role.
    // Only fixed keys and numeric channel values enter the XML.
    const entries = {
      'Background Color': s.background,
      'Foreground Color': s.foreground,
      'Bold Color': s.foreground,
      'Link Color': s.cursorColor,
      'Cursor Color': s.cursorColor,
      'Cursor Text Color': s.background,
      'Selection Color': s.selectionBackground,
      'Selected Text Color': s.foreground
    };
    colors.forEach((color, index) => { entries['Ansi ' + index + ' Color'] = color; });
    const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<plist version="1.0">', '<dict>'];
    for (const [key, color] of Object.entries(entries)) {
      lines.push('  <key>' + key + '</key>', '  <dict>',
        '    <key>Color Space</key><string>sRGB</string>',
        '    <key>Alpha Component</key><real>1</real>');
      for (const [index, channel] of ['Red', 'Green', 'Blue'].entries()) {
        const start = 1 + 2 * index;
        const value = parseInt(color.slice(start, start + 2), 16) / 255;
        lines.push('    <key>' + channel + ' Component</key><real>' + value + '</real>');
      }
      lines.push('  </dict>');
    }
    lines.push('</dict>', '</plist>');
    return lines.join('\n') + '\n';
  }

  const formats = {
    iterm2: [iterm2, '.itermcolors', 'application/xml;charset=utf-8'],
    ghostty: [ghostty, '.ghostty', plain],
    alacritty: [alacritty, '.alacritty.toml', 'application/toml;charset=utf-8'],
    kitty: [kitty, '.kitty.conf', plain]
  };

  function build(target, theme) {
    if (!Object.hasOwn(formats, target)) throw new RangeError('不支持的终端配色格式。');
    // Reuse validation, safe filenames, and the same derived ANSI colors as
    // Windows Terminal and VS Code. Never interpolate a user-provided name.
    const host = globalThis.HostExports.build('windows-terminal', theme);
    const scheme = JSON.parse(host.content);
    const colors = slots.map(key => scheme[key]);
    const [serialize, extension, mime] = formats[target];
    return {
      content: serialize(scheme, colors),
      filename: host.filename.replace(/\.windows-terminal\.json$/, extension),
      mime
    };
  }

  const api = Object.freeze({ build });
  globalThis.TerminalExports = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
