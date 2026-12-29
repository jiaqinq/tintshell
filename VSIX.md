# 在 VS Code 中使用 TintShell 配色

1. 在 TintShell 导出 `.vsix`。只打开自己生成或来源可信的扩展包。
2. 打开 VS Code 的扩展视图，从“…”菜单选择 `Install from VSIX…`，选中刚导出的文件。也可使用[命令面板安装](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace#_install-from-a-vsix)。
3. 运行 `Preferences: Color Theme`，选择自己的主题名。换回原主题也使用[同一个选择器](https://code.visualstudio.com/docs/configure/themes#_color-themes)。
4. 要移除扩展，在已安装扩展中搜索 `TintShell`，选中对应项目并卸载。

同名配色可以并存，保存不同版本时建议先改名，方便在选择器里区分。若已有工作区或用户设置覆盖了配色，可查看 `workbench.colorCustomizations` 和 `editor.tokenColorCustomizations`。单独导出的设置片段也使用这两个键，手动合并时请保留原有设置。

## 哪些效果会生效

| 设计器组件 | VS Code 可用的配色范围 |
| --- | --- |
| 窗口、导航、标签页、状态栏 | 工作区、侧边栏、标题、文件标签及状态栏。系统原生标题栏可能由操作系统绘制 |
| 提问气泡 | Chat 请求底色、悬停底色和边框。当前没有专用的提问正文颜色 |
| 回复、输入、发送 | 部分行内聊天与 Agent 会话视图、输入框和通用按钮。通用颜色可能同时影响其他界面 |
| 代码、增删行 | 编辑器、TextMate 语法规则、聊天修改计数及差异标记。差异背景保留透明度，以免遮住其他标记 |

实际效果取决于客户端版本和扩展是否使用 [VS Code 主题颜色](https://code.visualstudio.com/api/references/theme-color#_chat-colors)。自绘聊天面板可能使用自己的样式。贴纸、壁纸、动画、圆角、字号和窗口透明度仅用于设计器中的作品。权限按钮的配色只会改变通用次要按钮的外观。

## 包内文件

TintShell 在内存中生成本地主题扩展。包名使用 `tintshell-local.theme-` 加上主题内容的短标识。该标识用于区分版本，不能用于校验来源。

| 路径 | 内容 |
| --- | --- |
| `[Content_Types].xml` | 包内文件类型 |
| `extension.vsixmanifest` | VSIX 清单和安装目标 |
| `extension/package.json` | 单个 [contributes.themes 声明](https://code.visualstudio.com/api/references/contribution-points#contributes.themes) |
| `extension/themes/tintshell-color-theme.json` | 主题名称、深浅类型、工作区颜色和语法规则 |

包内没有脚本、激活事件或运行时依赖。清单格式参考 Microsoft 的 [VSCE 打包实现](https://github.com/microsoft/vscode-vsce/blob/main/src/package.ts)和 [XML 常量](https://github.com/microsoft/vscode-vsce/blob/main/src/xml.ts)。在源码目录运行 `node --test tests/vscode-pack.test.cjs` 可离线检查包结构及配色映射，测试不会安装扩展。
