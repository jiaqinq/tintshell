// Map chosen components to actual file roles and account for unsupported edits.
(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  function route(key){
    if(Object.hasOwn(TintFormats.profiles,key))return TintFormats.profiles[key].format;
    if(!Object.hasOwn(TintFormats.labels,key)&&key!=='vsix')throw Error('Unknown theme format');
    return key;
  }
  function resolve(parts,bindings){
    const merged={},source={},all=[];
    for(const key of Object.keys(parts).sort((a,b)=>Number(a.includes(':'))-Number(b.includes(':')))){
      const role=key.includes(':')?bindings[key]:key;
      for(const [property,value] of Object.entries(parts[key])){
        const id=key+'.'+property;
        all.push(id);
        if(typeof role!=='string'||!/^[a-zA-Z]{1,24}$/.test(role)||Object.hasOwn(Object.prototype,role))continue;
        (merged[role]??={})[property]=value;
        source[role+'.'+property]=id;
      }
    }
    return {merged,source,all};
  }
  function compile(key,theme,parts={},bindings={}){
    const format=route(key);
    const {merged,source,all}=resolve(parts,bindings);
    let file,view,used=[];
    if(['vscode','vscode-settings','vsix'].includes(format)){
      view=TintVSIX.project(theme,merged);used=view.used;
      if(format==='vsix')file=TintVSIX.build(theme,merged);
      else{
        const content=format==='vscode'?TintVSIX.theme(theme,merged):TintVSIX.settings(theme,merged);
        file={...TintFormats.build(format,theme),content:JSON.stringify(content,null,2)+'\n'};
      }
    }else if(['card','css','palette'].includes(format)){
      file=TintFormats.build(format,theme);
      view={theme,parts:{}};
    }else{
      file=TintNative.build(format,theme,merged);
      view=TintNative.project(format,theme,merged);
      used=file.used;
    }
    const mapped=[...new Set(used.map(k=>source[k]).filter(Boolean))];
    return {view,file,format,mapped,skipped:all.filter(id=>!mapped.includes(id))};
  }
  function bundle(theme,parts={},bindings={}){
    const files={},manifest={profiles:TintFormats.profiles,targets:{}};
    const notes=['TintShell · '+theme.name,'',
      tr('这里只包含颜色、受支持的字体等外观字段。没有个人图片、贴纸、模型或权限设置。',
        'This bundle contains appearance settings such as colors and supported fonts. It excludes personal images, stickers, models and permissions.'),
      tr('先在彩壳中选择自己的软件，再点击「应用到软件」查看该格式的使用方法。',
        'Choose your app in TintShell and select Use theme for installation instructions.'),
      tr('只使用需要的文件。不要用片段替换整个软件配置。请保留原主题和设置，方便恢复。',
        'Use only the files you need. Back up your previous theme and settings. Merge individual snippets without replacing your entire configuration.'),
      tr('VS Code 可选择 vsix 文件夹中的主题包，其他兼容编辑器是否接受 VSIX 取决于各自的版本。',
        'For VS Code, use the theme package in the vsix folder. Other editors may support local VSIX packages depending on their version.'),
      tr('查看 index.json 可了解助手与各格式的关系，以及哪些组件设置写入了文件。',
        'See index.json for the formats supported by each assistant and the component settings included in each file.'),''];
    for(const key of [...Object.keys(TintFormats.labels).filter(k=>!['palette','css','card'].includes(k)),'vsix']){
      const {file,mapped,skipped}=compile(key,theme,parts,bindings);
      const name=key+'/'+file.filename;
      files[name]=file.content;
      manifest.targets[key]={file:name,mapped,skipped};
      const label=key==='vsix'?tr('VS Code 主题扩展','VS Code theme extension'):
        globalThis.TintLang?.label?.(key,TintFormats.labels[key])||TintFormats.labels[key];
      notes.push(label+'  →  '+name);
    }
    files['README.txt']=notes.join('\n')+'\n';
    files['index.json']=JSON.stringify(manifest,null,2)+'\n';
    return {filename:'TintShell-'+theme.id+'-themes.zip',mime:'application/zip',content:TintZip.pack(files)};
  }
  globalThis.TintDelivery=Object.freeze({compile,route,bundle});
})();
