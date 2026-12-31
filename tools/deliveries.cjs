'use strict';
// Run at publication time only. No requests on behalf of a visitor.
// The only input is public, cumulative asset counters maintained by GitHub.
const fs=require('node:fs');
const path=require('node:path');
const root='https://api.github.com/repos/jiaqinq/tintshell';
function total(rows){
  let count=0;
  for(const asset of rows){
    if(asset.state!=='uploaded'||!/\.(html|vsix|zip|json)$/i.test(asset.name))continue;
    if(!Number.isSafeInteger(asset.download_count)||asset.download_count<0)throw Error('Invalid asset count');
    count+=asset.download_count;
  }
  if(!Number.isSafeInteger(count))throw Error('Invalid download total');
  return count;
}
async function read(fetchPage){
  let count=0;
  for(let page=1;;page++){
    const releases=await fetchPage('/releases?per_page=100&page='+page);
    for(const rel of releases){
      if(rel.draft||rel.prerelease)continue;
      if(rel.assets.length<30)count+=total(rel.assets);
      else for(let at=1;;at++){
        const items=await fetchPage('/releases/'+rel.id+'/assets?per_page=100&page='+at);
        count+=total(items);if(items.length<100)break;
      }
    }
    if(releases.length<100)break;
  }
  return count;
}
function badge(count,language='zh'){
  const en=language==='en';
  const title=en?'Release downloads':'GitHub 成品文件下载';
  const label=count===null?(en?'Unavailable':'暂不可用'):count.toLocaleString('en-US')+(en?'':' 次');
  const width=Math.max(66,18+label.length*10);
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(width+155)+'" height="28" role="img" aria-label="'+title+' '+label+'">'+
    '<rect width="100%" height="28" rx="6" fill="#28253d"/><path fill="#6148d5" d="M155 0h'+(width-6)+'q6 0 6 6v16q0 6-6 6H155Z"/>'+
    '<g fill="white" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13"><text x="77" y="19">'+title+'</text>'+
    '<text x="'+(155+width/2)+'" y="19">'+label+'</text></g></svg>\n';
}
async function main(){
  const dir=path.join(__dirname,'..','public');
  let count=null;
  try{
    count=await read(async route=>{
      const response=await fetch(root+route,{headers:{Accept:'application/vnd.github+json','User-Agent':'tintshell-release-totals'},signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error('GitHub releases HTTP '+response.status);
      return response.json();
    });
  }catch(e){console.warn('::warning::Could not update release counters: '+e.message);}
  const safe=Number.isSafeInteger(count)&&count>=0?count:null;
  fs.writeFileSync(path.join(dir,'deliveries.svg'),badge(safe));
  fs.writeFileSync(path.join(dir,'deliveries-en.svg'),badge(safe,'en'));
  fs.writeFileSync(path.join(dir,'deliveries.json'),JSON.stringify({githubReleaseFileDownloads:safe,asOfUTC:new Date().toISOString()})+'\n');
  console.log('Published asset downloads:',safe);
}
module.exports={total,read,badge};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
