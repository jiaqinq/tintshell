(() => {
  'use strict';
  const {ids,route,build}=TintDestinations;
  const tr=(zh,en)=>TintLang.en?en:zh;
  const $=s=>document.querySelector(s);
  const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;};
  let api,chosen=[],packed=false,revision=0;
  function defaults(){return api.get().destinations||[api.active()];}
  function summary(list){return route(list[0]).name+(list.length>1?' +'+(list.length-1):'');}
  function sync(){
    if(!api)return;
    const list=defaults();
    $('#aim').textContent=tr('目标 · ','For · ')+summary(list)+'  ▾';
    $('#aim').title=tr('选择一个或多个应用，保存到作品','Set one or more destinations for this project');
    $('#petOpen').textContent=tr('宠物','Pet');
    $('#petOpen').title=tr('设计宠物图标和动作','Design pet icons and animations');
  }
  function picker(remember){
    const base=remember?defaults():chosen;
    const working=new Set(base);
    const d=el('dialog');d.id='agentPlan';
    const header=el('div',null,'line'),close=el('button','×','square close');
    close.ariaLabel=tr('关闭','Close');close.onclick=()=>d.close();
    header.append(el('h2',remember?tr('为哪些 Agent 设计','Design for agents'):tr('这次导出到','Export this time to')),close);
    const search=el('input');search.type='search';search.placeholder=tr('搜索 Agent 或导出格式','Find an agent or format');search.ariaLabel=search.placeholder;
    const actions=el('div',null,'actions09'),grid=el('div',null,'planGrid'),bottom=el('div',null,'buttons');
    const confirm=el('button',null,'btn primary');confirm.id='saveTargets';
    const count=el('strong');
    function totals(){confirm.disabled=!working.size;confirm.textContent=remember?tr('保存设计目标','Save destinations'):tr('使用所选目标','Use selection');count.textContent=tr('已选 '+working.size+' 个',working.size+' selected');}
    const options=ids().map(id=>[id,route(id)]);
    const visible=()=>options.filter(([id,p])=>(id+' '+p.name+' '+p.format).toLowerCase().includes(search.value.toLowerCase().trim()));
    function draw(){
      grid.replaceChildren();totals();
      for(const [id,p] of visible()){
        const b=el('button'),sub=el('small',p.format+' · '+p.note);
        b.append(el('b',p.name),sub);b.dataset.dest=id;b.setAttribute('aria-pressed',working.has(id));
        b.onclick=()=>{if(!working.delete(id))working.add(id);b.setAttribute('aria-pressed',working.has(id));totals();};
        grid.append(b);
      }
      if(!grid.children.length)grid.append(el('p',tr('没有匹配的目标','No matches')));
    }
    const action=(label,fn)=>{const b=el('button',label);b.onclick=()=>{fn();draw();};actions.append(b);};
    action(tr('只选当前预览','Only current preview'),()=>{working.clear();working.add(api.active());});
    action(tr('全选搜索结果','Add all matches'),()=>visible().forEach(([id])=>working.add(id)));
    action(tr('清空','Clear'),()=>working.clear());
    if(remember)action(tr('跟随预览','Follow preview'),()=>{api.edit({destinations:undefined});d.close();});
    search.oninput=draw;
    confirm.onclick=()=>{
      const list=[...working];if(!list.length)return;
      d.close();
      if(remember){
        api.edit({destinations:list});
        const view=list.find(id=>Object.hasOwn(TintFormats.profiles,id)||['dsh','chatgpt'].includes(id));
        if(view)api.choose(view);
        sync();
      }else{chosen=list;packed=false;paint();}
    };
    bottom.append(count,confirm);
    d.append(header,el('p',remember?tr('选择后可切换预览，保存的目标保持不变。可同时选多个。','Switch previews freely after saving. Multiple destinations are supported.'):tr('本次调整不影响作品的默认目标。','These choices apply only to this export.')),search,actions,grid,bottom);
    d.onclose=()=>d.remove();document.body.append(d);draw();d.showModal();
  }
  function paint(){
    revision++;
    $('#saveBatch').disabled=false;
    const routes=chosen.map(route),single=chosen.length===1,plugin=routes.some(r=>r.kind==='plugin');
    const batch=packed||!single||plugin;
    $('#routeOpen').textContent=tr('导出到 · ','For · ')+summary(chosen)+'  ▾';
    $('#routeOpen').title=routes.map(r=>r.name).join(' / ');
    $('#togglePack').hidden=plugin||!single;
    $('#togglePack').textContent=batch?tr('单独文件','Single file'):tr('通用包','Portable ZIP');
    $('#simpleOutput').hidden=batch;
    $('#multiOutput').hidden=!batch;
    $('#download').hidden=batch;$('#saveBatch').hidden=!batch;
    $('#saveBatch').disabled=false;
    $('#fullWork').hidden=batch;
    $('#routeNote').textContent=single?routes[0].note:tr('按软件分别生成，通用配色和素材共用。','Per-app files with shared palette and media.');
    if(!batch){
      api.prepare(routes[0].format,chosen[0]);
      return;
    }
    const desc=$('#manifestPreview');desc.replaceChildren();
    for(const p of routes){
      const row=el('div');row.append(el('strong',p.name+' · '+p.format),el('span',p.note));desc.append(row);
    }
    const onPet=!!api.get().pet&&chosen.some(id=>['codex','terminal'].includes(id));
    const onTerminal=routes.some(r=>r.terminal);
    $('#wantPet').parentElement.hidden=!onPet;
    $('#wantPet').checked=false;
    $('#wantTerminal').parentElement.hidden=!onTerminal;
    $('#wantTerminal').checked=false;
    $('#wantScene').checked=false;
    $('#wantScene').nextElementSibling.textContent=tr('附可编辑工程，包含原始媒体及所有档位','Include editable scene, original media and all slider steps');
    $('#wantPet').nextElementSibling.textContent=tr('附独立 Codex 宠物包','Include separate Codex pet package');
    $('#wantTerminal').nextElementSibling.textContent=tr('附 WezTerm 动态图层包，视频会转码','Add WezTerm layers with video conversion');
    const warn=$('#mediaConsent');
    warn.textContent=plugin?tr('含可执行扩展和原始媒体，可能含音轨和元数据。安装前请审阅。','Includes executable plugins and original media, possibly audio and metadata. Review before installation.'):
      tr('默认仅含主题和说明。勾选附加项会写入媒体，请检查隐私。','Theme files and instructions by default. Optional media may contain private material.');
    $('#saveBatch').textContent=single&&plugin&&!packed?tr('下载插件','Download plugin'):tr('下载通用包','Download ZIP');
    $('#wantScene').onchange=()=>{if(single&&plugin)$('#saveBatch').textContent=$('#wantScene').checked?tr('下载通用包','Download ZIP'):tr('下载插件','Download plugin');};
  }
  async function save(){
    const btn=$('#saveBatch'),run=revision;
    const scene=api.doc(),selected=chosen.slice();
    const attach={scene:$('#wantScene').checked,help:api.help};
    const includePet=$('#wantPet').checked,terminal=$('#wantTerminal').checked;
    btn.disabled=true;
    const prior=btn.textContent;btn.textContent=tr('正在打包…','Building…');
    try{
      let file;
      if(selected.length===1&&route(selected[0]).kind==='plugin'&&!attach.scene){
        const kind=route(selected[0]).format;
        file=(kind==='dsh'?TintDSH:kind==='web-skin'?TintWebSkin:TintLiveVSIX).build(scene);
      }else{
        if(terminal){
          const box=$('#canvas').getBoundingClientRect();
          const wall=scene.shown&&(scene.wall||TintPalette.art[scene.theme.id]);
          attach.layers=await TintLayers.create({theme:scene.theme,wall,wallPoster:scene.wallPoster,stickers:scene.stickers,motion:scene.motion,viewportAspect:box.width/box.height});
        }
        if(includePet)attach.pet=await TintPet.build(scene.pet);
        file=build(scene,selected,attach);
      }
      if(run===revision&&$('#delivery').open)api.download(file);
    }catch(err){api.toast(err.message);}
    finally{if(run===revision){btn.disabled=false;btn.textContent=prior;}}
  }
  function mount(context){
    api=context;sync();
    $('#aim').onclick=()=>picker(true);
    $('#routeOpen').onclick=()=>picker(false);
    $('#togglePack').onclick=()=>{packed=!packed;paint();};
    $('#saveBatch').onclick=save;
    $('#delivery').addEventListener('close',()=>revision++);
    $('#export').onclick=()=>{chosen=defaults().slice();packed=false;paint();$('#delivery').showModal();};
  }
  globalThis.TintTargetUI={mount,sync,current:()=>chosen[0]};
})();
