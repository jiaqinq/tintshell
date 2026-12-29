// The notes describe TintShell's simulation. Links document related features,
// not a guarantee of layout or availability in any specific client release.
(() => {
  'use strict';
  const notes={
    "codex":[
      "左侧显示项目和会话。参考官方 Windows 示意，输入框内底行放置模型和推理入口，下方显示环境、权限和分支。滑块是彩壳示例，未实测登录后的菜单。",
      "The Windows reference shows model and reasoning controls inside the composer, with environment, permissions and branch below it. The slider is a design sample. Signed-in menus are unverified.",
      "https://learn.chatgpt.com/docs/models?surface=app"],
    "claude":[
      "对话下方显示输入行和模式提示。工具结果使用简化的代码块，未核对各权限模式的提示文案。",
      "The prompt and mode hint sit below the transcript. Tool results use a simplified code block. Permission prompts for individual modes are unverified.",
      "https://code.claude.com/docs/en/interactive-mode"],
    "terminal":[
      "顶部显示模型和目录，底部显示输入行与剩余上下文。状态栏采用固定样例，未核对自定义字段。",
      "Model and directory appear above the transcript. The prompt and remaining context sit below it. The status line is a fixed example. Custom fields are unverified.",
      "https://learn.chatgpt.com/docs/codex/cli"],
    "gemini":[
      "标题在上，工具结果居中，输入框和目录提示在下。标题图形为示意，未核对不同终端的换行。",
      "A heading sits above tool results, with the prompt and directory below. The heading is illustrative. Wrapping across terminals is unverified.",
      "https://geminicli.com/docs/cli/commands/"],
    "pi":[
      "输入框下方是路径与模型状态。已在隔离窗口验证主题选择及 WezTerm 动图，工具输出和用量为示例，未验证模型会话。",
      "Path and model status sit below the prompt. An isolated window confirmed theme selection and a WezTerm animation. Tool output and usage are samples. No model session was tested.",
      "https://github.com/earendil-works/pi/blob/main/packages/coding-agent/README.md"],
    "opencode":[
      "上方是会话标签，底部输入区显示 Build。V2 预览省略侧栏，未核对各版本的快捷键。",
      "Session tabs sit above the chat and Build appears in the bottom composer. This V2 layout omits the sidebar. Shortcut variations are unverified.",
      "https://opencode.ai/docs/cli/tui/"],
    "opencode-v1":[
      "顶部显示会话摘要，右侧列出上下文和文件。V1 侧栏内容为示例，未核对窄屏折叠行为。",
      "The session summary sits above the chat, with context and files on the right. The V1 sidebar uses sample data. Narrow-screen behavior is unverified.",
      "https://opencode.ai/docs/themes/"],
    "kimi":[
      "顶部显示项目，底部列出模型与确认策略。权限名为示例，未核对工具调用时的确认框。",
      "Project details appear at the top and model and approval labels at the bottom. The labels are examples. Tool approval dialogs are unverified.",
      "https://moonshotai.github.io/kimi-cli/en/guides/interaction.html"],
    "qwen":[
      "输入行在工具结果下方，底部显示快捷键和用量。上下文数字为示例，未核对命令补全菜单。",
      "The prompt follows the tool result, with shortcuts and usage below. Context usage is illustrative. Command suggestions are unverified.",
      "https://qwenlm.github.io/qwen-code-docs/en/users/features/status-line/"],
    "aider":[
      "启动信息在上，已选文件紧靠底部输入行。编辑结果已缩短，未核对不同编辑格式的差异显示。",
      "Startup details sit at the top and selected files just above the prompt. Edit output is abbreviated. Diffs across edit formats are unverified.",
      "https://aider.chat/docs/usage/commands.html"],
    "hermes":[
      "回复和工具输出显示在带标题的框内，底部为输入行。边框为示意，未核对不同皮肤下的排版。",
      "Replies and tool results share a labeled box above the prompt. Borders are illustrative. Layouts across skins are unverified.",
      "https://hermes-agent.nousresearch.com/docs/user-guide/cli"],
    "cursor":[
      "中央是编辑器，右侧 Agent 面板在输入框上方显示 Review。只模拟单个会话，未核对多助手布局。",
      "The editor sits in the center. Review appears above the composer in the right Agent panel. Only one session is shown. Multi-agent layouts are unverified.",
      "https://cursor.com/changelog/side-chat"],
    "windsurf":[
      "右侧 Cascade 面板在回复内显示检查点，底部是输入框。改动合并为一条，未核对回退对话框。",
      "Cascade sits on the right with a checkpoint in the reply and a composer below. Edits are grouped. Revert dialogs are unverified.",
      "https://docs.windsurf.com/windsurf/cascade/cascade"],
    "trae":[
      "右侧提供 Chat 和 Builder 标签，底部输入区显示上下文入口。未核对 SOLO 工作区。",
      "Chat and Builder tabs appear on the right, with a context control in the bottom composer. The SOLO workspace is unverified.",
      "https://www.trae.ai/changelog"],
    "kiro":[
      "右侧显示任务回复和输入区。使用通用编辑器布局，未核对规格文档和任务列表的交互。",
      "Replies and the composer appear on the right in a shared editor layout. Spec pages and task-list interactions are unverified.",
      "https://kiro.dev/docs/ide/chat/"],
    "antigravity":[
      "中央编辑器旁模拟右侧助手面板。仅展示单文件改动，未核对多任务管理窗口。",
      "A simulated agent pane sits to the right of the editor. It shows a single-file change. The task manager window is unverified.",
      "https://antigravity.google/docs/ide/agent-side-panel/"],
    "copilot":[
      "右侧 Chat 面板在输入区上方显示文件改动。隔离窗口已验证 VS Code 编辑器配色，未验证登录后的 Copilot 对话和按钮位置。",
      "Chat sits on the right with file changes above the composer. An isolated window confirmed VS Code editor colors. Signed-in Copilot chat and button positions are unverified.",
      "https://code.visualstudio.com/docs/agent-customization/language-models"],
    "cline":[
      "左侧任务面板与右侧代码并排，输入区显示 Plan 和 Act。停靠位置可调整，未核对逐项批准控件。",
      "Tasks appear on the left beside the code, with Plan and Act in the composer. Docking can differ. Per-action approval controls are unverified.",
      "https://docs.cline.bot/usage/ide"],
    "continue":[
      "左侧助手输入区显示文件引用，右侧是代码。未核对行内编辑和自动补全浮层。",
      "The assistant on the left shows file context and the code sits on the right. Inline edits and completion overlays are unverified.",
      "https://docs.continue.dev/ide-extensions/agent/quick-start"],
    "kilo":[
      "左侧面板从上到下排列消息、文件改动和输入框。使用示例会话，未核对任务队列。",
      "The left pane stacks messages, file changes and the composer. It shows one sample session. The task queue is unverified.",
      "https://kilo.ai/docs/code-with-ai/agents/chat-interface"],
    "roo":[
      "左侧显示任务记录，输入区附带模式入口。仅模拟部分模式，未核对各插件版本的按钮顺序。",
      "Task history appears on the left with a mode control at the prompt. Only selected modes are shown. Button order across releases is unverified.",
      "https://github.com/RooCodeInc/Roo-Code-Docs/blob/main/docs/basic-usage/the-chat-interface.md"],
    "augment":[
      "左侧对话面板把文件摘要放在输入区上方。仅模拟单文件上下文，未核对索引状态和上下文选择器。",
      "The left chat pane shows a file summary above the composer. Only one context file is shown. Indexing indicators and context pickers are unverified.",
      "https://docs.augmentcode.com/setup-augment/vscode-keyboard-shortcuts"],
    "gemini-assist":[
      "左侧面板上方显示 Chat 和 Agent 标签，输入框位于对话下方。未核对编辑区的行内建议控件。",
      "The left pane shows Chat and Agent tabs above the conversation and a composer below. Inline suggestion controls in the editor are unverified.",
      "https://developers.google.com/gemini-code-assist/docs/use-agentic-chat-pair-programmer"],
    "amazon-q":[
      "左侧聊天区下方是文件上下文与输入框。模式标签为示意，未核对命令菜单和登录引导。",
      "File context and the composer sit below the left chat pane. Mode labels are illustrative. Commands and sign-in prompts are unverified.",
      "https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/q-in-IDE-chat.html"],
    "codex-ide":[
      "编辑器右侧显示 Chat 和 Codex 标签。文件变更和输入区为示例，未验证云端任务切换或权限菜单。",
      "Chat and Codex tabs sit to the right of the editor. File changes and the composer are examples. Cloud tasks and permissions are unverified.",
      "https://learn.chatgpt.com/docs/ide"],
    "claude-ide":[
      "对话模拟在编辑区右侧独立分栏，输入框位于底部。未核对终端模式和计划审批界面。",
      "A separate pane to the right of the editor shows chat with a bottom composer. Terminal mode and plan approvals are unverified.",
      "https://code.claude.com/docs/en/vs-code-guide"],
    "vscode-agent":[
      "右侧 Chat 面板下方显示 Agent、模型和输入区。未验证发送或工具授权。",
      "The right Chat pane shows Agent and model controls near the composer. Sending and tool approvals are unverified.",
      "https://code.visualstudio.com/docs/agents/run/chat-view"],
    "zed":[
      "左侧 Agent 面板有会话、输入框和选择模型入口，代码编辑区在右侧。未验证外部助手。",
      "The left Agent pane shows a session, composer and model button. The editor is on the right. External agents are unverified.",
      "https://zed.dev/docs/ai/agent-panel"],
    "junie":[
      "右侧任务面板下方是输入框，底部显示运行结果。工具窗口采用通用布局，未核对任务进度视图。",
      "The right task pane includes a bottom composer, with run output below the editor. The progress view is unverified.",
      "https://www.jetbrains.com/help/ai-assistant/junie-agent.html"],
    "jetbrains-ai":[
      "右侧 AI Chat 输入区下方显示模式选择。使用固定会话示例，未核对各 IDE 版本的模型菜单。",
      "AI Chat sits on the right with a mode selector below the prompt. It shows a fixed session. Model menus across IDE versions are unverified.",
      "https://www.jetbrains.com/help/ai-assistant/ai-chat.html"],
    "copilot-jb":[
      "右侧是 Copilot 面板和底部输入框。复用 JetBrains 工具窗口布局，未核对插件版本和停靠位置。",
      "The right Copilot pane has a bottom composer. It shares a JetBrains tool-window layout. Plugin versions and docking positions are unverified.",
      "https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/chat-with-copilot/change-the-chat-model?tool=jetbrains"],
    "copilot-cli":[
      "顶部有 Current、Sessions、Issues 等标签。模型和会话为示例，未实测模型切换。",
      "Current, Sessions and Issues appear at the top. Models and sessions are samples. Model switching is unverified.",
      "https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/choose-a-model"],
    "cursor-cli":[
      "终端输入区显示模式提示。仅模拟单个任务，未核对模式间切换时的确认流程。",
      "A mode hint appears by the terminal prompt. Only one task is shown. Confirmation steps when changing modes are unverified.",
      "https://cursor.com/blog/cli"],
    "openclaw":[
      "顶部是网关和会话，底部是状态、模型与计数。连接数据为示例，未验证真实网关。",
      "Gateway and session labels sit at the top, with status, model and usage below. Connection data is illustrative. No live gateway was tested.",
      "https://docs.openclaw.ai/web/tui"],
    "droid":[
      "输入行下方显示 Normal 和切换 Spec 的提示。执行等级为示例，未核对审批菜单。",
      "Normal and a hint for switching to Spec appear below the prompt. The autonomy level is illustrative. Approval menus are unverified.",
      "https://docs.factory.com/droid-cli/settings"],
    "goose":[
      "连续命令和输出按终端行排列，末尾可见输入行。未核对扩展列表和桌面端。",
      "Commands and output appear in a continuous transcript ending at the prompt. The extension list and desktop app are unverified.",
      "https://goose-docs.ai/docs/guides/goose-cli-commands/"],
    "amp":[
      "顶部显示线程标识，底部显示命令和展开工具的提示。未核对各模式下的快捷键。",
      "The thread label sits above the transcript. Hints for commands and expanding tools appear below it. Shortcuts across modes are unverified.",
      "https://ampcode.com/docs/cli"],
    "crush":[
      "使用 Prism 模型入口。隔离窗口展示了提供商与模型选择页，未进入配置后的对话。",
      "Prism appears in the picker. The isolated run reached provider and model selection. Configured chat is unverified.",
      "https://github.com/charmbracelet/crush"],
    "dsh":[
      "已在 Web 0.4.0-rc.2 核对新会话的居中输入区。彩壳滑块位于工作区选择与输入框之间，拖动切换外观。未登录或验证模型调用。",
      "Verified the centered new-session composer in Web 0.4.0-rc.2. TintShell’s visual slider sits between the workspace selector and input. Signed-in model calls remain unverified.",
      "https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-conversation/src/client/contract/slots.ts"],
    "chatgpt":[
      "模型和推理控件模拟在消息框内。示例档位只改变外观，未核对不同账号、平台和模型对应的菜单。",
      "The model and reasoning controls are simulated inside the message box. Sample levels only change the appearance. Menus by plan, platform and model are unverified.",
      "https://learn.chatgpt.com/docs/models?surface=app"]
  };
  for(const entry of Object.values(notes))Object.freeze(entry);
  globalThis.TintAudit=Object.freeze(notes);

  // Running node audit.js prints the bilingual matrix. Only --write updates it.
  if(typeof module==='undefined'||!module.exports)return;
  module.exports=notes;
  if(require.main!==module)return;
  require('./formats.js');require('./verified.js');
  const profiles=globalThis.TintFormats.profiles;
  const surfaces={dsh:'DeepSeek Harness',chatgpt:'ChatGPT'};
  const group=kind=>Object.keys(profiles).filter(id=>profiles[id].kind===kind);
  const lines=[
    '# 预览界面核对表 · Preview reference',
    '',
    '以下位置描述彩壳宽屏预览，窄屏会折叠部分工具。所有界面均为模拟，消息、状态与操作结果都是示例。表内链接供查阅相关功能，版本、套餐及面板停靠方式可能影响实际布局。',
    '',
    'These positions describe the wide TintShell preview. Narrow screens collapse some controls. Every layout is simulated, with sample messages and results. Links cover related product features. Versions, plans and panel docking can change the actual layout.',
    '',
    '[托管实测](https://github.com/jiaqinq/tintshell/actions/runs/52572544819)覆盖 [VS Code 编辑器颜色](docs/vscode.png)、[独立聊天面板](docs/vscode-live.png)、[Pi 主题选择](docs/pi.png)和 [WezTerm 动图第二帧](docs/pi-second.png)。[DeepSeek Harness 验证](https://github.com/jiaqinq/tintshell/actions/runs/52574510974)记录了[滑动前](docs/dsh-before.png)和[滑动后](docs/dsh-after.png)的真实窗口。未登录或向模型发送消息。',
    '',
    '[Pi 模型空列表 · Empty Pi model list](https://github.com/jiaqinq/tintshell/actions/runs/52581360366) · Ctrl+L',
    '',
    '[Codex Windows 参考图 · Windows reference](https://learn.chatgpt.com/images/codex/windows/codex-windows-light.webp) · [产品记录 · Product notes](https://learn.chatgpt.com/docs/changelog?type=chatgpt-desktop-app)',
    '',
    '同一宿主或使用协议页面可能重复。状态按截图所示，未确认的操作请以目标版本为准。Qwen 只展示提供商选择区域。',
    '',
    'Some profiles share a host or license screen. Evidence covers the visible state only. Qwen shows a crop of the provider menu.',
    '',
    'Hosted tests checked VS Code colors and the separate Live Chat panel, Pi in WezTerm and both ends of a slider in DeepSeek Harness Web. No signed-in model session was tested.'
  ];
  for(const [title,keys] of [
    ['专用主题与配色 · Direct theme profiles',group('direct')],
    ['编辑器面板 · Editor panels',group('editor')],
    ['终端布局 · Terminal layouts',group('terminal')],
    ['其他界面 · Additional layouts',Object.keys(surfaces)]
  ]){
    lines.push('','## '+title,'',
      '| 界面 · Layout | 彩壳模拟与核对范围 | Simulation and limits | 版本与证据 · Evidence |',
      '| --- | --- | --- | --- |');
    for(const id of keys){
      const [zh,en,url]=notes[id];
      const name=profiles[id]?.name||surfaces[id];
      const e=TintVerified[id],label=e.crop?'局部截图 · Crop':'实测图 · Capture';
      const evidence='['+label+']('+e.file+') · [Run](https://github.com/jiaqinq/tintshell/actions/runs/'+e.run+')';
      const before=e.baseline?' · [原始设置 · Default]('+e.baseline.file+')':'';
      lines.push('| '+name+' (`'+id+'`) | '+e.zh+'<br>'+zh+' | '+e.en+'<br>'+en+' | '+e.version+'<br>'+evidence+before+' · [参考 · Reference]('+url+') |');
    }
  }
  lines.push('','---','','更新 [audit.js](audit.js) 后运行 `node audit.js --write` 重新生成此表。',
    'Run `node audit.js --write` after editing the preview notes.','');
  const text=lines.join('\n');
  if(process.argv[2]==='--write'){
    require('node:fs').writeFileSync(require('node:path').join(__dirname,'UI-AUDIT.md'),text);
  }else process.stdout.write(text);
})();
