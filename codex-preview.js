// A local, illustrative desktop session. Rendering a preview has no side effects.
(() => {
  'use strict';

  const paths = {
    edit: 'M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6M9 15l1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8-4 1Z',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6.5V12l3.5 2.5',
    grid: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 17h6M17 14v6',
    folder: 'M2 7a2.5 2.5 0 0 1 2.5-2.5H10l2.5 3H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
    plus: 'M12 4v16M4 12h16',
    settings: 'M4 6h16M4 12h16M4 18h16M8 4v4M15 10v4M10 16v4',
    more: 'M5 12h.2M12 12h.2M19 12h.2',
    terminal: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM7 9l3 3-3 3m6 0h4',
    panel: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM15 4v16',
    tick: 'M20.8 12a8.8 8.8 0 1 1-17.6 0 8.8 8.8 0 1 1 17.6 0ZM8 12l2.7 2.7 5.5-5.6',
    right: 'M9 6l6 6-6 6',
    down: 'M6 9l6 6 6-6',
    copy: 'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15 5q0-2-2-2H5q-2 0-2 2v8q0 2 2 2',
    like: 'M7 10v10H3V10ZM7 10l4-4 1-4q4 0 3 6l-.4 1H19q3 0 2.3 3l-1.6 6q-.5 2-3 2H7',
    mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v3',
    arrow: 'M12 20V4M5 11l7-7 7 7',
  };
  const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="' +
    (key === 'more' ? 3.2 : 1.75) + '" stroke-linecap="round" stroke-linejoin="round"><path d="' + paths[key] + '"/></svg>';
  const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const tr = (zh, en) => globalThis.TintLang?.en ? en : zh;

  // Only the app's syntax and diff markers are markup. The rest stays text.
  function source(value) {
    return String(value).split(/(<\/?(?:b|em)>|<span class="(?:ok|bad|add|del|muted)">|<\/span>)/g)
      .map((piece, i) => i % 2 ? piece : escape(piece)).join('');
  }

  function navigation(scene, topics) {
    const recent = [scene, ...Object.keys(topics).filter(id => id !== scene)];
    const times = [tr('刚刚', 'Now'), '1h', tr('昨天', '1d')];
    return '<div class="cx-nav">' +
      '<div class="cx-item">' + icon('edit') + tr('新建会话', 'New thread') + '</div>' +
      '<div class="cx-item">' + icon('search') + tr('搜索', 'Search') + '</div>' +
      '<div class="cx-item cx-extra">' + icon('clock') + tr('自动化', 'Automations') + '</div>' +
      '<div class="cx-item cx-extra">' + icon('grid') + tr('技能', 'Skills') + '</div>' +
      '<div class="cx-group">' + tr('项目', 'Projects') + icon('plus') + '</div>' +
      '<div class="cx-item cx-project">' + icon('folder') + 'TintShell</div>' +
      recent.map((id, i) => '<div class="cx-thread' + (i ? '' : ' cx-current') + '"><span>' +
        topics[id] + '</span><small>' + times[i] + '</small></div>').join('') +
      '<div class="cx-item cx-other">' + icon('folder') + 'playground</div>' +
      '<div class="cx-item cx-settings">' + icon('settings') + tr('设置', 'Settings') + '</div></div>';
  }

  function composer() {
    return '<div class="cx-composer"><span class="cx-prompt">' + tr('继续提问或描述下一步…', 'Ask a follow-up or describe the next step…') + '</span>' +
      '<span class="cx-attach">' + icon('plus') + '</span>' +
      '<span class="cx-model">' + tr('自动选择', 'Auto') + icon('down') + '</span>' +
      '<span class="cx-mic">' + icon('mic') + '</span>' +
      '<span class="cx-send">' + icon('arrow') + '</span></div>';
  }

  function render({ scene, title, sample }) {
    const topics = {
      chat: tr('编写问候函数', 'Write a greeting'),
      code: tr('切换主题配色', 'Switch themes'),
      diff: tr('修复空用户名', 'Fix empty names')
    };
    const current = Object.hasOwn(topics, scene) ? scene : 'chat';
    const [question, answer, file, code] = sample;
    const label = escape(title || 'Codex').replaceAll('"', '&quot;');
    const changes = /^(.+?)\s+(\+\d+)\s+([−-]\d+)$/.exec(file);
    const heading = changes ? escape(changes[1]) + '<span class="cx-added">' + changes[2] +
      '</span><span class="cx-removed">' + changes[3] + '</span>' : escape(file);
    return navigation(current, topics) + '<div class="cx-main" role="group" aria-label="' + label + '">' +
      '<div class="cx-top"><strong>' + topics[current] + '</strong>' + icon('more') +
        '<span class="cx-tools">' + icon('terminal') + icon('panel') + '</span></div>' +
      '<div class="cx-body"><div class="cx-ask">' + escape(question) + '</div>' +
        '<div class="cx-summary">' + icon('tick') + tr('已编辑 1 个文件', 'Edited 1 file') + icon('right') + '</div>' +
        '<div class="cx-reply" data-typing>' + escape(answer) + '</div>' +
        '<div class="cx-code" data-reveal><div class="cx-file"><span class="cx-ts">TS</span>' +
          heading + icon('copy') + '</div><pre>' + source(code) + '</pre></div>' +
        '<div class="cx-feedback" aria-hidden="true">' + icon('copy') + icon('like') + icon('like') + '</div>' +
      '</div>' + composer() + '</div>';
  }

  globalThis.TintCodex = Object.freeze({ render });
})();
