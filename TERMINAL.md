# 彩壳 · WezTerm 外观包 / WezTerm theme package

[简体中文](#在彩壳中导出) · [English](#english)

外观包独立于本机默认配置。它包含 `wezterm.lua`、使用说明 `README.txt` 和实际显示的图层资源。只导出配色时，包内没有 `assets` 目录。

## 在彩壳中导出

1. 选择 Pi 等终端助手。用「更换壁纸」加载 GIF、动态 WebP 或静态图。选视频时，彩壳会添加一个铺满画布的独立图层。
2. 要把视频放在指定位置，点「插入图片、动图或视频」。拖动角点缩放、顶部圆点旋转，也可以翻转或调整不透明度。用「铺满作背景」切换到全屏，点「恢复自由位置」回到原来的坐标和角度。
3. 选「应用到软件 → 壁纸与动态贴纸 → 下载外观包」。预览直接播放原素材。**只有点击下载时**才会在浏览器本地生成图层文件并打包为 `TintShell-WezTerm.zip`。

## 手动预览

1. 使用支持[多层背景](https://wezterm.org/config/lua/config/background.html)的 WezTerm，版本为 `20220624-141144-bd1b7c5d` 或更新。
2. 完整解压到独立目录。Lua 是可执行配置，从别人分享的包中加载前，请查看 `wezterm.lua`。彩壳生成的内容只设置颜色和背景。
3. 在解压目录中运行以下命令。也可以将引号中的路径替换为解压后 `wezterm.lua` 的绝对路径。

```sh
wezterm --config-file "./wezterm.lua" start --always-new-process
```

[`--config-file`](https://wezterm.org/cli/general.html) 指定本次加载的配置。[`--always-new-process`](https://wezterm.org/cli/start.html) 会让新窗口使用单独的 GUI 进程，避免复用已有窗口。关闭它以后，照常打开 WezTerm 即可继续使用原有配置。包不会指定要启动的程序或 Agent。

## 实际效果

- [终端配色](https://wezterm.org/config/appearance.html#defining-your-own-colors)包括正文、背景、光标、选区和 16 个标准与高亮 ANSI 色槽。自行绘制颜色或不透明底色的终端程序可能遮挡图层。
- 从下到上依次是主题底色、壁纸、铺满图层、自由定位的贴纸和终端文字。铺满时居中裁切，忽略自由位置与角度。终端中所有装饰层均在文字后方。自由图层保留中心位置、翻转、旋转及不透明度，靠近窗口边缘时可能被裁切。
- 素材通过 [`wezterm.config_dir`](https://wezterm.org/config/lua/wezterm/config_dir.html) 定位。移动目录时请将 `assets` 和 `wezterm.lua` 一起移动。若文字不清晰，可降低图层不透明度后重新导出。

### 动画和隐私

| 输入 | 开启「动态」后的导出结果 |
| --- | --- |
| 原样 GIF 壁纸或贴纸 | 直接保留原 GIF，包括原帧、时长与可能存在的元数据。移动位置、调节大小或不透明度无需重编码。 |
| 需旋转、翻转或叠加动作的 GIF，动态 WebP | 使用浏览器的 `ImageDecoder` 逐帧读取，渲染为循环 GIF。 |
| 浏览器可解码的 MP4、WebM 视频 | 取开头画面生成无声循环 GIF，每秒约 8 帧。包内不含原始视频或音轨。 |
| 文字和静态贴纸 | 选漂浮、摇摆、呼吸或旋转时渲染为 20 帧 GIF，其余使用 PNG。 |

视频和需要转码的动图最多取**前 4 秒、32 帧**，达到任一上限即停止。长边上限为铺满图层 480 像素、自由图层 320 像素。颜色、透明边缘、节奏和清晰度可能与设计器预览有差异。GIF 在终端窗口获得焦点时播放。彩壳内置插画的环境特效不导出。

若浏览器无法解码素材，动态导出会报告相应图层和原因。可以换用支持该格式的浏览器、替换素材，或关闭「动态」后重新导出静态 PNG。隐藏壁纸只会排除基础壁纸，视频背景仍属于独立图层。分享前检查 ZIP 内全部素材，尤其是原始 GIF 的元数据、视频画面和文字贴纸。完整作品文件另含原始媒体，视频可能保留音轨。

## 在前端或 Node 中生成

在已加载彩壳脚本的浏览器里，`await TintLayers.create({theme, wall, wallPoster, stickers, motion, viewportAspect})` 接收作品图层并返回 ZIP 的文件名、类型和内容。需要浏览器媒体解码与画布能力。CLI 的 `make` 不提供 WezTerm 转码。

已经持有图像字节时，可以直接使用底层打包器。浏览器按顺序加载 `host-exports.js`、`terminal-pack.js` 和 `zip.js`。在 Node 中使用 `const TintWez = require('./terminal-pack.js')` 和 `require('./zip.js')`，后者提供 `globalThis.TintZip`。生成过程只返回内存中的文件和字节。

```js
const files = TintWez.files(theme, [
  { name: 'wall.png', wall: true, data: wallBytes, opacity: 26 },
  { name: 'layer-1.gif', data: gifBytes, x: 85, y: 74, size: 18, aspect: 1.5, opacity: 90 },
], { viewportAspect: previewWidth / previewHeight });
const zipBytes = TintZip.pack(files);
```

图层数组按从底到顶排列。传入已完成渲染的 PNG 或 GIF 字节 `Uint8Array`。底层打包器不会解码或转码。资源名称使用 `wall.png`、`wall.gif`、`layer-序号.png` 或 `layer-序号.gif`。

| 参数 | 含义 |
| --- | --- |
| `x`，`y` | 贴纸中心占窗口宽、高的百分比，默认各为 50 |
| `wall` | `true` 表示居中铺满，忽略坐标和贴纸宽度。可用于多个图层 |
| `size` | 贴纸渲染后的宽度占预览宽度的百分比，范围 0 到 200，默认 20 |
| `aspect` | 实际图像宽除以高，默认 1 |
| `opacity` | 百分比，壁纸默认 26，贴纸默认 100。不透明度为零的图层和宽度为零的贴纸不会进入包 |
| `options.viewportAspect` | 预览区域宽除以高，默认 1.6。WezTerm 分别按窗口宽高缩放，窗口比例变化可能拉伸贴纸 |
| `options.referenceWidth` | 可选的固定参考宽度，单位为像素。传入后贴纸宽度固定为该值乘以 `size / 100`，高度按原图比例换算。窗口变化时中心位置仍按百分比定位 |

运行 `node --test tests/terminal-pack.test.cjs tests/motion-gif.test.cjs` 检查配置与编码。按 [README](README.md) 准备可选浏览器测试环境并构建单文件版后，运行 `node tests/terminal-motion-browser.cjs`。后者在临时离线浏览器中生成无声短片，检查下载包并解码多帧。以上测试均不启动 WezTerm。

## English

Select a terminal profile such as Pi. Use **Set wallpaper** to set a background, or **Insert media** to add a movable video. A video selected as wallpaper becomes a separate full-window layer. Toggling wallpaper visibility only affects the base image. Choose **Use theme → Wallpaper & stickers → Download ZIP**. Conversion takes place locally at download time. The preview plays source media directly.

With motion enabled, plain GIFs keep their original frames and metadata. Transformed GIFs and animated WebP require a browser with `ImageDecoder`. Playable MP4 and WebM clips become silent GIF loops. Conversion takes up to the first 4 seconds or 32 frames, whichever comes first. The longest edge is capped at 480 px for full backgrounds and 320 px for positioned layers. Color, alpha and timing can change. Motion off exports only still PNGs. A decoding failure identifies the affected layer. Check the archive for private images, text and metadata before sharing.

Extract the entire ZIP into a separate folder and review the executable Lua configuration. If you choose to use it, run `wezterm --config-file "./wezterm.lua" start --always-new-process` in that folder. Keep the assets folder beside the Lua file. A focused WezTerm window plays the GIFs behind terminal text. Opaque apps can obscure them. Cover layers crop at the edges. Close the window to return to your usual setup.

The low-level Node API `TintWez.files` takes pre-rendered PNG or GIF bytes. Browser-only media conversion uses `TintLayers.create`. For an offline check, build the standalone designer and run `node tests/terminal-motion-browser.cjs` with the [optional browser test setup](README.en.md).
