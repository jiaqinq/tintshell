'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {prepareScene}=require('../scene.cjs');
const doc=require('../scenes/orbit-walk.json').project;
require('../reaction.js');
test('legacy scene hash stays stable and a slider has a separate revision',()=>{
  const original=require('../scenes/aurora-station.json').project;
  const base=prepareScene('aurora-station',original);
  assert.equal(base.asset.filename,'aurora-station--cf0ea7f70b2a4658.scene.json');
  const changed=prepareScene('aurora-station',{...original,reaction:TintReaction.preset()});
  assert.notEqual(changed.asset.sha256,base.asset.sha256);
  assert.equal(changed.summary.steps,4);
  assert.ok(!JSON.stringify(changed.summary).includes('data:'));
});
test('public sliders validate settings, plain text, image bytes, size bounds and host',()=>{
  const verify=changes=>prepareScene('sample',{...doc,...changes});
  for(const [field,bad] of [['label','https://example.org'],['icon','<img src=x>'],['label','D:\\folder\\file'],['portrait','data:image/gif;base64,AAAA'],['wall','../test.svg'],['color','red'],['onclick','x']]){
    const reaction=TintReaction.preset();reaction.steps[0][field]=bad;
    assert.throws(()=>verify({reaction}),field);
  }
  const step=doc.reaction.steps[0];
  for(const steps of [[step],Array(32).fill(step)])assert.throws(()=>verify({reaction:{value:0,style:'orbit',steps}}));
  for(const patch of [{surface:'exec'},{target:'pi'},{reaction:null},{reaction:{...doc.reaction,value:6}},{reaction:{...doc.reaction,style:'url(x)'}}])assert.throws(()=>verify(patch));
  assert.equal(verify({reaction:{value:30,style:'prism',steps:Array(31).fill(step)}}).summary.steps,31);
});
test('static WebP is visible on pause and WebP animation uses the VP8X flag',()=>{
  const header=Buffer.alloc(24);
  header.write('VP8X',12);
  const testWebP=()=>TintReaction.animated('data:image/webp;base64,'+header.toString('base64'));
  assert.equal(testWebP(),false);header[20]=2;assert.equal(testWebP(),true);
  assert.equal(TintReaction.animated('data:image/gif;base64,R0lG'),true);
  assert.equal(TintReaction.animated('data:image/png;base64,AAAA'),false);
});
