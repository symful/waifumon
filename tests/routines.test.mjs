import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {dailyTrainers,scheduledScene} from '../public/schedules.js';
import {layout,playerAt,interaction} from '../public/terrain.js';

const data=name=>JSON.parse(readFileSync(new URL('../public/'+name,import.meta.url)));
const world=data('world.json'),periods=data('schedules.json');
const routines=new Map(data('routines.json').map(r=>[r.id,r]));
const cast=m=>dailyTrainers(periods.night,routines,m);
const trainer=(m,id)=>cast(m).find(t=>t.path[0]===id);

test('Jam tidur dan ekspedisi yang melewati tengah malam mengikuti hari keberangkatan',()=>{
  assert.equal(trainer(1410,13).area,6);
  assert.equal(trainer(1440+95,13).area,6);
  assert.equal(trainer(1440+100,13).area,36);
  assert.equal(trainer(1440+125,13).sleeping,true);
  assert.equal(trainer(1440+539,13).sleeping,true);
  assert.notEqual(trainer(1440+540,13).sleeping,true);
  assert.notEqual(trainer(1440+1410,13).area,6);
});

test('Semua trainer NPC dapat ditemui tertidur di kasur rumahnya dan menghilang dari daftar lawan',()=>{
  for(const [id,p] of routines){
    const minute=p.sleep[0],map=layout(world,p.home);
    const scene=scheduledScene(map,periods,'night',cast(minute));
    assert.equal(map.area.owner,id);assert.ok(map.area.bed);
    assert.equal(scene.sleeper,id);
    assert.ok(!scene.patrols.some(row=>row[0]===id));
  }
});

test('Rute kunjungan tambahan melintasi ubin yang bisa dilewati tanpa menutup pintu',()=>{
  for(const plan of routines.values())for(const visit of plan.visits){
    const scene=layout(world,visit.area),[id,x,y,ex,ey]=visit.path;
    const steps=Math.max(1,Math.ceil(Math.hypot(ex-x,ey-y)*8));
    for(let i=0;i<=steps;i++){
      const [px,py]=playerAt([x+(ex-x)*i/steps,y+(ey-y)*i/steps]);
      assert.ok(!interaction(scene,px,py).exit);
      for(const [dx,dy] of [[5,11],[11,11],[5,14],[11,14]]){
        assert.notEqual(scene.tiles[Math.floor((py+dy)/8)*scene.cols+Math.floor((px+dx)/8)],1,'Trainer '+id+' di '+scene.area.name);
      }
    }
  }
});
