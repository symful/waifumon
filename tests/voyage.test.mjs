import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sailing,crossingMinutes,dockPeople} from '../public/dock-schedule.js';
import {layout} from '../public/terrain.js';
const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
test('Dermaga terhubung ke pelabuhan dan loket, pelayaran berurutan juga saat melewati tengah malam',()=>{
 const dock=world.areas[41],hall=world.areas[42];
 assert.equal(dock.type,'dock');assert.equal(hall.parent,41);
 assert.deepEqual(dock.exits.map(e=>e.to),[13,42]);assert.equal(hall.exits[0].to,41);
 assert.ok(dockPeople.filter(([, ,area])=>area===41).length>=8);
 for(let m=-25;m<3000;m+=7){
  const trip=sailing(m),next=sailing(m+crossingMinutes);
  assert.ok(trip.arrival<trip.departure&&trip.departure<next.arrival);
  assert.notEqual(trip.boat.kind,next.boat.kind);
 }
});
test('Lantai kelima paling luas, lorong baru dapat dicapai dan lantai berikutnya kembali mengecil',()=>{
 const old=[[76,42],[64,48],[70,42],[76,48],[64,42],[70,48]];
 const floors=world.areas.map((a,id)=>a.type==='cave'?layout(world,id):null).filter(Boolean);
 const sizes=floors.map((s,i)=>{
  assert.ok(s.cols>=old[i][0]&&s.rows>=old[i][1]);
  const queue=[s.area.spawn],seen=new Set([s.area.spawn.join()]);
  for(let j=0;j<queue.length;j++){const [x,y]=queue[j];for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const nx=x+dx,ny=y+dy,k=[nx,ny].join();if(s.tiles[ny*s.cols+nx]===1||seen.has(k))continue;seen.add(k);queue.push([nx,ny]);
  }}
  assert.ok(queue.some(([x,y])=>x>old[i][0]&&y>old[i][1]),s.area.name);
  return s.cols*s.rows;
 });
 assert.ok(sizes[4]>2*Math.max(...sizes.filter((_,i)=>i!==4)));
 assert.ok(sizes[4]>8*old[4][0]*old[4][1]);
 assert.equal(new Set(sizes).size,6);
});

