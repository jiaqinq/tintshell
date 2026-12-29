// DeepSeek Harness web bundle. Only the fixed function below is executable.
(() => {
  'use strict';
  function client(data,track,animated) {
    const name='conversation.input.dock';
    window.__ModuleLoader__.load({id:'tintshell-dsh',factory(require) {
      const React=require('react'),h=React.createElement;
      const {theme,slider,wall,poster,stickers,art,parts}=data;
      let portal;
      try{portal=require('react-dom').createPortal;}catch{}
      const overlay=element=>portal?portal(element,document.body):element;
      const en=!/^zh/i.test(document.documentElement.lang||navigator.language||'en');
      function Dock(){
        const [value,setValue]=React.useState(slider.value);
        const [playing,setPlaying]=React.useState(()=>data.motion&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        const s=slider.steps[value],max=slider.steps.length-1;
        const portrait=s.portrait,accent=s.color;
        const bg=art[s.wall]||s.wall||wall;
        const still=(src,alt)=>playing?src:alt||(!animated(src)?src:null);
        const picture=still(bg,!s.wall?poster:null);
        const t=parts.footer||{},p=parts.slider||{},l=parts.effortLabel||{};
        const border='1px solid '+accent+'88';
        const bar={display:'flex',gap:12,padding:t.padding??10,alignItems:'center',border,
          borderRadius:t.radius??16,overflow:'hidden',position:'relative',isolation:'isolate',color:theme.text,
          background:t.background||theme.bg,margin:'4px 0',minWidth:0};
        const backdrop={position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',pointerEvents:'none'};
        const move={float:'ts-float',rotate:'ts-turn',swing:'ts-swing',pulse:'ts-pulse'};
        const images=stickers.map((item,i)=>{
          const cover=item.cover,txt=item.kind==='text',video=item.kind==='video'&&playing;
          const css=cover?backdrop:{position:'absolute',left:item.x+'%',top:item.y+'%',width:txt?'auto':item.size+'%',
            fontSize:item.size+'vw',color:item.ink,transform:'translate(-50%,-50%) rotate('+item.angle+'deg) scale('+(item.flipX?-1:1)+','+(item.flipY?-1:1)+')'};
          const src=txt?null:still(item.value,item.poster);
          if(!txt&&!src)return null;
          const style={...css,opacity:item.opacity/100,animation:playing&&move[item.fx]?move[item.fx]+' 4s linear infinite':undefined};
          return txt?h('span',{key:i,style},item.value):video?h('video',{key:i,style,src,muted:true,autoPlay:true,loop:true,playsInline:true}):h('img',{key:i,style,src,alt:''});
        });
        const face=still(portrait);
        return h('div',{'data-tintshell-dock':'',style:{width:'100%',minWidth:0}},
          h('style',null,'@keyframes ts-float{50%{translate:0 -12px}}@keyframes ts-turn{to{rotate:360deg}}@keyframes ts-swing{50%{rotate:12deg}}@keyframes ts-pulse{50%{scale:1.12}}[data-tintshell-dock] input[type=range]{appearance:none;margin:0;cursor:pointer}[data-tintshell-dock] input::-webkit-slider-thumb{appearance:none;width:var(--ts-size);height:var(--ts-size);background:var(--ts-thumb);border:2px solid white;border-radius:50%}'),
          overlay(h('div',{'aria-hidden':true,'data-tintshell-media':'',style:{...backdrop,position:'fixed',overflow:'hidden',opacity:.19,zIndex:1}},
            picture&&h('img',{src:picture,alt:'',style:backdrop}),...images)),
          h('div',{style:bar},
            picture&&h('img',{src:picture,alt:'',style:{...backdrop,opacity:.34,zIndex:-1}}),
            h('span',{style:{fontSize:26,color:accent,width:38,height:38,display:'grid',placeItems:'center'}},
              face?h('img',{src:face,alt:'',style:{width:38,height:38,objectFit:'contain'}}):s.icon),
            h('strong',{style:{fontSize:l.fontSize||14,color:l.color||accent,overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis',maxWidth:'28%'}},s.label),
            h('input',{type:'range','aria-label':en?'Visual theme':'切换外观','aria-valuetext':s.label,min:0,max,step:1,value,
              onChange:e=>setValue(Number(e.currentTarget.value)),style:{...track(slider.style,accent,100*value/max),flex:1,width:0,minWidth:40,
                '--ts-thumb':p.thumb||accent,'--ts-size':(p.thumbSize||17)+'px',...(p.trackSize?{height:p.trackSize}:{})}}),
            h('small',null,(value+1)+' / '+(max+1)),
            h('button',{type:'button','aria-pressed':playing,'aria-label':en?'Media motion':'动态素材',
              style:{color:theme.text,background:theme.surface,border,borderRadius:10,padding:'4px 9px',cursor:'pointer'},
              onClick:()=>setPlaying(v=>!v)},playing?'Ⅱ':'▷')));
      }
      return {inject:['slots'],apply(ctx){
        ctx.slots.inject(name,()=>ctx.slots.register({name,id:'tintshell-dsh'},Dock));
      }};
    }});
  }
  function build(doc){
    const theme=TintPalette.normalize(doc.theme);
    const slider=TintReaction.clean(doc.reaction??TintReaction.preset(globalThis.TintLang?.en));
    if(!doc.reaction)for(const s of slider.steps)s.wall=null;
    const stickers=TintStickers.normalize(doc.stickers||[]);
    const art={};
    for(const key of TintReaction.art){
      if(!slider.steps.some(s=>s.wall===key)&&key!==theme.id)continue;
      const src=TintPalette.art[key];
      if(/^data:image\/svg\+xml;base64,[a-z0-9+/]+=*$/i.test(src))art[key]=src;
    }
    const wall=doc.shown===false?null:doc.wall||art[theme.id]||null;
    if(doc.wall&&!TintStickers.isImage(doc.wall)||doc.wallPoster&&!TintStickers.isImage(doc.wallPoster))throw Error('Invalid wallpaper');
    const data={theme,slider,wall,poster:wall&&doc.wallPoster||null,motion:doc.motion===true,stickers,art,parts:TintStudio.cleanParts(doc.parts||{})};
    // Passing a JSON string to JSON.parse keeps user data outside executable syntax.
    const payload=JSON.stringify(JSON.stringify(data)).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
    const manifest={name:'tintshell-dsh',version:'1.0.0',private:true,type:'module',main:'index.js',
      exports:{'.':'./index.js','./client':'./client.js'},dsh:{bundle:{patch:'./cordis.patch.yml'},client:{platform:'web'}}};
    const files={'package.json':JSON.stringify(manifest,null,2)+'\n','index.js':'export function apply() {}\n',
      'cordis.patch.yml':'- insert:\n    - id: tintshell-dsh\n      name: tintshell-dsh\n',
      'client.js':'('+client.toString()+')(JSON.parse('+payload+'),'+TintReaction.track.toString()+','+TintReaction.animated.toString()+');\n',
      'README.md':'# TintShell · DeepSeek Harness\n\n解压至独立目录。审阅代码后在 Web 插件管理中添加此目录的绝对路径。移除 tintshell-dsh 即可撤销。滑块只改外观，包含原始媒体，分享前请检查隐私。\n\nExtract to a separate directory. Review the code, then add the absolute folder path in the Web plugin manager. Remove tintshell-dsh to undo. The slider only changes visuals. Check original media before sharing.\n'};
    return {filename:'tintshell-dsh.zip',mime:'application/zip',content:TintZip.pack(files)};
  }
  globalThis.TintDSH={build};
})();
