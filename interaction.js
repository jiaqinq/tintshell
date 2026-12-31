(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const tr=(zh,en)=>TintLang.en?en:zh;
  const names={dsh:'DeepSeek Harness',chatgpt:'ChatGPT'};
  let api,current='codex';
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  function dialog(id,title) {
    const box=node('dialog'),row=node('div',null,'line'),close=node('button','×','square close');
    box.id=id;close.ariaLabel=tr('关闭','Close');close.onclick=()=>box.close();
    const heading=node('h2',title);heading.id=id+'Title';
    box.setAttribute('aria-labelledby',heading.id);
    row.append(heading,close);box.append(row);
    box.onclose=()=>{if(box.contains($('#toast')))document.body.append($('#toast'));box.remove();};
    document.body.append(box);
    return box;
  }
  function evidence(){
    const d=dialog('auditNote',names[current]||TintFormats.profiles[current].name);
    const entry=TintAudit[current];
    const verified=TintVerified[current];
    if(verified){
      d.append(node('p',TintEvidence.title(current,verified)+' · '+TintEvidence.wording(verified)));
      const run=node('a',tr('实测记录 ↗','Isolated run ↗'));run.href=TintEvidence.source(verified);run.target='_blank';run.rel='noopener noreferrer';d.append(run);
    }
    d.append(node('p',entry[TintLang.en?1:0]),node('p',tr('画布使用模拟数据。实测截图只覆盖标注的版本和窗口。','Canvas content is simulated. Screenshots verify only the indicated versions and windows.')));
    for(const [label,url] of [[tr('官方依据','Official reference'),entry[2]],[tr('全部界面核对表','All layout notes'),'https://github.com/jiaqinq/tintshell/blob/main/UI-AUDIT.md']]){
      const a=node('a',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';d.append(a);
    }
    d.showModal();
  }
  function dynamic(initial){
    const d=dialog('dynamicPacks',tr('动态外观包','Motion packages'));
    const entries={
      dsh:['DeepSeek Harness',TintDSH,tr('解压到独立目录，在 Web 插件管理中添加该目录的绝对路径。输入区上方显示换装滑块，覆盖层承载媒体。移除 tintshell-dsh 可撤销。','Extract to a separate directory. In the Web plugin manager add its absolute path. The visual slider sits above the composer and media use an overlay. Remove tintshell-dsh to undo.')],
      live:['VS Code · Live Chat',TintLiveVSIX,tr('通过「从 VSIX 安装」加载，运行 TintShell: Open Live Chat。仅装饰独立聊天面板。主动发送时才调用所选模型，可能计费。卸载扩展可撤销。','Install from VSIX and run TintShell: Open Live Chat. Styles its own panel only. Sending a message uses a selected model and may incur charges. Uninstall to remove.')],
      web:[tr('网页皮肤','Web skin'),TintWebSkin,tr('解压后，在 Chrome 或 Edge 的扩展管理中加载已解压扩展。在 ChatGPT、Claude、Gemini 或 Copilot 官网点击扩展切换外观，刷新页面可还原。站点更新或策略可能限制效果。','Extract and load the unpacked extension in Chrome or Edge. Click its icon on ChatGPT, Claude, Gemini or Copilot to toggle. Reload to reset. Site policies or updates can limit effects.')]
    };
    const pick=node('select'),desc=node('p'),save=node('button',null,'btn primary');
    pick.ariaLabel=tr('选择软件','Choose an app');
    for(const [key,[name]] of Object.entries(entries))pick.add(new Option(name,key));
    pick.value=initial;
    pick.onchange=()=>{desc.textContent=entries[pick.value][2];save.textContent=tr('生成并下载','Build and download')+' · '+entries[pick.value][0];};
    pick.onchange();
    save.onclick=()=>{
      try{
        const scene=api.sceneData();
        if(pick.value==='dsh'&&current==='dsh')scene.reaction=getSlider();
        api.download(entries[pick.value][1].build(scene));
      }
      catch(e){api.toast(e.message);}
    };
    d.append(pick,desc,node('p',tr('这些包包含可执行代码和原始媒体，可能保留音轨与元数据。请先审阅，再手动安装。换装滑块仅随 DeepSeek Harness 包提供。','Packages include executable code and original media, potentially with soundtracks and metadata. Review before manual installation. The reactive slider ships in the DeepSeek Harness package only.')),save);
    d.showModal();
  }
  function mount(context){
    api=context;
    $('#reactionOpen').onclick=configure;
    $('#modelMenu').onclick=()=>toggleEffort($('#effortTray').hidden);
    $('#access').addEventListener('click',()=>{if(current==='codex')toggleEffort(false);});
    $('#dynamicOpen').onclick=()=>{$('#install').close();dynamic($('#canvas').dataset.layout==='editor'?'live':'web');};
    $('#evidence').onclick=evidence;
    for(const b of document.querySelectorAll('button[data-surface]'))b.onclick=()=>{
      $('#chooser').close();api.choose('codex',b.dataset.surface);
    };
    for(const id of ['useTheme','nativeView'])$('#'+id).addEventListener('click',e=>{
      if(!Object.hasOwn(names,current))return;
      e.stopImmediatePropagation();$('#delivery').close();
      if(id==='nativeView'&&current==='dsh'){
        $('#canvas').classList.toggle('dshLight');
        const active=$('#canvas').classList.contains('dshLight');
        if($('#rawView').hidden){$('#nativeView').setAttribute('aria-pressed',active);$('#designView').setAttribute('aria-pressed',!active);}
        return;
      }
      dynamic(current==='dsh'?'dsh':'web');
    },true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&current==='codex')toggleEffort(false);});
    document.addEventListener('pointerdown',e=>{if(current==='codex'&&!e.target.closest('#simControls,.editor'))toggleEffort(false);});
  }
  function toggleEffort(open){
    $('#effortTray').hidden=!open;
    $('#modelMenu').setAttribute('aria-expanded',String(open));
    if(open){$('#accessMenu').hidden=true;$('#access').setAttribute('aria-expanded','false');}
  }
  function before(id){
    current=id;
    $('#simControls #chooseModel')?.remove();
    $('#canvas').classList.remove('dshLight');
    $('.mock').append($('#simControls'));
    const state=api.get(),src=state.wall||TintPalette.art[state.theme.id],img=$('.wall');
    if(src&&img.getAttribute('src')!==src)img.src=src;
    img.hidden=!src||$('#wall').getAttribute('aria-pressed')!=='true';
    $('#simControls').hidden=true;
    $('#preview').dataset.surfaceId=id;
    $('#evidence').textContent=tr('核对依据','Sources');
    $('#reactionOpen').textContent=tr('✦  滑动换装','✦  Reactive slider');
    $('#dynamicOpen').textContent=tr('动态包 · 网页 / VS Code / DeepSeek','Motion · Web / VS Code / DeepSeek');
    if(names[id])$('#client').textContent=names[id];
  }
  function after(id,scene){
    if(scene==='log'||!['codex','chatgpt','dsh'].includes(id))return;
    const box=$('.cx-composer'),controls=$('#simControls');
    if(id==='codex'||id==='chatgpt'){
      controls.hidden=false;
      box.insertBefore(controls,$('.cx-mic'));
      toggleEffort(id==='chatgpt');
    }
    if(id==='codex')return;
    const title=id==='dsh'?'DeepSeek Harness':'ChatGPT';
    $('.cx-top strong').textContent=title;
    $('.cx-prompt').textContent=id==='dsh'?tr('输入消息，/ 使用命令','Message · / for commands'):tr('有问题，尽管问','Ask anything');
    $('.cx-summary').remove();
    $('.cx-tools').remove();
    $('.cx-nav').replaceChildren(...[title,tr('新对话','New chat'),tr('搜索','Search'),tr('最近','Recent'),tr('问候函数','Greeting'),tr('设置','Settings')].map((v,i)=>node('div',v,i===4?'cx-thread cx-current':'cx-item')));
    if(id==='dsh'){
      $('.cx-model').textContent=tr('选择模型  ▾','Select model  ▾');
      $('.cx-mic').remove();
      const main=$('.cx-main');
      $('.cx-nav').replaceChildren(...[
        'deepseek  HARNESS','＋  '+tr('新会话','New Session'),tr('插件','Plugins'),tr('自动化任务','Automation tasks'),tr('更多','More'),tr('工作区','Workspaces'),'▱  TintShell',tr('新会话','New Session'),tr('···   更多','···   More')
      ].map((v,i)=>node('div',v,i===7?'cx-thread cx-current':i===8?'cx-item cx-settings':'cx-item')));
      if(scene==='chat'){
        main.classList.add('dshStart');
        $('.cx-top').remove();$('.cx-body').remove();
        const title=node('div','Into the Unknown','dshHello');
        title.append(node('small',tr('预览','Preview')));
        box.before(title,node('div','▱  TintShell  ⌄　　 ◇  '+tr('标准模式','Standard mode')+'  ⌄','dshContext'));
        $('.cx-prompt').textContent=tr('描述你想构建的内容，/ 命令，@ 文件或会话','Describe what you want to build, / commands, @ files or sessions');
      }
      const dock=node('div',null,'skinDock'),icon=node('span'),name=node('strong'),slider=node('input'),count=node('small');
      slider.type='range';slider.id='skinSlider';slider.ariaLabel=tr('滑动换装','Visual theme');
      slider.oninput=()=>move(Number(slider.value),true);
      slider.onchange=()=>move(Number(slider.value),false);
      const toggle=node('button',null,'dockMotion');
      toggle.onclick=()=>$('#motion').click();
      dock.append(icon,name,slider,count,toggle);box.before(dock);
    }
  }
  function getSlider(){return api.get().reaction||TintReaction.preset(TintLang.en);}
  function move(value,live){api.edit({reaction:{...getSlider(),value}},live);}
  function paint(dock,slider,motion){
    const [icon,name,bar,count]=dock.children,step=slider.steps[slider.value];
    const face=step.portrait;
    if(face&&(motion||!TintReaction.animated(face))){
      if(icon.firstElementChild?.getAttribute('src')!==face){
        const img=node('img');img.src=face;img.alt='';icon.replaceChildren(img);
      }
    }else icon.textContent=step.icon;
    name.textContent=step.label;name.title=step.label;
    bar.max=slider.steps.length-1;bar.value=slider.value;bar.setAttribute('aria-valuetext',step.label);
    count.textContent=(slider.value+1)+' / '+slider.steps.length;
    dock.style.setProperty('--tone',step.color);
    Object.assign(bar.style,TintReaction.track(slider.style,step.color,100*slider.value/bar.max));
    bar.style.height=TintReaction.track(slider.style,step.color,0).height+'px';
  }
  function sync(state,projection,motion){
    if(!api)return;
    TintEvidence.refresh();
    $('#nativeView').hidden=current==='chatgpt';
    if(current==='dsh'){
      $('#nativeView').textContent=tr('浅色宿主','Light host');
      const active=$('#canvas').classList.contains('dshLight');
      if($('#rawView').hidden){$('#nativeView').setAttribute('aria-pressed',active);$('#designView').setAttribute('aria-pressed',!active);}
    }
    $('#modelMenu').textContent=$('#effortText').textContent+' ⌄';
    if(current==='dsh'&&$('.cx-main .skinDock')&&!projection){
      const slider=getSlider(),step=slider.steps[slider.value];
      const dock=$('.cx-main .skinDock');
      paint(dock,slider,motion);
      const toggle=dock.querySelector('.dockMotion');toggle.textContent=motion?'Ⅱ':'▷';
      toggle.ariaLabel=tr('动态素材','Media motion');toggle.setAttribute('aria-pressed',motion);
      const {footer={},slider:style={},effortLabel={}}=state.parts||{};
      Object.assign(dock.style,{backgroundColor:footer.background||state.theme.bg,borderRadius:(footer.radius??16)+'px',padding:(footer.padding??10)+'px'});
      dock.querySelector('strong').style.color=effortLabel.color||step.color;
      dock.style.setProperty('--thumb',style.thumb||step.color);dock.style.setProperty('--size',(style.thumbSize||17)+'px');
      if(style.trackSize)$('#skinSlider').style.height=style.trackSize+'px';
      $('.mock').style.setProperty('--accent',step.color);
      const img=$('.wall'),src=TintPalette.art[step.wall]||step.wall||((!motion&&state.wallPoster)||state.wall||TintPalette.art[state.theme.id]);
      if(src&&img.getAttribute('src')!==src)img.src=src;
      img.hidden=!src||(!step.wall&&$('#wall').getAttribute('aria-pressed')!=='true')||(!motion&&TintReaction.animated(step.wall));
      const background=img.hidden?'none':'url("'+src+'")';
      dock.style.backgroundImage=img.hidden?'none':'linear-gradient('+state.theme.bg+'ac,'+state.theme.bg+'ac),'+background;
      $('.mock').style.setProperty('--dsh-art',background);
      $('#fitLabel').textContent=tr('插件布局模拟 · 仅换装','Plugin preview · visual only');
    }
  }
  globalThis.TintInteraction={mount,before,after,sync,names};
  function configure(){
    const d=dialog('sliderStudio',tr('滑动换装','Reactive slider'));
    let config=structuredClone(getSlider());
    const preview=node('div',null,'skinStage'),dock=node('div',null,'skinDock'),range=node('input');
    range.type='range';range.ariaLabel=tr('预览档位','Preview step');
    dock.append(node('span'),node('strong'),range,node('small'));preview.append(dock);
    const form=node('div',null,'stepForm');
    function field(title,tag,id,type){
      const label=node('label',title),el=node(tag);
      el.id=id;if(type)el.type=type;label.append(el);form.append(label);return el;
    }
    const preset=field(tr('轨道样式','Track'),'select','trackStyle');
    TintReaction.styles.forEach((key,i)=>preset.add(new Option(tr(['星轨','脉冲','光谱','刻度','细线','焰光'],['Orbit','Pulse','Prism','Steps','Wire','Ember'])[i],key)));
    preset.value=config.style;
    const wall=field(tr('此档背景','Backdrop'),'select','stepWall');
    wall.add(new Option(tr('当前壁纸','Current wallpaper'),''));
    TintReaction.art.forEach((key,i)=>wall.add(new Option(tr(['暮色','水墨','深海','森林','沙丘','城市'],['Dusk','Ink','Ocean','Grove','Dune','City'])[i],key)));
    const title=field(tr('档位名称','Label'),'input','stepLabel','text');title.maxLength=24;
    const color=field(tr('强调色','Accent'),'input','stepColor','color');
    const icon=field(tr('角色符号','Symbol'),'input','stepIcon','text');icon.maxLength=12;
    const faces=node('div',null,'faceTools');
    const step=()=>config.steps[config.value];
    function button(label,parent,handler,cls='btn'){
      const b=node('button',label,cls);b.onclick=handler;parent.append(b);return b;
    }
    for(const [key,label] of [['portrait',tr('导入角色','Portrait')],['wall',tr('导入背景','Backdrop')]]){
      const input=node('input');input.type='file';input.hidden=true;input.id='upload-'+key;
      input.accept='image/png,image/jpeg,image/gif,image/webp';
      input.onchange=async()=>{
        const file=input.files[0];if(!file)return;
        const dest=step();
        try{
          if(file.size>3*1024*1024-128)throw Error();
          const src=await TintStickers.readURL(file);
          if(!TintStickers.isImage(src))throw Error();
          const img=new Image();img.src=src;await img.decode();
          if(img.naturalWidth*img.naturalHeight>16000000)throw Error();
          const old=dest[key];dest[key]=src;
          try{TintReaction.clean(config);}catch(err){dest[key]=old;throw err;}
          update();
        }catch{api.toast(tr('请使用小于 3 MiB 的 PNG / JPEG / WebP / GIF，全部档位共约 18 MiB。','Use PNG / JPEG / WebP / GIF under 3 MiB each, around 18 MiB total.'));}
        input.value='';
      };
      faces.append(input);button(label,faces,()=>input.click());
    }
    const clear=button(tr('清除角色图','Clear portrait'),faces,()=>{step().portrait=null;update();});
    const actions=node('div',null,'faceTools'),saveRow=node('div',null,'buttons');
    const add=button(tr('＋ 添加一档','＋ Add step'),actions,()=>{
      config.steps.splice(config.value+1,0,{...step(),label:tr('新档位 ','Step ')+(config.steps.length+1)});
      config.value++;update();
    });
    const del=button(tr('删除此档','Delete step'),actions,()=>{
      config.steps.splice(config.value,1);config.value=Math.min(config.value,config.steps.length-1);update();
    });
    const right=button(tr('右移一档','Move right'),actions,()=>{
      const i=config.value++;[config.steps[i],config.steps[i+1]]=[config.steps[i+1],config.steps[i]];update();
    });
    function show(){
      const playing=$('#motion').getAttribute('aria-pressed')==='true';
      paint(dock,config,playing);
      const s=step(),state=api.get();
      const src=TintPalette.art[s.wall]||s.wall||state.wall||TintPalette.art[state.theme.id];
      preview.style.backgroundImage=src&&(playing||!TintReaction.animated(src))?'url("'+src+'")':'none';
    }
    function update(){
      const s=step();color.value=s.color;icon.value=s.icon;title.value=s.label;
      if(wall.length>7)wall.remove(7);
      if(s.wall&&!TintReaction.art.includes(s.wall))wall.add(new Option(tr('自定义','Custom'),'custom'));
      wall.value=wall.length>7?'custom':s.wall||'';
      clear.hidden=!s.portrait;
      add.disabled=config.steps.length===31;del.disabled=config.steps.length===2;
      right.disabled=config.value===config.steps.length-1;
      show();
    }
    range.oninput=()=>{config.value=+range.value;update();};
    color.oninput=()=>{step().color=color.value;show();};
    title.oninput=()=>{step().label=title.value.trim()||tr('未命名','Untitled');show();};
    icon.oninput=()=>{step().icon=icon.value.trim()||'✦';show();};
    preset.onchange=()=>{config.style=preset.value;show();};
    wall.onchange=()=>{if(wall.value!=='custom')step().wall=wall.value||null;update();};
    if(api.get().reaction)button(tr('清除联动','Clear slider'),saveRow,()=>{api.edit({reaction:undefined});d.close();api.choose('codex');});
    const apply=button(tr('应用到 DeepSeek Harness 预览','Preview in DeepSeek Harness'),saveRow,()=>{
      try{
        const reaction=TintReaction.clean(config);
        if(new Blob([JSON.stringify({...api.sceneData(),reaction})]).size>40*1024*1024)throw Error(tr('作品上限为 40 MiB。','Project limit is 40 MiB.'));
        api.edit({reaction});d.close();api.choose('codex','dsh');
      }catch(e){api.toast(e.message);}
    },'btn primary');
    apply.id='applyReaction';
    d.append(preview,node('p',tr('拖动滑块选择要编辑的档位。可设 2–31 档，切换外观不会更改模型、推理强度或权限。','Drag to edit a step. Choose 2–31 steps. This affects appearance only, leaving models, reasoning and permissions untouched.')),form,faces,actions,saveRow);
    update();d.showModal();
  }
})();
