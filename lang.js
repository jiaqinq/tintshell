// Static interface labels only. User names, uploads, code, and settings are never scanned.
(() => {
  'use strict';
  const english={
    'TintShell 彩壳 · 主题设计器':'TintShell · Theme designer',
    '彩壳 TintShell 在线编辑、预览和分享编程助手主题，支持多种客户端、编辑器及终端配色。':'Design, preview, and share themes for coding agents, editors, and terminals with TintShell.',
    '重命名主题':'Rename theme','主题操作':'Theme actions','撤销 (Ctrl+Z)':'Undo (Ctrl+Z)','撤销':'Undo',
    '重做 (Ctrl+Shift+Z)':'Redo (Ctrl+Shift+Z)','重做':'Redo','保存主题':'Save theme','导出主题':'Export',
    '主题库':'Themes','社区':'Gallery','随机切换主题':'Shuffle presets','主题来源':'Theme source','精选':'Featured','我的':'Saved',
    '从图片取色':'Colors from image','导入配色':'Import palette','主题预览':'Theme preview','预览客户端':'Preview client',
    '选择更多 Agent':'Browse all agents','更多 Agent':'More agents','放大预览':'Expand preview',
    '设计稿':'Design','导出预览':'Export preview','实测截图':'Screenshots','应用到软件':'Use theme',
    '客户端示例':'Client simulation','推理强度':'Reasoning','预览推理强度':'Preview reasoning effort',
    '预览权限样式':'Preview permissions','仅查看':'Read only','权限设置 · 模拟':'Permissions · Preview',
    '只预览外观，不会授予权限。':'No permissions will be granted.','编辑工作区':'Workspace edits','完全访问':'Full access',
    '松开图片，在本地提取配色':'Drop to extract colors locally','示例场景':'Sample scene','对话':'Chat','代码':'Code','差异':'Diff','日志':'Logs',
    '动态背景与流式输出':'Animated background and streaming replies','动态演示':'Preview motion','动态':'Motion',
    '显示或隐藏壁纸':'Toggle wallpaper','显示壁纸':'Show wallpaper','壁纸':'Wallpaper',
    '设计工具':'Design tools','配色':'Colors','组件':'Parts','贴纸':'Stickers','配色编辑':'Palette','恢复原始配色':'Restore original palette',
    '重置':'Reset','界面':'Interface','语义色':'Code and status','预览不透明度':'Preview opacity',
    '仅影响预览，不写入客户端主题':'Affects the preview only','对比度检查':'Contrast check',
    '组件美化':'Style a part','还原组件':'Reset part','点选美化':'Pick an element',
    '点选预览中的控件，自定义它的颜色、描边和圆角。':'Pick a control to edit its color, border, and corners.',
    '作品存取':'Project files','完整作品':'Full project','关闭':'Close',
    '作品包含配色、组件设置、选中的助手、动态效果、贴纸和当前背景。上传的图像或动图也会包含在文件中，请在分享前检查隐私。':'Projects include your palette, component styles, selected agent, motion, stickers, and background. They may contain personal images or animations. Check before sharing.',
    '保存可编辑作品 · JSON':'Save editable project · JSON','导出独立演示 · HTML':'Export standalone demo · HTML','导入作品 · JSON':'Open project · JSON',
    '导出给客户端的主题只使用可移植配色。作品文件只在彩壳中打开，不会写入助手或上传到社区。':'Open project files in TintShell. Saving a project does not install a theme or publish anything to the gallery.',
    '主题名称':'Theme name','为配色起个名字':'Name your palette','取消':'Cancel','确定':'OK',
    '每种文字分别与纯色背景和面板比较，取较低值。正文目标为 4.5∶1，次要文字参考 3∶1。壁纸和透明效果会影响实际阅读。':'We show the lower contrast ratio against the solid background and panel. Aim for 4.5∶1 for body text and 3∶1 for secondary text. Wallpaper and transparency affect readability.',
    '自动调整':'Auto-adjust','应用外观':'Use theme','下载跨软件配色包（不含图片）':'Download cross-app palette bundle (no images)',
    '查看导出预览':'Export preview','下载':'Download','真实环境实测':'Verified screenshots','隔离环境中的真实窗口截图':'A real window from an isolated test environment',
    '固定样例使用「暮色山岚」，不会随当前调色而改变。主画布为模拟排版，导出预览按目标格式显示能映射的样式。':'These screenshots use the Dusk preset and stay fixed as you edit. The canvas simulates the layout. Export preview shows styles supported by the target format.',
    '导出格式':'Format','当前助手':'Current agent','彩壳配色':'TintShell palette','分享卡片':'Share card','复制内容':'Copy',
    '导出内容':'File contents','彩壳配色分享卡':'TintShell palette card','查看安装步骤与可用主题包 →':'View installation steps and packages →',
    '保存带动效、组件和贴纸的完整作品 →':'Save a project with motion, styles, and stickers →','下载文件':'Download file',
    '选择 Agent':'Choose an agent',
    '预览使用模拟内容。编辑器或终端配色仅影响宿主支持的区域，助手自绘界面可能保持原样。':'Previews use sample content. Editor or terminal colors apply to supported areas of the host. Custom agent panels may look different.',
    '搜索 Agent':'Find an agent','搜索名称，例如 Cursor、Kimi、OpenCode':'Search for Cursor, Kimi, OpenCode…',
    '社区主题':'Community gallery','点击作品即可改色或另存。打开原作链接可以分享该版本。':'Pick a palette to remix or save it. Use the original link to share that version.',
    '投稿指南 ↗':'Submission guide ↗','搜索主题或作者':'Find a theme or author','制作我的投稿文件':'Prepare a submission',
    '公开署名':'Public name','使用昵称即可':'A nickname is fine','改编来源':'Remix of','独立配色或基于内置预设':'Original or based on a preset',
    '文件包含署名、改编来源、主题名、八个色值和预览设置。请检查主题名和署名，不要填写隐私信息。此处只下载文件，不会上传或公开。':'The file includes your public name, remix source, theme name, eight colors, and preview settings. Omit private details. This step downloads a file without uploading or publishing it.',
    '去 GitHub 投稿 ↗':'Contribute on GitHub ↗','下载投稿 JSON':'Download submission JSON',
    '专用主题与配色':'Native themes and colors','通过编辑器配色':'Editor profiles','仅终端配色':'Terminal profiles',
    '编辑器':'Editors','终端':'Terminals','分享与网页':'Sharing and web',
    '背景':'Background','面板':'Panel','正文':'Text','次要文字':'Secondary','强调':'Accent','语法':'Syntax','新增':'Added','删除':'Removed',
    '暮色山岚':'Dusk','水墨江南':'Ink wash','深海蓝鲸':'Blue whale','抹茶山谷':'Matcha','敦煌流金':'Dunes','霓虹山城':'Neon city',
    '潮汐夜航':'Tidal Night','晨光浅滩':'Tidal Sunrise','图片取色':'From image',
    '紫藤星幕':'Wisteria Dusk','苔间晨雾':'Mosslight','霓虹兰影':'Neon Orchid','黄沙来信':'Desert Letter',
    '极光驿站':'Aurora Station','插入图片、动图或视频':'Insert media','更换壁纸':'Set wallpaper',
    '仅配色':'Palette only','完整主题':'Full theme','投稿内容':'Submission type',
    '保存配色':'Save palette','完整主题投稿':'Submit a full theme',
    '我已检查全部图层和原始媒体，确认可公开分享，并拥有分享权。':'I checked all layers and original media and have permission to share them publicly.',
    '社区展厅':'Gallery','浏览全部作品 ↗':'Full gallery ↗',
    '浏览器无法保存。可导出彩壳配色文件留存。':'Storage unavailable. Export a palette file to keep your colors.',
    '请输入三位或六位十六进制色值':'Enter a three- or six-digit hex color.',
    '已调整配色，可撤销':'Adjusted colors. You can undo this change.',
    '请填写主题名称':'Enter a theme name.','已保存到「我的」':'Added to Saved.','已复制':'Copied.',
    '已选中内容，请手动复制':'Text selected. Copy it manually.',
    '请选择不超过 20 MB 的 PNG、JPG 或 WebP 图片':'Choose a PNG, JPEG, or WebP file up to 20 MB.',
    '已在本地取色，原图不会写入主题':'Colors extracted locally. The palette excludes the original image.',
    '无法读取图片，请重新选择':'Could not read this image. Try another file.',
    '已导入彩壳配色':'Palette imported.','请选择有效的彩壳配色文件（.tint.json）':'Choose a valid TintShell palette (.tint.json).',
    '署名请使用中英文或数字，可带空格、点、短横线和下划线':'Use Chinese or English letters or numbers. Spaces, dots, hyphens, and underscores are allowed.',
    '已载入完整作品':'Project loaded.','请使用 40 MB 内的有效 .scene.json 作品':'Choose a valid .scene.json project up to 40 MB.',
    '作品无法恢复，已打开默认主题':'Could not restore this project. Opened the default theme.',
    '当前版本没有收录该作品':'This version does not include that palette.',
    '无法处理图片，请缩小图片后再试':'Try a smaller image.',
    '无法识别图片':'Unsupported image.',
    '图片尺寸过大':'Image dimensions exceed the limit.',
    '素材过大，请减少图层数量或缩小贴纸':'Use fewer layers or smaller stickers.',
    'GIF 宽、高和帧间隔必须是 1 到 65535 之间的整数':'GIF dimensions and frame delay must be integers from 1 to 65535.',
    'GIF 至少需要一帧':'A GIF needs at least one frame.',
    'GIF 每帧应为与画布尺寸一致的 RGBA 数据':'Each GIF frame must match the canvas dimensions.'
  };
  const labels={'vscode-settings':'VS Code settings',vscode:'VS Code theme',jetbrains:'JetBrains editor',css:'CSS variables',palette:'TintShell palette',card:'Share card'};
  const tips={
    opencode:'OpenCode V2 JSON with base colors and a dark or light scale. For older versions choose OpenCode V1.',
    'opencode-v1':'OpenCode V1 terminal theme JSON. Choose the format matching your client version.',
    kimi:'Kimi Code CLI theme JSON. Select the file name in /theme. The terminal controls the background.',
    qwen:'Qwen Code theme JSON for ui.theme. Diff colors may vary by version.',
    aider:'Aider YAML snippet for input, output, status, and completions. Merge the color keys you need.',
    hermes:'Hermes Agent YAML skin for prompts, output, and interface colors. The terminal may affect rendering.',
    'vscode-settings':'Merge these color settings into a compatible editor. Custom agent views and standalone windows may keep their own colors.',
    zed:'Zed theme for syntax, panels, and the integrated terminal. The agent panel uses supported editor colors.',
    jetbrains:'An .icls color scheme for IntelliJ Platform editors. Import from editor color scheme settings to change code and line markers. Chat panels use separate styles.',
    iterm2:'iTerm2 .itermcolors preset with foreground, background, cursor, selection, and 16 ANSI colors.',
    ghostty:'A standalone Ghostty theme. Reference the file path in your settings. Existing overrides may take priority.',
    alacritty:'Alacritty TOML color snippet for general.import.',
    kitty:'A standalone kitty color snippet. Include it from your current terminal configuration.',
    pi:'Pi JSON theme for the UI, Markdown, syntax, and tool output. Keep the file name. Your terminal controls the background.',
    gemini:'Gemini CLI custom theme object. Add it to your theme collection and keep the rest of your configuration.',
    vscode:'A color file for a VS Code theme extension to declare. Choose Use theme to download an installable VSIX.',
    'windows-terminal':'One Windows Terminal scheme with foreground, background, and 16 ANSI colors. Select it in a terminal profile.',
    css:'Eight CSS variables for a website or custom agent UI. Use var(--tintshell-text) and the other variables in your stylesheet.',
    card:'A 1080 × 1350 SVG for sharing. To let others edit the colors, share the TintShell palette too.',
    codex:'Copy the entire theme string. In Codex desktop, open Settings → Appearance and import into the matching light or dark theme. Codex derives panel colors and uses built-in syntax highlighting.',
    terminal:'Place the .tmTheme in $CODEX_HOME/themes/ and select it with /theme. This changes syntax and diff colors. The terminal controls the background.',
    claude:'Place the JSON in ~/.claude/themes/ and select it with /theme. Some colors appear only in full-screen mode. Your terminal controls the background.',
    palette:'Use Import palette on another device to restore the name, eight colors, preset artwork, and preview opacity.'
  };
  let language='zh';
  const tr=(zh,en)=>language==='en'?en:zh;
  const ui=zh=>tr(zh,Object.hasOwn(english,zh)?english[zh]:zh);
  const label=(id,fallback)=>tr(fallback,labels[id]||fallback);
  const pref='tintshell.language';
  function set(lang){language=lang==='en'?'en':'zh';}
  function init(doc){
    let saved;
    try{saved=localStorage.getItem(pref);}catch{}
    const params=new URLSearchParams(location.search);
    const requested=[params.get('lang'),doc.body.dataset.locale,saved].find(l=>l==='zh'||l==='en');
    set(requested||(/^zh\b/i.test(navigator.language)?'zh':'en'));
    // Capture template nodes once, before the page renders any user content.
    const updates=[];
    const nodes=doc.createTreeWalker(doc.documentElement,NodeFilter.SHOW_TEXT);
    while(nodes.nextNode()){
      const n=nodes.currentNode;
      if(n.parentNode.matches('script,style,#name'))continue;
      const original=n.nodeValue,key=original.trim();
      if(Object.hasOwn(english,key))updates.push(()=>{n.nodeValue=original.replace(key,()=>ui(key));});
    }
    for(const attr of ['title','aria-label','placeholder','alt','content']){
      for(const node of doc.querySelectorAll('['+attr+']')){
        const original=node.getAttribute(attr);
        if(Object.hasOwn(english,original))updates.push(()=>node.setAttribute(attr,ui(original)));
      }
    }
    const btn=doc.getElementById('language');
    function refresh(){
      doc.documentElement.lang=tr('zh-CN','en');
      updates.forEach(update=>update());
      btn.querySelector('span').textContent=tr('EN','中文');
      btn.setAttribute('aria-label',btn.title=tr('Switch to English','切换至简体中文'));
      btn.lang=tr('en','zh-CN');
    }
    refresh();
    return function toggle(){
      set(tr('en','zh'));
      try{localStorage.setItem(pref,language);}catch{}
      if(params.has('lang')){
        try{
          const url=new URL(location.href);url.searchParams.set('lang',language);
          history.replaceState(history.state,'',url);
        }catch{}
      }
      refresh();
    };
  }
  const samples=['tidal-night','tidal-sunrise','wisteria-dusk','neon-orchid','mosslight','desert-letter','aurora-station'];
  const isSample=({author,slug})=>author==='TintShell'&&samples.includes(slug);
  globalThis.TintLang=Object.freeze({get en(){return language==='en';},get code(){return language;},set,tr,ui,label,init,tips,isSample});
})();
