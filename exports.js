// Ordinary browser script. Build a string only. The caller handles preview and saving.
(() => {
  "use strict";

  const fields = ["bg", "surface", "text", "muted", "accent", "success", "danger", "syntax"];

  function readPalette(theme) {
    const palette = {};
    for (const field of fields) {
      const value = theme?.[field];
      if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) {
        throw new TypeError(`主题颜色 ${field} 必须是 #RRGGBB 格式。`);
      }
      palette[field] = value;
    }
    return palette;
  }

  function fileStem(id) {
    const slug = String(id ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-")
      .slice(0, 72).replace(/^-+|-+$/g, "") || "theme";
    // Windows reserves device names even when a file extension is present.
    return /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(slug) ? "theme-" + slug : slug;
  }

  function displayName(name, fallback) {
    return String(name ?? "")
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff\ufffe\uffff]/gu, " ")
      .trim() || fallback;
  }

  function rgb(color) {
    return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  }

  function luminance(color) {
    const [r, g, b] = rgb(color).map(byte => {
      const v = byte / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function mix(base, tint, amount) {
    const target = rgb(tint);
    return "#" + rgb(base).map((byte, i) =>
      Math.round(byte + (target[i] - byte) * amount).toString(16).padStart(2, "0")
    ).join("");
  }

  function codex(p, variant) {
    return "codex-theme-v1:" + JSON.stringify({
      codeThemeId: "codex",
      theme: {
        accent: p.accent,
        contrast: variant === "dark" ? 60 : 45,
        fonts: { code: null, ui: null },
        ink: p.text,
        opaqueWindows: true,
        semanticColors: { diffAdded: p.success, diffRemoved: p.danger, skill: p.syntax },
        surface: p.bg
      },
      variant
    });
  }

  function claude(p, name, base) {
    const overrides = {
      claude: p.accent,
      claudeShimmer: mix(p.accent, p.text, 0.32),
      text: p.text,
      inverseText: luminance(p.accent) > 0.179 ? "#000000" : "#ffffff",
      inactive: p.muted,
      subtle: mix(p.bg, p.muted, 0.65),
      suggestion: p.accent,
      permission: p.syntax,
      remember: p.syntax,
      success: p.success,
      error: p.danger,
      promptBorder: p.accent,
      promptBorderShimmer: mix(p.accent, p.text, 0.32),
      planMode: p.syntax,
      autoAccept: p.success,
      bashBorder: p.syntax,
      diffAdded: mix(p.bg, p.success, 0.18),
      diffRemoved: mix(p.bg, p.danger, 0.18),
      diffAddedDimmed: mix(p.bg, p.success, 0.09),
      diffRemovedDimmed: mix(p.bg, p.danger, 0.09),
      diffAddedWord: mix(p.bg, p.success, 0.32),
      diffRemovedWord: mix(p.bg, p.danger, 0.32),
      userMessageBackground: p.surface,
      userMessageBackgroundHover: mix(p.surface, p.accent, 0.08),
      bashMessageBackgroundColor: p.surface,
      memoryBackgroundColor: p.surface,
      selectionBg: mix(p.bg, p.accent, 0.25),
      composerSidebarBackground: p.surface,
      briefLabelYou: p.muted,
      briefLabelClaude: p.accent
    };
    return JSON.stringify({ name, base, overrides }, null, 2) + "\n";
  }

  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

  // A tmTheme only needs three plist value types: string, array and dictionary.
  function plist(value, indent = "") {
    if (typeof value === "string") {
      const escaped = value.replace(/[&<>"']/g, char => entities[char]);
      return `${indent}<string>${escaped}</string>`;
    }
    const child = indent + "  ";
    const tag = Array.isArray(value) ? "array" : "dict";
    const entries = Array.isArray(value)
      ? value.map(item => plist(item, child))
      : Object.entries(value).map(([key, item]) =>
        `${child}<key>${key}</key>\n${plist(item, child)}`
      );
    return [indent + "<" + tag + ">", ...entries, indent + "</" + tag + ">"].join("\n");
  }

  function terminal(p, name) {
    const rule = (scope, foreground, background) => ({
      scope, settings: background ? { foreground, background } : { foreground }
    });
    const settings = [
      { settings: { background: p.bg, foreground: p.text, lineHighlight: p.surface,
        selection: mix(p.bg, p.accent, 0.25), caret: p.accent } },
      rule("comment, punctuation.definition.comment", p.muted),
      rule("keyword, storage, constant.language", p.syntax),
      rule("string, constant.other.symbol", p.success),
      rule("constant.numeric, constant.character, variable.language", p.syntax),
      rule("entity.name.function, support.function, variable.function", p.accent),
      rule("entity.name.type, entity.name.class, support.type, support.class", p.accent),
      rule("entity.name.tag, entity.other.attribute-name, markup.heading", p.accent),
      rule("variable.parameter, variable.other", p.text),
      rule("invalid, invalid.illegal", p.danger),
      rule("markup.inline.raw.string.markdown, markup.raw.inline.markdown", p.syntax),
      // Codex reads the backgrounds of these scopes for its diff renderer.
      rule("markup.inserted", p.success, mix(p.bg, p.success, 0.18)),
      rule("markup.deleted", p.danger, mix(p.bg, p.danger, 0.18))
    ];
    return '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0">\n' +
      plist({ name, settings }, "  ") + "\n</plist>\n";
  }

  function build(target, theme) {
    const p = readPalette(theme);
    const id = fileStem(theme.id);
    const name = displayName(theme.name, id);
    const bg = luminance(p.bg);
    const fg = luminance(p.text);
    const variant = (fg === bg ? bg < 0.179 : fg > bg) ? "dark" : "light";
    switch (target) {
      case "codex":
        return { content: codex(p, variant), filename: id + ".codex.txt", mime: "text/plain;charset=utf-8" };
      case "terminal":
        return { content: terminal(p, name), filename: `custom-${id}.tmTheme`, mime: "application/xml;charset=utf-8" };
      case "claude":
        return { content: claude(p, name, variant), filename: id + ".json", mime: "application/json;charset=utf-8" };
      default:
        throw new RangeError("不支持的主题导出格式。");
    }
  }

  globalThis.SkinExports = Object.freeze({ build });
})();
