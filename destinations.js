// Export planning is pure and shared by the browser and the stdin-only CLI.
(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  const other={dsh:['DeepSeek Harness','dsh'],chatgpt:['ChatGPT · Web','web-skin'],
    'claude-web':['Claude · Web','web-skin'],'gemini-web':['Gemini · Web','web-skin'],
    'copilot-web':['Copilot · Web','web-skin'],'live-vsix':['VS Code · Live Chat','live-vsix'],
    generic:['CSS / JSON','css']};
  const ids=()=>[...Object.keys(TintFormats.profiles),...Object.keys(other)];
  function validate(list){
    if(!Array.isArray(list)||!list.length||list.length>ids().length||new Set(list).size!==list.length||
      !list.every(id=>typeof id==='string'&&ids().includes(id)))throw Error(tr('目标列表无效','Invalid destinations'));
    return list.slice();
  }
  function route(id){
    validate([id]);
    const p=TintFormats.profiles[id],name=p?.name||other[id][0],format=p?.format||other[id][1];
    const kind=p?.kind||(id==='generic'?'generic':'plugin');
    const note=kind==='editor'?tr('编辑器配色，助手自绘面板可能不变','Editor colors. Custom panels may stay unchanged'):
      kind==='terminal'?tr('终端宿主配色，助手可能覆盖','Terminal palette. App colors may override it'):
      kind==='generic'?tr('自行集成变量与配色，无自动导入','Integrate variables or palette manually'):
      kind==='direct'?tr('专用配色，保留软件支持的字段','Native colors with supported settings'):
      format==='dsh'?tr('Web 插件，换装滑块与媒体','Web plugin, visual slider and media'):
      format==='live-vsix'?tr('独立聊天面板，原生面板不变','Separate chat panel, original chat unchanged'):
      tr('Chrome / Edge 扩展，仅网页','Chrome / Edge extension, websites only');
    return {name,kind,format,note,terminal:kind==='terminal'||(kind==='direct'&&id!=='codex')};
  }
  const portable=doc=>doc.destinations||[doc.surface||doc.target||'codex'];
  const bindingFor=(doc,id)=>Object.fromEntries(Object.entries(doc.bindings||{}).filter(([key])=>key.startsWith(id+':') || key.startsWith((id==='dsh'||id==='chatgpt'?'codex':id)+':')));
  function build(doc,selected,options={}){
    const list=validate(selected),files={},built=new Map();
    const plan={schema:'tintshell-export-v1',targets:{},extras:[]},lines=['TintShell · '+doc.theme.name,'',
      tr('解压后只使用对应项目中的文件。先备份原配置，片段请合并。扩展含可执行代码，请手动审阅。','Extract first. Use the files for your app. Back up settings and merge snippets. Review extension code before installation.'),''];
    const add=(dir,file)=>{
      const path=dir+'/'+file.filename;
      if(!Object.hasOwn(files,path))files[path]=file.content;
      return path;
    };
    for(const id of list){
      const {kind,format,note,name,terminal}=route(id);
      const bindings=bindingFor(doc,id);
      const paths=[];
      let mapped=[],skipped=[],help='';
      if(kind==='plugin'){
        if(!built.has(format)){
          const builder=format==='web-skin'?TintWebSkin:format==='live-vsix'?TintLiveVSIX:TintDSH;
          built.set(format,add('extensions',builder.build({...doc,bindings})));
        }
        paths.push(built.get(format));
        help=format==='dsh'?tr('解压插件，在 Web 插件管理中添加绝对目录。','Extract the plugin. Add its absolute folder in the Web plugin manager.'):
          format==='live-vsix'?tr('从 VSIX 安装后，运行 TintShell: Open Live Chat。发送可能计费。','Install from VSIX. Run TintShell: Open Live Chat. Sending may incur charges.'):
          tr('解压后在浏览器中加载已解压的扩展，在支持的网站点击图标。','Load the unpacked extension and click its icon on a supported site.');
      }else{
        const out=TintDelivery.compile(format,doc.theme,doc.parts,bindings);
        paths.push(add(id,out.file));mapped=out.mapped;skipped=out.skipped;
        if(format==='vscode-settings'){
          paths.push(add(id,TintDelivery.compile('vsix',doc.theme,doc.parts,bindings).file));
          help=tr('将 JSON 合并到编辑器设置，或在接受本地主题的编辑器中从 VSIX 安装颜色主题。','Merge the JSON settings or install the color VSIX in a compatible editor.');
        }else help=options.help?.[format]||tr('在彩壳选择此助手，点「应用到软件」查看分步说明。','Select this target in TintShell and open Use theme for steps.');
        if(terminal&&options.layers)paths.push(add('terminal',options.layers));
      }
      plan.targets[id]={name,kind,format,paths,mapped,skipped,scope:note};
      lines.push(name+' · '+note,...paths.map(p=>'  '+p),help,'');
    }
    plan.extras.push(add('shared',TintFormats.build('palette',doc.theme)),add('shared',TintFormats.build('css',doc.theme)));
    if(options.scene){
      files['shared/TintShell.scene.json']=JSON.stringify({...doc,destinations:list})+'\n';
      plan.extras.push('shared/TintShell.scene.json');
      lines.push(tr('完整工程请通过彩壳「作品存取」重新打开。包含原始媒体和所有隐藏图层。','Reopen the editable project via Project files. Original media and hidden layers are included.'));
    }
    if(options.pet){
      plan.extras.push(add('pets',options.pet));
      lines.push(tr('宠物包单独解压，按其中的说明导入。','Extract the pet package separately and follow its instructions.'));
    }
    if(options.layers)lines.push(tr('可选终端图层包请独立解压，在其目录运行 ','Optional terminal layers. Extract separately and run in that folder ')+'wezterm --config-file "./wezterm.lua" start --always-new-process');
    files['README.txt']=lines.join('\n')+'\n';
    files['index.json']=JSON.stringify(plan,null,2)+'\n';
    return {filename:'TintShell-'+list.length+'-targets.zip',content:TintZip.pack(files),mime:'application/zip'};
  }
  globalThis.TintDestinations={ids,route,validate,build,portable};
})();
