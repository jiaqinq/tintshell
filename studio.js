(() => {
 'use strict';
 const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
 // Only built-in labels pass through this table. The selected node's text is left intact.
 const english={
   模型入口:'Model button',模型弹层:'Model panel',模型标题:'Model heading',模型搜索:'Model search',
   模型选项:'Model row',当前模型:'Selected model',选中图标:'Selection icon',推理面板:'Reasoning panel',
   窗口外框:'Window frame',标题栏:'Title bar',标题文字:'Title text',窗口控制点:'Window controls',
   会话与编辑区:'Conversation and editor',侧栏与导航:'Sidebar and navigation',
   用户气泡:'User bubble',回复文字:'Reply text',执行结果:'Tool output',代码区:'Code block',
   代码关键字:'Keywords',函数与语法:'Functions and syntax',新增行:'Added lines',删除行:'Removed lines',
   输入框:'Input box',发送按钮:'Send button',操作栏:'Action bar',推理强度标签:'Reasoning label',
   推理强度滑条:'Reasoning slider',权限按钮:'Permissions button',权限菜单:'Permissions menu',
   权限选项:'Permission options',选中的权限:'Selected permission',字符串与成功状态:'Strings and success states',
   错误信息:'Errors',全部图标:'All icons',会话工具栏:'Conversation toolbar',文件标题:'File header',
   回复下方操作:'Reply actions',状态栏:'Status bar',
   '文字 / 图标':'Text / icons',底色:'Background',边框:'Border',投影色:'Shadow color',
   描边:'Stroke',圆角:'Radius',字号:'Font size',字重:'Weight',不透明度:'Opacity',投影:'Shadow',
   字间距:'Tracking',内边距:'Padding',背景模糊:'Blur',底色浓度:'Fill opacity',滑块大小:'Thumb size',
   轨道粗细:'Track width',字体:'Font',无衬线:'Sans serif',等宽:'Monospace',衬线:'Serif',楷体:'KaiTi',
   边框样式:'Border style',实线:'Solid',虚线:'Dashed',点线:'Dotted',双线:'Double',
   进度色:'Progress',轨道色:'Track',滑块色:'Thumb',图标:'Icon',按钮:'Button',文字:'Text',
   代码:'Code',标题:'Heading',区域:'Region'
 };
 const local=label=>tr(label,english[label]||label);
 const $=sel=>document.querySelector(sel);
 const $$=sel=>[...document.querySelectorAll(sel)];
 const groups={
   modelButton:['模型入口','#chooseModel'],modelPanel:['模型弹层','#modelSheet'],
   modelTitle:['模型标题','#modelSheet .modelTitle'],modelSearch:['模型搜索','#modelSheet .modelSearch'],
   modelRow:['模型选项','#modelSheet .modelRow'],modelActive:['当前模型','#modelSheet .modelRow[aria-pressed=true]'],
   modelMark:['选中图标','#modelSheet .modelMark'],powerPanel:['推理面板','#effortTray'],
   frame:['窗口外框','.mock'],bar:['标题栏','.bar'],title:['标题文字','#client'],lights:['窗口控制点','.dots b'],
   body:['会话与编辑区','#preview'],nav:['侧栏与导航','.cx-nav,.te-tree,.te-rail'],
   ask:['用户气泡','.cx-ask,.tt-user,.te-question'],
   answer:['回复文字','[data-typing]'],block:['执行结果','[data-reveal]'],code:['代码区','pre'],
   keyword:['代码关键字','pre b'],func:['函数与语法','pre em'],added:['新增行','.add'],removed:['删除行','.del'],
   input:['输入框','.cx-composer,.tt-prompt,.te-prompt'],send:['发送按钮','.cx-send,.te-send'],
   footer:['操作栏','#simControls'],effortLabel:['推理强度标签','#simControls label,#effortText'],
   slider:['推理强度滑条','#effort'],permission:['权限按钮','#access'],menu:['权限菜单','#accessMenu'],
   option:['权限选项','#accessMenu button'],active:['选中的权限','#accessMenu button[aria-pressed=true]'],
   string:['字符串与成功状态','.ok'],error:['错误信息','.bad'],icons:['全部图标','.mock svg'],
   toolbar:['会话工具栏','.cx-top,.te-tabs'],file:['文件标题','.cx-file,.te-file'],
   reactions:['回复下方操作','.cx-feedback'],status:['状态栏','.te-status,.footline']
 };
 const colors={color:'文字 / 图标',background:'底色',borderColor:'边框',shadowColor:'投影色'};
 const ranges={borderWidth:['描边',0,6,1],radius:['圆角',0,40,1],fontSize:['字号',10,28,1],weight:['字重',300,900,100],
   opacity:['不透明度',10,100,1],shadow:['投影',0,36,1],spacing:['字间距',-1,6,.5],padding:['内边距',0,30,1],
   glass:['背景模糊',0,30,1],backgroundAlpha:['底色浓度',0,100,1],thumbSize:['滑块大小',7,26,1],trackSize:['轨道粗细',2,14,1]};
 const choices={
   font:['字体',{sans:['无衬线','system-ui,sans-serif'],mono:['等宽','ui-monospace,Consolas,monospace'],serif:['衬线','Georgia,SimSun,serif'],kai:['楷体','KaiTi,STKaiti,cursive']}],
   line:['边框样式',{solid:['实线','solid'],dashed:['虚线','dashed'],dotted:['点线','dotted'],double:['双线','double']}]
 };
 const maxParts=250;
 const customColors={fill:'进度色',track:'轨道色',thumb:'滑块色'};
 const validName=key=>Object.hasOwn(groups,key)||/^[a-z0-9-]{1,30}:(chat|code|diff|log):\d{1,3}(?:\.\d{1,3}){0,14}$/.test(key);
 const colorRE=/^#[0-9a-f]{6}$/i;
 function cleanParts(raw={}){
   const result={};
   if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length>maxParts)throw Error(tr('组件数据无效','Invalid component data'));
   for(const [key,style] of Object.entries(raw)){
     if(!validName(key)||!style||typeof style!=='object'||Array.isArray(style))throw Error(tr('无法识别组件','Unknown component'));
     const record={};
     for(const [name,v] of Object.entries(style)){
       if((Object.hasOwn(colors,name)||Object.hasOwn(customColors,name))&&typeof v==='string'&&colorRE.test(v))record[name]=v;
       else if(Object.hasOwn(ranges,name)&&Number.isFinite(v)&&v>=ranges[name][1]&&v<=ranges[name][2])record[name]=v;
       else if(Object.hasOwn(choices,name)&&typeof v==='string'&&Object.hasOwn(choices[name][1],v))record[name]=v;
       else throw Error(tr('无法识别该项样式','Unsupported component style'));
     }
     result[key]=record;
   }
   return result;
 }
 const props={color:'color',background:'background-color',borderColor:'border-color',radius:'border-radius',fontSize:'font-size',
   weight:'font-weight',opacity:'opacity',spacing:'letter-spacing',padding:'padding',borderWidth:'border-width',
   fill:'--progress',track:'--track',thumb:'--thumb',thumbSize:'--knob-size',trackSize:'height'};
 const cssHex=(val,fallback)=>{
   if(colorRE.test(val.trim()))return val.trim();
   const nums=val.match(/[\d.]+/g);
   if(!nums||nums.length<3||val.endsWith(', 0)'))return fallback;
   if(val.startsWith('rgb'))return '#'+nums.slice(0,3).map(k=>Number(k).toString(16).padStart(2,'0')).join('');
   return fallback;
 };
 // Convert the selected node to a theme role only when it is a known component.
 function mount({toast,get,edit,client,scene,project}){
   const canvas=$('#canvas'),mock=$('.mock'),pane=$('#partFields'),ambience=TintAmbience.mount($('#ambience'));
   const reduced=matchMedia('(prefers-reduced-motion: reduce)');
   let motion=!reduced.matches,section='palette',part='frame',picking=false,undoStyle=[],textQueue=0;
   const stickers=TintStickers.mount({write:(stickers,live)=>edit({stickers},live),toast,open:()=>show('stickers')});
   const keyPrefix=()=>client()+':'+scene()+':';
   const locate=key=>{
     if(Object.hasOwn(groups,key))return $$(groups[key][1]);
     if(!key.startsWith(keyPrefix()))return [];
     let el=mock;
     for(const i of key.slice(keyPrefix().length).split('.'))el=el?.children[+i];
     return el?[el]:[];
   };
   const getKey=el=>{
     const path=[];
     while(el&&el!==mock){
       path.unshift([...el.parentElement.children].indexOf(el));el=el.parentElement;
     }
     const key=keyPrefix()+path.join('.');
     return validName(key)?key:'frame';
   };
   function paint(el,name,value){
     const prev=el.style.getPropertyValue(name),importance=el.style.getPropertyPriority(name);
     undoStyle.push(()=>el.style.setProperty(name,prev,importance));
     el.style.setProperty(name,value,'important');
   }
   function bindings(){
     const roles={};
     for(const key of Object.keys(get().parts||{})){
       if(!key.startsWith(keyPrefix()))continue;
       const el=locate(key)[0];
       const name=el&&Object.keys(groups).find(id=>el.matches(groups[id][1]));
       if(name)roles[key]=name;
     }
     return roles;
   }
   function apply(all){
     for(const revert of undoStyle.reverse())revert();
     undoStyle=[];
     for(const [id,style] of Object.entries(all).sort(([a],[b])=>Number(a.includes(':'))-Number(b.includes(':')))){
       for(const el of locate(id)){
         for(const [k,v] of Object.entries(style)){
           if(!props[k])continue;
           paint(el,props[k],typeof v==='string'?v:k==='opacity'?String(v/100):k==='weight'?String(v):v+'px');
         }
         if(style.font)paint(el,'font-family',choices.font[1][style.font][1]);
         if(style.glass!=null)paint(el,'backdrop-filter','blur('+style.glass+'px)');
         if(style.backgroundAlpha!=null){
           const base=style.background||cssHex(getComputedStyle(el).backgroundColor,get().theme.bg);
           paint(el,'background-color',base+Math.round(style.backgroundAlpha*2.55).toString(16).padStart(2,'0'));
         }
         if(style.borderColor||style.borderWidth!=null||style.line){
           if(!canvas.classList.contains('native')){
             paint(el,'border-style',style.line||'solid');if(style.borderWidth==null)paint(el,'border-width','1px');
           }
         }
         if(style.shadow!=null||style.shadowColor){
           const blur=style.shadow??10;
           paint(el,'box-shadow',blur?'0 '+Math.round(blur/4)+'px '+blur+'px '+(style.shadowColor||'#120e30')+'66':'none');
         }
       }
     }
   }
   function hints(){
     $('#pickTip').textContent=picking
       ?tr('现在点击中间预览，选取任意区域。按 Esc 取消。','Click an element in the preview. Press Esc to cancel.')
       :tr('可直接选择下方组件，或点选预览里的文字、按钮与边框。','Choose a component below or pick text, buttons, or borders in the preview.');
     $('.drop').textContent=section==='stickers'
       ?tr('松开图片，添加为贴纸','Drop images to add stickers')
       :tr('松开图片，在本地提取配色','Drop an image to extract colors locally');
   }
   function pickMode(yes){
     picking=yes;mock.classList.toggle('picking',yes);
     $('#pick').setAttribute('aria-pressed',yes);
     hints();
     if(yes&&innerWidth<=760)canvas.scrollIntoView({block:'center'});
   }
   function show(tab){
     section=tab;
     for(const b of $$('#panes [data-pane]')){
       b.setAttribute('aria-pressed',b.dataset.pane===tab);
       $('#'+b.dataset.pane+'Pane').hidden=b.dataset.pane!==tab;
     }
     document.body.dataset.pane=tab;
     if(tab!=='parts')pickMode(false);
     else {hints();fields();}
     $('.editor').scrollTop=0;
   }
   $$('#panes [data-pane]').forEach(b=>b.onclick=()=>show(b.dataset.pane));
   $('#pick').onclick=()=>pickMode(!picking);
   document.addEventListener('keydown',e=>{if(e.key==='Escape'){pickMode(false);menu(false);}});
   mock.addEventListener('click',e=>{
     if(!picking)return;
     e.preventDefault();e.stopImmediatePropagation();
     const node=e.target.closest('svg,[data-typing]')||e.target;
     const exact=Object.keys(groups).find(k=>groups[k][1].startsWith('#')&&node.matches(groups[k][1])&&locate(k).length===1);
     part=exact||getKey(node);pickMode(false);fields();flash();
     if(innerWidth<=760)$('#partsPane').scrollIntoView({block:'start'});
   },true);
   function flash(){
     for(const el of locate(part))el.animate([{outline:'2px solid #ad87ff'},{outline:'2px solid transparent'}],{duration:1100});
   }
   function updatePart(key,value,live=false){
     const all={...get().parts};
     const style={...all[part]};
     if(value==null)delete style[key];else style[key]=value;
     if(Object.keys(style).length)all[part]=style;else delete all[part];
     if(Object.keys(all).length>maxParts){toast(tr('已调整 250 个组件，请先还原一项再添加。','You’ve styled 250 components. Reset one before adding another.'));if(!live)fields();return;}
     edit({parts:all},live);
   }
   $('#partReset').onclick=()=>{const all={...get().parts};delete all[part];edit({parts:all});fields();};
   function fields(){
     const items=get().parts||{};
     if(!locate(part).length)part='frame';
     pane.replaceChildren();
     const select=document.createElement('select');select.id='partChoice';select.setAttribute('aria-label',tr('选择要美化的组件','Choose a component to style'));
     for(const [id,[label]] of Object.entries(groups)){
       if(locate(id).length)select.add(new Option(local(label),id));
     }
     // Offer every independent layer, including tiny or obscured elements.
     const layers=document.createElement('optgroup');layers.label=tr('逐层选择 · 仅当前助手与场景','Select by layer · Current agent and scene');
     for(const el of mock.querySelectorAll('*')){
       if(el.parentElement.closest('svg,[data-typing]')||el.id==='effort'||(scene()==='log'&&el.closest('#simControls')))continue;
       const id=getKey(el);
       if(id==='frame')continue;
       const label=Object.values(groups).find(([,sel])=>el.matches(sel))?.[0];
       const text=(el.getAttribute('aria-label')||el.textContent).trim().replace(/\s+/g,' ').slice(0,16);
       const name=label||({svg:'图标',button:'按钮',span:'文字',pre:'代码',strong:'标题'}[el.localName])||'区域';
       const prefix='　'.repeat(Math.min(6,id.split('.').length-1));
       layers.append(new Option(prefix+(items[id]?'● ':'')+local(name)+(text?' · '+text:''),id));
     }
     select.append(layers);
     select.value=part;
     select.onchange=()=>{part=select.value;menu(!!locate(part)[0]?.closest('#accessMenu'));globalThis.TintModels?.reveal(part);fields();flash();};
     pane.append(select);
     const style=items[part]||{},computed=getComputedStyle(locate(part)[0]);
     const tint=part==='slider'?{...customColors,...colors}:colors;
     const defaults={fill:get().theme.accent,track:get().theme.muted,thumb:get().theme.text};
     for(const [id,label] of Object.entries(tint)){
       const row=document.createElement('label');row.className='partColor';
       const input=document.createElement('input');input.type='color';input.dataset.part=id;
       input.value=style[id]||defaults[id]||cssHex(computed.getPropertyValue(props[id]||'box-shadow'),id==='background'?get().theme.bg:get().theme.text);
       const output=document.createElement('output');output.textContent=input.value.toUpperCase();
       input.oninput=()=>{output.textContent=input.value.toUpperCase();updatePart(id,input.value,true);};
       input.onchange=()=>updatePart(id,input.value);
       input.onblur=()=>{if(get().parts?.[part]?.[id])updatePart(id,input.value);};
       row.append(input,local(label),output);pane.append(row);
     }
     for(const [id,[label,min,max,step]] of Object.entries(ranges)){
       if(part!=='slider'&&['thumbSize','trackSize'].includes(id))continue;
       const row=document.createElement('label');row.className='partRange';
       const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.part=id;
       const base=Number.parseFloat(computed.getPropertyValue(props[id]||'box-shadow'))||0;
       input.value=style[id]??({opacity:base*100,backgroundAlpha:100,thumbSize:12,glass:0}[id]??base);
       const output=document.createElement('output');output.textContent=input.value;
       input.oninput=()=>{output.textContent=input.value;updatePart(id,+input.value,true);};
       input.onchange=()=>updatePart(id,+input.value);
       row.append(local(label),input,output);pane.append(row);
     }
     for(const [id,[label,values]] of Object.entries(choices)){
       const row=document.createElement('label'),control=document.createElement('select');
       control.dataset.part=id;control.add(new Option(tr('跟随原样','Default'),''));
       for(const [key,[title]] of Object.entries(values))control.add(new Option(local(title),key));
       control.value=style[id]||'';control.onchange=()=>updatePart(id,control.value||null);
       row.append(local(label),control);pane.append(row);
     }
     const reset=document.createElement('button');reset.textContent=tr('还原所有组件','Reset all components');reset.className='btn';
     reset.onclick=()=>{edit({parts:{}});fields();};pane.append(reset);
   }
   function menu(visible){
     $('#access').setAttribute('aria-expanded',visible);
     $('#accessMenu').hidden=!visible;
   }
   $('#access').onclick=()=>menu($('#accessMenu').hidden);
   $$('[data-policy]').forEach(b=>b.onclick=()=>{edit({policy:+b.dataset.policy});menu(false);});
   const range=$('#effort');
   range.oninput=()=>edit({effort:+range.value},true);
   range.onchange=()=>edit({effort:+range.value});
   function controls(){
     const s=get();
     range.value=s.effort??2;
     range.style.setProperty('--percent',(+range.value/3*100)+'%');
     $('#effortText').textContent=tr(['低','中','高','极高'],['Low','Medium','High','Max'])[+range.value];
     range.setAttribute('aria-valuetext',$('#effortText').textContent);
     const policy=s.policy??0;
     const buttons=$$('[data-policy]');
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===policy));
     $('#access span').textContent=buttons[policy].textContent;
   }
   let finish=()=>{};
   function stream(){
     cancelAnimationFrame(textQueue);finish();
     const text=$('#preview [data-typing]'),result=$('#preview [data-reveal]');
     if(!text||!motion||canvas.classList.contains('native'))return;
     const letters=Array.from(text.textContent);
     const start=performance.now();
     const ghost=document.createElement('span');
     ghost.style.visibility='hidden';
     const visible=document.createTextNode('');
     text.replaceChildren(visible,ghost);
     text.classList.add('typing');if(result)result.classList.add('waiting');
     const complete=()=>{
       text.textContent=letters.join('');text.classList.remove('typing');if(result)result.classList.remove('waiting');
       finish=()=>{};
     };
     finish=complete;
     const frame=now=>{
       const n=Math.max(1,Math.floor((now-start)/48));
       if(n>=letters.length){complete();return;}
       visible.nodeValue=letters.slice(0,n).join('');ghost.textContent=letters.slice(n).join('');
       textQueue=requestAnimationFrame(frame);
     };
     frame(start);
   }
   function sync(refresh=false){
     const s=get();
     const projection=project?.(bindings());
     if(s.wallPoster){
       const img=canvas.querySelector('.wall'),src=motion&&(!projection||canvas.classList.contains('wez'))?s.wall:s.wallPoster;
       if(img.getAttribute('src')!==src)img.src=src;
     }
     controls();apply(projection?.parts||s.parts||{});
     globalThis.TintInteraction?.sync(s,projection,motion);
     stickers.sync(s.stickers||[],motion&&!projection);
     $('#motion').setAttribute('aria-pressed',motion);
     canvas.classList.toggle('playing',motion);
     ambience.update({id:s.theme.id,accent:s.theme.accent,enabled:!projection&&motion&&$('#wall').getAttribute('aria-pressed')==='true'});
     if(refresh&&section==='parts')fields();
   }
   function play(on){
     motion=on;
     sync();stream();
   }
   $('#motion').onclick=()=>play(!motion);
   reduced.addEventListener('change',e=>play(!e.matches));
   function sceneChanged(){
     menu(false);sync(true);stream();
   }
   function relabel(){
     controls();hints();stickers.relabel();
     if(section==='parts')fields();
   }
   show('palette');
   return {sync,sceneChanged,play,bindings,relabel,isPlaying:()=>motion,stickerMode:()=>section==='stickers',importPictures:stickers.files};
 }
 globalThis.TintStudio={mount,cleanParts};
})();
