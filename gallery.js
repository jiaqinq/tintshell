(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const $$=s=>Array.from(document.querySelectorAll(s));
  const {items,artwork,snapshot}=JSON.parse($('#data').textContent);
  const works=new Map(items.map(item=>[item.slug,item]));
  const {tr,ui}=TintLang;
  const host='https://jiaqinq.github.io/tintshell/';
  const api='https://api.github.com/repos/jiaqinq/tintshell/releases/';
  const downloads='https://github.com/jiaqinq/tintshell/releases/download/gallery/';
  const online=location.protocol==='https:'||location.protocol==='http:';
  const labels=$$('[data-en]').map(el=>[el,el.textContent]);
  const pref='tintshell.language';
  let saved;
  try{saved=localStorage.getItem(pref)}catch{}
  TintLang.set([new URL(location.href).searchParams.get('lang'),saved].find(s=>['en','zh'].includes(s))||(/^zh\b/i.test(navigator.language)?'zh':'en'));
  const language=()=>'?lang='+TintLang.code;
  const designer=()=> (online?'./':host)+language();
  const name=work=>work.sample?ui(work.theme.name):work.theme.name;
  const number=value=>value==null?'—':value.toLocaleString(TintLang.code);
  const safeSlug=value=>typeof value==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)?value:'';
  const safeFile=value=>typeof value==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*--[a-f0-9]{16}\.(?:scene\.json|tint\.json)$/.test(value)?value:'';
  const hash=work=>'#theme/'+safeSlug(work.slug);
  const linkTo=value=>new URL(value,location.href).href;
  const iconPaths={
    globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3C6 9 6 15 12 21 18 15 18 9 12 3',
    plus:'M12 5v14M5 12h14',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
    moon:'M20 15a9 9 0 0 1-11-12A9.3 9.3 0 1 0 20 15Z',chevron:'M6 9l6 6 6-6',
    sort:'M7 4v16m-4-4 4 4 4-4M17 20V4m-4 4 4-4 4 4',download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
    link:'M10 14l4-4m-4 0 4-4a4 4 0 1 1 6 6l-4 4M14 14l-4 4a4 4 0 1 1-6-6l4-4',
    edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',
    close:'M6 6l12 12M6 18 18 6',refresh:'M4 10a8 8 0 0 1 14-4l2 3M20 4v5h-5M20 14a8 8 0 0 1-14 4l-2-3M4 20v-5h5'
  };
  function icon(key){
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconPaths[key]+'"/></svg>';
  }
  $$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
  const fields=['bg','surface','text','muted','accent','syntax','success','danger'];
  const colors=['背景','面板','正文','次要文字','强调','语法','新增','删除'];
  const modal=$('#viewer');
  let state=snapshot,releaseId=snapshot?.releaseId,tone='all',live=false,pending=false,timer,lastTry=0,refreshTimer;
  function el(tag,style,text){
    const node=document.createElement(tag);
    if(style)node.className=style;
    if(text!=null)node.textContent=text;
    return node;
  }
  function title(node,text){
    node.title=text;node.setAttribute('aria-label',text);
  }
  function toast(message){
    const notice=$('#toast');
    (modal.open?modal:document.body).append(notice);
    notice.hidden=false;notice.textContent=message;clearTimeout(timer);
    timer=setTimeout(()=>notice.hidden=true,2300);
  }
  async function copy(text){
    try{await navigator.clipboard.writeText(text);toast(tr('已复制','Copied'))}
    catch{window.prompt(tr('复制以下内容','Copy this text'),text)}
  }
  function preview(item,detail){
    const t=item.theme;
    if(item.sceneFile&&detail){
      const frame=el('iframe','live');
      frame.referrerPolicy='no-referrer';
      frame.title=tr('完整主题在线预览 · ','Live preview · ')+name(item);
      frame.src=designer()+'&view=scene'+hash(item);
      return frame;
    }
    const photo=el(detail?'div':'a','art');
    if(!detail){photo.href=linkTo(hash(item));title(photo,tr('查看 ','View ')+name(item));}
    for(const key of fields)photo.style.setProperty('--'+(key==='muted'?'mutedTheme':key),t[key]);
    photo.style.backgroundImage=artwork[t.id]?'url("'+artwork[t.id]+'")':'linear-gradient(140deg,var(--surface),var(--accent) 80%,var(--syntax))';
    if(item.sceneFile){
      const poster=artwork['cover-'+item.slug];
      if(poster)photo.style.backgroundImage='url("'+poster+'")';
      photo.classList.add('sceneCard');
      title(photo,tr('在线预览 · ','Live preview · ')+name(item));
      photo.append(el('span','flag',tr('完整主题','Full theme')),el('span','play','▶  '+tr('在线预览','Live preview')));
      const summary=item.sceneSummary;
      photo.append(el('span','pieces',summary.steps?tr('滑动换装 · '+summary.steps+' 档','Reactive slider · '+summary.steps+' steps'):tr(summary.stickers+' 个元素 · '+summary.parts+' 项组件样式',summary.stickers+' layers · '+summary.parts+' styled parts')));
      return photo;
    }
    const mock=el('div','mock');mock.setAttribute('aria-hidden','true');
    const head=el('div','mockHead');head.append(el('i'),el('i'),el('i'),el('span','','theme.ts'));
    const code=el('div','code');
    code.append(el('b','','const'),document.createTextNode(' palette = {\n  accent: '),el('em','','"'+t.accent+'"'),
      document.createTextNode(',\n  syntax: '),el('em','','"'+t.syntax+'"'),document.createTextNode('\n};\n'),
      el('s','','✓'),document.createTextNode(' '+tr('配色已就绪','Palette ready')));
    mock.append(head,code);
    mock.style.backgroundColor='color-mix(in srgb, '+t.bg+' '+t.opacity+'%, transparent)';
    photo.append(mock);
    return photo;
  }
  function card(item,detail=false){
    const t=item.theme;
    const box=el('article',detail?'detail':'card');
    box.dataset.slug=item.slug;
    const info=el('div','info'),line=el('div','line'),caption=el('h2');
    if(detail){caption.id='workTitle';caption.textContent=name(item);}
    else {
      const open=el('a','',name(item));open.href=linkTo(hash(item));caption.append(open);
    }
    const dots=el('div','dots');
    for(const key of ['bg','accent','syntax','success','danger']){
      const dot=el('i');dot.style.background=t[key];dots.append(dot);
    }
    line.append(caption,dots);
    const by=el('div','by');
    by.append(el('span','author',item.author));
    if(item.sample)by.append(el('span','tag',tr('团队示例','Team sample')));
    const parent=works.get(item.remixOf);
    if(parent){
      const source=el('span','source',tr('改编自 ','Remix of '));
      const link=el('a','',name(parent));link.href=linkTo(hash(parent));source.append(link);by.append(source);
    }
    info.append(line,by);
    if(detail){
      if(item.sceneFile){
        const summary=item.sceneSummary;
        if(summary.steps)info.append(el('p','summary',tr('拖动换装滑块，体验 '+summary.steps+' 种外观。','Drag the visual slider to explore '+summary.steps+' looks.')));
        info.append(el('p','summary',tr('完整主题 · '+summary.stickers+' 个元素 · '+summary.parts+' 项组件样式 · 下载 .scene.json 可继续编辑','Full theme · '+summary.stickers+' layers · '+summary.parts+' styled parts · Editable .scene.json')));
      }
      const tiles=el('div','swatches');
      fields.forEach((key,i)=>{
        const tile=el('button'),swatch=el('i');swatch.style.background=t[key];
        tile.append(swatch,el('span','',ui(colors[i])),el('code','',t[key]));
        title(tile,tr('复制 ','Copy ')+t[key]);
        tile.onclick=()=>copy(t[key]);tiles.append(tile);
      });
      info.append(tiles);
    }
    const actions=el('div','actions');
    const remix=el('a','try');remix.href=linkTo(designer()+hash(item));
    remix.innerHTML=icon('edit')+tr('打开改编','Remix');
    const dl=el('a','dl');dl.rel='noreferrer';
    dl.innerHTML=icon('download')+tr('下载','Download')+'<strong></strong>';
    const share=el('button');share.innerHTML=icon('link');
    title(share,tr('复制作品链接','Copy theme link'));
    share.onclick=()=>copy(host+'gallery.html'+language()+hash(item));
    actions.append(remix,dl,share);info.append(actions);box.append(preview(item,detail),info);
    return box;
  }
  function statsFor(item){return state?.counts?.[item.slug];}
  function numbers(){
    for(const link of $$('.dl')){
      const item=works.get(link.closest('[data-slug]').dataset.slug);
      const stats=statsFor(item);
      const count=stats?.count;
      link.querySelector('strong').textContent=number(count);
      const label=count==null?tr('暂无下载统计','Downloads unavailable'):tr('下载 '+number(count)+' 次',number(count)+' downloads');
      title(link,(item.sceneFile?tr('下载完整主题 .scene.json','Download full theme .scene.json'):tr('下载配色文件','Download palette'))+' · '+label);
      const filename=safeFile(item.filename);
      if(stats?.available&&filename){
        link.href=linkTo(downloads+filename);link.removeAttribute('download');
      }else{
        // The gallery remains usable if GitHub is unavailable or the file is still being published.
        const local=safeFile(item.sceneFile);
        link.href=local?'./'+local:'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({format:'tintshell-v1',theme:item.theme},null,2)+'\n');
        link.download=filename||item.filename;
        title(link,tr('保存本地副本，不计入下载次数','Save local copy (uncounted)')+' · '+label);
      }
    }
    const stamp=state?new Date(state.asOfUTC).toLocaleString(TintLang.code,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'';
    $('#status').textContent=pending?tr('正在更新下载统计…','Checking downloads…'):
      state?(live?tr('下载统计已更新 · ','Downloads checked · '):tr('下载统计快照 · ','Saved counts · '))+stamp:
      tr('下载统计暂不可用','Download counts unavailable');
    title($('#refresh'),tr('刷新下载次数','Refresh download counts'));
  }
  function draw(){
    const q=$('#search').value.trim().toLocaleLowerCase(),kind=$('#kind').value;
    const list=items.filter(i=>(tone==='all'||(tone==='dark')===i.dark)&&
      (kind==='all'||(kind==='full'||kind==='palette'?(kind==='full')===!!i.sceneFile:(kind==='remix')===!!i.remixOf))&&
      [i.theme.name,name(i),i.author,i.slug].some(x=>x.toLocaleLowerCase().includes(q)));
    const picks=['orbit-walk','aurora-station','mosslight','wisteria-dusk','desert-letter','neon-orchid','tidal-sunrise','tidal-night'];
    if($('#order').value==='name')list.sort((a,b)=>name(a).localeCompare(name(b),TintLang.code));
    else if($('#order').value==='popular')list.sort((a,b)=>(statsFor(b)?.count??-1)-(statsFor(a)?.count??-1));
    else list.sort((a,b)=>Number(!!b.sceneFile)-Number(!!a.sceneFile)||picks.indexOf(a.slug)-picks.indexOf(b.slug));
    $('#grid').replaceChildren(...list.map(i=>card(i)));
    $('#empty').hidden=!!list.length;
    $('#total').textContent=items.length;
    $$('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tone===tone));
    numbers();
  }
  function showHash(){
    const key=location.hash.startsWith('#theme/')?location.hash.slice(7):'';
    const item=works.get(key);
    if(!item){
      if(modal.open)modal.close();
      if(key)toast(tr('该作品未收录或已下架','Theme not found'));
      return;
    }
    modal.classList.toggle('fullTheme',!!item.sceneFile);
    $('#feature').replaceChildren(card(item,true));
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;numbers();
  }
  function translate(){
    document.documentElement.lang=tr('zh-CN','en');
    const pageTitle=tr('社区展厅 · 彩壳 TintShell','Theme gallery · TintShell');
    const description=tr('浏览彩壳 TintShell 社区展厅的编程助手主题与配色，在线预览完整主题并打开设计器改编。','Browse community themes and palettes for coding agents in TintShell, preview full themes, and remix them in the designer.');
    document.title=pageTitle;
    $('#ogTitle').content=$('#twitterTitle').content=pageTitle;
    $('#metaDescription').content=$('#ogDescription').content=$('#twitterDescription').content=description;
    for(const [node,zh] of labels)node.textContent=tr(zh,node.dataset.en);
    $('#language span').textContent=tr('EN','中文');
    title($('#language'),tr('Switch to English','切换至简体中文'));
    $('#search').placeholder=tr('搜索作品或作者','Search themes or creators');
    $('#search').setAttribute('aria-label',$('#search').placeholder);
    title($('#kind'),tr('作品类型','Work type'));title($('#order'),tr('排序','Sort'));
    title($('#close'),tr('关闭','Close'));title($('.brand'),tr('打开设计器','Open designer'));
    $$('.designer').forEach(a=>a.href=designer());
    $('.active').href=language();
    $('#submit').href=designer()+'#submit';
    draw();showHash();
  }
  $('#language').onclick=()=>{
    TintLang.set(tr('en','zh'));
    try{localStorage.setItem(pref,TintLang.code)}catch{}
    try{const url=new URL(location.href);url.searchParams.set('lang',TintLang.code);history.replaceState(history.state,'',url)}catch{}
    translate();
  };
  $('#search').oninput=draw;$('#order').onchange=$('#kind').onchange=draw;
  $$('[data-tone]').forEach(b=>b.onclick=()=>{tone=b.dataset.tone;draw()});
  $('#reset').onclick=()=>{tone='all';$('#search').value='';$('#kind').value='all';draw()};
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!modal.open&&e.target!==$('#search')){e.preventDefault();$('#search').focus();}
  });
  window.addEventListener('hashchange',showHash);
  modal.onclose=()=>{if(!modal.open)$('#feature').replaceChildren();};
  modal.oncancel=e=>{e.preventDefault();$('#close').click()};
  modal.onclick=e=>{if(e.target===modal)$('#close').click()};
  $('#close').onclick=()=>{history.replaceState(null,'',location.pathname+location.search);modal.close();};
  async function refresh(manual=false){
    if(!online||document.hidden||pending)return;
    const wait=(manual?15000:120000)-(Date.now()-lastTry);
    if(wait>0){
      if(manual)toast(tr('刚刚已查询，请稍后重试','Just checked. Try again shortly.'));
      else {clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,wait);}
      return;
    }
    lastTry=Date.now();pending=true;numbers();
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    let interval=120000;
    try{
      if(!releaseId){
        const res=await fetch(api+'tags/gallery',{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
        if(!res.ok)throw Error();
        const release=await res.json();
        if(!Number.isSafeInteger(release.id)||release.id<=0)throw Error();
        releaseId=release.id;
      }
      const assets=await TintCounts.fetchAll(api+releaseId+'/assets',fetch,controller.signal);
      state={counts:TintCounts.summary(assets,items),asOfUTC:new Date().toISOString()};
      live=true;
      interval*=1+Math.floor(assets.length/100);
    }catch{
      live=false;interval=300000;
      if(manual)toast(tr('GitHub 暂时无法更新，已保留原有统计','GitHub unavailable. Kept the last counts.'));
    }finally{
      pending=false;clearTimeout(timeout);clearTimeout(refreshTimer);
      if($('#order').value==='popular'&&!$('#grid').contains(document.activeElement))draw();
      else numbers();
      refreshTimer=setTimeout(refresh,interval);
    }
  }
  $('#refresh').onclick=()=>refresh(true);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  translate();refresh();
})();
