(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const how={
    codex:['打开下载的文本文件，复制包括 codex-theme-v1: 在内的完整一行。','进入 Codex 的设置 → 外观，先复制原主题留存。在对应的深浅模式下导入新主题串。'],
    claude:['保留原文件，将下载的 JSON 作为新主题放入 ~/.claude/themes/。','在 CLI 中用 /theme 按显示名称选择。首次创建主题目录后可能需要重启。'],
    terminal:['把 .tmTheme 作为新文件放入 $CODEX_HOME/themes/。','在 Codex CLI 中执行 /theme，选择相同文件名的主题。'],
    pi:['将 JSON 放入 ~/.pi/agent/themes/，保留文件名。','打开 /settings，找到 Theme，选择文件中的 name。也可用 --use-theme 指定单次会话。'],
    opencode:['将 JSON 放入 ~/.config/opencode/themes/。','在 V2 的主题设置里选择文件名对应的主题。V1 需要另一种文件。'],
    'opencode-v1':['将 JSON 另存到 ~/.config/opencode/themes/。','在 V1 中使用 /theme 选择该主题。'],
    gemini:['将文件中的主题对象作为独立条目加入设置的 ui.customThemes，保留其余设置。','通过 /theme 选择这条自定义主题。'],
    kimi:['将主题文件放入 ~/.kimi-code/themes/ 或自定义的 $KIMI_CODE_HOME/themes/。','在 /theme 里选择文件名对应的 Custom 主题。'],
    qwen:['将下载的主题 JSON 保存在单独的固定目录。','备份原配置后，把 ui.theme 设置为该主题文件的绝对路径。'],
    aider:['备份现有 Aider YAML 配置。','只合并需要的颜色键，避免同一键重复出现。'],
    hermes:['将 YAML 另存到 Hermes 主目录下的 skins/ 文件夹。','在当前配置中将 display.skin 指向该皮肤名称。'],
    zed:['将 JSON 放入 Zed 的 themes 文件夹。Linux 和 macOS 使用 ~/.config/zed/themes/。','在主题选择器中按名称切换。'],
    jetbrains:['打开设置 → Editor → Color Scheme。','在方案菜单中导入下载的 .icls 并选择新方案。'],
    'vscode-settings':['先备份编辑器的用户设置。','将两个颜色对象合并到对应设置，保留其他键。也可以改用独立的 VSIX 包。'],
    'windows-terminal':['保留设置备份，将新配色作为独立对象加入 schemes 数组。','在指定配置文件的外观中选择新方案。'],
    iterm2:['在 Profiles → Colors → Color Presets 中导入 .itermcolors。','将该预设应用给需要的 Profile。'],
    ghostty:['将下载的主题保存到单独文件。','在 Ghostty 的 theme 选项中引用该文件的绝对路径。'],
    kitty:['保存为独立的颜色文件，保留现有配置。','在 kitty 配置中用 include 引用该文件。'],
    alacritty:['将 TOML 保存到独立路径。','在 general.import 列表中添加该配色文件的路径。']
  };
  const labels={ask:'提问',frame:'外框',bar:'标题栏',body:'会话',answer:'回复',nav:'导航',input:'输入框',send:'发送',added:'新增',removed:'删除',code:'代码',func:'函数',keyword:'关键字',menu:'菜单',active:'选中项',permission:'权限按钮',slider:'滑条',footer:'底栏',block:'结果',color:'文字色',font:'字体',weight:'字重',fontSize:'字号',background:'底色',shadow:'投影',shadowColor:'投影色',radius:'圆角',borderColor:'边框色',line:'边框样式',borderWidth:'描边',fill:'进度色',track:'轨道色',thumb:'滑块色',opacity:'不透明度'};
  function list(keys){
    return keys.map(key=>{
      const i=key.lastIndexOf('.'),name=key.slice(0,i),property=key.slice(i+1);
      return (labels[name]||name)+' · '+(labels[property]||property);
    }).join('、')||'无';
  }
  function mount({deliver,current,defaultOutput,help,setMode,saveDownload,toast}){
    const modal=$('#install'),chooser=$('#applyChoices'),save=$('#packageSave');
    const samples={vscode:'docs/vscode.png',pi:'docs/pi.png'};
    function proof(key){
      for(const btn of document.querySelectorAll('[data-proof]'))btn.setAttribute('aria-pressed',btn.dataset.proof===key);
      $('#proofImage').src=samples[key];
      $('#proofText').textContent=key==='vscode'?'VS Code 1.151.1 · 已安装彩壳 VSIX。左侧 TypeScript 文件与右侧聊天面板均为实际界面。':'Pi 1.12.0 · WezTerm 20240203 · Pi 已选中彩壳主题。背景和右上方的 GIF 由终端绘制。离线验证未连接模型。';
      if(!$('#proof').open)$('#proof').showModal();
    }
    for(const btn of document.querySelectorAll('[data-proof]'))btn.onclick=()=>proof(btn.dataset.proof);
    $('#proofOpen').onclick=()=>proof(TintFormats.profiles[current().target].kind==='editor'?'vscode':'pi');
    $('#useTheme').onclick=()=>open(defaultOutput());
    $('#bundleSave').onclick=()=>saveDownload(deliver('bundle'));
    function open(request){
      const {target}=current(),profile=TintFormats.profiles[target];
      const vs=['vscode','vscode-settings'].includes(request);
      const terminal=TintFormats.groups['终端'].includes(request)||(Object.hasOwn(TintFormats.profiles,request)&&TintFormats.profiles[request].kind==='direct'&&request!=='codex');
      const options=vs?[['vsix','VSIX 主题包'],['vscode-settings','设置片段']]:
        [[request,TintFormats.groups['终端'].includes(request)?'终端配色':'软件主题']];
      if(terminal)options.push(['wezterm','壁纸与动态贴纸']);
      $('#installTitle').textContent='应用到 '+(request===defaultOutput()?profile.name:TintFormats.labels[request]);
      chooser.replaceChildren();
      for(const [id,label] of options){
        const b=document.createElement('button');b.textContent=label;b.dataset.pack=id;
        b.onclick=()=>show(id);chooser.append(b);
      }
      chooser.hidden=options.length<2;
      function show(id){
        const host=id==='wezterm',editor=id==='vsix';
        const result=deliver(host?'windows-terminal':id);
        for(const b of chooser.children)b.setAttribute('aria-pressed',id===b.dataset.pack);
        $('#packageTitle').textContent=host?'WezTerm 独立外观包':editor?'可安装的 VS Code 颜色主题':result.file.filename;
        $('#packageAbout').textContent=host?'独立窗口使用这套配色。壁纸静态铺底，贴纸显示在终端文字后方。动态开关开启时，GIF 保留原动图，文字和静态图片的动效会转成循环 GIF。':
          editor?'仅含配色声明，没有扩展运行代码。可在 VS Code 及允许本地 VSIX 的兼容编辑器中安装。独立助手面板的部分颜色由应用决定。':help[id];
        const steps=host?['完整解压 ZIP 到单独文件夹，先查看其中的 wezterm.lua。','在该文件夹手动运行 wezterm --config-file "./wezterm.lua" start --always-new-process','在新终端中按平时的方式使用 CLI。软件本身的主题可从「软件主题」单独导入。']:
          editor?['打开编辑器的扩展视图，在「…」菜单选择「从 VSIX 安装」。','选择下载的 .vsix 文件。然后打开颜色主题选择器，选择「'+current().state.theme.name+'」。']:how[id];
        const ol=$('#steps');ol.replaceChildren();
        for(const text of steps){const li=document.createElement('li');li.textContent=text;ol.append(li);}
        const summary=$('#applyReport summary'),details=$('#applyReport div');
        summary.textContent=host?'将打包的图层和兼容限制':'组件设置 · 已映射 '+result.mapped.length+' 项，未映射 '+result.skipped.length+' 项';
        const {state,shown,motion}=current();
        const wall=shown&&(state.wall||TintPalette.art[state.theme.id]);
        details.textContent=host?
          (wall?'含当前壁纸':'未附壁纸')+'，贴纸 '+(state.stickers?.length||0)+' 枚，动态'+(motion?'已开启':'已关闭')+'。动态 WebP 取静态帧。原始 GIF 不叠加旋转和位移动画。窗口比例与客户端自绘底色会影响显示。':
          '已映射　'+list(result.mapped)+'\n未映射　'+list(result.skipped)+'\n同一颜色可能影响多个位置。按当前助手和场景识别点选元素。主题中不含图片、权限和模型设置。';
        $('#applyReport').open=host||!!result.skipped.length;
        $('.restore').textContent=host?'包含个人素材，分享前检查图片。退出独立窗口即可恢复原外观。':editor?'要恢复，请切回原主题，再卸载对应 TintShell 主题扩展。':'导入前保留原设置。要恢复，请切回原主题或还原改过的颜色项。';
        $('#checkView').hidden=request!==defaultOutput();
        $('#checkView').onclick=()=>{modal.close();setMode(host?'wezterm':true);};
        save.textContent=host?'下载外观包':editor?'下载 VSIX':'下载主题文件';
        save.onclick=async()=>{
          if(!host){saveDownload(result.file);return;}
          save.disabled=true;save.textContent='生成图层中…';
          try{
            const rect=$('#canvas').getBoundingClientRect();
            const pack=await TintLayers.create({theme:result.view.theme,wall,stickers:state.stickers||[],motion,viewportAspect:rect.width/rect.height});
            if(modal.open&&$('#applyChoices [aria-pressed=true]')?.dataset.pack==='wezterm')saveDownload(pack);
          }catch(err){toast('未能生成外观包。'+err.message);}
          finally{save.disabled=false;show(id);}
        };
      }
      show(options[0][0]);
      modal.showModal();
    }
    return {open};
  }
  globalThis.TintInstall={mount};
})();
