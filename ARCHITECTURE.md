# 架构与维护说明 / Architecture and maintenance

本文档帮助维护者快速理解 TintShell 的模块边界、数据流与安全约束。用户文档见 [README](README.md) / [README.en.md](README.en.md)。

This document explains module boundaries, data flow, and security invariants for maintainers. User documentation lives in [README](README.md) / [README.en.md](README.en.md).

## 设计目标 / Design goals

- **零运行时依赖**：Node.js 22+ 即可运行 CLI、构建、单元测试和发布脚本；不需要打包器或第三方运行时库。
- **离线优先**：设计器与单文件版不发起网络请求；在线展厅只向 GitHub 公开 API 查询下载统计。
- **只生成文件**：不探测、启动、安装或修改已安装的 Agent、编辑器、终端、插件、凭据或会话。
- **共享经典脚本**：浏览器与 Node 共用的模块以经典脚本编写，通过 `globalThis.Tint*` 暴露纯函数，必要时同时支持 `module.exports`。
- **可复现构建**：读取文本资源时统一把 CRLF 规范化为 LF，使 Windows 与 Linux 检出生成相同的单文件版与确定性动态包；宠物示例由浏览器画布与系统字体生成，字节可能随平台略有差异，其校验值以同次发布生成的 `SHA256SUMS` 为准。

## 目录结构 / Layout

| 路径 | 职责 |
| --- | --- |
| `index.html`、`styles.css` 等 | 设计器入口与样式；`build.cjs` 把它们内嵌为单文件 `dist/TintShell.html` |
| `app.js`、`interaction.js`、`studio.js`、`stickers.js`、`ambience.js`、`model-picker.js`、`pet.js`、`reaction.js`、`target-ui.js`、`delivery.js`、`install.js`、`evidence.js` | 浏览器端状态、编辑、预览、贴纸、动效、导出与安装说明 |
| `color.js`、`palette.js`、`formats.js`、`exports.js`、`host-exports.js`、`editor-exports.js`、`cn-agents.js`、`opencode.js`、`terminal-hosts.js`、`more-agents.js`、`card.js` | 配色计算、对比度检查、格式映射与导出内容生成 |
| `native-parts.js`、`vscode-pack.js`、`terminal-pack.js`、`motion-gif.js`、`layers.js`、`live-vsix.js`、`web-skin.js`、`dsh-pack.js`、`destinations.js`、`zip.js`、`scene.cjs` | 动态包与 VSIX/ZIP 生成、场景校验、媒体处理 |
| `cli.cjs` | 仅标准输入/输出的命令行接口；版本读取自 `package.json` |
| `community.cjs`、`gallery.cjs`、`gallery.js`、`gallery-counts.js`、`gallery.html` | 社区投稿读取、校验、展厅渲染与下载统计 |
| `build.cjs`、`site.cjs`、`check-pages.cjs` | 单文件构建、静态站生成与线上内容核对 |
| `tools/` | 静态检查、发布准备、下载徽章、真实窗口取证辅助脚本 |
| `tests/` | Node 单元测试与可选 Chrome 回归测试 |
| `community/`、`scenes/` | 已审核的配色与完整主题投稿（只接受普通 JSON 文件） |

## 数据流 / Data flow

1. **配色与作品校验**：`palette.js` 与 `scene.cjs` 对主题、贴纸、媒体容器和公开文本做字段白名单、大小上限、UTF-8 与内容校验。浏览器端导入、CLI 与社区读取共用同一套语义。
2. **设计器状态**：`app.js` 维护主题、壁纸、贴纸、组件样式与目标选择；`studio.js`、`stickers.js` 负责画布交互；`ambience.js` 负责背景动效。
3. **导出**：`formats.js` / `exports.js` / `delivery.js` 生成静态主题文件；`destinations.js` 规划多目标 ZIP；`live-vsix.js`、`web-skin.js`、`dsh-pack.js` 生成含可执行代码的动态包。所有导出都只在内存中生成，由用户手动保存。
4. **社区与站点**：`community.cjs` 读取并校验 `community/` 与 `scenes/`；`site.cjs` 写出 `public/` 静态站（含 `robots.txt`、`sitemap.xml` 与社交预览图）；`build.cjs` 生成内嵌社区数据与实测证据的 `dist/TintShell.html`。`tools/gallery-assets.cjs` 在受保护的主分支推送中把新作品追加到 `gallery` Release 资产。
5. **发布**：`tools/make-release.cjs` 重新构建设计器，调用 CLI 生成动态示例包与多目标示例，并写出 `SHA256SUMS-<version>.txt`；`tools/make-pet-example.cjs` 用离线 Chrome 生成宠物示例，`tools/release-notes.cjs` 从 CHANGELOG 生成发布说明。推送 `v*` 标签时，`release.yml` 核对版本、运行全部检查、生成资产并创建 GitHub Release。CI 通过三平台单元测试、覆盖率、静态检查、浏览器测试、CodeQL 与构建后部署 GitHub Pages。

## 安全约束 / Security invariants

- 主题、作品和投稿文件一律视为不可信输入：严格 UTF-8 JSON、重复键检查、字段白名单、大小上限、媒体魔数与容器校验、文本净化。
- 社区与主题目录只接受普通文件；符号链接与 Windows 目录联接都会被拒绝。读取时对已打开的文件描述符执行类型、大小检查与读取。
- 浏览器页面使用内容安全策略；离线设计器不发起网络请求。用户媒体只在本机解码、绘制和保存。
- 动态包包含可执行扩展代码和原始媒体，必须由用户审阅后手动安装；生成过程不会安装或上传任何内容。
- Live Chat 面板校验 `postMessage` 来源，并再次限制媒体 URL 只能为内嵌图片/视频 data URL。
- 不读取或修改本机已安装的 Agent、编辑器、终端或浏览器配置；测试只使用临时目录、隔离的离线浏览器配置和仓库样例。
- CI 与发布工作流中的第三方 GitHub Action 固定到完整提交 SHA；Dependabot 负责定期更新。构建与发布流程强制执行 `tools/check-budget.cjs` 的体积预算，浏览器回归包含 `axe-core` WCAG A/AA 自动扫描。

## 扩展指南 / Extending

- **新增导出格式或客户端**：在 `formats.js` / `exports.js` 等映射模块中添加目标，并在 `tests/` 中补充格式与 CLI 测试；确认 `cli.cjs agents` 与 `FORMATS.md` 同步。
- **新增界面布局**：在 `audit.js` 与 `verified.js` 中登记说明、参考链接和实测记录；更新 `UI-AUDIT.md`。
- **新增社区作品**：按 [COMMUNITY.md](COMMUNITY.md) 提交 JSON；运行 `node cli.cjs gallery` 与 `node --test` 验证。
- **修改构建或发布流程**：运行 `node tools/check-source.cjs`、`node --test`、`node build.cjs`、`node site.cjs` 和 `node tools/make-release.cjs`，并确认 `SHA256SUMS` 可复现。
- **浏览器相关改动**：构建后运行 `npm run test:browser`；无障碍与英文界面完整性由 `tests/accessibility-browser.cjs` 与 `tests/i18n-browser.cjs` 守护。
