(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  const formatLabel=id=>globalThis.TintLang?.label?.(id,TintFormats.labels[id])||TintFormats.labels[id];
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
  const howEn={
    codex:['Open the downloaded text file and copy the full line, including the codex-theme-v1: prefix.','In Codex, open Settings → Appearance. Copy your current theme for backup, then import the new one in the matching light or dark mode.'],
    claude:['Save the downloaded JSON as a new file in ~/.claude/themes/. Keep the original files.','Run /theme in Claude Code and choose the theme by its display name. Restart the CLI if you just created the themes directory and the theme is missing.'],
    terminal:['Save the .tmTheme as a new file in $CODEX_HOME/themes/.','In Codex CLI, run /theme and choose the theme matching the filename.'],
    pi:['Save the JSON in ~/.pi/agent/themes/ without changing its filename.','Open /settings and select the name from the file under Theme. For one session, use --use-theme.'],
    opencode:['Save the JSON in ~/.config/opencode/themes/.','In the V2 theme settings, choose the theme matching the filename. V1 uses a different format.'],
    'opencode-v1':['Save the JSON as a new file in ~/.config/opencode/themes/.','In V1, run /theme and select the new theme.'],
    gemini:['Add the theme object as a separate entry in ui.customThemes. Keep the other settings.','Run /theme and choose the custom theme.'],
    kimi:['Save the theme in ~/.kimi-code/themes/ or in $KIMI_CODE_HOME/themes/ if you set a custom home.','Run /theme and select the Custom theme matching the filename.'],
    qwen:['Save the theme JSON in a dedicated folder where you can keep it.','Back up your settings and set ui.theme to the absolute path of the theme file.'],
    aider:['Back up your Aider YAML configuration.','Merge only the color keys you need. Keep one entry per key.'],
    hermes:['Save the YAML file in the skins/ folder in your Hermes home directory.','Set display.skin to the skin name in your current configuration.'],
    zed:['Save the JSON in the Zed themes folder. On Linux and macOS, use ~/.config/zed/themes/.','Choose the new theme by name in the theme picker.'],
    jetbrains:['Open Settings → Editor → Color Scheme.','Import the downloaded .icls from the scheme menu, then select your new scheme.'],
    'vscode-settings':['Back up your editor’s user settings.','Merge the two color objects into the corresponding settings. Keep all other keys. You can also use the standalone VSIX package.'],
    'windows-terminal':['Back up your settings. Add the color scheme as a new object in the schemes array.','Choose the new scheme under Appearance for the profile you want to use.'],
    iterm2:['Import the .itermcolors file under Profiles → Colors → Color Presets.','Apply the preset to the profile you want to use.'],
    ghostty:['Save the theme as a separate file.','Set the Ghostty theme option to its absolute path.'],
    kitty:['Save the color settings in a separate file. Keep your existing configuration.','Reference the file with include in your kitty configuration.'],
    alacritty:['Save the TOML as a separate file.','Add its path to the general.import list.']
  };
  const labels={
    ask:['提问','Prompt'],frame:['外框','Window'],bar:['标题栏','Title bar'],title:['标题文字','Title'],lights:['窗口控制点','Window controls'],
    body:['会话','Conversation'],answer:['回复','Reply'],nav:['导航','Navigation'],input:['输入框','Input'],send:['发送','Send'],
    added:['新增','Added lines'],removed:['删除','Removed lines'],code:['代码','Code'],func:['函数','Functions'],keyword:['关键字','Keywords'],
    menu:['权限菜单','Permission menu'],active:['选中项','Selection'],permission:['权限按钮','Permission button'],option:['权限选项','Permission options'],
    slider:['滑条','Slider'],effortLabel:['推理强度标签','Reasoning effort label'],footer:['底栏','Bottom bar'],block:['结果','Result'],
    string:['字符串与成功状态','Strings and success'],error:['错误信息','Errors'],icons:['全部图标','Icons'],toolbar:['会话工具栏','Chat toolbar'],
    file:['文件标题','File title'],reactions:['回复下方操作','Reply actions'],status:['状态栏','Status bar'],
    color:['文字色','Text color'],font:['字体','Font'],weight:['字重','Weight'],fontSize:['字号','Font size'],background:['底色','Background'],
    shadow:['投影','Shadow'],shadowColor:['投影色','Shadow color'],radius:['圆角','Corner radius'],borderColor:['边框色','Border color'],
    line:['边框样式','Border style'],borderWidth:['描边','Border width'],fill:['进度色','Fill'],track:['轨道色','Track color'],thumb:['滑块色','Thumb color'],
    opacity:['不透明度','Opacity'],spacing:['字间距','Letter spacing'],padding:['内边距','Padding'],glass:['背景模糊','Background blur'],
    backgroundAlpha:['底色浓度','Background opacity'],thumbSize:['滑块大小','Thumb size'],trackSize:['轨道粗细','Track thickness']
  };
  const label=key=>Object.hasOwn(labels,key)?tr(...labels[key]):key;
  function list(keys){
    return keys.map(key=>{
      const i=key.lastIndexOf('.'),name=key.slice(0,i),property=key.slice(i+1);
      return label(name)+' · '+label(property);
    }).join(tr('、',', '))||tr('无','None');
  }
  function mount({deliver,current,defaultOutput,help,setMode,saveDownload,toast}){
    const modal=$('#install'),chooser=$('#applyChoices'),save=$('#packageSave');
    const samples=TintInstall.samples={vscode:'docs/vscode.png',pi:'docs/pi.png',live:'docs/vscode-live.png',dsh:'docs/dsh-before.png',dsh2:'docs/dsh-after.png'};
    function proof(key){
      for(const btn of document.querySelectorAll('[data-proof]'))btn.setAttribute('aria-pressed',btn.dataset.proof===key);
      $('#proofImage').src=samples[key];
      $('#proofText').textContent=key.startsWith('dsh')?
        'DeepSeek Harness Web 0.4.0-rc.2 · '+(key==='dsh'?tr('拖动前，海洋壁纸。','Before dragging · Ocean wallpaper.'):tr('拖动后，沙丘壁纸。','After dragging · Dunes wallpaper.'))+tr(' 在隔离的临时工作区验证，未发送消息。',' Verified in a temporary workspace without sending prompts.'):
        key==='live'?
        tr('VS Code 1.151.1 · 彩壳独立聊天面板。已验证极光壁纸帧变化，未向模型发送请求。','VS Code 1.151.1 · Standalone TintShell Live Chat. Verified the animated aurora wallpaper without sending any prompts.'):
        key==='vscode'?
        tr('VS Code 1.151.1 · 已安装彩壳 VSIX。左侧 TypeScript 文件与右侧聊天面板均为实际界面。',
          'VS Code 1.151.1 · This screenshot shows the TypeScript editor and chat panel with the TintShell VSIX installed.'):
        tr('Pi 1.12.0 · WezTerm 20240203 · Pi 已选中彩壳主题。背景和右上方的 GIF 由终端绘制。离线验证未连接模型。',
          'Pi 1.12.0 · WezTerm 20240203 · Pi is using the TintShell theme. WezTerm draws the wallpaper and the GIF in the top right. This offline test ran without a model connection.');
      if(!$('#proof').open)$('#proof').showModal();
    }
    for(const btn of document.querySelectorAll('[data-proof]'))btn.onclick=()=>proof(btn.dataset.proof);
    $('#proofOpen').onclick=()=>proof($('#preview').dataset.surfaceId==='dsh'?'dsh':TintFormats.profiles[current().target].kind==='editor'?'vscode':'pi');
    $('#useTheme').onclick=()=>open(defaultOutput());
    $('#bundleSave').onclick=()=>saveDownload(deliver('bundle'));
    function open(request,id){
      const target=id||current().target,profile=TintFormats.profiles[target]||TintFormats.profiles.codex;
      const vs=['vscode','vscode-settings'].includes(request);
      const terminal=TintFormats.groups['终端'].includes(request)||(Object.hasOwn(TintFormats.profiles,request)&&TintFormats.profiles[request].kind==='direct'&&request!=='codex');
      const options=vs?[['vsix',tr('VSIX 主题包','VSIX theme')],['vscode-settings',tr('设置片段','Settings snippet')]]:
        [[request,TintFormats.groups['终端'].includes(request)?tr('终端配色','Terminal colors'):tr('软件主题','App theme')]];
      if(terminal)options.push(['wezterm',tr('壁纸与动态贴纸','Wallpaper & stickers')]);
      $('#installTitle').textContent=tr('应用到 ','Apply to ')+(request===defaultOutput()?profile.name:formatLabel(request));
      chooser.replaceChildren();
      for(const [id,label] of options){
        const b=document.createElement('button');b.textContent=label;b.dataset.pack=id;
        b.onclick=()=>show(id);chooser.append(b);
      }
      chooser.hidden=options.length<2;
      function show(id){
        const host=id==='wezterm',editor=id==='vsix';
        const result=deliver(host?'windows-terminal':id,target);
        for(const b of chooser.children)b.setAttribute('aria-pressed',id===b.dataset.pack);
        $('#packageTitle').textContent=host?tr('WezTerm 独立外观包','Standalone WezTerm theme'):editor?tr('可安装的 VS Code 颜色主题','Installable VS Code color theme'):result.file.filename;
        $('#packageAbout').textContent=host?
          tr('独立窗口在终端文字后显示壁纸和贴纸。打开动态可播放 GIF，视频和需要变换的动图会转成循环 GIF。',
            'The separate window layers media behind terminal text. With motion on, GIFs animate and video or transformed media become looping GIFs.'):
          editor?tr('仅含配色声明，没有扩展运行代码。可在 VS Code 及允许本地 VSIX 的兼容编辑器中安装。独立助手面板的部分颜色由应用决定。',
            'This package contains only color definitions and no extension code. It works in VS Code and compatible editors that allow local VSIX files. Some assistant panels control their own colors.'):help[id];
        const {state,shown,motion}=current();
        const steps=host?[
          tr('完整解压 ZIP 到单独文件夹，先查看其中的 wezterm.lua。','Extract the entire ZIP to a separate folder and review wezterm.lua.'),
          tr('在该文件夹手动运行 ','In that folder, run ')+'wezterm --config-file "./wezterm.lua" start --always-new-process',
          tr('在新终端中按平时的方式使用 CLI。软件本身的主题可从「软件主题」单独导入。','Use your CLI as usual in the new window. For a separate CLI theme, select App theme where available.')
        ]:editor?[
          tr('打开编辑器的扩展视图，在「…」菜单选择「从 VSIX 安装」。','Open the Extensions view and choose Install from VSIX in the “…” menu.'),
          tr('选择下载的 .vsix 文件。然后打开颜色主题选择器，选择「'+state.theme.name+'」。','Select the downloaded .vsix file. In the color theme picker, choose “'+state.theme.name+'”.')
        ]:tr(how,howEn)[id];
        const ol=$('#steps');ol.replaceChildren();
        for(const text of steps){const li=document.createElement('li');li.textContent=text;ol.append(li);}
        const summary=$('#applyReport summary'),details=$('#applyReport div');
        const mapped=result.mapped.length,skipped=result.skipped.length;
        summary.textContent=host?tr('将打包的图层和兼容限制','Included layers and limitations'):
          tr('组件设置 · 已映射 '+mapped+' 项，未映射 '+skipped+' 项','Component styles · '+mapped+' mapped, '+skipped+' skipped');
        const wall=shown&&(state.wall||TintPalette.art[state.theme.id]);
        const count=state.stickers?.length||0;
        details.textContent=host?
          tr((wall?'含当前壁纸':'未附壁纸')+'，贴纸 '+count+' 枚，动态'+(motion?'已开启':'已关闭')+'。视频转码最多取前 4 秒、32 帧。窗口比例与客户端自绘底色会影响显示。',
            (wall?'Wallpaper included':'No wallpaper')+' · '+count+(count===1?' sticker':' stickers')+' · Motion '+(motion?'on':'off')+'. Video conversion uses up to 4 seconds and 32 frames. Window proportions and app backgrounds may affect the result.'):
          tr('已映射　','Mapped · ')+list(result.mapped)+'\n'+tr('未映射　','Skipped · ')+list(result.skipped)+'\n'+
          tr('同一颜色可能影响多个位置。按当前助手和场景识别点选元素。主题中不含图片、权限和模型设置。',
            'One color may affect several elements. TintShell matches selected elements in the current assistant and scene. The theme excludes images, permissions and model settings.');
        $('#applyReport').open=host||!!result.skipped.length;
        $('.restore').textContent=host?
          tr('包含个人素材，分享前检查图片。退出独立窗口即可恢复原外观。','Check for personal images before sharing. Close the separate window to return to your usual theme.'):
          editor?tr('要恢复，请切回原主题，再卸载对应 TintShell 主题扩展。','To restore your previous theme, select it and uninstall the TintShell theme extension.'):
          tr('导入前保留原设置。要恢复，请切回原主题或还原改过的颜色项。','Back up your settings first. To undo the changes, switch back to your original theme or restore the colors you changed.');
        $('#checkView').hidden=request!==defaultOutput()||target!==current().target;
        $('#checkView').onclick=()=>{modal.close();setMode(host?'wezterm':true);};
        save.textContent=host?tr('下载外观包','Download ZIP'):editor?tr('下载 VSIX','Download VSIX'):tr('下载主题文件','Download theme');
        save.onclick=async()=>{
          if(!host){saveDownload(result.file);return;}
          save.disabled=true;save.textContent=tr('生成图层中…','Creating layers…');
          try{
            const rect=$('#canvas').getBoundingClientRect();
            const pack=await TintLayers.create({theme:result.view.theme,wall,wallPoster:state.wallPoster,stickers:state.stickers||[],motion,viewportAspect:rect.width/rect.height});
            if(modal.open&&$('#applyChoices [aria-pressed=true]')?.dataset.pack==='wezterm')saveDownload(pack);
          }catch(err){toast(tr('未能生成外观包。','Could not create the theme package. ')+(globalThis.TintLang?.ui?.(err.message)||err.message));}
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
