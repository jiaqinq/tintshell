// Menu furniture only. No account discovery, model requests or settings writes.
(() => {
  'use strict';
  const tr=(zh,en)=>TintLang.en?en:zh;
  const $=s=>document.querySelector(s);
  function node(tag,text,cls){
    const x=document.createElement(tag);x.textContent=text||'';if(cls)x.className=cls;return x;
  }
  function show(on){
    const panel=$('#modelSheet');if(!panel)return;
    panel.hidden=!on;
    $('#chooseModel').setAttribute('aria-expanded',String(on));
    if(on){
      if($('#preview').dataset.surfaceId==='codex'){
        $('#effortTray').hidden=true;$('#modelMenu').setAttribute('aria-expanded','false');
        $('#accessMenu').hidden=true;$('#access').setAttribute('aria-expanded','false');
      }
      if(panel.querySelector('input')){const field=panel.querySelector('input');field.value='';field.oninput();}
    }
  }
  function reveal(part){
    if(['modelPanel','modelTitle','modelSearch','modelRow','modelActive','modelMark'].includes(part))show(true);
    else if(['slider','effortLabel','powerPanel'].includes(part)&&$('#preview').dataset.surfaceId==='codex'){
      show(false);$('#effortTray').hidden=false;$('#modelMenu').setAttribute('aria-expanded','true');
    }else if(['active','permission','menu','option'].includes(part))show(false);
  }
  function setup(id){
    const area=$('#preview');
    let entry=area.querySelector('[data-editor-model],[data-tt-model]');
    const codex=id==='codex',terminal=!!area.querySelector('[data-tt-model]'),isEditor=!!area.querySelector('[data-editor-model]');
    if(codex){
      entry=node('button','GPT-5.3-Codex  ⌄','modelTrigger');
      $('#simControls').prepend(entry);
      const local=node('span','▱  '+tr('本地','Local')+'  ⌄','cx-local');
      const git=node('span','⑂  main  ⌄','cx-branch');
      $('.cx-composer').append(local,git);
      $('.cx-tools').prepend(node('span',tr('打开  ⌄','Open  ⌄'),'cx-action'),node('span',tr('移交','Hand off'),'cx-action handOff'),node('span',tr('提交  ⌄','Commit  ⌄'),'cx-action'));
      const sum=$('.cx-summary');
      sum.replaceChildren(node('span',tr('已工作 40 秒','Worked for 40s')));
      const file=node('div',null,'cx-changes');
      file.append(node('span',tr('1 个文件已更改','1 file changed')),node('span','hello.ts   +4  −1'));
      $('.cx-body').append(file);
    }else if(id==='dsh'){
      entry=node('button',tr('选择模型  ⌄','Select model  ⌄'),'cx-model modelTrigger');
      $('.cx-model').replaceWith(entry);
    }else if(id==='chatgpt'){
      entry=node('button','ChatGPT  ⌄','modelTrigger');
      $('.cx-top strong')?.replaceWith(entry);
      if(!entry.isConnected)$('.cx-main').prepend(entry);
    }
    if(!entry)return;
    entry.id='chooseModel';entry.setAttribute('aria-haspopup','dialog');entry.setAttribute('aria-expanded','false');
    entry.setAttribute('aria-controls','modelSheet');
    const panel=node('div');panel.id='modelSheet';panel.hidden=true;
    panel.setAttribute('role','dialog');panel.setAttribute('aria-label',tr('模型选择外观预览','Model picker preview'));
    panel.dataset.appearance=terminal?'terminal':isEditor?'editor':id;
    const title=node('div',null,'modelTitle'),close=node('button',terminal?'esc':'×');
    title.append(node('strong',id==='opencode'?'Free models':id==='opencode-v1'?'Select model':id==='crush'?"To start, let's choose a provider and model.":id==='pi'?'Model':tr('选择模型','Select model')),close);
    close.ariaLabel=tr('关闭','Close');close.onclick=()=>show(false);panel.append(title);
    const filter=node('input');filter.type='search';filter.className='modelSearch';filter.placeholder=id==='crush'?'Find your fave':terminal?'Search':tr('搜索模型','Search models');filter.ariaLabel=filter.placeholder;
    const list=node('div',null,'modelList');
    if(id==='opencode')panel.append(node('div','Connect a provider for access to more models','modelDetail'));
    if(id!=='pi')panel.append(filter);
    if(id==='crush')panel.append(node('div','Charm Hyper ────────────────','modelDetail'));
    panel.append(list);
    if(id==='opencode-v1')panel.append(node('strong','Popular providers','modelSub'),node('div','OpenCode   (Recommended)'),node('div','OpenCode Go   Low cost subscription for everyone'));
    const options={
      'codex':['GPT-5.3-Codex','GPT-6.3 Astra','GPT-6.2 Sol'],
      'codex-ide':['GPT-6.3 Astra','GPT-6.2 Sol'],
      'chatgpt':[tr('自动','Auto'),'GPT-6.3 Astra','GPT-6.2 Sol'],
      dsh:['DeepSeek V4 Pro','DeepSeek V4 Flash'],
      'opencode':['Big Pickle','DeepSeek V4.1 Flash 1214 Free','Muse Ember 1.1 Free','Flint 1.1 Free','Hy4.1 flash Free','Iceman Free','Nemotron 3.5 Super VL Free','MiMo-V2.6-Flash Free','Nemotron 3.5 Lightning Free'],
      'opencode-v1':['Nemotron 3.5 Super VL Free','Beam Free','MiMo-V2.6-Flash Free','GLM-5.3-Flash Free','Nemotron 3.5 Lightning Free','Big Pickle'],
      'crush':['Prism','Prism Core','Prism Flash','DeepSeek V4.1 Flash 1214','DeepSeek V4.1 Flash 1214 (Economy)','DeepSeek V4.1 Flash 1017','DeepSeek V4.1 Flash 1017 (Economy)','DeepSeek V4 Pro 0813','Kimi K3.1 Pro','Kimi K3.1 Pro (Economy)','Kimi K3','GLM-5.4','GLM-5.4 (Economy)','GLM-5.3','GLM-5.3 Flash'],pi:[],
      'claude-ide':['Sonnet','Opus','Haiku'],'gemini-assist':['Gemini Pro','Gemini Flash']
    };
    const initial=(entry.querySelector('span')||entry).textContent.replace(/[⌄▾]/g,'').trim();
    const placeholder=/^(选择模型|模型|模型列表|未配置提供商|Select (?:a )?Model|Models?|No providers|ChatGPT)$/i.test(initial);
    const items=options[id]||[!placeholder&&initial,tr('模型示例 A','Sample model A'),tr('模型示例 B','Sample model B')].filter(Boolean);
    if(!items.length)list.append(node('p','No models'));
    const hint=node('small',id==='crush'?'enter confirm · ↑/↓ choose':id==='pi'?'Enter select  ·  Ctrl+S default  ·  Ctrl+C cancel':id==='opencode'?'connect provider  ctrl+a    favorite  ctrl+f':id==='opencode-v1'?'View all providers  ctrl+a':tr('示例列表 · 不会切换真实模型','Sample list · no changes to your model'));
    panel.append(hint);
    const empty=node('p',tr('无匹配模型','No matching models'));empty.hidden=true;list.append(empty);
    const rows=items.map((label,i)=>{
      const row=node('button',null,'modelRow');
      row.setAttribute('aria-pressed',String(!placeholder&&initial===label));
      row.append(node('span',label),node('span',id==='opencode-v1'?'Free':'','modelDetail'),node('span',terminal?id==='opencode-v1'?'●':'▪':'✓','modelMark'));
      row.onclick=()=>{
        rows.forEach(item=>item.setAttribute('aria-pressed',String(item===row)));
        const text=entry.querySelector('span');
        if(text)text.textContent=label;else entry.textContent=label+'  ⌄';
        globalThis.TintModels.repaint?.();
        show(false);entry.focus();
      };
      list.append(row);return row;
    });
    panel.onkeydown=e=>{
      if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
      const shown=rows.filter(r=>!r.hidden);
      if(!shown.length)return;
      const at=shown.indexOf(document.activeElement);
      if(e.key==='Enter'){
        if(document.activeElement===filter){e.preventDefault();shown[0].click();}
        return;
      }
      e.preventDefault();
      shown[at<0?(e.key==='ArrowUp'?shown.length-1:0):(at+(e.key==='ArrowUp'?-1:1)+shown.length)%shown.length].focus();
    };
    filter.oninput=()=>{
      const text=filter.value.toLowerCase().trim();
      rows.forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(text));
      empty.hidden=rows.some(row=>!row.hidden);
    };
    entry.onclick=()=>{show(panel.hidden);if(!panel.hidden&&filter.isConnected)filter.focus({preventScroll:true});};
    area.append(panel);
  }
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#chooseModel,#modelSheet,.editor')&&!$('.mock').classList.contains('picking'))show(false);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')show(false);});
  globalThis.TintModels={setup,show,reveal};
})();
