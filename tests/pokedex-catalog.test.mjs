import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL(path,import.meta.url));
const roster = JSON.parse(read('../public/roster.json'));
const reference = JSON.parse(read('./fixtures/evolution-endpoints.json'));

test('Setiap ujung cabang dari tabel Bulbapedia muncul tepat sekali dalam katalog',()=>{
  assert.equal(reference.nationalCount,1025);
  assert.equal(reference.lines,541);
  assert.equal(reference.species.length,575);
  const expected = reference.species.flatMap(([id,,labels])=>labels.map(label=>id+'/'+label));
  const actual = roster.flatMap(mon=>mon.endpoints.map(label=>mon.national+'/'+label));
  assert.deepEqual(actual.sort(),expected.sort());
  assert.equal(expected.length,667);
  assert.equal(new Set(roster.map(mon=>mon.slug)).size,666);
  const available = new Set(roster.map(mon=>mon.slug));
  for(const key of ['farfetchd','mr-mime','corsola','qwilfish','linoone','basculin-blue-striped','floette-eternal',
                     'vaporeon','flareon','jolteon','umbreon','espeon','sylveon','glaceon','leafeon','phione','manaphy','pecharunt']){
    assert.ok(available.has(key),key);
  }
  for(const preEvolution of [1,2,133,440]){
    assert.ok(!roster.some(mon=>mon.national===preEvolution));
  }
  assert.deepEqual(roster.slice(0,10).map(mon=>mon.slug),[
    'charizard','venusaur','toxapex','garchomp','tyranitar','rotom-wash','sylveon','infernape','incineroar','whimsicott'
  ]);
});

test('Semua entri punya statistik, ability dan sprite depan serta belakang yang dapat dimuat secara lokal',()=>{
  for(const mon of roster){
    assert.ok(mon.types.length>=1 && mon.types.length<=2,mon.slug);
    assert.ok(mon.abilities.length>0 && mon.showdown && mon.pokemonId>0,mon.slug);
    for(const stat of ['hp','atk','def','spa','spd','spe'])assert.ok(mon.baseStats[stat]>0,mon.slug+' '+stat);
    for(const facing of ['','back/']){
      const image=read('../public/art/pokemon/'+facing+mon.slug+'.png');
      assert.equal(image.subarray(1,4).toString(),'PNG',mon.slug);
      assert.ok(image.readUInt32BE(16)>0 && image.readUInt32BE(20)>0,mon.slug);
    }
  }
});

test('Bentuk Mega memakai sprite lokal sendiri tanpa menambah nomor Pokédex',()=>{
  const forms=JSON.parse(read('../public/art/pokemon/mega/forms.json'));
  assert.equal(Object.keys(forms).length,96);
  assert.equal(forms.charizardmegax,'charizard-megax');
  assert.notEqual(forms.charizardmegax,forms.charizardmegay);
  assert.notEqual(forms.garchompmega,forms.garchompmegaz);
  for(const [id,slug] of Object.entries(forms)){
    assert.ok(!roster.some(mon=>mon.showdown===id),id);
    const front=read('../public/art/pokemon/mega/'+slug+'.png');
    const back=read('../public/art/pokemon/mega/back/'+slug+'.png');
    assert.equal(front.subarray(1,4).toString(),'PNG',slug);
    assert.equal(back.subarray(1,4).toString(),'PNG',slug);
    assert.ok(!front.equals(back),slug);
  }
});
