'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { TextDecoder } = require('node:util');
const {isSlug, exactFields, validateTheme, prepareScene} = require('./scene.cjs');

function validate(data, slug, scene) {
  const field = scene ? 'project' : 'theme';
  if (!exactFields(data, ['author', 'remixOf', 'format', field])) {
    throw new Error('稿件只能包含 author、remixOf、format 和 ' + field + '，且四项都必填');
  }
  const { author, remixOf, format, theme } = data;
  if (typeof author !== 'string' || author !== author.trim() ||
      !/^[\p{Script=Han}A-Za-z0-9 ._-]{1,32}$/u.test(author) ||
      !/[\p{Script=Han}A-Za-z0-9]/u.test(author)) {
    throw new Error('author 须为 1 到 32 个中英文或数字字符，可含空格、点、下划线和短横线');
  }
  if (remixOf !== null && !isSlug(remixOf)) throw new Error('remixOf 必须为 null 或来源标识');
  if (!scene) {
    if (format !== 'tintshell-v1') throw new Error('format 必须为 tintshell-v1');
    return { slug, author, remixOf, theme: validateTheme(theme) };
  }
  if (format !== 'tintshell-community-scene-v1') throw new Error('format 必须为 tintshell-community-scene-v1');
  const {project, asset, summary} = prepareScene(slug, data.project);
  const entry = {slug, author, remixOf, theme:project.theme, sceneFile:asset.filename, sceneSummary:summary};
  // Keep original media out of catalogue, gallery and offline palette listings.
  return Object.defineProperty(entry, 'project', {value:project, enumerable:false});
}

// JSON.parse keeps only the last occurrence of a field. Check each object's
// keys independently, including escaped keys. Skip long media strings in linear time.
function checkKeys(text) {
  const stack = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '{' || c === '[') {
      if (stack.length >= 8) throw Error('稿件嵌套层数过多');
      stack.push(c === '{' ? new Set() : null);
    } else if (c === '}' || c === ']') stack.pop();
    else if (c === '"') {
      const start = i++;
      while (text[i] !== '"') {
        if (text[i] === '\\') i++;
        i++;
      }
      let end = i + 1;
      while (/\s/.test(text[end])) end++;
      if (text[end] !== ':') continue;
      const keys = stack.at(-1);
      const key = JSON.parse(text.slice(start, i + 1));
      if (keys.has(key)) throw Error('稿件包含重复字段');
      keys.add(key);
    }
  }
}

function readSubmission(file, scene) {
  const maxBytes = scene ? 40 * 1024 * 1024 : 8 * 1024;
  const limit = scene ? '单份作品不能超过 40 MiB' : '单份稿件不能超过 8 KiB';
  let fd;
  try {
    fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  } catch (error) {
    if (error.code === 'ELOOP') throw new Error('仅允许普通文件，禁止符号链接');
    throw error;
  }
  let bytes;
  try {
    // Check and read the opened descriptor, so the file cannot be swapped
    // between the type/size check and the read.
    const info = fs.fstatSync(fd);
    if (!info.isFile()) throw new Error('仅允许普通文件，禁止符号链接');
    if (info.size > maxBytes) throw new Error(limit);
    bytes = fs.readFileSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (bytes.length > maxBytes) throw new Error(limit);
  let text, data;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    data = JSON.parse(text);
  } catch {
    throw new Error('稿件必须采用有效的 UTF-8 JSON');
  }
  checkKeys(text);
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

// Windows junctions are directory reparse points. libuv reports them as plain
// directories from lstatSync, so resolve the path natively and compare it with
// the canonical parent. This rejects a linked community or scenes folder.
function isLinkedPath(file, info) {
  if (info.isSymbolicLink()) return true;
  if (process.platform !== 'win32') return false;
  const resolve = fs.realpathSync.native || fs.realpathSync;
  try {
    const resolved = path.resolve(file);
    const actual = resolve(resolved);
    const expected = path.join(resolve(path.dirname(resolved)), path.basename(resolved));
    return actual.toLowerCase() !== expected.toLowerCase();
  } catch {
    return true;
  }
}

function readDirectory(dir, scene) {
  const root = path.resolve(dir);
  const info = fs.lstatSync(root);
  if (isLinkedPath(root, info) || !info.isDirectory()) throw new Error('社区目录必须是普通目录，禁止符号链接');
  return fs.readdirSync(root, {withFileTypes: true}).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0).map(entry => {
    const filename = entry.name;
    const slug = filename.slice(0, -5);
    if (!filename.endsWith('.json') || !isSlug(slug)) {
      throw new Error('文件名须为小写英文字母、数字与短横线组成的标识加 .json，标识最长 48 字符');
    }
    try {
      // readdir marks Windows junctions and other reparse points as links even
      // where lstat reports an ordinary directory.
      if (entry.isSymbolicLink() || !entry.isFile()) throw new Error('仅允许普通文件，禁止符号链接');
      return validate(readSubmission(path.join(root, filename), scene), slug, scene);
    } catch (error) {
      throw new Error(filename + '：' + error.message);
    }
  });
}

function readCommunity(dir = path.join(__dirname, 'community'), sceneDir) {
  // Supplying a single directory must never mix a caller's fixtures with the public scenes.
  if (!arguments.length) {
    const builtIn = path.join(__dirname, 'scenes');
    if (fs.lstatSync(builtIn, {throwIfNoEntry:false})) sceneDir = builtIn;
  }
  const items = readDirectory(dir, false);
  if (sceneDir !== undefined) {
    const slugs = new Set(items.map(item => item.slug));
    for (const item of readDirectory(sceneDir, true)) {
      if (slugs.has(item.slug)) throw Error(item.slug + '.json 的作品标识重复');
      items.push(item);
    }
    items.sort((a,b) => a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
  }
  checkSources(items);
  return items;
}

module.exports = { readCommunity };
