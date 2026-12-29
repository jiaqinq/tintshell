'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {render}=require('./build.cjs');
const {readCommunity}=require('./community.cjs');
const {renderGallery,assetFor}=require('./gallery.cjs');
const palette=require('./palette.js');
const schema=require('./theme.schema.json');
require('./formats.js');

// Publish only the two generated documents and approved JSON. Private drafts, the
// checkout and the offline browser profile are never part of the artifact.
function site(output=path.join(__dirname,'public')){
  const entries=readCommunity();
  const index=render();
  const catalogue={
    version:1,format:'tintshell-v1',schema:'theme.schema.json',
    targets:TintFormats.labels,profiles:TintFormats.profiles,presets:palette.presets,community:entries
  };
  const files={
    'index.html':index,
    'gallery.html':renderGallery(entries),
    'catalog.json':JSON.stringify(catalogue,null,2)+'\n',
    'theme.schema.json':JSON.stringify(schema,null,2)+'\n'
  };
  for(const item of entries)if(item.sceneFile){
    const file=assetFor(item);
    files[file.filename]=file.content;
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
