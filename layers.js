// Export user-selected pixels on explicit request. No remote image sources.
(() => {
  'use strict';
  function canvas(w,h){
    const node=document.createElement('canvas');
    node.width=Math.max(1,Math.round(w));node.height=Math.max(1,Math.round(h));
    return node;
  }
  const png=async c=>{
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    if(!blob)throw Error('无法处理图片，请缩小图片后再试');
    return new Uint8Array(await blob.arrayBuffer());
  };
  async function decode(uri){
    if(!TintStickers.isImage(uri)&&!Object.values(TintPalette.art).includes(uri))throw Error('无法识别图片');
    const image=new Image();image.src=uri;await image.decode();
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>32000000)throw Error('图片尺寸过大');
    return image;
  }
  async function sticker(item,index,motion){
    const image=item.kind!=='text'?await decode(item.poster||item.value):null;
    const title='layer-'+(index+1);
    const common={x:item.x,y:item.y,opacity:item.opacity};
    if(image&&motion&&item.value.startsWith('data:image/gif;')){
      const data=Uint8Array.from(atob(item.value.split(',')[1]),c=>c.charCodeAt(0));
      return {...common,name:title+'.gif',size:item.size,aspect:image.naturalWidth/image.naturalHeight,data};
    }
    const lines=image?[]:item.value.split(/\r?\n/);
    const font='700 100px "Segoe UI Emoji","Segoe UI","Microsoft YaHei",sans-serif';
    const meter=canvas(1,1).getContext('2d');meter.font=font;
    const w=image?image.naturalWidth:Math.max(...lines.map(s=>meter.measureText(s).width),10)+24;
    const h=image?image.naturalHeight:lines.length*120+12;
    const angle=item.angle*Math.PI/180,animated=motion&&item.fx!=='none';
    const spin=animated&&['swing','rotate'].includes(item.fx);
    const pulse=animated&&item.fx==='pulse'?1.06:1;
    const float=animated&&item.fx==='float'?h*.06:0;
    const box=(a,b)=>spin?Math.hypot(w,h):(Math.abs(a*Math.cos(angle))+Math.abs(b*Math.sin(angle)))*pulse;
    const width=box(w,h),height=box(h,w)+2*float;
    const scale=Math.min(animated?230/Math.max(width,height):1280/Math.max(width,height),image?1:3);
    const c=canvas(width*scale,height*scale),ctx=c.getContext('2d',{willReadFrequently:animated});
    function draw(phase){
      ctx.clearRect(0,0,c.width,c.height);
      ctx.save();ctx.translate(c.width/2,c.height/2-float*scale*Math.cos(phase));
      const zoom=scale*(animated&&item.fx==='pulse'?.98-.08*Math.cos(phase):1);
      ctx.scale(zoom,zoom);
      ctx.rotate(angle+(!animated?0:item.fx==='rotate'?phase:item.fx==='swing'?-Math.cos(phase)*Math.PI/20:0));
      ctx.scale(item.flipX?-1:1,item.flipY?-1:1);
      if(image)ctx.drawImage(image,-w/2,-h/2,w,h);
      else{
        ctx.textBaseline='middle';ctx.textAlign='center';ctx.font=font;ctx.fillStyle=item.ink;
        lines.forEach((s,i)=>ctx.fillText(s,0,120*(i-(lines.length-1)/2)));
      }
      ctx.restore();
    }
    const layout={...common,size:Math.min(100,item.size*width/(image?w:100)),aspect:c.width/c.height};
    if(!animated){
      draw(0);
      return {...layout,name:title+'.png',data:await png(c)};
    }
    const frames=Array.from({length:20},(_,i)=>{
      draw(Math.PI*i/10);return ctx.getImageData(0,0,c.width,c.height).data;
    });
    return {...layout,name:title+'.gif',data:TintGif.encode(c.width,c.height,frames,{rotate:80,swing:18,pulse:20,float:30}[item.fx])};
  }
  async function create({theme,wall,stickers=[],motion,viewportAspect}){
    const layers=[];
    if(wall){
      const img=await decode(wall);
      const scale=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight));
      const c=canvas(img.naturalWidth*scale,img.naturalHeight*scale);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      layers.push({name:'wall.png',wall:true,data:await png(c)});
    }
    const items=TintStickers.normalize(stickers).sort((a,b)=>Number(b.behind)-Number(a.behind));
    for(const [i,item] of items.entries()){
      layers.push(await sticker(item,i,motion));
      await new Promise(done=>setTimeout(done,0));
    }
    const files=TintWez.files(theme,layers,{viewportAspect});
    return {filename:'TintShell-WezTerm.zip',mime:'application/zip',content:TintZip.pack(files)};
  }
  // Show the encoded files themselves, so retained GIFs, rotation and WebP
  // fallbacks use the same frames as the downloadable package.
  let previous=null,token=0,playing=false;
  function preview(items,motion,toast){
    const layer=document.querySelector('#encoded');
    if(items===previous&&motion===playing)return;
    previous=items;playing=motion;
    const version=++token;
    for(const img of layer.children)URL.revokeObjectURL(img.src);
    layer.replaceChildren();
    if(!items?.length)return;
    const sorted=[...items].sort((a,b)=>Number(b.behind)-Number(a.behind));
    (async()=>{
      for(const [index,item] of sorted.entries()){
        const image=await sticker(item,index,motion);
        if(token!==version)return;
        const img=new Image();img.alt='';
        img.src=URL.createObjectURL(new Blob([image.data],{type:image.name.endsWith('gif')?'image/gif':'image/png'}));
        Object.assign(img.style,{width:image.size+'%',left:image.x+'%',top:image.y+'%',opacity:image.opacity/100});
        layer.append(img);
      }
    })().catch(e=>{if(token===version)toast(e.message);});
  }
  globalThis.TintLayers=Object.freeze({create,preview});
})();
