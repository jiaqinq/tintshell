# 组件改色如何进入导出文件

彩壳使用 [原有导出格式](FORMATS.md) 生成文件，再把组件样式写入目标格式支持的字段。以下 18 种格式由 [native-parts.js](native-parts.js) 处理。未改色时，文件内容与普通配色导出完全一致。整个过程只处理内存中的数据。

`TintNative.build(format, theme, parts)` 返回文件名、内容、MIME 类型和 `used`。这个数组只列采用的输入项，例如 `ask.background`。同一字段有多个来源时只计优先项。即便写入成功，客户端仍可能按版本、状态、终端能力或用户设置选用不同颜色。

`TintNative.project(format, theme, parts)` 使用同一次映射产生预览配色与组件样式，包含文件默认值。组件之外的布局、操作控件和动画仍是示意。终端底色未由该格式控制时，预览根据文字亮度选用深灰或近白底色。缺少独立面板色时可用底色与文字混合示意。窗口预览不透明度固定为 100%。壁纸、贴纸、单个 DOM 节点、圆角、阴影、滑条、权限行为和推理设置均不写入文件。

## 专用格式

| 格式 | 写入位置与共享范围 |
| --- | --- |
| [Codex 桌面版](https://learn.chatgpt.com/docs/reference/settings#appearance) | 主体底色、文字、发送按钮底色分别进入全局 `surface`、`ink`、`accent`，增删色进入 `semanticColors`。主体和代码字体写入 `fonts.ui` 与 `fonts.code`。四类字体分别用 Arial、Consolas、Georgia、KaiTi 表示，缺少字体时由客户端回退。序列化依据[社区格式记录](https://www.dexthemes.com/reference/codex-theme-format)，具体语法配色由内置代码主题决定。 |
| [Codex CLI](https://github.com/openai/codex/blob/main/codex-rs/tui/src/render/highlight.rs) | 修改 TextMate 的默认前景、关键字、函数、字符串、无效语法与 `markup.inserted`、`markup.deleted` 底色。普通会话和终端背景不受这些设置控制。 |
| [Claude Code](https://code.claude.com/docs/en/terminal-config#create-a-custom-theme) | 用户消息背景、正文、输入框、权限提示分别使用 `userMessageBackground`、`text`、`promptBorder`、`permission`。权限边框色优先于权限文字色，共用提示边框色。新消息底色向强调色混入 8% 作为悬停色，输入边框向正文色混入 32% 作为高光。 |
| [Pi](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/themes.md) | `userMessage*`、`tool*`、`mdCodeBlock*`、`syntax*` 等。明确指定输入框边框会统一现有六个 `thinking*` 档位的[边框色](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/modes/interactive/theme/theme.ts)，不改变档位。 |
| [Gemini CLI](https://geminicli.com/docs/cli/themes/) | `text.response` 独立于 `text.primary`。输入边框映射通用 `border.default`，选中项使用共享 `ui.focus`。 |
| [OpenCode V1](https://opencode.ai/v1/docs/themes/) | 在 `theme` 中设置 `markdownText`、`backgroundElement`、`borderActive`、`syntax*`、`diff*` 等共享角色。 |
| [OpenCode V2](https://github.com/anomalyco/opencode/blob/v2.7.0/packages/theme/src/tui/schema.ts) | 在 `base` 设置 `markdown`、`syntax`、`diff`、`formfield`、主操作和对话框共享色。调整输入底色会同时设置普通及聚焦状态。 |
| [Kimi Code CLI](https://moonshotai.github.io/kimi-code/en/customization/themes.html) | 用户消息使用 `roleUser`，审批面板边框使用 `borderFocus`，审批前缀使用共享 `accent`。增删色影响行文字。 |
| [Qwen Code](https://qwenlm.github.io/qwen-code-docs/zh/users/configuration/themes/) | `Background`、`Foreground`、`Gray`、红绿强调色和增删底色，均为共享颜色。 |
| [Aider](https://aider.chat/docs/config/aider_conf.html) | 九个 YAML 颜色选项。输入框和提问共用 `user-input-color`，输入框优先。菜单对应自动补全菜单。 |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent/blob/main/hermes_cli/skin_engine.py) | `prompt` 只控制提示符，`input_rule`、`response_border`、`status_bar_*`、`completion_menu_*` 等控制相应区域。输入文字与主背景由终端决定。 |

主体背景与外框背景映射到同一字段时主体优先。正文与回复共用前景时正文优先。Claude Code、Codex CLI、Gemini、Qwen 优先使用显式增删行底色。只指定行文字色时，前两者向背景混入 18% 行色，后两者混入 15%。Claude 另用 9% 和 32% 生成淡化与词级底色。Codex CLI 与 Claude 使用配色中的背景作为混合基准。

## 编辑器与终端

- [Zed](https://zed.dev/schema/themes/v0.2.0.json) 支持面板、标题栏、标签栏、状态栏、编辑器、增删和错误颜色。关键字、函数与字符串支持 `color`、`background_color` 和 300 到 900 的整百字重。
- [JetBrains](https://www.jetbrains.com/help/idea/configuring-colors-and-fonts.html) 使用 `TEXT`、`DEFAULT_*` 与[行改动标记](https://github.com/JetBrains/intellij-community/blob/master/platform/editor-ui-api/src/com/intellij/openapi/editor/colors/EditorColors.java)。代码区颜色优先于主体，函数声明和调用共用配色。编辑器方案不覆盖专用助手窗口。
- [Windows Terminal](https://learn.microsoft.com/en-us/windows/terminal/customize-settings/color-schemes)、[iTerm2](https://iterm2.com/documentation-preferences-profiles-colors.html)、[Ghostty](https://ghostty.org/docs/config/reference)、[Alacritty](https://alacritty.org/config-alacritty.html) 和 [kitty](https://sw.kovidgoyal.net/kitty/conf/) 使用默认前景、背景与 ANSI 色槽。删除色优先于错误色，写入红色。新增色优先于字符串色，写入绿色。相应的亮色、青色等派生色沿用原导出器算法。终端程序可自行使用真彩色，具体位置未必采用这些色槽。

可在项目目录执行 `node --test tests/native-parts.test.cjs` 检查输出与预览映射，无需运行客户端。
