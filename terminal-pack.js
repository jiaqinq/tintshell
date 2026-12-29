// Visual settings only. The caller chooses whether to download the returned
// files. No application, local configuration or ZIP implementation is needed.
// https://wezterm.org/config/lua/config/background.html
// https://wezterm.org/config/appearance.html#defining-your-own-colors
(() => {
  'use strict';

  const ansi = ['black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white'];
  const brights = ansi.map(key => 'bright' + key[0].toUpperCase() + key.slice(1));

  function colors(theme) {
    const formatter = globalThis.TintFormats || globalThis.HostExports ||
      (typeof module !== 'undefined' && module.exports && require('./host-exports.js'));
    if (!formatter) throw new Error('请先加载 host-exports.js');
    const palette = JSON.parse(formatter.build('windows-terminal', theme).content);
    // Neither the display name nor any free-form source text enters Lua.
    function color(key) {
      const value = palette[key];
      if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new TypeError('无效的终端颜色 ' + key);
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

  function percent(value, label) {
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new RangeError(label + ' 必须在 0 到 100 之间');
    return value;
  }
  function positive(value, label) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(label + ' 必须是正数');
    return value;
  }
  const pct = value => "'" + Number(value.toFixed(5)) + "%'";

  function image(name, layer, opacity, viewportAspect, referenceWidth) {
    let width = "'Cover'", height = "'Cover'", dx = 0, dy = 0;
    if (!layer.wall) {
      // Center / Middle applies before the offsets. A coordinate of 50%
      // means zero offset, even when the input image includes transparent padding.
      dx = percent(layer.x ?? 50, '水平位置') - 50;
      dy = percent(layer.y ?? 50, '垂直位置') - 50;
      const aspect = positive(layer.aspect ?? 1, '贴纸宽高比');
      const size = percent(layer.size ?? 20, '贴纸宽度');
      if (referenceWidth !== undefined) {
        const pixels = positive(referenceWidth * size / 100, '贴纸像素宽度');
        width = Math.max(1, Math.round(pixels));
        height = Math.max(1, Math.round(positive(pixels / aspect, '贴纸像素高度')));
      } else {
        width = pct(size);
        height = pct(positive(size * viewportAspect / aspect, '贴纸高度'));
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
      'TintShell 彩壳 · WezTerm 外观包',
      '',
      '1. 使用支持多层背景的 WezTerm（20220624-141144-bd1b7c5d 或更新）。',
      '2. 完整解压到独立目录。Lua 配置可以执行代码，请先检查 wezterm.lua 的内容。',
      '3. 在解压目录中手动运行以下命令。也可把引号中的路径换成配置文件的绝对路径。',
      '',
      '   wezterm --config-file "./wezterm.lua" start --always-new-process',
      '',
      '这会打开单独的 WezTerm 窗口，使用默认 shell。外观包不会启动 Agent 或替换你的默认配置。',
      '关闭该窗口后，按平时的方式打开 WezTerm 即可使用原来的配置。',
    ];
    if (hasAssets) lines.push(
      '',
      '请保持 assets 文件夹和 wezterm.lua 同级。壁纸居中铺满，边缘可能被裁切。',
      fixed ? '贴纸按固定像素大小绘制。窗口尺寸变化时，中心位置仍按百分比定位。' :
        '贴纸的宽高跟随窗口缩放。窗口宽高比越接近设计器预览区域，贴纸比例越接近原图。',
      'GIF 在窗口获得焦点时播放。网页可把文字和静态图的贴纸动作转成 GIF。插画背景保留静态画面。',
      '所有图层都位于终端文字下方。程序自己绘制的不透明底色可能遮住图层。',
      '若文字难读，可在彩壳降低图层不透明度后重新导出。分享前请检查 assets 中的素材。',
    );
    lines.push('', 'https://wezterm.org/config/lua/config/background.html', 'https://wezterm.org/cli/general.html', '');
    return lines.join('\n');
  }

  function files(theme, layers = [], options = {}) {
    if (!Array.isArray(layers)) throw new TypeError('请提供按从底到顶排列的图层数组');
    const viewportAspect = positive(options.viewportAspect ?? 1.6, '预览区域宽高比');
    const referenceWidth = options.referenceWidth;
    if (referenceWidth !== undefined) positive(referenceWidth, '参考宽度');
    const out = {};
    const lua = ["local wezterm = require 'wezterm'", '', 'return {', ...colors(theme)];
    for (const layer of layers) {
      const { name, data } = layer;
      if (typeof name !== 'string' || !/^(?:wall|layer-\d+)\.(?:png|gif)$/.test(name)) {
        throw new TypeError('图层文件名应为 wall.png 或 layer-序号.png / .gif');
      }
      const opacity = percent(layer.opacity ?? (layer.wall ? 26 : 100), '图层不透明度');
      // A hidden image should not be present in the shared archive.
      if (opacity === 0 || (!layer.wall && layer.size === 0)) continue;
      const path = 'assets/' + name;
      if (Object.hasOwn(out, path)) throw new Error('图层文件名重复 ' + name);
      if (!ArrayBuffer.isView(data) || Object.prototype.toString.call(data) !== '[object Uint8Array]' || !data.byteLength) {
        throw new TypeError('图层需要非空的 PNG 或 GIF 字节数据');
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
