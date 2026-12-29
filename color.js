// A classic script for local file:// pages, also usable from Node.
(function (root) {
  'use strict';

  const minimum = { text: 4.5, muted: 3, accent: 4.5, success: 4.5, danger: 4.5, syntax: 4.5 };
  const linear = Array.from({ length: 256 }, (_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });

  function rgb(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) throw new TypeError('Expected a #rrggbb color');
    const n = parseInt(color.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }

  const hex = channels => '#' + channels.map(v => v.toString(16).padStart(2, '0')).join('');
  const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  function mix(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    return hex(blend(rgb(a), rgb(b), t));
  }

  // WCAG relative luminance, evaluated on the actual rounded sRGB output.
  const luminance = ([r, g, b]) => 0.2126 * linear[r] + 0.7152 * linear[g] + 0.0722 * linear[b];
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const contrast = (a, b) => ratio(luminance(rgb(a)), luminance(rgb(b)));

  function readable(color, backgrounds, target) {
    const original = rgb(color);
    const fits = value => backgrounds.every(bg => ratio(value, bg) >= target);
    if (fits(luminance(original))) return color;
    // Search both directions. A narrow middle band may be the only solution
    // when a custom theme pairs a very light and a very dark background.
    const ends = [[0, 0, 0], [255, 255, 255]];
    for (let i = 1; i <= 255; i++) {
      for (const end of ends) {
        const candidate = blend(original, end, i / 255);
        if (fits(luminance(candidate))) return hex(candidate);
      }
    }
    return null;
  }

  function repair(theme) {
    const result = { ...theme };
    const roles = Object.keys(minimum).filter(key => theme[key] != null);
    if (!roles.length) return result;
    const backgrounds = [theme.bg, theme.surface || theme.bg].map(c => luminance(rgb(c)));
    const target = Math.max(...roles.map(key => minimum[key]));
    // Keep the wallpaper background fixed. Only move the surface if no gray
    // can serve both backgrounds and a requested color actually needs repair.
    if (roles.some(key => !readable(theme[key], backgrounds, minimum[key])) &&
        !readable('#000000', backgrounds, target)) {
      const pole = [0, 1].filter(v => ratio(v, backgrounds[0]) >= target)
        .sort((a, b) => ratio(b, backgrounds[1]) - ratio(a, backgrounds[1]))[0];
      result.surface = readable(theme.surface, [pole], target);
      backgrounds[1] = luminance(rgb(result.surface));
    }
    for (const key of roles) {
      result[key] = readable(theme[key], backgrounds, minimum[key]) ||
        readable('#000000', backgrounds, minimum[key]);
    }
    return result;
  }

  // Use OKLCH for choosing related tones, so a yellow and a blue wallpaper
  // can yield similarly light backgrounds without washing out their hue.
  function sample([red, green, blue]) {
    const [r, g, b] = [linear[red], linear[green], linear[blue]];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return {
      light: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      chroma: Math.hypot(a, bAxis),
      hue: Math.atan2(bAxis, a) * 180 / Math.PI,
    };
  }

  function tone(light, chroma, hue) {
    const angle = hue * Math.PI / 180;
    // Reduce chroma until in gamut. Clipping individual RGB channels would
    // shift the source hue, especially for vivid blues and greens.
    for (let c = chroma; ; c *= 0.9) {
      const a = c * Math.cos(angle), b = c * Math.sin(angle);
      const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
      const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
      const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const channels = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
      ];
      if (channels.every(v => v >= 0 && v <= 1)) {
        return hex(channels.map(v => Math.round(255 *
          (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
      }
    }
  }

  function fromPixels(data = [], mode = 'auto') {
    // A maximum of 512 buckets keeps extraction cheap even on photographs.
    // Weight by alpha so invisible RGB values cannot influence the palette.
    const bins = new Map();
    let total = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
      const weight = data[i + 3];
      if (!weight) continue;
      const key = (data[i] >> 5) * 64 + (data[i + 1] >> 5) * 8 + (data[i + 2] >> 5);
      if (!bins.has(key)) bins.set(key, { sum: [0, 0, 0], weight: 0 });
      const bin = bins.get(key);
      for (let j = 0; j < 3; j++) bin.sum[j] += data[i + j] * weight;
      bin.weight += weight;
      total += weight;
    }
    let light = 0;
    const colors = [];
    for (const { sum, weight } of bins.values()) {
      const color = sample(sum.map(v => Math.round(v / weight)));
      light += color.light * weight / total;
      if (color.chroma > 0.025 && weight >= total * 0.001) {
        colors.push({ ...color, score: Math.sqrt(weight) * Math.min(0.2, color.chroma) });
      }
    }
    colors.sort((a, b) => b.score - a.score);
    const primary = colors[0] || { hue: 258, chroma: 0.12 };
    const hue = primary.hue;
    const secondary = colors.find(c => Math.cos((c.hue - hue) * Math.PI / 180) < 0.5);
    const dark = mode === 'dark' || (mode !== 'light' && total > 0 && light < 0.61);
    const tint = colors.length ? 0.019 : 0.008;
    return repair({
      bg: tone(dark ? 0.197 : 0.966, tint, hue),
      surface: tone(dark ? 0.265 : 0.993, tint * (dark ? 1.3 : 0.28), hue),
      text: tone(dark ? 0.945 : 0.245, 0.016, hue),
      muted: tone(dark ? 0.714 : 0.522, 0.028, hue),
      accent: tone(dark ? 0.78 : 0.49, Math.min(0.18, 0.09 + primary.chroma / 2), hue),
      success: tone(dark ? 0.79 : 0.48, 0.14, 155),
      danger: tone(dark ? 0.76 : 0.51, 0.18, 23),
      syntax: tone(dark ? 0.815 : 0.47, 0.128, secondary ? secondary.hue : hue + 72),
    });
  }

  const api = { contrast, mix, fromPixels, repair };
  root.SkinColor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
