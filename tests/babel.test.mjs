import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {layout,interaction,outward,playerAt} from '../public/terrain.js';
import {chartRegion} from '../public/sea-chart.js';
import {minimapPins} from '../public/minimap.js';
import {surfaceFor,travelCue} from '../public/soundscape.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
const district=world.areas.findIndex(a=>a.type==='league');
const rooms=world.areas.map((a,id)=>({...a,id})).filter(a=>a.type==='babel');
const lobby=rooms.find(a=>a.babel===0);

test('Pintu Babel Tower ada di Distrik Liga dan seluruh lantainya mengikuti wilayah induk',()=>{
  const scene=layout(world,district);
  const [,col,row]=scene.props.find(([kind])=>kind==='babel');
  const entrance=scene.exits.find(e=>e.to===lobby.id);
  assert.deepEqual(entrance.point,[col,row+1]);
  assert.equal(scene.tiles[(row-1)*scene.cols+col],1);
  const [x,y]=playerAt(entrance.point);
  assert.equal(interaction(scene,x,y).exit,entrance);
  assert.ok(minimapPins(scene,world.areas,x+8,y+48,1,0).some(p=>p.type==='babel'));
  assert.equal(rooms.length,8);
  for(const room of rooms){
    assert.equal(room.grid,null);
    assert.equal(chartRegion(world,room.id),district);
    assert.equal(surfaceFor(room.type,room.base),'stone');
    assert.equal(travelCue('league',room.type,false),'mt-door');
    assert.equal(travelCue(room.type,'league',false),'mt-door');
  }
});

test('Kedua cabang lobi terbuka sejak awal, lampu dan lift mengikuti tantangan masing-masing',()=>{
  const floor=e=>world.areas[e.to].babel;
  assert.deepEqual(lobby.exits.filter(e=>e.sign&&!e.requires).map(floor),[1,5]);
  assert.deepEqual(lobby.exits.filter(e=>e.lift).map(e=>[floor(e),e.requires]),[[4,4],[7,7]]);
  for(const room of rooms){
    const scene=layout(world,room.id);
    const back=room.exits.find(e=>e.walkThrough==='Selatan');
    assert.ok(outward(back,2)&&!outward(back,1));
    if(room===lobby)continue;
    const [x,y]=room.altar;
    assert.equal(scene.tiles[y*scene.cols+x],1);
    assert.notEqual(scene.tiles[(y+1)*scene.cols+x],1);
    const door=room.exits.find(e=>e.requires===room.babel);
    assert.equal(floor(door),[4,7].includes(room.babel)?0:room.babel+1);
    assert.equal(floor(back),[1,5].includes(room.babel)?0:room.babel-1);
  }
});
