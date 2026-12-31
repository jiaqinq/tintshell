// Pet images stay in the project. Only a user-initiated download creates files.
(() => {
  'use strict';
  const tr=(zh,en)=>globalThis.TintLang?.en?en:zh;
  const names=['idle','running-right','running-left','waving','jumping','failed','waiting','running','review'];
  const counts=[6,8,8,4,5,8,6,6,6],speed=[0,120,120,140,140,140,150,120,150],end=[0,220,220,280,280,240,260,220,280];
  const $=s=>document.querySelector(s);
  let api;
  const defaults=()=>({name:tr('小星','Nova'),color:'#a08cff',image:null,sheet:false,scale:88,flip:false});
  function clean(raw){
    const hex=/^#[0-9a-f]{6}$/i;
    if(!raw||Object.keys(raw).length!==6||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>32||
      /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(raw.name)||
      typeof raw.color!=='string'||!hex.test(raw.color)||!Number.isInteger(raw.scale)||raw.scale<40||raw.scale>100||
      typeof raw.flip!=='boolean'||typeof raw.sheet!=='boolean'||(raw.sheet&&!raw.image)||
      (raw.image!==null&&(typeof raw.image!=='string'||raw.image.length>8*1024*1024||!/^data:image\/(?:png|jpeg|webp);base64,[\da-z+/]+={0,2}$/i.test(raw.image))))
      throw Error(tr('宠物设置无效','Invalid pet settings'));
    const {name,color,image,sheet,scale,flip}=raw;
    return {name,color,image,sheet,scale,flip};
  }
  async function decode(pet){
    if(!pet.image)return null;
    const img=new Image();img.src=pet.image;await img.decode();
    if(img.naturalWidth*img.naturalHeight>16000000||
       (pet.sheet&&(img.naturalWidth!==1536||img.naturalHeight!==1872)))
      throw Error(tr('图片请小于 1600 万像素。动作表需要 1536 × 1872。','Use up to 16 megapixels or a 1536 × 1872 sprite sheet.'));
    return img;
  }
  function canvas(w=192,h=208){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function pose(ctx,p,img,row,col){
    ctx.save();
    const phase=2*Math.PI*col/counts[row],s=Math.sin(phase),jump=row===4?Math.sin(Math.PI*col/4):0;
    const dir=row===2?-1:1,run=[1,2,7].includes(row);
    if(p.sheet){
      if(p.flip){ctx.translate(192,0);ctx.scale(-1,1);}
      ctx.drawImage(img,col*192,row*208,192,208,0,0,192,208);
      ctx.restore();return;
    }
    ctx.translate(96,113-jump*32+(run?Math.abs(s)*-10:row===5?9:3*s));
    ctx.scale(p.scale/100*(p.flip?-dir:dir),p.scale/100);
    ctx.rotate(row===3?.18*s:row===5?-.22:run?.085*s:row===8?-.08:0);
    if(img){
      const fit=148/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*fit,h=img.naturalHeight*fit;
      ctx.drawImage(img,-w/2,-h/2,w,h);
    }else{
      const dot=(x,y,r,fill)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
      const box=(x,y,w,h,r,fill)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
      const ink='#242345',lift=run?s*7:0;
      box(-45,39+lift,33,26,13,ink);box(12,39-lift,33,26,13,ink);
      dot(-59,14,14,p.color);dot(60,row===3?-15-20*s:14,14,p.color);
      box(-59,-53,118,107,40,ink);box(-55,-49,110,98,36,p.color);
      dot(0,-57,12,ink);dot(0,-57,8,'#ffdb79');
      box(-44,-28,88,56,23,ink);
      for(const x of [-18,18]){
        const blink=(row===0&&col===4)||row===5;
        box(x-5,blink?0:-11,10,blink?3:20,5,'#fff');
        dot(x*1.5,14,4,'#ffc1cd');
      }
    }
    if([3,5,6,8].includes(row)){
      ctx.fillStyle='#fff8de';ctx.strokeStyle='#252341';ctx.lineWidth=4;ctx.font='bold 31px system-ui';
      const symbol=row===5?'!':row===6?'…':row===8?'✓':'✦';
      ctx.strokeText(symbol,42,-55+s*4);ctx.fillText(symbol,42,-55+s*4);
    }
    ctx.restore();
  }
  function bytes(c,type){
    return new Promise((resolve,reject)=>c.toBlob(async b=>{
      if(!b||b.type!==type)return reject(Error(tr('浏览器不支持此图片格式','Image encoding unavailable')));
      try{resolve(new Uint8Array(await b.arrayBuffer()));}catch(e){reject(e);}
    },type,.97));
  }
  async function build(raw){
    const p=clean(raw),img=await decode(p),sheet=canvas(1536,1872),ctx=sheet.getContext('2d'),icon=canvas();
    for(let r=0;r<9;r++)for(let c=0;c<counts[r];c++){
      ctx.save();ctx.translate(c*192,r*208);ctx.beginPath();ctx.rect(0,0,192,208);ctx.clip();pose(ctx,p,img,r,c);ctx.restore();
    }
    icon.getContext('2d').drawImage(sheet,0,0,192,208,0,0,192,208);
    const id='tintshell-'+p.color.slice(1).toLowerCase(),prefix=id+'/';
    const manifest={id,displayName:p.name,description:'TintShell',spritesheetPath:'spritesheet.webp'};
    const files={
      [prefix+'pet.json']:JSON.stringify(manifest,null,2)+'\n',
      [prefix+'spritesheet.webp']:await bytes(sheet,'image/webp'),
      'icon.png':await bytes(icon,'image/png'),
      'README.txt':'Codex · '+id+'\n\n解压后检查文件。仅在支持自定义宠物的目标版本上手动将 '+id+' 文件夹添加到 $CODEX_HOME/pets/ 下，避免覆盖同名目录。在宠物选择器中选择它。其他支持静态图标的软件可单独使用 icon.png。\n\nReview first. On versions supporting custom pets, manually place the '+id+' directory under $CODEX_HOME/pets/ without replacing existing folders, then choose it in the pet picker. For apps supporting image imports, use icon.png.\n'
    };
    return {filename:id+'-pet.zip',mime:'application/zip',content:TintZip.pack(files)};
  }
  let last;
  async function preview(p){
    if(!api||last===p)return;
    last=p;$('#petBadge')?.remove();if(!p)return;
    try{
      const img=await decode(p);if(last!==p)return;
      const c=canvas();c.id='petBadge';c.title=p.name;c.setAttribute('aria-label',p.name);
      pose(c.getContext('2d'),p,img,0,0);$('#canvas').append(c);
    }catch{api.toast(tr('宠物图未能显示','Pet preview unavailable'));}
  }
  function open(){
    const d=document.createElement('dialog');d.id='petStudio';
    let p={...api.get().pet||defaults()},img,job,index=0,version=0,busy=true;
    d.innerHTML='<div class="line"><h2></h2><button class="square close">×</button></div><div class="petStage"></div><div class="petFields"></div><p></p><div class="faceTools"></div><div class="buttons"></div>';
    const q=s=>d.querySelector(s),fields=q('.petFields'),c=canvas(),ctx=c.getContext('2d');
    q('h2').id='petStudioTitle';d.setAttribute('aria-labelledby','petStudioTitle');
    q('h2').textContent=tr('宠物工作台','Pet studio');q('.close').ariaLabel=tr('关闭','Close');q('.close').onclick=()=>d.close();
    q('.petStage').append(c);
    const field=(title,prop,type)=>{
      const line=document.createElement('label'),el=document.createElement(type==='select'?'select':'input');
      el.id=prop;line.textContent=title;line.append(el);if(type!=='select')el.type=type;
      fields.append(line);return el;
    };
    const name=field(tr('宠物名','Name'),'petName','text');name.maxLength=32;name.value=p.name;
    const state=field(tr('动作','Motion'),'petMotion','select');
    names.forEach((n,i)=>state.add(new Option(tr(['待机','右跑','左跑','挥手','跳跃','失败','等待','运行中','检查'][i],n),i)));
    const color=field(tr('机身颜色','Body color'),'petColor','color');color.value=p.color;
    const size=field(tr('图标大小','Icon scale'),'petScale','range');size.min=40;size.max=100;size.value=p.scale;
    const flip=field(tr('水平翻转','Flip'),'petFlip','checkbox');flip.checked=p.flip;
    const play=field(tr('播放','Animate'),'petPlay','checkbox');play.checked=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw(){
      clearTimeout(job);if(busy)return;
      const row=Number(state.value);index%=counts[row];
      ctx.clearRect(0,0,192,208);pose(ctx,p,img,row,index);
      const time=!row?[1680,660,660,840,840,1920][index]:index===counts[row]-1?end[row]:speed[row];
      if(play.checked)job=setTimeout(()=>{index++;draw();},time);
    }
    fields.oninput=()=>{p={...p,name:name.value,color:color.value,scale:+size.value,flip:flip.checked};index=0;draw();};
    async function load(next){
      const v=++version;busy=true;
      try{
        const loaded=await decode(clean(next));
        if(v!==version)return;
        img=loaded;p=next;color.disabled=!!img;size.disabled=p.sheet;
      }catch(e){api.toast(e.message);}
      finally{if(v===version){busy=false;draw();}}
    }
    function button(title,id,fn,main=false){
      const b=document.createElement('button');b.type='button';b.textContent=title;b.id=id;b.className=main?'btn primary':'btn';
      b.onclick=async()=>{if(busy)return;try{b.disabled=true;await fn();}catch(e){api.toast(e.message);}finally{b.disabled=false;}};
      q(main?'.buttons':'.faceTools').append(b);
    }
    for(const sheet of [false,true]){
      const f=document.createElement('input');f.type='file';f.accept='image/png,image/jpeg,image/webp';f.hidden=true;f.id=sheet?'petSheetFile':'petIconFile';
      f.onchange=async()=>{
        const file=f.files[0];f.value='';if(!file)return;
        if(file.size>=6*1024*1024)return api.toast(tr('图片需小于 6 MiB','Use an image under 6 MiB'));
        try{await load({...p,sheet,image:await TintStickers.readURL(file)});}catch(e){api.toast(e.message);}
      };
      d.append(f);button(sheet?tr('导入动作表','Sprite sheet'):tr('导入图片','Upload icon'),sheet?'petSheet':'petUpload',()=>f.click());
    }
    button(tr('内置造型','Built-in'),'petReset',()=>load({...p,image:null,sheet:false}));
    button(tr('作为贴纸插入','Add as sticker'),'petSticker',async()=>{
      const frame=canvas();
      pose(frame.getContext('2d'),p,img,Number(state.value),index%counts[Number(state.value)]);
      const png=await bytes(frame,'image/png');
      d.close();
      await api.insert([new File([png],'pet.png',{type:'image/png'})]);
    });
    button(tr('移除','Remove'),'petRemove',()=>{api.edit({pet:undefined});d.close();});
    button(tr('下载宠物包','Download ZIP'),'petZip',async()=>api.download(await build(p)),true);
    button(tr('保存到作品','Save to project'),'petApply',()=>{api.edit({pet:clean(p)});d.close();},true);
    q('p').textContent=tr('单图自动生成九组动作，也可导入 1536 × 1872 的 8 × 9 动作表。作品保存原图。ZIP 含 Codex 宠物文件和通用 PNG 图标，需目标版本支持。','A single image generates nine motions. Or supply an 8 × 9 sheet at 1536 × 1872. Projects retain your image. ZIP includes Codex pet files and a PNG icon for compatible apps.');
    d.onclose=()=>{version++;clearTimeout(job);if(d.contains($('#toast')))document.body.append($('#toast'));d.remove();};
    document.body.append(d);d.showModal();load(p);
  }
  function mount(context){api=context;$('#petOpen').onclick=open;}
  globalThis.TintPet={mount,preview,clean,build};
})();
