import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {errands} from '../public/civic-routes.js';
import {affectionLevel,clerkConversation,playerSpeaker,residentConversation,trainerConversation,trainerSpeaker} from '../public/dialogue-content.js';

const data=name=>JSON.parse(readFileSync(new URL('../public/'+name,import.meta.url)));
const world=data('world.json'),schedules=data('schedules.json');
const player=playerSpeaker('Rani',13);
function checkConversation({cast,lines}) {
  for(const actor of cast){
    assert.ok(existsSync(new URL('../public/art/dialogue/'+actor.portrait+'.webp',import.meta.url)),actor.name);
  }
  assert.deepEqual(new Set(lines.map(([speaker])=>speaker)),new Set(cast.keys()));
  for(const [speaker,listener,line] of lines){
    assert.ok(cast[listener]&&cast[speaker]&&speaker!==listener);
    assert.ok(line.trim());
  }
}
test('Setiap trainer mempunyai potret, percakapan, dan hati terpisah dari avatar MC',()=>{
  assert.equal(player.hearts,undefined);
  for(let id=1;id<world.trainers.length;id++){
    const target=trainerSpeaker(id,world.trainers[id][0],{[id]:3});
    assert.equal(target.hearts,3);
    checkConversation(trainerConversation(player,target));
  }
  for(const n of [0,1,2,3,4,5])assert.equal(affectionLevel(n),n);
  assert.deepEqual([null,undefined,-1,2.9,20].map(affectionLevel),[0,0,0,2,5]);
});
test('Ketiga peserta mendapat giliran jika salah satu pemain musik disapa',()=>{
  const a=trainerSpeaker(2,'Kirana'),b=trainerSpeaker(10,'Reina');
  for(const [target,guest] of [[a,b],[b,a]]){
    const trio=trainerConversation(player,target,guest);
    assert.equal(trio.cast[trio.lines[0][0]],target);
    checkConversation(trio);
  }
});
test('Warga dan petugas mempertahankan dialog jadwal dan tidak menampilkan hati',()=>{
  const residents=Object.values(schedules).flatMap(p=>p.residents);
  for(const e of errands)residents.push({name:e.name,path:[e.style],line:e.legs[0].line});
  for(const r of residents){
    const scene=residentConversation(player,r);
    assert.equal(scene.cast[1].hearts,undefined);
    assert.equal(scene.lines.at(-1)[2],r.line);checkConversation(scene);
  }
  for(const a of world.areas.filter(a=>a.clerk)){
    const scene=clerkConversation(player,a.type,a.clerk);
    assert.equal(scene.cast[1].hearts,undefined);checkConversation(scene);
  }
});

