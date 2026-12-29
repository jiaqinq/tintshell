# 主题导出与手动使用

彩壳可生成配色文件、[纯配色 VSIX](VSIX.md)、[便携终端包](TERMINAL.md)和带可执行代码的动态插件。导出器不读取本机客户端或配置。常规主题的组件映射见 [NATIVE.md](NATIVE.md)。下载文件或复制文字后，
需要你自行决定是否导入。若已有同名文件，可先给新文件换个名字，保留原来的扩展名。

| 导出目标 | 结果 | 可以改变的部分 |
| --- | --- | --- |
| Codex 桌面版 | `<id>.codex.txt` 里的一整行主题串 | 桌面界面主色、前景、背景和语义色 |
| Codex CLI | `custom-<id>.tmTheme` | 代码高亮、行内代码及增删差异底色 |
| Claude Code CLI | `<id>.json` | 文本、提示框、状态、消息面板和差异等颜色 |

三种格式都只包含颜色和主题设置，不嵌入壁纸。导出器按正文和背景的相对亮度判断深浅。
正文比背景亮时用深色模式，反之用浅色模式。预览与客户端的字体、混色、终端配色可能有差异。

## 动态外观包 · Motion packages

| 入口 | 文件 | 适用范围 |
| --- | --- | --- |
| 终端助手 → 应用到软件 → 壁纸与动态贴纸 | `TintShell-WezTerm.zip` | [独立 WezTerm 窗口](TERMINAL.md)。包含 Lua 配置、说明和导出的 PNG 或 GIF。装饰层在终端文字后方。 |
| `make dsh` | `tintshell-dsh.zip` | [DeepSeek Harness](DSH.md) 网页插件。在输入区扩展插槽展示主题滑块，改变装饰效果。 |
| `make live-vsix` | `tintshell-live-chat.vsix` | [VS Code 独立动态聊天面板](LIVE-VSIX.md)。用户手动打开后可查看外观。发送消息会调用所选 Copilot 模型，原生聊天面板保持原样。 |
| `make web-skin` | `TintShell-Web-Skin.zip` | [Chrome 和 Edge 扩展](WEB-SKIN.md)。用户点击扩展图标后，在 ChatGPT、Claude、Gemini 或 Microsoft Copilot 支持的桌面网页中应用。 |

**选择媒体导出方式前，请检查隐私。** WezTerm 预览直接播放素材，点击下载时才在浏览器中转码。开启动效后，原样 GIF 壁纸和贴纸保留原文件，含可能存在的元数据。视频、动态 WebP 和有变换的 GIF 生成无声循环 GIF，最多取前 4 秒、32 帧，铺满与自由图层的长边分别限制为 480 和 320 像素。动图转码需要浏览器支持 `ImageDecoder`。无法读取时会报错，关闭动效后导出静态 PNG。

另外三种包由 `node cli.cjs make <目标>` 从标准输入读取一份 `tintshell-scene-v1` 作品或 `tintshell-v1` 配色。只传配色时使用默认布局，无法恢复原作品的媒体。标准输出为 JSON，需按 Base64 解码 `content`。详见 [Agent 示例](AGENTS.md)。这三种包包含可执行代码，还可能含原始图片、文字、视频与音轨。静音播放和关闭动效都不会清除这些数据。生成包不会安装插件、发消息或上传作品。

**English.** Choose **Use theme → Wallpaper & stickers** for the browser-built [WezTerm ZIP](TERMINAL.md#english). Plain GIFs retain their original metadata. Videos, animated WebP and transformed GIFs become silent GIF loops of up to 4 seconds or 32 frames, with a maximum long edge of 480 px for backgrounds or 320 px for positioned layers. Motion off exports still PNGs.

For DeepSeek Harness, VS Code Live Chat or supported chat websites, pipe one project or palette into `node cli.cjs make dsh`, `make live-vsix` or `make web-skin`. Decode the Base64 `content` in the JSON response. Review executable code and original media, including any audio tracks, before sharing. The CLI installs nothing. See [Agent usage](AGENTS.md), [Live Chat](LIVE-VSIX.md#english) and [web skins](WEB-SKIN.md#english).

## Codex 桌面版

1. 复制完整的一行，包括开头的 `codex-theme-v1:`。若下载了文本文件，打开后复制内容。
2. 进入「设置 → 外观」，在对应的「深色主题」或「浅色主题」下选择「导入」。
3. 粘贴主题串，检查预览后再确认。要保留现有主题，可先用「复制主题」保存原串。

冒号后是一个 JSON 对象，含单个 `variant`、内置代码主题 `codeThemeId: "codex"` 和 `theme`。
主背景 `bg` 对应 `theme.surface`，正文对应 `ink`，强调色对应 `accent`。
成功色、危险色与语法色分别写入 `semanticColors` 的 `diffAdded`、`diffRemoved` 和 `skill`。
导出使用不透明窗口、默认字体，深浅主题的对比度参数分别取 60 和 45。
客户端自行推导面板与次要文字颜色，具体代码高亮由内置代码主题决定。

[OpenAI 外观设置说明](https://learn.chatgpt.com/docs/reference/settings#appearance)展示了导入入口和可调选项。
主题串的字段依据 [DexThemes 公开格式说明](https://www.dexthemes.com/reference/codex-theme-format)
和 [OpenAI 仓库的导入示例](https://github.com/openai/codex/issues/14766)核对。
该串的结构来自公开样例，客户端更新后可能变化。

## Codex CLI

将 `.tmTheme` 文件放到 `$CODEX_HOME/themes/`，再在 Codex CLI 中运行 `/theme` 选取文件名对应的主题。
保留扩展名的大小写。文件名前缀 `custom-` 用来避开内置主题的名称。
详见 [OpenAI CLI 自定义说明](https://learn.chatgpt.com/docs/cli-customization#syntax-highlighting-and-themes)。

文件是 UTF-8 编码的 TextMate XML 属性列表。第一组设置给出基础前景和背景，后续按语法作用域配色。
例如注释使用次要色，关键字和行内代码使用语法色，函数使用强调色，字符串使用成功色。
`markup.inserted` 和 `markup.deleted` 同时给出前景和混合后的背景。
[Codex CLI 高亮实现](https://github.com/openai/codex/blob/main/codex-rs/tui/src/render/highlight.rs)
会提取这两个作用域的差异底色，常规代码高亮保留终端本身的背景。

## Claude Code CLI

将 JSON 文件放到 `~/.claude/themes/`，在会话中运行 `/theme`，按显示名称选择。
首次新建目录后若主题未出现，重启 Claude Code 再试。该文件是独立主题文件，请保留现有的 `settings.json`。

`name` 是显示名，`base` 为 `dark` 或 `light`，`overrides` 按用途覆盖颜色。
例如 `claude` 和 `promptBorder` 取强调色，`text` 与 `inactive` 取正文色和次要色，
`userMessageBackground` 取面板色，`planMode` 取语法色。
差异的行底色和词底色按不同强度混合主背景与成功色或危险色。其余项继承基础主题。
全局终端背景由终端软件管理，部分面板色只在全屏模式出现。
字段和适用范围见 [Claude Code 自定义主题及颜色表](https://code.claude.com/docs/en/terminal-config#create-a-custom-theme)。

## 离线验证

用普通 `<script src="exports.js"></script>` 加载后，调用 `SkinExports.build(target, theme)`。
`target` 取 `codex`、`terminal` 或 `claude`。`theme` 包含名称 `name`、文件标识 `id` 和八个
`#RRGGBB` 颜色字段 `bg`、`surface`、`text`、`muted`、`accent`、`success`、`danger`、`syntax`。
函数返回 `{ content, filename, mime }`，保存时使用 UTF-8。未知目标或不合规的颜色会抛出异常。

在项目根目录用 Node.js 运行 `node --test tests/exports.test.cjs`。
测试检查结构、深浅模式、特殊字符及文件名，不调用任何客户端。实际导入效果以客户端版本为准。

## 新增客户端

| 目标 | 产物及范围 |
| --- | --- |
| `gemini` | [Gemini CLI](https://geminicli.com/docs/cli/themes/) 的单个 `type: "custom"` 主题对象。含主要和次要文字、背景、边框、状态、界面与差异底色。没有包含行为配置。 |
| `pi` | 依据 [Pi 主题文档](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/themes.md) 和 [官方 Schema](https://pi.dev/schemas/theme.schema.json) 生成 51 个必填颜色角色及 HTML 导出背景。内部英文名与文件名主体相同。终端背景由终端管理。 |

## 宿主与通用格式

- `vscode` 提供可供主题扩展引用的颜色文件，包含编辑器、语法、差异、终端和部分聊天色。须由扩展在 [contributes.themes](https://code.visualstudio.com/api/references/contribution-points#contributes.themes) 中声明。各兼容编辑器实现的颜色字段可能不同。参见 [主题开发指南](https://code.visualstudio.com/api/extension-guides/color-theme) 和 [字段说明](https://code.visualstudio.com/api/references/theme-color)。
- `windows-terminal` 为一个 [Windows Terminal 配色方案](https://learn.microsoft.com/en-us/windows/terminal/customize-settings/color-schemes) 对象，提供背景、前景、选择区、光标与十六个 ANSI 颜色。使用独立真彩色绘制的应用可能不受宿主方案影响。
- `css` 定义八个 [CSS 自定义属性](https://www.w3.org/TR/css-variables-1/)，例如 `var(--tintshell-bg)` 和 `var(--tintshell-accent)`。网页主动引用时生效。
- `palette` 生成符合 [theme.schema.json](theme.schema.json) 的可交换 JSON，供人和 Agent 共同使用。含显示名、插画标识、预览不透明度及配色。图片取色产生的标识为 custom，重新导入时使用渐变代替原始图片。
- `card` 生成 1080 × 1350 的独立 SVG 配色卡片。使用色板重新绘制插画，无上传的原图。适合展示，继续修改使用 palette。

常规主题和配色文件可以从网页下载，或将彩壳配色 JSON 传给 `node cli.cjs export <目标>`。命令输出原始内容，文件名由调用方决定。Pi 主题保存时用其 name 字段加 .json。动态插件使用上表中的 `make` 命令，WezTerm 图层在浏览器中生成。不要用任何主题文件替换整个应用配置。

## 按助手选择适配范围

`node cli.cjs agents` 列出常规助手与导出格式的映射。直接指定助手 ID 时，CLI 按映射选择文件格式。附加界面和动态插件另见上表。预览是示意图，没有读取或实测本机客户端。[界面核对表](UI-AUDIT.md) 标明各项模拟与已验证范围。客户端更新可能改变可用字段。

### 专用主题或配色

| 标识 | 范围与依据 |
| --- | --- |
| `opencode` | [OpenCode V2](https://opencode.ai/docs/themes/) 的完整 base、八类色阶及单一深色或浅色模式。另见 [V2 结构定义](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/theme/src/tui/schema.ts)。 |
| `opencode-v1` | [OpenCode V1](https://opencode.ai/v1/docs/themes/) 的 theme 结构，独立于 V2。[V1 Schema](https://opencode.ai/v1/docs/theme.json) |
| `kimi` | [Kimi Code CLI](https://moonshotai.github.io/kimi-code/en/customization/themes.html) 的单个主题 JSON，含 base、displayName 和 colors，使用文件名主体作为内部名称。 |
| `qwen` | [Qwen Code](https://qwenlm.github.io/qwen-code-docs/zh/users/configuration/themes/) 的独立主题 JSON，可以通过 ui.theme 引用。不同版本可能忽略部分差异底色。 |
| `aider` | [Aider YAML](https://aider.chat/docs/config/aider_conf.html) 配色片段，九个颜色选项涵盖输入、工具消息、回答和补全菜单。仅合并需要的颜色字段。 |
| `hermes` | [Hermes Agent 皮肤](https://github.com/NousResearch/hermes-agent/blob/main/hermes_cli/skin_engine.py) 的 YAML 文件，含 33 个颜色项。由用户在支持自定义皮肤的终端版本中手动选择。 |

### 编辑器与扩展

- `vscode-settings` 使用 [VS Code 颜色自定义设置](https://code.visualstudio.com/docs/configure/themes) 中的两组字段。可在兼容编辑器手动合并，保留已有设置。这与需要主题扩展声明的 `vscode` 文件用途不同。
- Cursor、Windsurf、TRAE、Kiro、Antigravity 等提供编辑器配色参考。Copilot、Cline、Kilo Code、Continue 等在 VS Code 中使用的入口也生成编辑器配色。仅对支持相应配置项的版本和区域有效。独立应用、嵌入式网页和扩展的自绘面板不保证跟随。
- `zed` 按 [Zed 主题规范](https://zed.dev/docs/extensions/themes) 生成编辑器、面板、代码和集成终端配色。[官方 Schema](https://zed.dev/schema/themes/v0.2.0.json)
- `jetbrains` 生成 [IntelliJ 平台 .icls](https://www.jetbrains.com/help/idea/configuring-colors-and-fonts.html) 编辑器方案，覆盖基础代码颜色、光标、行号和改动标记。Junie、JetBrains AI Assistant 和 Copilot for JetBrains 入口只对应编辑器色彩，不包含专用聊天皮肤。

### 终端宿主

终端入口适用于使用 ANSI 调色板或终端默认颜色的区域。GitHub Copilot CLI、Cursor CLI、OpenClaw TUI、Droid、Goose、Amp 和 Crush 的入口只选择终端宿主。应用指定的真彩色和固定配色可能完全不变。例如 [Copilot CLI 官方配置](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference) 列出了预设主题，彩壳不生成专用的 Copilot 主题文件。

| 标识 | 用途 |
| --- | --- |
| `windows-terminal` | Windows Terminal 的单个配色方案 JSON |
| `iterm2` | [iTerm2 颜色预设](https://iterm2.com/documentation-preferences-profiles-colors.html)，扩展名 .itermcolors |
| `ghostty` | [Ghostty 主题](https://ghostty.org/docs/features/theme)，可通过路径引用 |
| `alacritty` | [Alacritty TOML](https://alacritty.org/config-alacritty.html) 颜色片段，可用 general.import 引用 |
| `kitty` | [kitty 配置片段](https://sw.kovidgoyal.net/kitty/conf/)，可用 include 引用 |

终端入口初始选择 Windows Terminal，网页内可改选。命令行显式指定宿主的示例为 `node cli.cjs create ink | node cli.cjs export copilot-cli --host iterm2`。
