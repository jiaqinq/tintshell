'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const palette=require('./palette.js');
const colors=require('./color.js');
require('./lang.js');

function assetFor({slug,theme,sceneFile,project}){
  if(sceneFile){
    if(!project)throw Error('Missing project for '+slug);
    const file=require('./scene.cjs').sceneAsset(slug,project);
    if(file.filename!==sceneFile)throw Error('Inconsistent project revision for '+slug);
    return file;
  }
  // Palette bytes only. A change to attribution does not create a duplicate download.
  const content=palette.serialize(theme)+'\n';
  const sha256=createHash('sha256').update(content).digest('hex');
  return {filename:slug+'--'+sha256.slice(0,16)+'.tint.json',content,sha256};
}
function renderGallery(entries,snapshot=null){
  const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n?/g,'\n');
  const artwork={};
  const items=entries.map(item=>{
    const {theme}=item;
    // Only a small still can appear on the grid. Fetch the full scene on demand.
    if(item.project?.shown){
      const poster=item.project.wallPoster||item.project.wall;
      if(poster&&poster.length<=96*1024&&!/^data:image\/gif/i.test(poster))artwork['cover-'+item.slug]=poster;
    }
    if(Object.hasOwn(palette.art,theme.id)&&!artwork[theme.id]){
      artwork[theme.id]='data:image/svg+xml;base64,'+Buffer.from(read(palette.art[theme.id])).toString('base64');
    }
    return {...item,filename:item.sceneFile||assetFor(item).filename,sample:TintLang.isSample(item),
      dark:colors.contrast(theme.bg,'#FFFFFF')>colors.contrast(theme.bg,'#000000')};
  });
  // Keep contributed strings inside inert JSON, including names containing an HTML end tag.
  const data=JSON.stringify({items,artwork,snapshot}).replace(/</g,'\\u003c');
  const sections={style:read('gallery.css'),data,script:['lang.js','gallery-counts.js','gallery.js'].map(read).join('\n')};
  return read('gallery.html').replace(/<!--(style|data|script)-->/g,(_,key)=>sections[key]);
}
module.exports={assetFor,renderGallery};
