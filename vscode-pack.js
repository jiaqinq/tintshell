// In-memory VS Code theme builder. Load palette.js, host-exports.js and
// (for VSIX files only) zip.js first. No extension entry point is generated.
(() => {
  'use strict';

  // Workbench IDs are an allowlist, in order of increasing specificity.
  // A chat request has no dedicated text foreground. Don't simulate one by
  // recoloring all text or by inventing an unregistered "chat.*" field.
  const bindings = {
    frame: {
      color: 'foreground editor.foreground terminal.foreground',
      background: 'agents.background editor.background terminal.background panel.background',
      borderColor: 'window.activeBorder window.inactiveBorder'
    },
    bar: {
      color: 'titleBar.activeForeground titleBar.inactiveForeground',
      background: 'titleBar.activeBackground titleBar.inactiveBackground', borderColor: 'titleBar.border'
    },
    title: {color: 'titleBar.activeForeground'},
    body: {
      color: 'editor.foreground terminal.foreground agentsPanel.foreground',
      background: 'editor.background terminal.background panel.background agentsPanel.background',
      borderColor: 'editorGroup.border panel.border agentsPanel.border'
    },
    nav: {
      color: 'sideBar.foreground activityBar.foreground',
      background: 'sideBar.background activityBar.background', borderColor: 'sideBar.border activityBar.border'
    },
    ask: {
      background: 'chat.requestBackground chat.requestBubbleBackground chat.requestBubbleHoverBackground',
      borderColor: 'chat.requestBorder'
    },
    answer: {
      color: 'inlineChat.foreground activeSessionView.foreground',
      background: 'inlineChat.background activeSessionView.background',
      borderColor: 'inlineChat.border', shadowColor: 'inlineChat.shadow'
    },
    block: {
      background: 'textCodeBlock.background', color: 'textPreformat.foreground', borderColor: 'textPreformat.border'
    },
    code: {
      color: 'editor.foreground', background: 'editor.background textCodeBlock.background',
      borderColor: 'chat.requestCodeBorder'
    },
    input: {
      color: 'input.foreground agentsChatInput.foreground',
      background: 'input.background inlineChatInput.background agentsChatInput.background',
      borderColor: 'input.border inlineChatInput.border agentsChatInput.border'
    },
    send: {color: 'button.foreground', background: 'button.background', borderColor: 'button.border'},
    permission: {color: 'button.secondaryForeground', background: 'button.secondaryBackground', borderColor: 'button.secondaryBorder'},
    menu: {color: 'menu.foreground', background: 'menu.background', borderColor: 'menu.border', shadowColor: 'widget.shadow'},
    option: {color: 'menu.foreground', background: 'menu.background'},
    active: {color: 'menu.selectionForeground', background: 'menu.selectionBackground', borderColor: 'menu.selectionBorder'},
    modelButton: {color:'dropdown.foreground',background:'dropdown.background',borderColor:'dropdown.border'},
    modelPanel: {color:'quickInput.foreground',background:'quickInput.background'},
    modelTitle: {background:'quickInputTitle.background'},
    modelSearch: {color:'input.foreground',background:'input.background',borderColor:'input.border'},
    modelRow: {color:'dropdown.foreground',background:'dropdown.listBackground'},
    modelActive: {color:'quickInputList.focusForeground',background:'quickInputList.focusBackground'},
    modelMark: {color:'quickInputList.focusIconForeground'},
    footer: {color: 'statusBar.foreground', background: 'statusBar.background', borderColor: 'statusBar.border'},
    status: {color: 'statusBar.foreground', background: 'statusBar.background', borderColor: 'statusBar.border'},
    icons: {color: 'icon.foreground'},
    toolbar: {color: 'tab.inactiveForeground', background: 'editorGroupHeader.tabsBackground tab.inactiveBackground', borderColor: 'editorGroupHeader.tabsBorder'},
    file: {color: 'tab.activeForeground chat.editedFileForeground', background: 'tab.activeBackground', borderColor: 'tab.activeBorder'},
    error: {color: 'errorForeground'},
    added: {color: 'chat.linesAddedForeground editorGutter.addedBackground diffEditorOverview.insertedForeground'},
    removed: {color: 'chat.linesRemovedForeground editorGutter.deletedBackground diffEditorOverview.removedForeground'}
  };
  const tokenGroups = {
    keyword: 'keyword', func: 'entity.name.function', string: 'string', error: 'invalid',
    added: 'markup.inserted', removed: 'markup.deleted'
  };

  function resolve(raw, parts) {
    const t = TintPalette.normalize(raw);
    const vs = JSON.parse(HostExports.build('vscode', t).content);
    const assigned = new Map();
    const selected = {};

    function read(group, key) {
      if (!Object.hasOwn(parts, group) || !parts[group] || !Object.hasOwn(parts[group], key)) return;
      const value = parts[group][key];
      if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
        throw new TypeError('请检查组件 ' + group + '.' + key + ' 的颜色');
      }
      return value.toUpperCase();
    }
    function set(id, value, group, key) {
      vs.colors[id] = value;
      assigned.set(id, [group, key]);
    }
    for (const [group, fields] of Object.entries(bindings)) {
      for (const [key, ids] of Object.entries(fields)) {
        const value = read(group, key);
        if (value) for (const id of ids.split(' ')) set(id, value, group, key);
      }
    }
    // Diff decorations must remain translucent, even for opaque swatches.
    for (const [group, op] of [['added', 'inserted'], ['removed', 'removed']]) {
      const color = read(group, 'background');
      if (color) {
        set('diffEditor.' + op + 'LineBackground', color + '18', group, 'background');
        set('diffEditor.' + op + 'TextBackground', color + '38', group, 'background');
      }
    }
    // Track final owners, not earlier writes superseded by a more specific part.
    for (const [group, key] of assigned.values()) {
      (selected[group] ??= {})[key] = read(group, key);
    }
    // Split the two shared TextMate rules when either half is customized.
    // Changing strings must not accidentally color all inserted lines.
    const tokens = {};
    for (const [group, scope] of Object.entries(tokenGroups)) {
      const value = read(group, 'color');
      const index = vs.tokenColors.findIndex(rule => rule.scope.includes(scope));
      const rule = vs.tokenColors[index];
      if (value) {
        if (rule.scope.includes('markup.inserted') || rule.scope.includes('markup.deleted')) {
          const rest = rule.scope.filter(item => item !== scope);
          if (rest.length) vs.tokenColors.splice(index, 1,
            {scope: [scope], settings: {foreground: value}}, {scope: rest, settings: rule.settings});
          else rule.settings.foreground = value;
        } else rule.settings.foreground = value;
        (selected[group] ??= {}).color = value;
      }
      tokens[group] = value || rule.settings.foreground;
    }

    const c = vs.colors;
    // Variables carry an explicit foreground in our base theme, so they
    // would otherwise keep the old ink when changing editor contrast.
    const variables = vs.tokenColors.find(rule => rule.scope.includes('variable'));
    variables.settings.foreground = c['editor.foreground'];
    const effective = {
      ...t, opacity: 100, bg: c['editor.background'], text: c['editor.foreground'],
      surface: c['sideBar.background'], accent: c['button.background'], syntax: tokens.keyword,
      success: c['chat.linesAddedForeground'], danger: c['chat.linesRemovedForeground']
    };
    // Reuse the host's contrast and light/dark inference. Do not overwrite
    // an explicit button foreground when its background changes.
    if (effective.bg !== t.bg || effective.text !== t.text || effective.accent !== t.accent) {
      const host = JSON.parse(HostExports.build('vscode', effective).content);
      vs.type = host.type;
      if (!selected.send?.color) c['button.foreground'] = host.colors['button.foreground'];
    }
    const used = Object.entries(selected).flatMap(([id, fields]) => Object.keys(fields).map(key => id + '.' + key));
    const preview = {
      ...selected,
      keyword: {color: tokens.keyword}, func: {color: tokens.func},
      string: {color: tokens.string}, error: {color: tokens.error},
      ask: {background: c['chat.requestBubbleBackground'], ...selected.ask},
      input: {background: c['input.background'], color: c['input.foreground'], ...selected.input},
      send: {background: c['button.background'], color: c['button.foreground'], ...selected.send}
    };
    return {vs, projection: {theme: effective, parts: preview, used}};
  }

  function theme(raw, parts = {}) {
    return resolve(raw, parts).vs;
  }
  function settings(raw, parts = {}) {
    const vs = theme(raw, parts);
    return {'workbench.colorCustomizations': vs.colors, 'editor.tokenColorCustomizations': {textMateRules: vs.tokenColors}};
  }
  function project(raw, parts = {}) {
    return resolve(raw, parts).projection;
  }

  const format = obj => JSON.stringify(obj, null, 2) + '\n';
  // An identifier for local variants, so changed colors can coexist even
  // when they share a display name. Never use the user's label as a path.
  function variant(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16).padStart(8, '0');
  }
  const xml = value => value.replace(/[\ufffe\uffff]/g, '\ufffd')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
  const types = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">\n' +
    '  <Default Extension="json" ContentType="application/json"/>\n' +
    '  <Default Extension="vsixmanifest" ContentType="text/xml"/>\n' +
    '</Types>\n';
  function manifest(pkg) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">\n' +
      '  <Metadata>\n' +
      '    <Identity Language="en-US" Id="' + pkg.name + '" Version="' + pkg.version + '" Publisher="' + pkg.publisher + '"/>\n' +
      '    <DisplayName>' + xml(pkg.displayName) + '</DisplayName>\n' +
      '    <Description xml:space="preserve">' + xml(pkg.description) + '</Description>\n' +
      '    <Tags>theme</Tags><Categories>Themes</Categories><GalleryFlags/>\n' +
      '    <Properties>\n' +
      '      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="' + pkg.engines.vscode + '"/>\n' +
      '      <Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="false"/>\n' +
      '    </Properties>\n' +
      '  </Metadata>\n' +
      '  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>\n' +
      '  <Dependencies/>\n' +
      '  <Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets>\n' +
      '</PackageManifest>\n';
  }
  function build(raw, parts = {}) {
    const vs = theme(raw, parts);
    const content = format(vs);
    const key = variant(content);
    const file = 'themes/tintshell-color-theme.json';
    const pkg = {
      name: 'theme-' + key, displayName: 'TintShell · ' + vs.name,
      publisher: 'tintshell-local', version: '1.0.0',
      description: 'A local color theme created with TintShell.',
      engines: {vscode: '^1.85.0'}, categories: ['Themes'],
      contributes: {themes: [{id: 'tintshell-' + key, label: vs.name, uiTheme: vs.type === 'dark' ? 'vs-dark' : 'vs', path: './' + file}]}
    };
    const bytes = TintZip.pack({
      '[Content_Types].xml': types, 'extension.vsixmanifest': manifest(pkg),
      'extension/package.json': format(pkg), ['extension/' + file]: content
    });
    return {filename: 'tintshell-' + pkg.name + '.vsix', mime: 'application/vsix', content: bytes};
  }

  globalThis.TintVSIX = Object.freeze({build, theme, settings, project});
})();
