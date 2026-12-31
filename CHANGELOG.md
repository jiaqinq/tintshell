# 更新记录 / Changelog

本项目的正式版本与完整发行说明见 [GitHub Releases](https://github.com/jiaqinq/tintshell/releases)。版本号遵循语义化版本，CLI 版本读取自 `package.json`。

Release notes and downloadable assets live on [GitHub Releases](https://github.com/jiaqinq/tintshell/releases). Versions follow Semantic Versioning; the CLI reads its version from `package.json`.

## [0.22.0] - 2027-01-01 · CLI 版本查询与 Node 24 兼容性检查 / CLI version flag and Node 24 compatibility

### 新增 / Added

- `cli.cjs` 支持 `--version`、`-v` 与 `version`，以 JSON 返回 `{name, version}`，并补充 CLI 单元测试与中英文文档示例。 / `cli.cjs` now supports `--version`, `-v`, and `version`, returning `{name, version}` as JSON, with CLI unit tests and bilingual documentation examples.
- CI 新增 Node.js 24 单元测试任务，在继续覆盖 Node.js 22 三平台矩阵的同时验证新版本运行时兼容性。 / Added a Node.js 24 unit-test job to CI, verifying the newer runtime alongside the existing Node.js 22 three-platform matrix.

## [0.21.0] - 2027-01-01 · 动态对话框无障碍覆盖 / Accessible dynamic dialogs

### 修复 / Fixed

- 为动态创建的对话框（滑动换装、核对依据、动态外观包、宠物工作台）补充 `aria-labelledby` 可访问名称。 / Added `aria-labelledby` accessible names to dynamically created dialogs (reactive slider, sources, motion packages, and pet studio).

### 改进 / Changed

- 无障碍浏览器测试扩展到核对依据、对比度检查、宠物工作台、滑动换装与动态包对话框，均通过 axe WCAG A/AA 扫描。 / Expanded the accessibility browser test to the sources, contrast check, pet studio, reactive slider, and motion package dialogs; all pass axe WCAG A/AA scans.

## [0.20.0] - 2027-01-01 · 工作台端到端回归纳入 CI / Workbench end-to-end regression in CI

### 新增 / Added

- 将现有的 [tests/workbench-browser.cjs](tests/workbench-browser.cjs) 纳入 `npm run test:browser` 与 CI 浏览器任务：覆盖 40 个实测页面、模型菜单、宠物动作表与 ZIP、45 项目标、多目标打包、作品回读与窄屏对话框；浏览器测试套件增至 15 组。 / Promoted `tests/workbench-browser.cjs` into `npm run test:browser` and the CI browser job, covering 40 evidence pages, model menus, pet motion sheets and ZIPs, 45 destinations, multi-target packaging, project round trips, and narrow dialogs; the browser suite now has 15 files.

### 改进 / Changed

- README、README.en.md 与 CONTRIBUTING 同步工作台端到端检查说明。 / Updated the READMEs and CONTRIBUTING for the workbench end-to-end check.

## [0.19.0] - 2027-01-01 · 离线加载性能冒烟预算 / Offline load performance smoke budgets

### 新增 / Added

- 新增 [tests/performance-browser.cjs](tests/performance-browser.cjs)：在离线临时 Chrome 中测量设计器与展厅的就绪时间、`DOMContentLoaded`、`load`、DOM 节点数、未完成图片数与 JS 堆用量，并设置宽松预算以捕获明显回归；浏览器测试增至 14 组。 / Added `tests/performance-browser.cjs`, which measures designer and gallery ready time, `DOMContentLoaded`, `load`, DOM node counts, pending images, and JS heap usage in offline temporary Chrome, with generous budgets to catch major regressions; the browser suite now has 14 files.
- 性能冒烟检查同时断言离线页面无 HTTP 请求、无页面错误且所有图片加载完成。 / The performance smoke test also asserts that offline pages make no HTTP requests, raise no page errors, and finish loading every image.

### 改进 / Changed

- 浏览器测试运行器、README 与 CONTRIBUTING 纳入性能冒烟检查说明。 / Documented and included the performance smoke check in the browser runner, READMEs, and CONTRIBUTING.

## [0.18.0] - 2027-01-01 · Live Chat 宿主行为测试与覆盖率提升 / Live Chat host behaviour tests and coverage

### 新增 / Added

- 新增 [tests/live-vsix-host.test.cjs](tests/live-vsix-host.test.cjs)：在模拟 VS Code 扩展宿主中执行生成的 `extension.js`，覆盖命令注册、Webview 配置与 nonce CSP、初始化消息、双语状态、输入校验、模型选择/快速选择、流式回复、错误码脱敏映射、取消、并发保护与面板销毁/重开。 / Added `tests/live-vsix-host.test.cjs`, which runs the generated `extension.js` in a simulated VS Code extension host and covers command registration, webview options and nonce CSP, the init message, bilingual state, input validation, model selection and quick pick, streamed replies, sanitised error mapping, cancellation, concurrency protection, and panel disposal/reopen.
- 同一测试还验证完整项目外观打包、隐藏壁纸、贴纸过滤、组件角色白名单与无效媒体拒绝。 / The same test also verifies full-project appearance packaging, hidden wallpapers, sticker filtering, component role allow-listing, and invalid media rejection.

### 改进 / Changed

- 覆盖率阈值提高至行 ≥85%、分支 ≥94%、函数 ≥92%。 / Raised coverage thresholds to lines ≥85%, branches ≥94%, and functions ≥92%.

## [0.17.0] - 2027-01-01 · 站点可发现性与元数据国际化 / Site discoverability and localized metadata

### 新增 / Added

- 设计器与展厅新增 canonical、Open Graph 与 Twitter Card 元数据、内联 SVG favicon；展厅的标题与描述随中英文界面切换。 / Added canonical URLs, Open Graph and Twitter Card metadata, and an inline SVG favicon to the designer and gallery; the gallery title and description now follow the interface language.
- 静态站新增 `robots.txt`、`sitemap.xml` 与社交预览图 `preview.png`；[check-pages.cjs](check-pages.cjs) 线上健康检查会验证这些文件及 canonical 元数据。 / The static site now publishes `robots.txt`, `sitemap.xml`, and the social preview image `preview.png`; the online health check in `check-pages.cjs` verifies them along with the canonical metadata.
- 站点集成测试覆盖新增文件、元数据标签与预览图字节一致性；国际化浏览器测试增加元数据残留中文检查。 / Site integration tests cover the new files, metadata tags, and preview bytes; the i18n browser test now checks metadata for leftover Chinese.
- 仓库启用 Dependabot 安全更新（Secret Scanning 与推送保护此前已启用）。 / Enabled Dependabot security updates on the repository (Secret Scanning and push protection were already enabled).

### 修复 / Fixed

- 修复展厅 `translate()` 中局部变量遮蔽 `title()` 辅助函数导致语言切换报错的问题；该问题由新增的元数据国际化检查捕获。 / Fixed the gallery `translate()` local variable shadowing the `title()` helper, which broke language switching; the new metadata i18n check caught it.

## [0.16.1] - 2027-01-01 · 发布预演产物修复 / Release dry-run artifact fix

### 修复 / Fixed

- 修复发布工作流 `dry_run` 上传路径使用带 `v` 标签导致找不到资产的问题；现在使用去掉前缀的版本目录，并设置 `if-no-files-found: error`，预演会真正上传校验后的发布资产。 / Fixed the release workflow dry-run artifact path, which used the v-prefixed tag and matched no files; it now uses the unprefixed version directory with `if-no-files-found: error`, so dry runs upload the verified release assets.

## [0.16.0] - 2027-01-01 · 社区治理、测试深化与发布预演 / Community governance, deeper tests, and release dry runs

### 新增 / Added

- 新增 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)（参考 Contributor Covenant 2.1），并链接到 README、CONTRIBUTING 与 Issue 模板。 / Added `CODE_OF_CONDUCT.md` based on Contributor Covenant 2.1 and linked it from the READMEs, CONTRIBUTING, and issue templates.
- 发布工作流支持 `workflow_dispatch`：可输入已有标签并设置 `dry_run` 只构建、校验并上传 Actions artifact 而不创建 Release，也可用于重试失败的发布。 / The release workflow now supports `workflow_dispatch` with an existing tag: `dry_run` builds, verifies, and uploads an Actions artifact without publishing, and the same entry can retry a failed release.
- 新增 [tests/dsh-pack.test.cjs](tests/dsh-pack.test.cjs)：验证 DSH 插件清单、转义载荷、壁纸与嵌入插画校验，并用模拟 React 渲染器执行生成的客户端代码，覆盖滑条、贴纸、动效、中英文标签与无 portal 回退。 / Added `tests/dsh-pack.test.cjs`, which checks the DSH manifest, escaped payload, wallpaper and embedded art validation, and runs the generated client with a mock React renderer to cover the slider, stickers, motion, bilingual labels, and the no-portal fallback.
- 静态检查工具支持自定义根目录，并新增语法、JSON、版本、脚本目标与本地链接失败场景的单元测试。 / The static checker now accepts a custom root and has unit tests for syntax, JSON, version, script-target, and local-link failures.

### 改进 / Changed

- 覆盖率阈值提高至行 ≥84%、分支 ≥94%、函数 ≥92%。 / Raised coverage thresholds to lines ≥84%, branches ≥94%, and functions ≥92%.
- README、CONTRIBUTING 与 CHANGELOG 同步社区治理、发布预演与测试说明。 / Updated the READMEs, CONTRIBUTING, and CHANGELOG for governance, release dry runs, and test documentation.

## [0.15.0] - 2027-01-01 · 无障碍对比度、体积预算与供应链加固 / Accessibility contrast, size budgets, and supply-chain hardening

### 新增 / Added

- 无障碍浏览器测试集成 `axe-core`，对设计器、主要对话框与展厅执行 WCAG 2.0/2.1 A/AA 自动扫描。 / Integrated `axe-core` into the accessibility browser test to run automated WCAG 2.0/2.1 A/AA scans on the designer, main dialogs, and gallery.
- 新增 `tools/check-budget.cjs`（`npm run check:budget`），为 `dist/TintShell.html`、静态站页面、目录 JSON 与场景文件设置确定性体积预算，并纳入构建与发布工作流。 / Added `tools/check-budget.cjs` (`npm run check:budget`) with deterministic size budgets for the standalone designer, site pages, catalog JSON, and scene files, enforced in the build and release workflows.
- 所有 GitHub Actions 第三方 Action 固定到完整提交 SHA，并保留版本注释供 Dependabot 更新。 / Pinned every third-party GitHub Action to a full commit SHA with version comments for Dependabot updates.

### 修复 / Fixed

- 加深设计器浅色界面的次要文字颜色（`--dim` 与分段按钮文字），使目标标签与布局说明达到 WCAG AA 4.5:1 对比度。 / Darkened secondary text in the light designer (`--dim` and segmented-button labels) so target tabs and layout captions meet WCAG AA 4.5:1 contrast.
- 为体积预算检查补充单元测试，覆盖缺失输出与超限场景。 / Added unit tests for the size budget checker covering missing and oversized outputs.

## [0.14.1] - 2027-01-01 · 构建标签扫描与代码扫描清理 / Build tag scanner and code scanning cleanup

### 修复 / Fixed

- `build.cjs` 用显式标签扫描器替换用于内联脚本与样式的正则，支持注释、引号内属性与 `</script >` 等闭合形式，并消除 CodeQL `js/bad-tag-filter` 告警。 / Replaced the inline-tag regular expression in `build.cjs` with an explicit tag scanner that handles comments, quoted attributes, and closing forms such as `</script >`, clearing the CodeQL `js/bad-tag-filter` alert.
- 新增构建测试覆盖带注释与空格闭合标签的入口解析。 / Added a build test for entry tags with comments and spaced closing tags.
- 浏览器与发布工作流的中文字体安装改为仅在缺失时执行，并设置下载超时与时间上限，避免软件源异常阻塞发布。 / Made CJK font installation in the browser and release workflows conditional and time-bounded, so package mirror problems cannot stall releases.

## [0.14.0] - 2027-01-01 · 跨平台可复现构建 / Cross-platform reproducible builds

### 改进 / Changed

- `build.cjs`、`cli.cjs` 与 `gallery.cjs` 在读取文本资源时统一把 CRLF 规范化为 LF；Windows 与 Linux 检出生成的 `TintShell.html`、DSH 插件、Live Chat VSIX、Web Skin 与五目标 ZIP 现可得到相同 SHA-256（宠物示例因浏览器字体渲染差异除外）。 / Normalised CRLF to LF when reading text assets in build, CLI, and gallery code; Windows and Linux checkouts now produce identical SHA-256 values for `TintShell.html`, the DSH plugin, Live Chat VSIX, Web Skin, and the five-target ZIP (the pet example still varies with browser font rendering).
- 新增单元测试验证打包输出与检出换行符无关。 / Added a unit test proving bundled output is independent of checkout line endings.
- ARCHITECTURE 说明构建可复现性边界。 / Documented the reproducibility boundary in ARCHITECTURE.

## [0.13.0] - 2027-01-01 · 自动化发布与键盘可访问性 / Automated releases and keyboard accessibility

### 新增 / Added

- 新增标签驱动的发布工作流 [release.yml](.github/workflows/release.yml)：核对 `v*` 标签与 `package.json` 版本，运行静态检查、单元测试与覆盖率、构建和全部浏览器测试，生成宠物示例与发布资产，从 CHANGELOG 生成发布说明并创建 GitHub Release。 / Added a tag-driven release workflow that verifies `v*` against `package.json`, runs static checks, unit tests with coverage, the build, and the full browser suite, prepares the pet example and release assets, generates notes from the changelog, and creates the GitHub Release.
- 新增 [tools/release-notes.cjs](tools/release-notes.cjs) 与 [tools/make-pet-example.cjs](tools/make-pet-example.cjs)：前者从 CHANGELOG 小节生成带标签链接的发布说明，后者使用离线临时 Chrome 配置生成宠物示例 ZIP。 / Added `tools/release-notes.cjs` for tag-safe release notes from the changelog and `tools/make-pet-example.cjs` for the pet example ZIP using an offline temporary Chrome profile.
- 新增 [tests/keyboard-browser.cjs](tests/keyboard-browser.cjs)：覆盖对话框焦点与关闭恢复、Ctrl+S/Z 快捷键、放大预览的 inert 状态、模态焦点循环与展厅 `/` 搜索快捷键；浏览器测试增至 13 组。 / Added `tests/keyboard-browser.cjs` covering dialog focus and restoration, Ctrl+S/Z shortcuts, the inert expanded-preview state, modal focus trapping, and the gallery `/` search shortcut; the browser suite now has 13 files.

### 改进 / Changed

- CONTRIBUTING 与 ARCHITECTURE 更新自动化发布流程说明；README 浏览器测试列表加入键盘检查。 / Updated CONTRIBUTING and ARCHITECTURE for the automated release flow, and listed the keyboard check in both READMEs.
- 发布说明工具支持标题提取与相对链接到标签页的转换，并补充对应单元测试。 / The release notes tool extracts titles and converts relative links to tagged URLs, with unit tests.

### 修复 / Fixed

- 无障碍与键盘浏览器测试在点击展厅卡片后等待详情对话框打开，避免异步哈希导航造成的偶发失败。 / Accessibility and keyboard browser tests now wait for the gallery viewer dialog after clicking a card, avoiding a race with asynchronous hash navigation.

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
