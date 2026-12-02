import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {battleBackdrop} from '../public/arenas.js';

const publicDir=new URL('../public/',import.meta.url);
const {areas}=JSON.parse(readFileSync(new URL('world.json',publicDir)));

test('Setiap kawasan dan lantai memakai latar tersendiri yang tetap saat duel dimuat ulang',()=>{
  const files=new Set();
  for(const [id,area] of areas.entries()){
    const variants=area.type==='cave'?4:2;
    const group=new Set();
    for(let battleId=15;battleId<15+variants;battleId++){
      const path=battleBackdrop(id,battleId,area);
      assert.equal(battleBackdrop(id,battleId,area),path);
      assert.match(path,/^\/art\/arenas\//);
      const header=readFileSync(new URL(path.slice(1),publicDir)).subarray(8,12).toString();
      assert.equal(header,'WEBP');
      group.add(path);
    }
    assert.equal(group.size,variants,area.name);
    for(const path of group){
      assert.ok(!files.has(path),area.name+' '+path);
      files.add(path);
    }
  }
});
