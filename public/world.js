import {layout} from './terrain.js?v=pesisir1';
import {paint,resources} from './landscape.js?v=pesisir1';
export {layout,interaction,outward,playerAt} from './terrain.js?v=pesisir1';

async function spriteBytes(url){
  const image=new Image();
  image.src=url;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d');
  context.drawImage(image,0,0);
  return context.getImageData(0,0,canvas.width,canvas.height).data;
}

async function loadMotionSprites(){
  const [regular,locals]=await Promise.all(['/art/kaldera/motion.webp','/art/port/islanders.webp'].map(spriteBytes));
  const pixels=new Uint8ClampedArray(regular.length+locals.length);
  pixels.set(regular);pixels.set(locals,regular.length);return pixels;
}
export async function loadWorld(withMotion=false){
  const response=await fetch('/world.json?v=pesisir1');
  if(!response.ok)throw new Error('Atlas kepulauan gagal dimuat.');
  const data=await response.json(),cache=new Map();
  const [assets,motionSprites]=await Promise.all([resources(data),withMotion?loadMotionSprites():null]);
  return {data,sprites:assets.sprites,residentSprites:assets.residentSprites,motionSprites,area(id){
    if(cache.has(id))return cache.get(id);
    const scene=layout(data,id);scene.pixels=paint(scene,assets);
    if(cache.size>=4)cache.delete(cache.keys().next().value);
    cache.set(id,scene);return scene;
  }};
}
