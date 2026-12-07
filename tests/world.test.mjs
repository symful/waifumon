import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {layout,playerAt,interaction,outward} from '../public/world.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
const scenes=world.areas.map((_,id)=>layout(world,id,{mask:15,lake:true,cave:true,cuts:3}));

function canStand(scene,cell){
  const [x,y]=playerAt(cell);
  if(x<0||x>=scene.width-16||y<0||y>=scene.height-16)return false;
  return [[5,11],[11,11],[5,14],[11,14]].every(([dx,dy])=>
    scene.tiles[Math.floor((y+dy)/8)*scene.cols+Math.floor((x+dx)/8)]!==1);
}

test('Semua pintu, konter dan posisi kedatangan dapat dicapai dengan berjalan',()=>{
  for(const scene of scenes){
    const queue=[scene.spawn],visited=new Set([scene.spawn.join(',')]);
    for(let i=0;i<queue.length;i++){
      const [x,y]=queue[i];
      for(const next of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
        if(!canStand(scene,next)||visited.has(next.join(',')))continue;
        visited.add(next.join(','));queue.push(next);
      }
    }
    const arrivals=scenes.flatMap(from=>from.exits.filter(e=>e.to===scene.id).map(e=>e.arrival));
    const targets=[scene.spawn,...arrivals,...scene.exits.map(e=>e.point)];
    if(scene.counter)targets.push(scene.counter);
    for(const cell of targets)assert.ok(canStand(scene,cell)&&visited.has(cell.join(',')),scene.area.name+' '+cell);
    for(const exit of scene.exits){
      assert.ok(scenes[exit.to].exits.some(back=>back.to===scene.id));
      assert.equal(interaction(scene,...playerAt(exit.point)).exit.to,exit.to);
    }
  }
});

test('Pusat kota memiliki empat arah dan dungeon hanya terhubung ke lantai yang berurutan',()=>{
  assert.deepEqual(scenes[0].exits.filter(e=>e.edge).map(e=>e.label),['Utara','Timur','Selatan','Barat']);
  const floors=scenes.filter(s=>s.area.type==='cave');
  assert.equal(floors.length,6);
  floors.forEach((s,i)=>{
    const previous=i?floors[i-1].id:9;
    const expected=i===floors.length-1?[previous]:[previous,floors[i+1].id];
    assert.deepEqual(s.exits.map(e=>e.to),expected);
  });
});

test('Karpet Balai Liga membawa pemain dari konter ke pintu keluar selatan',()=>{
  const hall=scenes.find(s=>s.area.type==='hall');
  const [exit]=hall.exits;
  const [counterX,counterY]=hall.counter,[doorX,doorY]=exit.point;
  for(let x=counterX;x<=doorX;x++)assert.ok(canStand(hall,[x,counterY]));
  for(let y=counterY;y<=doorY;y++)assert.ok(canStand(hall,[doorX,y]));
  assert.equal(interaction(hall,...playerAt(hall.counter)).service,'hall');
  assert.equal(interaction(hall,...playerAt(exit.point)).exit.to,hall.area.parent);
  assert.equal(outward(exit,2),true);
  for(const direction of [0,1,4,8])assert.equal(outward(exit,direction),false);
});

test('Tiap trainer yang dapat dibuka memiliki patroli yang bebas rintangan',()=>{
  const available=new Set([0]);
  for(const scene of scenes)for(const [trainer,x1,y1,x2,y2] of scene.patrols){
    available.add(trainer);
    for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y++)
      for(let x=Math.min(x1,x2);x<=Math.max(x1,x2);x++)assert.ok(canStand(scene,[x,y]),scene.area.name);
  }
  assert.equal(available.size,world.trainers.length);
});

test('Warga dapat mengikuti seluruh rute tanpa menabrak atau menutupi gerbang',()=>{
  for(const scene of scenes)for(const resident of scene.area.residents||[]){
    const [,sx,sy,ex,ey]=resident.path;
    const samples=Math.max(1,8*Math.max(Math.abs(sx-ex),Math.abs(sy-ey)));
    for(let i=0;i<=samples;i++){
      const pos=[sx+(ex-sx)*i/samples,sy+(ey-sy)*i/samples];
      assert.ok(canStand(scene,pos),resident.name+' · '+pos);
      assert.equal(interaction(scene,...playerAt(pos)).exit,undefined,resident.name);
    }
  }
});


test('Semua rumah pribadi memiliki eksterior, interior dan jalan pulang di kawasan asal',()=>{
  const homes=scenes.filter(s=>s.area.type==='home');
  assert.equal(homes.length,world.trainers.length);
  assert.equal(new Set(homes.map(s=>s.area.owner)).size,homes.length);
  assert.ok(new Set(homes.map(s=>s.area.parent)).size>=10);
  for(const home of homes){
    const parent=scenes[home.area.parent];
    assert.ok(parent.props.some(([kind])=>kind==='home'+home.area.owner));
    assert.ok(parent.exits.some(e=>e.to===home.id)&&home.exits.some(e=>e.to===parent.id));
  }
});
test('Ukuran dunia, jumlah penghuni dan konter mengikuti lokasi',()=>{
  const outside=scenes.filter(s=>s.area.grid);
  assert.equal(outside.length,15);
  assert.ok(outside.every(s=>s.cols*s.rows>600*4));
  assert.ok(outside.some(s=>s.patrols.length===0)&&outside.some(s=>s.patrols.length===1)&&outside.some(s=>s.patrols.length>=3));
  const rooms=scenes.filter(s=>s.counter);
  assert.equal(new Set(rooms.map(s=>s.area.size.join(','))).size,rooms.length);
  for(const room of rooms){
    if(room.area.type==='giftshop')assert.equal(room.area.selfService,true);
    else assert.ok(room.area.clerk.name&&room.area.staff);
    assert.equal(interaction(room,...playerAt(room.counter)).service,room.area.type);
  }
});
