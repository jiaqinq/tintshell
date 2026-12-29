# TintShell Agent 接口

在此目录使用 Node.js 22 即可。运行程序无需安装依赖、启动服务或连接任何已安装的 Agent。开发、验证和演示只使用本项目样例及用户明确提供的配色或作品，禁止探测、启动、安装、修改本机已有 Agent 及其配置、插件、认证或会话。不要自动应用主题、注册工具、发布或代用户投稿。

Use Node.js 22 from this directory. Work only with project samples or explicitly supplied palettes and scenes. Leave installed agents, plugins, credentials, settings and conversations untouched. Generate files only. Do not install extensions, apply themes or publish submissions automatically.

## 直接使用

用 `node cli.cjs gallery` 查询公开作品。带 `sceneFile` 的项目可用 `node cli.cjs scene aurora-station` 输出含媒体的完整作品。仅需配色时使用 `pick`。不要把视频、贴纸或壁纸的原始内容写进日志或公开稿件。

Use `gallery` to discover entries with a `sceneFile`. The `scene <slug>` command writes the full, reviewed project to stdout. Use `pick <slug>` for colors only. Keep embedded media out of logs.

在命令前添加 `--lang zh` 或 `--lang en`，可选择帮助、内置主题显示名及预览语言。命令、格式 ID 和 JSON 字段名保持不变。

Use `node cli.cjs --lang en --help` or `node cli.cjs --lang zh --help` for localized help. Apply the flag before each command in a pipeline. IDs and JSON keys are language independent.

`node cli.cjs agents` 的 `layouts` 含 40 条中英可切换的预览说明和参考链接。`mediaPackages` 列出能用 `make` 生成的动态包。参考链接是资料地址，无需联网读取。

The `layouts` object lists 40 localized preview notes and reference URLs. Use the keys in `mediaPackages` with `make`. No reference URL needs to be fetched.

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

- 程序无交互提示，不搜索本机路径。标准输入为单份 UTF-8 JSON，允许 BOM。常规配色命令上限 32 KiB，`make` 输入上限 40 MiB。推荐通过进程参数数组和 stdin 传递用户数据，避免拼接命令。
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

先用 `agents` 发现常规助手与配色格式。`export` 读取 `tintshell-v1` 配色。`make` 还可以读取用户主动交付的 `tintshell-scene-v1` 完整作品。常规主题、`vsix` 和 `bundle` 只转换支持的外观字段，忽略壁纸、贴纸、权限和模型参数。下方三种动态包会携带媒体。不要把完整作品当作配色投稿。

使用 `node cli.cjs make claude`、`node cli.cjs make vsix` 或 `node cli.cjs make bundle`，从标准输入提供 JSON。输出对象包含 `filename`、`encoding`（utf8 或 base64）和 `content`。可用 Node 的 `Buffer.from(result.content, result.encoding)` 解码。单格式结果的 `mapped` 和 `skipped` 分别列出采用与未采用的组件属性。跨软件 ZIP 在 index.json 中记录每个格式的结果。早期作品缺少 bindings 时仅采用命名组件，在网页打开后重新保存可补全当前场景的点选映射。

以独占创建方式把交付文件保存在工作区。不要运行应用、修改配置或替用户安装。真实窗口的复核只使用 GitHub 托管的临时环境和公开的合成样例。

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

## 多目标与实测 · Multiple targets and evidence

`node cli.cjs agents` 返回 `destinations` 和 `layouts[id].observed`。可用 `#actual/<id>` 查看核实到的窗口，`#agent/<id>` 打开可编辑设计。版本、阶段与中英文说明分别在 `version`、`stage`、`zh` 和 `en` 中。共用宿主和启动页不能证明登录后的面板可用。

`node cli.cjs make selected codex cursor zed` reads a palette or complete scene on stdin. Decode the base64 ZIP and read `index.json`. With no IDs, the CLI uses saved destinations or the active layout. Only select plugins the user requested. A plugin can include executable code, original media, sound and metadata. The optional trailing flag `--scene` includes the editable project, including hidden assets. Pet ZIP and animated terminal layers use browser encoders. No agent installation, configuration lookup or user account is required.

多目标 ZIP 分目录生成，`index.json` 记录各目标的路径、适配范围和原生组件映射。省略 ID 时按作品的目标列表或当前界面生成。只按用户选择加入插件，插件可能携带代码和原始音视频。末尾加 `--scene` 会保留完整工程和隐藏素材。宠物包和终端动态图层需在浏览器中生成。

## 动态包 · Motion packages

以下三种命令只从 **stdin** 读取一份配色或作品，不接受输入文件路径、URL 或投稿外壳。要保留媒体，使用 `scene <slug>` 输出或用户提供的 `.scene.json` 字节。只有配色时可使用 `create` 或 `pick` 的输出。CLI 会使用默认布局，并按需读取仓库内置插画。

Each command below reads one UTF-8 JSON document from **stdin**, up to 40 MiB. Use `tintshell-scene-v1` for embedded media or `tintshell-v1` for a palette and default layout. Supply the document itself. File paths, URLs and submission envelopes are invalid input.

| 命令 · Command | 文件 · File | 用途 · Scope |
| --- | --- | --- |
| `node cli.cjs make dsh` | `tintshell-dsh.zip` | [DeepSeek Harness](DSH.md) 输入区外观滑块 · Input dock appearance slider |
| `node cli.cjs make live-vsix` | `tintshell-live-chat.vsix` | [VS Code 独立动态聊天面板](LIVE-VSIX.md) · Separate VS Code chat panel |
| `node cli.cjs make web-skin` | `TintShell-Web-Skin.zip` | [Chrome、Edge 网页皮肤](WEB-SKIN.md) · Click-to-apply browser extension |

输出为含 `format`、`filename`、`mime`、`encoding` 和 `content` 的 JSON。用 `base64` 解码后再写二进制文件。以下示例在内存中传递作品，只将选中的包写入尚不存在的文件。可将 `target` 改为表中另外两个目标。

The result is JSON with a Base64 payload. Keep the input and output out of logs. The example pipes a reviewed project through memory and writes just the selected package with exclusive creation. Change `target` to choose another package.

```js
const {execFileSync} = require('node:child_process')
const {writeFileSync} = require('node:fs')
const run = (args, input) => execFileSync(process.execPath, ['cli.cjs', ...args], {
  input, maxBuffer: 96 * 1024 * 1024, windowsHide: true
})
const target = 'dsh'
const scene = run(['scene', 'aurora-station'])
const result = JSON.parse(run(['make', target], scene))
if (result.format !== target || result.encoding !== 'base64') throw Error('Unexpected package')
writeFileSync(result.filename, Buffer.from(result.content, 'base64'), {flag:'wx'})
```

**隐私与执行边界。** 这三种包包含可执行扩展代码，还可能保留完整的图片、贴纸文字、原视频和音轨。关闭动态或静音播放仍可能保留原件。生成过程不会联系模型。Live Chat 安装后由用户主动发送消息时才会请求使用所选 Copilot 模型。不要替用户发送消息、安装、加载、公开或上传这些包。需要纯配色时选 `make vsix` 或 `make bundle`。

**Privacy and execution.** These packages include executable code and may retain original images, sticker text, video and audio tracks, even with motion or sound disabled. Generation makes no model calls. Installed Live Chat can contact the selected Copilot model when a user sends a message. Leave installation and sending to the user. Use `make vsix` or `make bundle` for color-only output.

[WezTerm 图层包](TERMINAL.md) 由用户点击网页下载时离线生成。原样 GIF 保留元数据。视频、动态 WebP 和需变换的 GIF 最多转换前 4 秒、32 帧为无声 GIF。关动态仅导出 PNG。CLI 不提供这项转码。

The [WezTerm ZIP](TERMINAL.md#english) uses browser-only conversion at download time. Unchanged GIFs retain metadata. Videos, animated WebP and transformed GIFs become silent loops of up to 4 seconds or 32 frames. Turning motion off produces PNGs only.
