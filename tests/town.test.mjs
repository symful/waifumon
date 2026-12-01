import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {layout,playerAt,interaction} from '../public/terrain.js';
import {drawNightLights,markFurniture} from '../public/town-art.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));

test('Petugas berdiri di lantai di belakang meja dan pelanggan dapat memakai konter dari depan',()=>{
  for(const [id,a] of world.areas.entries()){
    if(!a.staff)continue;
    const sc=layout(world,id),[col,row]=a.staff.slice(1),[px,py]=playerAt([col,row]);
    for(const [dx,dy] of [[5,11],[11,11],[5,14],[11,14]]){
      const tile=sc.tiles[Math.floor((py+dy)/8)*sc.cols+Math.floor((px+dx)/8)];
      assert.notEqual(tile,1,a.name+' posisi kaki');
    }
    const feet=py+13,front=a.counter[1]*8+4;
    assert.ok(feet<front,a.name);
    markFurniture(sc);
    assert.ok(Array.from({length:front-feet},(_,i)=>sc.depth[(feet+i)*sc.width+px+8]).some(depth=>depth>feet),a.name+' kedalaman meja');
    assert.equal(interaction(sc,...playerAt(a.counter)).service,a.type);
  }
});

test('Lampu jalan menyala malam hanya di kawasan kota yang memiliki tiang',()=>{
  const lit=world.areas.filter(a=>a.props.some(p=>p[0]==='detail1'||p[0]==='docklight'));
  assert.deepEqual(lit.map(a=>a.type),['plaza','village','league','market','harbor','canal','dock']);
  const lamps=[{x:0,y:0,footY:10,radius:20}];
  for(const phase of ['day','morning','evening'])assert.doesNotThrow(()=>drawNightLights(null,{lamps},0,0,phase,0));
  assert.doesNotThrow(()=>drawNightLights(null,{lamps:[]},0,0,'night',0));
});

