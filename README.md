# TintShell 彩壳

**[打开在线设计器](https://jiaqinq.github.io/tintshell/)** · [社区投稿](COMMUNITY.md) · [Agent 接口](AGENTS.md) · [配色目录 JSON](https://jiaqinq.github.io/tintshell/catalog.json) · [导出指南](FORMATS.md)

从一张图或一套社区主题开始，为编程助手调出自己的配色。切换对话、代码、差异和日志，看看同一组颜色在不同场景下是否好读。你可以把配色交给朋友或 Agent 继续修改。

TintShell is an offline-capable theme designer for coding agents. Remix palettes in the browser or with the Node.js CLI, then export the results for manual use.

[![彩壳设计器，左侧选择主题，中间预览编程助手，右侧编辑颜色并检查对比度](docs/preview.png)](https://jiaqinq.github.io/tintshell/)

## 试着改一套主题

1. 在「精选」里选一套内置配色，或打开「主题库 → 社区」，搜索团队示例「潮汐夜航」。点击作品即可改色。也可以拖入一张 PNG、JPEG 或 WebP 图片，在浏览器内取色，单张限 20 MB。
2. 在「配色编辑」里改背景、正文或强调色，切换到「差异」检查新增和删除是否容易区分。「对比度检查 → 自动调整」可以修复低对比度颜色，调整后可以撤销。
3. 点「保存主题」存到当前浏览器的「我的」。跨设备或想让别人接着改，选「导出主题 → 彩壳配色」，把 `.tint.json` 发给对方，用「导入配色」打开。只想展示效果，可以导出 SVG 分享卡片。

**点「更多 Agent」按名称搜索。** 38 个入口包括 11 个专用主题或配色选项、20 个编辑器映射、7 个终端映射。OpenCode V1/V2 分开列出。Cursor、Windsurf 和 Copilot 等按宿主提供配色建议，自绘面板或应用固定色可能保持不变。所有预览均使用虚构样例，未在每个客户端实机导入。

对比度检查取前景色与纯色背景、面板对比度的较低值，正文目标为 4.5∶1，次要文字参考 3∶1。实际字体、透明度、终端设置和客户端版本都会影响显示。

编辑器无需登录或 API 密钥，不读取真实会话或客户端配置，也不会安装、启用主题。图片在本地处理，当前页面的撤销历史可能暂留图片。收藏、配色文件和分享卡片均不包含用户原图。图片取色的配色重新导入后，预览会使用渐变背景。

## 分享与社区投稿

打开「主题库 → 社区 → 制作我的投稿文件」，填写公开昵称，确认改编来源，点击「下载投稿 JSON」。**下载只在本地生成文件。** 投稿文件比普通配色多了署名和来源，公开前请检查主题名称与昵称。

按[投稿指南](COMMUNITY.md)在 [community/](https://github.com/jiaqinq/tintshell/tree/main/community) 新增一份 JSON，并提交 Pull Request。可对照团队示例 [潮汐夜航](community/tidal-night.json) 和它的浅色改编 [晨光浅滩](community/tidal-sunrise.json) 查看来源字段。社区展示随站点发布更新，离线副本保留下载时的作品。

## 23 种导出

试一下 [OpenCode V2](https://jiaqinq.github.io/tintshell/#agent/opencode)、[Kimi Code CLI](https://jiaqinq.github.io/tintshell/#agent/kimi)、[Cursor 编辑器配色](https://jiaqinq.github.io/tintshell/#agent/cursor)，或者[直接逛社区](https://jiaqinq.github.io/tintshell/#community)。

| 用途 | CLI 标识 | 生成内容与使用范围 |
| --- | --- | --- |
| Codex 桌面版 | `codex` | 一行主题串，供外观设置手动导入 |
| Claude Code | `claude` | 主题 JSON，包含提示框、消息和状态色 |
| Codex CLI | `terminal` | `.tmTheme`，用于代码高亮和差异底色 |
| Gemini CLI | `gemini` | 单个自定义主题 JSON 对象 |
| Pi | `pi` | 终端界面、工具输出、语法与 HTML 导出颜色 |
| OpenCode | `opencode`、`opencode-v1` | 区分 V2 和 V1 的主题 JSON |
| Kimi Code CLI、Qwen Code | `kimi`、`qwen` | 各自的 JSON 配色文件 |
| Aider、Hermes Agent | `aider`、`hermes` | YAML 配色片段或皮肤文件 |
| 编辑器配色 | `vscode-settings`、`zed`、`jetbrains` | 设置片段、Zed 主题、IntelliJ 平台 .icls 文件 |
| 更多终端 | `iterm2`、`ghostty`、`alacritty`、`kitty` | 各终端的颜色预设或主题配置片段 |
| VS Code 兼容编辑器 | `vscode` | 供主题扩展引用的颜色文件，需由扩展声明 |
| Windows Terminal | `windows-terminal` | 单个配色方案，含 16 个 ANSI 色 |
| 网页或自建界面 | `css` | 八个 `--tintshell-*` 变量，供样式表引用 |
| 继续编辑 | `palette` | `.tint.json`，含八个色值、名称、插画标识和预览不透明度 |
| 展示配色 | `card` | 1080 × 1350 的独立 SVG 分享卡片 |

壁纸和预览不透明度不会写入客户端主题。项目测试覆盖导出结构，尚未在真实客户端逐项验证导入效果。使用前请查看[各格式的手动导入说明和限制](FORMATS.md)，保留原设置，避免用主题文件覆盖整个应用配置。

## 给 Agent 和脚本使用

[catalog.json](https://jiaqinq.github.io/tintshell/catalog.json) 提供预设、社区主题及来源、导出目标。选择 `presets[i]` 或 `community[i].theme` 作为 `theme`，与 `"format": "tintshell-v1"` 组成配色文档，按 [JSON Schema](https://jiaqinq.github.io/tintshell/theme.schema.json) 校验后即可在网页导入。

在仓库根目录使用 Node.js 22。下面两条管道分别检查改编配色的对比度，以及从内置预设生成网页 CSS。

```sh
node cli.cjs agents
node cli.cjs pick tidal-night | node cli.cjs edit --name "Tide" --accent "#8ECFFF" | node cli.cjs check
node cli.cjs create ink | node cli.cjs fix | node cli.cjs export css
```

CLI 通过标准输入和输出交换数据。`preview` 可生成预载配色的离线 HTML，`draft` 可生成投稿草稿。参见 [AGENTS.md](AGENTS.md) 或运行 `node cli.cjs --help` 查看参数、退出码和示例。

## 离线使用、构建与验证

将[在线设计器](https://jiaqinq.github.io/tintshell/)的页面源码另存为 `TintShell.html`，双击即可离线使用。页面内嵌六幅原创插画、编辑器和当次发布的社区数据。

也可以下载[仓库源码](https://github.com/jiaqinq/tintshell)，在根目录运行以下命令。常规构建和单元测试无需安装依赖。

```sh
node --test
node build.cjs
node site.cjs
```

`build.cjs` 生成单文件版 `dist/TintShell.html`。`site.cjs` 生成静态站目录 `public/`，其中含 `index.html`、`catalog.json` 和 `theme.schema.json`。直接打开源码中的 `index.html` 也能编辑，社区数据在构建时嵌入。

可选的[浏览器回归测试](tests/browser.cjs)使用本机 Chrome 和临时离线浏览器环境，覆盖 12 种窗口尺寸、五类预览、四个场景、取色、下载回读与改编来源。窗口模拟无法验证手机实机表现。先构建单文件版，再运行以下命令。

```sh
npm install --prefix .qa --no-save --no-package-lock --ignore-scripts playwright-core@1.56.1
node tests/browser.cjs
```
