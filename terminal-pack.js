// Visual settings only. The caller chooses whether to download the returned
// files. No application, local configuration or ZIP implementation is needed.
// https://wezterm.org/config/lua/config/background.html
// https://wezterm.org/config/appearance.html#defining-your-own-colors
(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;

  const ansi = ['black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white'];
  const brights = ansi.map(key => 'bright' + key[0].toUpperCase() + key.slice(1));

  function colors(theme) {
    const formatter = globalThis.TintFormats || globalThis.HostExports ||
      (typeof module !== 'undefined' && module.exports && require('./host-exports.js'));
    if (!formatter) throw new Error(tr('请先加载 host-exports.js','Load host-exports.js first.'));
    const palette = JSON.parse(formatter.build('windows-terminal', theme).content);
    // Neither the display name nor any free-form source text enters Lua.
    function color(key) {
      const value = palette[key];
      if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new TypeError(tr('无效的终端颜色 ','Invalid terminal color ') + key);
      return "'" + value.toUpperCase() + "'";
    }
    return [
      '  colors = {',
      '    foreground = ' + color('foreground') + ',',
      '    background = ' + color('background') + ',',
      '    cursor_bg = ' + color('cursorColor') + ',',
      '    cursor_border = ' + color('cursorColor') + ',',
      '    cursor_fg = ' + color('background') + ',',
      '    selection_bg = ' + color('selectionBackground') + ',',
      '    selection_fg = ' + color('foreground') + ',',
      '    ansi = { ' + ansi.map(color).join(', ') + ' },',
      '    brights = { ' + brights.map(color).join(', ') + ' },',
      '  },',
      '  background = {',
      "    { source = { Color = " + color('background') + " }, width = '100%', height = '100%' },",
    ];
  }

  function percent(value, label, max = 100) {
    if (!Number.isFinite(value) || value < 0 || value > max) throw new RangeError(label + tr(' 必须在 0 到 '+max+' 之间',' must be between 0 and '+max+'.'));
    return value;
  }
  function positive(value, label) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(label + tr(' 必须是正数',' must be positive.'));
    return value;
  }
  const pct = value => "'" + Number(value.toFixed(5)) + "%'";

  function image(name, layer, opacity, viewportAspect, referenceWidth) {
    let width = "'Cover'", height = "'Cover'", dx = 0, dy = 0;
    if (!layer.wall) {
      // Center / Middle applies before the offsets. A coordinate of 50%
      // means zero offset, even when the input image includes transparent padding.
      dx = percent(layer.x ?? 50, tr('水平位置','Horizontal position')) - 50;
      dy = percent(layer.y ?? 50, tr('垂直位置','Vertical position')) - 50;
      const aspect = positive(layer.aspect ?? 1, tr('贴纸宽高比','Sticker aspect ratio'));
      const size = percent(layer.size ?? 20, tr('贴纸宽度','Sticker width'), 200);
      if (referenceWidth !== undefined) {
        const pixels = positive(referenceWidth * size / 100, tr('贴纸像素宽度','Sticker width in pixels'));
        width = Math.max(1, Math.round(pixels));
        height = Math.max(1, Math.round(positive(pixels / aspect, tr('贴纸像素高度','Sticker height in pixels'))));
      } else {
        width = pct(size);
        height = pct(positive(size * viewportAspect / aspect, tr('贴纸高度','Sticker height')));
      }
    }
    return [
      '    {',
      "      source = { File = wezterm.config_dir .. '/assets/" + name + "' },",
      '      width = ' + width + ', height = ' + height + ',',
      "      horizontal_align = 'Center', vertical_align = 'Middle',",
      '      horizontal_offset = ' + pct(dx) + ', vertical_offset = ' + pct(dy) + ',',
      "      repeat_x = 'NoRepeat', repeat_y = 'NoRepeat',",
      '      opacity = ' + Number((opacity / 100).toFixed(6)) + ',',
      '    },',
    ];
  }

  function guide(hasAssets, fixed) {
    const lines = [
      tr('TintShell 彩壳 · WezTerm 外观包','TintShell · WezTerm theme package'),
      '',
      tr('1. 使用支持多层背景的 WezTerm（20220624-141144-bd1b7c5d 或更新）。',
        '1. Use WezTerm 20220624-141144-bd1b7c5d or later for layered backgrounds.'),
      tr('2. 完整解压到独立目录。Lua 配置可以执行代码，请先检查 wezterm.lua 的内容。',
        '2. Extract the archive to a separate folder. Lua configuration files can run code, so review wezterm.lua before loading it.'),
      tr('3. 在解压目录中手动运行以下命令。也可把引号中的路径换成配置文件的绝对路径。',
        '3. Run the command below in that folder. You can also replace the quoted path with the absolute path to wezterm.lua.'),
      '',
      '   wezterm --config-file "./wezterm.lua" start --always-new-process',
      '',
      tr('这会打开单独的 WezTerm 窗口，使用默认 shell。外观包不会启动 Agent 或替换你的默认配置。',
        'This opens a separate WezTerm window with your default shell. The package does not launch an agent or replace your default configuration.'),
      tr('关闭该窗口后，按平时的方式打开 WezTerm 即可使用原来的配置。',
        'Close that window and open WezTerm as usual to use your original configuration.'),
    ];
    if (hasAssets) lines.push(
      '',
      tr('请保持 assets 文件夹和 wezterm.lua 同级。壁纸居中铺满，边缘可能被裁切。',
        'Keep the assets folder next to wezterm.lua. The centered wallpaper fills the window and may crop at the edges.'),
      fixed ? tr('贴纸按固定像素大小绘制。窗口尺寸变化时，中心位置仍按百分比定位。',
        'Sticker sizes stay fixed in pixels. Their centers keep the same percentage positions as the window changes size.') :
        tr('贴纸的宽高跟随窗口缩放。窗口宽高比越接近设计器预览区域，贴纸比例越接近原图。',
          'Stickers scale with the window. Match the window aspect ratio to the preview to preserve their proportions.'),
      tr('GIF 在窗口获得焦点时播放。开启动效时，未变换的 GIF 保留原文件。请留意原文件中的元数据。关闭动效时仅导出静态 PNG。',
        'GIFs play while the window has focus. With motion on, untransformed GIFs keep the original file, including any metadata. With motion off, all exported layers use still PNGs.'),
      tr('视频、动态 WebP 和需要变换的动图会在浏览器中转为无声循环 GIF，最多取开头 4 秒、32 帧。长边上限为铺满图层 480 像素、定位图层 320 像素。帧率、颜色和透明度可能变化。',
        'Videos, animated WebP and transformed animations become silent looping GIFs in the browser. Sampling covers up to the first 4 seconds and 32 frames. The longer edge is limited to 480 px for full backgrounds or 320 px for positioned layers. Frame rate, colors and transparency may change.'),
      tr('所有图层都位于终端文字下方。程序自己绘制的不透明底色可能遮住图层。',
        'All layers sit behind the terminal text. Apps with opaque backgrounds may cover them.'),
      tr('若文字难读，可在彩壳降低图层不透明度后重新导出。分享前请检查 assets 中的素材。',
        'If the text is hard to read, reduce layer opacity in TintShell and export again. Review the assets folder for personal images before sharing.'),
    );
    lines.push('', 'https://wezterm.org/config/lua/config/background.html', 'https://wezterm.org/cli/general.html', '');
    return lines.join('\n');
  }

  function files(theme, layers = [], options = {}) {
    if (!Array.isArray(layers)) throw new TypeError(tr('请提供按从底到顶排列的图层数组','Provide an array of layers ordered from bottom to top.'));
    const viewportAspect = positive(options.viewportAspect ?? 1.6, tr('预览区域宽高比','Preview aspect ratio'));
    const referenceWidth = options.referenceWidth;
    if (referenceWidth !== undefined) positive(referenceWidth, tr('参考宽度','Reference width'));
    const out = {};
    const lua = ["local wezterm = require 'wezterm'", '', 'return {', ...colors(theme)];
    for (const layer of layers) {
      const { name, data } = layer;
      if (typeof name !== 'string' || !/^(?:wall|layer-\d+)\.(?:png|gif)$/.test(name)) {
        throw new TypeError(tr('壁纸和图层仅支持 wall 或 layer-序号 命名的 PNG、GIF 文件','Use wall.png, wall.gif or a numbered layer file such as layer-1.png or layer-2.gif.'));
      }
      const opacity = percent(layer.opacity ?? (layer.wall ? 26 : 100), tr('图层不透明度','Layer opacity'));
      // A hidden image should not be present in the shared archive.
      if (opacity === 0 || (!layer.wall && layer.size === 0)) continue;
      const path = 'assets/' + name;
      if (Object.hasOwn(out, path)) throw new Error(tr('图层文件名重复 ','Duplicate layer filename ') + name);
      if (!ArrayBuffer.isView(data) || Object.prototype.toString.call(data) !== '[object Uint8Array]' || !data.byteLength) {
        throw new TypeError(tr('图层需要非空的 PNG 或 GIF 字节数据','Each layer requires nonempty PNG or GIF data.'));
      }
      lua.push(...image(name, layer, opacity, viewportAspect, referenceWidth));
      // Copy only this view, even when a Node Buffer shares a larger allocation.
      out[path] = new Uint8Array(data);
    }
    lua.push('  },', '}', '');
    const readme = guide(Object.keys(out).length > 0, referenceWidth !== undefined);
    return { 'wezterm.lua': lua.join('\n'), 'README.txt': readme, ...out };
  }

  const api = Object.freeze({ files });
  globalThis.TintWez = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
