# 彩壳网页皮肤 · TintShell web skins

[简体中文](#简体中文) · [English](#english)

## 简体中文

彩壳可以把当前作品打包为 Chrome 或 Edge 的 Manifest V3 扩展。支持四个 HTTPS 网站的桌面网页版。

| 网站 | 精确域名 |
| --- | --- |
| ChatGPT | chatgpt.com |
| Claude | claude.ai |
| Gemini | gemini.google.com |
| Microsoft Copilot | copilot.microsoft.com |

### 安装与移除

1. 在彩壳中选好配色、壁纸、贴纸与组件效果，导出网页皮肤包 **TintShell-Web-Skin.zip**。先检查内容，再解压到独立目录。包内含可执行的扩展代码，可能包含私人图像、贴纸、静音播放的视频原件和原音轨。请只使用可信来源，并在分享前检查媒体和授权。
2. 打开 `chrome://extensions` 或 `edge://extensions`，如浏览器允许，开启开发者模式，选择“加载已解压的扩展程序”，选中直接包含 manifest.json 的目录。受管理浏览器可能禁止此操作，请遵守组织政策。
3. 在上表中的网站打开对话，点击彩壳扩展图标。当前标签页显示皮肤，图标显示 ON。再次点击即可移除。问号表示网站不支持，感叹号表示浏览器未能应用。刷新后按需重新启用。
4. 要彻底移除，请在扩展管理页删除该扩展，再刷新已打开的标签页。修改设计后重新导出并加载新包。

### 支持范围

样式可映射到常见消息、输入区、侧栏、代码块与发送按钮。壁纸、动图、文字和视频位于交互界面后方，不拦截键盘、鼠标和触摸。自由贴纸的前后顺序仅在装饰层内保留。关闭动态或系统要求减少动态效果时，视频和动图改用可用的静态封面。无封面的动图可能隐藏。

网站布局、遮盖层、iframe、封闭组件、站点策略或浏览器编解码能力都可能限制效果。部分控件可能保持原样。不会修改模型、推理强度、权限或客户端配置。扩展按点击启用，仅申请 [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) 和 [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) 权限。仅检查当前网址是否匹配，不读取聊天文字、输入内容、账户或历史记录。装饰页面只读包内文件，不访问外部服务。

### 验证范围

使用临时离线浏览器和四组虚构网页结构测试了导出的脚本、样式、WebM 视频、GIF、贴纸、输入交互与移除。扩展接口和资源地址由测试夹具模拟。未安装到用户浏览器，未登录真实网站。此测试无法保证各站当前版本的表现。

## English

Export **TintShell-Web-Skin.zip** to build a Manifest V3 extension for Chrome or Edge. It supports the desktop websites on exactly four HTTPS hosts listed above.

### Load and remove

1. Review the ZIP and extract it to a dedicated folder. It contains executable extension code. It may also contain private media, including original audio tracks even though video playback is muted. Use trusted packages and check your rights before sharing.
2. Open `chrome://extensions` or `edge://extensions`. If allowed, enable Developer mode and choose **Load unpacked**. Select the folder containing manifest.json. Respect managed browser policies.
3. Open a supported chat and click the extension icon. ON indicates activation in this tab. Click again to remove the skin. A question mark indicates an unsupported site. An exclamation mark indicates an error. Click again after refreshing the page to reapply.
4. To uninstall, remove the extension in the browser's extension manager and reload open tabs. Export and load another package after editing the design.

### Scope and privacy

The skin targets common messages, composers, sidebars, code blocks and send buttons. Wallpaper, stickers and muted video sit behind interactive UI. Foreground and background sticker order applies within this decorative layer. It does not intercept input. With motion disabled or reduced motion requested, videos and animated images use still posters where available. Animations without a poster may be hidden.

UI changes, opaque panels, closed components, iframes, website policies and codec support can limit the result. Some controls may keep their original style. Model choices, reasoning settings, access permissions and client configuration stay unchanged.

Only [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) and [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) are requested. The extension checks the active URL on click. It does not read messages, input, identity or history. Only the blank frame shell is declared as a [web-accessible resource](https://developer.chrome.com/docs/extensions/reference/manifest/web-accessible-resources) for the four origins. The frame loads its local files without connecting to outside services.

### Test scope

The offline integration test exercises generated scripts, CSS, WebM, GIF, stickers, editing and removal in a temporary browser with four synthetic layouts. The extension APIs and resource origin are simulated. No installed user profile or authenticated site was tested. These checks cannot verify the current live websites.

```sh
node --test tests/web-skin.test.cjs
node tests/web-skin-browser.cjs
```
