// Optional, executable extension. The color-only VSIX has a separate builder and ID.
// The generated program and HTML are constants. All project data stays in a JSON file.
(() => {
  'use strict';
  const command='tintshell.openLiveChat';
  const pkg={
    name:'live-chat',publisher:'tintshell-local',version:'1.0.0',displayName:'TintShell Live Chat',
    description:'A themed chat panel using GitHub Copilot models in VS Code.',
    engines:{vscode:'^1.90.0'},categories:['Other'],extensionKind:['ui'],
    main:'./extension.js',activationEvents:['onCommand:'+command],
    contributes:{commands:[{command,title:'Open Live Chat',category:'TintShell'}]}
  };
  const types='<?xml version="1.0" encoding="UTF-8"?>\n'+
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="json" ContentType="application/json"/><Default Extension="js" ContentType="application/javascript"/>'+
    '<Default Extension="vsixmanifest" ContentType="text/xml"/></Types>\n';
  const manifest='<?xml version="1.0" encoding="UTF-8"?>\n'+
    '<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">'+
    '<Metadata><Identity Language="en-US" Id="'+pkg.name+'" Version="'+pkg.version+'" Publisher="'+pkg.publisher+'"/>'+
    '<DisplayName>'+pkg.displayName+'</DisplayName><Description xml:space="preserve">'+pkg.description+'</Description>'+
    '<Tags>chat</Tags><Categories>Other</Categories><GalleryFlags/><Properties>'+
    '<Property Id="Microsoft.VisualStudio.Code.Engine" Value="'+pkg.engines.vscode+'"/>'+
    '<Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/></Properties></Metadata>'+
    '<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation><Dependencies/>'+
    '<Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets>'+
    '</PackageManifest>\n';

  function appearance(doc){
    const invalid=()=>{throw Error(globalThis.TintLang?.en?'Invalid full project for Live Chat':'请提供有效的完整作品以生成动态聊天面板');};
    if(doc?.format!=='tintshell-scene-v1')invalid();
    const theme=TintPalette.normalize(doc.theme);
    let wall=null,wallPoster=null;
    if(doc.shown!==false){
      if(doc.wall!=null){
        if(!TintStickers.isImage(doc.wall))invalid();
        if(doc.wallPoster!=null&&!TintStickers.isImage(doc.wallPoster))invalid();
        wall=doc.wall;
        wallPoster=doc.wallPoster||null;
      }else{
        const art=TintPalette.art[theme.id];
        // Only project-owned, inlined artwork may use an SVG. Never follow paths or URLs.
        if(typeof art==='string'&&/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+={0,2}$/.test(art))wall=art;
      }
    }
    const stickers=TintStickers.normalize(doc.stickers??[]).filter(s=>!s.cover||doc.shown!==false);
    const raw=TintStudio.cleanParts(doc.parts);
    const parts={};
    const roles=new Set(['frame','bar','title','body','ask','answer','input','send','toolbar','footer','status','error','modelButton','modelRow','modelActive']);
    for(const key of roles)if(Object.hasOwn(raw,key))parts[key]=raw[key];
    // Map individually picked nodes only to their declared role in this scene.
    const prefix=doc.target+':'+doc.scene+':';
    for(const [key,role] of Object.entries(doc.bindings||{})){
      if(key.startsWith(prefix)&&roles.has(role)&&Object.hasOwn(raw,key))parts[role]={...parts[role],...raw[key]};
    }
    const json=JSON.stringify({theme,wall,wallPoster,stickers,parts,motion:doc.motion===true});
    if(new TextEncoder().encode(json).length>40*1024*1024)invalid();
    return json;
  }

  // This function runs in VS Code's extension host only, never in the designer.
  function activate(context){
    const vscode=require('vscode');
    const appearance=require('./appearance.json');
    const zh=/^zh\b/i.test(vscode.env.language);
    let panel;
    context.subscriptions.push(vscode.commands.registerCommand('tintshell.openLiveChat',()=>{
      if(panel){panel.reveal();return;}
      const view=vscode.window.createWebviewPanel('tintshell.liveChat','TintShell Live Chat',vscode.ViewColumn.Active,{
        enableScripts:true,enableForms:false,enableCommandUris:false,localResourceRoots:[],retainContextWhenHidden:true
      });
      panel=view;
      const web=view.webview;
      let closed=false,active=null,ready=false;
      const post=message=>{if(!closed)void Promise.resolve(web.postMessage(message)).catch(()=>{});};
      const events=web.onDidReceiveMessage(async msg=>{
        if(closed||!msg||typeof msg!=='object'||Array.isArray(msg))return;
        if(msg.type==='ready'&&!ready){
          ready=true;
          post({type:'init',appearance,zh});
          return;
        }
        if(msg.type==='stop'){active?.cancel();return;}
        if(!ready||active||msg.type!=='send'||typeof msg.text!=='string'||msg.text.length>32000||
           !msg.text.trim()||typeof msg.model!=='string'||msg.model.length>512)return;
        const source=new vscode.CancellationTokenSource(),token=source.token;
        active=source;
        const stopped=()=>closed||token.isCancellationRequested;
        let failure='failed';
        try{
          if(typeof vscode.lm?.selectChatModels!=='function'){failure='missing';return;}
          const models=await vscode.lm.selectChatModels({vendor:'copilot'});
          if(stopped())return;
          const choices=models.filter(m=>m.vendor==='copilot'&&typeof m.id==='string'&&m.id&&m.id.length<=512)
            .map(m=>({label:m.name||m.id,description:m.id,model:m}));
          if(!choices.length){failure='missing';return;}
          post({type:'models',items:choices.map(c=>({id:c.model.id,name:c.label}))});
          let choice=choices.find(c=>c.model.id===msg.model);
          if(!choice){
            choice=await vscode.window.showQuickPick(choices,{
              title:zh?'将当前消息发送给哪个 Copilot 模型？':'Which Copilot model should receive this message?',
              placeHolder:zh?'选择后立即发送，按 Esc 取消':'Select to send now, or press Esc to cancel'
            },token);
          }
          if(!choice||stopped()){failure='cancelled';return;}
          const model=choice.model;
          post({type:'sending',model:model.id,name:choice.label});
          // Never forward the scene, transcript, workspace, or tools.
          const response=await model.sendRequest([vscode.LanguageModelChatMessage.User(msg.text)],{},token);
          if(stopped())return;
          let empty=true;
          for await(const chunk of response.text){
            if(stopped())return;
            if(typeof chunk==='string'&&chunk){
              empty=false;
              post({type:'delta',text:chunk});
            }
          }
          failure=empty?'empty':'';
        }catch(err){
          // Provider messages can contain request details. Return only a known error key.
          const codes={NoPermissions:'denied',Blocked:'blocked',NotFound:'missing'};
          failure=Object.hasOwn(codes,err?.code)?codes[err.code]:'failed';
        }finally{
          const reason=stopped()?'cancelled':failure;
          active=null;source.dispose();
          post({type:'done',reason});
        }
      });
      view.onDidDispose(()=>{
        closed=true;active?.cancel();events.dispose();panel=undefined;
      });
      context.subscriptions.push(view);
      web.html=markup(require('node:crypto').randomBytes(24).toString('base64'));
    }));
  }

  function markup(nonce){
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; img-src data:; media-src data:; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TintShell Live Chat</title>
<style nonce="${nonce}">
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;padding:clamp(10px,4vmin,44px);height:100vh;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;overflow:hidden;
 background:var(--bg);color:var(--text);font:15px/1.55 var(--vscode-font-family,system-ui,sans-serif)}
body:not(.ready){visibility:hidden}
#decor,#front{position:fixed;inset:0;pointer-events:none;user-select:none;overflow:hidden}
#front{position:absolute;z-index:3}
.layer{position:absolute;display:grid;place-items:center;line-height:1.15}
.layer>*{display:block;width:100%}
.wall,.wall>*{inset:0;width:100%;height:100%;object-fit:cover}
.layer span{white-space:pre-wrap;max-width:94vw;overflow-wrap:anywhere}
[data-fx=float]{animation:float 2.8s ease-in-out infinite alternate}
[data-fx=swing]{animation:swing 1.8s ease-in-out infinite alternate}
[data-fx=pulse]{animation:pulse 2s ease-in-out infinite alternate}
[data-fx=rotate]{animation:spin 9s linear infinite}
@keyframes float{from{transform:translateY(-6%)}to{transform:translateY(6%)}}
@keyframes swing{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}
@keyframes pulse{from{transform:scale(.9)}to{transform:scale(1.06)}}
@keyframes spin{to{transform:rotate(360deg)}}
main{display:flex;flex-direction:column;width:min(850px,100%);height:100%;min-height:0;min-width:0;
 position:relative;overflow:hidden;border-radius:22px;border:1px solid var(--edge);box-shadow:0 16px 70px #0004}
header,.controls,.actions{display:flex;align-items:center;gap:10px}
header{padding:14px 20px;border-bottom:1px solid var(--edge);position:relative;z-index:5}
#title,#brand{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#title{flex:1;min-width:0;font-weight:600;font-size:14px}
#brand{color:var(--accent);font-size:15px;font-weight:700}
#feed{position:relative;flex:1;min-height:0;overflow:auto;padding:clamp(12px,3vw,30px);scrollbar-width:thin}
#intro{min-height:100%;display:grid;place-content:center;justify-items:center;text-align:center;padding:20px}
#mark{font-size:42px;color:var(--accent);line-height:1.4}
h1{margin:.25em 0;font-size:clamp(20px,4vw,30px);font-weight:600;letter-spacing:-.025em}
#hint,#status,#notice{color:var(--muted);font-size:13px}
#notice{padding-top:8px;text-align:center;font-size:12px}
#status{margin:0 4px 8px;overflow-wrap:anywhere}
#status:empty{display:none}
#status.error,#warning{color:var(--danger)}
#warning{font-size:12px}
p{margin:0}
.msg{line-height:1.62;white-space:pre-wrap;overflow-wrap:anywhere;padding:14px 17px;border-radius:16px;
 margin:0 0 14px;border:1px solid transparent;max-width:94%;width:fit-content}
.ask{margin-left:auto;background:var(--surface);border-color:var(--edge);border-bottom-right-radius:4px}
.answer{padding-left:0}
.who{font-weight:600;font-size:12px;color:var(--accent)}
footer{padding:12px 20px 16px;position:relative;z-index:5}
#composer{background:var(--surface);border:1px solid var(--edge);border-radius:17px;padding:12px 14px}
#composer:focus-within{outline:1px solid var(--accent)}
select,textarea,button{font:inherit;color:inherit;border:0;background:none}
button,select{border:1px solid var(--edge);cursor:pointer;border-radius:10px;padding:6px 10px;font-size:13px}
button:hover,select:hover{border-color:var(--accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
button:disabled,select:disabled{cursor:default;opacity:.65}
#motion[aria-pressed=true]{color:var(--accent)}
textarea{display:block;resize:none;width:100%;min-height:48px;max-height:18vh;outline:0;padding:2px 2px 8px;line-height:1.5}
textarea::placeholder{color:inherit;opacity:.75}
.actions{justify-content:space-between}
select{min-width:0;max-width:72%;text-overflow:ellipsis}
option{background:var(--surface);color:var(--text)}
#send{background:var(--accent);color:var(--bg);font-weight:600;padding:7px 16px;white-space:nowrap}
@media(max-width:520px){
 body{padding:6px}header,footer,#feed{padding:10px}header,.controls,.actions{gap:5px}
 #brand{display:none}#composer{padding:8px}button,select{padding:5px}#send{padding:6px 10px}
}
</style></head>
<body>
<div id="decor" aria-hidden="true"></div>
<main id="frame">
<div id="front" aria-hidden="true"></div>
<header id="bar"><span id="brand">✦ TintShell</span><div id="title"></div>
<div id="toolbar" class="controls"><button id="motion"></button><button id="clear"></button></div></header>
<section id="feed" role="log" aria-live="polite" tabindex="0">
<div id="intro"><span id="mark" aria-hidden="true">✦</span><h1 id="heading"></h1><p id="hint"></p></div></section>
<footer id="footer">
<p id="warning" role="status"></p><p id="status" role="status"></p>
<div id="composer">
<textarea id="input" rows="2" maxlength="32000" spellcheck="false" autocomplete="off"></textarea>
<div class="actions"><select id="model"></select><button id="send"></button></div>
</div>
<p id="notice"></p>
</footer>
</main>
<script nonce="${nonce}">(${client.toString()})();</script>
</body></html>`;
  }

  // Runs inside the webview. Project strings and model output are never parsed as markup.
  function client(){
    'use strict';
    const host=acquireVsCodeApi();
    const el=id=>document.getElementById(id);
    const input=el('input'),model=el('model'),send=el('send'),feed=el('feed');
    let data,zh,moving,busy=false,question,reply;
    const tr=(cn,en)=>zh?cn:en;
    // Appearance data is validated before packaging, and checked again here so
    // only embedded image/video data URLs can reach media elements.
    function mediaUrl(value,type){
      if(typeof value!=='string'||value.length>16*1024*1024+64)return '';
      const allowed=type==='video'?/^video\/(?:mp4|webm);base64,/:/^image\/(?:png|jpeg|gif|webp);base64,/;
      if(!/^data:(?:image\/(?:png|jpeg|gif|webp)|video\/(?:mp4|webm));base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return '';
      try{
        const url=new URL(value);
        return url.protocol==='data:'&&allowed.test(url.pathname)?url.href:'';
      }catch{return '';}
    }
    function paint(node,role,base){
      const p=data.parts[role];
      if(!p)return;
      const s=node.style;
      if(p.color)s.color=p.color;
      if(p.background||p.backgroundAlpha!=null){
        s.backgroundColor=(p.background||base)+Math.round((p.backgroundAlpha??100)*255/100).toString(16).padStart(2,'0');
      }
      if(p.line||p.borderWidth!=null||p.borderColor){
        s.border=(p.borderWidth??1)+'px '+(p.line||'solid')+' '+(p.borderColor||data.theme.accent);
      }
      for(const [key,css] of Object.entries({radius:'borderRadius',fontSize:'fontSize',spacing:'letterSpacing',padding:'padding'})){
        if(p[key]!=null)s[css]=p[key]+'px';
      }
      if(p.weight!=null)s.fontWeight=String(p.weight);
      if(p.font)s.fontFamily={sans:'system-ui,sans-serif',mono:'ui-monospace,Consolas,monospace',serif:'Georgia,SimSun,serif',kai:'KaiTi,STKaiti,cursive'}[p.font];
      if(p.opacity!=null)s.opacity=String(p.opacity/100);
      if(p.shadow!=null)s.boxShadow='0 '+p.shadow/3+'px '+p.shadow+'px '+(p.shadowColor||'#0005');
      if(p.glass!=null)s.backdropFilter='blur('+p.glass+'px)';
    }
    function scenery(){
      el('motion').setAttribute('aria-pressed',String(moving));
      el('warning').textContent='';
      for(const id of ['decor','front']){
        el(id).querySelectorAll('video').forEach(v=>v.pause());
        el(id).replaceChildren();
      }
      const layers=data.stickers.slice();
      if(data.wall)layers.unshift({kind:'image',value:data.wall,poster:data.wallPoster,cover:true,opacity:100,fx:'none'});
      for(const item of layers){
        const wrap=document.createElement('div'),s=wrap.style;
        wrap.className=item.cover?'layer wall':'layer';
        s.opacity=String(item.opacity/100);
        if(!item.cover){
          s.left=item.x+'%';s.top=item.y+'%';
          s.transform='translate(-50%,-50%) rotate('+item.angle+'deg)';
          if(item.kind==='text'){s.fontSize=item.size+'vw';s.color=item.ink;}
          else s.width=item.size+'vw';
        }
        const video=item.kind==='video'&&moving;
        const media=document.createElement(item.kind==='text'?'span':video?'video':'img');
        media.style.scale=(item.flipX?'-1':'1')+' '+(item.flipY?'-1':'1');
        media.dataset.fx=moving?item.fx:'none';
        wrap.append(media);
        el(item.cover||item.behind?'decor':'front').append(wrap);
        if(item.kind==='text'){media.textContent=item.value;continue;}
        const fallback=()=>{
          if(!media.isConnected)return;
          const posterUrl=mediaUrl(item.poster,'image');
          if(posterUrl){
            const poster=document.createElement('img');
            poster.alt='';poster.src=posterUrl;poster.style.scale=media.style.scale;
            media.replaceWith(poster);
          }else media.remove();
          el('warning').textContent=tr('视频无法播放，已显示封面。','Video unavailable. Showing the poster.');
        };
        if(video){
          const videoUrl=mediaUrl(item.value,'video');
          if(!videoUrl){fallback();continue;}
          media.muted=true;media.defaultMuted=true;media.playsInline=true;media.loop=true;media.autoplay=true;
          media.poster=mediaUrl(item.poster,'image');media.onerror=fallback;media.src=videoUrl;
          media.play().catch(fallback);
        }else{
          const imageUrl=mediaUrl(item.value,'image'),posterUrl=mediaUrl(item.poster,'image');
          media.alt='';
          if(moving&&imageUrl)media.src=imageUrl;
          else if(posterUrl)media.src=posterUrl;
          else if(imageUrl&&/^data:image\/(?:gif|webp|png);/i.test(imageUrl)){
            // Old scenes may have no poster. Freeze a frame locally on pause.
            const image=new Image();
            image.onload=()=>{
              if(!media.isConnected)return;
              const canvas=document.createElement('canvas');
              const scale=Math.min(1,1920/Math.max(image.width,image.height));
              canvas.width=Math.max(1,Math.round(image.width*scale));
              canvas.height=Math.max(1,Math.round(image.height*scale));
              canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
              media.src=canvas.toDataURL();
            };
            image.src=imageUrl;
          }else if(imageUrl)media.src=imageUrl;
        }
      }
    }
    function lock(working){
      busy=working;
      model.disabled=input.readOnly=el('clear').disabled=working;
      send.textContent=working?tr('停止','Stop'):tr('发送 ↑','Send ↑');
    }
    function status(text,error=false){
      const node=el('status');
      node.classList.toggle('error',error);
      node.textContent=text;
      node.removeAttribute('style');
      paint(node,error?'error':'status',data.theme.bg);
    }
    function setup(msg){
      data=msg.appearance;zh=msg.zh;
      document.documentElement.lang=zh?'zh-CN':'en';
      const t=data.theme;
      for(const key of ['bg','surface','text','accent','muted','danger'])document.body.style.setProperty('--'+key,t[key]);
      document.body.style.setProperty('--edge',t.muted+'46');
      el('frame').style.backgroundColor=t.bg+Math.round(t.opacity*255/100).toString(16).padStart(2,'0');
      for(const [id,role] of Object.entries({frame:'frame',bar:'bar',title:'title',feed:'body',toolbar:'toolbar',composer:'input',footer:'footer',send:'send'})){
        paint(el(id),role,id==='composer'?t.surface:id==='send'?t.accent:t.bg);
      }
      el('title').textContent=t.name;
      el('heading').textContent=tr('与 Copilot 对话','Chat with Copilot');
      el('hint').textContent=tr('首次发送时，在 VS Code 中选择模型。','Choose a model in VS Code when you first send.');
      el('motion').textContent=tr('动态','Motion');
      el('clear').textContent=tr('清空','Clear');
      el('notice').textContent=tr('只向所选模型发送本条消息，不附带历史或工作区。','Only this message goes to the selected model. No history or workspace context.');
      input.placeholder=tr('输入要发送的内容…','Write a message…');
      input.setAttribute('aria-label',tr('消息','Message'));
      model.setAttribute('aria-label',tr('Copilot 模型','Copilot model'));
      paint(model,'modelButton',t.surface);
      model.add(new Option(tr('Copilot · 发送时选择','Copilot · Choose on send'),''));
      moving=data.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      el('motion').onclick=()=>{moving=!moving;scenery();};
      el('clear').onclick=()=>{
        if(busy)return;
        feed.replaceChildren(el('intro'));el('intro').hidden=false;
        input.value='';status('');input.focus();
      };
      send.onclick=event=>{
        if(!event.isTrusted)return;
        if(busy){host.postMessage({type:'stop'});return;}
        if(!input.value.trim()){input.focus();return;}
        question=input.value;
        lock(true);
        status(tr('正在查找可用的 Copilot 模型…','Checking available Copilot models…'));
        host.postMessage({type:'send',text:question,model:model.value});
      };
      lock(false);scenery();
      document.body.classList.add('ready');
      input.focus();
    }
    function failed(reason){
      return ({
        missing:tr('没有可用模型。请在 VS Code 中启用 Copilot Chat 并登录，再重试。','No models available. Enable Copilot Chat and sign in to VS Code, then retry.'),
        denied:tr('未获模型访问许可。请检查 VS Code 中的 Copilot 授权后重试。','Access denied. Check Copilot permissions in VS Code and retry.'),
        blocked:tr('模型拒绝了请求。请检查消息或账户限制。','Request blocked. Check the message and account restrictions.'),
        empty:tr('模型没有返回文字。请换一个模型重试。','No text returned. Try a different model.'),
        cancelled:tr('已停止。','Stopped.')
      })[reason]||tr('请求失败。请检查 Copilot 登录、授权、额度和网络连接，再重试。','Request failed. Check Copilot sign-in, access, quota and connection, then retry.');
    }
    window.addEventListener('message',event=>{
      const fromHost=event.source===window.parent||event.source===window;
      const trustedOrigin=event.origin===location.origin||event.origin==='null'||/^vscode-webview:\/\//.test(event.origin);
      if(!fromHost||!trustedOrigin)return;
      const msg=event.data;
      if(!msg||typeof msg!=='object')return;
      if(!data){if(msg.type==='init')setup(msg);return;}
      if(!busy)return;
      if(msg.type==='models'){
        const id=model.value;
        model.length=1;
        for(const m of msg.items)model.add(new Option(m.name,m.id));
        for(const option of model.options)paint(option,'modelRow',data.theme.surface);
        model.value=id;
      }else if(msg.type==='sending'){
        model.value=msg.model;
        for(const opt of model.options)paint(opt,opt.selected&&data.parts.modelActive?'modelActive':'modelRow',data.theme.surface);
        status(tr('正在等待回复…','Waiting for a reply…'));
        el('intro').hidden=true;
        const ask=document.createElement('p'),label=document.createElement('div');
        ask.className='msg ask';ask.textContent=question;paint(ask,'ask',data.theme.surface);
        label.className='who';label.textContent=msg.name;
        const answer=document.createElement('p');
        answer.className='msg answer';paint(answer,'answer',data.theme.bg);
        reply=document.createTextNode('');
        answer.append(reply);feed.append(ask,label,answer);
        input.value='';feed.scrollTop=feed.scrollHeight;
      }else if(msg.type==='delta'&&reply&&typeof msg.text==='string'){
        if(!reply.length)status('');
        const scroll=feed.scrollTop+feed.clientHeight>=feed.scrollHeight-42;
        reply.appendData(msg.text);
        if(scroll)feed.scrollTop=feed.scrollHeight;
      }else if(msg.type==='done'){
        if(msg.reason&&!reply?.length)input.value=question;
        question=reply=undefined;lock(false);
        status(msg.reason?failed(msg.reason):'',!!msg.reason&&msg.reason!=='cancelled');
        input.focus();
      }
    });
    host.postMessage({type:'ready'});
  }

  function build(doc){
    const skin=appearance(doc);
    return {
      filename:'tintshell-live-chat.vsix',mime:'application/vsix',
      content:TintZip.pack({
        '[Content_Types].xml':types,'extension.vsixmanifest':manifest,
        'extension/package.json':JSON.stringify(pkg,null,2)+'\n',
        'extension/extension.js':["'use strict';",activate,markup,client,'exports.activate=activate;',''].join('\n'),
        'extension/appearance.json':skin+'\n'
      })
    };
  }
  globalThis.TintLiveVSIX=Object.freeze({build});
})();
