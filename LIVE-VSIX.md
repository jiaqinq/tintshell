# TintShell Live Chat · VS Code 动态聊天面板

[简体中文](#简体中文) · [English](#english)

## 简体中文

`tintshell-live-chat.vsix` 在 VS Code 桌面版中打开一个独立的 [Webview 聊天面板](https://code.visualstudio.com/api/extension-guides/webview)，不会改写原生 Copilot Chat。它可与[纯配色 VSIX](VSIX.md)共存。**动态聊天包包含可执行扩展代码**，安装前请确认来源。只需要编辑器颜色时，使用纯配色包即可。

### 打开和使用

1. 在彩壳中选择配色或导入完整作品，导出动态聊天 VSIX。也可以运行下方的命令。扩展要求 VS Code 1.90 或更新版本。
2. 需要使用时，在 VS Code 扩展视图的更多操作里选择[从 VSIX 安装](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace)，选中这份文件。安装和卸载由你手动操作。
3. 在命令面板运行 `TintShell: Open Live Chat`。无需发送消息即可查看壁纸、动画、贴纸和组件外观。面板语言跟随 VS Code，支持中文和英文。
4. 准备好后点击「发送」。首次发送会请求访问可用的 GitHub Copilot 模型，在 VS Code 的模型列表中选择后立即发送本条文字。按 Esc 可取消选择。之后可以在输入框底部切换模型。点击「停止」请求中断，点击「清空」移除本面板里的消息和草稿。
5. 所有动态聊天包共用扩展 ID `tintshell-local.live-chat`，同一配置只用一个版本。切换主题时，请先卸载旧版，按提示重新加载窗口，再安装新包。

### 发送范围与限制

- 面板通过 VS Code 的[语言模型 API](https://code.visualstudio.com/api/extension-guides/ai/language-model)使用 Copilot。需要有可用模型并完成登录授权。额度或访问受限时，面板会提示检查权限、额度或网络。不会生成假回复。
- 输入草稿、切换外观和打开面板都不会请求模型。**每次只发送当前消息**。早先消息保留在当前面板内存中，关闭面板即丢弃。扩展不附带聊天历史、文件、工作区或主题素材，不执行模型返回的命令，不修改客户端权限或推理设置。回复按纯文本显示。提供方对已发送内容的处理取决于其服务政策。
- 面板支持窗口、标题、对话气泡、输入框、操作栏、发送按钮及状态等对应组件的样式。动态素材受浏览器引擎的编解码能力影响，视频静音循环播放，无法播放时显示封面。「动态」可切换动效。**包里可能含原图、贴纸文字、视频原声和元数据**，分享前请检查。

## English

`tintshell-live-chat.vsix` opens a separate [webview panel](https://code.visualstudio.com/api/extension-guides/webview) in VS Code desktop. The built-in Copilot Chat stays unchanged. You can also install the [color-only VSIX](VSIX.md). **The Live Chat package contains executable extension code.** Check the source before installing.

### Open and use the panel

1. Choose a palette or open a full project in TintShell. Export the Live Chat VSIX or use the CLI example below. The extension requires VS Code 1.90 or newer.
2. To install it, select [Install from VSIX](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace) from the Extensions view menu and choose the file.
3. Run `TintShell: Open Live Chat` from the Command Palette. View the wallpaper, animation, stickers, and styled controls without sending a message. The panel follows the VS Code display language and supports Chinese and English.
4. Click **Send** when ready. On the first send, VS Code may ask for access to GitHub Copilot models. Selecting a model sends your message immediately. Press Esc to cancel the picker. Switch models at the bottom of the input box for later messages. **Stop** requests cancellation. **Clear** removes messages and the draft in this panel.
5. All Live Chat exports use the extension ID `tintshell-local.live-chat`. Use one per profile. To change themes, uninstall the existing Live Chat extension, reload if prompted, then install the new package.

### Data and limitations

- The panel uses Copilot via the [VS Code Language Model API](https://code.visualstudio.com/api/extension-guides/ai/language-model). You need access to a model and may need to sign in and grant consent. If no model is available, check Copilot Chat, account permissions, quota, and connectivity.
- Opening the panel, changing appearance, and typing drafts do not request a model. **Each request includes only the current message.** The transcript stays in panel memory until cleared or closed. The extension sends no prior messages, files, workspace context, or theme assets to the model. It displays plain-text responses without running commands or changing permissions or reasoning settings. The provider’s policies apply to submitted text.
- Supported styles include the panel frame, header, chat bubbles, input, toolbar, send button, and status text. Videos loop silently where the codec is available. Unsupported videos fall back to their poster. Use **Motion** to toggle animations. **Exports can include original images, sticker text, video audio tracks, and metadata.** Review them before sharing.

## 命令行 · CLI

在仓库根目录运行。以下命令只输出 JSON。将 `content` 按 Base64 解码为 `filename` 指定的文件即可，不会安装软件。

Run in the repository root. The CLI only prints JSON. Decode `content` from Base64 and save it under the returned `filename`. No installation runs automatically.

```sh
node cli.cjs create dusk | node cli.cjs --lang zh make live-vsix
node cli.cjs scene aurora-station | node cli.cjs --lang en make live-vsix
```

隔离测试使用模拟模型接口及临时离线浏览器。以下测试不安装扩展，也不访问真实模型。

These checks use a simulated model interface and an isolated offline browser. They do not install the extension or contact a model.

```sh
node --test tests/live-vsix.test.cjs
node tests/live-vsix-browser.cjs
```
