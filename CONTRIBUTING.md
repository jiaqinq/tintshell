# 参与贡献 / Contributing

感谢你愿意改进 TintShell。开始之前请阅读 [AGENTS.md](AGENTS.md)、[ARCHITECTURE.md](ARCHITECTURE.md)、[COMMUNITY.md](COMMUNITY.md)、[SECURITY.md](SECURITY.md) 和 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

Thanks for helping improve TintShell. Please read [AGENTS.md](AGENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md), [COMMUNITY.md](COMMUNITY.md), [SECURITY.md](SECURITY.md), and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) first.

## 基本原则 / Ground rules

- **不要触碰已安装的 Agent 软件。** 开发、测试和演示只使用仓库样例、临时目录和明确提供的输入；不要探测、启动、安装或修改本机的 Agent、编辑器、终端、插件、配置、凭据或会话。
- **零运行时依赖。** 标准构建、CLI 和单元测试只需要 Node.js 22+，不引入打包器或第三方运行时库。浏览器与 Node 共用的文件保持经典脚本写法（`globalThis.Tint*`）。
- **只生成文件。** 不自动应用主题、安装扩展、发送消息、上传或发布投稿。动态包必须由用户审阅后手动安装。
- **保护隐私。** 不要提交 `.qa/`、`dist/`、`public/`、令牌、本机路径、个人媒体或真实客户端配置。它们已在 `.gitignore` 中忽略。
- **Never touch installed agent software.** Use repository samples, temporary directories, and explicit inputs only. Do not probe, launch, install, or modify installed agents, editors, terminals, plugins, settings, credentials, or sessions.
- **Zero runtime dependencies.** Node.js 22+ is enough for the standard build, CLI, and unit tests. Browser and Node share classic scripts.

## 开发环境 / Development setup

```sh
git clone https://github.com/jiaqinq/tintshell.git
cd tintshell
node --version   # Node.js 22 or newer
node --test
node tools/check-source.cjs
node build.cjs
node site.cjs
```

`build.cjs` 生成单文件版 `dist/TintShell.html`；`site.cjs` 生成 `public/` 静态站。也可以用 `npm test`、`npm run lint`、`npm run build`、`npm run site`、`npm run test:coverage`。

构建后可运行 `npm run check:budget` 检查单文件版与静态站的体积预算。新增第三方 Action 时请固定到完整提交 SHA（保留 `# vX` 注释），由 Dependabot 维护更新。

## 浏览器回归测试 / Browser regression tests

浏览器测试使用本机 Chrome 的临时离线配置，不读取已有用户资料，也不会访问已安装的 Agent。先构建 `dist/TintShell.html` 与 `public/`，再按 [README](README.md) 在 `.qa` 中安装 `playwright-core` 与 `axe-core`，然后运行 `npm run test:browser`（包含 `tests/accessibility-browser.cjs` 的 WCAG A/AA 自动检查、`tests/performance-browser.cjs` 的离线加载/DOM/堆预算冒烟检查，以及 `tests/workbench-browser.cjs` 的 40 页面与多目标打包端到端检查）。CI 在 Ubuntu 上运行同一组浏览器测试；真实窗口的取证只在 GitHub 托管的临时环境中进行。

Browser tests launch local Chrome with a temporary offline profile and never inspect installed agents. Build `dist/TintShell.html` first, then follow the [README](README.en.md) to install `playwright-core` under `.qa` and run the browser test files.

## 修改约定 / Guidelines

- 每个 PR 尽量聚焦一个主题，并说明行为变化、验证方式和可能的影响。
- 行为变更需要补充或更新测试；`tests/` 中的单元测试在三个操作系统上运行，路径相关逻辑请使用 `node:path` 和 `os.tmpdir()`。
- 面向用户的文本、帮助信息和文档请同步更新中文与英文（`README.md` / `README.en.md`、`lang.js`）。
- 保持格式与现有代码一致（2 空格缩进、LF 换行、UTF-8、无分号省略风格按文件现状）。提交前运行 `npm run lint` 和 `npm test`。
- 社区主题投稿请遵循 [COMMUNITY.md](COMMUNITY.md) 的文件规则和授权确认，使用 `.github/PULL_REQUEST_TEMPLATE.md` 中的核对项。投稿目录只接受普通文件，不接受子目录、符号链接或 Windows 目录联接。

## 发布流程 / Releasing

维护者发布新版本时：

1. 更新 `package.json` 的 `version`（CLI 版本自动读取该字段）和 [CHANGELOG.md](CHANGELOG.md)。新版本的小节标题可写成 `## [x.y.z] - 日期 · 中英文标题`，发布说明会从该小节生成。
2. 运行 `npm run lint && npm test && npm run build && npm run site`；涉及界面的变更再运行 `npm run test:browser`。
3. 提交版本变更并推送到 `main`，等待 [pages.yml](.github/workflows/pages.yml) 的三平台单元测试、覆盖率、静态检查、浏览器测试、构建和 GitHub Pages 部署通过。
4. 创建并推送标签 `vX.Y.Z`。[release.yml](.github/workflows/release.yml) 会核对标签与 `package.json` 版本，重新运行全部检查，生成宠物示例与 `dist/release-<version>/` 资产，从 CHANGELOG 生成发布说明并创建 GitHub Release。也可以在 Actions → Release TintShell 中手动输入已有标签并勾选 `dry_run`，只构建、校验并上传 Actions artifact 而不创建 Release；发布失败时可用同一入口对原标签重试。
5. 如需在本地预演，可运行 `node tools/make-pet-example.cjs .qa/nova09.zip`、`npm run release:prepare -- --pet-zip .qa/nova09.zip` 和 `node tools/release-notes.cjs --version X.Y.Z`。发布后 [health.yml](.github/workflows/health.yml) 会定期核对线上站点与仓库是否一致。

Maintainers: update the version and changelog, run lint/tests/build/site (and `npm run test:browser` for UI changes), commit and push `main`, then create and push tag `vX.Y.Z`. [release.yml](.github/workflows/release.yml) verifies the tag against `package.json`, runs all checks, builds the pet example and release assets, generates release notes from the changelog, and creates the GitHub Release. It can also be dispatched manually with an existing tag and `dry_run` to verify assets without publishing, or to retry a failed release. Pushing `main` runs the cross-platform test matrix, coverage, static checks, browser tests, build, and Pages deployment.
