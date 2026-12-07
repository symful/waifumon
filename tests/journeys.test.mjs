import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJourneys} from '../server/journeys.mjs';
import {spanAt,sampleSpan,worldCast} from '../public/journeys.js';
import {layout,playerAt,interaction} from '../public/terrain.js';
import {createControls} from '../public/keybinds.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
const maps=world.areas.map((_,i)=>layout(world,i,{cave:true,lake:true,cuts:0})),data=buildJourneys();
const coords=key=>key.slice(0,2);
test('Setiap segmen rute penghuni melewati lantai dan menyambung di kedua sisi pintu',()=>{
  const checked=new Set();
  for(const actor of data.actors){
    let previous;
    for(const span of actor.spans){
      const scene=maps[span.area],keys=data.paths[span.route],id=span.area+'/'+span.route;
      if(previous){
        const old=data.paths[previous.route].at(-1),next=keys[0];
        assert.ok(Math.abs(previous.end-span.start)<1e-6,actor.name);
        if(previous.area===span.area)assert.deepEqual(coords(old),coords(next),actor.name);
        else {
          assert.deepEqual(coords(old),maps[previous.area].exits.find(e=>e.to===span.area).point,actor.name);
          assert.deepEqual(coords(next),scene.exits.find(e=>e.to===previous.area).point,actor.name);
        }
      }
      previous=span;
      if(checked.has(id))continue;
      checked.add(id);
      for(let i=0;i<keys.length;i++){
        const a=keys[i],b=keys[i+1]||a,steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*8));
        for(let n=0;n<=steps;n++){
          const [x,y]=playerAt([a[0]+(b[0]-a[0])*n/steps,a[1]+(b[1]-a[1])*n/steps]);
          for(const [dx,dy] of [[5,11],[11,11],[5,14],[11,14]])
            assert.notEqual(scene.tiles[Math.floor((y+dy)/8)*scene.cols+Math.floor((x+dx)/8)],1,actor.name);
        }
      }
    }
    if(actor.trainer){
      assert.ok(['sleep','rise','lie','travel'].every(pose=>actor.spans.some(s=>s.pose===pose)),actor.name);
      const before=spanAt(actor,actor.period-1e-7),after=spanAt(actor,actor.period);
      const a=sampleSpan(data,actor,before,actor.period-1e-7),b=sampleSpan(data,actor,after,actor.period);
      assert.equal(before.area,after.area);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001,actor.name);
    }
  }
  assert.equal(data.actors.filter(a=>a.trainer).length,world.trainers.length-1);
});
test('Tukang pos bergerak lagi sesudah mengobrol dan waktu warga lain terus maju',()=>{
  const cast=worldCast(data),aji=data.actors.find(a=>a.name==='Mas Aji'),other=data.actors.find(a=>a.name==='Gilang');
  const route=aji.spans.find(s=>s.area===0&&s.pose==='errand'),at=route.start+.35;
  const p=t=>sampleSpan(data,aji,cast.at(aji,t),cast.local(aji,t));
  const first=p(at);assert.equal(first.walking,true);cast.begin(aji,at);
  assert.deepEqual(p(at+15),first);assert.equal(cast.local(other,at+15),at+15);
  cast.end(at+15);assert.deepEqual(p(at+15),first);assert.notEqual(p(at+15.5).stride,first.stride);
  assert.equal(cast.local(aji,at+48),at+48);
});
test('Interaksi menjangkau setiap pintu masuk dan keluar saat kaki pemain mentok',()=>{
  let count=0;
  for(const scene of maps)for(const e of scene.exits){
    const entering=world.areas[e.to].parent===scene.id;
    if(!entering&&scene.area.parent!==e.to)continue;
    const dy=entering?-1:1;
    for(const offset of [-6,0,6]){
      let [x,y]=playerAt(e.point);x+=offset;
      const blocked=y=>y<0||y>=scene.rows*8-16||[[5,11],[11,11],[5,14],[11,14]].some(([ox,oy])=>scene.tiles[Math.floor((y+oy)/8)*scene.cols+Math.floor((x+ox)/8)]===1);
      let limit=0;while(limit++<32&&!blocked(y+dy))y+=dy;
      assert.ok(limit<32,scene.area.name);
      assert.equal(interaction(scene,x,y,[0,dy]).exit?.to,e.to,scene.area.name);
    }
    count++;
  }
  assert.ok(count>=40);
});
test('Tombol interaksi dan menu terpisah, konflik ditolak dan pilihan tersimpan',()=>{
  const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const c=createControls(storage);
  assert.equal(c.action('KeyF'),'menu');assert.equal(c.action('KeyE'),'interact');
  assert.notEqual(c.assign('menu',0,'KeyE'),'');assert.equal(c.assign('menu',0,'KeyP'),'');
  assert.equal(c.action('KeyF'),undefined);assert.equal(createControls(storage).action('KeyP'),'menu');
  assert.equal(c.assign('interact',1,'Space'),'');assert.equal(c.assign('interact',1,null),'');
});


test('Semua peserta berhenti pada langkah terakhir sampai dialog melewati jadwal dan tengah malam',()=>{
  const leg={start:0,end:1430,area:1,pose:'travel',route:0,repeat:1};
  const last={...leg,start:1430,end:1440,area:0};
  const actors=['Kirana','Reina','Laras'].map((name,i)=>({name,style:i+1,trainer:i+1,period:1440,spans:[{...leg},{...last}]}));
  const cast=worldCast({actors,paths:[[[1,1,0,0],[11,1,10,10]]]}),map={id:0,area:{type:'city'}};
  const frames=new Map(),engine={place_scheduled_actor(i,...coords){frames.set(i,coords);},set_actor_working(){}};
  const plan={night:{clerks:{}}},before=1439.8,scene=cast.area(map,plan,'night',before);
  cast.place(engine,scene,before);
  const positions=[0,1].map(i=>frames.get(i).slice(0,2));
  for(const a of actors.slice(0,2))cast.begin(a,1440.01,Math.PI/2);
  const after=cast.area(map,plan,'night',1451,scene);
  assert.deepEqual(after.scheduledTrainers.map(v=>v.actor.name),['Kirana','Reina']);
  cast.place(engine,after,1451);
  for(let i=0;i<2;i++){
    assert.deepEqual(frames.get(i).slice(0,2),positions[i]);
    assert.equal(frames.get(i)[5],false);assert.equal(frames.get(i)[3],1);
  }
  cast.end(1451);cast.place(engine,after,1451);assert.deepEqual(frames.get(0).slice(0,2),positions[0]);
  assert.equal(cast.area(map,plan,'night',1452).slots.length,0);
});
