// Illustrative terminal transcripts. No commands, client discovery or session data.
(() => {
  'use strict';
  const tr = (zh, en) => globalThis.TintLang?.en ? en : zh;
  const escape = value => String(value).replace(/[&<>"]/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const mark = symbol => symbol ? '<span class="tt-glyph" aria-hidden="true">' + symbol + '</span>' : '';
  const row = (left, right = '') =>
    '<div class="tt-row"><span>' + left + '</span><span>' + right + '</span></div>';
  const dim = text => '<span class="tt-dim">' + text + '</span>';
  const wide = text => '<span class="tt-wide">' + text + '</span>';
  const prompt = (prefix, hint = '') => '<div class="tt-prompt">' + mark(prefix) +
    '<span class="tt-entry"><i class="tt-caret" aria-hidden="true"></i>' + hint + '</span></div>';
  const footer = (entry, status = '') => '<div class="tt-foot">' + entry + status + '</div>';
  const model = (text, key) => '<button type="button" class="tt-model" data-tt-model ' +
    'aria-haspopup="dialog" title="' + tr('预览模型选择', 'Preview model selector') + ' · ' +
    key + '"><span>' + text + '</span></button>';

  // An original five-row bitmap alphabet for the gradient terminal heading.
  function bitmap(word) {
    const letters = { G: [15,16,23,17,15], E: [31,16,30,16,31], M: [17,27,21,17,17],
      I: [14,4,4,4,14], N: [17,25,21,19,17], D: [30,17,17,17,30],
      R: [30,17,30,18,17], O: [14,17,17,17,14], C: [15,16,16,16,15],
      U: [17,17,17,17,14], S: [15,16,14,1,30], H: [17,17,31,17,17] };
    const paths = [...word].map((letter, x) => {
      let d = '';
      letters[letter].forEach((bits, y) => {
        for (let i = 0; i < 5; i++) {
          if (bits & (16 >> i)) d += 'M' + (x * 6 + i) + ' ' + y + 'h.92v.92h-.92Z';
        }
      });
      return '<path d="' + d + '"/>';
    });
    return '<svg class="tt-bitmap" role="img" aria-label="' + word + '" viewBox="0 0 ' +
      (word.length * 6 - 1) + ' 5">' + paths.join('') + '</svg>';
  }
  const geminiHeading = bitmap('GEMINI');
  const droidHeading = bitmap('DROID');
  const crushHeading = bitmap('CRUSH');

  function render({ target, scene, title, sample }) {
    // Only the syntax markup comes from a trusted HTML template in app.js.
    const [question, answer, filename] = sample.slice(0, 3).map(escape);
    const file = filename.split(/\s+/)[0];
    const name = escape(title);
    const edit = scene === 'diff';
    const action = edit ? 'Edit' : 'Write';
    const user = glyph => '<div class="tt-user">' + mark(glyph) + '<span>' + question + '</span></div>';
    const reply = glyph => '<div class="tt-answer">' + mark(glyph) +
      '<span data-typing>' + answer + '</span></div>';
    const result = (heading, after = '') => '<div class="tt-result" data-reveal>' +
      '<div class="tt-file">' + heading + '</div><pre>' + sample[3] + '</pre>' + after + '</div>';
    const page = (style, body) => '<div class="tt-screen tt-' + style + '">' + body + '</div>';
    const path = '<span class="tt-filepath">' + filename + '</span>';
    const shortcuts = '? for shortcuts';
    const context = '94% context left';

    switch (target) {
      case 'claude':
        return page('claude',
          '<div class="tt-intro"><span class="tt-flare">✳</span><div><strong>Claude Code</strong>' +
          wide(dim('  ·  Sonnet')) + '<div class="tt-sub">demo  /  main</div></div></div>' +
          user('❯') + reply('●') +
          result(mark('●') + '<strong>' + (edit ? 'Update' : 'Write') + '</strong>(' + path + ')' +
            '<span class="tt-branch">⎿</span>') +
          footer(prompt('❯',tr('输入 /help 查看帮助','Try /help for help')), row(shortcuts, wide('shift+tab to cycle modes'))));

      case 'terminal':
        return page('codex',
          '<div class="tt-intro"><div><strong>&gt;_ OpenAI Codex</strong></div>' +
          '<div>' + dim('model') + 'gpt-5  ·  medium' + wide('  <u>/model</u>') + '</div>' +
          '<div class="tt-wide">' + dim('directory') + 'demo</div></div>' +
          user('›') + reply('•') +
          result(mark('•') + (edit ? 'Edited ' : 'Added ') + path) +
          footer(prompt('›', tr('继续描述任务', 'Describe the next step')), row(context, wide('/status   ') + shortcuts)));

      case 'gemini':
        return page('gemini',
          '<div class="tt-intro"><div class="tt-gemini-wordmark"><i aria-hidden="true">❯</i>' +
          geminiHeading + '</div><strong>Gemini CLI</strong>' + dim(' v0.74.1') + '</div>' +
          user('&gt;') + reply('✦') +
          result('<span class="tt-good">✓</span> <strong>' + (edit ? 'Edit' : 'WriteFile') +
            '</strong>  ' + path) +
          footer(prompt('&gt;', tr('输入消息，或用 @ 引用文件', 'Type a message or use @ for files')),
            row('<b>demo</b> (main)', wide('/tools  ·  ') + 'Gemini')));

      case 'qwen':
        return page('qwen',
          '<div class="tt-intro"><div class="tt-stripes" aria-hidden="true">▰<br>▰<br>▰</div>' +
          '<div><strong>&gt;_ Qwen Code</strong><div class="tt-sub">Qwen Coder' +
          wide('   /model') + '  ·  demo</div></div></div>' +
          user('&gt;') + reply('✦') + result('<span class="tt-good">✓</span> ' + action + '  ' + path) +
          footer(prompt('&gt;', tr('输入消息，/ 查看命令', 'Type a message or / for commands')),
            row('<b>shift+tab</b>  mode' + wide(' · default'), '6% context used')));

      case 'opencode':
      case 'opencode-v1': {
        const v2 = target === 'opencode';
        const tabs = '<div class="tt-tabs"><strong>1  ' + file + '</strong>' +
          wide('2  Review') + '<span>＋</span></div>';
        const summary = '<div class="tt-summary">' + row('<strong># ' + file + '</strong>', 'demo  ·  main') + '</div>';
        const rail = '<div class="tt-rail"><strong>Context</strong><span>6% used</span>' +
          '<strong>Files</strong><span class="tt-good">' + file + '</span>' +
          '<strong>LSP</strong><span>TypeScript</span></div>';
        // Both isolated builds put the provider next to Build. The shortcut
        // strip shares a line with the directory in 2.x, but not in 1.x.
        const editor = '<div class="tt-compose">' + prompt('', 'Ask anything…') +
          row('<strong>Build</strong>  ' + model('Big Pickle', 'Ctrl+X M') + dim('  OpenCode')) + '</div>';
        const keys = '<b>' + (v2 ? 'shift+tab' : 'tab') + '</b> agents' +
          wide('   <b>ctrl+p</b> commands');
        return page(v2 ? 'v2' : 'v1', (v2 ? tabs : summary) +
          '<div class="tt-session"><div class="tt-center">' +
          user('') + reply('') + result('<strong>' + action + '</strong>  ' + path,
            '<div class="tt-turn">' + mark('▣') + 'Build</div>') +
          footer(editor, row(v2 ? '~/demo' : '', keys) + row(v2 ? '' : '~/demo', v2 ? '2.7.0' : '1.19.6')) +
          '</div>' + (v2 ? '' : rail) + '</div>');
      }

      case 'kimi':
        return page('kimi',
          row('<strong>Kimi Code</strong>', dim('demo  /  main')) +
          user('●') + reply('') + result(mark('↳') + action + '  ' + path) +
          footer(prompt('›', tr('继续输入，@ 引用文件', 'Ask a follow-up or use @ for files')),
            row('<strong>Kimi</strong>' + wide('  ·  /model'), wide('shift+tab  plan  ·  ')+'<b>Always Ask</b>')));

      case 'aider':
        return page('aider',
          '<div class="tt-intro"><div>' + mark('$') + 'aider ' + file + '</div>' +
          '<div class="tt-sub">' + wide('Git repo: .git<br>') + 'Repo-map: 1024 tokens</div></div>' +
          user('&gt;') + reply('') +
          result(path, '<div class="tt-sub">Applied edit to ' + file + '</div>') +
          footer('<div class="tt-attachment">' + file + '</div>' + prompt('&gt;', tr('/add 添加文件 · /diff 查看修改','/add files · /diff changes'))));

      case 'pi':
        return page('pi',
          '<div class="tt-intro"><strong>pi</strong> v1.12.0' +
          '<div class="tt-sub">' + wide('escape interrupt · ') + '/ commands · ctrl+o more</div></div>' +
          user('') + reply('') + result('<strong>' + action.toLowerCase() + '</strong>  ' + path) +
          footer(prompt(''), row('/tmp/demo') + row('0.0%/0 (auto)', model('unknown', 'Ctrl+L'))));

      case 'hermes':
        return page('hermes',
          '<div class="tt-intro">' + row('<strong>Hermes Agent</strong>', 'demo  ·  main') + '</div>' +
          user('❯') + '<div class="tt-envelope"><div class="tt-legend">Hermes</div>' +
          reply('') + result(mark('┊') + (edit ? 'patch' : 'write_file') + '  ' + path) + '</div>' +
          footer(prompt('❯',tr('/help 查看命令','/help for commands')), row('<strong>demo</strong>' + wide('  ·  main'), '6% context')));

      case 'copilot-cli': {
        const tabs = '<div class="tt-hub"><strong>[Current]</strong><span>Sessions</span>' +
          '<span>Issues</span>' + wide('Pull requests') + wide('Gists') + '</div>';
        const intro = '<div class="tt-copilot-banner"><div><strong>Copilot</strong> v1.0.129</div>' +
          '<div><b>Getting started</b><div>/model' + wide(' — Switch models') + ' · Auto</div></div></div>';
        const transcript = '<div class="tt-copilot-main">' + tabs + intro +
          user('❯') + reply('●') + result(mark('✓') + action + '  ' + path) +
          footer(prompt('❯', tr('输入 / 查看命令','Type / for commands')),
            row('demo  /  main', wide('ctrl+x h  sessions'))) + '</div>';
        return page('copilot', transcript);
      }

      case 'cursor-cli':
        return page('cursor',
          '<div class="tt-cursor-head">' + row('<strong>Cursor Agent</strong>', 'demo  ·  main') +
          '<div class="tt-sub">' + dim('Agent   /plan   /ask') + '</div></div>' +
          user('→') + reply('') + result('<span class="tt-good">●</span>  ' + action + '  ' + path) +
          footer(prompt('→', tr('输入后续任务…','Ask a follow-up…')),
            row('<b>Agent</b>' + wide('  ·  /model'), '/help')));

      case 'openclaw':
        return page('openclaw',
          '<div class="tt-gateway"><strong>openclaw tui' + wide(' - ws://demo.invalid') +
            ' - agent main - session main</strong><div>idle</div><div>agent main | session main' +
            wide(' | Sonnet | deliver:off') + ' | tokens 8k/128k</div></div>' +
          user('') + reply('') + result(mark('✓') + (edit?'edit':'write') + '  ' + path) +
          footer(prompt('', tr('输入消息，/session 切换会话','Message · /session to switch'))));

      case 'droid':
        return page('droid',
          '<div class="tt-factory">' + droidHeading + '<div>v1.42.0</div>' +
          wide('<b>shift+tab</b> to cycle modes · <b>ctrl+N</b> to cycle models') + '</div>' +
          user('&gt;') + reply('●') + result(mark('✓') + '<strong>' + (edit?'Edit':'Create') + '</strong>  ' + path) +
          footer(prompt('&gt;', tr('描述要完成的任务','What would you like to build?')),
            row('<b>ctrl+L</b> for autonomy', '<b>tab</b> for reasoning')));

      case 'goose':
        return page('goose',
          '<div class="tt-intro">' + mark('$') + 'goose session -n demo' +
          '<div class="tt-sub">starting session  <strong>demo</strong>' + wide('  ·  working directory: ./demo') + '</div></div>' +
          user('❯') + reply('') + result('<strong>text_editor</strong>  |  developer' +
            '<div class="tt-sub">' + dim('path: ') + path + '</div>') +
          footer(prompt('❯', tr('/help 查看可用命令','/help for commands'))));

      case 'amp':
        return page('amp',
          row('<strong>amp</strong>  /  ' + dim('demo'), 'Thread  ·  ' + file) +
          user('›') + reply('') + result(mark('↳') + (edit?'edit_file':'create_file') + '  ' + path) +
          footer(prompt('', tr('输入消息或拖入图片','Message or drop an image')),
            row('<b>ctrl+o</b>  commands', wide('alt+t  expand tools'))));

      case 'crush':
        return page('crush',
          '<div class="tt-crush-head"><div>' + row('<strong>Charm™</strong>', 'v1.2.1') +
          crushHeading + '</div></div>' +
          '<div class="tt-session"><div class="tt-center">' +
          user('') + reply('◆') + result('<strong>' + action + '</strong>  ' + path) +
          footer(prompt('›', tr('继续会话…','Continue session…')),
            row('<b>ctrl+p</b>  commands', wide('ctrl+l  ') + model('Prism', 'Ctrl+L'))) +
          '</div><div class="tt-rail"><strong>Provider</strong>Charm Hyper<strong>Context</strong>6% used' +
          '<strong>Files</strong><span class="tt-good">' + file + '</span></div></div>');

      default:
        return page('shell', row('<strong>' + name + '</strong>', 'demo  ·  main') +
          user('›') + reply('•') + result(path) +
          footer(prompt('›', tr('继续输入…', 'Continue…')), row('/help', wide('main'))));
    }
  }
  globalThis.TintTerminal = Object.freeze({ render });
})();
