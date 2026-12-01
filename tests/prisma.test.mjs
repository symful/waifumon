import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {layout} from '../public/terrain.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
const floors=world.areas.flatMap((area,id)=>area.type==='cave'?[layout(world,id)]:[]);

test('Setiap lantai dapat mengitari beberapa massa batu melalui jalur berbeda',()=>{
  for(const s of floors){
    const seen=new Set();
    let islands=0;
    for(let start=0;start<s.tiles.length;start++){
      if(s.tiles[start]!==1||seen.has(start))continue;
      const cells=[start];seen.add(start);
      let touchesBoundary=false;
      for(let i=0;i<cells.length;i++){
        const k=cells[i],x=k%s.cols,y=Math.floor(k/s.cols);
        if(x===0||y===0||x===s.cols-1||y===s.rows-1)touchesBoundary=true;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
          const nx=x+dx,ny=y+dy,next=ny*s.cols+nx;
          if(nx<0||nx>=s.cols||ny<0||ny>=s.rows||s.tiles[next]!==1||seen.has(next))continue;
          seen.add(next);cells.push(next);
        }
      }
      if(!touchesBoundary&&cells.length>=20)islands++;
    }
    assert.ok(islands>=2,s.area.name+' memerlukan setidaknya dua lingkar lintasan yang berbeda');
  }
});

test('Tebing dan kolam menghalangi pemain, sedangkan jembatan, es dan arus tetap dapat dilalui',()=>{
  const byTile=new Set();
  for(const s of floors){
    for(let i=0;i<s.ground.length;i++){
      const type=s.ground[i];byTile.add(type);
      if([1,10,20].includes(type))assert.equal(s.tiles[i],1,s.area.name+' dinding atau kolam '+i);
      if([2,3,9].includes(type))assert.notEqual(s.tiles[i],1,s.area.name+' jalur '+i);
    }
  }
  for(const type of [2,3,9,10,20])assert.ok(byTile.has(type));
  assert.ok(floors[1].props.some(p=>p[0]==='relic3'));
  assert.ok(floors[3].ground.includes(2));
  assert.ok(floors[4].ground.includes(20));
});

