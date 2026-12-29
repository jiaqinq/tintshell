// Transparent, procedural foregrounds for the six TintShell illustrations.
// This layer never reads or redraws the wallpaper, including user images.
(() => {
  'use strict';

  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  const mounted = new WeakMap();
  const wrap = n => n - Math.floor(n);
  const clamp = n => Math.min(1, Math.max(0, n));
  const pulse = phase => 0.5 + 0.5 * sin(phase);

  // Stable phases and velocities, independent of frame rate and resize events.
  const seeds = Array.from({ length: 52 }, (_, i) => [
    wrap(i * 0.618034 + 0.051), wrap(i * 0.414214 + 0.62),
    wrap(i * 0.732051 + 0.26), wrap(i * 0.236068 + 0.07),
  ]);

  function dot(c, x, y, r, color, alpha) {
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }

  function glow(c, x, y, radius, color, alpha, aspect = 1) {
    c.save();
    c.translate(x, y);
    c.scale(1, aspect);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color + '00');
    c.globalAlpha = alpha;
    c.fillStyle = light;
    c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    c.restore();
  }

  // Bright moving tip with a tapered, transparent trail.
  function streak(c, x, y, dx, dy, color, alpha, width) {
    const g = c.createLinearGradient(x, y, x + dx, y + dy);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - width, y - width);
    c.lineTo(x + dx, y + dy);
    c.lineTo(x + width, y + width);
    c.fill();
  }

  function stars(c, v, t, color) {
    for (let i = 0; i < 31; i++) {
      const [u, a, b, f] = seeds[i];
      const x = v.x + u * v.w, y = v.y + (0.014 + a * 0.125) * v.h;
      const intensity = pulse(t * (1.1 + f * 1.7) + b * tau) ** 2;
      dot(c, x, y, 1.4 + 1.7 * intensity, color, 0.33 + intensity * 0.67);
      if (i % 4 || intensity < 0.06) continue;
      const r = intensity * 12 + 3;
      glow(c, x, y, r * 2.1, color, intensity * 0.42);
      c.globalAlpha = intensity;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x + 1, y - 1, x + r * 0.74, y);
      c.quadraticCurveTo(x + 1, y + 1, x, y + r);
      c.quadraticCurveTo(x - 1, y + 1, x - r * 0.74, y);
      c.quadraticCurveTo(x - 1, y - 1, x, y - r);
      c.fill();
    }
  }

  function reflections(c, v, t, yMin, xMin, xMax, color) {
    const top = Math.max(yMin, v.y + v.h * 0.864);
    if (top >= v.y + v.h) return;
    for (let i = 0; i < 24; i++) {
      const [u, a, b, f] = seeds[i];
      const phase = b * tau + t * (1.4 + a);
      const x = xMin + (xMax - xMin) * u + 12 * sin(phase);
      const y = top + a * (v.y + v.h - top) + 2 * cos(phase);
      const shimmer = pulse(phase);
      const size = (11 + 34 * f) * (0.5 + shimmer);
      c.globalAlpha = shimmer * 0.72;
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, size, 0.9 + 1.7 * shimmer, 0.025 * sin(phase), 0, tau);
      c.fill();
    }
  }

  function dusk(c, v, t) {
    glow(c, 256, 96, 204 + 21 * sin(t), '#FFF0A1', 0.14 + 0.13 * pulse(t * 1.3));
    stars(c, v, t, '#FFFBEB');
    for (let i = 0; i < 2; i++) {
      const f = wrap((t + (i ? 4.42 : 0.73)) / 7.8) * 4.6;
      if (f > 1) continue;
      const x = v.x + v.w * ((i ? 0.62 : 0.99) - f * 0.36);
      const y = v.y + v.h * (0.014 + f * 0.156);
      const intensity = sin(PI * f);
      streak(c, x, y, 175, -70, '#FFF3E4', intensity, 3);
      glow(c, x, y, 23, '#FFEAC5', intensity * 0.6);
      dot(c, x, y, 3.8, '#FFFFF5', intensity);
    }
    reflections(c, v, t, 727, 492, 929, '#FFE1AB');
  }

  function ink(c, v, t) {
    // Mist pools between the two slopes. A small flock glides above them.
    for (let i = 0; i < 5; i++) {
      const x = (i % 2 ? 1080 : 106) + 102 * sin(t * 0.25 + i * 1.7);
      glow(c, x, 391 + 49 * i + 13 * sin(t * 0.47 + i), 322, '#FFFEEB', 0.28, 0.145);
    }
    const progress = wrap(t / 27 + 0.31);
    for (let i = 0; i < 5; i++) {
      const [u, a, b] = seeds[i];
      const x = v.x + progress * (v.w + 276) - 94 - i * 41;
      const y = v.y + v.h * (0.068 + a * 0.05) + 8 * sin(t + i);
      const span = 10 + 15 * b, wing = span * (0.25 + 0.25 * sin(t * 4.8 + u * tau));
      c.strokeStyle = '#133F3C';
      c.lineWidth = 2.2 + 1.8 * b;
      c.globalAlpha = 0.82;
      c.beginPath();
      c.moveTo(x - span, y - wing);
      c.quadraticCurveTo(x - span * 0.41, y - wing - 2, x, y + 2);
      c.quadraticCurveTo(x + span * 0.41, y - wing - 4, x + span, y - wing - 1);
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const [u, a, b] = seeds[i];
      const f = wrap(t * (0.17 + a * 0.06) + b);
      const x = 75 + 974 * u, y = 719 + 145 * a;
      c.strokeStyle = '#FCFFF7';
      c.lineWidth = 2.8;
      c.globalAlpha = sin(PI * f) * 0.81;
      c.beginPath();
      c.ellipse(x, y, 9 + f * 96, 2 + f * 15, 0, 0, tau);
      c.stroke();
    }
  }

  function ocean(c, v, t) {
    glow(c, 901, 308, 213 + 24 * sin(t), '#B8FFF1', 0.19 + 0.09 * sin(t * 0.86));
    // The upper band follows the existing turquoise aurora, clear of the whale.
    const band = c.createLinearGradient(0, 0, 0, 260);
    band.addColorStop(0, '#6EFCE000');
    band.addColorStop(0.45, '#85FADD');
    band.addColorStop(1, '#46DFFF00');
    for (let i = 0; i < 3; i++) {
      const d = 48 * sin(t * 0.65 + i * 0.86);
      c.globalAlpha = 0.2 - 0.036 * i;
      c.fillStyle = band;
      c.beginPath();
      c.moveTo(-10, 130 + i * 51);
      c.bezierCurveTo(200, -26 + d, 519, 303 - d, 694 + d, -18);
      c.bezierCurveTo(620, 166 + d, 301, 62 - d, -10, 265 + i * 35);
      c.fill();
    }
    stars(c, v, t, '#B9FFF9');
    // A spray of backlit droplets falls in short arcs beside the tail.
    for (let i = 0; i < 19; i++) {
      const [u, a, b] = seeds[i];
      const f = wrap(b + t * (0.49 + a * 0.25));
      const x = 165 + 52 * u - f * (86 + 129 * a);
      const y = 644 - f * (314 + u * 207) + f * f * (362 + u * 207);
      dot(c, x, y, 1.5 + 3.7 * a, '#B7FFF3', 0.86 * sin(PI * f));
    }
    reflections(c, v, t, 679, 32, 1182, '#7AE6E8');
  }

  function grove(c, v, t) {
    glow(c, 251, 212, 325 + 22 * sin(t * 0.56), '#FFF7AF', 0.18 + 0.12 * pulse(t));
    for (let i = 0; i < 21; i++) {
      const [u, a, b, f] = seeds[i];
      const fall = wrap(u + t * (0.036 + 0.045 * b));
      const y = v.y + (fall * 1.14 - 0.07) * v.h;
      const x = v.x + wrap(a + fall * 0.39) * v.w + 24 * sin(t * 1.18 + u * tau);
      const size = 7 + 11 * f;
      c.save();
      c.translate(x, y);
      c.rotate(t * (0.8 + a) + f * tau);
      c.scale(1, 0.36 + 0.61 * Math.abs(sin(t * 1.77 + b * tau)));
      c.globalAlpha = 0.89;
      c.fillStyle = i % 3 ? '#FFFCEC' : '#FFCB37';
      c.beginPath();
      c.moveTo(-size, 0);
      c.bezierCurveTo(-size * 0.3, -size, size, -size * 0.65, size, 0);
      c.quadraticCurveTo(size * 0.88, size * 0.81, -size, 0);
      c.fill();
      c.strokeStyle = '#E1AC39';
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(-size, 0); c.quadraticCurveTo(0, -size * 0.25, size * 0.46, 0); c.stroke();
      c.restore();
    }
    for (let i = 0; i < 22; i++) {
      const [u, a, b, f] = seeds[i];
      const x = 1200 * u + 19 * sin(t * 0.87 + a * tau);
      const y = 665 + b * 286 + 24 * cos(t * 0.74 + f * tau);
      const light = pulse(t * (1.7 + f) + a * tau);
      glow(c, x, y, 14 + 12 * light, '#FFEF58', light * 0.46);
      dot(c, x, y, 2 + light * 2, '#FFFEB5', light);
    }
  }

  function dune(c, v, t) {
    glow(c, 897, 343, 402 + 26 * sin(t * 0.73), '#FFF4A5', 0.27);
    const arc = t * 0.26;
    c.globalAlpha = 0.7;
    c.lineWidth = 3;
    c.strokeStyle = '#FFFCCA';
    c.beginPath(); c.arc(897, 343, 266, arc + 3.55, arc + 4.58); c.stroke();
    dot(c, 897 + 266 * cos(arc + 4.58), 343 + 266 * sin(arc + 4.58), 5, '#FFFDEE', 0.95);
    // Windblown grains follow the high sky and the edges of the dune ridges.
    for (let i = 0; i < seeds.length; i++) {
      const [u, a, b, f] = seeds[i];
      const travel = wrap(u + t * (0.041 + b * 0.075));
      const x = v.x + travel * (v.w + 180) - 30;
      const y = i < 18 ? v.y + (a * 0.14 + 0.018) * v.h + 18 * cos(travel * tau + b)
        : 621 + 295 * a + 55 * cos(travel * tau + 4.9) + 17 * sin(travel * 11 + b);
      const flicker = 0.33 + 0.62 * pulse(t * 2 + f * tau);
      const color = i % 3 ? '#FFF5AB' : '#FFD082';
      if (i % 3 === 0) streak(c, x, y, -69 - f * 72, 10 * sin(travel * tau), color, flicker, 2.6);
      dot(c, x, y, 1.4 + b * 2.8, color, flicker);
    }
  }

  function city(c, v, t) {
    const neon = ['#FF66B0', '#58DEFF'];
    glow(c, 861, 299, 280, '#FF8D97', 0.15 + 0.12 * pulse(t * 1.1));
    for (const [x, y] of [[147, 115], [1061, 136], [40, 235], [916, 298]]) {
      const intensity = 0.18 + 0.81 * pulse(t * 2.72 + x) ** 4;
      glow(c, x, y, 41, '#FF227D', intensity);
      dot(c, x, y, 5, '#FFF5EB', intensity);
    }
    // Opposing lanes track the quadratic arc used by the bridge in city.svg.
    for (let i = 0; i < 8; i++) {
      const u = wrap(t * 0.14 + i * 0.25 + 0.045);
      const f = i < 4 ? u : 1 - u;
      const x = -10 + 1222 * f - 12 * f * f;
      const y = 581 + 114 * f - 125 * f * f + (i < 4 ? -6 : 5);
      streak(c, x, y, i < 4 ? -63 : 63, (i < 4 ? -1 : 1) * (6 - 13 * f), neon[i % 2], 0.89, 4);
      glow(c, x, y, 21, neon[i % 2], 0.73);
      dot(c, x, y, 3.8, '#FFFEF5', 0.96);
    }
    for (const [u, a, b, f] of seeds) {
      const fall = wrap(a + t * (0.42 + 0.39 * f));
      const x = v.x + (u * 1.22 - fall * 0.22) * v.w;
      const y = v.y + fall * (v.h + 90) - 18;
      streak(c, x, y, 5 + 6 * b, -20 - 32 * b, b > 0.4 ? '#9DDFFF' : '#FFABE7', 0.25 + b * 0.27, 1.7);
    }
    reflections(c, v, t, 669, 185, 981, '#FF70B8');
  }

  function custom(c, v, t, accent) {
    // Work equally on flat gradients and photos without sampling either.
    for (let i = 0; i < 27; i++) {
      const [u, a, b, f] = seeds[i];
      const x = v.x + v.w * (u + 0.028 * sin(t * 0.39 + b * tau));
      const y = v.y + v.h * (1.1 - 1.2 * wrap(a + t * (0.018 + f * 0.026)));
      const light = 0.32 + 0.65 * pulse(t * 0.95 + u * tau);
      const radius = 15 + 42 * f;
      glow(c, x, y, radius, accent, 0.54 * light);
      dot(c, x, y, 1.9 + 5 * b, '#FFFFFF', light * 0.7);
    }
  }

  const scenes = { dusk, ink, ocean, grove, dune, city, custom };

  function mount(canvas) {
    mounted.get(canvas)?.destroy();
    const c = canvas.getContext('2d');
    if (!c) return { update() {}, destroy() {} };
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    const preview = canvas.parentElement?.querySelector('.mock');
    let enabled = false, visible = true, disposed = false, onPage = true;
    let id = 'custom', accent = '#A78BFA', frame = null, previous = null, elapsed = 0;
    let viewport = null, dpr = 0;

    function resize() {
      const { width, height, left, top } = canvas.getBoundingClientRect();
      if (width < 1 || height < 1) { viewport = null; return; }
      dpr = view.devicePixelRatio || 1;
      // Cap the overlay separately from the full resolution wallpaper.
      const density = Math.min(2, dpr, Math.sqrt(4200000 / (width * height)));
      const w = Math.max(1, Math.round(width * density));
      const h = Math.max(1, Math.round(height * density));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      // Match .wall's object-fit: cover and object-position: 26% 15%.
      const artW = id === 'dusk' ? 1400 : 1200, artH = id === 'dusk' ? 1100 : 960;
      const scale = Math.max(width / artW, height / artH);
      viewport = { x: (artW - width / scale) * 0.26, y: (artH - height / scale) * 0.15,
        w: width / scale, h: height / scale };
      // Mobile, log view and fullscreen all use different window sizes. Inset
      // the cutout slightly so its corners remain behind the rounded frame.
      const rect = preview?.getBoundingClientRect();
      if (rect && rect.width > 20 && rect.height > 20) {
        viewport.cutout = [viewport.x + (rect.left - left + 8) / scale,
          viewport.y + (rect.top - top + 8) / scale, (rect.width - 16) / scale, (rect.height - 16) / scale];
      }
    }

    function clear() {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
    }

    function draw() {
      clear();
      const v = viewport;
      const sx = canvas.width / v.w, sy = canvas.height / v.h;
      c.save();
      c.setTransform(sx, 0, 0, sy, -sx * v.x, -sy * v.y);
      // Keep moving details away from the code even at low preview opacity.
      if (v.cutout) {
        c.beginPath();
        c.rect(v.x, v.y, v.w, v.h);
        c.rect(...v.cutout);
        c.clip('evenodd');
      }
      scenes[id](c, v, elapsed, accent);
      c.restore();
    }

    const active = () => enabled && visible && !disposed && onPage && !doc.hidden;
    function schedule() {
      if (frame === null && active() && viewport) frame = view.requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = null;
      if (!active()) return;
      if (dpr !== (view.devicePixelRatio || 1)) resize();
      if (!viewport) return;
      // Limit painting to about 30 fps. Elapsed time excludes suspended tabs.
      if (previous === null || now - previous >= 32) {
        if (previous !== null) elapsed += Math.min(0.1, (now - previous) / 1000);
        previous = now;
        draw();
      }
      schedule();
    }
    function stop() {
      if (frame !== null) view.cancelAnimationFrame(frame);
      frame = previous = null;
    }
    function sync() {
      if (!active()) { stop(); return; }
      resize();
      if (!viewport) { stop(); return; }
      draw();
      schedule();
    }
    function hide() { onPage = false; stop(); }
    function show() { onPage = true; sync(); }

    const size = view.ResizeObserver && new view.ResizeObserver(sync);
    const intersection = view.IntersectionObserver && new view.IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    size?.observe(canvas);
    if (preview) size?.observe(preview);
    intersection?.observe(canvas);
    view.addEventListener('resize', sync);
    view.addEventListener('pagehide', hide);
    view.addEventListener('pageshow', show);
    doc.addEventListener('visibilitychange', sync);

    const controller = {
      update(options) {
        if (disposed) return;
        const next = Object.hasOwn(scenes, options.id) ? options.id : 'custom';
        const color = /^#[\da-f]{6}$/i.test(options.accent) ? options.accent : '#A78BFA';
        if (id === next && accent === color && enabled === !!options.enabled) return;
        if (id !== next) elapsed = 0;
        id = next;
        accent = color;
        enabled = !!options.enabled;
        if (!enabled) { stop(); clear(); return; }
        sync();
      },
      destroy() {
        if (disposed) return;
        disposed = true;
        stop();
        size?.disconnect();
        intersection?.disconnect();
        view.removeEventListener('resize', sync);
        view.removeEventListener('pagehide', hide);
        view.removeEventListener('pageshow', show);
        doc.removeEventListener('visibilitychange', sync);
        clear();
        mounted.delete(canvas);
      },
    };
    mounted.set(canvas, controller);
    return controller;
  }

  globalThis.TintAmbience = Object.freeze({ mount });
})();
