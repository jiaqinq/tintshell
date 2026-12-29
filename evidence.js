// Original, read-only observations are kept separate from editable illustrations.
(() => {
  'use strict';
  const tr=(zh,en)=>TintLang.en?en:zh;
  const $=s=>document.querySelector(s);
  const pictures=/*PLATES*/{};
  const id=()=>$('#preview').dataset.surfaceId;
  const stage=s=>({
    auth:tr('登录页','Sign-in'),error:tr('离线提示','Offline notice'),setup:tr('启动或设置','Startup or setup'),
    model:tr('模型选择','Model picker'),session:tr('工作区','Workspace'),blocked:tr('未取得画面','No image')
  }[s]||tr('未核实','Unverified'));
  const wording=e=>e?.[TintLang.en?'en':'zh']||tr('该页面尚无实机证据。','No live evidence for this page.');
  const title=(key,e)=>[TintFormats.profiles[key]?.name||TintInteraction.names[key],e?.version,stage(e?.stage)].filter(Boolean).join(' · ');
  const source=e=>e?.run?'https://github.com/jiaqinq/tintshell/actions/runs/'+e.run:'';
  const caption=e=>e?.crop?tr('实测局部','Cropped capture'):tr('隔离实测','Isolated test');
  function locationFor(e){
    if(!e?.file)return '';
    if(e.file==="docs/dsh-before.png")return TintInstall.samples.dsh;
    if(pictures[e.file])return pictures[e.file];
    if(document.querySelector('script[src]'))return e.file;
    if(location.protocol==='https:'||location.protocol==='http:')return './verified-'+e.hash+'.png';
    return '';
  }
  let comparison='';
  function refresh(){
    const key=id(),r=TintVerified[key];
    const layer=$('#rawView');
    if(!layer)return;
    const on=!layer.hidden;
    $('.mock').inert=on;
    $('#original').setAttribute('aria-pressed',String(on));
    $('#original').textContent=tr('实测','Actual');
    $('#original').ariaLabel=tr('查看实测','View evidence')+' · '+title(key,r);
    $('#original').title=title(key,r)+' · '+wording(r);
    $('#proofOpen').textContent=tr('实测详情','Evidence');
    if(!on||comparison!==key)comparison='';
    if(!on)return;
    $('#designView').setAttribute('aria-pressed','false');
    $('#nativeView').setAttribute('aria-pressed','false');
    $('#fitLabel').textContent=r?caption(r)+' · '+stage(r.stage):stage();
    const image=$('#rawView img'),src=comparison?(key==='dsh'?TintInstall.samples.dsh2:locationFor(r.baseline)):locationFor(r);
    const compare=$('#proofCompare');
    compare.hidden=!(r?.baseline||key==='dsh');
    compare.textContent=key==='dsh'?(comparison?tr('查看滑动前','Before drag'):tr('查看滑动后','After drag')):
      (comparison?tr('查看彩壳配色','Show theme'):tr('查看原始设置','Show default'));
    const suffix=compare.hidden?'':key==='dsh'?(comparison?tr('滑动后','After drag'):tr('滑动前','Before drag')):
      (comparison?tr('原始设置','Default'):tr('彩壳实测配色','Test theme'));
    image.onerror=()=>{image.hidden=true;$('#rawView span').textContent=tr('图片未加载，请在实测详情中查看运行记录。','Image unavailable. Open Evidence to see the run.');};
    image.hidden=!src;
    if(src&&image.getAttribute('src')!==src)image.src=src;
    image.alt=title(key,r);
    $('#rawView strong').textContent=title(key,r)+(suffix?' · '+suffix:'');
    $('#rawView span').textContent=wording(r);
    $('#proofBack').textContent=tr('返回设计稿','Back to design');
  }
  function toggle(on){
    const layer=$('#rawView');if(!layer)return;
    layer.hidden=!on;
    if(!on&&$('#original').getAttribute('aria-pressed')==='true'){
      $('#original').setAttribute('aria-pressed','false');$('#designView').click();
    }
    refresh();
  }
  function modal(){
    const panel=$('#proof'),key=id(),r=TintVerified[key],img=$('#proofImage');
    const pick=$('#proofPick');pick.value=key;
    pick.onchange=()=>display(pick.value);
    function display(k){
      const r=TintVerified[k],src=locationFor(r);
      for(const b of panel.querySelectorAll('[data-proof]'))b.setAttribute('aria-pressed','false');
      img.hidden=!src;img.onerror=()=>img.hidden=true;
      if(src)img.src=src;
      img.alt=title(k,r);
      $('#proofText').textContent=title(k,r)+' · '+wording(r);
      const a=$('#proofRun');a.hidden=!r?.run;a.href=source(r);a.textContent=tr('查看运行记录 ↗','Open run ↗');
    }
    display(key);panel.showModal();
  }
  function mount(){
    const current=$('#proofPick');
    for(const key of Object.keys(TintAudit))current.add(new Option(TintFormats.profiles[key]?.name||TintInteraction.names[key],key));
    $('#proofOpen').onclick=modal;
    for(const b of document.querySelectorAll('[data-proof]'))b.addEventListener('click',()=>{
      $('#proofImage').hidden=false;$('#proofRun').hidden=true;current.selectedIndex=-1;
    });
    const design=()=>{if(!$('#rawView').hidden){$('#rawView').hidden=true;refresh();}};
    for(const node of document.querySelectorAll('#nativeView,#designView,#scenes button,#motion,#wall,#pick,#reactionOpen,#petOpen,button[data-pane],#insertMedia,#newWall,#upload,#shuffle,#undo,#redo'))node.addEventListener('click',design,true);
    $('#original').onclick=()=>toggle($('#rawView').hidden);
    $('#proofBack').onclick=()=>toggle(false);
    $('#proofCompare').onclick=()=>{comparison=comparison?'':id();refresh();};
    $('#rawView img').onclick=()=>{modal();if(comparison){$('#proofImage').src=$('#rawView img').src;$('#proofText').textContent=$('#rawView strong').textContent+' · '+wording(TintVerified[id()]);}};
    $('.editor').addEventListener('input',()=>toggle(false));
    $('#gallery').addEventListener('click',()=>toggle(false));
    refresh();
  }
  globalThis.TintEvidence={refresh,mount,wording,title,source,toggle};
})();
