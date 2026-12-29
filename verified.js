// Reviewed results from disposable GitHub-hosted runners.
globalThis.TintVerified=Object.freeze({
  "codex": {
    "run": 52580388909,
    "version": "26.1218.102019 · Linux",
    "stage": "auth",
    "zh": "ChatGPT 与 Codex 共用桌面启动程序。仅看到登录方式，未进入工作区，未验证推理、模型或权限菜单。",
    "en": "ChatGPT and Codex share this desktop app. Only sign-in choices were visible. Workspace, reasoning, model and permission menus were not reached.",
    "file": "docs/proofs/codex.png",
    "hash": "5011a33396cb"
  },
  "claude": {
    "run": 52582161075,
    "version": "2.1.358",
    "zh": "Claude Code 显示欢迎页，离线连接失败后退出。未进入对话或主题选择。",
    "en": "Claude Code showed its welcome screen and exited after a connection failure offline. Chat and the theme picker were unavailable.",
    "stage": "error",
    "raw": true,
    "file": "docs/proofs/claude.png",
    "hash": "1bafae32a8cd"
  },
  "terminal": {
    "run": 52582161075,
    "version": "0.180.0",
    "zh": "Codex CLI 显示登录方式、设备码和 API 密钥选项。未登录，未核对会话和模型菜单。",
    "en": "Codex CLI showed sign-in methods, device code and API key options. No sign-in, session or model picker was tested.",
    "stage": "auth",
    "raw": true,
    "file": "docs/proofs/terminal.png",
    "hash": "f4707d934687"
  },
  "gemini": {
    "run": 52582461355,
    "version": "0.74.1",
    "zh": "Gemini CLI 显示目录信任提示和文件夹选项。未授予信任，未进入会话。",
    "en": "Gemini CLI displayed the folder trust prompt and choices. No trust was granted or session opened.",
    "stage": "setup",
    "raw": true,
    "file": "docs/proofs/gemini.png",
    "hash": "1f5edff71d7c"
  },
  "pi": {
    "run": 52582161075,
    "version": "1.12.0",
    "stage": "session",
    "raw": true,
    "zh": "离线启动后，底部有输入框、路径、上下文和 unknown 模型入口。未登录或调用模型。",
    "en": "Offline startup showed the prompt, path, context and unknown model indicator. No sign-in or model request.",
    "file": "docs/proofs/pi.png",
    "hash": "073fe5526a27"
  },
  "opencode": {
    "run": 52582461355,
    "version": "2.7.0",
    "zh": "Ctrl+X 再按 M 打开 Free models，显示搜索、免费模型、连接与收藏提示。未选模型，未核对真实会话。",
    "en": "Ctrl+X then M opened Free models with search, free model entries, connection and favorite hints. No model was selected or session tested.",
    "stage": "model",
    "raw": true,
    "file": "docs/proofs/opencode.png",
    "hash": "bffa1d583cb8"
  },
  "opencode-v1": {
    "run": 52582461355,
    "version": "1.19.6",
    "zh": "Ctrl+X 再按 M 打开 Select model，显示搜索、免费标记与提供商列表。未选模型，未核对会话侧栏。",
    "en": "Ctrl+X then M opened Select model with search, Free badges and providers. Model changes and the session sidebar were not tested.",
    "stage": "model",
    "raw": true,
    "file": "docs/proofs/opencode-v1.png",
    "hash": "ba0116a1e346"
  },
  "kimi": {
    "run": 52582161075,
    "version": "2.11.1",
    "zh": "Kimi Code 显示项目信任提示、权限说明和继续或退出选项。未授予信任，未测试工具调用。",
    "en": "Kimi Code showed project trust, permission information and continue or exit choices. No trust was granted or tool used.",
    "stage": "setup",
    "raw": true,
    "file": "docs/proofs/kimi.png",
    "hash": "f6f3b7b63f9a"
  },
  "qwen": {
    "run": 52584782406,
    "version": "0.34.0",
    "stage": "setup",
    "raw": true,
    "crop": true,
    "zh": "提供商选择区的局部实测图，包含 Qwen 账号、QwenCloud、阿里云百炼、第三方和自定义提供商。右侧说明和底部状态栏未收录。未登录或连接模型。",
    "en": "Cropped provider menu with Qwen Account, QwenCloud, Alibaba ModelStudio, third-party and custom providers. The right-hand text and bottom status line are omitted. No sign-in or model connection.",
    "file": "docs/proofs/qwen.png",
    "hash": "7ec4bd65db4a"
  },
  "aider": {
    "run": 52582161075,
    "version": "0.86.2",
    "zh": "Aider 提示未指定模型并询问是否登录。未登录，未核对编辑器与差异输出。",
    "en": "Aider reported no model and offered sign-in. Authentication, editing and diff output were not tested.",
    "stage": "auth",
    "raw": true,
    "file": "docs/proofs/aider.png",
    "hash": "fa83d0ecbf60"
  },
  "hermes": {
    "run": 52582161075,
    "version": "0.19.0",
    "zh": "Hermes 显示首次配置提示和 hermes setup 命令。未开始设置或核对会话。",
    "en": "Hermes displayed a first-run prompt and the hermes setup command. Setup and chat were not entered.",
    "stage": "setup",
    "raw": true,
    "file": "docs/proofs/hermes.png",
    "hash": "4aa2a09b5f06"
  },
  "cursor": {
    "run": 52581541974,
    "version": "3.0.16",
    "stage": "auth",
    "zh": "与同版原始设置对照，账号页底色和「Sign Up」按钮已变色。未登录，未验证编辑器或对话面板。",
    "en": "A clean control confirmed the account screen background and Sign Up button changed. The signed-in editor and chat panel remain unverified.",
    "file": "docs/proofs/cursor.png",
    "hash": "c32e0230842a",
    "baseline": {
      "file": "docs/proofs/cursor-baseline.png",
      "hash": "f116eb21fe84"
    }
  },
  "windsurf": {
    "run": 52580879406,
    "version": "1.0.5",
    "stage": "setup",
    "zh": "官方历史版欢迎页显示暮色山岚底色和「Get started」按钮强调色。未进入编辑器或 Cascade 面板。",
    "en": "The archived Windsurf build showed the dusk background and accent on Get started. The editor and Cascade panel were not reached.",
    "file": "docs/proofs/windsurf.png",
    "hash": "6d94f368d2a2"
  },
  "trae": {
    "run": 52580879406,
    "version": "CN 2.3.17110 (1.107.1)",
    "stage": "setup",
    "zh": "中国版首次启动欢迎页未命中四种测试色。尚未验证编辑器、助手或国际版。",
    "en": "The TRAE CN welcome page showed none of the four sampled colors. The editor, assistant and international build remain unverified.",
    "file": "docs/proofs/trae.png",
    "hash": "21abdb234b98"
  },
  "kiro": {
    "run": 52580879406,
    "version": "1.7.54",
    "stage": "auth",
    "zh": "登录页的「Sign in」按钮显示彩壳强调色，背景保留原色。未登录，未验证编辑器或助手。",
    "en": "The sign-in button matched the accent. The page background retained its original color. The signed-in editor and assistant were not tested.",
    "file": "docs/proofs/kiro.png",
    "hash": "55ca6412c9c1"
  },
  "antigravity": {
    "run": 52581541974,
    "version": "1.23.2",
    "stage": "setup",
    "zh": "同版空窗口对照确认欢迎页背景和「Next」按钮变色。未进入编辑器或 Agent 面板。",
    "en": "An empty-window control confirmed the welcome background and Next button changed. The editor and agent panel were not reached.",
    "file": "docs/proofs/antigravity.png",
    "hash": "c2ca45173271",
    "baseline": {
      "file": "docs/proofs/antigravity-baseline.png",
      "hash": "23f2fd51eeaa"
    }
  },
  "copilot": {
    "run": 52581568026,
    "version": "0.79.0",
    "zh": "VS Code 内置 Copilot 欢迎页显示添加模型和登录入口，与原生 Chat 共用界面。宿主配色生效，未确认扩展激活或联网对话。",
    "en": "Bundled Copilot shows Add Models and Sign In in the shared native Chat panel. Host colors verified. Extension activation unconfirmed. Online chat untested.",
    "stage": "auth",
    "file": "docs/proofs/copilot.png",
    "hash": "ab002ed0373d"
  },
  "cline": {
    "run": 52581568026,
    "version": "4.1.30",
    "zh": "左侧 Cline 首次设置页显示模型来源、本地模型和自带密钥选项。宿主配色生效，未配置模型或验证对话。",
    "en": "The Cline setup panel on the left lists providers, local models and personal API keys. Host colors verified. Model setup and chat untested.",
    "stage": "setup",
    "file": "docs/proofs/cline.png",
    "hash": "ba1b06f8fd2e"
  },
  "continue": {
    "run": 52581568026,
    "version": "2.0.0",
    "zh": "左侧 Continue 显示输入框、模型选择入口和空白 API 密钥配置区。宿主配色生效，未连接模型或验证对话。",
    "en": "Continue shows a composer, model picker and blank API key fields on the left. Host colors verified. Provider connections and chat untested.",
    "stage": "model",
    "file": "docs/proofs/continue.png",
    "hash": "aa3ca7877a1a"
  },
  "kilo": {
    "run": 52581568026,
    "version": "7.11.3",
    "zh": "左侧 Kilo Code 首次设置页显示自主程度选项、输入框和未配置提供商状态。宿主配色生效，未更改权限或验证对话。",
    "en": "Kilo Code opens on the left with autonomy options, a composer and no providers configured. Host colors verified. Permissions unchanged and chat untested.",
    "stage": "setup",
    "file": "docs/proofs/kilo.png",
    "hash": "eb816fe64ede"
  },
  "roo": {
    "run": 52581568026,
    "version": "3.54.0",
    "zh": "官方归档版 Roo Code 左侧欢迎页显示开始使用与导入设置。宿主配色生效，未导入配置或验证对话。",
    "en": "The archived Roo Code release shows Get Started and Import Settings in the left pane. Host colors verified. Settings import and chat untested.",
    "stage": "setup",
    "file": "docs/proofs/roo.png",
    "hash": "a35cdacb9190"
  },
  "augment": {
    "run": 52581568026,
    "version": "0.904.1",
    "zh": "左侧 Augment 登录卡片和状态栏标记。宿主配色生效，未验证登录后对话。",
    "en": "Augment shows a sign-in card on the left and a status bar badge. Host colors verified. Signed-in chat untested.",
    "stage": "auth",
    "file": "docs/proofs/augment.png",
    "hash": "26b9074f1ac2"
  },
  "gemini-assist": {
    "run": 52581568026,
    "version": "2.113.0",
    "zh": "左侧 Gemini Code Assist 登录页与离线提示。宿主配色生效，未验证联网对话。",
    "en": "Gemini Code Assist opens its sign-in panel on the left with an offline notice. Host colors verified. Online chat untested.",
    "stage": "auth",
    "file": "docs/proofs/gemini-assist.png",
    "hash": "58fff3816a92"
  },
  "amazon-q": {
    "run": 52581568026,
    "version": "2.13.0",
    "zh": "左侧 Amazon Q 登录页显示 Builder ID、Identity Center 和插件支持期限提醒。宿主配色生效，未验证登录后对话。",
    "en": "Amazon Q shows Builder ID and Identity Center options on the left with a support notice. Host colors verified. Signed-in chat untested.",
    "stage": "auth",
    "file": "docs/proofs/amazon-q.png",
    "hash": "e55a7296d7a7"
  },
  "codex-ide": {
    "run": 52581568026,
    "version": "26.1218.102019",
    "zh": "VS Code 右侧 Chat / Codex 标签，已显示 ChatGPT 登录与 API 密钥入口。宿主配色生效，未验证登录后对话。",
    "en": "VS Code shows the Codex tab beside Chat on the right with ChatGPT and API key options. Host colors verified. Signed-in chat untested.",
    "stage": "auth",
    "file": "docs/proofs/codex-ide.png",
    "hash": "ad84190e9c4a"
  },
  "claude-ide": {
    "run": 52581568026,
    "version": "2.1.358",
    "zh": "VS Code 右侧 Claude Code 标签显示订阅、Console 和云平台登录选项。宿主配色生效，未验证登录后会话。",
    "en": "The Claude Code tab on the right offers subscription, Console and cloud sign-in. Host colors verified. Signed-in chat untested.",
    "stage": "auth",
    "file": "docs/proofs/claude-ide.png",
    "hash": "3b25ae2d5ce5"
  },
  "vscode-agent": {
    "run": 52581568026,
    "version": "1.151.1",
    "zh": "VS Code 右侧原生 Chat 的 Agent、模型和登录入口，与 Copilot 共用界面。宿主配色生效，未验证任务执行。",
    "en": "The native Chat panel on the right shows Agent, model and sign-in controls shared with Copilot. Host colors verified. Task execution untested.",
    "stage": "setup",
    "file": "docs/proofs/vscode-agent.png",
    "hash": "fd75c32d3a62"
  },
  "zed": {
    "run": 52581952054,
    "version": "1.33.0",
    "stage": "session",
    "zh": "受限模式下，左侧 Agent 面板含空输入框和模型入口，右侧为 TypeScript。对照确认面板、编辑区底色和语法高亮变色。未登录或发送消息。",
    "en": "Restricted Mode showed the agent panel on the left with an empty composer and model picker, and TypeScript on the right. A control confirmed panel, editor and syntax colors changed. No sign-in or message was sent.",
    "file": "docs/proofs/zed.png",
    "hash": "04b1369f2af0",
    "baseline": {
      "file": "docs/proofs/zed-baseline.png",
      "hash": "e5bc1ad3a461"
    }
  },
  "junie": {
    "run": 52580879406,
    "version": "IDEA 2026.3.2 + Junie 263.2144.30",
    "stage": "setup",
    "zh": "已将 Junie 和配色文件放入独立目录。IDEA 停在用户协议页，未同意条款，未验证插件加载、配色或面板。",
    "en": "Staged Junie and the color scheme in a fresh profile. IDEA stopped at its user agreement. No terms were accepted. Plugin activation, colors and panel remain unverified.",
    "file": "docs/proofs/junie.png",
    "hash": "52495cc7f446"
  },
  "jetbrains-ai": {
    "run": 52580879406,
    "version": "IDEA 2026.3.2 + AI Assistant 263.9005.84",
    "stage": "setup",
    "zh": "已将 AI Assistant 和配色文件放入独立目录。IDEA 停在用户协议页，未同意条款，未验证插件加载、配色或面板。",
    "en": "Staged AI Assistant and the color scheme in a fresh profile. IDEA stopped at its user agreement. No terms were accepted. Plugin activation, colors and panel remain unverified.",
    "file": "docs/proofs/junie.png",
    "hash": "52495cc7f446"
  },
  "copilot-jb": {
    "run": 52580879406,
    "version": "IDEA 2026.3.2 + Copilot 1.23.1-261",
    "stage": "setup",
    "zh": "已将 Copilot 和配色文件放入独立目录。IDEA 停在用户协议页，未同意条款，未验证插件加载、配色或面板。",
    "en": "Staged Copilot and the color scheme in a fresh profile. IDEA stopped at its user agreement. No terms were accepted. Plugin activation, colors and panel remain unverified.",
    "file": "docs/proofs/junie.png",
    "hash": "52495cc7f446"
  },
  "copilot-cli": {
    "run": 52582161075,
    "version": "1.0.129",
    "zh": "GitHub Copilot CLI 显示目录信任选项和模型切换提示。未授权目录，也未打开模型选择器。",
    "en": "GitHub Copilot CLI showed folder trust options and a model switching hint. No trust was granted or model picker opened.",
    "stage": "setup",
    "raw": true,
    "file": "docs/proofs/copilot-cli.png",
    "hash": "4a8bd1fb2910"
  },
  "cursor-cli": {
    "run": 52582161075,
    "version": "2026.12.23-045d656",
    "zh": "Cursor Agent 显示登录提示。未登录，未核对对话、模式和模型菜单。",
    "en": "Cursor Agent displayed its sign-in prompt. Chat, mode selection and models were not tested.",
    "stage": "auth",
    "raw": true,
    "file": "docs/proofs/cursor-cli.png",
    "hash": "bdeca924afd9"
  },
  "openclaw": {
    "run": 52582461355,
    "version": "2026.12.23",
    "zh": "OpenClaw TUI 显示代理和会话状态，提示缺少配置和网关后退出。未启动网关或连接会话。",
    "en": "OpenClaw TUI showed agent and session status, then exited with no configuration or gateway. No gateway was started or session connected.",
    "stage": "error",
    "raw": true,
    "file": "docs/proofs/openclaw.png",
    "hash": "234f49b205b8"
  },
  "droid": {
    "run": 52582161075,
    "version": "1.42.0",
    "zh": "Droid 显示 Factory CLI 欢迎页、登录选项和快捷键提示。未登录，未核对模型或权限菜单。",
    "en": "Droid showed the Factory CLI welcome screen, sign-in options and key hints. No sign-in, model menu or permissions menu was tested.",
    "stage": "auth",
    "raw": true,
    "file": "docs/proofs/droid.png",
    "hash": "a6bba95f77de"
  },
  "goose": {
    "run": 52582161075,
    "version": "1.64.0",
    "zh": "Goose 显示匿名使用数据共享询问。未作选择、配置提供商或开始会话。",
    "en": "Goose asked whether to share anonymous usage data. No choice was submitted, provider configured or session opened.",
    "stage": "setup",
    "raw": true,
    "file": "docs/proofs/goose.png",
    "hash": "f288d8564458"
  },
  "amp": {
    "run": 52582161075,
    "version": "0.0.1798560054-gadc556",
    "zh": "Amp 显示登录和 API 密钥提示。未提供凭证，未核对线程和工具栏。",
    "en": "Amp showed login and API key prompts. No credentials were provided, and threads and tools were not tested.",
    "stage": "auth",
    "raw": true,
    "file": "docs/proofs/amp.png",
    "hash": "dea38e8ed802"
  },
  "crush": {
    "run": 52582461355,
    "version": "1.2.1",
    "zh": "Crush 启动时直接显示提供商和模型选择页，左列可见 DeepSeek、Kimi 和 GLM。未选择、认证或测试会话。",
    "en": "Crush opened on its provider and model chooser with DeepSeek, Kimi and GLM in the left column. Selection, authentication and chat were not tested.",
    "stage": "model",
    "raw": true,
    "file": "docs/proofs/crush.png",
    "hash": "ae0ba95b5a9f"
  },
  "dsh": {
    "run": 52574510974,
    "version": "Web 0.4.0-rc.2",
    "stage": "session",
    "zh": "空工作区的新会话。拖动插件滑块，已验证标签、强调色和壁纸切换。未发送消息。",
    "en": "New session in an empty workspace. Dragging the plugin slider changed the label, accent and wallpaper. No messages sent.",
    "file": "docs/dsh-before.png",
    "hash": "c54ac75e08c2"
  },
  "chatgpt": {
    "run": 52580388909,
    "version": "26.1218.102019 · Linux",
    "stage": "auth",
    "zh": "ChatGPT 与 Codex 共用桌面启动程序。仅看到登录方式，未进入工作区，未验证推理、模型或权限菜单。",
    "en": "ChatGPT and Codex share this desktop app. Only sign-in choices were visible. Workspace, reasoning, model and permission menus were not reached.",
    "file": "docs/proofs/codex.png",
    "hash": "5011a33396cb"
  }
});
