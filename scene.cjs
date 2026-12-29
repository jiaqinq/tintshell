'use strict';

// The public validator handles data only. It does not render media, run the
// designer, resolve user paths or fetch resources named by a contribution.
const {createHash} = require('node:crypto');
const {crc32} = require('node:zlib');
const palette = require('./palette.js');
const schema = require('./theme.schema.json').properties.theme;
const validName = new RegExp(schema.properties.name.pattern, 'u');
const MiB = 1024 * 1024;

function isSlug(value) {
  return typeof value === 'string' && value.length <= 48 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
    !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(value);
}

function exactFields(value, required, optional = []) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    required.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => required.includes(key) || optional.includes(key));
}

function validateTheme(theme) {
  if (!exactFields(theme, schema.required)) throw Error('theme 字段缺失或包含额外字段');
  const {id, opacity, name} = schema.properties;
  if (!id.enum.includes(theme.id)) throw Error('theme.id 无效');
  if (typeof theme.name !== 'string' || !validName.test(theme.name) ||
      [...theme.name].length < name.minLength || [...theme.name].length > name.maxLength) {
    throw Error('theme.name 无效，需 1 到 28 个字符且无首尾空白或控制字符');
  }
  if (!Number.isInteger(theme.opacity) || theme.opacity < opacity.minimum || theme.opacity > opacity.maximum) {
    throw Error('theme.opacity 必须为 40 到 100 的整数');
  }
  return palette.normalize(theme);
}

function check(ok, field = '媒体文件') {
  if (!ok) throw Error('无效的' + field);
}

function plainText(value) {
  check(typeof value === 'string' && value.trim() && value.length <= 100 &&
    !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value) &&
    !/\/\/[^\s/]|\b(?:https?|ftp|file|data|blob|javascript|vbscript):|\.\.[/\\]|[a-z]:\\|\\\\/i.test(value) &&
    !/<\/?(?:script|svg|iframe|object|embed|img|style|link|meta|video|audio|html|body)\b|\bon\w+\s*=/i.test(value),
    '公开文本');
  return value;
}

function media(value, video) {
  check(typeof value === 'string' && value.length <= (video ? 16 * MiB + 64 : 12 * MiB));
  const type = (video ? /^data:video\/(mp4|webm);base64,/ :
    /^data:image\/(png|jpeg|gif|webp);base64,/).exec(value);
  check(type);
  const encoded = value.slice(type[0].length);
  const bytes = Buffer.from(encoded, 'base64');
  // Buffer.from accepts whitespace, URL-safe alphabets and malformed padding.
  check(bytes.length >= 12 && bytes.toString('base64') === encoded);
  return [type[1], bytes];
}

function checkVideo(value) {
  const [type, b] = media(value, true);
  check(b.length <= 12 * MiB);
  if (type === 'mp4') {
    const size = b.readUInt32BE(0);
    check(size >= 16 && size <= b.length && b.toString('latin1', 4, 8) === 'ftyp', 'MP4');
  } else {
    check(b.readUInt32BE(0) === 0x1a45dfa3 && b.subarray(4, 256).includes('webm'), 'WebM');
  }
}

function dimensions(width, height, pet) {
  if(pet)check(pet.sheet?width===1536&&height===1872:width*height<=16000000,'宠物图片尺寸');
  check(width > 0 && height > 0 && width * height <= 32000000, '图片尺寸');
}

// Check the raster container and canvas size before accepting its data URL.
// No image decoder or executable format is loaded by the build.
function png(b,pet) {
  check(b.length >= 57 && b.toString('hex', 0, 8) === '89504e470d0a1a0a' &&
    b.readUInt32BE(8) === 13 && b.toString('latin1', 12, 16) === 'IHDR', 'PNG');
  dimensions(b.readUInt32BE(16), b.readUInt32BE(20),pet);
  let data = false, animated = false;
  for (let i = 8; i + 12 <= b.length;) {
    const length = b.readUInt32BE(i), tag = b.toString('latin1', i + 4, i + 8);
    check(i + length + 12 <= b.length &&
      crc32(b.subarray(i + 4, i + 8 + length)) === b.readUInt32BE(i + 8 + length), 'PNG 数据块');
    i += length + 12;
    if (tag === 'acTL') animated = true;
    if (tag === 'IDAT' && length) data = true;
    if (tag === 'IEND') {
      check(!length && i === b.length && data, 'PNG 结尾');
      return animated;
    }
  }
  throw Error('无效的 PNG 数据');
}

function gif(b) {
  check(/^GIF8[79]a$/.test(b.toString('latin1', 0, 6)), 'GIF');
  dimensions(b.readUInt16LE(6), b.readUInt16LE(8));
  const table = flags => flags & 128 ? 3 * (2 << (flags & 7)) : 0;
  let frames = 0;
  for (let i = 13 + table(b[10]); i < b.length;) {
    const tag = b[i++];
    if (tag === 0x3b && i === b.length && frames) return frames > 1;
    if (tag === 0x2c && i + 10 < b.length) {
      dimensions(b.readUInt16LE(i + 4), b.readUInt16LE(i + 6));
      i += 10 + table(b[i + 8]); // descriptor, optional local table and LZW code size
      frames++;
    } else if (tag === 0x21) i++; // extension label
    else throw Error('无效的 GIF 帧');
    while (b[i]) i += b[i] + 1;
    i++;
  }
  throw Error('无效的 GIF 数据');
}

function jpeg(b,pet) {
  check(b.readUInt16BE(0) === 0xffd8 && b.readUInt16BE(b.length - 2) === 0xffd9, 'JPEG');
  let frame = false;
  for (let i = 2; i + 4 < b.length;) {
    check(b[i] === 0xff);
    while (b[i] === 0xff) i++;
    const tag = b[i++];
    check(i + 2 <= b.length);
    const size = b.readUInt16BE(i);
    check(size >= 2 && i + size <= b.length);
    if (tag === 0xda && frame) return false;
    if ([0xc0, 0xc1, 0xc2, 0xc3].includes(tag) && size >= 8) {
      dimensions(b.readUInt16BE(i + 5), b.readUInt16BE(i + 3),pet);
      frame = true;
    }
    i += size;
  }
  throw Error('无效的 JPEG 数据');
}

function webp(b,pet) {
  check(b.length >= 30 && b.toString('latin1', 0, 4) === 'RIFF' &&
    b.readUInt32LE(4) === b.length - 8 && b.toString('latin1', 8, 12) === 'WEBP', 'WebP');
  let data = false, animated = false;
  for (let i = 12; i < b.length;) {
    check(i + 8 <= b.length);
    const type = b.toString('latin1', i, i + 4), n = b.readUInt32LE(i + 4);
    i += 8;
    check(i + n + (n & 1) <= b.length);
    if (type === 'VP8X' && n === 10) {
      dimensions(1 + b.readUIntLE(i + 4, 3), 1 + b.readUIntLE(i + 7, 3),pet);
      animated = !!(b[i] & 2);
    } else if (type === 'VP8 ' && n >= 10) {
      dimensions(b.readUInt16LE(i + 6) & 16383, b.readUInt16LE(i + 8) & 16383,pet);
      data = true;
    } else if (type === 'VP8L' && n >= 5 && b[i] === 47) {
      const bits = b.readUInt32LE(i + 1);
      dimensions(1 + (bits & 16383), 1 + ((bits >>> 14) & 16383),pet);
      data = true;
    } else if (type === 'ANMF' && animated && n > 16) data = true;
    i += n + (n & 1);
  }
  check(data, 'WebP 图像');
  return animated;
}

function image(value, still = false, pet) {
  const [type, b] = media(value, false);
  const animated = {png, gif, jpeg, webp}[type](b,pet);
  if (still) check(type !== 'gif' && !animated, '静态封面');
  return animated;
}

const flags = ['cover','flipX','flipY'];
const limits = {x:[0,100], y:[0,100], angle:[-180,180], size:[3,200], opacity:[5,100]};
function sticker(item) {
  check(exactFields(item, ['kind','value',...Object.keys(limits),'behind','fx','ink'], ['poster',...flags]), '贴纸字段');
  const {kind, value, poster = null, behind, fx, ink} = item;
  check(typeof behind === 'boolean' && ['none','float','swing','pulse','rotate'].includes(fx) &&
    typeof ink === 'string' && /^#[\da-f]{6}$/i.test(ink), '贴纸样式');
  if (kind === 'text') {
    plainText(value);
    check(poster === null, '文字贴纸封面');
  } else if (kind === 'image') image(value);
  else if (kind === 'video') {
    checkVideo(value);
    check(poster !== null, '视频封面');
  } else throw Error('无效的贴纸类型');
  if (poster !== null) image(poster, true);
  const result = {kind, value, poster};
  for (const [key, [min, max]] of Object.entries(limits)) {
    const n = item[key];
    check(Number.isFinite(n) && n >= min && n <= max, '贴纸参数 ' + key);
    result[key] = n;
  }
  Object.assign(result, {behind, fx, ink});
  for (const key of flags) if (Object.hasOwn(item, key)) {
    check(item[key] === true, '贴纸参数 ' + key);
    result[key] = true;
  }
  return result;
}

const sorted = obj => Object.fromEntries(Object.keys(obj).sort().map(k => [k,obj[k]]));
function components(doc) {
  require('./studio.js');
  const parts = sorted(TintStudio.cleanParts(doc.parts));
  for (const key of Object.keys(parts)) {
    if (key.includes(':')) check(Object.hasOwn(TintFormats.profiles,key.split(':')[0]), '组件所属助手');
    parts[key] = sorted(parts[key]);
  }
  // Older scenes predate native role mappings.
  const {bindings = {}} = doc;
  check(bindings && typeof bindings === 'object' && !Array.isArray(bindings), '组件映射');
  const prefix = doc.target + ':' + doc.scene + ':';
  for (const [key, role] of Object.entries(bindings)) {
    check(Object.hasOwn(parts, key) && key.startsWith(prefix) &&
      typeof role === 'string' && /^[a-zA-Z]{1,24}$/.test(role), '组件映射');
    TintStudio.cleanParts({[role]:{}}); // restrict values to the studio's built-in roles
  }
  return {parts, bindings:sorted(bindings)};
}

function prepareScene(slug, doc) {
  require('./formats.js');
  check(isSlug(slug), '作品标识');
  check(exactFields(doc, ['format','theme','wall','origin','stickers','parts','effort','policy','target',
    'scene','shown','motion'], ['wallPoster','bindings','reaction','surface','destinations','pet']), '作品字段');
  const {format, wall, wallPoster = null, effort, policy, target, scene, shown, motion} = doc;
  check(format === 'tintshell-scene-v1' && (doc.origin === '' || isSlug(doc.origin)) &&
    typeof target === 'string' && Object.hasOwn(TintFormats.profiles,target) &&
    ['chat','code','diff','log'].includes(scene) && [0,1,2,3].includes(effort) &&
    [0,1,2].includes(policy) && typeof shown === 'boolean' && typeof motion === 'boolean', '作品设置');
  const theme = validateTheme(doc.theme);
  plainText(theme.name);
  const animated = wall !== null && image(wall);
  if (wallPoster !== null) {
    check(wall !== null, '壁纸封面');
    image(wallPoster, true);
  }
  check(Array.isArray(doc.stickers) && doc.stickers.length <= 32, '贴纸列表');
  const stickers = doc.stickers.map(sticker);
  const {parts, bindings} = components(doc);
  const project = {format, theme, wall, wallPoster, origin:slug, stickers, parts, bindings,
    effort, policy, target, scene, shown, motion};
  if (Object.hasOwn(doc,'reaction')) {
    require('./reaction.js');
    project.reaction = TintReaction.clean(doc.reaction, image);
    for(const step of project.reaction.steps){plainText(step.label);plainText(step.icon);}
  }
  if (Object.hasOwn(doc,'surface')) {
    check(target==='codex' && ['dsh','chatgpt'].includes(doc.surface),'界面');
    project.surface = doc.surface;
  }
  if (Object.hasOwn(doc,'destinations')) {
    require('./destinations.js');
    project.destinations=TintDestinations.validate(doc.destinations);
  }
  if (Object.hasOwn(doc,'pet')) {
    require('./pet.js');
    project.pet=TintPet.clean(doc.pet);
    plainText(project.pet.name);
    if(project.pet.image)image(project.pet.image,false,project.pet);
  }
  const content = JSON.stringify(project) + '\n';
  check(Buffer.byteLength(content) <= 40 * MiB, '作品大小，最大 40 MiB');
  const sha256 = createHash('sha256').update(content).digest('hex');
  const filename = slug + '--' + sha256.slice(0,16) + '.scene.json';
  const animatedWall = animated || wallPoster !== null ||
    stickers.some(s => s.cover && (s.kind === 'video' || s.poster || s.fx !== 'none'));
  return {
    project, asset:{filename, content, sha256},
    summary:{target, scene, motion, stickers:stickers.length, parts:Object.keys(parts).length, animatedWall,
      ...(project.surface?{surface:project.surface}:{}),...(project.reaction?{steps:project.reaction.steps.length}:{})}
  };
}

function sceneAsset(slug, project) {
  return prepareScene(slug, project).asset;
}

module.exports = {isSlug, exactFields, validateTheme, prepareScene, sceneAsset};
