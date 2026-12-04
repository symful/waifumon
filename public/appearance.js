const colors={
 hair:['#814b39','#39313a','#c28a50','#e0cba6','#ad5b67','#806496','#4e7f83','#b9b8b0'],
 coat:['#75503d','#3e7980','#a74e45','#63744a','#55688d','#97678a','#b69760','#e5ddbe'],
 trousers:['#54463d','#34465d','#494950','#617457','#8b685a','#666482','#867c69','#b3aa96'],
 scarf:['#566b42','#a24544','#d5a342','#43888b','#6379a5','#a56a89','#e3d6b8','#4c4747'],
 skin:['#ebba97','#f7d3b4','#dca67c','#c38c65','#a77352','#84573e']
};
export const palettes=colors;
const baseRGB=Object.fromEntries(Object.entries(colors).map(([k,a])=>[k,a.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)))]));
export const defaultLook={gender:0,style:0,hair:0,coat:0,trousers:0,scarf:0,skin:0};
export const original=look=>Object.keys(defaultLook).every(k=>look[k]===0);
export const canvasOf=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const loaded=new Map();
export function picture(src){
 if(!loaded.has(src)){const im=new Image();im.src=src;loaded.set(src,im.decode().then(()=>im).catch(e=>{loaded.delete(src);throw e;}));}
 return loaded.get(src);
}
function dye(data,i,category,look,source){
 const target=baseRGB[category][look[category]],norm=(a)=>.30*a[0]+.56*a[1]+.14*a[2];
 const lum=.30*data[i]+.56*data[i+1]+.14*data[i+2],ratio=Math.min(1.9,lum/(norm(source)||1));
 for(let j=0;j<3;j++)data[i+j]=Math.min(255,target[j]*ratio);
}
function pixelMaterial(r,g,b,y){
 if(r>g*1.13&&g>b*1.07&&r>132&&g>85&&y<26)return 'skin';
 if(y<14)return 'hair';
 if(g>r*.96&&g>b*1.18&&y<23)return 'scarf';
 if(y<23)return 'coat';
 if(y<29)return 'trousers';
}
// Every field facing and every running, walking and action frame receives the same wardrobe.
export function fieldSheet(sheet,look,legacy=false){
 const w=legacy?440:680,h=legacy?128:160;
 const c=canvasOf(w,h),ctx=c.getContext('2d'),im=ctx.createImageData(w,h);
 im.data.set(sheet.subarray(15*w*h*4,16*w*h*4));
 const d=im.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4;if(!d[i+3])continue;
   const k=pixelMaterial(d[i],d[i+1],d[i+2],y%32);
   if(k&&look[k])dye(d,i,k,look,baseRGB[k][0]);
 }
 if(look.style||look.gender){
  const source=d.slice(),hair=baseRGB.hair[look.hair];
  for(let row=0;row<h;row+=32)for(let col=0;col<w;col+=40){
   // Find each moving head inside its own frame, including the attack and run poses.
   let left=40,right=-1,top=32;
   for(let y=0;y<15;y++)for(let x=0;x<40;x++){
    const i=((row+y)*w+col+x)*4;if(source[i+3]>165&&pixelMaterial(source[i],source[i+1],source[i+2],y)==='hair'){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);}
   }
   if(right-left<4)continue;
   const side=(legacy?row===96:false)?-1:1,anchor=side>0?right-2:left+2;
   const length=look.style===2?12:look.style===1?7:4;
   for(let n=0;n<length;n++){
    const bx=anchor+side*Math.round(look.style===2?2*Math.sin(n/5):0),by=top+6+n;
    const breadth=n>length-3?2:look.style===2?5:3;
    for(let k=0;k<breadth;k++){
     const px=bx+side*k;if(px<0||px>39||by>=32)continue;
     const j=((row+by)*w+col+px)*4,v=k===breadth-1||n===length-1?.42:k===1?1.08:.79;
     for(let q=0;q<3;q++)d[j+q]=hair[q]*v;d[j+3]=255;
    }
   }
  }
 }
 ctx.putImageData(im,0,0);return {canvas:c,bytes:d};
}
export async function illustration(look){
 const img=await picture('/art/port/look-'+(3*look.gender+look.style)+'.webp');
 const ratio=1,c=canvasOf(Math.round(img.width*ratio),Math.round(img.height*ratio)),ctx=c.getContext('2d');
 ctx.drawImage(img,0,0,c.width,c.height);
 const im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
 const ref={hair:[140,76,40],coat:[53,99,101],trousers:[64,65,78],skin:[236,184,142],scarf:[212,152,52]};
 for(let i=0;i<d.length;i+=4){
   if(d[i+3]<16)continue;
   const r=d[i],g=d[i+1],b=d[i+2],y=Math.floor(i/4/c.width)/c.height;
   let k;
   if(g>r*1.09&&b>r*1.05)k='coat';
   else if(y>.38&&y<.86&&b>=r*.94&&b>=g*.97)k='trousers';
   else if(y>.16&&y<.365&&r>g*1.1&&g>b*1.55)k='scarf';
   else if(y<.34&&r>g*1.23&&g>b*1.1&&r<177)k='hair';
   else if((y<.19||y>.36&&y<.58)&&r>g*1.08&&g>b*1.08&&r>138)k='skin';
   if(k)dye(d,i,k,look,ref[k]);
 }
 ctx.putImageData(im,0,0);return c;
}


export async function dialogueBust(look){
 const full=await illustration(look);
 // Preserve the full width of the shoulders and anchor the crop just below the belt.
 const c=canvasOf(full.width,Math.round(full.height*.50));c.getContext('2d').drawImage(full,0,0);return c;
}
const seatedCache=new Map();
export async function seatedIllustration(look){
 const id=3*look.gender+look.style,key=[id,look.hair,look.coat,look.trousers,look.scarf,look.skin].join('/');
 if(seatedCache.has(key))return seatedCache.get(key);
 const source=await picture('/art/port/seat-'+id+'.webp');
 const c=canvasOf(source.width,source.height),ctx=c.getContext('2d');ctx.drawImage(source,0,0);
 const img=ctx.getImageData(0,0,c.width,c.height),d=img.data;
 const ref={coat:[53,99,101],hair:[130,73,47],trousers:[66,62,81],scarf:[198,147,59],skin:[235,178,145]};
 for(let i=0;i<d.length;i+=4){
  if(d[i+3]<16)continue;
  const r=d[i],g=d[i+1],b=d[i+2],y=Math.floor(i/4/c.width)/c.height,x=((i/4)%c.width)/c.width;
  let k;
  if(g>r*1.055 && b>r*1.045 && y<.69)k='coat';
  else if(y>.39 && y<.91 && b>r*1.025 && b>g*1.035)k='trousers';
  else if(y>.14 && y<.44 && r>g*1.12 && g>b*1.67 && r>70)k='scarf';
  else if(y<.34 && x>.14 && x<.84 && r>g*1.18 && g>b*1.08 && (r<163||g<b*1.44))k='hair';
  else if(look.skin && (y<.23||y>.30&&y<.56) && r>125 && r>g*1.08 && g>b*1.035 && g<b*1.52)k='skin';
  if(k)dye(d,i,k,look,ref[k]);
 }
 ctx.putImageData(img,0,0);
 if(seatedCache.size>=12)seatedCache.delete(seatedCache.keys().next().value);
 seatedCache.set(key,c);return c;
}
