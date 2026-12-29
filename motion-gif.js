// GIF89a encoder for small, already drawn RGBA animations.
// https://www.w3.org/Graphics/GIF/spec-gif89a.txt
(() => {
  'use strict';

  // GIF has one transparent palette index. A stationary 4x4 ordered screen
  // approximates intermediate alpha without introducing a matte or flicker.
  const threshold = [8, 136, 40, 168, 200, 72, 232, 104, 56, 184, 24, 152, 248, 120, 216, 88];
  const colorAt = (data, i) => (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];

  // Keep line art, text and emoji exact where possible. For photographic
  // frames, bound the working histogram at 32K buckets across the animation.
  function histogram(frames, mask) {
    const bins = new Map();
    for (const data of frames) {
      for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3];
        if (alpha < 8) continue;
        const key = colorAt(data, i) & mask;
        let point = bins.get(key);
        if (!point) {
          if (mask === 0xFFFFFF && bins.size === 8192) return null;
          point = { rgb: [0, 0, 0], weight: 0, index: 0 };
          bins.set(key, point);
        }
        point.weight += alpha;
        point.rgb[0] += data[i] * alpha;
        point.rgb[1] += data[i + 1] * alpha;
        point.rgb[2] += data[i + 2] * alpha;
      }
    }
    for (const point of bins.values()) {
      point.rgb = point.rgb.map(v => v / point.weight);
    }
    return bins;
  }

  // Weighted median cut. Split the widest channel of the most significant
  // remaining box, then average each box with alpha-weighted pixel counts.
  function box(points) {
    const low = [255, 255, 255], high = [0, 0, 0];
    let weight = 0;
    for (const point of points) {
      weight += point.weight;
      for (let i = 0; i < 3; i++) {
        low[i] = Math.min(low[i], point.rgb[i]);
        high[i] = Math.max(high[i], point.rgb[i]);
      }
    }
    const range = high.map((max, i) => max - low[i]);
    const span = Math.max(...range);
    return { points, weight, axis: range.indexOf(span), score: span * Math.sqrt(weight) };
  }

  function quantize(points) {
    const boxes = [box(points)];
    while (boxes.length < 255) {
      let best = 0;
      for (let i = 1; i < boxes.length; i++) {
        if (boxes[i].score > boxes[best].score) best = i;
      }
      const { points, weight, axis, score } = boxes[best];
      if (!score) break;
      points.sort((a, b) => a.rgb[axis] - b.rgb[axis]);
      let split = 0, sum = 0;
      while (split < points.length - 1 && sum < weight / 2) sum += points[split++].weight;
      boxes[best] = box(points.slice(0, split));
      boxes.push(box(points.slice(split)));
    }
    const colors = boxes.map(({ points, weight }) => {
      const rgb = [0, 0, 0];
      for (const point of points) {
        for (let i = 0; i < 3; i++) rgb[i] += point.rgb[i] * point.weight;
      }
      return rgb.map(v => Math.round(v / weight));
    });
    for (const point of points) {
      const [r, g, b] = point.rgb;
      let best = Infinity;
      for (let i = 0; i < colors.length; i++) {
        const other = colors[i];
        const distance = 2 * (r - other[0]) ** 2 + 4 * (g - other[1]) ** 2 + (b - other[2]) ** 2;
        if (distance < best) {
          best = distance;
          point.index = i + 1;
        }
      }
    }
    return colors;
  }

  function palette(frames) {
    let mask = 0xFFFFFF;
    let bins = histogram(frames, mask);
    if (!bins) {
      mask = 0xF8F8F8;
      bins = histogram(frames, mask);
    }
    const points = Array.from(bins.values());
    const colors = points.length > 255 ? quantize(points) : points.map((point, i) => {
      point.index = i + 1;
      return point.rgb.map(v => Math.round(v));
    });
    colors.unshift([0, 0, 0]); // index 0 is always transparent, even for opaque black art
    return { colors, bins, mask };
  }

  function writeImage(out, pixels, minBits) {
    const clear = 1 << minBits, end = clear + 1;
    const dictionary = new Map();
    let next = end + 1, width = minBits + 1, buffer = 0, buffered = 0, block = -1;
    out.push(minBits);
    function byte(value) {
      if (block < 0 || out[block] === 255) {
        block = out.length;
        out.push(0);
      }
      out[block]++;
      out.push(value & 255);
    }
    function emit(code) {
      buffer |= code << buffered;
      buffered += width;
      while (buffered >= 8) {
        byte(buffer);
        buffer >>>= 8;
        buffered -= 8;
      }
      // The decoder creates each dictionary entry one code later.
      if (width < 12 && next === 1 << width) width++;
    }
    emit(clear);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const value = pixels[i], key = (prefix << 8) | value;
      const existing = dictionary.get(key);
      if (existing !== undefined) {
        prefix = existing;
        continue;
      }
      emit(prefix);
      if (next < 4096) {
        dictionary.set(key, next++);
      } else {
        emit(clear);
        dictionary.clear();
        next = end + 1;
        width = minBits + 1;
      }
      prefix = value;
    }
    emit(prefix);
    emit(end);
    if (buffered) byte(buffer);
    out.push(0);
  }

  function encode(width, height, frames, delayCs = 10) {
    if (!Array.isArray(frames) || frames.length === 0) throw new TypeError('GIF 至少需要一帧');
    // Variable delays retain source timing when a decoded image is transformed.
    const delays = Array.isArray(delayCs) ? delayCs : frames.map(() => delayCs);
    if (delays.length !== frames.length) throw new RangeError('GIF 帧数与间隔数量不一致');
    for (const value of [width, height, ...delays]) {
      if (!Number.isInteger(value) || value < 1 || value > 65535) {
        throw new RangeError('GIF 宽、高和帧间隔必须是 1 到 65535 之间的整数');
      }
    }
    for (const data of frames) {
      if (!ArrayBuffer.isView(data) || Object.prototype.toString.call(data) !== '[object Uint8ClampedArray]' ||
          data.length !== width * height * 4) throw new TypeError('GIF 每帧应为与画布尺寸一致的 RGBA 数据');
    }
    const { colors, bins, mask } = palette(frames);
    const bits = Math.max(1, Math.ceil(Math.log2(colors.length)));
    const out = [];
    const word = n => out.push(n & 255, n >>> 8);
    const ascii = text => { for (const ch of text) out.push(ch.charCodeAt(0)); };
    ascii('GIF89a');
    word(width); word(height);
    out.push(0xF0 | (bits - 1), 0, 0);
    for (let i = 0; i < 1 << bits; i++) out.push(...(colors[i] || colors[0]));
    out.push(0x21, 0xFF, 11);
    ascii('NETSCAPE2.0');
    out.push(3, 1, 0, 0, 0); // infinite loop

    const pixels = new Uint8Array(width * height);
    for (const [frameIndex, data] of frames.entries()) {
      let i = 0;
      for (let y = 0; y < height; y++) {
        const row = (y & 3) * 4;
        for (let x = 0; x < width; x++, i++) {
          pixels[i] = data[i * 4 + 3] >= threshold[row + (x & 3)]
            ? bins.get(colorAt(data, i * 4) & mask).index : 0;
        }
      }
      // Restore the transparent background after each frame so moving
      // stickers leave no trails. Store full-size frames for stable anchoring.
      out.push(0x21, 0xF9, 4, 0x09);
      word(delays[frameIndex]);
      out.push(0, 0, 0x2C);
      word(0); word(0); word(width); word(height);
      out.push(0);
      writeImage(out, pixels, Math.max(2, bits));
    }
    out.push(0x3B);
    return Uint8Array.from(out);
  }

  const api = Object.freeze({ encode });
  globalThis.TintGif = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
