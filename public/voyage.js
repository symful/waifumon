import {arrivalSeconds} from './gangway.js?v=kabin2';
import {canvasOf,defaultLook,fieldSheet,illustration,palettes} from './appearance.js?v=kabin2';
import {arrivalShot} from './port.js?v=kabin2';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b;};
const names={hair:['Kastanye','Hitam','Madu','Pirang','Mawar','Ungu','Toska','Perak'],coat:['Cokelat','Laut','Bata','Lumut','Nila','Plum','Pasir','Krem'],trousers:['Kopi','Dongker','Arang','Zaitun','Tanah','Ungu','Batu','Gading'],scarf:['Hijau daun','Merah','Kunyit','Pirus','Biru','Mawar','Krem','Arang'],skin:['Sawo muda','Terang','Keemasan','Sawo matang','Tembaga','Cokelat tua']};
export function makePassport(identity,motion,submit){
 const root=document.querySelector('#passport');root.hidden=false;root.removeAttribute('inert');
 let name=identity.nickname,look={...defaultLook,...identity.look},raf=0;
 const body=make('article',null,'pass-card'),main=make('div',null,'pass-body');
 root.replaceChildren(body);body.append(main);
 return new Promise(resolve=>{
  function brand(label){return make('small',label,'pass-stamp');}
  function advance(label,fn){const b=button(label,fn);b.className='pass-next';return b;}
  function ask(){
   const f=make('form');const label=make('label','Di Kaldera, kamu ingin dipanggil siapa?');
   const input=make('input');input.name='nickname';input.maxLength=48;input.required=true;input.value=name;label.append(input);
   const next=make('button','Lanjut');next.className='pass-next';f.append(label,next);
   f.onsubmit=e=>{e.preventDefault();name=input.value.trim();if(!name){input.focus();return;}design();};
   main.replaceChildren(brand('MANIFES PENUMPANG'),make('h2','Nama panggilan'),f);input.focus();input.select();
  }
  function design(){
   body.classList.add('customizing');main.replaceChildren();
   const page=make('div',null,'pass-design'),stage=make('section',null,'pass-stage'),side=make('section',null,'pass-options');
   const frame=make('div',null,'pass-art'),paper=canvasOf(1,1),pixel=canvasOf(64,52);
   paper.className='pass-illustration';paper.setAttribute('role','img');paper.setAttribute('aria-label','Ilustrasi karakter');
   pixel.className='pass-pixel';pixel.setAttribute('aria-label','Sprite eksplorasi');pixel.setAttribute('role','img');
   const insignia=make('header',null,'cabin-name');insignia.append(brand('Feri Cakrawala'),make('span','Kabin penumpang'));
   const back=button('Ganti nama',()=>{dispose();body.classList.remove('customizing');ask();});
   const signature=make('div',null,'pass-signature');signature.append(make('h2',name),back);
   const pixelView=make('figure',null,'pixel-view');pixelView.append(pixel,make('figcaption','Sprite eksplorasi'));
   frame.append(paper);stage.append(insignia,frame,signature,pixelView);
   const nav=make('nav',null,'look-tabs'),editor=make('div',null,'look-editor'),status=make('p',null,'pass-error');
   nav.setAttribute('aria-label','Bagian penampilan');status.setAttribute('role','alert');
   const enter=advance('Naik ke kapal',async()=>{
     page.inert=true;
     try{const saved=await submit({op:'embark',nickname:name,look});dispose();root.hidden=true;resolve(saved);}
     catch(e){status.textContent=e.message;page.inert=false;}
   });
   side.append(make('h2','Penampilan'),nav,editor,status,enter);page.append(stage,side);main.append(page);
   let tab='Rambut',alive=true,revision=0,art=null,atlas=null,thumbRevision=0,lastDraw=-100;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)');
   function dispose(){alive=false;cancelAnimationFrame(raf);}
   function group(label){
     const set=make('fieldset');set.append(make('legend',label));editor.append(set);return set;
   }
   function pick(key,value){
     if(look[key]===value)return;
     look[key]=value;sync();refresh();
     if(key==='gender'||key==='hair'||key==='skin'||key==='style'||key==='coat'||key==='scarf')thumbnails();
   }
   function choice(key,label,value,swatch){
     const b=button('',()=>pick(key,value));b.dataset.option=key;b.dataset.value=value;
     b.setAttribute('aria-label',label);b.title=label.split(' · ').at(-1);
     if(swatch){b.className='swatch';b.style.setProperty('--ink',swatch);}
     else{b.className='model-choice';const c=canvasOf(144,146);b.append(c);}
     return b;
   }
   function palette(key,title){
     const set=group(title);const row=make('div',null,'look-colors');set.append(row);
     names[key].forEach((label,i)=>row.append(choice(key,title+' · '+label,i,palettes[key][i])));
   }
   function models(key,title,labels){
     const set=group(title),grid=make('div',null,'look-models');set.append(grid);
     labels.forEach((label,i)=>grid.append(choice(key,title+' · '+label,i)));
   }
   async function thumbnails(){
     const token=++thumbRevision;
     await Promise.all([...editor.querySelectorAll('.model-choice')].map(async b=>{
       const variant={...look,[b.dataset.option]:Number(b.dataset.value)};
       const im=await illustration(variant);
       if(!alive||token!==thumbRevision)return;
       const c=b.firstChild,ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
       const heads=[.49,.5,.45,.50,.48,.58];
       const crop=Math.round(im.height*(b.dataset.option==='style'?.277:.32)),mid=im.width*heads[variant.gender*3+variant.style];
       ctx.drawImage(im,Math.round(mid-crop/2),0,crop,crop,0,5,c.width,c.height);
     })).catch(()=>{if(alive)status.textContent='Pratinjau belum termuat. Pilih kembali untuk mencoba lagi.';});
   }
   function sync(){
     for(const b of nav.children)b.setAttribute('aria-pressed',String(b.textContent===tab));
     for(const b of editor.querySelectorAll('[data-option]'))b.setAttribute('aria-pressed',String(look[b.dataset.option]===Number(b.dataset.value)));
   }
   function show(){
     editor.replaceChildren();
     if(tab==='Rambut'){models('style','Gaya rambut',['Pendek','Belah samping','Diikat']);palette('hair','Warna rambut');}
     if(tab==='Busana'){palette('coat','Jaket');palette('trousers','Celana');palette('scarf','Syal');}
     if(tab==='Sosok'){models('gender','Karakter',['Laki-laki','Perempuan']);palette('skin','Warna kulit');}
     sync();thumbnails();
   }
   for(const label of ['Rambut','Busana','Sosok'])nav.append(button(label,()=>{tab=label;show();}));
   function draw(ts){
     if(!alive)return;
     if(art&&atlas&&ts-lastDraw>=32){
       lastDraw=ts;
       const breath=reduced.matches?0:Math.sin(ts*.0017),sway=reduced.matches?0:Math.sin(ts*.0011+.4);
       const ctx=paper.getContext('2d');ctx.clearRect(0,0,paper.width,paper.height);
       // Warp the upper body in strips; the figure stays grounded at the soles.
       for(let y=0;y<art.height;y+=4){
         const h=Math.min(4,art.height-y),weight=n=>Math.pow(1-n/art.height,1.5);
         const dy=n=>4+n-breath*2.6*weight(n),dx=4+sway*1.9*weight(y);
         ctx.drawImage(art,0,y,art.width,h,dx,dy(y),art.width,dy(y+h)-dy(y)+.25);
       }
       const small=pixel.getContext('2d');small.imageSmoothingEnabled=false;small.clearRect(0,0,64,52);
       const lift=Math.round(breath*.7);small.drawImage(atlas,0,3*32,40,32,8,7-lift,48,39+lift);
     }
     raf=requestAnimationFrame(draw);
   }
   async function refresh(){
     const token=++revision,selection={...look};
     atlas=fieldSheet(motion,selection).canvas;
     try{const im=await illustration(selection);if(!alive||token!==revision)return;
       art=im;paper.width=im.width+8;paper.height=im.height+8;status.textContent='';
     }catch{if(alive&&token===revision)status.textContent='Ilustrasi belum termuat. Coba pilih kembali.';}
   }
   show();refresh();raf=requestAnimationFrame(draw);nav.firstChild.focus({preventScroll:true});
  }

  const intro=advance('Lanjut',ask);
  main.append(brand('FERI CAKRAWALA'),make('h2','Petugas kapal'),make('p','“Sebentar lagi kita tiba di Kaldera. Boleh kulihat nama yang ingin kamu pakai di paspormu?”'),intro);intro.focus();
 });
}
export async function playScene(game,shots,onEnd){
 const cover=make('div',null,'scene-cover'),screen=canvasOf(400,240),caption=make('p',null,'scene-caption');
 cover.append(screen,caption);game.append(cover);
 const hud=[...game.querySelectorAll(':scope > header,:scope > footer,:scope > .touch,:scope > #menu,:scope > #notice')];
 game.classList.add('cinematic');hud.forEach(el=>el.inert=true);
 try{
  for(const shot of shots){
   screen.setAttribute('aria-label',shot.description);
   caption.textContent=shot.dialogue?[shot.dialogue.speaker,shot.dialogue.text].filter(Boolean).join(' · '):'';
   await new Promise(resolve=>{
    let elapsed=0,last=null;
    function frame(ts){
     if(last!==null&&!document.hidden)elapsed+=Math.min(ts-last,100)/1000;last=ts;
     const w=game.clientWidth,h=game.clientHeight,scale=Math.min(240/Math.min(w,h),620/Math.max(w,h));
     const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(screen.width!==cw||screen.height!==ch){screen.width=cw;screen.height=ch;}
     const ctx=screen.getContext('2d');ctx.imageSmoothingEnabled=false;
     shot.draw(ctx,Math.min(1,elapsed/shot.duration));
     if(elapsed>=shot.duration){resolve();return;}requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   });
  }
  await onEnd?.();
 }finally{cover.remove();hud.forEach(el=>el.inert=false);game.classList.remove('cinematic');}
}
export function playArrival(game,scene,hero,land){
 const background=canvasOf(scene.width,scene.height);
 background.getContext('2d').putImageData(new ImageData(scene.pixels,scene.width,scene.height),0,0);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,seconds=reduced?7:arrivalSeconds;
 const shots=[[0,.27,'Feri Cakrawala mendekati tambatan.'],[.27,.56,'Tali ditambatkan dan penumpang turun.'],[.56,1,'Kamu turun dan berjalan ke pelataran dermaga.']]
   .map(([start,end,description])=>({description,duration:(end-start)*seconds,draw:(c,t)=>arrivalShot(c,background,hero,(start+(end-start)*t)*seconds,reduced)}));
 return playScene(game,shots,land);
}
