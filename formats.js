// Shared by the offline designer and the non-interactive command line.
(() => {
  'use strict';
  const labels={
    codex:'Codex',claude:'Claude Code',terminal:'Codex CLI',gemini:'Gemini CLI',pi:'Pi',
    vscode:'VS Code','windows-terminal':'Windows Terminal',css:'CSS 变量',
    palette:'彩壳配色',card:'分享卡片'
  };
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
    if (!Object.hasOwn(labels,target)) throw new Error('Unknown export format');
    const id='tintshell-'+t.id+'-'+t.accent.slice(1).toLowerCase();
    if(target==='palette')return {filename:id+'.tint.json',content:TintPalette.serialize(t),mime:'application/json'};
    if(target==='card')return TintCard.build(t);
    const native={...t,id};
    if(['codex','terminal','claude'].includes(target))return SkinExports.build(target,native);
    if(['vscode','windows-terminal','css'].includes(target))return HostExports.build(target,native);
    const stem=id+'-'+target;
    return {filename:stem+'.json',mime:'application/json',
      content:JSON.stringify(target==='gemini'?gemini(native):pi({...native,id:stem}),null,2)};
  }
  globalThis.TintFormats=Object.freeze({labels:Object.freeze(labels),build});
})();
