import {bounds,hash,playerAt} from './terrain.js?v=pesisir1';
import {stamp,bunting} from './season-art.js';

export const outside=area=>area.parent==null && area.type!=='cave';

export function nearestBank(scene,x,y,canStand){
  let best=Infinity,point=playerAt(scene.spawn);
  for(let i=0;i<scene.tiles.length;i++){
    if(scene.tiles[i]===1||scene.ground[i]===10)continue;
    const [px,py]=playerAt([i%scene.cols,Math.floor(i/scene.cols)]);
    const d=(px-x)**2+(py-y)**2;
    if(d<best&&canStand(px,py)){best=d;point=[px,py];}
  }
  return point;
}
const sea=new Set(['dock','beach','harbor']);
const path=new Set([4,9,15]);
const soil=new Set([0,8,12,13,14,17,18]);
const roofs=/^(?:home|civic|terminal|hall|babel|giftfront|boutique|shop|stall|shrine|canopy|cart)/;
const leafy=/^(?:tree|pine|blossom|banyan|acacia|hedge|palm|crop)/;
const shores=new Set([3,10]);
const ornament={Natal:'wreath',Halloween:'ghost',Hanami:'lantern','Tahun Baru':'bells',Panen:'apple','Festival Laut':'ring'};
const colors={
  Semi:[[255,162,185],[248,198,202],[161,220,113]],
  Panas:[[64,156,71],[56,139,87],[123,184,55]],
  Gugur:[[214,83,39],[230,136,41],[245,183,53]],
  Dingin:[[111,149,167],[66,122,132],[113,166,177]]
};
function dressPlant(image,x,y,w,h,kind,sky){
  const pixels=image.data;
  const palette=colors[sky.season];
  const hue=kind==='pine'?2:hash(x,y,1)%3;
  const snowy=sky.frost;
  const foliage=leafy.test(kind);
  const house=roofs.test(kind);
  if(!foliage&&!house&&!snowy&&!sky.wet)return;
  for(let i=0;i<w;i++){
    let edge=0;
    for(let j=0;j<h;j++){
      const idx=(j*w+i)*4;
      if(pixels[idx+3]<100){edge=j+1;continue;}
      let r=pixels[idx],g=pixels[idx+1],b=pixels[idx+2];
      const light=(r*.26+g*.59+b*.15);
      const green=g>r*.94&&g>b*1.04;
      const n=hash(x+(i>>1),y+(j>>1),21);
      if(foliage&&green&&light>35){
        const tone=palette[hue],shade=.42+light/215;
        const mix=sky.season==='Semi'&&hue<2?.68:sky.season==='Gugur'?.83:.52;
        r+=(tone[0]*shade-r)*mix;g+=(tone[1]*shade-g)*mix;b+=(tone[2]*shade-b)*mix;
      }
      // Snow rests on the alpha silhouette and lit upward-facing roof and leaf clusters.
      if(snowy && j<h*(house?.55:.78) && (j-edge<2+n%3 ||
         (light>100+n%55 && (green||foliage||house)))){
        const value=Math.min(250,144+light*.54+n%14);
        r=value-22;g=value-6;b=value+9;
      }else if(sky.wet){
        r*=.77;g*=.82;b=b*.88+10;
      }
      pixels[idx]=r;pixels[idx+1]=g;pixels[idx+2]=b;
    }
  }
}
export function seasonalProp(ctx,p,sky){
  const [x,y,w,h]=bounds(p);
  const image=ctx.getImageData(0,0,w,h);
  dressPlant(image,x,y,w,h,p[0],sky);
  ctx.putImageData(image,0,0);
  if(!sky.events.length||!roofs.test(p[0])||w<32)return;
  const event=sky.events[hash(x,y,4)%sky.events.length].name;
  bunting(ctx,Math.round(w*.18),Math.round(h*.5),Math.round(w*.64),event);
  if(h>30)stamp(ctx,ornament[event],Math.round(w*.5),Math.floor(h*.49));
}

function terrainTone(type,sky){
  if(shores.has(type))return sky.ice?[151,207,225,.8]:[40,121,155,.12];
  if(type===9)return sky.frost?[208,225,235,.31]:null;
  if(sky.frost){
    if(path.has(type))return [168,181,190,sky.wet?.44:.55];
    if(type===8)return [147,185,198,.62];
    return [225,241,250,sky.wet?.68:.84];
  }
  if(!soil.has(type))return sky.summer?[254,205,120,.11]:null;
  if(sky.season==='Gugur')return [213,145,52,type===18?.12:.51];
  return sky.summer?[100,166,38,.23]:[132,219,101,.25];
}
export function seasonalGround(c,s,sky){
  const {cols,rows,width,height,ground,area,id}=s;
  const ice=sky.winter&&!sea.has(area.type);
  const shades=Array.from({length:21},(_,type)=>terrainTone(type,{...sky,ice:ice&&type===10}));
  const img=c.getImageData(0,0,width,height),pixels=img.data;
  const wet=sky.wet;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,t=ground[(y>>3)*cols+(x>>3)],tone=shades[t];
    if(tone){
      const n=hash(x>>1,y>>1,id);
      const factor=tone[3]+((n%11)-5)*.009;
      const value=sky.frost?((pixels[i+1]-130)*.19):0;
      for(let ch=0;ch<3;ch++)pixels[i+ch]+=(tone[ch]+value-pixels[i+ch])*factor;
    }
    if(wet){
      pixels[i]*=.77;pixels[i+1]*=.82;pixels[i+2]=pixels[i+2]*.9+11;
    }
  }
  c.putImageData(img,0,0);
  const dot=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  for(let row=1;row<rows-1;row++)for(let col=1;col<cols-1;col++){
    const i=row*cols+col,t=ground[i],n=hash(col,row,id+81);
    const x=col*8+n%6,y=row*8+(n>>8&7);
    if(t===10&&ice){
      if(n%9===0){
        for(let d=0;d<4;d++)dot(x+d,y-d,3,1,'#e6fcfe');
        dot(x+5,y-1,2,1,'#edfcff');
      }
      if(n%19===0)for(let d=0;d<7;d++)dot(x+Math.floor(d/2)+(d===4?1:0),y+d,1,1,'#7dacbf');
      if(ground[i-cols]!==t)dot(col*8,row*8,8,2,'#e8f7fe');
      continue;
    }
    if(shores.has(t)||t===11||t===1)continue;
    if(sky.frost){
      if(path.has(t)){
        if(ground[i-cols]!==t||ground[i-1]!==t)dot(col*8,row*8,7,2,'#f3fbff');
        if(n%9===0)dot(x,y,3,1,'#d9ecf3');
      }else{
        if(n%7===0)dot(x,y,2,1,'#ffffff');
        if(n%17===0){dot(x,y,5,1,'#abcbd7');dot(x+1,y-1,3,1,'#fffefa');}
      }
    }else if(soil.has(t)&&n%15===0){
      const bloom={Semi:'blossom',Panas:'sunflower',Gugur:'mushroom'}[sky.season];
      if(n%4===0&&bloom)stamp(c,bloom,x,y);
      else {
        dot(x,y,2,1,sky.season==='Gugur'?'#aa4727':sky.summer?'#fff789':'#fba0ad');
        dot(x+1,y-1,2,1,sky.season==='Gugur'?'#ffb343':'#fff9d9');
      }
    }
    if(!wet||t===9||n%17!==0||ground[i+1]!==t||ground[i-1]!==t)continue;
    const mud=soil.has(t)||t===16;
    const edge=mud?'#79604d95':'#4a5d6c85',water=mud?'#968571':'#728f9d';
    const w=6+n%7;
    dot(x-4,y,w,3,edge);dot(x-2,y-1,w-4,5,edge);
    dot(x-3,y,w-2,2,water);dot(x,y-1,w-6,4,water);
    dot(x-2,y,w-5,1,'#c4dfdfb0');dot(x+2,y+2,2,1,'#bdd7d7aa');
  }
  if(area.type==='league'){
    // Bronze practice circle north of the league crossroads.
    c.save();c.translate(276,181);c.scale(1,.64);
    for(const [r,color] of [[46,'#745236'],[44,'#ecc680'],[41,'#748d94'],[38,'#d6c9a8'],[35,'#ab9678'],[32,'#e7dcb9'],[11,'#ac7244'],[8,'#ffe6a2']]){
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
}
export function seasonalStreet(c,s,sky){
  if(!['plaza','village','market','league','harbor','dock','canal'].includes(s.area.type))return;
  let count=0;
  for(const [kind,col,row,w] of s.props){
    const x=col*8+4,y=row*8+4;
    if(!(roofs.test(kind)||kind==='detail1'||kind==='docklight'))continue;
    if(sky.events.length){
      const event=sky.events[count++%sky.events.length].name;
      const lamp=kind==='detail1'||kind==='docklight';
      const side=hash(col,row,s.id)%2===0?1:-1;
      const ox=x+side*Math.round(w*(lamp?.19:.35));
      if(lamp){
        if(count%3===0)continue;
        stamp(c,ornament[event],ox,y-6);
      }else{
        const scale=w>65&&event==='Natal'&&count%3===1?2:1;
        stamp(c,event,ox,y,scale);
        if(sky.winter&&count%3===2)stamp(c,'snowman',x-side*Math.floor(w*.33),y);
      }
      if(['Natal','Tahun Baru','Hanami','Halloween'].includes(event))s.lamps.push({x:ox,y:y-11,footY:y,radius:lamp?12:18});
    }else if(sky.winter&&count++%3===0)stamp(c,'snowman',x-Math.floor(w*.34),y);
  }
}

// Store footprints in world coordinates so they stay put as the camera follows the player.
export function trail(){
  let marks=[],last=null,left=false;
  return function paint(c,scene,sky,time,cx,cy,x,y){
    if(!sky.wet&&!sky.frost){marks=[];last=null;return;}
    if(last&&(last.area!==scene.id||last.key!==sky.key||Math.hypot(x-last.x,y-last.y)>24)){
      marks=[];last=null;
    }
    const life=sky.frost&&!sky.rain?8500:2400;
    while(marks.length&&time-marks[0].time>life)marks.shift();
    if(!last)last={area:scene.id,key:sky.key,x,y};
    const dx=x-last.x,dy=y-last.y,d=Math.hypot(dx,dy);
    if(d>5){
      const side=left?1.5:-1.5;
      const px=Math.round(last.x+dy/d*side),py=Math.round(last.y-dx/d*side);
      const g=scene.ground[(py>>3)*scene.cols+(px>>3)];
      if(!shores.has(g)&&g!==9&&g!==2)marks.push({x:px,y:py,time,horizontal:Math.abs(dx)>Math.abs(dy),soft:soil.has(g)});
      left=!left;last.x=x;last.y=y;
    }
    c.save();
    for(const m of marks){
      if(Math.hypot(m.x-x,m.y-y)<6)continue;
      const px=Math.round(m.x-cx),py=Math.round(m.y-cy);
      c.globalAlpha=.73*(1-(time-m.time)/life);
      c.fillStyle=sky.frost?'#7794aa':m.soft?'#614834':'#425766';
      c.fillRect(px,py,m.horizontal?3:2,m.horizontal?1:2);
      c.fillStyle=sky.frost?'#fbfdff':'#9bb9ce';
      c.fillRect(px,py+(m.horizontal?1:2),2,1);
    }
    c.restore();
  };
}

function mote(ctx,x,y,kind,t){
  if(kind==='Gugur'){
    ctx.fillStyle=t%2?'#d57530':'#fdbe49';ctx.fillRect(x,y,2,1);ctx.fillRect(x+1,y-1,2,1);
  }else if(kind==='Semi'){
    ctx.fillStyle='#ffd5df';ctx.fillRect(x,y,2,1);ctx.fillStyle='#ec8f9e';ctx.fillRect(x,y+1,1,1);
  }else if(kind==='Panas'){
    ctx.fillStyle='#ffec89';ctx.fillRect(x,y,1,1);
  }
}
export function weatherFrame(c,sky,time,cx,cy,reduce,night=false,scene=null){
  const w=c.canvas.width,h=c.canvas.height;
  const t=reduce?0:time/1000,wind=sky.storm?91:sky.weather==='Angin kencang'?63:10;
  const dark=sky.storm?.30:sky.rain?.15:sky.weather==='Berawan'?.10:0;
  if(dark){c.fillStyle='rgba(28,44,77,'+dark+')';c.fillRect(0,0,w,h);}
  if(sky.weather==='Terik'&&!night){c.fillStyle='#ffe59526';c.fillRect(0,0,w,h);}
  if(sky.weather==='Kabut'||sky.storm||sky.weather==='Berawan'){
    c.fillStyle=sky.weather==='Kabut'?'#dce9e74c':sky.storm?'#9bb1ce19':'#293e6010';
    for(let i=0;i<9;i++){
      const x=((i*117+t*wind*.38-cx*.15+2500)%(w+250))-125;
      const y=(i*69-cy*.13+1300)%(h+50)-20;
      c.beginPath();c.ellipse(x,y,127,28+9*Math.sin(i),.05,0,7);c.fill();
    }
  }
  const hail=sky.weather==='Hujan es',sleet=sky.winter&&sky.rain;
  const drops=sky.storm?245:sky.weather==='Gerimis'?52:sky.rain?137:sky.snow?100:sky.winter?0:sky.summer?(night?15:5):32;
  for(let i=0;i<drops;i++){
    const n=hash(i,4,3),flake=sky.snow||(sleet&&i%2===0);
    const speed=flake?13+n%30:sky.rain?133+n%109:6+n%12;
    const drift=wind*(.75+(i%5)*.1);
    const progress=(t*speed+(n>>>8)%529+3000-cy*.35)%(h+13);
    const x=Math.floor((((n%1811)+t*drift-cx*.35+500+Math.sin(t+i)*3)%(w+8))-4);
    const y=Math.floor(progress)-6;
    if(flake){
      c.fillStyle=i%2?'#fffdf7':'#e2f8ffb0';c.fillRect(x,y,1+i%2,1+i%2);
      if(i%19===0){c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);}
    }else if(sky.rain){
      c.fillStyle=hail?'#efffff':'#c8eeffab';
      const len=hail?1:sky.storm?7:sky.weather==='Gerimis'?2:4;
      for(let j=0;j<len;j++)c.fillRect(x+Math.floor(j*drift/speed),y+j,hail?2:1,hail?2:1);
      const splash=(t*3+i*.353)%1;
      if(scene&&i%3===0&&splash<.35){
        const px=(n%w+cx)|0,py=((n>>>10)%h+cy)|0;
        if(!scene.depth?.[py*scene.width+px]){
          const size=1+Math.floor(splash*10);
          c.fillRect(px-cx-size,py-cy,2,1);c.fillRect(px-cx+size,py-cy,2,1);
        }
      }
    }else mote(c,x,y,sky.season,i);
  }
  if(!reduce && sky.weather==='Badai petir' && t%13<.23){
    c.fillStyle='rgba(241,245,255,'+(.32*(1-t%13/.23))+')';c.fillRect(0,0,w,h);
    let x=Math.floor(w*.7);
    for(let i=0;i<h*.31;i++){
      x+=((hash(i>>2,1,3)%3)-1);
      c.fillStyle='#fbf9ff';c.fillRect(x,i,1,1);
    }
  }
}
