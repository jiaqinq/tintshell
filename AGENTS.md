# TintShell Agent 接口

在此目录使用 Node.js 22 即可。运行程序无需安装依赖、启动服务或连接任何已安装的 Agent。开发、验证和演示只使用本项目样例及用户明确提供的配色，禁止探测、启动、安装、修改本机已有 Agent 及其配置、插件、认证或会话。不要自动应用主题、注册工具、发布或代用户投稿。

## 直接使用

用 `node cli.cjs gallery` 查询公开作品。带 `sceneFile` 的项目可用 `node cli.cjs scene aurora-station` 输出含媒体的完整作品。仅需配色时使用 `pick`。不要把视频、贴纸或壁纸的原始内容写进日志或公开稿件。

Use `gallery` to discover entries with a `sceneFile`. The `scene <slug>` command writes the full, reviewed project to stdout. Use `pick <slug>` for colors only. Keep embedded media out of logs.

在命令前添加 `--lang zh` 或 `--lang en`，可选择帮助、内置主题显示名及预览语言。命令、格式 ID 和 JSON 字段名保持不变。

Use `node cli.cjs --lang en --help` or `node cli.cjs --lang zh --help` for localized help. Apply the flag before each command in a pipeline. IDs and JSON keys are language independent.

```sh
node cli.cjs --help
node cli.cjs list
node cli.cjs schema
node cli.cjs create dusk --name "Moon" --accent "#CBB6FF" | node cli.cjs check
node cli.cjs create ink | node cli.cjs fix | node cli.cjs export gemini
node cli.cjs gallery
node cli.cjs pick tidal-night | node cli.cjs edit --name "Ocean" | node cli.cjs draft --author "Example" --remix-of tidal-night
```

所有命令只向标准输出返回结果。需要交给用户时，可将输出保存到工作区未占用的文件。不要覆盖已有文件。以下示例使用 Node.js 的独占创建模式，适合由 Agent 通过 JavaScript 工具直接执行。

```js
const {execFileSync} = require('node:child_process')
const {writeFileSync} = require('node:fs')
const run = (args, input = '') => execFileSync(process.execPath, ['cli.cjs', ...args], {input, encoding:'utf8'})
const input = run(['create', 'ocean', '--name', 'Tide', '--accent', '#8ECFFF'])
const fixed = run(['fix'], input)
const report = JSON.parse(run(['check'], fixed))
if (report.ok) {
  writeFileSync('tide.tint.json', fixed, {flag:'wx'})
  writeFileSync('tide.html', run(['preview'], fixed), {flag:'wx'})
}
```

## 命令约定

- 无需对话或确认。程序从命令参数或标准输入接收配色，不搜索本机路径。输入为单份 UTF-8 JSON，允许 BOM，最多 32 KiB。推荐通过进程参数数组和 stdin 传递用户数据，避免拼接命令。
- `list` 返回预设与导出标识。`create <id>` 基于预设创建。`edit` 从标准输入读取配色。两者都可选传 `--name`、`--opacity` 和 `--bg` 等八个颜色。颜色须为六位十六进制并带井号。名称最多 28 个 Unicode 码点。预览不透明度为 40 到 100 的整数。
- `check` 输出 JSON。退出码 0 表示通过，1 表示某些色值对比度偏低。检查比较纯色背景和面板，取较低比值。文字目标 4.5，次要文字参考 3。不要据此保证所有实际界面都符合无障碍规范。`fix` 返回调整过的配色，保留原始输入便于用户比较。
- `export <target>` 输出原始内容。`codex`、`terminal`、`claude`、`gemini`、`pi` 对应五种客户端。`vscode`、`windows-terminal`、`css` 对应宿主配色。`palette` 是可编辑 JSON，`card` 是用于分享的 SVG。`preview` 单独生成预载此主题的离线 HTML。各格式限制见 FORMATS.md。
- `gallery` 列出收录的主题、作者和来源。用 `pick <slug>` 取得配色。改编后用 `draft --author <公开昵称> --remix-of <原作 slug>` 输出投稿 JSON。独立作品省略来源参数。没有网络上传行为。
- 参数或数据错误时退出码为 2，标准输出为空，标准错误为单个 JSON 对象，含 `error`。程序不会提示用户输入文件路径。
- 无法运行 Node 时，可以直接读取 `public/catalog.json` 中的预设或社区配色，将其包装为 `{"format":"tintshell-v1","theme":...}`，按 `theme.schema.json` 核对后提供给用户。

## 项目验证

```sh
node --test
node build.cjs
node site.cjs
```

单文件版位于 dist/TintShell.html。发布目录仅为 public。可选浏览器测试见 README。不要把测试档案、投稿草稿或临时文件打入发布目录。

## 适配范围发现

先用 `agents` 发现可选的助手与导出格式。社区及常规命令使用 `tintshell-v1` 配色。唯有 `make` 还可以读取用户主动交付的 `tintshell-scene-v1` 完整作品，限 40 MiB。它忽略壁纸、贴纸、权限和模型参数，只转换支持的外观字段。不要将完整作品作为配色投稿。

使用 `node cli.cjs make claude`、`node cli.cjs make vsix` 或 `node cli.cjs make bundle`，从标准输入提供 JSON。输出对象包含 `filename`、`encoding`（utf8 或 base64）和 `content`。可用 Node 的 `Buffer.from(result.content, result.encoding)` 解码。单格式结果的 `mapped` 和 `skipped` 分别列出采用与未采用的组件属性。跨软件 ZIP 在 index.json 中记录每个格式的结果。早期作品缺少 bindings 时仅采用命名组件，在网页打开后重新保存可补全当前场景的点选映射。

以独占创建方式把交付文件保存在工作区。不要运行应用、修改配置或替用户安装。另有可选的 WezTerm 图层包由用户在网页中主动生成，可能包含个人图片。真实窗口的复核只使用 GitHub 托管的临时环境和公开的合成样例。

调用 `node cli.cjs agents` 或读取站点的 [catalog.json](https://jiaqinq.github.io/tintshell/catalog.json) 获取 profiles 和 targets。按 profiles 中的 kind 告知用户实际范围。

| kind | 交付 |
| --- | --- |
| direct | 按 format 输出对应客户端的主题、专用着色文件或颜色片段 |
| editor | 仅输出编辑器可识别的配色，独立的助手窗口不保证跟随 |
| terminal | 输出终端方案，应用自定义的颜色可能不变。默认 windows-terminal，也可显式指定 alternatives 中的宿主 |

```sh
node cli.cjs create city | node cli.cjs export opencode
node cli.cjs create grove | node cli.cjs export cursor
node cli.cjs create ink | node cli.cjs export copilot-cli --host iterm2
```

格式和版本说明见 [FORMATS.md](FORMATS.md)。有多个版本时请按用户已知的使用环境选择，无法确定时交付带标注的候选导出，不探测本机。
