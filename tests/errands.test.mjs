import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {errands} from '../public/civic-routes.js';
import {residentsAt,sampleRoute,scheduledScene} from '../public/schedules.js';
import {layout,playerAt} from '../public/terrain.js';

const read=file=>JSON.parse(readFileSync(new URL('../public/'+file,import.meta.url)));
const world=read('world.json'),plans=read('schedules.json');
const maps=world.areas.map((_,i)=>layout(world,i));
const periods={morning:360,day:660,evening:960,night:1140};

function checkGround(area,points){
  const map=maps[area];
  for(let j=1;j<points.length;j++){
    const [x,y]=points[j-1],[nx,ny]=points[j],steps=Math.ceil(Math.hypot(nx-x,ny-y)*8);
    for(let k=0;k<=steps;k++){
      const t=steps?k/steps:0,[px,py]=playerAt([x+(nx-x)*t,y+(ny-y)*t]);
      for(const [ox,oy] of [[5,11],[11,11],[5,14],[11,14]]){
        assert.notEqual(map.tiles[Math.floor((py+oy)/8)*map.cols+Math.floor((px+ox)/8)],1,map.area.name+' '+[px,py]);
      }
    }
  }
}
test('Rute kurir dan keluarga melewati tanah bebas dan menyambung tepat di kedua sisi pintu',()=>{
  for(const {legs} of errands){
    for(let i=0;i<legs.length;i++){
      const leg=legs[i];checkGround(leg.area,leg.points);
      const next=legs[i+1];if(!next)continue;
      const exit=maps[leg.area].exits.find(e=>e.to===next.area);
      const entry=maps[next.area].exits.find(e=>e.to===leg.area);
      assert.deepEqual(leg.points.at(-1).slice(0,2),exit.point);
      assert.deepEqual(next.points[0].slice(0,2),entry.point);
    }
  }
  for(const period of Object.values(plans)){
    for(const {area,workRoute} of period.trainers)if(workRoute)checkGround(area,workRoute);
  }
  for(const routine of read('routines.json'))for(const visit of routine.visits){
    if(visit.circuit)checkGround(visit.area,[...visit.circuit,visit.circuit[0]]);
    if(visit.workRoute)checkGround(visit.area,visit.workRoute);
  }
});
test('Mas Aji menutup jarak ke pintu lalu muncul di dalam rumah dan melanjutkan perjalanannya',()=>{
  const resident=(id,time)=>residentsAt(plans.morning,id,time).find(r=>r.name==='Mas Aji');
  const prev=resident(0,461.8),next=resident(23,462),after=resident(23,465);
  assert.ok(prev&&next&&after);
  assert.equal(resident(23,461.8),undefined);
  assert.equal(resident(0,462),undefined);
  const outside=sampleRoute(prev.route,461.8),inside=sampleRoute(next.route,462);
  assert.ok(Math.hypot(outside.x-17,outside.y-27)<1);
  assert.deepEqual([inside.x,inside.y],[16,20]);
  assert.equal(sampleRoute(after.route,465).walking,false);
  assert.equal(resident(23,1440+465),after);
});
test('Trainer yang bekerja berhenti di tujuan dan warga yang kembali ke area mengikuti jam dunia',()=>{
  for(const [phase,start] of Object.entries(periods)){
    for(const scene of maps){
      const scheduled=scheduledScene(scene,plans,phase,plans[phase].trainers,start);
      for(const actor of scheduled.timedActors){
        const {events,end}=actor.route,final=events.at(-1);
        const pose=sampleRoute(actor.route,end+10);
        assert.deepEqual([pose.x,pose.y,pose.walking],[final.x,final.y,false]);
      }
    }
  }
});

test('Kelima pintu dan gerbang Distrik Liga terhubung lewat jalan batu yang dapat dijalani',()=>{
  const scene=maps.find(map=>map.area.type==='league'),queue=[[36,32]],visited=new Set();
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i],key=y*scene.cols+x;
    if(visited.has(key))continue;
    visited.add(key);
    for(const [dx,dy] of [[-1,0],[0,-1],[1,0],[0,1]]){
      const nx=x+dx,ny=y+dy,k=ny*scene.cols+nx;
      if(nx>=0&&nx<scene.cols&&ny>=0&&ny<scene.rows&&!visited.has(k)&&scene.ground[k]===4&&scene.tiles[k]!==1)
        queue.push([nx,ny]);
    }
  }
  for(const {point:[x,y]} of scene.exits)assert.ok(visited.has(y*scene.cols+x));
  assert.ok(scene.ground.includes(10)&&scene.ground.includes(12));
});
