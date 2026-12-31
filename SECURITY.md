# 安全策略 / Security Policy

## 支持的版本 / Supported versions

安全修复面向 [GitHub Releases](https://github.com/jiaqinq/tintshell/releases/latest) 的最新正式版本和 `main` 分支。较早版本请先升级再复现问题。

Security fixes target the latest published release and the `main` branch. Please upgrade before reporting an issue against an older version.

## 报告漏洞 / Reporting a vulnerability

请使用 GitHub 的私下漏洞报告：打开仓库的 **Security → Report a vulnerability**。不要在公开 issue、讨论或 PR 中披露可利用细节、令牌或个人媒体。

Please use GitHub private vulnerability reporting (**Security → Report a vulnerability** in the repository). Do not post exploit details, tokens, or personal media in public issues, discussions, or pull requests.

报告中请尽量包含：

- 受影响的版本或提交、操作系统与 Node.js 版本；
- 最小复现步骤或输入文件，以及实际影响；
- 如有可能，建议的修复方向。

Please include the affected version or commit, OS and Node.js version, a minimal reproduction or input, the impact, and a suggested fix if you have one. We try to acknowledge reports within 7 days.

## 范围 / Scope

范围内的目标包括：

- 离线设计器、在线站点（`index.html`、`gallery.html`、`catalog.json`）和离线单文件版；
- 命令行接口（`cli.cjs`）、构建与发布脚本、CI 工作流；
- 社区投稿与完整主题的读取、校验和渲染（`community.cjs`、`scene.cjs`、`gallery.cjs`、`site.cjs`）；
- 生成的动态包：DeepSeek Harness 插件（`tintshell-dsh.zip`）、Live Chat VSIX（`tintshell-live-chat.vsix`）、网页皮肤扩展（`TintShell-Web-Skin.zip`）以及 VSIX、ZIP 导出物。

以下内容不在范围内：第三方 Agent、编辑器、终端或浏览器本身；用户自行修改的代码；用户安装插件后的本地配置；社区作品所嵌入媒体本身的版权或隐私争议（请按 [COMMUNITY.md](COMMUNITY.md) 的撤回流程处理）。

Out of scope: third-party agents, editors, terminals, and browsers themselves; locally modified copies; installed plugin configuration; and copyright or privacy disputes about media embedded in community submissions (use the removal process in [COMMUNITY.md](COMMUNITY.md)).

## 安全模型与边界 / Security model and boundaries

- TintShell **不会**探测、启动、安装或修改本机已安装的 Agent、编辑器、终端、插件、凭据或会话，也不会自动应用主题、发送消息或发布投稿。安装与发送始终由用户在对应软件中手动完成。
- 离线设计器不发起网络请求；内容安全策略限制资源来源。在线展厅仅向 GitHub 公开 API 请求下载统计，不附加访客标识、搜索词或作品内容。项目不包含遥测或账号系统。
- 主题与作品文件按不可信输入处理：严格 UTF-8 JSON、字段白名单、大小上限、重复键检查、媒体容器校验（PNG、GIF、JPEG、WebP、MP4、WebM）以及公开文本净化。
- 社区与主题目录只接受普通文件；符号链接和 Windows 目录联接会被拒绝。
- 生成的动态包包含可执行扩展代码，并可能保留原始图片、文字、视频与音轨。生成文件不会安装或上传任何内容；安装前请先审阅。
- 项目不需要也不存储任何 API 密钥或令牌。请勿在投稿、issue、PR 或截图中包含密钥、个人媒体或本机配置。
- 对比度检查只比较文字与纯色背景、面板的比值，不保证所有真实客户端界面满足无障碍标准；预览布局为模拟，客户端显示效果需按版本核对。

TintShell never discovers, launches, installs, or modifies installed agents, editors, terminals, plugins, credentials, or sessions, and it never applies a theme, sends a message, or publishes a submission on its own. Offline pages make no network requests. The online gallery contacts only the public GitHub API for download totals and attaches no visitor identifiers, search terms, or project contents. Theme and project documents are treated as untrusted input with strict UTF-8 JSON, allow-listed fields, size limits, duplicate-key checks, media container validation, and plain-text sanitisation. Community directories reject symbolic links and Windows junctions. Dynamic packages contain executable extension code and may retain original media; review them before manual installation. Contrast checks cover solid backgrounds and panels only, not every real client interface.
