import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {minimapPins} from '../public/minimap.js';
import {inventory} from '../public/bag.js';
import {createControls,controls,fieldTabs} from '../public/keybinds.js';

const load=name=>JSON.parse(readFileSync(new URL('../public/'+name+'.json',import.meta.url)));
const {areas}=load('world');

test('Pintasan HUD dapat diatur tanpa mengambil alih tombol pada profil lama',()=>{
  const saved={};
  for(const [id,[,primary,secondary]] of Object.entries(controls)){
    if(!fieldTabs.has(id)||id==='map')saved[id]=[primary,secondary??null];
  }
  saved.interact=['KeyC','KeyB'];saved.menu=['KeyP','KeyK'];saved.map=['KeyT',null];
  let data=JSON.stringify(saved);
  const storage={getItem:()=>data,setItem:(_,value)=>{data=value;}};
  const bindings=createControls(storage);
  for(const [name,keys] of Object.entries(saved)){
    for(const key of keys)if(key)assert.equal(bindings.action(key),name);
  }
  for(const id of ['bag','trainers','team','dex'])assert.equal(bindings.action('Digit'+bindings.label(id)),id);
  assert.equal(bindings.assign('bag',0,'KeyI'),'');
  assert.equal(createControls(storage).action('KeyI'),'bag');
  const fresh=createControls({getItem:()=>null});
  assert.deepEqual(['F','M','C','B','T','K'].map(k=>fresh.action('Key'+k)),['menu','map','trainers','bag','team','dex']);
});

test('Minimap mengikuti jalur barat Dermaga Layar Timur dan memutar arah bersama kamera',()=>{
  const area=areas[41],scene={area,exits:area.exits};
  const [x,y]=area.exits.find(e=>e.edge).point;
  const pin=rotation=>minimapPins(scene,areas,(x+45)*8+4,y*8+4,.5,rotation).find(p=>p.type==='route');
  assert.ok(pin(0).x<0&&Math.abs(pin(0).y)<.001);
  assert.ok(pin(Math.PI/2).y<0&&Math.abs(pin(Math.PI/2).x)<.001);
  assert.equal(Math.round(pin(Math.PI/2).y),-74);
});
test('Ikon jalan ke utara tidak menindih penunjuk utara saat minimap berputar',()=>{
  const area=areas[0],exit=area.exits.find(e=>e.label==='Utara');
  const [x,y]=exit.point;
  for(const angle of [0,Math.PI/2,Math.PI]){
    const [pin]=minimapPins({area,exits:[exit]},areas,x*8+4,(y+42)*8+4,.5,angle);
    const north=angle-Math.PI/2;
    assert.ok(Math.hypot(pin.x-80*Math.cos(north),pin.y-80*Math.sin(north))>18);
  }
});
test('Semua penanda tetap di lingkaran dan tidak menutupi pemain saat masuk area',()=>{
  for(const area of areas){
    const [x,y]=area.spawn;
    const scale=168/Math.min(384,Math.max(...area.size)*8);
    for(let n=0;n<8;n++){
      const pins=minimapPins({area,exits:area.exits},areas,x*8+4,y*8+4,scale,n*Math.PI/4);
      for(const pin of pins){
        const radius=Math.hypot(pin.x,pin.y);
        assert.ok(radius>12&&radius<=74.01,area.name);
        for(const other of pins)if(other!==pin)assert.ok(Math.hypot(pin.x-other.x,pin.y-other.y)>=17);
      }
    }
  }
});
test('Tas memisahkan stok, hadiah, pelat, dan item yang sedang dipegang',()=>{
  const gifts=load('gifts'),stock=[...load('items'),...load('mega-stones')];
  const stone=stock.at(-1);
  const profile={balls:3,potions:1,bag:{great_ball:2,[gifts[0].id]:4,[stone.id]:0},held:{0:stone.id}};
  const {items,holders}=inventory({profile,gifts,stock,dex:[{name:'Partner'}],plates:5});
  assert.deepEqual(items.map(i=>[i.id||i.name,i.count]),[
    ['ball',3],['great_ball',2],['potion',1],[gifts[0].id,4],['Pelat A',1],['Pelat C',1]
  ]);
  assert.deepEqual(holders,[{name:'Partner',item:stone.name}]);
});
