import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {layout,playerAt,interaction} from '../public/terrain.js';
import {scheduledScene} from '../public/schedules.js';

const read=name=>JSON.parse(readFileSync(new URL('../public/'+name,import.meta.url)));
const world=read('world.json'),schedule=read('schedules.json');
const maps=world.areas.map((a,i)=>layout(world,i));
function safe(scene,x,y){
  const [px,py]=playerAt([x,y]);
  return [[5,11],[11,11],[5,14],[11,14]].every(([dx,dy])=>scene.tiles[Math.floor((py+dy)/8)*scene.cols+Math.floor((px+dx)/8)]!==1)
    &&!interaction(scene,px,py).exit;
}

test('Setiap rute jadwal benar-benar bisa dilewati, termasuk ruas terakhir ronda malam',()=>{
  const failures=[];
  for(const [phase,period] of Object.entries(schedule)){
    for(const actor of [...period.trainers,...period.residents]){
      const [,sx,sy,ex,ey]=actor.path;
      const points=actor.circuit?[...actor.circuit,actor.circuit[0]]:[[sx,sy],[ex,ey]];
      for(let j=1;j<points.length;j++){
        const [x,y]=points[j-1],[ex,ey]=points[j];
        const steps=Math.max(1,Math.ceil(Math.hypot(ex-x,ey-y)*8));
        for(let k=0;k<=steps;k++){
          if(!safe(maps[actor.area],x+(ex-x)*k/steps,y+(ey-y)*k/steps)){
            failures.push([phase,actor.name||world.trainers[actor.path[0]][0],actor.area,...points[j-1],...points[j],k+'/'+steps].join(' '));
            break;
          }
        }
      }
    }
  }
  assert.deepEqual(failures,[]);
});

test('Trainer hanya hadir sekali per fase dan pilihan duel memakai urutan yang sama dengan jadwal',()=>{
  for(const [phase,period] of Object.entries(schedule)){
    const ids=period.trainers.map(actor=>actor.path[0]);
    assert.equal(ids.length,world.trainers.length-1);
    assert.equal(new Set(ids).size,ids.length);
    for(const map of maps){
      const scene=scheduledScene(map,schedule,phase);
      assert.deepEqual(scene.patrols,period.trainers.filter(actor=>actor.area===map.id).map(actor=>actor.path));
      assert.equal(scene.patrols.length,scene.area.activities.length);
      if(scene.counter&&!scene.area.selfService)assert.ok(scene.area.clerk.line&&scene.area.clerk.activity);
    }
  }
});

test('Dua satpam berjalan pada sirkuit berbeda hanya malam hari',()=>{
  for(const [phase,period] of Object.entries(schedule)){
    const guards=period.residents.filter(actor=>actor.path[0]>=6);
    assert.equal(guards.length,phase==='night'?2:0);
    for(const guard of guards){
      assert.ok(guard.circuit.length>=4);
      assert.deepEqual(guard.circuit.slice(0,2).flat(),guard.path.slice(1));
    }
    if(guards.length)assert.equal(new Set(guards.map(g=>g.area)).size,2);
  }
});
