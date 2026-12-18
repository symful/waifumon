import {paintBabelRoom} from './menara-art.js?v=babel2';
import {outside,seasonalGround,seasonalProp,seasonalStreet} from './seasons.js';
import {paintFixtures,emptyPassages} from './passage-terrain.js';
import {bounds,shape,hash} from './terrain.js?v=babel2';
import {paintPrisma} from './prisma.js';
import {drawDocklight,markFurniture,paintLeagueRoads} from './town-art.js';
const pigments={
  0:['#98ce78','#87bf6e','#a9d789'],1:['#303449','#41455a','#55586c'],2:['#98c7d7','#89b7ce','#dcf2ed'],3:['#3f98aa','#388ea6','#a4d8cc'],
  4:['#dcbd86','#cfae7b','#ecd39d'],6:['#5e6471','#444a5a','#cfbc91'],7:['#545e70','#454a60','#b6d4ca'],8:['#75ab61','#518c56','#9ac675'],
  9:['#a47951','#72543d','#cca779'],10:['#52a9ae','#429da7','#a0d6c5'],11:['#6f746c','#5b625e','#a7a38a'],12:['#98bc6d','#88ae62','#cad38c'],
  13:['#a48b59','#7f754d','#acc782'],14:['#74a472','#699865','#96bd82'],15:['#d8c8ab','#bbad96','#eadbc3'],16:['#efdba3','#dac48d','#fff0c0'],
  17:['#a6aeae','#909a9f','#cccebc'],18:['#c48f68','#a9755e','#e3b382'],19:['#596273','#495264','#77869a']
};
function surface(w,h){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;return ctx}
async function image(url){const img=new Image();img.src=url;await img.decode();return img}
export async function resources(data){
  const assets={};
  const urls={town:'/art/forge/landmarks.png',source:'/art/forge/desa.png',houses:'/art/kaldera/houses.png',land:'/art/kaldera/scenery.png',staff:'/art/kaldera/staff.png',trainers:'/art/trainers.png'};
  for(const a of data.areas.filter(a=>a.parent!=null)){const key=a.type==='home'?'home'+a.owner:a.type;if(key!=='terminal'&&key!=='babel')urls[key]='/art/kaldera/'+(key==='lodge'?'home15':key)+'.png'}
  urls.babel='/art/menara/babel.webp';
  urls.babelRooms='/art/menara/interior.webp';
  urls.stairs='/art/menara/tangga.webp';
  urls.guardian='/art/pokemon/metagross.png';
  urls.port='/art/port/fleet.webp';urls.terminalFront='/art/port/terminal-front.webp';urls.furniture='/art/port/terminal-furniture.webp';
  urls.details='/art/kaldera/details.png';
  urls.fallenTree='/art/kaldera/fallen-tree.png';
  urls.civic='/art/kaldera/plaza-buildings.png';
  urls.terrain='/art/kaldera/terrain.png';
  urls.caveMaterials='/art/kaldera/prisma-materials.png';
  urls.relics='/art/kaldera/prisma-relics.png';
  urls.residents='/art/kaldera/residents.png';
  await Promise.all(Object.entries(urls).map(async([key,url])=>{assets[key]=await image(url)}));
  function pixelsOf(sheet){
    const c=surface(sheet.width,sheet.height);
    c.drawImage(sheet,0,0);
    return c.getImageData(0,0,sheet.width,sheet.height).data;
  }
  assets.sprites=pixelsOf(assets.trainers);
  assets.residentSprites=pixelsOf(assets.residents);
  return assets;
}
function paintGround(c,s,assets){
  const {cols,rows,ground,area,id}=s;
  const terrainAt=i=>area.type==='league'&&ground[i]===4?0:ground[i];
  function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const index=y*cols+x,t=terrainAt(index),px=x*8,py=y*8,n=hash(x,y,id),[base,dark,light]=pigments[t];
    const north=y?ground[index-cols]:t,west=x?ground[index-1]:t;
    fill(px,py,8,8,base);
    switch(t){
      case 10: case 3:{
        const shoal=north!==t||west!==t;const a=(n>>>8)%5,b=n%6;
        if(shoal){if(north!==t){fill(px,py,8,2,'#dce5b6');fill(px,py+2,8,1,'#8ec7b0')}if(west!==t)fill(px,py,1,8,'#c9e0bb')}
        else if(n%4===0){fill(px+a,py+b,3,1,light);fill(px+a-1,py+b+1,2,1,'#79c3bc')}
        break;
      }
      case 1: case 11:{
        const cliff=t===11,low=y+1<rows&&ground[index+cols]!==t;
        fill(px,py,8,8,n%6===0?dark:base);fill(px+1+n%2,py+1,4+n%3,2,light);
        fill(px+3,py+3,5,1,dark);if(low){fill(px,py+4,8,3,cliff?'#686758':'#272c40');fill(px+1,py+4,3,1,light);fill(px,py+7,8,1,dark)}
        break;
      }
      case 6: case 7:
        fill(px,py,8,8,dark);for(let i=0;i<4;i++)fill(px+1,py+i*2,6,1,light);break;
      case 9:
        fill(px,py+1,8,1,light);fill(px,py+6,8,2,dark);fill(px+1,py+2,1,1,'#634f42');break;
      case 2:
        fill(px+n%4,py+3,4,1,light);fill(px+3,py+2,2,1,light);fill(px,py+7,8,1,dark);break;
      case 13:
        fill(px,py+4,8,2,dark);fill(px+2,py+2,3,2,'#7d9b53');fill(px+3,py,2,3,'#adc47b');break;
      case 8:
        for(const [ox,oy] of [[0,2],[4,3],[2,6]]){fill(px+ox,py+oy,1,2,dark);fill(px+ox+1,py+oy+1,2,2,dark);fill(px+ox+2,py+oy-1,1,3,light)}break;
      case 15:
        fill(px,py+7,8,1,dark);fill(px+(y%2?2:6),py+1,1,6,dark);break;
      case 4:{
        if(area.type==='plaza'||area.type==='league'){
          fill(px,py+7,8,1,'#c1a378');fill(px+(y%2?2:6),py+1,1,6,'#cfb386');
        }else if(n%3===0){fill(px+n%4,py+3,2,1,dark);fill(px+4,py+5,1,1,light)}
        if(north!==4&&north!==9)fill(px,py,8,1,dark);break;
      }
      default:{
        if(n%4===0){fill(px+n%5,py+3,2,1,dark);fill(px+3+n%3,py+2,1,2,light)}
        if([0,12,14].includes(t)&&n%29===0){fill(px+2,py+4,2,2,'#64915a');fill(px+2,py+2,3,2,id===22?'#b4a0cf':'#f6d899')}
        if(t===18&&n%13===0){fill(px,py+4,4,1,dark);fill(px+3,py+3,1,2,dark);fill(px+4,py+2,2,1,dark)}
        if(t===16&&n%11===0){fill(px+1,py+2,4,1,light);fill(px+4,py+3,3,1,light)}
      }
    }
  }
  // Sample continuous pixel-art material across adjacent cells so paths and shores retain their authored shape.
  const texture={0:0,1:14,2:8,3:9,4:10,8:2,10:9,11:12,12:2,13:15,14:1,15:11,16:4,17:6,18:5,19:7};
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=y*cols+x,t=terrainAt(i);let slot=texture[t];if(slot==null)continue;
    if(t===4&&['plaza','league','market'].includes(area.type))slot=11;
    if(t===12&&area.type==='upland')slot=3;
    if(t===11&&area.type==='badlands')slot=13;
    const px=x*8,py=y*8;
    c.globalAlpha=t===8?.52:t===4?.78:t===10?.76:.85;
    c.drawImage(assets.terrain,(slot%4)*96+(px%96),Math.floor(slot/4)*96+(py%96),8,8,px,py,8,8);
    c.globalAlpha=1;
    if((t===10||t===3)&&y&&ground[i-cols]!==t){fill(px,py,8,1,'#d7e6bb');fill(px+1,py+1,6,1,'#99cdb6')}
    if(t===11&&y+1<rows&&ground[i+cols]!==11){fill(px,py+6,8,2,'#545850');fill(px+1,py+5,6,1,'#9b9a81')}
    if(t===4&&x&&ground[i-1]!==4&&ground[i-1]!==9){fill(px,py+1,1,3,'#b8a275')}
  }
  if(area.type==='league')paintLeagueRoads(c,s);
}
function paintProps(c,s,assets,sky){
  const stamp=surface(1,1);
  s.depth=new Uint16Array(s.width*s.height);
  s.lamps=[];
  for(const p of [...s.props].sort((a,b)=>a[2]-b[2])){
    const [key,idx]=shape(p[0]),[l,t,w,h]=bounds(p);
    stamp.canvas.width=w;stamp.canvas.height=h;stamp.imageSmoothingEnabled=false;
    if(key==='terminalFront'||key==='babel'){
      stamp.imageSmoothingEnabled=key==='babel';
      stamp.drawImage(assets[key],0,0,w,h);
    }
    else if(key==='port'){
      const cell=assets.port.width/2;stamp.drawImage(assets.port,idx%2*cell,Math.floor(idx/2)*cell,cell,cell,0,0,w,h);
      if(p[0]==='stall1'||p[0]==='stall2'){const img=stamp.getImageData(0,0,w,h);for(let i=0;i<img.data.length;i+=4){const [r,g,b]=img.data.subarray(i,i+3);if(r>g*1.4&&r>b*1.4){img.data[i]=p[0]==='stall1'?b:g;img.data[i+1]=p[0]==='stall1'?r:g*.88;img.data[i+2]=p[0]==='stall1'?g:r;}}stamp.putImageData(img,0,0);}
    }else if(key==='shop'){
      const img=assets.source;stamp.drawImage(img,img.width*95/720,img.height*55/480,img.width*122/720,img.height*116/480,0,0,w,h);
    }else if(key==='docklight'){
      drawDocklight(stamp,w,h);
    }else{
      const img=assets[key],columns=key==='civic'?2:4,size=img.width/columns;
      stamp.drawImage(img,idx%columns*size,Math.floor(idx/columns)*size,size,size,0,0,w,h);
    }
    if(p[0]==='giftfront'){
      const x=Math.round(w*.49)-5,y=Math.round(h*.56);
      stamp.fillStyle='#553445';stamp.fillRect(x-2,y-2,14,13);
      stamp.fillStyle='#ffdf9d';stamp.fillRect(x,y+1,10,8);
      stamp.fillStyle='#a64255';stamp.fillRect(x+4,y,2,9);stamp.fillRect(x,y+3,10,2);
      stamp.fillRect(x+1,y-2,3,2);stamp.fillRect(x+6,y-2,3,2);
    }
    if(key==='babel'){
      for(const offset of [-14,14])s.lamps.push({x:l+w/2+offset,y:t+h-21,footY:t+h-1,radius:22});
    }
    if(p[0]==='detail1'||key==='docklight'){
      const pier=key==='docklight';
      s.lamps.push({x:l+w*(pier?.53:.39),y:t+h*(pier?.27:.17),footY:t+h-1,radius:pier?22:34});
    }
    if(sky)seasonalProp(stamp,p,sky);
    c.drawImage(stamp.canvas,l,t);
    const rgba=stamp.getImageData(0,0,w,h).data;
    for(let y=Math.max(0,-t);y<Math.min(h,s.height-t);y++)
      for(let x=Math.max(0,-l);x<Math.min(w,s.width-l);x++)
        if(rgba[(y*w+x)*4+3]>170)s.depth[(t+y)*s.width+l+x]=t+h-3;
  }
}
function markLeagueExit(c,s){
  // These marks belong to the carpet and doorway, so camera zoom and movement carry them with the room.
  const glyphs={
    K:['101','110','100','110','101'],E:['111','100','110','100','111'],
    L:['100','100','100','100','111'],U:['101','101','101','101','111'],
    A:['010','101','111','101','101'],R:['110','101','110','101','101']
  };
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const plaqueX=213,plaqueY=229;
  fill(plaqueX-2,plaqueY-1,27,7,'#17473d');
  [...'KELUAR'].forEach((letter,i)=>glyphs[letter].forEach((row,y)=>{
    for(let x=0;x<3;x++)if(row[x]==='1')fill(plaqueX+i*4+x,plaqueY+y,1,1,'#fff3bc');
  }));
  for(const x of [153,184]){
    for(let i=0;i<4;i++){
      fill(x+i,208+i,2,1,'#e3cb85');
      fill(x+i,214-i,2,1,'#e3cb85');
    }
  }
  for(let i=0;i<4;i++){
    fill(219+i,220+i,2,1,'#fff0b0');
    fill(225-i,220+i,2,1,'#fff0b0');
  }
}
import {paintTerminal,paintQuay} from './port.js?v=dermaga2';
export function paint(s,assets,progress=emptyPassages,climate){
  const c=surface(s.width,s.height),a=s.area;
  if(a.parent!=null){
    c.fillStyle='#202431';c.fillRect(0,0,s.width,s.height);
    if(a.type==='babel')paintBabelRoom(c,s,assets.babelRooms,assets.stairs);
    else if(a.type==='terminal')paintTerminal(c,s,assets.furniture);
    else c.drawImage(assets[a.type==='home'?'home'+a.owner:a.type],0,0,s.width,s.height);
    if(a.type==='hall')markLeagueExit(c,s);
    markFurniture(s);
  }else{
    if(a.type==='cave')paintPrisma(c,s,assets.caveMaterials);
    else paintGround(c,s,assets);
    if(a.type==='dock')paintQuay(c,s);
    const sky=outside(a)?climate:null;
    if(sky)seasonalGround(c,s,sky);
    paintProps(c,s,assets,sky);
    if(sky)seasonalStreet(c,s,sky);
    paintFixtures(c,s,assets,progress);
  }
  return c.getImageData(0,0,s.width,s.height).data;
}

