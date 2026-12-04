import {canvasOf,defaultLook,fieldSheet,illustration,palettes} from './appearance.js';
import {arrivalShot} from './port.js';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b;};
const names={hair:['Kastanye','Hitam','Madu','Pirang','Mawar','Ungu','Toska','Perak'],coat:['Cokelat','Laut','Bata','Lumut','Nila','Plum','Pasir','Krem'],trousers:['Kopi','Dongker','Arang','Zaitun','Tanah','Ungu','Batu','Gading'],scarf:['Hijau daun','Merah','Kunyit','Pirus','Biru','Mawar','Krem','Arang'],skin:['Sawo muda','Terang','Keemasan','Sawo matang','Tembaga','Cokelat tua']};
export function makePassport(identity,motion,submit){
 const root=document.querySelector('#passport');root.hidden=false;root.removeAttribute('inert');
 let name=identity.nickname,look={...defaultLook,...identity.look},seq=0,raf=0;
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
   cancelAnimationFrame(raf);main.replaceChildren();body.classList.add('customizing');
   const page=make('div',null,'pass-design'),sheet=make('div',null,'pass-figure'),side=make('div',null,'pass-options');
   const title=make('h2',name),frame=make('div',null,'pass-art'),pixel=canvasOf(40,32);pixel.className='pass-pixel';
   pixel.setAttribute('aria-label','Sprite berjalan');frame.append(pixel);sheet.append(brand('PASPOR KEPULAUAN KALDERA'),title,frame);
   const controls=[];
   const status=make('p',null,'pass-error');status.setAttribute('role','alert');
   function option(key,label,values,swatches){
    const group=make('fieldset'),legend=make('legend',label);group.append(legend);
    values.forEach((text,i)=>{const b=button(text,()=>{look[key]=i;refresh();});b.setAttribute('aria-label',label+' · '+text);
      if(swatches){b.className='swatch';b.style.setProperty('--ink',swatches[i]);b.title=text;}
      group.append(b);controls.push([b,key,i]);});side.append(group);
   }
   option('gender','Karakter',['Laki-laki','Perempuan']);option('style','Gaya rambut',['Pendek','Belah samping','Diikat']);
   for(const [key,label] of Object.entries({hair:'Rambut',coat:'Jaket',trousers:'Celana',scarf:'Syal',skin:'Kulit'}))option(key,label,names[key],palettes[key]);
   const enter=advance('Naik ke kapal',async()=>{
    side.inert=true;
    try{const saved=await submit({op:'embark',nickname:name,look});cancelAnimationFrame(raf);seq++;root.hidden=true;resolve(saved);}
    catch(e){status.textContent=e.message;side.inert=false;}
   });
   const back=button('Ganti nama',()=>{cancelAnimationFrame(raf);seq++;body.classList.remove('customizing');ask();});
   side.append(status,make('div',null,'pass-actions'));side.lastChild.append(back,enter);page.append(sheet,side);main.append(page);
   let atlas;
   const updateFrame=ts=>{const c=pixel.getContext('2d');c.clearRect(0,0,40,32);const row=[0,3,2,4,1][Math.floor(ts/1450)%5];c.drawImage(atlas,(1+Math.floor(ts/160)%4)*40,row*32,40,32,0,0,40,32);raf=requestAnimationFrame(updateFrame);};
   async function refresh(){
    const revision=++seq;for(const [b,k,i] of controls)b.setAttribute('aria-pressed',String(look[k]===i));
    atlas=fieldSheet(motion,look).canvas;
    try{const art=await illustration({...look});if(revision!==seq)return;art.setAttribute('aria-label','Ilustrasi karakter');frame.querySelector('.pass-illustration')?.remove();art.className='pass-illustration';frame.prepend(art);}catch{status.textContent='Ilustrasi belum termuat. Pilih lagi untuk memuat ulang.';}
   }
   refresh();raf=requestAnimationFrame(updateFrame);enter.focus();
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
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,seconds=reduced?4:10;
 const shots=[[0,.44,'Feri Cakrawala mendekati tambatan.'],[.44,.60,'Tali ditambatkan dan penumpang turun.'],[.60,1,'Kamu turun dan berjalan ke pelataran dermaga.']]
   .map(([start,end,description])=>({description,duration:(end-start)*seconds,draw:(c,t)=>arrivalShot(c,background,hero,(start+(end-start)*t)*seconds,reduced)}));
 return playScene(game,shots,land);
}
