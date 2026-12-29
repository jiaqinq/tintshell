// An unpacked, click-to-toggle Chromium extension. All media stays inside the ZIP.
(() => {
  'use strict';
  const origins = ['https://chatgpt.com', 'https://claude.ai', 'https://gemini.google.com', 'https://copilot.microsoft.com'];
  const tr = (zh, en) => globalThis.TintLang?.en ? en : zh;

  // This function becomes worker.js. Only a browser action can initiate a change.
  function background(allowed) {
    const busy = new Set();
    function toggle(expectedOrigin, removeOnly) {
      // Runs in the extension's isolated world. Check again after navigation.
      if (location.protocol !== 'https:' || location.origin !== expectedOrigin || window !== window.top) return null;
      const existing = globalThis.tintShellLayer;
      if (existing || removeOnly) {
        existing?.remove();
        delete globalThis.tintShellLayer;
        return false;
      }
      const host = document.createElement('div');
      host.className = 'tintshell-decoration';
      host.setAttribute('aria-hidden', 'true');
      host.inert = true;
      const frame = document.createElement('iframe');
      frame.tabIndex = -1;
      frame.referrerPolicy = 'no-referrer';
      frame.style.cssText = 'width:100%;height:100%;border:0;pointer-events:none;display:block';
      frame.src = chrome.runtime.getURL('layer.html');
      host.attachShadow({mode:'closed'}).append(frame);
      // Remain hidden until the scoped stylesheet is in place.
      host.hidden = true;
      document.documentElement.append(host);
      globalThis.tintShellLayer = host;
      return true;
    }
    chrome.action.onClicked.addListener(async tab => {
      const tabId = tab.id;
      if (!Number.isInteger(tabId) || tabId < 0 || busy.has(tabId)) return;
      busy.add(tabId);
      try {
        const url = tab.url && new URL(tab.url);
        if (!url || url.protocol !== 'https:' || !allowed.includes(url.origin)) {
          await chrome.action.setBadgeText({tabId, text:'?'});
          return;
        }
        const origin = url.origin;
        const [{result, documentId}] = await chrome.scripting.executeScript({
          target:{tabId,frameIds:[0]}, world:'ISOLATED', func:toggle, args:[origin,false]
        });
        if (typeof result !== 'boolean' || !documentId) return;
        const target = {tabId, documentIds:[documentId]};
        const style = {target, files:['theme.css'], origin:'USER'};
        if (result) {
          try {
            await chrome.scripting.insertCSS(style);
          } catch (error) {
            await chrome.scripting.executeScript({target, world:'ISOLATED', func:toggle, args:[origin,true]});
            throw error;
          }
        } else await chrome.scripting.removeCSS(style);
        await chrome.action.setBadgeText({tabId,text:result?'ON':''});
      } catch {
        await chrome.action.setBadgeText({tabId,text:'!'}).catch(()=>{});
      } finally {
        busy.delete(tabId);
      }
    });
  }

  // This runs in the extension's own decorative frame. It has no parent-page
  // access and accepts no messages. The only request is a local packaged file.
  async function decoration() {
    const response = await fetch('layers.json', {
      credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'
    });
    const {layers, motion} = await response.json();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function render() {
      const play = motion && !reduced.matches;
      document.body.replaceChildren();
      for (const item of layers) {
        const box = document.createElement('div');
        box.className = item.cover ? 'cover' : 'decal';
        Object.assign(box.style, {
          opacity:String(item.opacity / 100),
          transform:(item.cover ? '' : 'translate(-50%,-50%) ') +
            'rotate('+item.angle+'deg) scale('+(item.flipX?-1:1)+','+(item.flipY?-1:1)+')'
        });
        if (!item.cover) {
          box.style.left = item.x + '%';
          box.style.top = item.y + '%';
          if (item.kind === 'text') box.style.fontSize = item.size + 'vw';
          else box.style.width = item.size + 'vw';
        }
        let media;
        if (item.kind === 'text') {
          media = document.createElement('span');
          media.textContent = item.value;
          media.style.color = item.ink;
        } else if (item.kind === 'video' && play) {
          media = document.createElement('video');
          media.defaultMuted = media.muted = media.loop = media.playsInline = true;
          media.poster = item.poster;
          media.src = item.value;
        } else {
          if (!play && item.animated && !item.poster) continue;
          media = document.createElement('img');
          media.alt = '';
          media.src = !play && item.poster ? item.poster : item.value;
        }
        if (play) media.className = item.fx;
        box.append(media);
        document.body.append(box);
        if (media.tagName === 'VIDEO') media.play().catch(error => {
          media.dataset.fallback = error.name;
          media.removeAttribute('src');
          media.load();
        });
      }
    }
    render();
    reduced.addEventListener('change', render);
  }

  const layerCSS = [
    '*{box-sizing:border-box;pointer-events:none;user-select:none}',
    'html,body{margin:0;overflow:hidden;height:100%;background:transparent}',
    '.cover{position:absolute;inset:0}.cover>*{width:100%;height:100%;object-fit:cover}',
    '.decal{position:absolute;white-space:pre;line-height:1;font-family:system-ui,sans-serif}',
    '.decal img,.decal video{width:100%;height:auto}img,video,span{display:block}',
    '@media(prefers-reduced-motion:no-preference){',
    '.float{animation:float 4s ease-in-out infinite alternate}.pulse{animation:pulse 2.5s ease-in-out infinite alternate}',
    '.swing{animation:swing 2s ease-in-out infinite alternate}.rotate{animation:spin 12s linear infinite}',
    '.drift{animation:drift 24s ease-in-out infinite alternate}}',
    '@keyframes float{to{transform:translateY(-1.6vh)}}@keyframes pulse{to{opacity:.56;transform:scale(.94)}}',
    '@keyframes swing{from{transform:rotate(-9deg)}to{transform:rotate(9deg)}}',
    '@keyframes spin{to{transform:rotate(360deg)}}@keyframes drift{to{transform:scale(1.06)}}'
  ].join('\n');

  function styles(t, parts) {
    const css = [];
    const on = 'html:has(> .tintshell-decoration)';
    const alpha = (color, pct) => color + Math.round(pct * 2.55).toString(16).padStart(2,'0');
    const rule = (selectors, values) => {
      const body = Object.entries(values).map(([key,v]) => key + ':' + v + '!important').join(';');
      css.push((selectors ? on+' :is('+selectors+')' : on)+'{'+body+'}');
    };
    // All visual layers stay below page controls. Never change hit targets,
    // visibility, content, behavior, or the layout of the site's controls.
    css.push('html>.tintshell-decoration{all:initial!important;display:block!important;position:fixed!important;inset:0!important;' +
      'z-index:-1!important;pointer-events:none!important;user-select:none!important;overflow:hidden!important}');
    rule('', {isolation:'isolate',background:t.bg,color:t.text});
    rule('body,#root,#__next,#app,chat-app,chat-window,#thread,main,[role="main"],.bg-token-main-surface-primary,.bg-token-bg-primary,.bg-bg-100,.conversation-container,.chat-history-scroll-container',
      {'background-color':'transparent',color:t.text});
    const fonts = {sans:'system-ui,sans-serif',mono:'ui-monospace,monospace',serif:'Georgia,serif',kai:'KaiTi,serif'};
    function part(name, selectors, base) {
      const s = parts[name] || {};
      if (s.background) base['background-color'] = alpha(s.background, s.backgroundAlpha ?? 100);
      if (s.color) base.color = s.color;
      if (s.borderColor) base['border-color'] = s.borderColor;
      if (s.radius != null) base['border-radius'] = s.radius+'px';
      if (s.weight != null) base['font-weight'] = s.weight;
      if (s.font) base['font-family'] = fonts[s.font];
      if (s.shadow) base['box-shadow'] = '0 3px '+s.shadow+'px '+alpha(s.shadowColor || t.bg,35);
      if (s.borderWidth) base['outline'] = s.borderWidth+'px '+(s.line || 'solid')+' '+(s.borderColor || t.accent);
      rule(selectors,base);
    }
    const panel = alpha(t.surface, Math.min(96,t.opacity));
    part('body','main,[role="main"],chat-window',{'background-color':alpha(t.bg,Math.round(t.opacity*.42)),color:t.text});
    part('nav','aside,nav,[role="navigation"],#sidebar,.side-navigation-content',{'background-color':panel,color:t.text});
    part('ask','[data-message-author-role="user"],[data-testid="user-message"],[data-content="user-message"],user-query,.query-text,.user-query-bubble-color',
      {'background-color':panel,color:t.text,'border-radius':'14px'});
    part('answer','[data-message-author-role="assistant"],.font-claude-response,[data-testid="assistant-message"],[data-content="ai-message"],model-response,message-content,.markdown',
      {'background-color':alpha(t.bg,75),color:t.text});
    part('code','pre,pre code,code-block,main code',{'background-color':panel,color:t.syntax});
    part('keyword','pre .token.keyword,pre .hljs-keyword',{color:t.accent});
    part('string','pre .token.string,pre .hljs-string',{color:t.success});
    part('input','#prompt-textarea,#userInput,[data-testid="composer"],.ProseMirror,rich-textarea,.input-area-container,main textarea,[role="textbox"][contenteditable="true"]',
      {'background-color':panel,color:t.text,'caret-color':t.accent,'border-color':t.accent});
    part('toolbar','main button,[role="main"] button,chat-window button',{color:t.accent});
    const model='[data-testid="model-switcher-dropdown-button"],[data-testid="model-selector"],[data-test-id="model-selector"]';
    const menu='[data-testid="model-switcher-menu"],[data-testid="model-selector-menu"]';
    if(parts.modelButton)part('modelButton',model,{});
    if(parts.modelPanel)part('modelPanel',menu,{});
    for(const [role,selector] of [['modelRow','[role="menuitem"]'],['modelActive','[aria-checked="true"]'],['modelTitle','[role="heading"]'],['modelSearch','input[type="search"]'],['modelMark','[aria-checked="true"] svg']]){
      if(parts[role])part(role,':is('+menu+') '+selector,{});
    }
    part('send','[data-testid="send-button"],[data-testid="send-message-button"],.send-button,main button[type="submit"]',
      {'background-color':t.accent,color:t.bg});
    rule('main a,[role="main"] a,chat-window a',{color:t.accent});
    return css.join('\n')+'\n';
  }

  function build(doc) {
    if (doc?.format !== 'tintshell-scene-v1') throw Error(tr('需要完整彩壳作品','Expected a TintShell project'));
    const theme = TintPalette.normalize(doc.theme);
    const parts = TintStudio.cleanParts(doc.parts);
    const files = {};
    const layers = [];
    let index = 0;
    function asset(value, kind) {
      const prefix = kind === 'art' ? /^data:image\/(svg\+xml);base64,/ :
        kind === 'video' ? /^data:video\/(mp4|webm);base64,/ : /^data:image\/(png|jpeg|webp|gif);base64,/;
      const match = typeof value === 'string' && prefix.exec(value);
      if (!match || value.length > 16*1024*1024+64) throw Error(tr('需要内嵌本地素材','Expected embedded media'));
      const raw = atob(value.slice(match[0].length));
      if (!raw.length) throw Error(tr('素材为空','Empty asset'));
      const path = 'media/' + (++index) + '.' + (kind === 'art' ? 'svg' : match[1]);
      const bytes = new Uint8Array(raw.length);
      for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
      files[path] = bytes;
      return path;
    }
    function add(item, art = false) {
      const layer = {...item};
      if (item.kind !== 'text') {
        layer.value = asset(item.value,art ? 'art' : item.kind);
        if (item.poster) layer.poster = asset(item.poster,'image');
        layer.animated = item.kind === 'video' || layer.value.endsWith('.gif') ||
          (layer.value.endsWith('.webp') && new TextDecoder().decode(files[layer.value].subarray(0,128)).includes('ANIM'));
      }
      layers.push(layer);
    }
    if (doc.shown !== false) {
      const image = doc.wall || TintPalette.art[theme.id];
      if (image) add({kind:'image', value:image, poster:doc.wallPoster || null,
        angle:0, cover:true, opacity:100, fx:doc.wall?'none':'drift'}, !doc.wall);
    }
    const stickers = TintStickers.normalize(doc.stickers || []);
    for (const behind of [true,false]) {
      for (const sticker of stickers) if (sticker.behind === behind) add(sticker);
    }
    const manifest = {
      manifest_version:3, name:'TintShell · '+theme.name, version:'1.0.0', minimum_chrome_version:'106',
      action:{default_title:tr('彩壳 · 点击应用或移除','TintShell · Click to apply or remove')},
      permissions:['activeTab','scripting'], background:{service_worker:'worker.js'},
      web_accessible_resources:[{resources:['layer.html'],matches:origins.map(origin => origin+'/*')}],
      content_security_policy:{extension_pages:"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'"}
    };
    files['manifest.json'] = JSON.stringify(manifest,null,2);
    files['worker.js'] = '('+background.toString()+')('+JSON.stringify(origins)+');\n';
    files['theme.css'] = styles(theme, parts);
    files['layer.html'] = '<!doctype html><html><head><meta charset="utf-8">\x3clink rel="stylesheet" href="layer.css">\x3cscript src="layer.js" defer></script></head><body></body></html>';
    files['layer.css'] = layerCSS;
    files['layer.js'] = '('+decoration.toString()+')();\n';
    files['layers.json'] = JSON.stringify({layers,motion:doc.motion === true});
    files['README.txt'] = [
      'TintShell · 网页皮肤 / Web skin','',
      '解压，在 chrome://extensions 或 edge://extensions 中启用开发者模式，选择“加载已解压的扩展程序”，指定含 manifest.json 的文件夹。',
      '在下列网站打开对话后，点击扩展图标应用，再次点击移除。刷新页面后需重新启用。移除扩展后请刷新已打开的标签页。',
      '只改变外观。网页改版或站点策略可能限制部分效果。包内可能含个人素材，分享前请检查。','',
      'Extract the ZIP. Open chrome://extensions or edge://extensions, enable Developer mode and choose Load unpacked. Select the folder containing manifest.json.',
      'Open a supported site and click the extension icon to apply or remove this skin in that tab. Click again after a reload. Refresh open tabs after uninstalling.',
      'Appearance only. Site updates or policies can limit effects. This package may include personal media. Review it before sharing.','',
      ...origins
    ].join('\n');
    return {filename:'TintShell-Web-Skin.zip',mime:'application/zip',content:TintZip.pack(files)};
  }
  globalThis.TintWebSkin = Object.freeze({build});
})();
