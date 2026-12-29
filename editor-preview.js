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
    account:'M15 8a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M3 13c.8-4.7 9.2-4.7 10 0',
    expand:'M1.5 6V2h4 M10.5 2h4v4 M1.5 10v4h4 M10.5 14h4v-4',
    mic:'M6 3a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0z M3 7v1a5 5 0 1 0 10 0V7 M8 13v2',
    agent:'M5 3 1 8l4 5 M11 3l4 5-4 5 M9 2 7 14',
    back:'M3 8h10 M7 4 3 8l4 4',
    pencil:'M2 11l9-9 3 3-9 9H2z M9 4l3 3',
    bot:'M3 5h10v9H3z M8 2v3 M1 8v3 M15 8v3 M6 8v2 M10 8v2',
    enter:'M14 3v7H2 M6 6l-4 4 4 4',
    plane:'M2 2l12 6-12 6 2-6z M4 8h10',
    sun:'M8 1v14 M1 8h14 M3 3l10 10 M3 13l10-10 M5 2l6 12 M2 5l12 6 M2 11l12-6 M5 14l6-12',
    lock:'M3 7h10v7H3z M5 7V5a3 3 0 0 1 6 0v2 M8 10v1',
    waypoint: 'M8 2l6 6-6 6-6-6z M1 8h1 M14 8h1'
  };
  const icon = key => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${key === 'more' ? 2.3 : 1.25}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  const escape = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ts = '<span class="te-ts">TS</span>';
  const gap = '<span class="te-gap"></span>';

  function profile(target, title) {
    // Reference layouts, not fixed defaults. IDE panels can be repositioned.
    const checkpoint = tr('检查点','Checkpoint');
    const more = tr('继续提问…','Ask a follow-up…');
    const chat = tr('聊天','Chat');
    const native = {kind:'vsc',native:true,panel:chat,mark:'chat',context:'plus',tools:['plus','down','more','expand','close'],
      model:tr('模型','Models'),hint:tr('与 Copilot 聊天','Chat with Copilot'),action:tr('保留','Keep')};
    const variants = {
      cursor:{kind:'cursor',panel:'Agent',author:'Cursor',mark:'infinity',hint:tr('用 @ 添加上下文','Plan, @ for context')},
      windsurf:{kind:'wind',panel:'Cascade',mark:'waves',mode:'Code',hint:tr('询问 Cascade…','Ask Cascade…'),step:checkpoint,action:tr('全部接受','Accept all')},
      trae:{panel:'Builder',author:'TRAE',tabs:['Chat','Builder'],mode:'Builder',mark:'blocks',context:'#',hint:tr('# 添加上下文','# for context')},
      kiro:{panel:'Kiro',mark:'waypoint',mode:'Supervised',context:'#',hint:tr('# 引用规格或文件','# for specs or files'),step:tr('任务已完成','Task completed')},
      antigravity:{panel:'Agent',author:'Antigravity',mode:'Planning',model:'Gemini',tools:['split','search','plus'],hint:tr('描述任务…','Ask anything…')},
      copilot:{...native,author:'GitHub Copilot'},
      'vscode-agent':{...native,author:'Copilot'},
      cline:{left:true,panel:'Cline',mark:'bot',tools:['plus','pencil','history','account','tune'],mode:'Act',step:checkpoint,action:tr('恢复','Restore'),hint:tr('输入任务…','Type a task…')},
      continue:{left:true,panel:'Continue',mark:'next',tools:['plus','history','tune'],send:'enter',model:tr('选择模型','Select model'),hint:tr('提问，输入 @ 添加上下文','Ask anything, ‘@’ to add context'),action:tr('接受','Accept')},
      kilo:{left:true,panel:'Kilo Code',mark:'blocks',mode:'Code',tools:['plus','history','agent','blocks','account','tune'],send:'plane',model:tr('未配置提供商','No providers'),hint:tr('输入消息，@ 引用文件…','Type a message, @ to mention files…')},
      roo:{left:true,panel:'Roo Code',mark:'waypoint',mode:'Code',tools:['pencil','tune','more'],hint:tr('用 / 切换模式','/ to switch modes')},
      augment:{left:true,panel:'Augment',mark:'bot',tools:['more'],step:checkpoint,action:tr('恢复','Restore'),hint:tr('询问 Augment…','Ask Augment…')},
      'gemini-assist':{left:true,panel:'Gemini Code Assist',author:'Gemini',tools:['chat','plus','history','more'],mode:'Gemini',model:tr('模型','Model'),hint:tr('输入提示词…','Enter a prompt…')},
      'amazon-q':{left:true,panel:'Amazon Q',mark:'chat',mode:'&lt;/&gt;',tools:['more'],hint:tr('询问 Amazon Q…','Ask Amazon Q…')},
      'codex-ide':{secondary:true,otherTab:chat,panel:'Codex',mark:'shell',mode:tr('本地','Local'),model:tr('模型','Model'),tools:['expand','close'],hint:tr('用 @ 引用文件','@ to add files')},
      'claude-ide':{secondary:true,panel:'Claude Code',author:'Claude',mark:'sun',mode:'Manual',model:'Sonnet',tools:['more','history','plus','expand','close'],hint:tr('输入 / 查看命令','/ for commands')},
      zed:{kind:'zed',left:true,panel:tr('新建 Zed Agent 会话','New Zed Agent Thread'),author:'Zed Agent',tools:['lock','plus','expand','more'],
        send:'plane',model:tr('选择模型','Select a Model'),hint:tr('发送给 Zed Agent，@ 添加上下文，/ 使用命令','Message the Zed Agent, @ to include context, / for commands')},
      'jetbrains-ai':{kind:'jb',panel:'AI Chat',author:'AI Assistant',mode:'Chat',action:tr('应用','Apply'),hint:more},
      junie:{kind:'jb',panel:'AI Chat',author:'Junie',mark:'waypoint',mode:'Junie',step:tr('任务计划','Task plan'),hint:tr('给 Junie 分配任务','Give Junie a task')},
      'copilot-jb':{kind:'jb',panel:'Copilot Chat',author:'Copilot',mark:'chat',context:'plus',hint:more,action:tr('保留','Keep')}
    };
    const id = Object.hasOwn(variants,target) ? target : 'generic';
    const config = variants[id] || {panel:escape(title)};
    const vscode = config.left && !config.kind || config.secondary;
    return {id,kind:vscode?'vsc':'ide',author:config.panel,mark:'star',mode:'Agent',model:'Auto',context:'@',
      tools:['plus','history','more'],action:tr('审阅','Review'),hint:more,...config};
  }

  function projectTree(p, file) {
    const kind = p.kind;
    if (kind === 'zed') return '';
    const rail = kind === 'vsc' ? `<div class="te-rail" aria-hidden="true">
      ${['files','search','git','run','blocks'].map(icon).join('')}
      ${p.left ? '<span>'+icon(p.mark)+'</span>' : p.id === 'claude-ide' ? icon(p.mark) : ''}
      ${gap}${icon('account')}${icon('tune')}
    </div>` : `<div class="te-rail" aria-hidden="true">
      <span>${icon(kind === 'jb' ? 'folder' : 'files')}</span>${icon('search')}${icon('git')}${icon('run')}${icon('blocks')}
      ${gap}${icon('shell')}${icon('tune')}
    </div>`;
    if (kind === 'vsc' && !p.secondary) return rail;
    const head = {cursor:icon('files') + icon('search') + icon('git'), jb:'Project ' + icon('down'),vsc:tr('资源管理器','Explorer')};
    return `${rail}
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
    const extras = p.otherTab ? '<span class="te-inactive">'+p.otherTab+'</span>' : p.kind === 'vsc' || p.kind === 'zed' ? '' : icon(p.mark);
    const tabs = p.tabs ? '<div class="te-mode-tabs">'+p.tabs[0]+'<b>'+p.tabs[1]+'</b></div>' : '';
    const mode = p.kind === 'zed' ? icon('plus')+icon('waypoint')+gap :
      p.native ? icon('plus')+'<span class="te-mode">'+icon('agent')+p.mode+'</span>' :
      p.id === 'cline' ? '<span class="te-toggle">Plan <b>Act</b></span>' :
      '<span class="te-mode">'+icon(p.mark)+p.mode+icon('down')+'</span>';
    const model = '<button type="button" class="te-auto" data-editor-model aria-haspopup="dialog" title="'+tr('选择预览模型','Choose preview model')+'"><span>'+escape(p.model || 'Auto')+'</span>'+icon('down')+'</button>';
    const context = p.context === 'plus' ? icon('plus') : p.context;
    const files = p.id === 'antigravity' ? tr('1 个文件有更改','1 File With Changes') : tr('1 个文件','1 file');
    const summary = scene === 'diff' ? '+1' : scene === 'code' ? '+4' : '+3';
    const change = '<span class="te-count">' + summary + '</span>' + (scene === 'diff' ? '<span class="te-loss">−1</span>' : '');
    return `<div class="te-agent">
      <div class="te-heading">${extras}<span class="te-label">${p.panel}</span>${gap}${p.tools.map(icon).join('')}</div>
      ${tabs}
      ${p.id==='continue' ? '<div class="te-config">'+icon('pencil')+icon('agent')+gap+tr('主配置','Main Config')+icon('down')+'</div>' : ''}
      <div class="te-thread">
        <div class="te-question">${escape(question)}</div>
        <div class="te-author">${icon(p.mark)}${p.author}</div>
        <div class="te-answer" data-typing>${escape(answer)}</div>
        <div class="te-result" data-reveal>
          ${p.step ? '<div class="te-step">' + icon('waypoint') + p.step + '</div>' : ''}
          <div class="te-edit">${ts}${file}${gap}${change}</div>
          <div class="te-step">${icon('check')}${tr('2 项测试通过','2 tests passed')}</div>
        </div>
      </div>
      <div class="te-review">${icon('down')}<b>${files}</b>${gap}${p.native ? tr('撤销','Undo') : ''}<span>${p.action}</span></div>
      <div class="te-prompt">
        <div class="te-attach">${context}${ts}${file}</div>
        <div class="te-hint">${p.hint}</div>
        <div class="te-tools">${mode}${model}${p.kind==='zed'?'':gap}${p.native ? icon('blocks')+icon('mic') : p.id==='kilo'?icon('more'):''}<span class="te-send">${icon(p.send || 'up')}</span>
        </div>
      </div>
      ${p.native ? '<div class="te-provider">'+icon('chat')+'Copilot</div>' : ''}
      ${p.id==='continue' ? '<div class="te-last">'+icon('back')+tr('上次会话','Last Session')+'</div>' : ''}
    </div>`;
  }

  function render({target, scene, title, sample, model}) {
    const p = profile(target, title);
    if (typeof model === 'string' && model.trim()) p.model = model.trim();
    const [question, answer, path, code] = sample;
    const file = escape(path.replace(/\s+\+\d+.*$/, ''));
    const rail = p.kind === 'jb' ? `<div class="te-side" aria-hidden="true">${icon('chat')}${icon('history')}${icon('more')}</div>` : '';
    return `<div class="te-workspace te-${p.kind} te-profile-${p.id}${p.left?' te-left':''}${p.native?' te-native':''}${p.secondary?' te-secondary':''}">
      ${projectTree(p, file)}
      ${editor(p.kind, file, code, scene)}
      ${assistant(p, file, question, answer, scene)}
      ${rail}
      <div class="te-status">${icon('git')}main${icon('check')}0 errors${gap}<span>Ln 2, Col 3</span>UTF-8 <span>TypeScript</span>${icon('star')}</div>
    </div>`;
  }

  globalThis.TintEditor = {render};
})();
