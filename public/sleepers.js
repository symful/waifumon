export async function loadSleepingAtlas(){
  const image=new Image();image.src='/art/kaldera/sleeping.png';await image.decode();return image;
}
const standing=new Map();
function standingFrame(id,motion){
  if(standing.has(id))return standing.get(id);
  const frame=document.createElement('canvas');frame.width=40;frame.height=32;
  const ctx=frame.getContext('2d'),pixels=ctx.createImageData(40,32);
  for(let y=0;y<32;y++){
    const offset=((id*5*32+y)*680)*4;
    pixels.data.set(motion.subarray(offset,offset+40*4),y*40*4);
  }
  ctx.putImageData(pixels,0,0);standing.set(id,frame);return frame;
}
export function furnishedPixels(scene,atlas,rise=0,motion){
  if(scene.sleeper==null)return scene.pixels;
  const [x,y,w,h]=scene.area.solidTiles[0];
  const canvas=document.createElement('canvas');canvas.width=scene.width;canvas.height=scene.height;
  const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.putImageData(new ImageData(scene.pixels,scene.width,scene.height),0,0);
  const cx=Math.round((x+w*.5)*8),cy=Math.round((y+h*.14)*8);
  ctx.globalAlpha=Math.max(0,1-rise*2);
  ctx.drawImage(atlas,scene.sleeper*24,0,24,20,cx-10,cy-9-Math.round(rise*4),20,17);
  if(rise>0&&motion){
    const [bx,by]=scene.area.bed,ease=rise*rise*(3-2*rise);
    const footX=bx*8+4,footY=by*8+5;
    ctx.translate(Math.round(cx+(footX-cx)*ease),Math.round(cy+12+(footY-cy-12)*ease));
    ctx.rotate((1-ease)*(footX<cx?-.8:.8));
    ctx.scale(1,.56+.44*ease);ctx.globalAlpha=Math.min(1,rise*2.3);
    ctx.drawImage(standingFrame(scene.sleeper,motion),-20,-29);
  }
  return ctx.getImageData(0,0,scene.width,scene.height).data;
}

