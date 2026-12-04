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
 for(let row=0;row<h;row+=32)for(let col=0;col<w;col+=40){
   const at=(x,y)=>4*((row+y)*w+col+x);
   // Outline the face on the undyed frame. This also protects the eyes and the dark cheek outline.
   const face=new Uint8Array(40*16);
   for(let y=2;y<16;y++){
     let left=40,right=-1;
     for(let x=0;x<40;x++){
       const i=at(x,y);if(d[i+3]<140)continue;
       if(d[i]>145&&d[i]>d[i+1]*1.12&&d[i+1]>d[i+2]*1.075){left=Math.min(left,x);right=x;}
     }
     if(right>=left)face.fill(1,40*y+Math.max(left-1,0),40*y+Math.min(right+2,40));
   }
   let left=40,right=-1,top=32;
   for(let y=0;y<32;y++)for(let x=0;x<40;x++){
     const i=at(x,y);if(!d[i+3])continue;
     let k=pixelMaterial(d[i],d[i+1],d[i+2],y);
     if(k==='hair'&&face[y*40+x])k=null;
     if(k==='hair'&&y<15&&d[i+3]>165){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);}
     if(k&&look[k])dye(d,i,k,look,baseRGB[k][0]);
   }
   if((!look.style&&!look.gender)||right-left<4)continue;
   const side=legacy&&row===96?-1:1,anchor=side>0?right-2:left+2,hair=baseRGB.hair[look.hair];
   const length=look.style===2?12:look.style===1?7:4;
   for(let n=0;n<length;n++){
     const bx=anchor+side*Math.round(look.style===2?2*Math.sin(n/5):0),by=top+6+n;
     const breadth=n>length-3?2:look.style===2?5:3;
     for(let k=0;k<breadth;k++){
       const px=bx+side*k;if(px<0||px>39||by>=32||face[by*40+px])continue;
       const j=at(px,by),v=k===breadth-1||n===length-1?.42:k===1?1.08:.79;
       // The ponytail falls behind the jacket and hands.
       if(by>=14&&d[j+3]>128)continue;
       for(let q=0;q<3;q++)d[j+q]=hair[q]*v;d[j+3]=255;
     }
   }
 }
 ctx.putImageData(im,0,0);return {canvas:c,bytes:d};
}
// Each portrait has a lossless material map in the same coordinates as its artwork.
const materials=[null,'hair','coat','trousers','scarf','skin'];
const sourceLight=[0,68,69,55,169,197];
const masters=new Map(),painted=new Map();
function portraitMaster(pose,model){
 const id=pose+'/'+model;
 if(!masters.has(id)){
  const task=Promise.all(['lead-'+model+'.webp','material-'+model+'.png'].map(name=>picture('/art/port/'+pose+'/'+name))).then(([art,mask])=>{
   if(art.width!==mask.width||art.height!==mask.height)throw new Error('Ukuran masker karakter berbeda.');
   const surface=canvasOf(art.width,art.height),ctx=surface.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(art,0,0);
   const original=ctx.getImageData(0,0,art.width,art.height).data;
   ctx.clearRect(0,0,art.width,art.height);ctx.drawImage(mask,0,0);
   const ids=ctx.getImageData(0,0,art.width,art.height).data;
   const parts=new Uint8Array(art.width*art.height);
   for(let j=0;j<parts.length;j++)parts[j]=Math.round(ids[4*j]/40);
   return {width:art.width,height:art.height,original,parts};
  }).catch(error=>{masters.delete(id);throw error;});
  masters.set(id,task);
 }
 return masters.get(id);
}
function tones(color,midpoint){
 const table=new Uint8ClampedArray(256*3);
 for(let l=0;l<256;l++)for(let k=0;k<3;k++){
   table[l*3+k]=l<=midpoint?color[k]*l/midpoint:color[k]+(255-color[k])*(l-midpoint)/(255-midpoint);
 }
 return table;
}
export function tintBenchPixels(output,source,parts,look){
 const tables=materials.map((k,n)=>k&&tones(baseRGB[k][look[k]],sourceLight[n]));
 output.set(source);
 for(let j=0;j<parts.length;j++){
   const part=parts[j];
   if(!part||(part===5&&look.skin===0))continue;
   const i=4*j,t=tables[part],l=Math.round(.30*source[i]+.56*source[i+1]+.14*source[i+2])*3;
   output[i]=t[l];output[i+1]=t[l+1];output[i+2]=t[l+2];
 }
}
function renderPortrait(pose,look,id=3*look.gender+look.style){
 const key=[pose,id,...materials.slice(1).map(k=>look[k])].join('/');
 if(painted.has(key))return painted.get(key);
 const task=portraitMaster(pose,id).then(({width,height,original,parts})=>{
   const c=canvasOf(width,height),ctx=c.getContext('2d'),img=ctx.createImageData(width,height);
   tintBenchPixels(img.data,original,parts,look);
   ctx.putImageData(img,0,0);return c;
 }).catch(error=>{painted.delete(key);throw error;});
 if(painted.size>=12)painted.delete(painted.keys().next().value);
 painted.set(key,task);return task;
}
export const seatedIllustration=look=>renderPortrait('bench',look);
export const standingIllustration=look=>renderPortrait('standing',look);
export async function dialogueBust(look,mood){
 if(mood)return renderPortrait('emotes/'+(3*look.gender+look.style),look,mood);
 const full=await standingIllustration(look);
 // Dialogue portraits are authored facing left. The dialogue stage mirrors the speaker when needed.
 const c=canvasOf(full.width,Math.round(full.height*.515)),ctx=c.getContext('2d');
 ctx.translate(c.width,0);ctx.scale(-1,1);ctx.drawImage(full,0,0);return c;
}
