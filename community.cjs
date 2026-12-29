'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { TextDecoder } = require('node:util');
const palette = require('./palette.js');
const schema = JSON.parse(fs.readFileSync(path.join(__dirname, 'theme.schema.json'), 'utf8'));
const themeSchema = schema.properties.theme;
const { id, opacity, name } = themeSchema.properties;
const validName = new RegExp(name.pattern, 'u');
const maxBytes = 8 * 1024;

function isSlug(value) {
  return typeof value === 'string' && value.length <= 48 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
    !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(value);
}

function exactFields(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function validate(data, slug) {
  if (!exactFields(data, ['author', 'remixOf', 'format', 'theme'])) {
    throw new Error('稿件只能包含 author、remixOf、format 和 theme，且四项都必填');
  }
  const { author, remixOf, format, theme } = data;
  if (typeof author !== 'string' || author !== author.trim() ||
      !/^[\p{Script=Han}A-Za-z0-9 ._-]{1,32}$/u.test(author) ||
      !/[\p{Script=Han}A-Za-z0-9]/u.test(author)) {
    throw new Error('author 须为 1 到 32 个中英文或数字字符，可含空格、点、下划线和短横线');
  }
  if (remixOf !== null && !isSlug(remixOf)) throw new Error('remixOf 必须为 null 或来源标识');
  if (format !== schema.properties.format.const) throw new Error('format 必须为 tintshell-v1');
  if (!exactFields(theme, themeSchema.required)) throw new Error('theme 字段缺失或包含额外字段');

  // The editor normalizes loose input. For submissions, reject invalid fields
  // before it has a chance to truncate names or substitute a default id/opacity.
  if (!id.enum.includes(theme.id)) throw new Error('theme.id 无效');
  if (typeof theme.name !== 'string' || !validName.test(theme.name) ||
      [...theme.name].length < name.minLength || [...theme.name].length > name.maxLength) {
    throw new Error('theme.name 无效，需 1 到 28 个字符且无首尾空白或控制字符');
  }
  if (!Number.isInteger(theme.opacity) ||
      theme.opacity < opacity.minimum || theme.opacity > opacity.maximum) {
    throw new Error('theme.opacity 必须为 40 到 100 的整数');
  }
  // normalize validates each of the eight #RRGGBB strings and uppercases them.
  return { slug, author, remixOf, theme: palette.normalize(theme) };
}

function readSubmission(file) {
  const info = fs.lstatSync(file);
  if (info.isSymbolicLink() || !info.isFile()) throw new Error('仅允许普通文件，禁止符号链接');
  if (info.size > maxBytes) throw new Error('单份稿件不能超过 8 KiB');
  const bytes = fs.readFileSync(file, { flag: fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0) });
  if (bytes.length > maxBytes) throw new Error('单份稿件不能超过 8 KiB');
  let text, data;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    data = JSON.parse(text);
  } catch {
    throw new Error('稿件必须采用有效的 UTF-8 JSON');
  }
  // JSON.parse keeps only the last occurrence of duplicate fields. The v1
  // envelope and theme have disjoint keys. Count keys in the validated JSON
  // while skipping entire string values, including escaped quotes.
  const keys = new Set();
  for (const [token] of text.matchAll(/"(?:[^"\\]|\\.)*"(?:\s*:)?/gu)) {
    if (!token.endsWith(':')) continue;
    const key = JSON.parse(token.slice(0, -1));
    if (keys.has(key)) throw new Error('稿件包含重复字段');
    keys.add(key);
  }
  return data;
}

function checkSources(items) {
  const parent = new Map(items.map(item => [item.slug, item.remixOf]));
  const complete = new Set();
  // A source can sort after its remix. Follow chains after all files are known.
  for (const { slug } of items) {
    const trail = new Set();
    let current = slug;
    while (current !== null && !complete.has(current)) {
      if (!parent.has(current)) throw new Error(`${slug}.json 的 remixOf 来源不存在：${current}`);
      if (trail.has(current)) throw new Error(`${slug}.json 的 remixOf 存在循环：${current}`);
      trail.add(current);
      current = parent.get(current);
    }
    for (const visited of trail) complete.add(visited);
  }
}

function readCommunity(dir = path.join(__dirname, 'community')) {
  const root = path.resolve(dir);
  const info = fs.lstatSync(root);
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error('社区目录必须是普通目录，禁止符号链接');
  const items = fs.readdirSync(root).sort().map(filename => {
    const slug = filename.slice(0, -5);
    if (!filename.endsWith('.json') || !isSlug(slug)) {
      throw new Error('文件名须为小写英文字母、数字与短横线组成的标识加 .json，标识最长 48 字符');
    }
    try {
      return validate(readSubmission(path.join(root, filename)), slug);
    } catch (error) {
      throw new Error(filename + '：' + error.message);
    }
  });
  checkSources(items);
  return items;
}

module.exports = { readCommunity };
