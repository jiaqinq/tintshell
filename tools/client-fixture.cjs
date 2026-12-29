// CI only. Use the runner's scratch directory, never the caller's home.
'use strict';
const fs=require('node:fs'),path=require('node:path');
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted'||process.platform!=='linux')throw Error('Hosted CI only');
process.chdir(process.env.RUNNER_TEMP);
for(const name of ['palette','color','exports','host-exports','formats','zip'])require('../'+name+'.js');
const theme=TintPalette.presets[0];
const save=(path,obj)=>fs.writeFileSync(path,JSON.stringify(obj,null,2)+'\n',{flag:'wx'});
const sample='./sample.ts';
if(process.argv[2]==='vscode'){
  require('../vscode-pack.js');
  const file=TintVSIX.build(theme,{});
  fs.writeFileSync('theme.vsix',file.content,{flag:'wx'});
  fs.mkdirSync('profile/User',{recursive:true});
  save('profile/User/settings.json',{
    'workbench.colorTheme':TintVSIX.theme(theme,{}).name,
    'workbench.startupEditor':'none','workbench.tips.enabled':false,'workbench.welcomePage.walkthroughs.openOnInstall':false,
    'window.title':'TintShell · sample.ts','window.menuBarVisibility':'hidden','workbench.editor.showTabs':'multiple',
    'editor.fontSize':18,'editor.minimap.enabled':false,'editor.semanticHighlighting.enabled':false,
    'telemetry.telemetryLevel':'off','update.mode':'none','extensions.autoCheckUpdates':false,
    'extensions.autoUpdate':false,'chat.disableAIFeatures':false
  });
  fs.writeFileSync(sample,'// TintShell · 暮色山岚\n\nfunction greet(name: string) {\n  return "Hello, " + (name || "访客") + "!";\n}\n\nconst message = greet("World");\nconsole.log(message);\n',{flag:'wx'});
}else if(process.argv[2]==='pi'){
  require('../terminal-pack.js');
  require('../motion-gif.js');
  const frames=Array.from({length:16},(_,index)=>{
    const dots=new Uint8ClampedArray(100*100*4);
    const a=Math.PI*index/32;
    for(let i=0;i<10000;i++){
      const x=i%100-50,y=Math.floor(i/100)-50;
      const u=Math.abs(x*Math.cos(a)-y*Math.sin(a)),v=Math.abs(x*Math.sin(a)+y*Math.cos(a));
      if(Math.sqrt(u)+Math.sqrt(v)<6.9)dots.set([255,198,165,255],4*i);
    }
    return dots;
  });
  const file=TintFormats.build('pi',theme);
  const name=JSON.parse(file.content).name;
  fs.mkdirSync('pi-profile/themes',{recursive:true});
  fs.writeFileSync(path.join('pi-profile/themes',name+'.json'),file.content,{flag:'wx'});
  save('pi-profile/settings.json',{theme:name,quietStartup:false,hideThinkingBlock:false});
  const layers=[{name:'wall.png',wall:true,data:fs.readFileSync('wall.png'),opacity:32},
    {name:'layer-1.gif',x:89,y:21,size:7,aspect:1,opacity:95,data:TintGif.encode(100,100,frames,10)}];
  const files=TintWez.files(theme,layers,{viewportAspect:1.75});
  fs.writeFileSync('portable.zip',TintZip.pack(files),{flag:'wx'});
}else throw Error('Unknown job');
