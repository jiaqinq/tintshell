(() => {
'use strict';
// Capture the clean page before any form values or local collections are drawn.
const freshPage=(()=>{
  if(document.querySelector('script[src]'))return '';
  const root=document.documentElement.cloneNode(true);
  const body=root.querySelector('body');
  body.removeAttribute('data-project');body.removeAttribute('data-tint');body.removeAttribute('data-locale');
  body.removeAttribute('data-examples');
  return '<!doctype html>\n'+root.outerHTML;
})();
const $=q=>document.querySelector(q);
const $$=q=>[...document.querySelectorAll(q)];
const {presets,keys,roles,art,inspect,normalize,serialize,convert,cleanName}=TintPalette;
const {tr,ui}=TintLang;
const toggleLanguage=TintLang.init(document);
const exhibition=new URLSearchParams(location.search).get('view')==='scene';
if(exhibition)document.body.classList.add('exhibition','loadingWork');
const defaultNames=new WeakSet(presets);
const localName=t=>defaultNames.has(t)?ui(t.name):t.name;
function currentTheme(){
  const {base,theme}=state;
  if(!state.customName&&defaultNames.has(base))return {...theme,name:localName(base)};
  return theme;
}
const shapes={
 people:'M3 20v-2q0-5 6-5t6 5v2M9 3a3.5 3.5 0 1 0 .1 0M16 4q5 3 0 6m1 3q5 0 5 6',
 pen:'M15 5l4 4M3 21l5-1L21 7a2.8 2.8 0 0 0-4-4L4 16Z',
 undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',redo:'m15 5 6 6-6 6m6-6H10q-7 0-7 8',
 bookmark:'M5 5q0-2 2-2h10q2 0 2 2v16l-7-4-7 4Z',download:'M12 3v12m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3',
 shuffle:'M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q2 0 4-3M15 8q2-2 4-2h2m-3-3 3 3-3 3',
 upload:'M12 15V3m-5 5 5-5 5 5M3 16v3q0 2 2 2h14q2 0 2-2v-3',
 photo:'M13 4H5q-2 0-2 2v12q0 2 2 2h14q2 0 2-2v-7M3 17l6-6 4 4 2-2 6 6M19 2v6m-3-3h6M7 8h.1',
 codex:'M8 3h8q6 0 6 6v6q0 6-6 6H8q-6 0-6-6V9q0-6 6-6ZM7 9l3 3-3 3m5 0h5',
 star:'M12 1v22M1 12h22M6 2.5l12 19m-16-4 20-11M6 21.5l12-19m-16 4 20 11',
 terminal:'M4 3.5h16q2 0 2 2v13q0 2-2 2H4q-2 0-2-2v-13q0-2 2-2ZM6 9l3 3-3 3m6 0h5',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',shrink:'M9 3v6H3m12-6v6h6m0 6h-6v6M3 15h6v6',
 panels:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm11 0v16',
 chat:'M7 19q-4 0-4-4V7q0-4 4-4h10q4 0 4 4v8q0 4-4 4h-6l-4 3ZM8 9h8m-8 5h5',
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 4l-4 16',diff:'M7 3v9M3 7.5h8M13 17h8',
 log:'M5 5h.1M5 12h.1M5 19h.1M10 5h10M10 12h10M10 19h10',
 landscape:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM4 17l5-5 4 4 3-3 5 5M8 8h.1',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',shield:'m12 2 8 3v6q0 7-8 11-8-4-8-11V5ZM8.5 12l2.5 2.5 5-5',
 next:'m9 6 6 6-6 6',close:'m6 6 12 12M6 18 18 6',copy:'M9 9h12v12H9ZM4 15H3V3h12v1',
 tick:'m4 12 5 5L20 6',trash:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7',
 plus:'M12 3v18M3 12h18',down:'m6 9 6 6 6-6',up:'M12 20V4m-7 7 7-7 7 7',
 sparkle:'M10 4q1.5 9 9 10-7.5 1-9 9-1-8-9-9 8-1 9-10Zm9-3v7m-3.5-3.5h7'
};
const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+shapes[id]+'"/></svg>';
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const storageKey='tintshell.themes.v1';
let mine=[];
try {
  const saved=exhibition?[]:JSON.parse(localStorage.getItem(storageKey)||'[]');
  mine=saved.map(item=>({...normalize(item),origin:typeof item.origin==='string'?item.origin:''}));
} catch {}
let library='presets',target='codex',surface='',scene='chat',shown=true;
let state={theme:presets[0],base:presets[0]},back=[],ahead=[],draft=null;
let studio;
let nativeMode=false;
function deliver(format,id=target){
  if(format==='bundle')return TintDelivery.bundle(currentTheme(),state.parts,studio?.bindings());
  return TintDelivery.compile(format,currentTheme(),state.parts,id===target?studio?.bindings():{});
}
function projection(bindings){
  const canvas=$('#canvas'),mock=$('.mock');
  if(nativeMode==='wezterm'&&canvas.dataset.layout!=='tui')nativeMode=true;
  const layered=nativeMode==='wezterm';
  TintLayers.preview(layered?state.stickers:null,layered&&studio?.isPlaying(),toast);
  const actual=nativeMode?TintDelivery.compile(defaultOutput(),state.theme,state.parts,bindings):null;
  const theme=actual?.view.theme||state.theme;
  canvas.classList.toggle('native',!!nativeMode);
  canvas.classList.toggle('wez',layered);
  if(layered){
    const host=TintDelivery.compile('windows-terminal',state.theme,state.parts,bindings).view.theme;
    canvas.style.background=host.bg;
    theme.bg=host.bg;
  }else canvas.style.background=shown&&!state.wall&&!art[state.theme.id]?'linear-gradient(140deg,'+theme.accent+','+theme.bg+')':'';
  for(const k of keys)mock.style.setProperty('--'+k,theme[k]);
  mock.style.setProperty('--strength',theme.opacity+'%');
  $('#fitLabel').textContent=layered?tr('模拟 WezTerm 背景层','WezTerm preview'):actual?tr('模拟布局 · '+actual.mapped.length+' 项组件设置已映射','Simulation · '+actual.mapped.length+' mapped'):tr('自由设计 · 模拟布局','Simulated layout');
  $('#designView').setAttribute('aria-pressed',!nativeMode);
  $('#nativeView').setAttribute('aria-pressed',!!nativeMode);
  $('#nativeView').textContent=layered?tr('终端图层','Layers'):ui('导出预览');
  $('#wall').disabled=$('#motion').disabled=nativeMode===true;
  return actual?.view;
}
function setMode(value){
  nativeMode=value;
  preview();
}
$('#designView').onclick=()=>setMode(false);
$('#nativeView').onclick=()=>setMode(true);
$('#pick').addEventListener('click',()=>{if(nativeMode)setMode(false);});
$('[data-pane=stickers]').addEventListener('click',()=>{if(nativeMode)setMode(false);});
const clients=TintFormats.labels;
const profiles=TintFormats.profiles;
let preferredTerminal='windows-terminal';
const defaultOutput=()=>profiles[target].kind==='terminal'?preferredTerminal:profiles[target].format;
let toastTimer;
function toast(message) {
  const box=$('#toast');
  (document.querySelector('dialog[open]')||document.body).append(box);
  box.hidden=false;box.textContent=ui(message);
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,2600);
}
function select(group,attribute,value) {
  $$(group+' button').forEach(el=>el.setAttribute('aria-pressed',el.dataset[attribute]===value));
}
const active=name=>$('#'+name);
function drawGallery() {
  const gallery=$('#gallery');
  gallery.replaceChildren();
  select('#tabs','list',library);
  const items=library==='mine'?mine:presets;
  if (!items.length) {
    const p=document.createElement('p');
    p.textContent=tr('还没有收藏。在右上角保存一套主题，就能在这里找到它。','No saved themes yet. Choose Save theme in the toolbar to add one.');
    gallery.append(p);
  }
  items.forEach(t=>{
    const entry=document.createElement('div');
    entry.className='item';
    const btn=document.createElement('button');
    btn.className='tile'+(library==='mine'?' mine':'');
    btn.title=localName(t);btn.setAttribute('aria-label',localName(t));
    btn.innerHTML=(art[t.id]?'<img alt="">':'<span class="pic"></span>')+'<div class="info"><div class="title"></div><div class="swatches"></div></div>'+(library==='mine'?'':icon('tick'));
    if (art[t.id]) btn.querySelector('img').src=art[t.id];
    else btn.querySelector('.pic').style.background='linear-gradient(135deg,'+t.accent+','+t.bg+')';
    btn.querySelector('.title').textContent=localName(t);
    for (const key of ['bg','accent','syntax','success','danger']) {
      const dot=document.createElement('b');dot.style.background=t[key];btn.querySelector('.swatches').append(dot);
    }
    btn.onclick=()=>loadTheme(t,null,t.origin||'');
    entry.append(btn);
    if (library==='mine') {
      const del=document.createElement('button');
      del.className='remove';del.innerHTML=icon('trash');del.setAttribute('aria-label',tr('删除 ','Delete ')+t.name);
      del.onclick=()=>{
        if (confirm(tr('从本地主题库删除「'+t.name+'」？','Remove “'+t.name+'” from your saved themes?'))) saveList(mine.filter(x=>x!==t));
      };
      entry.append(del);
    }
    gallery.append(entry);
  });
  highlight();
}
function highlight() {
  const items=library==='mine'?mine:presets;
  $$('.tile').forEach((btn,i)=>btn.setAttribute('aria-pressed',state.base===items[i]));
}
function saveList(next) {
  try { localStorage.setItem(storageKey,JSON.stringify(next)); }
  catch {toast('浏览器无法保存。可导出彩壳配色文件留存。');return false;}
  mine=next;library='mine';drawGallery();
  return true;
}
$$('[data-list]').forEach(btn=>btn.onclick=()=>{library=btn.dataset.list;drawGallery();});
$('#shuffle').onclick=()=>{
  const options=presets.filter(t=>t.id!==state.theme.id);
  library='presets';drawGallery();
  loadTheme(options[Math.floor(Math.random()*options.length)]);
  $('.tile[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
};
function loadTheme(theme,wall=null,origin='',wallPoster=null) {
  commit({...state,theme,base:theme,wall,wallPoster,origin,customName:undefined});
}
const viewState=()=>({target,surface,scene,shown,motion:studio.isPlaying()});
function commit(next,previousView=null) {
  const old=draft||state;draft=null;
  const changedParts=next.parts!==old.parts&&JSON.stringify(next.parts||{})!==JSON.stringify(old.parts||{});
  if (previousView||changedParts||['base','wall','wallPoster','stickers','effort','policy','reaction','origin','customName','destinations','pet'].some(k=>next[k]!==old[k])||serialize(next.theme)!==serialize(old.theme)){
    back.push({state:old,view:previousView});
    if(back.length>60) back.shift();
    ahead=[];
  }
  state=next;render();
}
function change(patch,live=false) {
  const next={...state,theme:{...state.theme,...patch}};
  if(live) {draft??=state;state=next;render();}
  else commit(next);
}
function edit(patch,live=false) {
  const next={...state,...patch};
  if(live){draft??=state;state=next;studio.sync();}
  else commit(next);
}
function undo(from,to) {
  if(!from.length)return;
  const entry=from.pop();
  draft=null;to.push({state,view:entry.view?viewState():null});state=entry.state;
  if(entry.view){
    ({target,surface,scene,shown}=entry.view);
    $('#wall').setAttribute('aria-pressed',shown);
    studio.play(entry.view.motion);
  }
  render();
  if(entry.view)preview();else studio.sync(true);
}
$('#undo').onclick=()=>undo(back,ahead);
$('#redo').onclick=()=>undo(ahead,back);
$('#reset').onclick=()=>commit({...state,theme:state.base,customName:undefined});
function fullscreen(full) {
  document.body.classList.toggle('full',full);
  const btn=$('#expand');
  btn.setAttribute('aria-label',btn.title=full?tr('退出放大 (Esc)','Exit expanded preview (Esc)'):ui('放大预览'));
  btn.innerHTML=icon(full?'shrink':'expand');
  $$('header,aside').forEach(node=>node.inert=full);
}
$('#expand').onclick=()=>fullscreen(!document.body.classList.contains('full'));
document.addEventListener('keydown',event=>{
  if($('dialog[open]')||event.target.matches('input,textarea,select'))return;
  if(event.key==='Escape') fullscreen(false);
  if(event.ctrlKey||event.metaKey){
    const key=event.key.toLowerCase();
    if(['z','y','s'].includes(key)) {
      event.preventDefault();
      if(key==='s') $('#store').click();
      else if(key==='y'||event.shiftKey) $('#redo').click();
      else $('#undo').click();
    }
  }
});
function preview() {
  select('#targets','target',surface||target);select('#scenes','scene',scene);
  const profile=profiles[target];
  const pinned=!surface&&$$('#targets [data-target]').some(b=>b.dataset.target===target&&b.offsetWidth);
  $('#allAgents').classList.toggle('chosen',!pinned);
  $('#allAgents span').textContent=surface?TintInteraction.names[surface]:pinned?ui('更多 Agent'):profile.name;
  $('#canvas').classList.toggle('log',scene==='log');
  $('#client').textContent=profile.name+(profile.kind==='editor'?tr(' · 编辑器',' · Editor'):profile.kind==='terminal'?tr(' · 终端',' · Terminal'):'');
  const area=$('#preview');
  TintInteraction.before(surface||target);
  TintTargetUI.sync();
  area.dataset.client=target;
  const kind=profile.kind==='editor'?'editor':target==='codex'?'codex':'tui';
  area.className=scene==='log'?'':kind+'-preview';
  $('#canvas').dataset.layout=kind;
  if(scene==='log') {
    area.innerHTML='<div class="accent">$ tintshell preview</div><pre>Loading theme\nReading palette\n<span class="bad">Error: missing accent color</span>\nUsing default palette</pre><div class="footline"><span>TintShell</span><span>彩壳模拟日志</span></div>';
    if(TintLang.en)area.querySelector('.footline span:last-child').textContent='TintShell sample log';
    TintInteraction.after(surface||target,scene);
  studio.sceneChanged();
    return;
  }
  const sample={
    chat:['帮我写一个简单的问候函数','已在 hello.ts 中添加问候函数。','hello.ts',
      '<b>function</b> <em>greet</em>(name: <b>string</b>) {\n  <b>return</b> <span class="ok">"Hello, "</span> + name + <span class="ok">"!"</span>;\n}'],
    code:['生成主题切换逻辑','当配色变化时，更新页面上的强调色。','theme.ts',
      '<b>const</b> root = document.documentElement;\n<b>function</b> <em>tint</em>(color: <b>string</b>) {\n  root.style.<em>setProperty</em>(<span class="ok">"--ink"</span>, color);\n}'],
    diff:['修复空用户名的显示','空用户名现在会显示为「访客」。','hello.ts   +1 −1',
      '<b>function</b> <em>greet</em>(name: <b>string</b>) {\n<span class="del">- <b>return</b> "Hi, " + name;</span><span class="add">+ <b>return</b> "Hi, " + (name || "访客");</span>}']
  }[scene];
  if(TintLang.en){
    [sample[0],sample[1]]={
      chat:['Write a simple greeting function','Added a greeting function to hello.ts.'],
      code:['Add a theme switcher','The accent now updates with the theme.'],
      diff:['Handle empty usernames','Empty names now display as “Guest”.']
    }[scene];
    sample[3]=sample[3].replace('访客','Guest');
  }
  const renderer=kind==='codex'?TintCodex:kind==='editor'?TintEditor:TintTerminal;
  area.innerHTML=renderer.render({target,scene,title:profile.name,sample});
  TintInteraction.after(surface||target,scene);
  TintModels.setup(surface||target);
  studio.sceneChanged();
}
$$('[data-target]').forEach(button=>button.onclick=()=>{choose(button.dataset.target);});
function choose(id,extra=''){
  target=id;surface=extra;
  if(surface){nativeMode=false;if(scene==='log')scene='chat';}
  preview();
}
function showProfiles(){
  const search=$('#agentSearch').value.trim().toLowerCase();
  for(const b of $$('[data-surface]'))b.hidden=![b.dataset.surface,b.textContent].some(v=>v.toLowerCase().includes(search));
  const result=$('#choices');result.replaceChildren();
  for(const [kind,title] of Object.entries({direct:'专用主题与配色',editor:'通过编辑器配色',terminal:'仅终端配色'})){
    const rows=Object.entries(profiles).filter(([id,p])=>p.kind===kind&&
      [id,p.name,TintLang.label(p.format,clients[p.format])].some(label=>label.toLowerCase().includes(search)));
    if(!rows.length)continue;
    const heading=document.createElement('h3');heading.textContent=ui(title);
    const grid=document.createElement('div');
    for(const [id,p] of rows){
      const b=document.createElement('button');
      b.textContent=p.name;b.dataset.agent=id;b.setAttribute('aria-pressed',id===target&&!surface);
      b.onclick=()=>{choose(id);$('#chooser').close();};
      grid.append(b);
    }
    result.append(heading,grid);
  }
  if(!result.childElementCount&&!$('[data-surface]:not([hidden])'))result.textContent=tr('没有匹配项。也可以在导出时选择通用配色、编辑器或终端。','No matches. You can still export a palette or an editor or terminal theme.');
}
$('#allAgents').onclick=()=>{
  $('#agentSearch').value='';showProfiles();$('#chooser').showModal();$('#agentSearch').focus();
};
$('#agentSearch').oninput=showProfiles;
$$('[data-scene]').forEach(button=>button.onclick=()=>{scene=button.dataset.scene;preview();});
$('#wall').onclick=()=>{
  shown=!shown;$('#wall').setAttribute('aria-pressed',shown);render();
};
const fields={};
for (const [index,key] of keys.entries()) {
  const row=document.createElement('div');
  const label=roles[key];
  row.className='row';
  row.innerHTML='<label class="picker"><input type="color" aria-label="'+label+'取色器"></label><label for="hex-'+key+'">'+label+'</label><input type="text" id="hex-'+key+'" class="hex" spellcheck="false" autocomplete="off" maxlength="7">';
  $(index<4?'#base':'#semantic').append(row);
  const hex=row.querySelector('.hex'),picker=row.querySelector('.picker input');
  fields[key]={hex,picker};
  picker.oninput=()=>change({[key]:picker.value.toUpperCase()},true);
  picker.onchange=()=>change({[key]:picker.value.toUpperCase()});
  picker.onblur=()=>{if(draft) commit(state);};
  hex.onfocus=()=>hex.select();
  hex.onkeydown=e=>{
    if(e.key==='Escape')hex.value=state.theme[key];
    if(e.key==='Enter'||e.key==='Escape')hex.blur();
  };
  hex.onblur=()=>{
    let value=hex.value.trim().replace(/^#/,'').toUpperCase();
    if(/^[0-9A-F]{3}$/.test(value))value=value.replace(/./g,'$&$&');
    if(/^[0-9A-F]{6}$/.test(value))change({[key]:'#'+value});
    else {hex.value=state.theme[key];toast('请输入三位或六位十六进制色值');}
  };
}
$('#opacity').oninput=e=>change({opacity:+e.target.value},true);
$('#opacity').onchange=()=>commit(state);
function imageUrl(value){
  if(typeof value!=='string')return '';
  try{
    const url=new URL(value);
    return url.protocol==='data:'&&/^image\/(?:png|jpeg|gif|webp|svg\+xml);base64,/.test(url.pathname)?url.href:'';
  }catch{return '';}
}
function render() {
  const {theme:t,wall}=state;
  const bg=imageUrl((!studio?.isPlaying()&&state.wallPoster)||wall||art[t.id]);
  const img=$('.wall');
  $('#canvas').classList.toggle('noWall',!shown);
  if(bg && img.getAttribute('src')!==bg)img.src=bg;
  img.hidden=!shown||!bg;
  $('#canvas').style.background=shown&&!bg?'linear-gradient(140deg,'+t.accent+','+t.bg+')':'';
  $('#name').textContent=currentTheme().name;
  $('#undo').disabled=!back.length;
  $('#redo').disabled=!ahead.length;
  $('#reset').disabled=!state.customName&&serialize(state.base)===serialize(t);
  $('#opacity').value=t.opacity;
  $('#value').textContent=t.opacity+'%';
  $('.mock').style.setProperty('--strength',t.opacity+'%');
  for(const key of keys){
    $('.mock').style.setProperty('--'+key,t[key]);
    const {hex,picker}=fields[key];
    if (document.activeElement!==hex)hex.value=t[key];
    picker.value=t[key];picker.parentElement.style.background=t[key];
  }
  const result=inspect(t);
  $('#score').textContent=result.failed?tr(result.failed+' 项偏低',result.failed+' low'):tr('全部通过','Pass');
  $('#check').classList.toggle('warn',Boolean(result.failed));
  $('#tip').textContent=result.failed?tr('点击检查，可自动调整配色并撤销。','Check contrast to adjust colors. Undo anytime.'):tr('正文 / 背景 ','Text on background ')+(Math.floor(SkinColor.contrast(t.text,t.bg)*100)/100).toFixed(2)+tr('∶1（纯色）','∶1 (solid)');
  highlight();
  studio?.sync();
  TintTargetUI.sync();
  TintPet.preview(state.pet);
}
$('#check').onclick=()=>{
  const result=inspect(state.theme);
  $('#ratios').innerHTML=result.rows.map(r=>'<div class="line"><span>'+ui(r.label)+'</span><span class="'+(r.ok?'pass':'low')+'">'+(Math.floor(r.ratio*100)/100).toFixed(2)+'∶1　'+(r.ok?tr('通过','Pass'):tr('偏低','Low'))+'</span></div>').join('');
  $('#repair').disabled=!result.failed;
  $('#checks').showModal();
};
$('#repair').onclick=()=>{
  change(normalize(SkinColor.repair(state.theme)));
  $('#checks').close();toast('已调整配色，可撤销');
};
$$('.close').forEach(button=>button.onclick=()=>button.closest('dialog').close());
for (const id of ['rename','store']) active(id).onclick=()=>{
  const saving=id==='store';
  $('#renameTitle').textContent=saving?tr('保存到我的主题','Save theme'):ui('重命名主题');
  $('#nameTip').textContent=saving?tr('只将配色保存到当前浏览器。要保留组件、贴纸和上传的图片，请用「作品存取」。','Saves just the palette in this browser. Use Project files to keep styles, stickers, and images.'):tr('名称会用于主题库和导出文件中的显示名称。','This name appears in your library and exported files.');
  $('#confirmName').textContent=saving?tr('保存','Save'):ui('确定');
  const input=$('#nameInput');input.value=currentTheme().name;
  $('#naming').showModal();input.focus();input.select();
  $('#namingForm').onsubmit=e=>{
    e.preventDefault();
    const name=cleanName(input.value);
    if(!name){toast('请填写主题名称');return;}
    const t=normalize({...state.theme,name});
    if(saving) {
      if(state.origin)t.origin=state.origin;
      if(!saveList([t,...mine.filter(item=>serialize(item)!==serialize(t))]))return;
      loadTheme(t,state.wall,state.origin,state.wallPoster);
    } else if(name!==currentTheme().name)commit({...state,theme:t,customName:defaultNames.has(state.base)||undefined});
    $('#naming').close();
    if(saving)toast('已保存到「我的」');
  };
};
const originalHelp={
  opencode:'OpenCode V2 主题 JSON，包含基础配色和一组深色或浅色色阶。旧版客户端请选择 OpenCode V1。',
  'opencode-v1':'OpenCode V1 终端主题 JSON。与 V2 主题结构不同，请按客户端版本选择。',
  kimi:'Kimi Code CLI 主题 JSON。文件名对应主题标识，可通过 /theme 选择。终端负责背景。',
  qwen:'Qwen Code 自定义主题 JSON，提供 ui.theme 可以引用的独立颜色文件。不同版本支持的差异色可能有区别。',
  aider:'Aider YAML 配色片段，仅包含输入、输出、状态和补全菜单颜色。请单独合并需要的颜色项。',
  hermes:'Hermes Agent 的 YAML 皮肤，包含提示、输出和界面配色。实际显示可能受终端影响。',
  'vscode-settings':'VS Code 风格的设置片段。仅供支持这两组颜色设置的编辑器手动合并。不会改变助手独立窗口或自绘面板。',
  zed:'Zed 编辑器配色，含语法、面板与集成终端。Agent 面板使用编辑器能映射的颜色。',
  jetbrains:'IntelliJ 平台的 .icls 编辑器颜色方案。可在编辑器颜色方案中手动导入，影响代码与行标记，不控制助手聊天面板。',
  iterm2:'iTerm2 的 .itermcolors 预设，包含前景、背景、光标、选区和 16 种 ANSI 颜色。',
  ghostty:'Ghostty 独立主题文件，可通过文件路径引用。自定义颜色可能优先于主题。',
  alacritty:'Alacritty 的 TOML 颜色片段，由终端的 general.import 引用。',
  kitty:'kitty 的独立颜色配置片段，供现有终端配置按需引用。',
  pi:'Pi 的主题 JSON。主题名采用文件中的英文标识，含界面、Markdown、语法与工具输出颜色。终端背景由终端决定。',
  gemini:'Gemini CLI 的独立 custom 主题对象，含正文、边框、状态和差异配色。请勿用此文件替换整个应用设置。',
  vscode:'给 VS Code 兼容主题扩展引用的颜色文件。需要主题扩展声明，无法作为用户设置或扩展安装包直接使用。',
  'windows-terminal':'Windows Terminal 的单个配色方案对象。包含前景、背景和 16 个 ANSI 色，由使用该方案的终端配置决定效果。',
  css:'网页或自建 Agent 界面的八个 CSS 变量。引入后在样式中使用 var(--tintshell-text) 等变量。',
  card:'生成 1080 × 1350 的 SVG 配色卡，便于展示。想让别人继续修改，可同时分享「彩壳配色」文件。',
  codex:'复制完整主题串，在 Codex 桌面版「设置 → 外观」中选择对应深浅主题并手动导入。面板和次要文字由客户端生成，代码沿用内置高亮。',
  terminal:'下载 .tmTheme，手动放入 $CODEX_HOME/themes/，通过 /theme 选择。只包含代码和差异高亮，终端背景由终端软件决定。',
  claude:'下载 JSON，手动放入 ~/.claude/themes/，通过 /theme 选择。部分颜色仅在全屏模式下出现，终端背景由终端软件决定。',
  palette:'用「导入配色」在另一台设备打开此文件，恢复名称、八个色值、内置插画选择和预览不透明度。'
};
let output;
const help={};
function relabel(){
  Object.assign(help,tr(originalHelp,TintLang.tips));
  $('#projectPrivacy').textContent=tr('视频在画布中静音，但作品与独立演示会保留宠物原图、原音轨、元数据、隐藏图层和所有换装档位。保存不会安装到客户端或自动公开。','Videos play muted, but projects and demos retain pet images, original audio, metadata, hidden layers and every slider step. Saving does not install or publish anything.');
  $('#mediaWarning').textContent=tr('完整主题包含壁纸、贴纸、宠物原图、隐藏图层和原始视频（含音轨及元数据）。请先移除隐私内容。仅下载稿件，不自动上传。上限 40 MiB。','Full themes include wallpaper, stickers, pet images, hidden layers and original videos with audio and metadata. Remove private material first. This only downloads a submission file. Limit 40 MiB.');
  for(const link of $$('.exhibit'))link.href='https://jiaqinq.github.io/tintshell/gallery.html?lang='+TintLang.code;
  $('#hall p a').href='https://github.com/jiaqinq/tintshell/blob/main/'+tr('COMMUNITY.md','README.en.md#share-a-palette-with-the-community');
  for(const key of keys){
    const label=ui(roles[key]);
    $('label[for="hex-'+key+'"]').textContent=label;
    fields[key].picker.setAttribute('aria-label',label+tr('取色器',' color picker'));
  }
  $('#formats').replaceChildren();
  for (const [label,formats] of Object.entries(TintFormats.groups)) {
    const group=document.createElement('optgroup');group.label=ui(label);
    for (const key of formats)group.append(new Option(TintLang.label(key,clients[key]),key));
    $('#formats').append(group);
  }
  const origin=$('#origin');
  origin.length=1;
  for(const item of gallery)origin.add(new Option(localName(item.theme)+' · '+item.author,item.slug));
  if(!freshPage)$('#projectShow').textContent=tr('请在在线版或单文件版导出 HTML','Use the online or standalone version to export HTML');
  $('#toast').hidden=true;
  drawGallery();render();preview();studio.relabel();
}
$('#language').onclick=()=>{toggleLanguage();relabel();};
function prepare(format,id=TintTargetUI.current()||target) {
  const t=state.theme;
  const palette=format==='palette';
  const doc=sceneData();
  const result=TintDelivery.compile(format,currentTheme(),doc.parts,Object.fromEntries(Object.entries(doc.bindings).filter(([k])=>k.startsWith(id+':'))));
  output=result.file;
  $('#formats').value=format;
  if(TintFormats.groups['终端'].includes(format))preferredTerminal=format;
  const profile=profiles[id]||{kind:'direct',name:'CSS / JSON',format:'css'};
  const host=profile.kind!=='direct'&&format===profile.format;
  const category=profile.kind==='terminal'?tr('终端配色','Terminal colors'):tr('编辑器配色','Editor colors');
  const scope=host?profile.name+tr(' 使用'+category+'。',' uses '+category.toLowerCase()+'. '):'';
  $('#shortcuts button').textContent=profile.kind==='direct'?profile.name:category;
  $$('#shortcuts button').forEach(b=>b.setAttribute('aria-pressed',format===(b.dataset.out==='active'?profile.format:b.dataset.out)));
  $('#file').textContent=output.filename;
  $('#how').textContent=scope+help[format]+(host&&profile.kind==='terminal'?tr(' 可切换终端类型，应用固定色可能不变。',' You can switch terminals. The app may override these colors.'):'');
  $('#content').value=output.content;
  const card=format==='card';
  $('#cardPreview').hidden=!card;
  $('#copy').hidden=card;
  $('#content').hidden=card;
  if(card)$('#cardPreview').src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(output.content);
  const counts=tr('已映射 '+result.mapped.length+' 项组件设置，未映射 '+result.skipped.length+' 项。不附带图片。',result.mapped.length+' settings mapped, '+result.skipped.length+' skipped. No images included.');
  $('#note').textContent=card?tr('仅含主题名称、配色和生成的插画。请确认名称中不含隐私。','The card includes the theme name, colors, and generated artwork. Check the name for private details.'):palette?tr('彩壳专用文件，不包含原图或本机路径。','TintShell palette only. No original images or local paths.'):counts+(inspect(t).failed?tr(' 当前有低对比度颜色。',' Some colors have low contrast.'):'');
  $('#openInstall').hidden=card||palette||format==='css';
  $('#openInstall').onclick=()=>{$('#delivery').close();installer.open(format,id);};
}
$('#formats').onchange=()=>prepare($('#formats').value);
$$('[data-out]').forEach(button=>button.onclick=()=>prepare(button.dataset.out==='active'?TintDestinations.route(TintTargetUI.current()||target).format:button.dataset.out));
function saveDownload(file) {
  const url=URL.createObjectURL(new Blob([file.content],{type:file.mime}));
  const a=document.createElement('a');a.href=url;a.download=file.filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('#download').onclick=()=>saveDownload(output);
$('#copy').onclick=async()=>{
  try {await navigator.clipboard.writeText(output.content);toast('已复制');}
  catch {$('#content').select();toast('已选中内容，请手动复制');}
};
async function localImage(file,keepColors=false) {
  if(!file||!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>20*1024*1024) {
    toast(tr('请选择 20 MB 内的 PNG、JPG、GIF 或 WebP','Choose a PNG, JPEG, GIF or WebP up to 20 MB.'));return;
  }
  const url=URL.createObjectURL(file);
  try {
    const img=new Image();img.src=url;
    await img.decode();
    if(img.naturalWidth*img.naturalHeight>32000000)throw Error();
    const animated=file.type==='image/gif'||(file.type==='image/webp'&&(await file.slice(0,128).text()).includes('ANIM'));
    if(animated&&file.size>6*1024*1024){toast(tr('动态壁纸最大 6 MB','Animated wallpapers must be 6 MB or smaller.'));return;}
    const canvas=document.createElement('canvas');
    function draw(limit) {
      const scale=Math.min(1,limit/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,canvas.width,canvas.height);
      return ctx;
    }
    const colors=keepColors?null:SkinColor.fromPixels(draw(136).getImageData(0,0,canvas.width,canvas.height).data,'auto');
    draw(1600);
    const still=canvas.toDataURL('image/webp',.85);
    const wall=animated?await TintStickers.readURL(file):still,wallPoster=animated?still:null;
    if(!shown)$('#wall').click();
    if(keepColors)commit({...state,wall,wallPoster});
    else loadTheme(normalize({id:'custom',name:ui('图片取色'),...colors}),wall,'',wallPoster);
    toast(keepColors?tr('已更换壁纸，配色保持不变','Wallpaper changed. Your colors are unchanged.'):tr('已在本地取色，完整作品会包含壁纸','Colors extracted. Full projects include the wallpaper.'));
  } catch {toast('无法读取图片，请重新选择');}
  finally {URL.revokeObjectURL(url);}
}
$('#upload').onclick=()=>$('#imageFile').click();
$('#insertMedia').onclick=()=>{$('#panes [data-pane=stickers]').click();$('#pics').click();};
$('#newWall').onclick=()=>$('#wallFile').click();
$('#wallFile').onchange=e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  setMode(false);
  if(file.type.startsWith('video/')){
    if(!shown)$('#wall').click();
    studio.importPictures([file],true);
  }
  else localImage(file,true);
};
$('#imageFile').onchange=e=>{
  const file=e.target.files[0];e.target.value='';
  if(file)localImage(file);
};
const canvas=$('#canvas');
canvas.ondragover=e=>{e.preventDefault();canvas.classList.add('drag');};
canvas.ondragleave=e=>{if(!canvas.contains(e.relatedTarget))canvas.classList.remove('drag');};
canvas.ondrop=e=>{
  e.preventDefault();canvas.classList.remove('drag');
  if(studio.stickerMode()||Array.from(e.dataTransfer.files).some(f=>f.type.startsWith('video/')||f.type==='image/gif')){
    setMode(false);studio.importPictures(e.dataTransfer.files);
  }
  else localImage(e.dataTransfer.files[0]);
};
$('#import').onclick=()=>$('#jsonFile').click();
$('#jsonFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try {
    if(file.size>32768)throw new Error();
    loadTheme(convert(await file.text()));toast('已导入彩壳配色');
  } catch {toast('请选择有效的彩壳配色文件（.tint.json）');}
};
function data(key){
  const encoded=document.body.dataset[key];
  if(!encoded)return null;
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
const gallery=data('community')||[];
for(const item of gallery){
  if(TintLang.isSample(item))defaultNames.add(item.theme);
}
function filterThemes(){
  const query=$('#search').value.trim().toLowerCase();
  const box=$('#collection');box.replaceChildren();
  for (const item of gallery) {
    const {theme:t,author,slug,remixOf}=item;
    const name=localName(t);
    if(![t.name,name,author,slug].some(s=>s.toLowerCase().includes(query)))continue;
    const entry=document.createElement('button');entry.className='entry';
    entry.innerHTML='<div class="sample"><span>const</span> tint = <em></em>;<br><b>✓ Ready</b></div><strong></strong><span></span>';
    const sample=entry.firstChild;
    sample.style.background=t.bg;sample.style.color=t.text;
    sample.querySelector('span').style.color=t.accent;
    sample.querySelector('em').textContent='"'+t.accent+'"';
    sample.querySelector('em').style.color=t.syntax;
    sample.querySelector('b').style.color=t.success;
    entry.querySelector('strong').textContent=name+(item.sceneFile?tr(' · 完整主题',' · Full theme'):'');
    const source=gallery.find(x=>x.slug===remixOf);
    const demo=TintLang.isSample({author,slug});
    entry.lastChild.textContent=author+(demo?tr(' · 团队示例',' · Team sample'):'')+(source?tr(' · 改编自「'+source.theme.name+'」',' · Remix of '+localName(source.theme)):'');
    entry.onclick=()=>{
      $('#hall').close();openWork(item);
    };
    const link=document.createElement('a');
    link.href='https://jiaqinq.github.io/tintshell/gallery.html?lang='+TintLang.code+'#theme/'+slug;
    link.textContent=tr('原作链接 ↗','Original ↗');
    link.target='_blank';link.rel='noopener noreferrer';
    link.setAttribute('aria-label',tr('打开「'+name+'」的公开链接','Open the public link for '+name));
    const wrapper=document.createElement('div');wrapper.className='work';
    wrapper.append(entry,link);
    box.append(wrapper);
  }
  if(!box.childElementCount)box.textContent=gallery.length?tr('没有匹配的作品。','No matching themes.'):tr('暂无收录，请打开打包版查看主题。','Open the standalone build to browse the gallery.');
}
function submissionType(){
  const full=$('#submissionKind').value==='full';
  $('#paletteNote').hidden=full;$('#fullNote').hidden=!full;
  const steps=state.reaction?.steps||[];
  $('#shareReaction').hidden=!full||!steps.length;
  $('#includeReaction').checked=surface==='dsh';
  const media=steps.reduce((n,s)=>n+Number(!!s.portrait)+Number(s.wall?.startsWith('data:')||false),0);
  $('#shareReaction span').textContent=tr('包含换装的 '+steps.length+' 个档位、全部标签和 '+media+' 份角色图或背景','Include '+steps.length+' slider steps, all labels and '+media+' custom portraits or backgrounds');
  $('#rights').checked=false;
  $('#contribute').disabled=full;
  $('#share .buttons a').href='https://github.com/jiaqinq/tintshell/tree/main/'+(full?'scenes':'community');
}
$('#includeReaction').onchange=()=>{$('#rights').checked=false;$('#contribute').disabled=true;};
$('#submissionKind').onchange=submissionType;
$('#rights').onchange=()=>{$('#contribute').disabled=!$('#rights').checked;};
$('#community').onclick=()=>{
  $('#search').value='';filterThemes();
  $('#origin').value=state.origin||'';
  $('#shareTitle').textContent=tr('当前主题「'+currentTheme().name+'」','Current theme · '+currentTheme().name);
  $('#share').open=false;
  $('#submissionKind').value='palette';submissionType();
  $('#hall').showModal();
};
$('#search').oninput=filterThemes;
$('#contribute').onclick=()=>{
  const author=$('#author').value.trim();
  if(!/^[\p{Script=Han}A-Za-z0-9 ._-]{1,32}$/u.test(author)||!/[\p{Script=Han}A-Za-z0-9]/u.test(author)){
    toast('署名请使用中英文或数字，可带空格、点、短横线和下划线');return;
  }
  const remixOf=$('#origin').value||null;
  if($('#submissionKind').value==='full'){
    if(!$('#rights').checked)return;
    const project=sceneData();project.origin=remixOf||'';
    if(!$('#includeReaction').checked)delete project.reaction;
    const content=JSON.stringify({author,remixOf,format:'tintshell-community-scene-v1',project});
    if(!fitsProject(content))return;
    saveDownload({filename:'full-'+project.theme.accent.slice(1).toLowerCase()+'.json',content,mime:'application/json'});
    return;
  }
  const doc={author,remixOf,...JSON.parse(serialize(currentTheme()))};
  saveDownload({filename:'theme-'+state.theme.accent.slice(1).toLowerCase()+'.json',content:JSON.stringify(doc,null,2),mime:'application/json'});
};
const startup=data('tint');
if(startup){
  const t=convert(JSON.stringify(startup));
  state={theme:t,base:t};
}
studio=TintStudio.mount({toast,get:()=>state,edit,client:()=>target,scene:()=>scene,project:projection});
const installer=TintInstall.mount({deliver,saveDownload,toast,defaultOutput,setMode,help,
  current:()=>({target,state:{...state,theme:currentTheme()},shown,motion:studio.isPlaying()})});
TintInteraction.mount({get:()=>state,edit,choose,download:saveDownload,sceneData,toast});
TintPet.mount({get:()=>state,insert:files=>studio.importPictures(files),edit,download:saveDownload,toast});
TintModels.repaint=()=>studio.sync();
TintTargetUI.mount({get:()=>state,active:()=>surface||target,edit,prepare,help,download:saveDownload,toast,doc:sceneData,
  choose:id=>Object.hasOwn(profiles,id)?choose(id):choose('codex',id)});
TintEvidence.mount();
const projectDialog=$('#projectDialog');
$('#projectOpen').onclick=()=>projectDialog.showModal();
$('#quickProject').onclick=()=>projectDialog.showModal();
$('#projectShare').onclick=()=>{
  projectDialog.close();$('#community').click();$('#share').open=true;
  $('#submissionKind').value='full';submissionType();$('#author').focus();
};
$('#fullWork').onclick=()=>{$('#delivery').close();projectDialog.showModal();};
function sceneData(){
  const {wall=null,wallPoster=null,origin='',stickers=[],parts={},effort=2,policy=0}=state;
  return {format:'tintshell-scene-v1',theme:normalize(currentTheme()),wall,wallPoster,origin,stickers,parts,
    bindings:studio.bindings(),effort,policy,target,scene,shown,motion:studio.isPlaying(),
    ...(state.reaction?{reaction:state.reaction}:{}),...(surface?{surface}:{}),
    ...(state.destinations?{destinations:state.destinations}:{}),...(state.pet?{pet:state.pet}:{})};
}
function fitsProject(content){
  if(new Blob([content]).size<=40*1024*1024)return true;
  toast(tr('作品超过 40 MiB，请先减小素材。','Project exceeds 40 MiB. Reduce the media size.'));
  return false;
}
function restoreScene(doc){
  if(doc?.format!=='tintshell-scene-v1'||typeof doc.target!=='string'||!Object.hasOwn(profiles,doc.target)||!['chat','code','diff','log'].includes(doc.scene)||
     ![0,1,2,3].includes(doc.effort)||![0,1,2].includes(doc.policy)||(doc.wall!==null&&!TintStickers.isImage(doc.wall))||
     (doc.wallPoster!=null&&(!doc.wall||!TintStickers.isImage(doc.wallPoster))))
    throw new Error('无效作品');
  const theme=normalize(doc.theme),stickers=TintStickers.normalize(doc.stickers),parts=TintStudio.cleanParts(doc.parts);
  const origin=gallery.some(x=>x.slug===doc.origin)?doc.origin:'';
  const previousView=viewState();
  nativeMode=false;
  const reaction=doc.reaction===undefined?undefined:TintReaction.clean(doc.reaction);
  const destinations=doc.destinations===undefined?undefined:TintDestinations.validate(doc.destinations);
  const pet=doc.pet===undefined?undefined:TintPet.clean(doc.pet);
  if(doc.surface!==undefined&&(!Object.hasOwn(TintInteraction.names,doc.surface)||doc.target!=='codex'))throw Error('Invalid layout');
  surface=doc.surface||'';target=doc.target;scene=doc.scene;shown=doc.shown!==false;
  $('#wall').setAttribute('aria-pressed',shown);
  commit({theme,base:theme,reaction,destinations,pet,stickers,parts,origin,wall:doc.wall,wallPoster:doc.wallPoster||null,policy:doc.policy,effort:doc.effort},previousView);
  studio.play(doc.motion===true&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
  preview();
}
$('#projectSave').onclick=()=>{
  const content=JSON.stringify(sceneData());
  if(fitsProject(content))saveDownload({filename:'TintShell.scene.json',mime:'application/json',content});
};
$('#projectShow').disabled=!freshPage;
$('#projectShow').onclick=()=>{
  const doc=JSON.stringify(sceneData());
  if(!fitsProject(doc))return;
  const payload=encodeURIComponent(doc);
  const html=freshPage.replace('<body',()=>'<body data-locale="'+TintLang.code+'" data-project="'+payload+'"');
  saveDownload({filename:'TintShell-live.html',mime:'text/html;charset=utf-8',content:html});
};
$('#projectLoad').onclick=()=>$('#projectFile').click();
$('#projectFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>40*1024*1024)throw Error();
    restoreScene(JSON.parse(await f.text()));projectDialog.close();toast('已载入完整作品');
  }catch{toast('请使用 40 MB 内的有效 .scene.json 作品');}
};
relabel();
if(document.body.dataset.project){
  try{restoreScene(JSON.parse(decodeURIComponent(document.body.dataset.project)));back=[];render();}
  catch{toast('作品无法恢复，已打开默认主题');}
  document.body.removeAttribute('data-project');
}
let workRequest;
async function openWork(match){
  workRequest?.abort();
  const request=new AbortController();
  workRequest=request;
  const {slug,sceneFile}=match;
  try{
    if(sceneFile){
      if(!/^[a-z0-9-]+--[a-f0-9]{16}\.scene\.json$/.test(sceneFile)||!sceneFile.startsWith(slug+'--'))throw Error();
      document.body.classList.add('loadingWork');
      $('#workStatus').textContent=tr('正在加载完整主题…','Loading full theme…');
      let project;
      if(location.protocol==='file:'){
        project=data('examples')?.[slug];
        if(!project)throw Error();
      }else{
        const response=await fetch('./'+sceneFile,{signal:request.signal,mode:'same-origin',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
        if(!response.ok||Number(response.headers.get('Content-Length'))>40*1024*1024)throw Error();
        const blob=await response.blob();
        if(blob.size>40*1024*1024)throw Error();
        project=JSON.parse(await blob.text());
      }
      if(request.signal.aborted)return;
      if(project?.origin!==slug)throw Error();
      restoreScene(project);
      if(match.author==='TintShell'&&TintLang.isSample(match)){defaultNames.add(state.base);render();}
    }else loadTheme(match.theme,null,slug);
    if(!exhibition)toast(tr('已载入「'+localName(match.theme)+'」 · ','Loaded “'+localName(match.theme)+'” · ')+match.author);
  }catch(err){
    if(request.signal.aborted)return;
    const message=tr('无法加载完整主题。请下载 .scene.json 后在「作品存取」导入。','Could not load this theme. Download the .scene.json and open it in Project files.');
    if(exhibition){document.body.classList.add('workError');$('#workStatus').textContent=message;}
    else toast(message);
  }finally{if(!request.signal.aborted)document.body.classList.remove('loadingWork');}
}
function visitLink(){
  document.body.classList.remove('workError');
  if(!location.hash.startsWith('#theme/')){workRequest?.abort();document.body.classList.remove('loadingWork');}
  if(location.hash.startsWith('#actual/')){
    const key=location.hash.slice(8);
    if(!Object.hasOwn(TintVerified,key))return;
    if(Object.hasOwn(profiles,key))choose(key);else choose('codex',key);
    TintEvidence.toggle(true);
    return;
  }
  if(location.hash.startsWith('#agent/')){
    TintEvidence.toggle(false);
    const key=location.hash.slice(7);
    if(Object.hasOwn(profiles,key))choose(key);
    else if(Object.hasOwn(TintInteraction.names,key))choose('codex',key);
    return;
  }
  if(location.hash==='#community'||location.hash==='#submit'){
    if(!$('dialog[open]'))$('#community').click();
    if(location.hash==='#submit'&&$('#hall').open){
      $('#share').open=true;
      $('#author').focus();
    }
    return;
  }
  if(!location.hash.startsWith('#theme/'))return;
  const match=gallery.find(x=>x.slug===location.hash.slice(7));
  if(match){
    if($('#hall').open)$('#hall').close();
    TintEvidence.toggle(false);
    openWork(match);
  }else {
    document.body.classList.remove('loadingWork');
    if(exhibition){document.body.classList.add('workError');$('#workStatus').textContent=ui('当前版本没有收录该作品');}
    else toast('当前版本没有收录该作品');
  }
}
window.addEventListener('hashchange',visitLink);
visitLink();

})();
