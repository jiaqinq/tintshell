// Generate only ephemeral host settings and a synthetic TypeScript sample.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
if (process.platform !== 'linux' || process.env.GITHUB_ACTIONS !== 'true' ||
    process.env.RUNNER_ENVIRONMENT !== 'github-hosted' || process.env.GITHUB_REF !== 'refs/heads/proof-editors') {
  throw Error('Hosted editor probe only');
}
const root = process.argv[2];
const id = process.argv[3];
const baseline = process.argv[4] === 'baseline';
assert.match(root, /^\/tmp\/tint-editors-[a-zA-Z0-9]+$/);
assert.match(id, /^(cursor|windsurf|trae|kiro|antigravity|zed|junie|jetbrains-ai|copilot-jb)$/);
for (const module of ['palette','color','exports','host-exports','editor-exports','formats']) {
  require('../' + module + '.js');
}
const theme = TintPalette.presets[0];
const format = TintFormats.profiles[id].format;
const output = TintFormats.build(format, theme);
const save = (file, content) => {
  const dest = path.join(root, baseline ? id + '-baseline' : id, file);
  fs.mkdirSync(path.dirname(dest), {recursive: true});
  fs.writeFileSync(dest, typeof content === 'string' ? content : JSON.stringify(content, null, 2), {flag:'wx'});
};
save('sample.ts', '// TintShell · 暮色山岚\n\nfunction greet(name: string) {\n  return "Hello, " + name + "!";\n}\n\nconsole.log(greet("World"));\n');
if (format === 'zed') {
  save('.config/zed/keymap.json', [{context:'Workspace', bindings:{'ctrl-shift-f8':'agent::ToggleFocus'}}]);
  if (!baseline) save('.config/zed/themes/tintshell.json', output.content);
  save('.config/zed/settings.json', {
    theme: baseline ? undefined : JSON.parse(output.content).themes[0].name,
    auto_update: false, buffer_font_size: 18,
    telemetry: {diagnostics: false, metrics: false}
  });
} else if (format === 'jetbrains') {
  save('config/colors/tintshell.icls', output.content);
  save('config/options/colors.scheme.xml',
    '<application><component name="EditorColorsManagerImpl"><global_color_scheme name="' + theme.name + '"/></component></application>\n');
  const home = path.join(root, id);
  save('idea.properties', ['config','plugins','system','log'].map(key =>
    'idea.' + key + '.path=' + path.join(home, key)).join('\n') +
    '\nidea.is.statistics.allowed=false\nidea.suppress.statistics.report=true\n');
} else {
  assert.equal(format, 'vscode-settings');
  save('profile/User/settings.json', {
    ...(baseline ? {} : JSON.parse(output.content)),
    'telemetry.telemetryLevel':'off','telemetry.enableTelemetry':false,'telemetry.enableCrashReporter':false,
    'extensions.autoUpdate':false,'extensions.autoCheckUpdates':false,'update.mode':'none',
    'workbench.enableExperiments':false,'editor.fontSize':18,'editor.minimap.enabled':false
  });
}
console.log(id + (baseline ? ' staged clean control' : ' staged ' + format + ' (reference background ' + theme.bg + ')'));
