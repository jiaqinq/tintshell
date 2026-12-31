# 更新记录 / Changelog

本项目的正式版本与完整发行说明见 [GitHub Releases](https://github.com/jiaqinq/tintshell/releases)。版本号遵循语义化版本，CLI 版本读取自 `package.json`。

Release notes and downloadable assets live on [GitHub Releases](https://github.com/jiaqinq/tintshell/releases). Versions follow Semantic Versioning; the CLI reads its version from `package.json`.

## [0.12.0] - 2027-01-01

### 新增 / Added

- CI 新增 `browser-tests` 任务：在 Ubuntu 上构建并运行全部 Chrome 回归测试（含无障碍与国际化检查）。
- 新增 [tests/accessibility-browser.cjs](tests/accessibility-browser.cjs)：检查设计器、展厅与主要对话框的可访问名称、图片替代文本、标题层级、地标、对话框标签和重复 ID。
- 新增 [tests/i18n-browser.cjs](tests/i18n-browser.cjs)：确认英文界面除语言切换控件外没有残留中文。
- 新增跨平台浏览器测试运行器 `npm run test:browser`（[tests/run-browser-tests.cjs](tests/run-browser-tests.cjs)）。
- 新增 [ARCHITECTURE.md](ARCHITECTURE.md)，说明模块边界、数据流、安全约束与扩展指南。
- 为设计器主要对话框补充 `aria-labelledby` 可访问名称。

### 改进 / Changed

- README、README.en.md 与 CONTRIBUTING 补充浏览器测试、无障碍与国际化检查说明。
- 浏览器测试运行器改为执行完全部文件并汇总失败项；修正个人资料测试在 Linux 上对滑动条节点的过宽定位。

## [0.11.0] - 2027-01-01

### 新增 / Added

- 跨平台单元测试矩阵：GitHub Actions 在 Ubuntu、Windows、macOS 上运行全部单元测试，并在 Ubuntu 上检查行/分支/函数覆盖率阈值。
- 静态检查工具 `tools/check-source.cjs`：校验全部 JavaScript 语法、JSON 文档、npm 脚本目标、CLI 与包版本一致性以及 Markdown 本地链接。
- 可复现的发布准备脚本 `tools/make-release.cjs`（`npm run release:prepare`），生成离线设计器、动态示例包、五目标示例与 SHA-256 校验文件。
- CodeQL 代码扫描（`security-extended`）、Dependabot 工作流依赖更新，以及 GitHub 私下漏洞报告。
- 开源与协作文档：MIT [LICENSE](LICENSE)、[SECURITY.md](SECURITY.md)、[CONTRIBUTING.md](CONTRIBUTING.md)、[CHANGELOG.md](CHANGELOG.md)、Issue 表单，以及 `.editorconfig` 和 `.gitattributes`。
- `package.json` 补充许可证、仓库、主页、问题跟踪、关键词和测试覆盖率脚本。

### 改进 / Changed

- README 增加 CI 状态徽章与贡献、安全、更新记录入口；投稿指南补充 Windows 目录联接说明。
- 为设计器与贴纸面板的主要文件输入补充可访问名称（`aria-label`），并随界面语言切换。

### 修复 / Fixed

- 修复 Windows 目录联接可绕过社区目录符号链接检查的问题（自 0.10.0 起）。
- 社区投稿改为对已打开的文件描述符执行类型、大小检查与读取，消除检查与读取之间的文件替换窗口。
- Live Chat 面板校验消息来源与来源域，并再次限制媒体 URL 只能为内嵌的图片/视频 data URL。
- 社区展厅使用 DOM 节点构造模拟卡片，并对作品标识、文件名和链接进行白名单校验。
- 修复发布准备脚本与统计快照脚本中的文件检查竞态，以及构建标签匹配正则的边界问题。

## [0.10.0] - 2026-12-31

### 新增 / Added

- `package.json` 作为版本号单一来源，提供 `npm test`、`npm run build`、`npm run site` 脚本。
- CI 增加 Windows 路径检查。

### 修复 / Fixed

- Windows 目录联接（junction）不再绕过 `community/` 与 `scenes/` 的符号链接检查；非普通文件条目会被拒绝。

## [0.9.0] - 2026-12-29

- 40 个界面入口的隔离实测对照，Zed、Cursor、Antigravity 提供同版本配色对照。
- 多目标导出与 `node cli.cjs make selected ...`，共 45 项选择。
- 模型选择控件样式、宠物动作表与九组动作预览。

## [0.8.0] - 2026-12-29

- 输入区滑动换装与 2–31 档位编辑。

## [0.7.0] - 2026-12-29

- 完整主题与视频图层。

## [0.6.0] - 2026-12-29

- 社区展厅与下载统计。

## [0.5.0] - 2026-12-29

- 简体中文 / English 双语界面与 CLI。

## [0.4.0] - 2026-12-29

- 可安装主题与终端动图。

## [0.3.0] - 2026-12-29

- 逐层美化与动态贴纸。
