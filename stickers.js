(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  const limit=()=>tr('最多可放置 32 个元素','A project can hold up to 32 stickers.');
  const $=q=>document.querySelector(q);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const types=['image/png','image/jpeg','image/gif','image/webp','image/svg+xml','image/avif'];
  const isImage=s=>typeof s==='string'&&s.length<=12*1024*1024&&/^data:image\/(?:png|webp|gif|jpeg);base64,[a-z0-9+/]+=*$/i.test(s);
  function normalize(raw){
    if(!Array.isArray(raw)||raw.length>32)throw new Error(limit());
    return raw.map(item=>{
      if(!item||!['text','image'].includes(item.kind))throw new Error(tr('无法识别贴纸类型','Unknown sticker type'));
      const num=(key,a,b)=>clamp(Number.isFinite(item[key])?item[key]:a,a,b);
      const text=item.kind==='text';
      if(text?typeof item.value!=='string'||!item.value.trim()||item.value.length>100:!isImage(item.value))throw new Error(tr('无效的贴纸内容','Invalid sticker content'));
      return {kind:text?'text':'image',value:item.value,poster:!text&&isImage(item.poster)?item.poster:null,
        x:num('x',0,100),y:num('y',0,100),angle:num('angle',-180,180),size:num('size',3,80),
        opacity:num('opacity',5,100),behind:!!item.behind,fx:['float','swing','pulse','rotate'].includes(item.fx)?item.fx:'none',
        ink:typeof item.ink==='string'&&/^#[\da-f]{6}$/i.test(item.ink)?item.ink:'#ffffff'};
    });
  }

  // Decode every vector in an isolated image context and store only the rendered pixels.
  async function fileSticker(file){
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
      const value=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);
      });
      return {kind:'image',value,poster:still};
    }finally{URL.revokeObjectURL(url);}
  }
  function mount({write,toast,open}){
    let items=[],selected=-1,drag=null,moving=false;
    const pane=$('#stickersPane'),layer=$('#decals'),canvas=$('#canvas');
    const labels={
      heading:['元素贴纸','Stickers'],addPics:['＋ 导入图片或动图','＋ Add images or GIFs'],
      files:['支持透明图片、SVG、GIF 和动态 WebP。每张不超过 6 MB，可多选。','Add transparent images, SVGs, GIFs, or animated WebP files. Select multiple files up to 6 MB each.'],
      addText:['添加','Add'],layer:['图层','Layer'],ink:['文字色','Text color'],fx:['动态效果','Motion'],
      none:['静止','Still'],float:['漂浮','Float'],swing:['摇摆','Swing'],pulse:['呼吸','Pulse'],rotate:['旋转','Spin'],
      size:['尺寸','Size'],angle:['旋转','Angle'],opacity:['不透明度','Opacity'],x:['水平位置','X position'],y:['垂直位置','Y position'],
      front:['移至最前','Bring to front'],behind:['移至窗后','Behind window'],duplicate:['复制','Duplicate'],deleteSticker:['删除','Delete'],
      tip:['在画布拖动定位，或用方向键微调。动图和动画跟随「动态」开关。使用「作品存取」保留贴纸。','Drag to position or nudge with arrow keys. Motion controls animated images and effects. Save a project to keep stickers.']
    };
    pane.innerHTML='<div class="line"><h2 data-caption="heading"></h2><span id="count"></span></div>'+
      '<button class="btn" id="addPics" data-caption="addPics"></button><input id="pics" type="file" accept="'+types.join(',')+'" multiple hidden>'+
      '<p class="tip" data-caption="files"></p>'+
      '<div class="addText"><input id="noteText" maxlength="50"><button class="btn" id="addText" data-caption="addText"></button></div>'+
      '<div id="emoji">'+['🌙','⭐','🌸','☁️','💻','🪴','🚀','🐾'].map(x=>'<button>'+x+'</button>').join('')+'</div>'+
      '<div id="stickerControls" hidden><label><span data-caption="layer"></span><select id="stickerList"></select></label>'+
      '<label id="textTint"><span data-caption="ink"></span><input type="color" id="decalColor"></label>'+
      '<label><span data-caption="fx"></span><select id="stickerFx">'+['none','float','swing','pulse','rotate'].map(key=>
        '<option value="'+key+'" data-caption="'+key+'"></option>').join('')+'</select></label>'+
      [['size',3,80],['angle',-180,180],['opacity',5,100],['x',0,100],['y',0,100]].map(([key,min,max])=>
        '<label><span data-caption="'+key+'"></span><input type="range" data-sticker="'+key+'" min="'+min+'" max="'+max+'"><output></output></label>').join('')+
      '<div class="layerButtons">'+['front','behind','duplicate','deleteSticker'].map(key=>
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
      $('#textTint').hidden=item.kind!=='text';$('#decalColor').value=item.ink;
      $('#stickerFx').value=item.fx;
      for(const input of pane.querySelectorAll('[data-sticker]')){
        const key=input.dataset.sticker;
        input.value=item[key];input.nextElementSibling.textContent=Math.round(item[key])+(key==='angle'?'°':'%');
      }
    }
    function change(patch,live=false){
      if(!items[selected])return;
      const next=items.slice();next[selected]={...items[selected],...patch};write(next,live);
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
    async function files(raw){
      const requested=Array.from(raw);
      if(requested.length>32-items.length){toast(limit());return;}
      if(requested.reduce((n,f)=>n+f.size,0)>20*1024*1024){toast(tr('请分批导入，每批不超过 20 MB','Import files in batches up to 20 MB each.'));return;}
      const entries=[];
      for(const file of requested){
        try{entries.push(await fileSticker(file));}
        catch(err){toast(err.name==='Error'?err.message:tr('有图片无法解码，请检查文件','Could not decode an image. Check the file and try again.'));}
      }
      add(entries);
    }
    $('#addPics').onclick=()=>$('#pics').click();
    $('#pics').onchange=e=>{files(e.target.files);e.target.value='';};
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
    $('#duplicate').onclick=()=>{const item=items[selected];add([{...item,x:(item.x+6)%100,y:(item.y+8)%100}]);};
    $('#deleteSticker').onclick=()=>{const next=items.filter((_,i)=>i!==selected);selected=Math.min(selected,next.length-1);write(next,false);};
    function reorder(behind){
      const next=items.slice(),[current]=next.splice(selected,1);
      next.push({...current,behind});selected=next.length-1;write(next,false);
    }
    $('#front').onclick=()=>reorder(false);$('#behind').onclick=()=>reorder(true);
    function makeNode(){
      const node=document.createElement('button');node.className='decal';
      node.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();open();
        const index=[...layer.children].indexOf(node);
        select(index);node.focus({preventScroll:true});
        const {width,height}=canvas.getBoundingClientRect();
        drag={index,x:e.clientX,y:e.clientY,width,height,item:items[index],id:e.pointerId};
        node.setPointerCapture(e.pointerId);
      };
      node.onpointermove=e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const {item,x,y,width,height}=drag;
        change({x:clamp(item.x+(e.clientX-x)*100/width,0,100),y:clamp(item.y+(e.clientY-y)*100/height,0,100)},true);
      };
      node.onlostpointercapture=node.onpointercancel=node.onpointerup=e=>{
        if(drag&&e.pointerId===drag.id){drag=null;write(items,false);}
      };
      node.onkeydown=e=>{
        const [x,y]=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[e.key]||[];
        const i=[...layer.children].indexOf(node);
        if(e.key==='Delete'){select(i);$('#deleteSticker').click();return;}
        if(e.key==='Enter'||e.key===' '){open();select(i);return;}
        if(x===undefined)return;
        e.preventDefault();select(i);
        change({x:clamp(items[i].x+x,0,100),y:clamp(items[i].y+y,0,100)});
      };
      layer.append(node);return node;
    }
    function caption(item,i,el){
      const name=item.kind==='text'?item.value.slice(0,16):item.poster?tr('动图','Animation'):tr('图片','Image');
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
      items.forEach((item,i)=>caption(item,i,layer.children[i]));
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
        const image=item.kind==='image';
        if(el.firstElementChild?.tagName!==(image?'IMG':'SPAN'))el.replaceChildren(document.createElement(image?'img':'span'));
        const media=el.firstElementChild;media.draggable=false;media.dataset.fx=enabled?item.fx:'none';
        if(image){const src=(!enabled&&item.poster)||item.value;if(media.getAttribute('src')!==src)media.src=src;media.alt='';}
        else media.textContent=item.value;
      });
      select(Math.min(selected<0?items.length-1:selected,items.length-1));
    }
    relabel();
    return {sync,files,relabel};
  }
  globalThis.TintStickers={mount,normalize,isImage};
})();
