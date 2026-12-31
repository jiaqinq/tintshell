'use strict';

// Run with "node build.cjs" from a checkout. No bundler or package install needed.
const fs = require('node:fs');
const path = require('node:path');

function tagEnd(html, from) {
  let quote = '';
  for (let i = from; i < html.length; i++) {
    const char = html[i];
    if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '>') return i;
  }
  return -1;
}

function assetElement(html, start) {
  if (html.slice(start + 1, start + 5).toLowerCase() === 'link' && /[\s/>]/.test(html[start + 5] || '')) {
    const end = tagEnd(html, start + 5);
    return end < 0 ? null : {end: end + 1, tag: html.slice(start, end + 1)};
  }
  if (html.slice(start + 1, start + 7).toLowerCase() === 'script' && /[\s/>]/.test(html[start + 7] || '')) {
    const openEnd = tagEnd(html, start + 7);
    if (openEnd < 0) return null;
    let cursor = openEnd + 1;
    while (cursor < html.length) {
      const close = html.toLowerCase().indexOf('</script', cursor);
      if (close < 0) return null;
      if (/[\s>]/.test(html[close + 8] || '')) {
        const closeEnd = tagEnd(html, close + 8);
        if (closeEnd >= 0) return {end: closeEnd + 1, tag: html.slice(start, closeEnd + 1)};
      }
      cursor = close + 8;
    }
  }
  return null;
}

function replaceAssetTags(html, replace) {
  let output = '', cursor = 0;
  while (cursor < html.length) {
    const start = html.indexOf('<', cursor);
    if (start < 0) break;
    if (html.startsWith('<!--', start)) {
      const end = html.indexOf('-->', start + 4);
      const next = end < 0 ? html.length : end + 3;
      output += html.slice(cursor, next);
      cursor = next;
      continue;
    }
    const element = assetElement(html, start);
    if (!element) {
      output += html.slice(cursor, start + 1);
      cursor = start + 1;
      continue;
    }
    output += html.slice(cursor, start) + replace(element.tag);
    cursor = element.end;
  }
  return output + html.slice(cursor);
}

function bundle(readText) {
  // Normalise text inputs so builds are identical across Windows and Unix checkouts.
  const read = file => readText(file).replace(/\r\n?/g, '\n');
  const remaining = new Set(['styles.css', 'color.js', 'exports.js', 'palette.js', 'app.js']);
  const optional = new Set(['host-exports.js','card.js','formats.js','editor-exports.js','cn-agents.js','opencode.js','terminal-hosts.js','more-agents.js']);
  for(const name of ['terminal-preview.js','editor-preview.js','ambience.js','stickers.js','studio.js','studio.css','terminal-preview.css','editor-preview.css']) optional.add(name);
  const art = new Map();
  optional.add('codex-preview.js');
  optional.add('codex-preview.css');
  optional.add('lang.js');
  optional.add('lang.css');
  optional.add('verified.js');
  for(const file of ['workbench.css','destinations.js','target-ui.js','pet.js','model-picker.js','evidence.js'])optional.add(file);
  for(const file of ['audit.js','interaction.css','interaction.js','reaction.js','dsh-pack.js','live-vsix.js','web-skin.js'])optional.add(file);
  for(const file of ['zip.js','native-parts.js','vscode-pack.js','terminal-pack.js','motion-gif.js','layers.js','delivery.js','install.js','delivery.css'])optional.add(file);

  function inlineArt(source) {
    // Only replace quoted, literal paths in the palette. Keep the original SVG
    // bytes (including fragment IDs) inside a base64 URL that also works in CSS.
    const result = source.replace(/(['"`])(?:\.\/)?(art\/[^'"`\r\n]*)\1/g, (_, quote, file) => {
      if (!/^art\/[a-z0-9_-]+\.svg$/i.test(file)) throw new Error('无效插画路径 ' + file);
      if (!art.has(file)) {
        const data = Buffer.from(readText(file).replace(/\r\n?/g, '\n'), 'utf8').toString('base64');
        art.set(file, 'data:image/svg+xml;base64,' + data);
      }
      return quote + art.get(file) + quote;
    });
    if (!art.size) throw new Error('palette.js 中没有找到可内嵌的 SVG 插画。');
    return result;
  }

  // Inline only the original stylesheet and empty script elements. A small
  // scanner ignores comments and inserted code, including "$&" and tags in strings.
  const output = replaceAssetTags(read('index.html'), tag => {
    const css = /^<link\b/i.test(tag);
    if (css && !/\srel\s*=\s*["']stylesheet["']/i.test(tag)) return tag;
    const src = css ? /\shref\s*=\s*(["'])(.*?)\1/i : /\ssrc\s*=\s*(["'])(.*?)\1/i;
    const file = src.exec(tag)?.[2].replace(/^\.\//, '');
    if (!file || css !== file.endsWith('.css') || !(remaining.delete(file) || optional.delete(file))) {
      throw new Error('无法内嵌资源或资源重复 ' + tag);
    }
    let source = read(file);
    if (css) {
      source = source.replace(/<(?=\/style\b)/gi, '\\3c ');
      return '<style>\n' + source + '\n</style>';
    }
    if (file === 'palette.js') source = inlineArt(source);
    // HTML sees script end tags even inside JS literals. Also avoid entering
    // the HTML script-data escaped state on a literal comment opener.
    source = source.replace(/<(?=\/script\b|!--)/gi, '\\x3c');
    return '<script>\n' + source + '\n</script>';
  });
  if (remaining.size) throw new Error('入口缺少资源 ' + [...remaining].join(', '));
  return output;
}

function render(root = __dirname, theme, language) {
  const html=bundle(file => fs.readFileSync(path.join(root, file), 'utf8')).replace(/'docs\/(pi|vscode|vscode-live|dsh-before|dsh-after)\.png'/g,(_,name)=>
    "'data:image/png;base64,"+fs.readFileSync(path.join(root,'docs',name+'.png')).toString('base64')+"'");
  const dir=path.join(root,'community');
  const attrs=[];
  if(language==='en'||language==='zh')attrs.push(' data-locale="'+language+'"');
  const data=(name,value)=>attrs.push(' data-'+name+'="'+Buffer.from(JSON.stringify(value),'utf8').toString('base64')+'"');
  if(fs.existsSync(dir)){
    const scenes=path.join(root,'scenes');
    data('community',require('./community.cjs').readCommunity(dir,fs.existsSync(scenes)?scenes:undefined));
  }
  if(theme)data('tint',{format:'tintshell-v1',theme});
  const loaded=html.replace('<body>',()=>'<body'+attrs.join('')+'>');
  return theme?withEvidence(root,loaded):loaded;
}

function withEvidence(root,html) {

  if(fs.existsSync(path.join(root,'verified.js'))){
    require(path.join(root,'verified.js'));
    const plates={};
    for(const {file} of Object.values(TintVerified).flatMap(r=>r.baseline?[r,r.baseline]:[r])){
      if(!file||file==='docs/dsh-before.png')continue;
      if(!/^docs\/proofs\/[a-z0-9-]+\.png$/.test(file))throw Error('Unknown reference image');
      plates[file]='data:image/png;base64,'+fs.readFileSync(path.join(root,file)).toString('base64');
    }
    html=html.replace('/*PLATES*/{}',()=>JSON.stringify(plates));
  }
  return html;
}
function build(root = __dirname) {
  let html = withEvidence(root,render(root));
  // The standalone file keeps two reviewed examples. Pages fetches media only
  // when a visitor opens that work. Never bundle the entire video collection.
  if(fs.existsSync(path.join(root,'scenes','aurora-station.json'))){
    const entries=require('./community.cjs').readCommunity(path.join(root,'community'),path.join(root,'scenes'));
    const demos=entries.filter(entry=>['aurora-station','orbit-walk'].includes(entry.slug)&&entry.author==='TintShell'&&entry.project);
    if(demos.length){
      const encoded=Buffer.from(JSON.stringify(Object.fromEntries(demos.map(e=>[e.slug,e.project])))).toString('base64');
      if(encoded.length<2*1024*1024)html=html.replace('<body ','<body data-examples="'+encoded+'" ');
    }
  }
  const output = path.join(root, 'dist', 'TintShell.html');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, html, 'utf8');
  return output;
}

if (require.main === module) console.log(build());
module.exports = { bundle, build, render };
