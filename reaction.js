// The portable, data-only contract for a reactive slider. No event handlers in project files.
(() => {
  'use strict';
  const styles=['orbit','pulse','prism','steps','wire','ember'];
  const art=['dusk','ink','ocean','grove','dune','city'];
  const step=(label,icon,color,wall)=>({label,icon,color,wall,portrait:null});
  function preset(en=false) {
    return {style:'orbit',value:1,steps:[
      step(en?'Low tide':'潮汐','☾','#7acbff','ocean'),
      step(en?'Canopy':'森语','✤','#62dfbb','grove'),
      step(en?'Twilight':'暮光','✦','#c6acff','dusk'),
      step(en?'Daybreak':'破晓','☀','#ffbb77','dune')
    ]};
  }
  const keys=(obj,list)=>obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).length===list.length && list.every(key=>Object.hasOwn(obj,key));
  const plain=(v,n)=>typeof v==='string' && v.trim() && v.length<=n && !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(v);
  const image=v=>typeof v==='string' && v.length<=4194304 && /^data:image\/(?:png|webp|gif|jpeg);base64,[a-z0-9+/]+={0,2}$/i.test(v);
  function clean(raw,validate=()=>{}) {
    function check(ok){if(!ok)throw Error(globalThis.TintLang?.en?'Invalid reactive slider':'联动滑块设置无效');}
    check(keys(raw,['style','value','steps']) && styles.includes(raw.style) && Number.isInteger(raw.value) &&
      Array.isArray(raw.steps) && raw.steps.length>=2 && raw.steps.length<=31 && raw.value>=0 && raw.value<raw.steps.length);
    let size=0;
    const steps=raw.steps.map(s=>{
      check(keys(s,['label','icon','color','wall','portrait']) && plain(s.label,24) && plain(s.icon,12) &&
        typeof s.color==='string' && /^#[0-9a-f]{6}$/i.test(s.color));
      if(s.wall!==null&&!art.includes(s.wall)){check(image(s.wall));size+=s.wall.length;validate(s.wall);}
      if(s.portrait!==null){check(image(s.portrait));size+=s.portrait.length;validate(s.portrait);}
      check(size<=24*1024*1024);
      return {label:s.label,icon:s.icon,color:s.color,wall:s.wall,portrait:s.portrait};
    });
    return {style:raw.style,value:raw.value,steps};
  }
  // Reused verbatim inside the DSH client module.
  function track(style,accent,p) {
    const fill='linear-gradient(90deg,'+accent+' '+p+'%, #8992ae52 '+p+'%)';
    const glow='0 0 12px '+accent+'85';
    return {accentColor:accent,borderRadius:12,height:style==='wire'?3:8,
      boxShadow:['pulse','ember'].includes(style)?glow:'none',
      background:style==='prism'?'linear-gradient(90deg,#8da6ff,#72efbf,#ffca77,'+accent+')':
        style==='steps'?'repeating-linear-gradient(90deg,transparent 0 8px,#182337 8px 11px),'+fill:
        style==='ember'?'linear-gradient(90deg,#ff8568,'+accent+' '+p+'%, #8992ae52 '+p+'%)':fill};
  }
  function animated(src){
    if(/^data:image\/gif;/i.test(src))return true;
    if(!/^data:image\/webp;/i.test(src))return false;
    try{
      const header=atob(src.slice(src.indexOf(',')+1).slice(0,32));
      return header.slice(12,16)==='VP8X'&&Boolean(header.charCodeAt(20)&2);
    }catch{return true;}
  }
  globalThis.TintReaction={styles,art,preset,clean,track,animated};
})();
