// Shared by the offline designer and the non-interactive command line.
(() => {
  'use strict';
  const labels={
    codex:'Codex',claude:'Claude Code',terminal:'Codex CLI',gemini:'Gemini CLI',pi:'Pi',
    opencode:'OpenCode V2','opencode-v1':'OpenCode V1',kimi:'Kimi Code CLI',qwen:'Qwen Code',aider:'Aider',hermes:'Hermes Agent',
    'vscode-settings':'VS Code 配色片段',vscode:'VS Code 主题文件',zed:'Zed',jetbrains:'JetBrains 编辑器',
    'windows-terminal':'Windows Terminal',iterm2:'iTerm2',ghostty:'Ghostty',alacritty:'Alacritty',kitty:'kitty',css:'CSS 变量',
    palette:'彩壳配色',card:'分享卡片'
  };
  const groups={
    '专用主题与配色':['codex','claude','terminal','gemini','pi','opencode','opencode-v1','kimi','qwen','aider','hermes'],
    '编辑器':['vscode-settings','vscode','zed','jetbrains'],
    '终端':['windows-terminal','iterm2','ghostty','alacritty','kitty'],
    '分享与网页':['palette','card','css']
  };
  const profiles={};
  for(const key of groups['专用主题与配色']){
    profiles[key]={name:labels[key],kind:'direct',format:key};
  }
  const editors={cursor:'Cursor',windsurf:'Windsurf',trae:'TRAE IDE',kiro:'Kiro IDE',antigravity:'Antigravity IDE',
    copilot:'GitHub Copilot',cline:'Cline',continue:'Continue',kilo:'Kilo Code',roo:'Roo Code',augment:'Augment Code',
    'gemini-assist':'Gemini Code Assist','amazon-q':'Amazon Q Developer','codex-ide':'Codex IDE','claude-ide':'Claude Code for VS Code',
    'vscode-agent':'VS Code Agent'};
  for (const [key,name] of Object.entries(editors)) {
    profiles[key]={name,kind:'editor',format:'vscode-settings'};
  }
  profiles.zed={name:'Zed Agent',kind:'editor',format:'zed'};
  for(const [key,name] of Object.entries({junie:'Junie','jetbrains-ai':'JetBrains AI Assistant','copilot-jb':'Copilot for JetBrains'})){
    profiles[key]={name,kind:'editor',format:'jetbrains'};
  }
  for(const [key,name] of Object.entries({'copilot-cli':'GitHub Copilot CLI','cursor-cli':'Cursor CLI',
    openclaw:'OpenClaw TUI',droid:'Factory Droid',goose:'Goose CLI',amp:'Amp CLI',crush:'Crush'})){
    profiles[key]={name,kind:'terminal',format:'windows-terminal',alternatives:groups['终端'].slice(1)};
  }
  function pi(t) {
    const {bg,surface,text,accent,muted,success,danger,syntax}=t;
    const colors={
      accent,border:muted,borderAccent:accent,borderMuted:muted,success,error:danger,warning:syntax,
      muted,dim:muted,text,thinkingText:muted,selectedBg:surface,userMessageBg:surface,userMessageText:text,
      customMessageBg:surface,customMessageText:text,customMessageLabel:accent,toolPendingBg:surface,
      toolSuccessBg:SkinColor.mix(bg,success,.12),toolErrorBg:SkinColor.mix(bg,danger,.12),
      toolTitle:accent,toolOutput:text,mdHeading:accent,mdLink:accent,mdLinkUrl:syntax,mdCode:syntax,
      mdCodeBlock:text,mdCodeBlockBorder:muted,mdQuote:muted,mdQuoteBorder:accent,mdHr:muted,
      mdListBullet:accent,toolDiffAdded:success,toolDiffRemoved:danger,toolDiffContext:muted,
      syntaxComment:muted,syntaxKeyword:accent,syntaxFunction:syntax,syntaxVariable:text,
      syntaxString:success,syntaxNumber:syntax,syntaxType:accent,syntaxOperator:syntax,syntaxPunctuation:text,
      thinkingOff:muted,thinkingMinimal:muted,thinkingLow:success,thinkingMedium:accent,
      thinkingHigh:syntax,thinkingXhigh:danger,bashMode:syntax
    };
    return {name:t.id,colors,export:{pageBg:bg,cardBg:surface,infoBg:surface}};
  }
  function gemini(t) {
    return {name:t.name,type:'custom',
      text:{primary:t.text,secondary:t.muted,link:t.accent,accent:t.accent,response:t.text},
      background:{primary:t.bg,diff:{added:SkinColor.mix(t.bg,t.success,.15),removed:SkinColor.mix(t.bg,t.danger,.15)}},
      border:{default:t.muted},status:{success:t.success,warning:t.syntax,error:t.danger},
      ui:{comment:t.muted,symbol:t.syntax,active:t.accent,focus:t.accent,gradient:[t.accent,t.syntax]}};
  }
  function build(target,theme) {
    const t=TintPalette.normalize(theme);
    if(Object.hasOwn(profiles,target))target=profiles[target].format;
    if (!Object.hasOwn(labels,target)) throw new Error('Unknown export format');
    const id='tintshell-'+t.id+'-'+t.accent.slice(1).toLowerCase();
    if(target==='palette')return {filename:id+'.tint.json',content:TintPalette.serialize(t),mime:'application/json'};
    if(target==='card')return TintCard.build(t);
    const native={...t,id};
    if(['codex','terminal','claude'].includes(target))return SkinExports.build(target,native);
    if(['vscode','windows-terminal','css'].includes(target))return HostExports.build(target,native);
    if(['opencode','opencode-v1'].includes(target))return OpenCodeExports.build(target,native);
    if(['kimi','qwen'].includes(target))return CnExports.build(target,native);
    if(target==='hermes')return MoreExports.build(target,native);
    if(['aider','zed','jetbrains','vscode-settings'].includes(target))return EditorExports.build(target,t);
    if(['iterm2','ghostty','alacritty','kitty'].includes(target))return TerminalExports.build(target,native);
    const stem=id+'-'+target;
    return {filename:stem+'.json',mime:'application/json',
      content:JSON.stringify(target==='gemini'?gemini(native):pi({...native,id:stem}),null,2)};
  }
  globalThis.TintFormats=Object.freeze({labels:Object.freeze(labels),groups,profiles,build});
})();
