# 彩壳 · WezTerm 外观包

外观包独立于本机默认配置。它包含 `wezterm.lua`、使用说明 `README.txt` 和实际显示的图层资源。只导出配色时，包内没有 `assets` 目录。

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
- 从下到上依次是主题底色、壁纸、贴纸和终端文字。壁纸居中铺满，宽高比不同时会裁边。贴纸在窗口边缘可能被裁切。文字贴纸和旋转效果由前端预先渲染成图。
- 动画 GIF 在窗口获得焦点时播放。网页打开「动态」后，文字和静态贴纸的漂浮、摇摆、呼吸及旋转会编码为循环 GIF。原有 GIF 保留帧与元数据，不叠加旋转等二次动效。动态 WebP 使用静止帧。插画壁纸静态铺底。关闭「动态」后，正常导入的动图使用其静态帧。分享前请确认素材适合公开。
- 素材通过 [`wezterm.config_dir`](https://wezterm.org/config/lua/wezterm/config_dir.html) 定位。移动目录时请将 `assets` 和 `wezterm.lua` 一起移动。若文字不清晰，降低壁纸或贴纸的不透明度后重新导出。

## 在前端或 Node 中生成

浏览器按顺序加载 `host-exports.js`、`terminal-pack.js` 和 `zip.js`。也可使用项目已加载的 `TintFormats`。在 Node 中可以通过 `require('./terminal-pack.js')` 取得同样的 `files` 方法。生成过程只返回内存中的文件和字节。

```js
const files = TintWez.files(theme, [
  { name: 'wall.png', wall: true, data: wallBytes, opacity: 26 },
  { name: 'layer-1.gif', data: gifBytes, x: 85, y: 74, size: 18, aspect: 1.5, opacity: 90 },
], { viewportAspect: previewWidth / previewHeight });
const zipBytes = TintZip.pack(files);
```

图层数组按从底到顶排列。传入已完成渲染的 PNG 或 GIF 字节 `Uint8Array`。打包器不会解码或转码。资源名称使用 `wall.png` 或 `layer-序号.png`、`layer-序号.gif`。

| 参数 | 含义 |
| --- | --- |
| `x`，`y` | 贴纸中心占窗口宽、高的百分比，默认各为 50 |
| `size` | 贴纸渲染后的宽度占预览宽度的百分比，默认 20 |
| `aspect` | 实际图像宽除以高，默认 1 |
| `opacity` | 百分比，壁纸默认 26，贴纸默认 100。不透明度为零的图层和宽度为零的贴纸不会进入包 |
| `options.viewportAspect` | 预览区域宽除以高，默认 1.6。WezTerm 分别按窗口宽高缩放，窗口比例变化可能拉伸贴纸 |
| `options.referenceWidth` | 可选的固定参考宽度，单位为像素。传入后贴纸宽度固定为该值乘以 `size / 100`，高度按原图比例换算。窗口变化时中心位置仍按百分比定位 |

运行 `node --test tests/terminal-pack.test.cjs` 可检查配置结构、图层顺序、尺寸换算和资源字节。测试不调用 WezTerm，最终显示效果取决于客户端、窗口尺寸和运行中的程序。
