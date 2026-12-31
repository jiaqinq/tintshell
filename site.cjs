'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {render}=require('./build.cjs');
const {readCommunity}=require('./community.cjs');
const {renderGallery,assetFor}=require('./gallery.cjs');
const palette=require('./palette.js');
const schema=require('./theme.schema.json');
require('./formats.js');
require('./verified.js');
require('./destinations.js');

// Publish only generated documents, approved JSON and reviewed captures. Private drafts, the
// checkout and the offline browser profile are never part of the artifact.
function site(output=path.join(__dirname,'public')){
  const entries=readCommunity();
  const index=render();
  const catalogue={
    version:1,format:'tintshell-v1',schema:'theme.schema.json',
    targets:TintFormats.labels,profiles:TintFormats.profiles,presets:palette.presets,community:entries,
    destinations:Object.fromEntries(TintDestinations.ids().map(id=>[id,TintDestinations.route(id)])),
    observations:Object.fromEntries(Object.entries(TintVerified).map(([id,{file,hash,baseline,...meta}])=>[id,{...meta,
      ...(baseline?{baseline:'verified-'+baseline.hash+'.png'}:{}),
      image:file==='docs/dsh-before.png'?'https://github.com/jiaqinq/tintshell/blob/main/'+file:'verified-'+hash+'.png'}]))
  };
  const files={
    'index.html':index,
    'gallery.html':renderGallery(entries),
    'catalog.json':JSON.stringify(catalogue,null,2)+'\n',
    'theme.schema.json':JSON.stringify(schema,null,2)+'\n',
    'robots.txt':'User-agent: *\nAllow: /\n\nSitemap: https://jiaqinq.github.io/tintshell/sitemap.xml\n',
    'sitemap.xml':'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
      '  <url><loc>https://jiaqinq.github.io/tintshell/</loc></url>\n'+
      '  <url><loc>https://jiaqinq.github.io/tintshell/gallery.html</loc></url>\n'+
      '</urlset>\n',
    'preview.png':fs.readFileSync(path.join(__dirname,'docs','preview.png'))
  };
  for(const item of entries)if(item.sceneFile){
    const file=assetFor(item);
    files[file.filename]=file.content;
  }
  for(const {hash,file} of Object.values(TintVerified).flatMap(r=>r.baseline?[r,r.baseline]:[r])){
    if(!file||file==='docs/dsh-before.png')continue;
    if(!/^docs\/proofs\/[a-z0-9-]+\.png$/.test(file))throw Error('Unknown reference image');
    const bytes=fs.readFileSync(path.join(__dirname,file));
    if(require('node:crypto').createHash('sha256').update(bytes).digest('hex').slice(0,12)!==hash)throw Error('Capture mismatch '+file);
    files['verified-'+hash+'.png']=bytes;
  }
  if(fs.existsSync(output)){
    if(!fs.lstatSync(output).isDirectory())throw Error('Expected an output directory');
    for(const name of fs.readdirSync(output)){
      if(!Object.hasOwn(files,name)||!fs.lstatSync(path.join(output,name)).isFile())
        throw Error('Unexpected file in build output. Choose a clean directory.');
    }
  }
  fs.mkdirSync(output,{recursive:true});
  for(const [file,content] of Object.entries(files))fs.writeFileSync(path.join(output,file),content);
  return catalogue;
}
if(require.main===module){
  const result=site();
  console.log('Static site: public/index.html, '+result.community.length+' community themes');
}
module.exports={site};
