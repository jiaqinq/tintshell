'use strict';
// Only the publish command needs a write token, exclusively on reviewed main pushes.
// Files are append-only. A replacement never overwrites another revision's counter.
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {readCommunity}=require('../community.cjs');
const {assetFor,renderGallery}=require('../gallery.cjs');
const {summary,fetchAll}=require('../gallery-counts.js');
const repo='jiaqinq/tintshell', base='repos/'+repo+'/releases/';
const notes='[浏览展厅 / Open the gallery](https://jiaqinq.github.io/tintshell/gallery.html)\n\n'+
  '这里保留已收录的完整主题和配色的历史版本。请在展厅选择当前版本。下载次数按作品汇总，不能推算人数。\n\n'+
  'This archive preserves published full themes and palette revisions. Find current versions in the gallery. Download totals include older versions and repeat downloads.';
const gh=(...args)=>execFileSync('gh',args,{encoding:'utf8',maxBuffer:16*1024*1024,windowsHide:true,stdio:['ignore','pipe','pipe']});
function plan(works,assets){
  const files=new Map(assets.map(a=>[a.name,a]));
  const todo=[];
  for(const item of works){
    const file=assetFor(item);
    const previous=files.get(file.filename);
    if(!previous){todo.push(file);continue;}
    if(previous.state!=='uploaded'||previous.size!==Buffer.byteLength(file.content)||
       previous.digest!=='sha256:'+file.sha256)throw Error('Verify the existing asset before publishing '+file.filename);
  }
  return todo;
}
function publish(){
  const entries=readCommunity();
  const releases=JSON.parse(gh('api','--paginate','--slurp',base.slice(0,-1)+'?per_page=100')).flat();
  const release=releases.find(r=>r.tag_name==='gallery');
  if(release?.draft)throw Error('A draft already exists. Review it before publishing.');
  const assets=release?JSON.parse(gh('api','--paginate','--slurp',base+release.id+'/assets?per_page=100')).flat():[];
  const todo=plan(entries,assets);
  if(!todo.length){console.log('All gallery assets already published.');return;}
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tintshell-publish-'));
  const paths=[];
  try{
    for(const file of todo){
      const filename=path.join(dir,file.filename);
      fs.writeFileSync(filename,file.content,{flag:'wx'});paths.push(filename);
    }
    for(let offset=0;offset<paths.length;offset+=40){
      const chunk=paths.slice(offset,offset+40);
      if(!release&&!offset){
        gh('release','create','gallery','--repo',repo,'--target',process.env.GITHUB_SHA||'main','--latest=false',
          '--title','TintShell · 社区作品 / Gallery downloads','--notes',notes,...chunk);
      }else gh('release','upload','gallery','--repo',repo,...chunk);
    }
    console.log('Published '+todo.length+' new gallery files.');
  }finally{
    for(const file of paths)fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
}
async function snapshot(){
  const entries=readCommunity();
  const api='https://api.github.com/'+base;
  const signal=AbortSignal.timeout(30000);
  const request=(url,opts)=>fetch(url,{...opts,headers:{Accept:'application/vnd.github+json','User-Agent':'tintshell-gallery',
    ...(process.env.GH_TOKEN?{Authorization:'Bearer '+process.env.GH_TOKEN}:{})},redirect:'error',signal});
  const release=await request(api+'tags/gallery');
  if(!release.ok)throw Error('Gallery archive HTTP '+release.status);
  const {id:releaseId}=await release.json();
  const assets=await fetchAll(api+releaseId+'/assets',request,signal);
  const counts=summary(assets,entries.map(item=>({slug:item.slug,filename:assetFor(item).filename})));
  if(plan(entries,assets).length)throw Error('Some gallery files have not been published');
  const data={counts,releaseId,asOfUTC:new Date().toISOString()};
  const output=path.join(__dirname,'..','public','gallery.html');
  let fd;
  try{fd=fs.openSync(output,fs.constants.O_RDWR|(fs.constants.O_NOFOLLOW||0));}
  catch(error){if(error.code==='ENOENT'||error.code==='ELOOP')throw Error('Build the site first.');throw error;}
  try{
    if(!fs.fstatSync(fd).isFile())throw Error('Build the site first.');
    fs.ftruncateSync(fd,0);
    fs.writeSync(fd,renderGallery(entries,data));
  }finally{fs.closeSync(fd);}
  console.log('Checked '+entries.length+' gallery files. Snapshot '+data.asOfUTC);
}
module.exports={plan};
if(require.main===module){
  (async()=>{
    if(process.argv[2]==='publish')publish();
    else if(process.argv[2]==='snapshot')await snapshot();
    else throw Error('Expected publish or snapshot');
  })().catch(error=>{console.error(error.message);process.exitCode=1});
}
