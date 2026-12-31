#!/usr/bin/env node
'use strict';
require('./lang.js');
const colors=require('./color.js');
const palette=require('./palette.js');
const schema=require('./theme.schema.json');
require('./exports.js');
require('./host-exports.js');
require('./editor-exports.js');
require('./cn-agents.js');
require('./terminal-hosts.js');
require('./opencode.js');
require('./more-agents.js');
require('./card.js');
require('./formats.js');
const {render}=require('./build.cjs');
const {version}=require('./package.json');
const formats=globalThis.TintFormats;
const targets=Object.keys(formats.labels);
const presetIds=palette.presets.map(t=>t.id);
const options=['name','opacity',...palette.keys];
const describe={
  name:'TintShell',version,format:'tintshell-v1',offline:true,
  usage:'node cli.cjs [--lang en|zh] <command>',
  commands:{
    list:'List all built-in palettes as JSON',
    agents:'List Agent IDs, direct formats, host-only fallbacks and available terminal formats',
    gallery:'List reviewed community themes and attribution as JSON',
    pick:'pick <slug>. Print the palette of a community work',
    scene:'scene <slug>. Print the complete .scene.json of a reviewed full theme, including its original media',
    draft:'draft --author <nickname> [--remix-of <slug>]. Read stdin, print a submission JSON, never upload it',
    schema:'Print the JSON Schema for a theme document',
    create:'create <preset> [--name <value>] [--accent "#RRGGBB"] [...]. Print a theme document',
    edit:'edit [--field value ...]. Modify a theme document from stdin',
    check:'Read stdin. Report minimum contrast on solid background and surface (JSON)',
    fix:'Read stdin. Print an adjusted theme document',
    export:'export <target-or-agent-id> [--host <terminal>]. Read stdin, emit raw content. For terminal-only aliases the default is windows-terminal',
    make:'make <target-or-agent-id|vsix|bundle|web-skin|live-vsix|dsh>. Read a palette or scene from stdin (max 40 MiB). Output JSON with filename, encoding, content and applicable mappings. Use make selected [ID ...] [--scene] for multiple destinations. Plugins and scenes may contain executable code and original media. Never installs.',
    preview:'Read stdin. Emit a single offline HTML designer with this theme preloaded'
  },
  presets:presetIds,fields:options,targets,stdin:'UTF-8 JSON, 32 KiB for palettes, up to 40 MiB with make',
  exitCodes:{0:'ok',1:'contrast below target',2:'invalid input or usage; see JSON on stderr'}
};

function validate(t) {
  const {required,properties}=schema.properties.theme;
  if (!t || typeof t!=='object' || Array.isArray(t) ||
      required.some(k=>!Object.hasOwn(t,k)) || Object.keys(t).some(k=>!required.includes(k)))
    throw new Error('Unexpected or missing fields. See node cli.cjs schema');
  if (!properties.id.enum.includes(t.id))throw new Error('Unknown illustration id');
  if (!Number.isInteger(t.opacity)||t.opacity<40||t.opacity>100)throw new Error('Expected integer opacity 40..100');
  if (!t.name || palette.cleanName(t.name)!==t.name)throw new Error('Invalid name. Use 1..28 characters without outer whitespace');
  return palette.normalize(t);
}

async function readInput(scene=false,fullProject=false) {
  if(process.stdin.isTTY)throw new Error('Pipe a tintshell-v1 JSON document to stdin');
  const chunks=[];
  let bytes=0;
  for await(const chunk of process.stdin) {
    bytes+=chunk.length;
    if(bytes>(scene?40*1024*1024:32768)) throw new Error(scene?'Scene exceeds 40 MiB':'Theme exceeds 32 KiB');
    chunks.push(chunk);
  }
  let doc;
  try {doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}
  catch {throw new Error('Expected UTF-8 JSON on stdin');}
  if(scene&&doc?.format==='tintshell-scene-v1'){
    // The dynamic packages carry media. Validate the complete document, including
    // media containers, before passing it to any builder. Color exports ignore it.
    if(fullProject){
      try{
        const {project}=require('./scene.cjs').prepareScene('local',doc);
        project.origin=doc.origin;
        return project;
      }catch{
        throw new Error('Invalid project. Check the scene fields, styles and embedded media.');
      }
    }
    const parts=TintStudio.cleanParts(doc.parts);
    const bindings={};
    for(const key of Object.keys(parts)){
      const role=doc.bindings?.[key];
      if(key.startsWith(doc.target+':'+doc.scene+':')&&typeof role==='string'&&/^[a-zA-Z]{1,24}$/.test(role))bindings[key]=role;
    }
    return {theme:validate(doc.theme),parts,bindings};
  }
  if(doc?.format!=='tintshell-v1'||Object.keys(doc).length!==2)throw new Error('Expected a tintshell-v1 document');
  if(fullProject)return {
    format:'tintshell-scene-v1',theme:validate(doc.theme),target:'codex',scene:'chat',
    origin:'',motion:true,shown:true,wall:null,wallPoster:null,parts:{},bindings:{},
    stickers:[],effort:2,policy:0
  };
  if(scene)return {theme:validate(doc.theme),parts:{},bindings:{}};
  return validate(doc.theme);
}

function dynamicPackage(format,project,selection,includeScene=false){
  require('./stickers.js');
  let builder;
  if(format==='selected'){
    require('./web-skin.js');require('./live-vsix.js');require('./reaction.js');
    require('./dsh-pack.js');require('./destinations.js');
    builder={build:doc=>TintDestinations.build(doc,selection.length?selection:TintDestinations.portable(doc),{scene:includeScene})};
  }else if(format==='web-skin'){
    require('./web-skin.js');builder=TintWebSkin;
  }else if(format==='live-vsix'){
    require('./live-vsix.js');builder=TintLiveVSIX;
  }else{
    require('./reaction.js');require('./dsh-pack.js');builder=TintDSH;
  }
  // Only read a fixed illustration from this repository. No caller-supplied path,
  // URL, configuration, or installed client is resolved by the packagers.
  // The DSH slider may switch to another built-in wallpaper at each step.
  const assets=Object.entries(palette.art).filter(([id])=>
    format==='dsh'||format==='selected'||(project.shown&&!project.wall&&id===project.theme.id));
  try{
    for(const [id,asset] of assets){
      if(!/^art\/[a-z0-9_-]+\.svg$/.test(asset))throw Error('Unknown illustration id');
      const data=require('node:fs').readFileSync(require('node:path').join(__dirname,asset),'utf8').replace(/\r\n?/g,'\n');
      palette.art[id]='data:image/svg+xml;base64,'+Buffer.from(data,'utf8').toString('base64');
    }
    const file=builder.build(project);
    return {format,filename:file.filename,mime:file.mime,encoding:'base64',content:Buffer.from(file.content).toString('base64')};
  }finally{
    for(const [id,asset] of assets)palette.art[id]=asset;
  }
}

function edit(theme,args) {
  const changes={};
  for(let i=0;i<args.length;i+=2) {
    const key=args[i].slice(2), value=args[i+1];
    if(!args[i].startsWith('--') || !options.includes(key) || value===undefined || Object.hasOwn(changes,key))
      throw new Error('Expected unique --field value pairs. See node cli.cjs --help');
    if(key==='opacity'&&!/^\d{2,3}$/.test(value))throw new Error('Invalid opacity');
    changes[key]=key==='opacity'?Number(value):value;
  }
  return palette.serialize(validate({...theme,...changes}));
}

const argv=process.argv.slice(2);
const language=argv[0]==='--lang'?argv.splice(0,2)[1]||'invalid':null;
const localized=t=>({...t,name:TintLang.ui(t.name)});
const galleryItems=()=>require('./community.cjs').readCommunity().map(item=>
  TintLang.isSample(item)?{...item,theme:localized(item.theme)}:item);
function failure(message){
  if(language==='en'){
    if(message.startsWith('请检查'))return 'Invalid palette color. Expected #RRGGBB.';
    return /[\u4e00-\u9fff]/.test(message)?'Invalid input. Check the palette and component settings.':message;
  }
  if(language!=='zh')return message;
  const errors={
    'Unexpected or missing fields. See node cli.cjs schema':'配色字段缺失或多余，请查看 node cli.cjs schema',
    'Unknown illustration id':'未知插画 ID','Expected integer opacity 40..100':'不透明度应为 40 至 100 的整数',
    'Invalid name. Use 1..28 characters without outer whitespace':'名称须为 1 到 28 个字符，首尾不含空格',
    'Pipe a tintshell-v1 JSON document to stdin':'请从标准输入提供 tintshell-v1 JSON',
    'Scene exceeds 40 MiB':'作品超过 40 MiB','Theme exceeds 32 KiB':'配色超过 32 KiB',
    'Expected UTF-8 JSON on stdin':'请输入 UTF-8 编码的 JSON','Expected a tintshell-v1 document':'需要 tintshell-v1 配色文档',
    'Expected unique --field value pairs. See node cli.cjs --help':'每个字段只能指定一次，请查看 node cli.cjs --lang zh --help',
    'Invalid opacity':'无效的不透明度','Unknown command. See node cli.cjs --help':'未知命令，请查看 node cli.cjs --lang zh --help',
    'Use --host only for terminal-hosted agents. See node cli.cjs agents':'仅终端映射入口可用 --host，请查看 node cli.cjs agents',
    'Expected a theme format, Agent ID, or vsix':'请指定主题格式、助手 ID、vsix、bundle、web-skin、live-vsix 或 dsh',
    'Invalid project. Check the scene fields, styles and embedded media.':'作品无效，请检查项目字段、组件样式和内嵌媒体。',
    'Unknown theme format':'未知主题格式','Expected a slug from gallery':'请输入已收录作品的标识',
    'Expected a gallery slug with a sceneFile':'请指定带 sceneFile 字段的完整社区主题标识',
    'Expected --author followed by a public nickname (1..32 characters)':'请在 --author 后提供 1 到 32 个字符的公开署名',
    'Expected --remix-of followed by a known community slug':'请在 --remix-of 后提供已收录作品的标识',
    'Unexpected argument':'存在多余参数'
  };
  return errors[message]||message.replace(/^Expected preset: /,'可用预设　').replace(/^Expected an ID from agents or a target: /,'请提供助手 ID 或格式　');
}
function localHelp(){
  if(language!=='zh')return describe;
  return {...describe,commands:{
    list:'列出内置配色',agents:'列出助手 ID、适配方式和导出格式',
    gallery:'列出已收录的社区配色及署名',pick:'pick <slug> 输出指定社区配色',
    scene:'scene <slug> 输出已收录的完整 .scene.json 主题，包含原始媒体',
    draft:'draft --author <昵称> [--remix-of <slug>] 生成投稿文件，不上传',
    schema:'输出配色的 JSON Schema',create:'create <预设> [--name <主题名>] [--accent "#RRGGBB"] 从预设创建配色',
    edit:'edit [--字段 值 ...] 修改标准输入中的配色',check:'检查文字与背景、面板的对比度',
    fix:'自动调整对比度偏低的配色',export:'export <格式或助手 ID> [--host <终端>] 输出文件内容',
    make:'make <格式或助手 ID|vsix|bundle|web-skin|live-vsix|dsh> 从标准输入读取配色或作品（最大 40 MiB）并输出带文件名和编码的 JSON。多目标使用 make selected [ID ...] [--scene]。插件和作品可能含可执行代码和原始媒体，不会自动安装。',
    preview:'生成带有当前配色的离线设计器 HTML'
  },stdin:'UTF-8 JSON，配色上限 32 KiB，make 允许 40 MiB',exitCodes:{0:'成功',1:'对比度未达标',2:'输入或用法错误，见标准错误中的 JSON'}};
}
async function main([cmd,...args]) {
  if(language&&!['en','zh'].includes(language))throw new Error('Expected --lang en or --lang zh');
  TintLang.set(language);
  if(!cmd||['help','--help','-h','describe'].includes(cmd))return localHelp();
  if(['--version','-v','version'].includes(cmd))return {name:'TintShell',version};
  if(!Object.hasOwn(describe.commands,cmd))throw new Error('Unknown command. See node cli.cjs --help');
  if(cmd==='create') {
    const preset=palette.presets.find(t=>t.id===args[0]);
    if(!preset)throw new Error('Expected preset: '+presetIds.join(', '));
    return edit(localized(preset),args.slice(1));
  }
  if(cmd==='export') {
    const [key,flag,host]=args;
    const profile=Object.hasOwn(formats.profiles,key)?formats.profiles[key]:null;
    if(!targets.includes(key)&&!profile)throw new Error('Expected an ID from agents or a target: '+targets.join(', '));
    if(args.length!==1 && !(args.length===3 && flag==='--host' &&
       profile?.kind==='terminal' && [profile.format,...profile.alternatives].includes(host)))
      throw new Error('Use --host only for terminal-hosted agents. See node cli.cjs agents');
    return formats.build(host||key,await readInput()).content;
  }
  if(cmd==='make'){
    if(args[0]!=='selected'&&args.length!==1)throw Error('Expected a theme format, Agent ID, or vsix');
    require('./studio.js');require('./zip.js');require('./native-parts.js');require('./vscode-pack.js');require('./delivery.js');
    if(args[0]==='selected'){
      const ids=args.slice(1),scene=ids.at(-1)==='--scene';
      if(scene)ids.pop();
      return dynamicPackage('selected',await readInput(true,true),ids,scene);
    }
    if(['web-skin','live-vsix','dsh'].includes(args[0]))return dynamicPackage(args[0],await readInput(true,true));
    const {theme,parts,bindings}=await readInput(true);
    if(args[0]==='bundle'){
      const file=TintDelivery.bundle(theme,parts,bindings);
      return {format:'bundle',filename:file.filename,mime:file.mime,encoding:'base64',content:Buffer.from(file.content).toString('base64')};
    }
    const {file,mapped,skipped,format}=TintDelivery.compile(args[0],theme,parts,bindings);
    const binary=file.content instanceof Uint8Array;
    return {format,filename:file.filename,mime:file.mime,mapped,skipped,encoding:binary?'base64':'utf8',
      content:binary?Buffer.from(file.content).toString('base64'):file.content};
  }
  if(cmd==='scene'){
    const item=require('./community.cjs').readCommunity().find(work=>work.slug===args[0]);
    if(args.length!==1||!item?.sceneFile)throw Error('Expected a gallery slug with a sceneFile');
    return require('./scene.cjs').sceneAsset(item.slug,item.project).content;
  }
  if(cmd==='pick' || cmd==='draft'){
    const items=galleryItems();
    if(cmd==='pick'){
      const chosen=items.find(item=>item.slug===args[0]);
      if(!chosen||args.length!==1)throw new Error('Expected a slug from gallery');
      return palette.serialize(chosen.theme);
    }
    const [flag,author,parent,slug]=args;
    if(flag!=='--author'||![2,4].includes(args.length)||author!==author.trim()||
       !/^[\p{Script=Han}A-Za-z0-9 ._-]{1,32}$/u.test(author)||!/[\p{Script=Han}A-Za-z0-9]/u.test(author))
      throw new Error('Expected --author followed by a public nickname (1..32 characters)');
    if(args.length===4 && (parent!=='--remix-of'||!items.some(item=>item.slug===slug)))
      throw new Error('Expected --remix-of followed by a known community slug');
    return {author,remixOf:slug||null,format:'tintshell-v1',theme:await readInput()};
  }
  if(cmd!=='edit' && args.length)throw new Error('Unexpected argument');
  if(cmd==='list')return {presets:palette.presets.map(localized),targets};
  if(cmd==='agents'){
    const audit=require('./audit.js');
    require('./destinations.js');require('./verified.js');
    return {profiles:formats.profiles,targets:Object.fromEntries(targets.map(id=>[id,TintLang.label(id,formats.labels[id])])),
      destinations:Object.fromEntries(TintDestinations.ids().map(id=>[id,TintDestinations.route(id)])),
      layouts:Object.fromEntries(Object.entries(audit).map(([id,entry])=>[id,{description:entry[TintLang.en?1:0],reference:entry[2],observed:TintVerified[id]}])),
      mediaPackages:{
        dsh:{hosts:['DeepSeek Harness Web'],sliderSteps:[2,31]},
        'live-vsix':{hosts:['VS Code'],panel:'TintShell Live Chat'},
        'web-skin':{hosts:['chatgpt.com','claude.ai','gemini.google.com','copilot.microsoft.com']}
      }};
  }
  if(cmd==='gallery')return {themes:galleryItems()};
  if(cmd==='schema')return schema;
  const t=await readInput();
  switch(cmd) {
    case 'edit':return edit(t,args);
    case 'preview':return render(__dirname,t,language);
    case 'fix':return palette.serialize(colors.repair(t));
    case 'check':{
      const report=palette.inspect(t);
      for(const row of report.rows)row.label=TintLang.ui(row.label);
      if(report.failed)process.exitCode=1;
      return {ok:!report.failed,...report};
    }
  }
}
main(argv).then(result=>{
  const text=typeof result==='string'?result:JSON.stringify(result,null,2);
  process.stdout.write(text.endsWith('\n')?text:text+'\n');
}).catch(err=>{
  process.stderr.write(JSON.stringify({error:failure(err.message)})+'\n');process.exitCode=2;
});
