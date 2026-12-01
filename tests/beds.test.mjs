import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {interaction,layout,playerAt} from '../public/terrain.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));

function canStand(scene,x,y){
  const [px,py]=playerAt([x,y]);
  if(px<0||py<0||px>=scene.width-16||py>=scene.height-16)return false;
  return [[5,11],[11,11],[5,14],[11,14]].every(([dx,dy])=>
    scene.tiles[Math.floor((py+dy)/8)*scene.cols+Math.floor((px+dx)/8)]!==1);
}

test('Kasur di semua rumah dapat didekati dari pintu serta hanya menawarkan tidur dari samping kasur',()=>{
  for(const [id,area] of world.areas.entries()){
    if(!['home','lodge'].includes(area.type)){assert.equal(area.bed,undefined);continue;}
    assert.ok(area.bed,area.name);
    const scene=layout(world,id),[bx,by]=area.bed;
    const visited=new Set([scene.spawn.join(',')]),queue=[scene.spawn];
    for(let i=0;i<queue.length;i++){
      const [x,y]=queue[i];
      for(const next of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(!canStand(scene,...next)||visited.has(next.join(',')))continue;
        visited.add(next.join(','));queue.push(next);
      }
    }
    assert.ok(visited.has(area.bed.join(',')),area.name);
    assert.ok(area.solidTiles.some(([x,y,w,h])=>by>=y-1&&by<=y+h&&bx>=x-2&&bx<=x+w+1),area.name);
    const [px,py]=playerAt(area.bed);
    assert.equal(interaction(scene,px,py).bed,true,area.name);
    assert.equal(interaction(scene,px+11,py).bed,undefined);
    assert.equal(interaction(scene,px,py-11).bed,undefined);
    assert.equal(interaction(scene,...playerAt(scene.spawn)).bed,undefined,area.name);
    assert.equal(interaction(scene,...playerAt(scene.exits[0].point)).exit,scene.exits[0]);
  }
});
