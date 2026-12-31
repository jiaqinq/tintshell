# TintShell 彩壳

[简体中文](README.md) · **English**

TintShell is an offline theme designer for coding agents. Start with an image or a community palette. Check how the colors look in chat, code, diffs, and logs, then export a theme for your editor or terminal.

**[Open the designer](https://jiaqinq.github.io/tintshell/?lang=en)** · **[Community gallery](https://jiaqinq.github.io/tintshell/gallery.html?lang=en)** · [Download the offline version](https://github.com/jiaqinq/tintshell/releases/latest) · [Contribute a theme](COMMUNITY.md) · [Agent interface](AGENTS.md) · [JSON catalog](https://jiaqinq.github.io/tintshell/catalog.json) · [Export guide](FORMATS.md)

[![GitHub release file downloads](https://jiaqinq.github.io/tintshell/deliveries-en.svg)](https://github.com/jiaqinq/tintshell/releases)

[![Test and publish TintShell](https://github.com/jiaqinq/tintshell/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/jiaqinq/tintshell/actions/workflows/pages.yml)

The badge counts downloads of HTML, JSON, ZIP, and VSIX files from published GitHub releases. It refreshes about every six hours. [See the total and timestamp](https://jiaqinq.github.io/tintshell/deliveries.json). Repeat and automated downloads can count, so the total cannot tell you how many people use TintShell. The designer assigns no visitor IDs and sends no telemetry about visits, edits, exports, or project contents.

[![TintShell with the gallery on the left, a coding assistant preview in the center, and color and contrast controls on the right](docs/preview-en.png)](https://jiaqinq.github.io/tintshell/?lang=en)

Choose [English](https://jiaqinq.github.io/tintshell/?lang=en) or [简体中文](https://jiaqinq.github.io/tintshell/?lang=zh). Both online and offline versions start in Chinese for Chinese browsers and English otherwise. Switch languages in the top bar without losing edits. Your choice stays in this browser. The detailed reference guides are in Simplified Chinese.

## Design with real window references

Open the [Zed workspace](https://jiaqinq.github.io/tintshell/?lang=en#actual/zed) and switch between the default settings and the tested palette. Stay in **Actual** while switching agents to see the version, screen and scope of each run. Try [Codex desktop startup](https://jiaqinq.github.io/tintshell/?lang=en#actual/codex), [Codex CLI](https://jiaqinq.github.io/tintshell/?lang=en#actual/terminal) or the [OpenCode model picker](https://jiaqinq.github.io/tintshell/?lang=en#actual/opencode).

The [bilingual comparison](UI-AUDIT.md) covers 40 layouts. Some share the same host. Codex and ChatGPT desktop reached sign-in. Three JetBrains profiles stopped at the license agreement. Choose **Design** to edit simulated chats, code and diffs. The sample log belongs to TintShell. **Actual** shows fixed test results. Signed-in screens and unverified controls still need checking on the relevant version.

1. Use **For** to choose one or more apps. Full projects remember the selection. Override it for a single export from **Export theme**. The 45 choices include editors, terminal hosts, plugins and generic variables. For multiple targets, extract the ZIP and find the file for each app in `index.json`. Formats and supported controls vary by app.
2. In designs with a model control, click its name or select the model panel under **Components**. Style the search field, rows, selection and marks. The Windows Codex reference puts the model and reasoning controls inside the composer, with permissions and branch below. The sample menu and slider do not access your account or change the model.
3. Open **Pet** and import a single image or a 1536 × 1872 sheet in an 8 × 9 grid. Preview nine motions or insert the current frame as a sticker. The ZIP includes [Codex format](https://github.com/openai/codex/blob/main/codex-rs/tui/src/pets/model.rs) `pet.json`, a WebP sheet and a standalone PNG. Exported files were checked. Loading in a client is unverified. Other apps need their own image import support.

## Drag to change an entire scene

Open [Orbit Walk](https://jiaqinq.github.io/tintshell/?lang=en#theme/orbit-walk). Drag the slider above the composer to switch between six backgrounds, accents and characters. Choose **Reactive slider** to edit 2–31 steps, import portraits and backgrounds, and pick one of six tracks. Save an editable project or [share it in the gallery](https://jiaqinq.github.io/tintshell/gallery.html?lang=en#theme/orbit-walk).

Choose **Sources** for layout notes, references and the isolated run.

- [DeepSeek Harness Web](DSH.md) adds a visual slider above the input. Dragging changes the look without changing model settings or permissions.
- [VS Code Live Chat](LIVE-VSIX.md) opens a separate decorated panel. Sending a message uses the selected language model and may incur charges.
- [Web skin](WEB-SKIN.md) is an optional Chrome or Edge extension. Click to toggle on ChatGPT, Claude, Gemini or Copilot. Tested on local fixtures. Site changes and content policies may limit effects.

**Use theme → Motion** builds a package locally. Review the executable code, original audio, metadata and hidden media before installing or sharing. Nothing installs automatically.

## Explore the community gallery

The [community gallery](https://jiaqinq.github.io/tintshell/gallery.html?lang=en) features reviewed palettes and full themes. Search by title or creator and filter by light or dark themes, originals, or remixes. Check the creator and source, copy a link, or open a theme in the designer to make a remix.

- For a **palette**, download its `.tint.json` and open it with **Import palette**.
- For a **full theme**, select **Live preview** to see it on the TintShell canvas. Try the team sample [Aurora Station](https://jiaqinq.github.io/tintshell/gallery.html?lang=en#theme/aurora-station), or download its `.scene.json` and use **Project files** to open, edit, and save it.

**Each theme’s download count** totals downloads of its palette or full project files across public GitHub releases, grouped by the community slug. A live preview loads the project from the gallery site on demand. Previews and designer exports do not count. Counts may lag and include repeated or automated downloads, so they cannot tell you how many people use a theme.

The gallery requests download totals from GitHub’s public API when you open the page and refreshes them periodically while the page is visible. TintShell sends no search terms, theme contents, or visitor IDs with those requests. The offline designer makes no network requests.

## Use a theme in your software

Choose an agent and palette. Select **Export preview (导出预览)** to see which styles the target format can represent, then **Use theme (应用到软件)**. Expand the component list to see which changes will carry over. You choose when to import the downloaded files. The canvas simulates the layout. **Evidence** shows the recorded state for the tested version.

| Target | How to use the export |
| --- | --- |
| Codex, Claude Code, Pi, Gemini CLI, and other clients | Download the file for your client and follow the instructions in the dialog. See [component mappings](NATIVE.md) and [file formats](FORMATS.md). |
| VS Code and compatible editors | Download the [VSIX theme](VSIX.md). In the Extensions view, choose **Install from VSIX…**, then select the color theme. The package contains color declarations and no executable extension code. |
| Terminal assistants with wallpaper or animation | Choose [Wallpaper & stickers (壁纸与动态贴纸)](TERMINAL.md) under a terminal profile. Extract the ZIP and follow the included instructions to open a separate WezTerm window. With motion enabled, TintShell preserves animated GIFs and converts motion effects on text and static stickers to GIFs. Animated WebP and video can be converted to GIF loops. Video uses up to four seconds and 32 frames. The terminal draws these layers behind the text. |
| Multiple apps | **Download cross-app palette bundle (下载跨软件配色包)** gives you 20 client and host color files, a VSIX, instructions, and an index. Use the files for your target apps. |

### Verified in real windows

[Hosted tests](https://github.com/jiaqinq/tintshell/actions/runs/52572544819) checked [VS Code 1.151.1 colors](docs/vscode.png), [Live Chat](docs/vscode-live.png) and its [second frame](docs/vscode-live-second.png), and [Pi 1.12.0 in WezTerm](docs/pi.png) with a moving wallpaper and star in the [next frame](docs/pi-second.png). The [DeepSeek Harness Web 0.4.0-rc.2 run](https://github.com/jiaqinq/tintshell/actions/runs/52574510974) compared the slider [before](docs/dsh-before.png) and [after](docs/dsh-after.png) a mouse drag.

These tests ran without signing in or connecting to a model. Other profiles have varying levels of coverage. Appearance can vary by version.

## Customize the interface

Try the [Codex desktop layout](https://jiaqinq.github.io/tintshell/?lang=en#agent/codex), [Claude Code terminal](https://jiaqinq.github.io/tintshell/?lang=en#agent/claude), or [Cursor editor](https://jiaqinq.github.io/tintshell/?lang=en#agent/cursor). The previews use fictional messages and tool output. Some assistants share a terminal or editor layout. The reasoning and permission controls demonstrate appearance only. They cannot call a model, grant access, or change a client’s settings.

1. Open **Parts → Pick an element (组件 → 点选美化)** and click a bubble, code block, icon, or input. The first part of the dropdown styles a whole category. **Select by layer (逐层选择)** targets nested elements in the current agent and scene. You can pick through stickers. Individual overrides take precedence over category styles.
2. Adjust colors, background opacity, fonts, letter spacing, borders, shadows, and blur. The reasoning slider (推理强度滑条) has separate controls for the track, fill, and thumb. Select the permissions menu (权限菜单) to preview it open. You can undo, redo, or reset changes. You can style up to 250 components per project, with multiple properties per component.
3. Import GIF or animated WebP wallpaper. **Motion (动态)** controls animated backgrounds, streaming replies, and stickers. It starts off if your browser requests reduced motion.
4. Add individual elements in **Stickers (贴纸)**. You can use PNG, JPEG, GIF, WebP, AVIF, SVG, MP4, WebM, text, and emoji. GIF and animated WebP retain motion, SVGs become still images, and videos loop silently in the preview. Drag to move, resize, or rotate. Flip horizontally or vertically, adjust opacity, reorder layers, duplicate, delete, or fill the canvas with an element as a background. Limits are 6 MB per image, 12 MB per video, 20 MB per import, and 32 elements and 40 MiB per project.

| What to keep | How to save it |
| --- | --- |
| Palette, preset illustration ID, and preview opacity | **Save palette (保存配色)** stores it in this browser. Export a `.tint.json` palette to move it elsewhere. |
| Components, simulated controls, scene, motion, wallpaper, stickers, and videos | Open **Project files (作品存取)** and save a `.scene.json` project. Import it from the same dialog to resume editing. |
| A standalone animated demo | In the online or single-file designer, choose **Project files → Export standalone demo** to download HTML. |

**Full projects retain original videos, including any audio and metadata, even when the preview is muted.** Check projects, demo HTML, and WezTerm packages before sharing. Palette-only submissions, palette files, and cross-app color bundles exclude user images and videos. Actual clients may support only some styles, layouts, and animations. The reasoning and permission controls simulate appearance only.

## Remix a theme

1. Pick a preset under **Featured (精选)** or open **Themes → Gallery (主题库 → 社区)** and search for the team example **Tidal Night (潮汐夜航)**. Click a palette to edit it. You can also drop a PNG, JPEG, or WebP image up to 20 MB into the palette editor to extract colors in the browser.
2. Change the background, text, or accent under **Palette (配色编辑)**. Switch to **Diff (差异)** to compare additions and deletions. **Contrast check → Auto-adjust (对比度检查 → 自动调整)** fixes low-contrast colors. You can undo the changes.
3. **Save palette (保存配色)** adds a palette to **Saved (我的)** in this browser. To continue on another device, use **Export → TintShell palette (导出主题 → 彩壳配色)**, then open the `.tint.json` file with **Import palette (导入配色)**. To share a visual sample, export an SVG card.

Use **More agents (更多 Agent)** to search by name. The 38 entries include 11 dedicated theme or color formats, 20 editor profiles, and 7 terminal profiles. OpenCode V1 and V2 have separate entries. Cursor, Windsurf, and Copilot use host editor colors. Custom panels and hard-coded colors may stay unchanged.

The contrast check compares each foreground color with both the solid background and the panel, then reports the lower ratio. The targets are 4.5:1 for body text and 3:1 for secondary text. Fonts, transparency, terminal settings, and client versions can affect readability.

The designer works without a login or API key. It never reads real sessions or client configuration, and it leaves installation and activation to you. Images are processed locally and may remain in the current page’s undo history. Saved palettes, palette files, and sharing cards exclude the original image. Reopening a palette extracted from an image shows a gradient background.

## Share a theme with the community

In **Themes → Gallery**, expand **Prepare a submission**. Enter a public nickname and confirm the source of your remix. You can also [open the submission form directly](https://jiaqinq.github.io/tintshell/?lang=en#submit).

- **Palette only** is the default. Submit a JSON file up to 8 KiB under [community/](https://github.com/jiaqinq/tintshell/tree/main/community). The team sample [Tidal Sunrise](community/tidal-sunrise.json) is a remix of [Tidal Night](community/tidal-night.json).
- For a **Full theme**, submit a JSON file up to 40 MiB under [scenes/](https://github.com/jiaqinq/tintshell/tree/main/scenes). Wallpaper, original pet and sticker images, text, hidden layers, videos, audio, and metadata may all become public. Remove private information and secrets. Check that you have permission to share each asset and allow remixes, then confirm that the assets may be published.

**Download submission JSON** saves a local file with attribution and source details. Review the file, then follow the [submission guide](COMMUNITY.md) and open a GitHub pull request for the appropriate directory. The gallery lists your work after approval, merge, and deployment.

## 23 export formats

Try [OpenCode V2](https://jiaqinq.github.io/tintshell/?lang=en#agent/opencode), [Kimi Code CLI](https://jiaqinq.github.io/tintshell/?lang=en#agent/kimi), or [Cursor editor colors](https://jiaqinq.github.io/tintshell/?lang=en#agent/cursor), or [pick a community palette in the designer](https://jiaqinq.github.io/tintshell/?lang=en#community).

| Target | CLI identifier | Output and scope |
| --- | --- | --- |
| Codex desktop | `codex` | One theme string to import in Appearance settings |
| Claude Code | `claude` | JSON theme with prompt, message, and status colors |
| Codex CLI | `terminal` | `.tmTheme` file for syntax highlighting and diff backgrounds |
| Gemini CLI | `gemini` | A single custom theme JSON object |
| Pi | `pi` | Terminal UI, tool output, syntax, and HTML export colors |
| OpenCode | `opencode`, `opencode-v1` | Separate JSON themes for V2 and V1 |
| Kimi Code CLI and Qwen Code | `kimi`, `qwen` | A JSON palette for each client |
| Aider and Hermes Agent | `aider`, `hermes` | A YAML color snippet or skin file |
| Editors | `vscode-settings`, `zed`, `jetbrains` | Settings snippet, Zed theme, or IntelliJ Platform .icls file |
| Additional terminals | `iterm2`, `ghostty`, `alacritty`, `kitty` | A terminal color preset or configuration snippet |
| VS Code-compatible editors | `vscode` | A color theme file for an extension to declare |
| Windows Terminal | `windows-terminal` | One scheme including 16 ANSI colors |
| Websites and custom interfaces | `css` | Eight `--tintshell-*` custom properties for stylesheets |
| Editable palette | `palette` | A `.tint.json` file with eight colors, a name, an illustration ID, and preview opacity |
| Sharing card | `card` | A standalone 1080 × 1350 SVG |

Standard client themes omit wallpaper and preview opacity. Check [manual import instructions and limitations](FORMATS.md) before using a file. Back up your settings and merge only the relevant fields into existing configurations.

## Use TintShell from an agent or script

The [JSON catalog](https://jiaqinq.github.io/tintshell/catalog.json) lists presets, community palettes, attribution, and export targets. Use `presets[i]` or `community[i].theme` as the `theme` property in a palette document with `"format": "tintshell-v1"`. Validate it against the [JSON Schema](https://jiaqinq.github.io/tintshell/theme.schema.json) before importing it into the designer.

Run these commands from the repository root with Node.js 22. Place `--lang en` or `--lang zh` before each command to localize help, built-in preset names, and previews. IDs and JSON keys stay the same.

```sh
node cli.cjs --version
node cli.cjs --lang en agents
node cli.cjs --lang zh --help
node cli.cjs pick tidal-night | node cli.cjs edit --name "Tide" --accent "#8ECFFF" | node cli.cjs check
node cli.cjs create ink | node cli.cjs fix | node cli.cjs export css
node cli.cjs create dusk | node cli.cjs make vsix
```

The CLI reads standard input and writes to standard output. `--version` (or `-v`) returns JSON with `name` and `version`; `export` emits raw file contents. `make` returns JSON. For a VSIX or cross-app bundle, decode its `content` field from Base64 before saving the bytes. Use `preview` to create offline HTML with a palette preloaded, or `draft` to prepare a gallery submission. See [AGENTS.md](AGENTS.md) or run `node cli.cjs --help` for arguments, exit codes, and examples.

## Work offline, build, and test

Download `TintShell.html` from [GitHub Releases](https://github.com/jiaqinq/tintshell/releases/latest) and open it in your browser. It includes the editor, six original illustrations, verified screenshots, and a snapshot of community palettes. To edit a full theme offline, download its `.scene.json` too.

To build from [source](https://github.com/jiaqinq/tintshell), run the following commands in the repository root. The standard build and unit tests have no external dependencies.

```sh
node --test
node build.cjs
node site.cjs
```

`npm test`, `npm run build`, and `npm run site` run the same three commands; no dependencies need to be installed.

`build.cjs` creates the standalone `dist/TintShell.html`. `site.cjs` writes the designer (`index.html`), community gallery (`gallery.html`), `catalog.json`, and `theme.schema.json` to `public/`. You can also open the source `index.html` directly. The build step embeds the community data.

After building, run `npm run check:budget` to verify the size budgets for the standalone file, site pages, catalog, and scene files.

The [browser tests](tests/browser.cjs) run Chrome in a temporary offline profile. They cover 12 viewport sizes, five preview types, four scenes, image-based color extraction, download and reimport, and remix attribution. CI runs the same suite on Ubuntu, including the [accessibility check](tests/accessibility-browser.cjs); running them locally is optional. Viewport tests cannot verify behavior on a physical phone. Build the standalone file and static site first, then run `npm run test:browser` or the individual files below.

```sh
npm install --prefix .qa --no-save --no-package-lock --ignore-scripts playwright-core@1.56.1 axe-core@4.10.3
node tests/browser.cjs
node tests/studio-browser.cjs
node tests/delivery-browser.cjs
node tests/language-browser.cjs
node tests/gallery-browser.cjs
node tests/media-browser.cjs
node tests/profile-browser.cjs
node tests/terminal-motion-browser.cjs
node tests/live-vsix-browser.cjs
node tests/web-skin-browser.cjs
node tests/accessibility-browser.cjs
node tests/i18n-browser.cjs
node tests/keyboard-browser.cjs
node tests/performance-browser.cjs
node tests/workbench-browser.cjs
```

The second suite tests element selection, undo and redo, simulated sliders and permissions, animated images, layers, reopening projects, and the data included in submissions. The third checks component mappings, verified screenshots, VSIX packages, and WezTerm layers. The accessibility check verifies accessible names, image alternatives, heading order, landmarks, dialog labels, and duplicate ids in the designer, gallery, and main dialogs. The internationalisation check confirms the English interface has no leftover Chinese outside the language switch. The keyboard check covers dialog focus and restoration, shortcuts, the inert expanded-preview state, and focus trapping. The performance smoke test checks offline load time, DOM node counts, and JS heap budgets. The workbench end-to-end check covers 40 evidence pages, model menus, pet motion sheets and ZIPs, 45 destinations, multi-target packaging, project round trips, and narrow dialogs.

The layouts draw on public documentation for [Claude Code](https://code.claude.com/docs/en/interactive-mode), [Cursor](https://cursor.com/changelog/2-0), [VS Code Chat](https://code.visualstudio.com/docs/agents/run/chat-view), [JetBrains AI Chat](https://www.jetbrains.com/help/ai-assistant/ai-chat.html), and the [Zed Agent Panel](https://zed.dev/docs/ai/agent-panel). The previews adapt to the window size and can differ from a particular client version.

## Contributing

Issues, documentation fixes, and community themes are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for development, tests, and releases, [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries and data flow, [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community expectations, [SECURITY.md](SECURITY.md) for private vulnerability reports, and [CHANGELOG.md](CHANGELOG.md) for version history. TintShell is released under the [MIT License](LICENSE).
