// Render media locally only when an export is requested. Preview uses native playback.
(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  const maxFrames=32,maxCs=400;
  const pause=()=>new Promise(done=>setTimeout(done,0));
  const bytes=uri=>Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),c=>c.charCodeAt(0));
  const gif=uri=>/^data:image\/gif;/i.test(uri);
  const ordered=items=>{
    const rank=item=>item.cover?0:item.behind?1:2;
    return TintStickers.normalize(items).sort((a,b)=>rank(a)-rank(b));
  };
  function canvas(w,h){
    const node=document.createElement('canvas');
    node.width=Math.max(1,Math.round(w));node.height=Math.max(1,Math.round(h));
    return node;
  }
  async function png(c){
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    if(!blob)throw Error(tr('无法处理图片，请缩小图片后再试','Could not encode the image. Try a smaller image.'));
    return new Uint8Array(await blob.arrayBuffer());
  }
  async function decode(uri){
    if(!TintStickers.isImage(uri)&&!Object.values(TintPalette.art).includes(uri))throw Error(tr('无法识别图片','Unsupported image.'));
    const image=new Image();image.src=uri;
    try{await image.decode();}catch{throw Error(tr('无法解码图片，请检查原文件','Cannot decode the image. Check the original file.'));}
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>32000000)
      throw Error(tr('图片尺寸过大','Image dimensions exceed the limit.'));
    return image;
  }
  function animatedImage(uri){
    if(gif(uri))return true;
    if(!/^data:image\/(?:webp|png);/i.test(uri))return false;
    const start=uri.indexOf(',')+1;
    const header=atob(uri.slice(start,start+128));
    if(header.slice(8,16)==='WEBPVP8X')return !!(header.charCodeAt(20)&2);
    return header.startsWith('\x89PNG')&&header.includes('acTL')&&!header.split('acTL')[0].includes('IDAT');
  }

  // Keep the anchor at the center when the rotated bounds grow. Cover layers
  // ignore position and angle just like the full-canvas media in the studio.
  function painter(item,width,height,motion,stream){
    const text=item.kind==='text';
    const lines=text?item.value.split(/\r?\n/):[];
    const font='700 100px "Segoe UI Emoji","Segoe UI","Microsoft YaHei",sans-serif';
    if(text){
      const meter=canvas(1,1).getContext('2d');meter.font=font;
      width=Math.max(...lines.map(s=>meter.measureText(s).width),10)+24;
      height=lines.length*120+12;
    }
    const angle=item.cover?0:item.angle*Math.PI/180;
    const fx=motion?item.fx:'none';
    const spin=fx==='swing'||fx==='rotate',pulse=fx==='pulse'?1.06:1;
    const float=fx==='float'?height*.06:0;
    const box=(a,b)=>spin?Math.hypot(a,b):(Math.abs(a*Math.cos(angle))+Math.abs(b*Math.sin(angle)))*pulse;
    const w=box(width,height),h=box(height,width)+2*float;
    const limit=stream?(item.cover?480:320):fx!=='none'?230:item.cover?1920:1280;
    const scale=Math.min(limit/Math.max(w,h),text?3:1);
    const c=canvas(w*scale,h*scale),ctx=c.getContext('2d',{willReadFrequently:stream||fx!=='none'});
    function draw(source,phase=0){
      ctx.clearRect(0,0,c.width,c.height);
      ctx.save();ctx.translate(c.width/2,c.height/2-float*scale*Math.cos(phase));
      const zoom=scale*(fx==='pulse'?.98-.08*Math.cos(phase):1);
      ctx.scale(zoom,zoom);
      ctx.rotate(angle+(fx==='rotate'?phase:fx==='swing'?-Math.cos(phase)*Math.PI/20:0));
      ctx.scale(item.flipX?-1:1,item.flipY?-1:1);
      if(!text)ctx.drawImage(source,-width/2,-height/2,width,height);
      else{
        ctx.textBaseline='middle';ctx.textAlign='center';ctx.font=font;ctx.fillStyle=item.ink;
        lines.forEach((s,i)=>ctx.fillText(s,0,120*(i-(lines.length-1)/2)));
      }
      ctx.restore();
    }
    const frames=[],delays=[];
    return {
      layout:{size:Math.min(200,item.size*w/(text?100:width)),aspect:c.width/c.height},
      async still(source){draw(source);return {ext:'png',data:await png(c)};},
      add(source,phase,delay){
        draw(source,phase);
        frames.push(ctx.getImageData(0,0,c.width,c.height).data);
        delays.push(delay);
      },
      finish(){return {ext:'gif',data:TintGif.encode(c.width,c.height,frames,delays)};}
    };
  }

  async function imageFrames(item,painter){
    const type=item.value.slice(5,item.value.indexOf(';')).toLowerCase();
    const unavailable=()=>Error(tr('浏览器无法逐帧读取此动图。请使用支持 ImageDecoder 的浏览器，或关闭动效导出静帧。',
      'Cannot read the animation frames. Use a browser with ImageDecoder support or turn motion off for a still image.'));
    if(typeof ImageDecoder!=='function')throw unavailable();
    let decoder;
    try{
      decoder=new ImageDecoder({type,data:bytes(item.value),preferAnimation:true});
      await decoder.tracks.ready;
      const count=Math.min(maxFrames,decoder.tracks.selectedTrack.frameCount);
      if(!count)throw unavailable();
      let elapsed=0;
      for(let i=0;i<count&&elapsed<maxCs;i++){
        const {image}=await decoder.decode({frameIndex:i});
        try{
          // WebCodecs timestamps are in microseconds, GIF delays are in hundredths.
          const delay=Math.min(maxCs-elapsed,Math.max(2,Math.round((image.duration||100000)/10000)));
          painter.add(image,2*Math.PI*i/count,delay);
          elapsed+=delay;
        }finally{image.close();}
      }
    }catch{throw unavailable();}
    finally{decoder?.close();}
    return painter.finish();
  }

  function waitVideo(video,event,action){
    return new Promise((resolve,reject)=>{
      const done=err=>{
        clearTimeout(timer);
        video.removeEventListener(event,ready);
        video.removeEventListener('error',fail);
        if(err)reject(err);else resolve();
      };
      const ready=()=>done();
      const fail=()=>done(Error(tr('视频解码失败。请改用此浏览器能播放的 MP4 或 WebM。','Video decoding failed. Use an MP4 or WebM playable in this browser.')));
      const timer=setTimeout(()=>done(Error(tr('读取视频帧超时，请缩短视频。','Reading a video frame timed out. Try a shorter clip.'))),10000);
      video.addEventListener(event,ready);
      video.addEventListener('error',fail);
      try{action();}catch{fail();}
    });
  }

  async function videoLayer(item,motion){
    if(!TintStickers.isVideo(item.value))throw Error(tr('无效的视频文件','Invalid video file.'));
    const video=document.createElement('video');
    video.preload='auto';video.muted=true;video.playsInline=true;
    const seek=time=>waitVideo(video,'seeked',()=>{video.currentTime=time;});
    try{
      await waitVideo(video,'loadeddata',()=>{video.src=item.value;});
      const w=video.videoWidth,h=video.videoHeight;
      if(!w||!h||w*h>16777216)throw Error(tr('视频画面尺寸无效或过大','Invalid or excessive video dimensions.'));
      const surface=painter(item,w,h,motion,motion);
      if(!motion)return {...surface.layout,...await surface.still(video)};
      // A WebM from MediaRecorder may omit the duration. A seek to the end
      // asks the browser to find it locally, without playing any audio.
      if(!Number.isFinite(video.duration))await seek(1e9);
      const duration=Math.min(video.duration,maxCs/100);
      if(!Number.isFinite(video.duration)||duration<=0)
        throw Error(tr('无法读取视频时长，请换用有时长信息的视频。','Unknown video duration. Use a clip with duration metadata.'));
      const count=Math.min(maxFrames,Math.max(2,Math.ceil(duration*8)));
      const step=duration*100/count;
      for(let i=0;i<count;i++){
        if(i||video.currentTime>0)await seek(duration*i/count);
        const delay=Math.max(2,Math.round((i+1)*step)-Math.round(i*step));
        surface.add(video,2*Math.PI*i/count,delay);
      }
      return {...surface.layout,...surface.finish()};
    }finally{
      video.removeAttribute('src');video.load();
    }
  }

  async function render(item,motion){
    if(item.kind==='video'&&(motion||!item.poster))return videoLayer(item,motion);
    const image=item.kind==='text'?null:await decode((!motion&&item.poster)||item.value);
    const stream=motion&&image&&animatedImage(item.value);
    const w=image?.naturalWidth,h=image?.naturalHeight;
    if(stream&&gif(item.value)&&!item.flipX&&!item.flipY&&(item.cover||!item.angle)&&item.fx==='none'){
      return {size:item.size,aspect:w/h,ext:'gif',data:bytes(item.value)};
    }
    const surface=painter(item,w,h,motion,stream);
    if(stream)return {...surface.layout,...await imageFrames(item,surface)};
    if(!motion||item.fx==='none')return {...surface.layout,...await surface.still(image)};
    for(let i=0;i<20;i++){
      surface.add(image,Math.PI*i/10,{rotate:80,swing:18,pulse:20,float:30}[item.fx]);
    }
    return {...surface.layout,...surface.finish()};
  }

  async function create({theme,wall,wallPoster,stickers=[],motion=false,viewportAspect}){
    const layers=[];
    let total=0;
    const items=ordered(stickers);
    if(wall)items.unshift({kind:TintStickers.isVideo(wall)?'video':'image',value:wall,poster:wallPoster,
      cover:true,opacity:26,fx:'none',size:100});
    for(const [i,item] of items.entries()){
      const base=wall&&!i?'wall':'layer-'+(wall?i:i+1);
      try{
        const {ext,data,aspect,size}=await render(item,motion);
        // Respect the ZIP writer's budget before duplicating all asset bytes.
        total+=data.byteLength;
        if(total>96*1024*1024)throw Error(tr('素材过大，请减少图层数量或缩小贴纸','Use fewer layers or smaller stickers.'));
        layers.push({name:base+'.'+ext,data,wall:!!item.cover,opacity:item.opacity,x:item.x,y:item.y,aspect,size});
      }catch(error){
        throw Error(base+' · '+error.message);
      }
      await pause();
    }
    const files=TintWez.files(theme,layers,{viewportAspect});
    return {filename:'TintShell-WezTerm.zip',mime:'application/zip',content:TintZip.pack(files)};
  }

  // Layer preview uses native image/video playback and CSS transforms. No
  // frame extraction or GIF encoding on hover, palette edits or scene changes.
  let previous=null,playing=false;
  function preview(items,motion,toast){
    const layer=document.querySelector('#encoded');
    if(items===previous&&motion===playing)return;
    previous=items;playing=motion;
    for(const video of layer.querySelectorAll('video')){
      video.onerror=null;video.pause();video.removeAttribute('src');video.load();
    }
    layer.replaceChildren();
    if(!items?.length)return;
    const effects={float:'floatSticker 3s ease-in-out infinite alternate',swing:'swingSticker 1.8s ease-in-out infinite alternate',
      pulse:'pulseSticker 2s ease-in-out infinite alternate',rotate:'rotateSticker 16s linear infinite'};
    for(const item of ordered(items)){
      const text=item.kind==='text',video=motion&&item.kind==='video';
      const box=document.createElement('div');
      Object.assign(box.style,{position:'absolute',opacity:item.opacity/100},item.cover?{inset:'0'}:{
        width:text?'max-content':item.size+'%',left:item.x+'%',top:item.y+'%',
        transform:'translate(-50%,-50%) rotate('+item.angle+'deg)'});
      const media=document.createElement(text?'span':video?'video':'img');
      Object.assign(media.style,{display:'block',position:'static',transform:'none',width:'100%',
        height:item.cover?'100%':'auto',objectFit:item.cover?'cover':'contain',
        scale:(item.flipX?'-1':'1')+' '+(item.flipY?'-1':'1'),animation:motion&&effects[item.fx]||'none'});
      if(text){
        media.textContent=item.value;
        Object.assign(media.style,{fontSize:item.size+'cqw',color:item.ink,whiteSpace:'pre',fontWeight:'700'});
      }else{
        if(video){
          media.muted=true;media.loop=true;media.playsInline=true;media.autoplay=true;media.poster=item.poster;
          media.onerror=()=>toast(tr('视频预览解码失败','Video preview decoding failed.'));
        }else media.alt='';
        media.src=(!motion&&item.poster)||item.value;
      }
      box.append(media);layer.append(box);
    }
  }
  globalThis.TintLayers=Object.freeze({create,preview});
})();
