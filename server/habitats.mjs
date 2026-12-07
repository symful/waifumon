import {readFileSync,writeFileSync} from 'node:fs';
import {passageWorksite} from '../public/passage-terrain.js';
import {layout} from '../public/terrain.js';
import {encounterTile} from '../public/habitat.js';
const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url),'utf8'));
// Prisma floor numbers follow their order in the world atlas.
world.areas.filter(a=>a.type==='cave').forEach((a,i)=>{
  if((i+1)%5===0&&(a.size[0]<188||a.size[1]<132))throw new Error(a.name+' memerlukan ruang utama setidaknya 188 × 132 petak.');
});
const zones=world.areas.map((area,id)=>{
  if(!area.habitat.length)return [];
  const scene=layout(world,id);
  return Array.from({length:scene.rows},(_,y)=>{
    const spans=[];
    for(let x=0;x<scene.cols;x++){
      if(passageWorksite(scene,x,y)||!encounterTile(area.type,scene.tiles[y*scene.cols+x]))continue;
      const last=spans.at(-1);
      if(last&&last[1]===x-1)last[1]=x;
      else spans.push([x,x]);
    }
    return spans;
  });
});
writeFileSync(process.argv[2],JSON.stringify(zones));
