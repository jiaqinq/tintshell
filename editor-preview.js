// Static editor scenes. Only the fourth, pre-highlighted field of the built-in
// sample is markup. No local project, extension or terminal is involved.
(() => {
  'use strict';
  const tr = (zh, en) => globalThis.TintLang?.en ? en : zh;

  const paths = {
    files: 'M6 2h6l3 3v10H6z M3 12H1V1h8 M11 2v4h4',
    folder: 'M1 4V2.5h5l2 2h7v9H1z M1 6h14',
    search: 'M11 6.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0z M10 10l5 5',
    git: 'M4 4v8 M4 11c0-5 8 0 8-6 M2.5 3a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0 M10.5 3a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0 M2.5 13a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
    run: 'M4 2l10 6-10 6z',
    blocks: 'M1 3h5v5H1z M1 10h5v5H1z M8 10h5v5H8z M8 4l3-3 3 3-3 3z',
    split: 'M1.5 2.5h13v11h-13z M8 3v10',
    shell: 'M1 3h14v10H1z M4 6l2 2-2 2 M8 10h3',
    chat: 'M1 3h14v9H7l-4 3v-3H1z M5 6h6 M5 9h3',
    star: 'M6.5 2l1.4 4.6L12 8l-4.1 1.4L6.5 14 5 9.4 1 8l4-1.4z M13 1v4 M11 3h4',
    waves: 'M1 4c5-7 9 7 14 0 M1 8c5-7 9 7 14 0 M1 12c5-7 9 7 14 0',
    infinity: 'M8 8c-3-5-7-4-7 0s4 5 7 0 7-4 7 0-4 5-7 0z',
    history: 'M2 7a6 6 0 1 1 1 5 M1 3v4h4 M8 5v4l2 1',
    tune: 'M2 5h2 M7 5h7 M2 11h7 M12 11h2 M4 3h3v4H4z M9 9h3v4H9z',
    more: 'M3 8h.3 M8 8h.3 M13 8h.3',
    plus: 'M8 2v12 M2 8h12',
    close: 'M4 4l8 8 M12 4l-8 8',
    up: 'M8 14V2 M3 7l5-5 5 5',
    next: 'M6 4l4 4-4 4',
    down: 'M4 6l4 4 4-4',
    check: 'M2 8l4 4 8-8',
    note: 'M2 3h12v10H2z M5 6h6 M5 9h4',
    waypoint: 'M8 2l6 6-6 6-6-6z M1 8h1 M14 8h1'
  };
  const icon = key => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${key === 'more' ? 2.3 : 1.25}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ts = '<span class="te-ts">TS</span>';
  const gap = '<span class="te-gap"></span>';

  function profile(target, title) {
    const name = escape(title);
    if (target === 'cursor') return {kind:'cursor', panel:'Agent', author:'Cursor', mode:'Agent', mark:'infinity', hint:'Plan, @ for context'};
    if (target === 'windsurf') return {kind:'wind', panel:'Cascade', author:'Cascade', mode:'Code', mark:'waves', hint:'Ask Cascade…'};
    if (target === 'zed') return {kind:'zed', panel:'Agent', author:'Zed Agent', mode:'Write', mark:'star', hint:'Message the agent…'};
    if (['jetbrains-ai', 'junie', 'copilot-jb'].includes(target)) {
      return {kind:'jb', panel:target === 'jetbrains-ai' ? 'AI Chat' : name, author:target === 'copilot-jb' ? 'Copilot' : name, mode:target === 'jetbrains-ai' ? 'Junie' : 'Agent', mark:'chat', hint:'Ask a follow-up…'};
    }
    if (['copilot','vscode-agent'].includes(target)) return {kind:'vsc', panel:'Chat', author:'GitHub Copilot', mode:'Agent', mark:'chat', hint:'Describe what to build'};
    return {kind:'generic', panel:name, author:name, mode:'Agent', mark:'star', hint:tr('继续提问…', 'Ask a follow-up…')};
  }

  function projectTree(kind, file) {
    const jet = kind === 'jb';
    const head = {cursor:icon('files') + icon('search') + icon('git'), zed:icon('folder') + ' Project', jb:'Project ' + icon('down')};
    return `<div class="te-rail" aria-hidden="true">
      <span>${icon(jet ? 'folder' : 'files')}</span>${icon('search')}${icon('git')}${icon('run')}${icon('blocks')}
      ${gap}${icon('shell')}${icon('tune')}
    </div>
    <div class="te-tree">
      <div class="te-heading">${head[kind] || 'Explorer'}${gap}${icon('more')}</div>
      <div class="te-root">${icon('down')}daylight</div>
      <div>${icon('down')}${icon('folder')}src</div>
      <div class="te-nested">${ts}index.ts</div>
      <div class="te-nested te-picked">${ts}${file}${gap}<small>M</small></div>
      <div>${icon('next')}${icon('folder')}tests</div>
      <div><span class="te-json">{ }</span>package.json</div>
      <div>${icon('note')}README.md</div>
    </div>`;
  }

  // The chat sample places two block-level diff spans side by side. Unpack
  // these into separate gutter rows, keeping syntax markup inside each row.
  function sourceRows(sample, scene) {
    const source = sample.replace(/<span class="(?:del|add)">([+-] .*?)<\/span>(?=<span class="(?:del|add)">|[}\n]|$)/g, '\n$1\n')
      .split(/\n+/).filter(Boolean);
    const demo = scene === 'code'
      ? ['<span class="te-comment">// Apply the current theme</span>', '<em>tint</em>(<span class="ok">"rebeccapurple"</span>);']
      : ['<b>const</b> message = <em>greet</em>(<span class="ok">' + (scene === 'diff' ? '""' : '"Ada"') + '</span>);', 'console.<em>log</em>(message);'];
    let number = 1;
    const row = (line, extra) => {
      const mark = scene === 'diff' ? /^[+-] /.exec(line)?.[0] : '';
      const state = mark === '- ' ? 'te-removed' : mark ? 'te-added' : (number === 2 && scene !== 'diff' ? 'te-current' : '');
      const label = mark === '- ' ? number : number++;
      return `<div class="te-row ${state}${extra ? ' te-example' : ''}"><span class="te-number">${label}</span><span class="te-source">${line}</span></div>`;
    };
    return source.map(line => row(line, false)).join('') + ['', ...demo, ''].map(line => row(line, true)).join('');
  }

  function editor(kind, file, code, scene) {
    const test = file.replace(/\.ts$/, '.test.ts');
    const symbol = scene === 'code' ? 'tint' : 'greet';
    const jet = kind === 'jb';
    return `<div class="te-editor">
      <div class="te-tabs">
        <span class="te-tab">${ts}index.ts</span>
        <span class="te-tab te-active">${ts}${file}${icon('close')}</span>${gap}
        ${jet ? '<span class="te-play">' + icon('run') + '</span>' : icon('split')}${icon('more')}
      </div>
      <div class="te-path">src${icon('next')}${ts}${file}${icon('next')}<span>ƒ</span>${symbol}</div>
      <div class="te-buffer">${sourceRows(code, scene)}</div>
      <div class="te-output">
        <div class="te-console-tabs">${jet ? '<span>Run</span> npm test' : 'Problems <span>Terminal</span> Output'}${gap}${icon('plus')}${icon('close')}</div>
        <div class="te-log"><span>❯</span> npm test<br><strong>✓</strong> tests/${test} <span>(2)</span><br><strong>2 passed</strong> <span>in 12 ms</span></div>
      </div>
    </div>`;
  }

  function assistant(p, file, question, answer, scene) {
    const flow = p.kind === 'wind';
    const cursor = p.kind === 'cursor';
    const vs = p.kind === 'vsc';
    const zed = p.kind === 'zed';
    const extras = flow ? icon('waves') : zed ? icon('star') : '';
    const actions = {cursor:'Review', vsc:'Keep', wind:'Accept all', jb:'Apply', zed:'Review'};
    const summary = scene === 'diff' ? '+1' : scene === 'code' ? '+4' : '+3';
    const change = '<span class="te-count">' + summary + '</span>' + (scene === 'diff' ? '<span class="te-loss">−1</span>' : '');
    return `<div class="te-agent">
      <div class="te-heading">${extras}<span class="te-label">${p.panel}</span>${gap}${icon('plus')}${icon('history')}${icon('more')}</div>
      <div class="te-thread">
        <div class="te-question">${escape(question)}</div>
        <div class="te-author">${icon(p.mark)}${p.author}</div>
        <div class="te-answer" data-typing>${escape(answer)}</div>
        <div class="te-result" data-reveal>
          ${flow ? '<div class="te-step">' + icon('waypoint') + ' Checkpoint</div>' : ''}
          <div class="te-edit">${ts}${file}${gap}${change}</div>
          <div class="te-step">${icon('check')}2 tests passed</div>
        </div>
      </div>
      <div class="te-review">${icon('down')}1 file${gap}${vs ? 'Undo' : ''}<span>${actions[p.kind] || 'Review'}</span></div>
      <div class="te-prompt">
        <div class="te-attach">${vs ? icon('plus') : '@'}${ts}${file}</div>
        <div class="te-hint">${p.hint}</div>
        <div class="te-tools"><span>${cursor ? icon('infinity') : icon('star')}${p.mode}${icon('down')}</span>
          <span class="te-auto">${zed ? 'Zed' : 'Auto'}${icon('down')}</span>${gap}<span class="te-send">${icon('up')}</span>
        </div>
      </div>
    </div>`;
  }

  function render({target, scene, title, sample}) {
    const p = profile(target, title);
    const [question, answer, path, code] = sample;
    const file = escape(path.replace(/\s+\+\d+.*$/, ''));
    const rail = p.kind === 'jb' ? `<div class="te-side" aria-hidden="true">${icon('chat')}${icon('history')}${icon('more')}</div>` : '';
    return `<div class="te-workspace te-${p.kind}">
      ${projectTree(p.kind, file)}
      ${editor(p.kind, file, code, scene)}
      ${assistant(p, file, question, answer, scene)}
      ${rail}
      <div class="te-status">${icon('git')}main${icon('check')}0 errors${gap}<span>Ln 2, Col 3</span>UTF-8 <span>TypeScript</span>${icon('star')}</div>
    </div>`;
  }

  globalThis.TintEditor = {render};
})();
