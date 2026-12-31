# TintShell 彩壳

**简体中文** · [English](README.en.md)

彩壳是一款可离线使用的编程助手主题设计器。从图片或社区配色开始，在对话、代码、差异和日志中检查可读性，再为目标软件导出主题。

TintShell is an offline theme designer for coding agents. Preview a palette in chat, code, diffs, and logs, then export a theme for your editor or terminal.

**[打开在线设计器](https://jiaqinq.github.io/tintshell/?lang=zh)** · **[社区展厅](https://jiaqinq.github.io/tintshell/gallery.html?lang=zh)** · [下载离线版](https://github.com/jiaqinq/tintshell/releases/latest) · [社区投稿](COMMUNITY.md) · [Agent 接口](AGENTS.md) · [配色目录 JSON](https://jiaqinq.github.io/tintshell/catalog.json) · [导出指南](FORMATS.md)

[![GitHub 成品文件下载次数](https://jiaqinq.github.io/tintshell/deliveries.svg)](https://github.com/jiaqinq/tintshell/releases)

[![Test and publish TintShell](https://github.com/jiaqinq/tintshell/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/jiaqinq/tintshell/actions/workflows/pages.yml)

徽章仅合计 GitHub 正式发行版的 HTML、JSON、ZIP 和 VSIX 下载次数，约每六小时更新。[查看总数与统计时间](https://jiaqinq.github.io/tintshell/deliveries.json)。重复和自动下载可能计入，不能据此推算人数。彩壳不设置访客标识，不上报访问、编辑、导出或作品内容。

[![彩壳设计器，左侧选择主题，中间预览编程助手，右侧编辑颜色并检查对比度](docs/preview.png)](https://jiaqinq.github.io/tintshell/?lang=zh)

在线版和离线版均支持[简体中文](https://jiaqinq.github.io/tintshell/?lang=zh)与 [English](https://jiaqinq.github.io/tintshell/?lang=en)。首次打开时，中文浏览器默认显示中文，其他语言默认显示英文。可随时在顶部切换，编辑内容会保留，语言偏好仅保存在当前浏览器。

## 按实测窗口设计

打开 [Zed 工作区](https://jiaqinq.github.io/tintshell/?lang=zh#actual/zed)可在「原始设置」和「彩壳实测配色」之间切换。保持「实测」模式切换 Agent，检查各自的版本、页面与范围。也可以直接看 [Codex 桌面启动页](https://jiaqinq.github.io/tintshell/?lang=zh#actual/codex)、[Codex CLI](https://jiaqinq.github.io/tintshell/?lang=zh#actual/terminal) 和 [OpenCode 模型选择](https://jiaqinq.github.io/tintshell/?lang=zh#actual/opencode)。

[双语核对表](UI-AUDIT.md)记录了 40 个界面入口。部分入口共用同一宿主。Codex 和 ChatGPT 桌面端只到登录页，三个 JetBrains 入口只到许可协议。点「设计稿」可修改模拟的会话、代码和差异，日志是彩壳样例。「实测」只展示当次测试结果。未登录的页面和未验证的控件仍需在对应版本核对。

1. 点「目标」选择一个或多个应用。保存完整作品会记住目标。点「导出主题」可以临时改选。45 项选择包含编辑器、终端宿主、插件和通用变量。多选会生成 ZIP，解压后按 `index.json` 使用对应文件。各应用接受的格式和组件不同。
2. 在有模型入口的设计稿里，点击模型名或选择「组件 → 模型弹层」，修改搜索、列表行、选中态和图标。Codex 参考 Windows 布局，模型与推理入口位于输入框内底部，权限和分支在下方。示例列表和滑块不读取账号或更改真实模型。
3. 点「宠物」导入单图或 1536 × 1872 的 8 × 9 动作表，试播九组动作，或插入当前帧作为贴纸。宠物包包含 [Codex 格式](https://github.com/openai/codex/blob/main/codex-rs/tui/src/pets/model.rs)的 `pet.json`、WebP 动作表和可单用的 PNG。已检查导出文件，客户端加载尚未验证。其他软件需要自行支持图片导入。

## 滑动换装

打开[星轨漫游](https://jiaqinq.github.io/tintshell/?lang=zh#theme/orbit-walk)，拖动输入区上方的滑块，体验六套背景、强调色和角色。点「滑动换装」可编辑 2–31 档，自定义角色、背景和六种轨道。保存为完整作品后，可以在[社区展厅](https://jiaqinq.github.io/tintshell/gallery.html?lang=zh#theme/orbit-walk)分享和改编。

点「核对依据」查看当前界面的说明、来源和隔离运行记录。

- [DeepSeek Harness Web](DSH.md) 的插件在输入区上方增加换装滑块。拖动只改变外观，保留模型、推理与权限设置。
- [VS Code 动态聊天](LIVE-VSIX.md) 在独立面板显示动态壁纸和贴纸。主动发送消息时会使用选定模型，可能计费。
- [网页皮肤](WEB-SKIN.md) 提供 Chrome / Edge 扩展，在 ChatGPT、Claude、Gemini 或 Copilot 官网点击图标切换。四站采用离线样例测试，网站更新和内容策略可能限制效果。

「应用到软件 → 动态包」仅生成文件。安装或分享前请审阅可执行代码、原始音轨、元数据和隐藏素材。彩壳不会自动安装。

## 逛社区展厅

[社区展厅](https://jiaqinq.github.io/tintshell/gallery.html?lang=zh)集中展示经审核收录的配色和完整主题。按作品名或作者搜索，筛选深色、浅色、原创或改编作品。每件作品都可以查看署名和来源、复制链接或打开设计器改编。

- **仅配色**可下载 `.tint.json`，在设计器中点「导入配色」打开。
- **完整主题**可点「在线预览」在彩壳设计器画布上查看效果。试试团队示例[极光驿站](https://jiaqinq.github.io/tintshell/gallery.html?lang=zh#theme/aurora-station)，或下载 `.scene.json`，通过「作品存取」导入、修改和保存。

**每件作品的下载次数**按作品标识汇总 GitHub 公开发布的历版配色或完整主题附件下载量。在线预览按需从彩壳站点加载作品，预览和设计器内导出均不计入。统计可能有延迟，重复下载和自动下载都可能计入，无法据此推算使用人数。

展厅打开时会向 GitHub 公开 API 请求下载汇总，页面可见期间会定时刷新。彩壳不会在请求中附加搜索词、作品内容或访客标识。离线设计器不发起网络请求。

## 把主题用到软件里

选好助手和配色，点「导出预览」核对能写入文件的样式，再点「应用到软件」。可展开组件清单查看哪些修改能映射到原生字段、哪些只能留在设计稿。控件布局是模拟的。切换到「实测详情」可以对照固定版本的窗口。

| 目标 | 使用方法 |
| --- | --- |
| Codex、Claude Code、Pi、Gemini CLI 等 | 下载对应文件，按窗口内的指引导入。详见[支持的组件字段](NATIVE.md)及[格式说明](FORMATS.md)。 |
| VS Code 与兼容编辑器 | 选择 [VSIX 主题包](VSIX.md)，在扩展视图中选择「从 VSIX 安装」，再选择主题。仅含颜色声明，不包含运行脚本。 |
| 给终端助手加壁纸和动图 | 在终端类入口选择[壁纸与动态贴纸](TERMINAL.md)，解压后通过独立 WezTerm 窗口使用。开启「动态」后，GIF 保留动画，文字和静态贴纸的动作会转成 GIF。动态 WebP 和视频可转成循环 GIF，视频最多取前 4 秒、32 帧。所有图层显示在终端文字下方。 |
| 一次导出多个目标 | 「下载跨软件配色包」包含 20 个软件和宿主配色文件、一个 VSIX、说明和索引。只取需要的格式。 |

### 真实窗口验证

[隔离实测](https://github.com/jiaqinq/tintshell/actions/runs/52572544819)核对了 [VS Code 1.151.1 的编辑器颜色](docs/vscode.png)、[独立聊天面板](docs/vscode-live.png)和[第二帧](docs/vscode-live-second.png)，以及 [Pi 1.12.0 在 WezTerm 中的主题选择](docs/pi.png)。对照[下一帧](docs/pi-second.png)可以看到壁纸和星形贴纸都在动。[DeepSeek Harness Web 0.4.0-rc.2 实测](https://github.com/jiaqinq/tintshell/actions/runs/52574510974)对比了[拖动前](docs/dsh-before.png)和[拖动后](docs/dsh-after.png)的真实窗口。以上验证均未登录或向模型发送请求。其他客户端的显示效果仍需按版本实测。

## 设计完整界面

试试 [Codex 桌面会话](https://jiaqinq.github.io/tintshell/?lang=zh#agent/codex)、[Claude Code 终端](https://jiaqinq.github.io/tintshell/?lang=zh#agent/claude) 或 [Cursor 编辑器](https://jiaqinq.github.io/tintshell/?lang=zh#agent/cursor)。预览使用虚构消息和模拟工具输出，不读取真实会话。部分助手共用编辑器或终端布局。推理强度和权限选择只用于展示控件外观，不会请求模型、授权或修改客户端。

1. 打开「组件 → 点选美化」，再点击预览中的气泡、代码、图标或输入框。下拉列表前半部分用于统一修改同类控件，后半部分「逐层选择」可定位当前助手、当前场景中的嵌套元素。贴纸不会挡住点选。局部设置优先于同类控件设置。
2. 单独调节颜色、底色浓度、字体、字距、边框、投影和背景模糊。选择「推理强度滑条」还可调轨道、进度和滑块。选择「权限菜单」可展开菜单预览。支持撤销、重做和还原。每份作品最多可为 250 个组件分别设置样式，每个组件可调整多项属性。
3. 可导入 GIF 或动态 WebP 壁纸。「动态」控制插画动效、流式回复和贴纸动画。浏览器启用减少动态效果时默认关闭。
4. 在「贴纸」中添加独立元素。支持 PNG、JPEG、GIF、WebP、AVIF、SVG、MP4、WebM、文字和表情。GIF 和动态 WebP 保留动画，SVG 转为静态图片，视频静音循环预览。可以拖动位置、尺寸和旋转手柄，水平或垂直翻转，调透明度和图层顺序，复制、删除，或铺满画布用作背景。每张图片最多 6 MB，每段视频最多 12 MB，单次导入最多 20 MB，每份作品最多 32 个元素、40 MiB。

| 想保留的内容 | 操作 |
| --- | --- |
| 配色、预设插画标识与预览不透明度 | 「保存配色」保存在此浏览器，或导出彩壳配色 `.tint.json` |
| 组件、模拟选项、场景、动态、壁纸、贴纸与视频 | 「作品存取」保存 `.scene.json`，在同一入口导入继续编辑 |
| 可直接打开的动态演示 | 在线版或单文件版中选择「作品存取 → 导出独立演示」获取 HTML |

**完整作品保留原视频，即使预览静音，原声和元数据仍可能随文件公开。** 分享作品、演示 HTML 和 WezTerm 图层包前请检查内容。仅配色投稿、普通配色和跨软件配色包不包含用户图片或视频。真实客户端只能应用目标格式支持的样式，部分区域、动效和布局可能无法还原。推理强度和权限控件仅模拟外观。

## 试着改一套主题

1. 在「精选」里选一套内置配色，或打开「主题库 → 社区」，搜索团队示例「潮汐夜航」。点击作品即可改色。也可以拖入一张 PNG、JPEG 或 WebP 图片，在浏览器内取色，单张限 20 MB。
2. 在「配色编辑」里改背景、正文或强调色，切换到「差异」检查新增和删除是否容易区分。「对比度检查 → 自动调整」可以修复低对比度颜色，调整后可以撤销。
3. 点「保存配色」存到当前浏览器的「我的」。跨设备或想让别人接着改，选「导出主题 → 彩壳配色」，把 `.tint.json` 发给对方，用「导入配色」打开。只想展示效果，可以导出 SVG 分享卡片。

**点「更多 Agent」按名称搜索。** 38 个入口包括 11 个专用主题或配色选项、20 个编辑器映射、7 个终端映射。OpenCode V1/V2 分开列出。Cursor、Windsurf 和 Copilot 等按宿主提供配色建议，自绘面板或应用固定色可能保持不变。所有预览均使用虚构样例，未在每个客户端实机导入。

对比度检查取前景色与纯色背景、面板对比度的较低值，正文目标为 4.5∶1，次要文字参考 3∶1。实际字体、透明度、终端设置和客户端版本都会影响显示。

编辑器无需登录或 API 密钥，不读取真实会话或客户端配置，也不会安装、启用主题。图片在本地处理，当前页面的撤销历史可能暂留图片。收藏、配色文件和分享卡片均不包含用户原图。图片取色的配色重新导入后，预览会使用渐变背景。

## 分享与社区投稿

在设计器「主题库 → 社区」中展开「制作我的投稿文件」，填写公开昵称，确认改编来源。也可以直接[打开投稿表单](https://jiaqinq.github.io/tintshell/?lang=zh#submit)。

- 默认**仅配色**，投稿 JSON 放入 [community/](https://github.com/jiaqinq/tintshell/tree/main/community)，最大 8 KiB。团队示例[晨光浅滩](community/tidal-sunrise.json)改编自[潮汐夜航](community/tidal-night.json)。
- 选择**完整主题**，投稿文件放入 [scenes/](https://github.com/jiaqinq/tintshell/tree/main/scenes)，最大 40 MiB。壁纸、宠物和贴纸原图、文字、隐藏图层、原视频、音频和元数据都可能公开。请先移除隐私信息和密钥，仅保留有权公开分享和允许改编的素材，再勾选公开确认。

点击「下载投稿 JSON」只会在本地生成带署名和来源的文件。检查文件后，按[投稿指南](COMMUNITY.md)向对应目录提交 GitHub Pull Request。通过审核、合并并部署后，作品才会在展厅公开展示。

## 23 种导出

试一下 [OpenCode V2](https://jiaqinq.github.io/tintshell/?lang=zh#agent/opencode)、[Kimi Code CLI](https://jiaqinq.github.io/tintshell/?lang=zh#agent/kimi)、[Cursor 编辑器配色](https://jiaqinq.github.io/tintshell/?lang=zh#agent/cursor)，或者[在设计器中挑选社区配色](https://jiaqinq.github.io/tintshell/?lang=zh#community)。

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

在仓库根目录使用 Node.js 22。在每条命令前加 `--lang zh` 或 `--lang en`，可切换帮助、内置主题显示名及预览语言，ID 和 JSON 字段名保持不变。

```sh
node cli.cjs --version
node cli.cjs --lang en agents
node cli.cjs --lang zh --help
node cli.cjs pick tidal-night | node cli.cjs edit --name "Tide" --accent "#8ECFFF" | node cli.cjs check
node cli.cjs create ink | node cli.cjs fix | node cli.cjs export css
node cli.cjs create dusk | node cli.cjs make vsix
```

CLI 通过标准输入和输出交换数据。`--version`（或 `-v`）返回包含 `name` 与 `version` 的 JSON；`export` 输出文件内容，`make` 返回 JSON。生成 VSIX 或跨软件配色包时，需将 JSON 中的 `content` 按 Base64 解码后保存。`preview` 可生成预载配色的离线 HTML，`draft` 可生成投稿草稿。参见 [AGENTS.md](AGENTS.md) 或运行 `node cli.cjs --help` 查看参数、退出码和示例。

## 离线使用、构建与验证

从 [GitHub Releases](https://github.com/jiaqinq/tintshell/releases/latest) 下载 `TintShell.html`，双击即可离线使用。页面内嵌六幅原创插画、实测截图、编辑器和当次发布的社区配色。若要离线编辑某件完整主题，请一并下载它的 `.scene.json`。

也可以下载[仓库源码](https://github.com/jiaqinq/tintshell)，在根目录运行以下命令。常规构建和单元测试无需安装依赖。

```sh
node --test
node build.cjs
node site.cjs
```

也可以用 `npm test`、`npm run build`、`npm run site` 运行以上三条命令；无需安装依赖。

`build.cjs` 生成单文件版 `dist/TintShell.html`。`site.cjs` 生成静态站目录 `public/`，其中含设计器 `index.html`、社区展厅 `gallery.html`、`catalog.json` 和 `theme.schema.json`。直接打开源码中的 `index.html` 也能编辑，社区数据在构建时嵌入。

构建后可运行 `npm run check:budget` 核对单文件版、静态站页面、目录与场景文件的体积预算。

[浏览器回归测试](tests/browser.cjs)使用本机 Chrome 和临时离线浏览器环境，覆盖 12 种窗口尺寸、五类预览、四个场景、取色、下载回读与改编来源。CI 在 Ubuntu 上运行同一组测试与[无障碍检查](tests/accessibility-browser.cjs)；本地可选运行。窗口模拟无法验证手机实机表现。先构建单文件版与静态站，再运行 `npm run test:browser`（或逐个运行以下文件）。

```sh
npm install --prefix .qa --no-save --no-package-lock --ignore-scripts playwright-core@1.56.1 axe-core@4.10.3
node tests/browser.cjs
node tests/studio-browser.cjs
node tests/delivery-browser.cjs
node tests/language-browser.cjs
node tests/gallery-browser.cjs
node tests/media-browser.cjs
node tests/profile-browser.cjs
node tests/terminal-motion-browser.cjs
node tests/live-vsix-browser.cjs
node tests/web-skin-browser.cjs
node tests/accessibility-browser.cjs
node tests/i18n-browser.cjs
node tests/keyboard-browser.cjs
node tests/performance-browser.cjs
node tests/workbench-browser.cjs
```

第二组浏览器测试覆盖组件点选、撤销与重做、滑条和权限模拟、动图与图层、完整作品回读及投稿数据范围。第三组检查组件映射、实测截图、VSIX 和 WezTerm 图层包。无障碍检查验证设计器、展厅与主要对话框的可访问名称、图片替代文本、标题层级、地标、对话框标签和重复 ID；国际化检查确认英文界面除语言切换按钮外没有残留中文；键盘检查覆盖对话框焦点与恢复、快捷键、放大预览的 inert 状态与焦点循环；性能冒烟检查在离线环境中核对加载时间、DOM 节点数与 JS 堆预算；工作台端到端检查覆盖 40 个实测页面、模型菜单、宠物动作表与 ZIP、45 项目标、多目标打包、作品回读与窄屏对话框。

预览布局参考了 [Claude Code 交互说明](https://code.claude.com/docs/en/interactive-mode)、[Cursor 编辑器](https://cursor.com/changelog/2-0)、[VS Code 助手面板](https://code.visualstudio.com/docs/agents/run/chat-view)、[JetBrains AI Chat](https://www.jetbrains.com/help/ai-assistant/ai-chat.html) 和 [Zed Agent Panel](https://zed.dev/docs/ai/agent-panel) 的公开资料。预览会根据窗口尺寸调整，不保证与某个客户端版本逐像素一致。

## 参与贡献

欢迎报告问题、改进文档或提交社区主题。开发、测试与发布流程见 [CONTRIBUTING.md](CONTRIBUTING.md)，模块边界与数据流见 [ARCHITECTURE.md](ARCHITECTURE.md)，社区行为约定见 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)，安全问题请按 [SECURITY.md](SECURITY.md) 私下报告，版本记录见 [CHANGELOG.md](CHANGELOG.md)。项目采用 [MIT 许可证](LICENSE)。
