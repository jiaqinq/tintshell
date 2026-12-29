#!/usr/bin/env node
'use strict';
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
const formats=globalThis.TintFormats;
const targets=Object.keys(formats.labels);
const presetIds=palette.presets.map(t=>t.id);
const options=['name','opacity',...palette.keys];
const describe={
  name:'TintShell',version:'0.2.0',format:'tintshell-v1',offline:true,
  commands:{
    list:'List all built-in palettes as JSON',
    agents:'List Agent IDs, direct formats, host-only fallbacks and available terminal formats',
    gallery:'List reviewed community themes and attribution as JSON',
    pick:'pick <slug>. Print a community theme document for editing',
    draft:'draft --author <nickname> [--remix-of <slug>]. Read stdin, print a submission JSON, never upload it',
    schema:'Print the JSON Schema for a theme document',
    create:'create <preset> [--name <value>] [--accent "#RRGGBB"] [...]. Print a theme document',
    edit:'edit [--field value ...]. Modify a theme document from stdin',
    check:'Read stdin. Report minimum contrast on solid background and surface (JSON)',
    fix:'Read stdin. Print an adjusted theme document',
    export:'export <target-or-agent-id> [--host <terminal>]. Read stdin, emit raw content. For terminal-only aliases the default is windows-terminal',
    preview:'Read stdin. Emit a single offline HTML designer with this theme preloaded'
  },
  presets:presetIds,fields:options,targets,stdin:'UTF-8 JSON, 32768 bytes maximum',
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

async function readInput() {
  if(process.stdin.isTTY)throw new Error('Pipe a tintshell-v1 JSON document to stdin');
  const chunks=[];
  let bytes=0;
  for await(const chunk of process.stdin) {
    bytes+=chunk.length;
    if(bytes>32768) throw new Error('Theme exceeds 32 KiB');
    chunks.push(chunk);
  }
  let doc;
  try {doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}
  catch {throw new Error('Expected UTF-8 JSON on stdin');}
  if(doc?.format!=='tintshell-v1'||Object.keys(doc).length!==2)throw new Error('Expected a tintshell-v1 document');
  return validate(doc.theme);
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

async function main([cmd,...args]) {
  if(!cmd||['help','--help','-h','describe'].includes(cmd))return describe;
  if(!Object.hasOwn(describe.commands,cmd))throw new Error('Unknown command. See node cli.cjs --help');
  if(cmd==='create') {
    const preset=palette.presets.find(t=>t.id===args[0]);
    if(!preset)throw new Error('Expected preset: '+presetIds.join(', '));
    return edit(preset,args.slice(1));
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
  if(cmd==='pick' || cmd==='draft'){
    const items=require('./community.cjs').readCommunity();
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
  if(cmd==='list')return {presets:palette.presets,targets};
  if(cmd==='agents')return {profiles:formats.profiles,targets:formats.labels};
  if(cmd==='gallery')return {themes:require('./community.cjs').readCommunity()};
  if(cmd==='schema')return schema;
  const t=await readInput();
  switch(cmd) {
    case 'edit':return edit(t,args);
    case 'preview':return render(__dirname,t);
    case 'fix':return palette.serialize(colors.repair(t));
    case 'check':{
      const report=palette.inspect(t);
      if(report.failed)process.exitCode=1;
      return {ok:!report.failed,...report};
    }
  }
}
main(process.argv.slice(2)).then(result=>{
  const text=typeof result==='string'?result:JSON.stringify(result,null,2);
  process.stdout.write(text.endsWith('\n')?text:text+'\n');
}).catch(err=>{
  process.stderr.write(JSON.stringify({error:err.message})+'\n');process.exitCode=2;
});
