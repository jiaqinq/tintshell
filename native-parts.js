// Overlay studio roles on TintFormats' own in-memory output. No client/config access.
(() => {
  'use strict';
  const hosts = ['windows-terminal', 'iterm2', 'ghostty', 'alacritty', 'kitty'];
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const mix = (a,b,n) => SkinColor.mix(a,b,n).toUpperCase();
  const fonts = {sans:'Arial', mono:'Consolas', serif:'Georgia', kai:'KaiTi'};
  const prefix = 'codex-theme-v1:';

  // Keys separated by spaces share a single native role. First override wins.
  // Slashes denote nested JSON, dots in Zed schema keys are literal.
  const rules = {
    codex: {
      'body.background frame.background':'surface', 'body.color answer.color':'ink',
      'send.background':'accent', 'added.color':'semanticColors/diffAdded',
      'removed.color':'semanticColors/diffRemoved'
    },
    claude: {
      'body.color answer.color':'text', 'ask.background':'userMessageBackground',
      'input.borderColor':'promptBorder', 'permission.borderColor permission.color':'permission',
      'string.color':'success', 'error.color':'error', 'status.color':'inactive'
    },
    pi: {
      'body.color answer.color':'text', 'ask.background':'userMessageBg', 'ask.color':'userMessageText',
      'input.borderColor':'thinkingOff', 'active.background':'selectedBg',
      'block.color':'toolOutput', 'block.background':'toolPendingBg', 'file.color':'toolTitle',
      'code.color':'mdCodeBlock', 'code.borderColor':'mdCodeBlockBorder',
      'keyword.color':'syntaxKeyword', 'func.color':'syntaxFunction', 'string.color':'syntaxString',
      'error.color':'error', 'added.color':'toolDiffAdded', 'removed.color':'toolDiffRemoved'
    },
    gemini: {
      'body.background frame.background':'background/primary', 'body.color':'text/primary',
      'answer.color':'text/response', 'input.borderColor':'border/default', 'active.color':'ui/focus',
      'string.color':'status/success', 'error.color':'status/error', 'status.color':'text/secondary'
    },
    'opencode-v1': {
      'body.background frame.background':'background', 'body.color':'text', 'answer.color':'markdownText',
      'block.background':'backgroundPanel', 'input.background':'backgroundElement',
      'input.borderColor':'borderActive', 'active.color':'selectedListItemText',
      'code.color':'markdownCodeBlock', 'keyword.color':'syntaxKeyword', 'func.color':'syntaxFunction',
      'string.color':'syntaxString', 'error.color':'error', 'status.color':'textMuted',
      'added.color':'diffAdded', 'removed.color':'diffRemoved',
      'added.background':'diffAddedBg', 'removed.background':'diffRemovedBg'
    },
    opencode: {
      'body.background frame.background':'background/base', 'body.color':'text/base',
      'answer.color':'markdown/text', 'input.color':'text/formfield/base',
      'input.background':'background/formfield/base', 'block.background':'background/raised/base',
      'menu.background':'@dialog/background/base', 'send.color':'text/action/primary/base',
      'send.background':'background/action/primary/base', 'code.color':'markdown/codeBlock',
      'keyword.color':'syntax/keyword', 'func.color':'syntax/function', 'string.color':'syntax/string',
      'status.color':'text/muted', 'error.color':'text/feedback/error/base',
      'error.background':'background/feedback/error/base',
      'added.color':'diff/text/added', 'removed.color':'diff/text/removed',
      'added.background':'diff/background/added', 'removed.background':'diff/background/removed'
    },
    kimi: {
      'body.color answer.color':'text', 'ask.color':'roleUser', 'input.borderColor':'border',
      'permission.borderColor':'borderFocus', 'permission.color':'accent', 'status.color':'textDim',
      'code.borderColor':'textMuted', 'string.color':'success', 'error.color':'error',
      'added.color':'diffAdded', 'removed.color':'diffRemoved'
    },
    qwen: {
      'body.background frame.background':'Background', 'body.color answer.color':'Foreground',
      'status.color':'Gray', 'error.color':'AccentRed', 'string.color':'AccentGreen'
    },
    aider: {
      'input.color ask.color':'user-input-color', 'block.color':'tool-output-color',
      'answer.color':'assistant-output-color', 'error.color':'tool-error-color',
      'option.color':'completion-menu-color', 'menu.background':'completion-menu-bg-color',
      'active.color':'completion-menu-current-color', 'active.background':'completion-menu-current-bg-color'
    },
    hermes: {
      'input.color':'prompt', 'input.borderColor':'input_rule', 'answer.borderColor':'response_border',
      'status.background':'status_bar_bg', 'status.color':'status_bar_text', 'error.color':'ui_error',
      'string.color':'ui_ok', 'menu.background':'completion_menu_bg', 'active.background':'completion_menu_current_bg'
    },
    zed: {
      'body.background frame.background':'background', 'body.color':'text', 'nav.background':'panel.background',
      'bar.background':'title_bar.background', 'toolbar.background':'tab_bar.background',
      'status.background':'status_bar.background', 'file.background':'tab.active_background',
      'code.background':'editor.background', 'code.color':'editor.foreground',
      'error.color':'error', 'added.color':'created', 'removed.color':'deleted',
      'added.background':'created.background', 'removed.background':'deleted.background'
    },
    jetbrains: {
      'code.background body.background':'TEXT/BACKGROUND', 'code.color body.color':'TEXT/FOREGROUND',
      'keyword.color':'DEFAULT_KEYWORD/FOREGROUND', 'func.color':'DEFAULT_FUNCTION_DECLARATION/FOREGROUND',
      'string.color':'DEFAULT_STRING/FOREGROUND', 'added.color':'ADDED_LINES_COLOR',
      'removed.color':'DELETED_LINES_COLOR'
    },
    terminal: {
      'code.color':'default/foreground', 'keyword.color':'keyword/foreground',
      'func.color':'entity.name.function/foreground', 'string.color':'string/foreground',
      'error.color':'invalid/foreground'
    }
  };
  for (const [role,key] of Object.entries({keyword:'keyword',func:'function',string:'string'})) {
    for (const [style,property] of Object.entries({color:'color',background:'background_color',weight:'font_weight'})) {
      rules.zed[role+'.'+style]='syntax/'+key+'/'+property;
    }
  }

  // These serializers have fixed keys. Only touch the color slots in generated
  // XML/YAML, never parse user-supplied documents or replace matching colors globally.
  function textSlots(format, content) {
    const colors = Object.create(null);
    function rewrite(get) {
      if (format==='terminal') {
        let scope='default';
        return content.replace(/(<key>(scope|foreground|background)<\/key>\s*<string>)([^<]+)/g,
          (all,start,key,value)=>{
            if (key==='scope') {scope=value.split(',')[0];return all;}
            return start+get(scope+'/'+key,value);
          });
      }
      if (format==='jetbrains') {
        return content.replace(/(<option name="(\w+)"><value>)?((?:<option name="\w+" value="[a-f\d]{6}"\/>)+)/gi,
          (all,start,token,options)=>(start||'')+options.replace(/(<option name="(\w+)" value=")([a-f\d]{6})/gi,
            (_,head,key,value)=>head+get(token?token+'/'+key:key,'#'+value).slice(1).toLowerCase()));
      }
      return content.replace(/^( *([\w-]+): ")(#[a-f\d]{6})"$/gmi,(_,head,key,value)=>head+get(key,value)+'"');
    }
    rewrite((key,value)=>colors[key]=value);
    return {colors,encode:()=>rewrite(key=>colors[key])};
  }
  function slots(format,content) {
    if (['terminal','jetbrains','hermes','aider'].includes(format)) return textSlots(format,content);
    const desktop=format==='codex';
    const obj=JSON.parse(desktop?content.slice(prefix.length):content);
    const colors=({codex:obj.theme,claude:obj.overrides,pi:obj.colors,kimi:obj.colors,
      opencode:obj.base,'opencode-v1':obj.theme,zed:obj.themes?.[0].style})[format]||obj;
    return {colors,encode:()=>desktop?prefix+JSON.stringify(obj):
      JSON.stringify(obj,null,2)+(content.endsWith('\n')?'\n':'')};
  }
  function compile(target,theme,parts) {
    const format=Object.hasOwn(TintFormats.profiles,target)?TintFormats.profiles[target].format:target;
    const t=TintPalette.normalize(theme);
    const host=hosts.includes(format);
    if (!host&&!Object.hasOwn(rules,format)) throw new RangeError('不支持的原生配色格式');
    const used=new Set(), projected={};
    function read(name) {
      const [group,key]=name.split('.');
      if (!parts||!Object.hasOwn(parts,group)) return;
      const style=parts[group];
      if (!style||typeof style!=='object'||Array.isArray(style)||!Object.hasOwn(style,key)) return;
      const value=style[key];
      if (key==='weight') return Number.isInteger(value)&&value>=300&&value<=900&&value%100===0?value:undefined;
      if (key==='font') return typeof value==='string'&&Object.hasOwn(fonts,value)?value:undefined;
      if (hex(value)) return value;
    }
    function select(keys) {
      for(const name of keys.split(' ')) {
        const value=read(name);
        if(value!==undefined) {used.add(name);return value;}
      }
    }
    function show(keys,value) {
      if (value===undefined||value==='transparent') return;
      for(const name of keys.split(' ')) {
        const [group,key]=name.split('.');
        (projected[group]??={})[key]=value;
      }
    }
    // Hosts have shared defaults and ANSI slots, never agent-specific widgets.
    // Reuse the original serializers (including their derived bright colors).
    if(host) {
      for(const [keys,role] of Object.entries({'body.background frame.background':'bg','body.color':'text',
        'removed.color error.color':'danger','added.color string.color':'success'})) {
        t[role]=select(keys)??t[role];
        show(keys,t[role]);
      }
      return {file:{...TintFormats.build(format,t),used:[...used]},view:{theme:{...t,opacity:100},parts:projected}};
    }
    const file=TintFormats.build(format,t);
    const {colors:c,encode}=slots(format,file.content);
    const flat = ['terminal','jetbrains','aider','hermes'].includes(format);
    function bind(keys,path,value=select(keys)) {
      const segments=flat?[path]:path.split('/'),key=segments.pop();
      const obj=segments.reduce((node,k)=>node[k],c);
      if (flat&&!Object.hasOwn(obj,key)) throw new Error('导出模板缺少颜色字段 '+path);
      if(value!==undefined)obj[key]=value;
      show(keys,obj[key]);
    }
    for(const [keys,path] of Object.entries(rules[format])) bind(keys,path);
    const p={...t,opacity:100};
    const neutral=fg=>SkinColor.contrast(fg,'#000000')>4.58?'#181818':'#FAFAFA';
    const panel=()=>mix(p.bg,p.text,.07);
    if(projected.body?.background)p.bg=projected.body.background;
    if(projected.body?.color)p.text=projected.body.color;
    switch(format) {
      case 'codex':
        p.accent=c.accent;p.surface=panel();p.muted=mix(p.bg,p.text,.62);
        p.success=c.semanticColors.diffAdded;p.danger=c.semanticColors.diffRemoved;
        for (const [role,key] of [['body.font','ui'],['code.font','code']]) {
          const font=select(role);
          if(font){c.fonts[key]=fonts[font];show(role,font);}
        }
        break;
      case 'terminal':
        p.bg=neutral(t.text);p.surface=p.bg;
        break;
      case 'claude':
        p.bg=neutral(p.text);p.surface=c.userMessageBackground;p.muted=c.inactive;
        if(used.has('ask.background')) c.userMessageBackgroundHover=mix(p.surface,c.claude,.08);
        if(used.has('input.borderColor')) c.promptBorderShimmer=mix(c.promptBorder,c.text,.32);
        break;
      case 'pi':
        p.bg=neutral(p.text);p.surface=c.userMessageBg;
        if (used.has('input.borderColor')) {
          for(const level of ['Minimal','Low','Medium','High','Xhigh'])c['thinking'+level]=c.thinkingOff;
        }
        break;
      case 'hermes':
        p.bg=neutral(c.banner_text);p.surface=c.status_bar_bg;
        break;
      case 'gemini':
        p.surface=panel();p.muted=c.text.secondary;
        break;
      case 'kimi':
        p.bg=neutral(p.text);p.surface=panel();p.muted=c.textMuted;
        break;
      case 'qwen':
        p.surface=panel();p.muted=c.Gray;
        break;
      case 'aider':
        p.text=c['assistant-output-color'];p.bg=neutral(p.text);p.surface=c['completion-menu-bg-color'];
        p.muted=c['tool-output-color'];p.accent=c['user-input-color'];p.danger=c['tool-error-color'];p.success=p.text;
        break;
      case 'jetbrains':
        p.bg=projected.code.background;p.text=projected.code.color;
        if (used.has('func.color')) c['DEFAULT_FUNCTION_CALL/FOREGROUND']=projected.func.color;
        break;
      case 'opencode':
        if (used.has('input.background')) c.background.formfield.$focused=c.background.formfield.base;
        break;
    }
    // The diff renderer consumes backgrounds in these formats. Explicit
    // backgrounds win. A foreground-only request is a tint, never fake text.
    for(const name of ['added','removed']) {
      const suffix=name==='added'?'Added':'Removed';
      const scope=name==='added'?'markup.inserted':'markup.deleted';
      const path={claude:'diff'+suffix,qwen:'Diff'+suffix,gemini:'background/diff/'+name,
        terminal:scope+'/background'}[format];
      if (!path)continue;
      const bg=select(name+'.background');
      const tint=bg?undefined:select(name+'.color');
      const mixBase=format==='qwen'||format==='gemini'?p.bg:t.bg;
      const ratio=['claude','terminal'].includes(format) ? .18 : .15;
      bind(name+'.background',path,bg??(tint?mix(mixBase,tint,ratio):undefined));
      if(tint&&format==='claude') {
        c[path+'Dimmed']=mix(mixBase,tint,.09);
        c[path+'Word']=mix(mixBase,tint,.32);
      }
    }
    if(used.size)file.content=encode();
    return {file:{...file,used:[...used]},view:{theme:p,parts:projected}};
  }
  const api=Object.freeze({
    build:(format,theme,parts={})=>compile(format,theme,parts).file,
    project:(format,theme,parts={})=>compile(format,theme,parts).view
  });
  globalThis.TintNative=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
