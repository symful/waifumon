import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {layout,playerAt} from '../public/terrain.js';
import {nearbyPassage,passageWorksite} from '../public/passage-terrain.js';
const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
function reachable(scene){
  const seen=new Set(),queue=[scene.spawn];
  for(let head=0;head<queue.length;head++){
    const cell=queue[head],key=cell.join(',');
    if(seen.has(key))continue;
    const [x,y]=playerAt(cell);
    if(x<0||y<0||x>=scene.width-16||y>=scene.height-16)continue;
    if([[5,11],[11,11],[5,14],[11,14]].some(([dx,dy])=>scene.tiles[Math.floor((y+dy)/8)*scene.cols+Math.floor((x+dx)/8)]===1))continue;
    seen.add(key);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])queue.push([cell[0]+dx,cell[1]+dy]);
  }
  return seen;
}
for(const id of [3,21])test('Pelat dan katrol dapat dicapai, tepian mengunci jalur '+id,()=>{
  const scene=layout(world,id),site=scene.area.passage,closed=reachable(scene);
  const [x,y]=site.bridge;
  for(const point of [...site.items,[x-2,y]])assert.ok(closed.has(point.join(',')),'tepi barat '+point);
  const end=scene.exits.find(e=>e.to===site.destination).point.join(',');
  assert.ok(!closed.has(end),'jalan memintas sungai');
  const open=reachable(layout(world,id,{lake:true,cave:true,cuts:3,mask:15}));
  assert.ok(open.has(end),'jalur selepas jembatan');
});
test('Pohon menghalangi jalur depan gua dan dapat digergaji dari jalan hutan',()=>{
  const s=layout(world,9),[x,y]=s.area.passage.tree;
  assert.equal(s.tiles[y*s.cols+x],1);
  assert.equal(nearbyPassage(s,{cuts:0},...playerAt([x,y+2])).kind,'tree');
  assert.ok(reachable(s).has([x,y+2].join(',')));
  const open=layout(world,9,{mask:0,cuts:3});assert.notEqual(open.tiles[y*s.cols+x],1);
});

test('Pelat, katrol dan batang tumbang tidak menjadi titik kemunculan Pokémon liar',()=>{
  for(const id of [3,21,9]){
    const scene=layout(world,id),site=scene.area.passage;
    if(site.tree){assert.ok(passageWorksite(scene,...site.tree));continue;}
    for(const [x,y] of site.items)assert.ok(passageWorksite(scene,x,y));
    const [x,y,w]=site.bridge;
    for(let col=x-2;col<=x+w+1;col++)assert.ok(passageWorksite(scene,col,y));
  }
});
