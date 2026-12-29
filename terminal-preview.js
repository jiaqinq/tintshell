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

  // An original five-row bitmap alphabet for the gradient terminal heading.
  function bitmap(word) {
    const letters = { G: [15,16,23,17,15], E: [31,16,30,16,31], M: [17,27,21,17,17],
      I: [14,4,4,4,14], N: [17,25,21,19,17] };
    const paths = [...word].map((letter, x) => {
      let d = '';
      letters[letter].forEach((bits, y) => {
        for (let i = 0; i < 5; i++) {
          if (bits & (16 >> i)) d += 'M' + (x * 6 + i) + ' ' + y + 'h.92v.92h-.92Z';
        }
      });
      return '<path d="' + d + '"/>';
    });
    return '<svg class="tt-bitmap" aria-hidden="true" viewBox="0 0 35 5">' + paths.join('') + '</svg>';
  }
  const geminiHeading = bitmap('GEMINI');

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
          '<div class="tt-intro">' + geminiHeading + wide('CLI') + '</div>' +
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
          footer(prompt('&gt;', tr('输入消息，/ 查看命令', 'Type a message or / for commands')), row(shortcuts, '6% context used')));

      case 'opencode':
      case 'opencode-v1': {
        const v2 = target === 'opencode';
        const tabs = '<div class="tt-tabs"><strong>1  ' + file + '</strong>' +
          wide('2  Review') + '<span>＋</span></div>';
        const summary = '<div class="tt-summary">' + row('<strong># ' + file + '</strong>', 'demo  ·  main') + '</div>';
        const rail = '<div class="tt-rail"><strong>Context</strong><span>6% used</span>' +
          '<strong>Files</strong><span class="tt-good">' + file + '</span>' +
          '<strong>LSP</strong><span>TypeScript</span></div>';
        const editor = '<div class="tt-compose">' + prompt('', 'Ask anything…') +
          row('<strong>Build</strong>' + wide('  ·  demo'), 'ctrl+p  commands') + '</div>';
        return page(v2 ? 'v2' : 'v1', (v2 ? tabs : summary) +
          '<div class="tt-session"><div class="tt-center">' +
          user('') + reply('') + result('<strong>' + action + '</strong>  ' + path,
            '<div class="tt-turn">' + mark('▣') + 'Build</div>') +
          footer(editor, row(v2 ? 'shift+tab  agents' : 'tab  agents', 'demo  ·  main')) +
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
          '<div class="tt-intro"><strong>pi</strong>' + wide('   /hotkeys') +
          '<div class="tt-sub">[Context]  AGENTS.md</div></div>' +
          user('') + reply('') + result('<strong>' + action.toLowerCase() + '</strong>  ' + path) +
          footer(prompt(''), row('demo (main)', wide('ctrl+o  tools')) +
            row('↑1.2k  ↓86  ·  6%', 'Sonnet  ·  low')));

      case 'hermes':
        return page('hermes',
          '<div class="tt-intro">' + row('<strong>Hermes Agent</strong>', 'demo  ·  main') + '</div>' +
          user('❯') + '<div class="tt-envelope"><div class="tt-legend">Hermes</div>' +
          reply('') + result(mark('┊') + (edit ? 'patch' : 'write_file') + '  ' + path) + '</div>' +
          footer(prompt('❯',tr('/help 查看命令','/help for commands')), row('<strong>demo</strong>' + wide('  ·  main'), '6% context')));

      case 'copilot-cli': {
        const sidebar = '<div class="tt-sessions"><strong>Sessions</strong><div>demo</div>' +
          '<b>● ' + file + '</b><div>+ New session</div></div>';
        const transcript = '<div class="tt-copilot-main">' +
          row('<strong>GitHub Copilot</strong>', 'demo  /  main') +
          user('❯') + reply('●') + result(mark('✓') + action + '  ' + path) +
          footer(prompt('❯', tr('输入 / 查看命令','Type / for commands')),
            row('<b>Auto</b>  ·  /model', wide('ctrl+x h  sessions'))) + '</div>';
        return page('copilot', transcript + sidebar);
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
          '<div class="tt-gateway">' + row('<strong>openclaw tui</strong>'+wide('  ws://demo.invalid'), 'agent main · session main') + '</div>' +
          user('') + reply('') + result(mark('✓') + (edit?'edit':'write') + '  ' + path) +
          footer(row('<span class="tt-good">connected</span>  |  idle') +
            row('agent main | session main' + wide(' | Sonnet | think low'), '8k/128k') +
            prompt('', tr('输入消息，/session 切换会话','Message · /session to switch'))));

      case 'droid':
        return page('droid',
          '<div class="tt-factory">' + mark('▰') + '<strong>Droid</strong>' + dim('   /   demo') + '</div>' +
          user('&gt;') + reply('●') + result(mark('✓') + '<strong>' + (edit?'Edit':'Create') + '</strong>  ' + path) +
          footer(prompt('&gt;', tr('描述要完成的任务','What would you like to build?')),
            row('<b>Normal</b>' + wide('  ·  Auto Off'), 'shift+tab  Spec')));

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
          '<div class="tt-crush-head">' + row('<strong>CRUSH</strong>', 'demo  /  main') + '</div>' +
          '<div class="tt-session"><div class="tt-center">' +
          user('') + reply('◆') + result('<strong>' + action + '</strong>  ' + path) +
          footer(prompt('›', tr('继续会话…','Continue session…')),
            row('<b>ctrl+p</b>  commands', 'ctrl+l  models')) +
          '</div><div class="tt-rail"><strong>Model</strong>Sonnet<strong>Context</strong>6% used' +
          '<strong>Files</strong><span class="tt-good">' + file + '</span></div></div>');

      default:
        return page('shell', row('<strong>' + name + '</strong>', 'demo  ·  main') +
          user('›') + reply('•') + result(path) +
          footer(prompt('›', tr('继续输入…', 'Continue…')), row('/help', wide('main'))));
    }
  }
  globalThis.TintTerminal = Object.freeze({ render });
})();
