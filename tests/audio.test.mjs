import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {towerTheme,themeFor,travelCue,surfaceFor} from '../public/soundscape.js';
import bridge from '../server/simulator/bridge.cjs';
const root=new URL('../public/',import.meta.url);
const data=path=>JSON.parse(readFileSync(new URL(path,root),'utf8'));
const music=data('audio/music.json'),sfx=data('audio/sfx.json'),moves=data('audio/moves.json');

test('Setiap jurus dalam tim dan Struggle memiliki rekaman tersendiri yang bisa direview',()=>{
  const equipped=new Set(data('battle-data.json').flatMap(row=>row.moves.map(m=>m.id)));
  equipped.add('struggle');assert.deepEqual(new Set(moves.map(m=>m.id)),equipped);
  const hashes=new Set();
  for(const [folder,entries] of [['moves',moves],['sfx',sfx],['music',music]]){
    assert.equal(new Set(entries.map(v=>v.id)).size,entries.length);
    for(const entry of entries){
      assert.ok(entry.duration>0&&entry.name&&entry.context);
      assert.equal(entry.src,'/audio/'+folder+'/'+entry.id+(folder==='music'?'.ogg':'.wav'));
      for(const path of [entry.src,...entry.variants||[]]){
        const audio=readFileSync(new URL(path.slice(1),root));
        assert.equal(audio.toString('ascii',0,4),folder==='music'?'OggS':'RIFF');
        const hash=createHash('sha256').update(audio).digest('hex');assert.ok(!hashes.has(hash),path);hashes.add(hash);
      }
    }
  }
});
test('Semua lokasi, waktu dan jenis duel memilih OST yang tersedia',()=>{
  const tracks=new Set(music.map(v=>v.id)),used=new Set(['title']);
  for(const [id,area] of data('world.json').areas.entries()){
    for(const phase of ['morning','day','evening','night']){
      for(const battle of [null,{kind:'wild'},{kind:'trainer'},{kind:'pvp'}]){
        const music=themeFor(area.type,id,phase,battle);assert.ok(tracks.has(music));used.add(music);
      }
    }
  }
  for(let room=0;room<=7;room++)used.add(towerTheme(room,false));
  assert.equal(towerTheme(4,false),'menara-lab');
  assert.equal(towerTheme(7,false),'menara-eigen');
  assert.equal(towerTheme(7,true),'menara-langit');
  assert.deepEqual(used,tracks);
  assert.equal(themeFor('plaza',0,'night',null),'city-night');
  assert.equal(themeFor('cave',6,'night',{kind:'trainer'}),'battle-ember');
  assert.equal(themeFor('cave',5,'morning',{kind:'wild',winner:0}),null);
});
test('Langkah mengikuti permukaan dan akses bangunan berbunyi dari kedua arah',()=>{
  for(const [type,tile] of [['plaza',4],['route',8],['home',0],['beach',16],['cave',2],['route',0]]){
    const entry=sfx.find(v=>v.id==='step-'+surfaceFor(type,tile));
    assert.equal(entry.variants.length,2);
  }
  for(const type of ['home','shop','post','boutique','hall']){
    assert.equal(travelCue('plaza',type,false),'door');assert.equal(travelCue(type,'plaza',false),'door');
  }
  assert.equal(travelCue('cave','cave',false),'stairs');assert.equal(travelCue('route','plaza',true),'teleport');
});
test('Urutan audio battle mengikuti peristiwa simulator, termasuk pemulihan dan bola gagal',()=>{
  const result=bridge.eventLog(['|move|p1a: Charizard|Flamethrower|p2a: Venusaur',
    '|-damage|p2a: Venusaur|38/155','|bag|p1a: Charizard|p1a: Charizard|super_potion','|-heal|p1a: Charizard|90/153',
    '|bag|p1a: Charizard|p2a: Venusaur|ball','|-mega|p1a: Charizard|Charizard|Charizardite X','|faint|p2a: Venusaur']);
  assert.deepEqual(result.map(e=>e.audio),['move','hit','potion','quiet','missed-catch','mega','faint']);
});
