(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  const limit=()=>tr('最多可放置 32 个元素','A project can hold up to 32 stickers.');
  const $=q=>document.querySelector(q);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const videoTypes=['video/mp4','video/webm'];
  const types=['image/png','image/jpeg','image/gif','image/webp','image/svg+xml','image/avif',...videoTypes];
  const isVideo=s=>typeof s==='string'&&s.length<=16*1024*1024+64&&/^data:video\/(?:mp4|webm);base64,[a-z0-9+/]+={0,2}$/i.test(s);
  const readURL=file=>new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
  });
  const isImage=s=>typeof s==='string'&&s.length<=12*1024*1024&&/^data:image\/(?:png|webp|gif|jpeg);base64,[a-z0-9+/]+=*$/i.test(s);
  function normalize(raw){
    if(!Array.isArray(raw)||raw.length>32)throw new Error(limit());
    return raw.map(item=>{
      if(!item||!['text','image','video'].includes(item.kind))throw new Error(tr('无法识别元素类型','Unknown media type'));
      const num=(key,a,b)=>clamp(Number.isFinite(item[key])?item[key]:a,a,b);
      const text=item.kind==='text';
      const invalid=item.kind==='video'?(!isVideo(item.value)||!isImage(item.poster)||/^data:image\/gif/i.test(item.poster)):
        text?typeof item.value!=='string'||!item.value.trim()||item.value.length>100:!isImage(item.value);
      if(invalid)throw new Error(tr('无效的元素内容','Invalid media'));
      return {kind:item.kind,value:item.value,poster:!text&&isImage(item.poster)?item.poster:null,
        ...(!text&&item.cover===true?{cover:true}:{}),...(item.flipX===true?{flipX:true}:{}),...(item.flipY===true?{flipY:true}:{}),
        x:num('x',0,100),y:num('y',0,100),angle:num('angle',-180,180),size:num('size',3,200),
        opacity:num('opacity',5,100),behind:!!item.behind,fx:['float','swing','pulse','rotate'].includes(item.fx)?item.fx:'none',
        ink:typeof item.ink==='string'&&/^#[\da-f]{6}$/i.test(item.ink)?item.ink:'#ffffff'};
    });
  }

  async function videoSticker(file){
    if(file.size>12*1024*1024)throw Error(tr('每段视频最多 12 MB','Videos must be 12 MB or smaller.'));
    const video=document.createElement('video'),url=URL.createObjectURL(file);
    let timeout;
    try{
      video.muted=true;video.playsInline=true;video.preload='auto';
      const error=()=>Error(tr('无法播放该视频，请使用浏览器可解码的 MP4 或 WebM','Choose an MP4 or WebM video playable in this browser.'));
      await new Promise((resolve,reject)=>{
        timeout=setTimeout(()=>reject(error()),15000);
        video.onloadeddata=resolve;video.onerror=()=>reject(error());video.src=url;
      });
      const w=video.videoWidth,h=video.videoHeight;
      if(!w||!h||w*h>16777216)throw error();
      const scale=Math.min(1,1280/Math.max(w,h)),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
      canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
      return {kind:'video',value:await readURL(file),poster:canvas.toDataURL('image/jpeg',.9),size:36,x:50,y:50};
    }finally{
      clearTimeout(timeout);video.onloadeddata=video.onerror=null;video.removeAttribute('src');video.load();URL.revokeObjectURL(url);
    }
  }
  // Decode every vector in an isolated image context and store only the rendered pixels.
  async function fileSticker(file){
    if(videoTypes.includes(file.type))return videoSticker(file);
    if(!types.includes(file.type)||file.size>6*1024*1024)throw new Error(tr('请选择 6 MB 以内的 PNG、JPEG、GIF、WebP、AVIF 或 SVG','Choose a PNG, JPEG, GIF, WebP, AVIF, or SVG file up to 6 MB.'));
    const url=URL.createObjectURL(file);
    try {
      const image=new Image();image.src=url;await image.decode();
      const w=image.naturalWidth,h=image.naturalHeight;
      if(!w||!h||w*h>32000000)throw new Error(tr('贴纸尺寸异常或过大','Invalid image dimensions. Choose an image up to 32 megapixels.'));
      const c=document.createElement('canvas');
      const scale=Math.min(1,1080/Math.max(w,h));
      c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
      c.getContext('2d').drawImage(image,0,0,c.width,c.height);
      const still=c.toDataURL('image/png');
      const animated=file.type==='image/gif'||(file.type==='image/webp'&&(await file.slice(0,128).text()).includes('ANIM'));
      if(!animated)return {kind:'image',value:still};
      const value=await readURL(file);
      return {kind:'image',value,poster:still};
    }finally{URL.revokeObjectURL(url);}
  }
  function mount({write,toast,open}){
    let items=[],selected=-1,drag=null,moving=false;
    const pane=$('#stickersPane'),layer=$('#decals'),canvas=$('#canvas');
    const labels={
      heading:['插入元素','Media & stickers'],addPics:['＋ 图片、GIF 或视频','＋ Images, GIFs or video'],
      files:['图片、SVG、GIF、动态 WebP 每张 6 MB。MP4、WebM 每段 12 MB，静音循环。支持多选、拖放和粘贴。','Images, SVG, GIF and animated WebP up to 6 MB each. MP4 or WebM up to 12 MB, muted and looped. Drop or paste files here.'],
      flipX:['水平翻转','Flip horizontal'],flipY:['垂直翻转','Flip vertical'],cover:['铺满作背景','Fill background'],free:['恢复自由位置','Free position'],
      replaceMedia:['替换素材','Replace media'],updateText:['编辑文字','Edit text'],
      raise:['上移一层','Move up'],lower:['下移一层','Move down'],
      addText:['添加','Add'],layer:['图层','Layer'],ink:['文字色','Text color'],fx:['动态效果','Motion'],
      none:['静止','Still'],float:['漂浮','Float'],swing:['摇摆','Swing'],pulse:['呼吸','Pulse'],rotate:['旋转','Spin'],
      size:['尺寸','Size'],angle:['旋转','Angle'],opacity:['不透明度','Opacity'],x:['水平位置','X position'],y:['垂直位置','Y position'],
      front:['移至最前','Bring to front'],behind:['移至窗后','Behind window'],duplicate:['复制','Duplicate'],deleteSticker:['删除','Delete'],
      tip:['拖动元素定位，拖角点等比缩放，拖顶部圆点旋转。方向键微调，Delete 删除。使用「作品存取」保存全部图层，视频会包含原音轨。','Drag to move. Drag corners to resize or the top handle to rotate. Nudge with arrows. Delete removes a layer. Project files include original video audio.']
    };
    pane.innerHTML='<div class="line"><h2 data-caption="heading"></h2><span id="count"></span></div>'+
      '<button class="btn" id="addPics" data-caption="addPics"></button><input id="pics" type="file" accept="'+types.join(',')+'" multiple hidden>'+
      '<p class="tip" data-caption="files"></p>'+
      '<div class="addText"><input id="noteText" maxlength="50"><button class="btn" id="addText" data-caption="addText"></button></div>'+
      '<div id="emoji">'+['🌙','⭐','🌸','☁️','💻','🪴','🚀','🐾'].map(x=>'<button>'+x+'</button>').join('')+'</div>'+
      '<div id="stickerControls" hidden><label><span data-caption="layer"></span><select id="stickerList"></select></label>'+
      '<button id="replaceMedia" class="btn" data-caption="replaceMedia"></button><input id="replacement" type="file" accept="'+types.join(',')+'" hidden>'+
      '<label id="textTint"><span data-caption="ink"></span><input type="color" id="decalColor"></label>'+
      '<label><span data-caption="fx"></span><select id="stickerFx">'+['none','float','swing','pulse','rotate'].map(key=>
        '<option value="'+key+'" data-caption="'+key+'"></option>').join('')+'</select></label>'+
      [['size',3,200],['angle',-180,180],['opacity',5,100],['x',0,100],['y',0,100]].map(([key,min,max])=>
        '<label><span data-caption="'+key+'"></span><input type="range" data-sticker="'+key+'" min="'+min+'" max="'+max+'"><output></output></label>').join('')+
      '<div class="layerButtons">'+['cover','flipX','flipY','raise','lower','front','behind','duplicate','deleteSticker'].map(key=>
        '<button id="'+key+'" data-caption="'+key+'"></button>').join('')+'</div></div>'+
      '<p class="tip" data-caption="tip"></p>';
    const list=$('#stickerList'),controls=$('#stickerControls');
    function select(index){
      selected=index;
      for(const [i,node] of [...layer.children].entries())node.classList.toggle('active',i===index);
      const item=items[index];
      controls.hidden=!item;
      if(!item)return;
      list.value=String(index);
      $('#replaceMedia').textContent=tr(...labels[item.kind==='text'?'updateText':'replaceMedia']);
      $('#textTint').hidden=item.kind!=='text';$('#decalColor').value=item.ink;
      $('#cover').hidden=item.kind==='text';
      $('#cover').textContent=tr(...labels[item.cover?'free':'cover']);
      for(const id of ['flipX','flipY','cover'])$('#'+id).setAttribute('aria-pressed',!!item[id]);
      $('#raise').disabled=selected===items.length-1;
      $('#lower').disabled=selected===0;
      $('#stickerFx').value=item.fx;
      for(const input of pane.querySelectorAll('[data-sticker]')){
        const key=input.dataset.sticker;
        input.disabled=!!item.cover&&key!=='opacity';
        input.value=item[key];input.nextElementSibling.textContent=Math.round(item[key])+(key==='angle'?'°':'%');
      }
    }
    function change(patch,live=false){
      if(!items[selected])return;
      const next=items.slice();next[selected]={...items[selected],...patch};
      for(const key of ['cover','flipX','flipY'])if(!next[selected][key])delete next[selected][key];
      write(next,live);
    }
    function add(entries) {
      if(!entries.length)return;
      const next=items.slice();
      for(const entry of entries){
        const pos=next.length;
        next.push({x:pos%2===0?85:14,y:pos%4<2?18:79,size:entry.kind==='text'?12:20,
          angle:0,opacity:100,fx:'none',behind:false,ink:'#ffffff',...entry});
      }
      if(next.length>32){toast(limit());return;}
      if(next.reduce((n,e)=>n+e.value.length+(e.poster?.length||0),0)>24*1024*1024){toast(tr('图层过大，请缩小图片或减少动图','Layers are too large. Use smaller images or fewer animations.'));return;}
      selected=next.length-1;
      write(normalize(next),false);
    }
    async function files(raw,cover=false){
      const requested=Array.from(raw);
      if(requested.length>32-items.length){toast(limit());return;}
      if(requested.reduce((n,f)=>n+f.size,0)>20*1024*1024){toast(tr('请分批导入，每批不超过 20 MB','Import files in batches up to 20 MB each.'));return;}
      const entries=[];
      for(const file of requested){
        try{entries.push(await fileSticker(file));}
        catch(err){toast(err.name==='Error'?err.message:tr('有图片无法解码，请检查文件','Could not decode an image. Check the file and try again.'));}
      }
      if(entries.length){open();add(cover?entries.map(item=>({...item,cover:true,behind:true})):entries);}
    }
    $('#addPics').onclick=()=>$('#pics').click();
    $('#pics').onchange=e=>{files(e.target.files);e.target.value='';};
    $('#replaceMedia').onclick=()=>{
      const item=items[selected];
      if(item.kind!=='text'){$('#replacement').click();return;}
      const value=window.prompt(tr('编辑文字','Edit text'),item.value)?.trim();
      if(!value||value===item.value)return;
      if(value.length>100){toast(tr('文字最多 100 个字符','Use up to 100 characters.'));return;}
      change({value});
    };
    $('#replacement').onchange=async e=>{
      const file=e.target.files[0],item=items[selected];e.target.value='';
      if(!file)return;
      try{
        const media=await fileSticker(file);
        if(items[selected]!==item)return;
        const bytes=items.reduce((n,i)=>n+(i===item?0:i.value.length+(i.poster?.length||0)),0);
        if(bytes+media.value.length+(media.poster?.length||0)>24*1024*1024)throw Error(tr('图层过大，请先减小素材','Reduce the size of the media first.'));
        change({kind:media.kind,value:media.value,poster:media.poster||null});
      }catch(err){toast(err.name==='Error'?err.message:tr('素材无法解码','Cannot decode this file.'));}
    };
    document.addEventListener('paste',event=>{
      if(document.querySelector('dialog[open]')||event.target.closest('input,textarea,[contenteditable]'))return;
      const media=Array.from(event.clipboardData?.files||[]).filter(file=>types.includes(file.type));
      if(media.length){event.preventDefault();files(media);}
    });
    const input=$('#noteText');
    $('#addText').onclick=()=>{
      if(!input.value.trim()){toast(tr('先填写文字或表情','Enter text or an emoji first.'));input.focus();return;}
      const value=input.value.trim();add([{kind:'text',value,size:value.length>3?6:12}]);input.value='';
    };
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#addText').click();};
    $('#emoji').onclick=e=>{if(e.target.tagName==='BUTTON')add([{kind:'text',value:e.target.textContent}]);};
    list.onchange=()=>select(+list.value);
    $('#stickerFx').onchange=e=>change({fx:e.target.value});
    $('#decalColor').oninput=e=>change({ink:e.target.value},true);
    $('#decalColor').onchange=e=>change({ink:e.target.value});
    for(const slider of pane.querySelectorAll('[data-sticker]')){
      slider.oninput=()=>change({[slider.dataset.sticker]:+slider.value},true);
      slider.onchange=()=>change({[slider.dataset.sticker]:+slider.value});
    }
    $('#duplicate').onclick=()=>{const item=items[selected];add([{...item,cover:false,x:(item.x+6)%100,y:(item.y+8)%100}]);};
    $('#deleteSticker').onclick=()=>{const next=items.filter((_,i)=>i!==selected);selected=Math.min(selected,next.length-1);write(next,false);};
    function reorder(behind){
      const next=items.slice(),[current]=next.splice(selected,1);
      next.push({...current,behind});selected=next.length-1;
      if(!behind)delete next[selected].cover;
      write(next,false);
    }
    $('#front').onclick=()=>reorder(false);$('#behind').onclick=()=>reorder(true);
    for(const id of ['flipX','flipY'])$('#'+id).onclick=()=>change({[id]:!items[selected][id]});
    $('#cover').onclick=()=>{
      const cover=!items[selected].cover;
      if(cover&&$('#wall').getAttribute('aria-pressed')==='false')$('#wall').click();
      change({cover,behind:cover});
    };
    function moveLayer(by){
      const to=selected+by,next=items.slice();
      if(!next[to])return;
      [next[to],next[selected]]=[next[selected],next[to]];selected=to;write(next,false);
    }
    $('#raise').onclick=()=>moveLayer(1);$('#lower').onclick=()=>moveLayer(-1);
    function makeNode(){
      const node=document.createElement('button');node.className='decal';
      node.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();open();
        const index=[...layer.children].indexOf(node);
        select(index);node.focus({preventScroll:true});
        if(items[index].cover)return;
        const {width,height}=canvas.getBoundingClientRect(),rect=node.getBoundingClientRect();
        const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
        drag={index,x:e.clientX,y:e.clientY,width,height,cx,cy,item:items[index],id:e.pointerId,mode:e.target.dataset.handle};
        node.setPointerCapture(e.pointerId);
      };
      node.onpointermove=e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const {item,x,y,width,height,mode,cx,cy}=drag;
        if(mode==='turn'){
          const delta=Math.atan2(e.clientY-cy,e.clientX-cx)-Math.atan2(y-cy,x-cx);
          const angle=item.angle+delta*180/Math.PI,step=e.shiftKey?15:1;
          change({angle:(Math.round(angle/step)*step+540)%360-180},true);
        }else if(mode){
          const scale=Math.hypot(e.clientX-cx,e.clientY-cy)/Math.max(1,Math.hypot(x-cx,y-cy));
          change({size:clamp(Math.round(item.size*scale*10)/10,3,200)},true);
        }else change({x:clamp(item.x+(e.clientX-x)*100/width,0,100),y:clamp(item.y+(e.clientY-y)*100/height,0,100)},true);
      };
      node.onlostpointercapture=node.onpointercancel=node.onpointerup=e=>{
        if(drag&&e.pointerId===drag.id){drag=null;write(items,false);}
      };
      node.onkeydown=e=>{
        const [x,y]=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key]||[];
        const i=[...layer.children].indexOf(node);
        if(e.key==='Delete'){select(i);$('#deleteSticker').click();return;}
        if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();select(i);$('#duplicate').click();return;}
        if(e.key==='Enter'||e.key===' '){open();select(i);return;}
        if(x===undefined)return;
        e.preventDefault();select(i);
        change({x:clamp(items[i].x+x,0,100),y:clamp(items[i].y+y,0,100)});
      };
      layer.append(node);return node;
    }
    function caption(item,i,el){
      const name=item.kind==='text'?item.value.slice(0,16):item.kind==='video'?tr('视频','Video'):item.poster?tr('动图','Animation'):tr('图片','Image');
      const label=(i+1)+' · '+name+(item.behind?tr('（窗后）',' (behind)'):'');
      if(!list.options[i])list.add(new Option(label,String(i)));
      if(list.options[i].text!==label)list.options[i].text=label;
      el.setAttribute('aria-label',tr('贴纸 ','Sticker ')+label);
    }
    function relabel(){
      // Reuse all controls to keep draft text, selected layer, and animation state intact.
      for(const node of pane.querySelectorAll('[data-caption]')){
        node.textContent=tr(...labels[node.dataset.caption]);
      }
      input.setAttribute('aria-label',tr('贴纸文字','Sticker text'));
      input.placeholder=tr('文字或表情','Text or emoji');
      $('#pics').setAttribute('aria-label',tr('插入图片、动图或视频','Insert media'));
      $('#replacement').setAttribute('aria-label',tr('替换素材','Replace media'));
      items.forEach((item,i)=>caption(item,i,layer.children[i]));
      if(items[selected])select(selected);
    }
    function sync(next,enabled){
      if(items===next&&moving===enabled)return;
      moving=enabled;items=next;
      $('#count').textContent=items.length+' / 32';
      while(layer.children.length>items.length)layer.lastElementChild.remove();
      if(list.options.length!==items.length)list.replaceChildren();
      items.forEach((item,i)=>{
        const el=layer.children[i]||makeNode();
        caption(item,i,el);
        el.style.cssText='left:'+item.x+'%;top:'+item.y+'%;transform:translate(-50%,-50%) rotate('+item.angle+'deg);opacity:'+item.opacity/100+';z-index:'+(item.behind?0:3)+';--size:'+item.size+'cqw;color:'+item.ink;
        const tag=item.kind==='text'?'span':item.kind==='video'&&enabled?'video':'img';
        el.classList.toggle('cover',!!item.cover);
        if(el.firstElementChild?.localName!==tag){
          el.querySelector('video')?.pause();
          el.replaceChildren(document.createElement(tag));
          for(const handle of ['nw','ne','sw','se','turn']){
            const grip=document.createElement('i');grip.dataset.handle=handle;grip.setAttribute('aria-hidden','true');el.append(grip);
          }
        }
        const media=el.firstElementChild;media.draggable=false;media.dataset.fx=enabled?item.fx:'none';
        media.style.scale=(item.flipX?'-1':'1')+' '+(item.flipY?'-1':'1');
        if(tag==='video'){
          if(media.getAttribute('src')!==item.value){
            media.muted=true;media.defaultMuted=true;media.loop=true;media.playsInline=true;media.autoplay=true;
            media.poster=item.poster;media.src=item.value;
            media.onerror=()=>{media.hidden=true;toast(tr('此浏览器无法播放视频','Video cannot play in this browser.'));};
            media.play().catch(()=>{if(media.isConnected&&!media.error)toast(tr('请重新开启动效播放视频','Toggle Motion to start playback.'));});
          }
        }
        else if(tag==='img'){const src=(!enabled&&item.poster)||item.value;if(media.getAttribute('src')!==src)media.src=src;media.alt='';}
        else media.textContent=item.value;
      });
      select(Math.min(selected<0?items.length-1:selected,items.length-1));
    }
    relabel();
    return {sync,files,relabel};
  }
  globalThis.TintStickers={mount,normalize,isImage,isVideo,readURL};
})();
