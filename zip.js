// Minimal ZIP writer. Store only, UTF-8 paths, deterministic timestamps, no file access.
(() => {
  'use strict';
  const table=Uint32Array.from({length:256},(_,i)=>{
    for(let n=0;n<8;n++)i=(i>>>1)^((i&1)?0xedb88320:0);
    return i>>>0;
  });
  function crc(bytes){
    let n=0xffffffff;
    for(const b of bytes)n=(n>>>8)^table[(n^b)&255];
    return (n^0xffffffff)>>>0;
  }
  function pack(files){
    const enc=new TextEncoder(),members=Object.entries(files);
    if(!members.length||members.length>256)throw Error('Invalid file count');
    let total=0,central=0;
    const entries=members.map(([path,content])=>{
      if(!path||path.length>240||/[\\:\0-\x1f]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Invalid package path');
      const name=enc.encode(path),data=typeof content==='string'?enc.encode(content):content;
      if(!(data instanceof Uint8Array))throw Error('Expected bytes or text');
      total+=30+name.length+data.length;central+=46+name.length;
      if(total>96*1024*1024)throw Error('素材过大，请减少图层数量或缩小贴纸');
      return {name,data,crc:crc(data)};
    });
    const result=new Uint8Array(total+central+22),out=new DataView(result.buffer);
    let off=0;
    const u16=v=>{out.setUint16(off,v,true);off+=2;};
    const u32=v=>{out.setUint32(off,v,true);off+=4;};
    const put=v=>{result.set(v,off);off+=v.length;};
    for(const directory of [false,true])for(const e of entries){
      if(directory){u32(0x02014b50);u16(20);}
      else{e.offset=off;u32(0x04034b50);}
      u16(20);u16(0x800);u16(0);u16(0);u16(33);
      u32(e.crc);u32(e.data.length);u32(e.data.length);u16(e.name.length);u16(0);
      if(directory){u16(0);u16(0);u16(0);u32(0);u32(e.offset);}
      put(e.name);if(!directory)put(e.data);
    }
    u32(0x06054b50);u16(0);u16(0);u16(entries.length);u16(entries.length);u32(central);u32(total);u16(0);
    return result;
  }
  globalThis.TintZip=Object.freeze({pack});
})();
