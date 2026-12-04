import {cue} from './game-audio.js';
import {arrivalSeconds} from './gangway.js?v=pesisir1';
import {canvasOf,defaultLook,fieldSheet,picture,seatedIllustration,palettes} from './appearance.js?v=bangku1';
import {arrivalShot} from './port.js?v=pesisir1';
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
   const track=make('div',null,'seat-track'),pixel=canvasOf(23,30);
   track.setAttribute('aria-busy','true');
   const seats=[0,1].map(gender=>{
     const bay=make('div',null,'seat-bay'),frame=make('div',null,'pass-art'),paper=canvasOf(1,1);
     bay.dataset.gender=gender;paper.className='pass-illustration';paper.setAttribute('role','img');
     paper.setAttribute('aria-label','Ilustrasi karakter duduk');frame.append(paper);bay.append(frame);track.append(bay);return paper;
   });
   pixel.className='pass-pixel';pixel.setAttribute('aria-label','Sprite eksplorasi');pixel.setAttribute('role','img');
   const insignia=make('header',null,'cabin-name');insignia.append(brand('Feri Cakrawala'),make('span','Kabin penumpang'));
   const back=button('Ganti nama',()=>{dispose();body.classList.remove('customizing');ask();});
   const signature=make('div',null,'pass-signature');signature.append(make('h2',name),back);
   const pixelView=make('figure',null,'pixel-view');pixelView.append(pixel,make('figcaption','Sprite eksplorasi'));
   stage.append(track,insignia,signature);
   const nav=make('nav',null,'look-tabs'),editor=make('div',null,'look-editor'),status=make('p',null,'pass-error');
   nav.setAttribute('aria-label','Bagian penampilan');status.setAttribute('role','alert');
   const enter=advance('Naik ke kapal',async()=>{
     page.inert=true;
     try{const saved=await submit({op:'embark',nickname:name,look});dispose();root.hidden=true;resolve(saved);}
     catch(e){status.textContent=e.message;page.inert=false;}
   });
   side.append(make('h2','Penampilan'),nav,editor,pixelView,status,enter);page.append(stage,side);main.append(page);
   let tab='Sosok',alive=true,revision=0,atlas=null,thumbRevision=0,lastDraw=-100,displayGender=look.gender;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)');
   // Coordinates are measured on the continuous painting. Feet, bench and neighbors scale together.
   const cabin={width:2279,height:724,floor:645,centers:[597,1829],heights:[412,408]};
   let cameraReady=false,shownStyle=look.style;
   function positionCamera(animate=false){
     const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
     const scale=Math.max(h/672,w/1530),worldWidth=cabin.width*scale,worldHeight=cabin.height*scale;
     const x=Math.max(0,Math.min(worldWidth-w,cabin.centers[displayGender]*scale-w/2));
     const y=Math.max(0,Math.min(worldHeight-h,cabin.floor*scale-h*.91));
     track.style.transitionDuration=animate&&!reduced.matches?'610ms':'0ms';
     track.style.width=worldWidth+'px';track.style.height=worldHeight+'px';
     track.style.transform='translate3d('+(-x)+'px,'+(-y)+'px,0)';
   }
   for(const [i,paper] of seats.entries()){
     const bay=paper.closest('.seat-bay');bay.style.left=(100*cabin.centers[i]/cabin.width)+'%';
     bay.style.bottom=(100*(1-cabin.floor/cabin.height))+'%';
     bay.style.height=(100*cabin.heights[i]/cabin.height)+'%';
   }
   const observer=new ResizeObserver(()=>positionCamera());observer.observe(stage);positionCamera();
   function dispose(){alive=false;observer.disconnect();cancelAnimationFrame(raf);}
   function group(label){
     const set=make('fieldset');set.append(make('legend',label));editor.append(set);return set;
   }
   function pick(key,value){
     if(look[key]===value&&!status.textContent)return;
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
       const im=await seatedIllustration(variant);
       if(!alive||token!==thumbRevision)return;
       const c=b.firstChild,ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
       const heads=[.50,.50,.50,.49,.49,.49];
       const crop=Math.round(im.height*(b.dataset.option==='style'?.31:.35)),mid=im.width*heads[variant.gender*3+variant.style];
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
   for(const label of ['Sosok','Rambut','Busana'])nav.append(button(label,()=>{tab=label;show();}));
   // Eye centers in a 180-unit wide model, registered separately for each hairstyle.
   const eyes=[[[78,47],[100,45]],[[80,47],[102,45]],[[79,52],[99,50]],[[65,78],[101,72]],[[66,77],[99,70]],[[64,82],[98,77]]];
   let artPair=[],blinkState=false;
   function eyelids(closed){
     const g=displayGender,im=artPair[g];if(!im)return;
     const ctx=seats[g].getContext('2d'),scale=im.width/180,rad=g?5.8:3.1;
     for(const [x,y] of eyes[g*3+shownStyle]){
       ctx.save();ctx.scale(scale,scale);ctx.beginPath();ctx.ellipse(x,y,rad,rad*.62,-.1,0,2*Math.PI);ctx.clip();
       if(closed){
         ctx.drawImage(im,(x-rad)*scale,(y+rad*.76)*scale,rad*2*scale,scale,x-rad,y-rad,rad*2,rad*2);
         ctx.strokeStyle='#634a40';ctx.lineWidth=g?.85:.6;ctx.beginPath();ctx.moveTo(x-rad,y-.3);ctx.quadraticCurveTo(x,y+rad*.62,x+rad,y-.6);ctx.stroke();
       }else ctx.drawImage(im,0,0,180,im.height/scale);
       ctx.restore();
     }
   }
   function draw(ts){
     if(!alive)return;
     const beat=ts%12770,closed=!reduced.matches&&[[3260,3400],[7510,7650],[7960,8060],[11950,12080]].some(([a,b])=>beat>a&&beat<b);
     if(artPair.length&&closed!==blinkState){blinkState=closed;eyelids(closed);}
     if(atlas&&ts-lastDraw>=100){
       lastDraw=ts;const small=pixel.getContext('2d');
       small.imageSmoothingEnabled=false;small.clearRect(0,0,23,30);
       // Let the preview turn occasionally so the player can inspect hair and scarf from each side.
       const views=[0,0,3,2,4,1,4,2,3,0],row=reduced.matches?0:views[Math.floor(ts/1400)%views.length];
       small.drawImage(atlas,9,row*32+1,23,30,0,0,23,30);
     }
     raf=requestAnimationFrame(draw);
   }
   async function refresh(){
     const token=++revision,selection={...look};
     atlas=fieldSheet(motion,selection).canvas;
     try{
       const [images]=await Promise.all([
         Promise.all(seats.map((_,gender)=>seatedIllustration({...selection,gender}))),
         picture('/art/port/bench/ferry.webp')
       ]);
       if(!alive||token!==revision)return;
       // Both berths are ready before the camera travels. The opposite seat is one full viewport away.
       artPair=images;shownStyle=selection.style;blinkState=false;
       seats.forEach((paper,g)=>{
         const im=images[g];paper.width=im.width;paper.height=im.height;paper.getContext('2d').drawImage(im,0,0);
         paper.parentElement.parentElement.setAttribute('aria-hidden',String(g!==selection.gender));
       });
       const moved=selection.gender!==displayGender;
       displayGender=selection.gender;stage.dataset.gender=displayGender;
       if(!cameraReady||moved)positionCamera(cameraReady&&moved);
       if(cameraReady&&moved&&!reduced.matches)cue('cabin-pan',{volume:.42,expiry:220});
       cameraReady=true;track.setAttribute('aria-busy','false');status.textContent='';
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
 let lastPose;
 try{
  for(const shot of shots){
   screen.setAttribute('aria-label',shot.description);
   caption.textContent=shot.dialogue?[shot.dialogue.speaker,shot.dialogue.text].filter(Boolean).join(' · '):'';
   await new Promise(resolve=>{
    let elapsed=0,last=null;
    function frame(ts){
     if(last!==null&&!document.hidden)elapsed+=Math.min(ts-last,100)/1000;last=ts;
     const w=game.clientWidth,h=game.clientHeight,scale=Math.min(240/Math.min(w,h),640/Math.max(w,h));
     const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(screen.width!==cw||screen.height!==ch){screen.width=cw;screen.height=ch;}
     const ctx=screen.getContext('2d');ctx.imageSmoothingEnabled=false;
     lastPose=shot.draw(ctx,Math.min(1,elapsed/shot.duration));
     if(elapsed>=shot.duration){resolve();return;}requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   });
  }
  await onEnd?.(lastPose);
  const transition=cover.animate([{opacity:1},{opacity:0}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?30:320,fill:'forwards'});
  await transition.finished;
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
