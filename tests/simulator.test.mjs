import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {run}=require('../server/simulator/bridge.cjs');
const {champions,makeEntry,movePool,battleForm}=require('../server/simulator/catalog.cjs');
const {Battle,TeamValidator}=require('../server/simulator/node_modules/pokemon-showdown/dist/sim');
const builds=require('../public/battle-data.json');
const roster=require('../public/roster.json');
const stones=require('../public/mega-stones.json');
const reference=require('./ninjask-reference.json');
const seed=[123,45,67,89];
const mon=(name,item='')=>({species:builds.findIndex(r=>r.species===name),item});
const start=(left,right,kind='trainer')=>run({op:'start',kind,teams:[left,right],seed});
const move=(actor,slot,target=0,options={})=>({actor,slot,target,action:'move',...options});
const step=(before,left,right)=>run({op:'turn',state:before.state,orders:[left,right]});
const valid=(before,side,orders)=>run({op:'validate',state:before.state,side,orders});
const persist=state=>JSON.parse(JSON.stringify(state));
const combatants=b=>b.sides.map(s=>s.pokemon.map(p=>[p.hp,p.status,p.moveSlots.map(m=>m.pp)]));

test('Set setiap entri cocok dengan learnset, dapat diturunkan dan bisa menyelesaikan giliran',()=>{
  assert.equal(builds.length,roster.length);
  roster.forEach((row,index)=>{
    const build=builds[index];
    assert.deepEqual(build,makeEntry(row),row.name);
    const spec=champions.species.get(build.species);
    assert.equal(spec.num,row.national);
    assert.ok(Object.values(spec.abilities).includes(build.ability));
    const pool=movePool(spec);
    assert.ok(build.moves.length>0&&build.moves.length<=4);
    assert.equal(new Set(build.moves.map(m=>m.id)).size,build.moves.length);
    for(const m of build.moves)assert.ok(pool.has(m.id),row.name+' / '+m.id);
    const opened=start([{species:index}],[mon('charizard')],'wild');
    const first=opened.teams[0][0];
    assert.ok(first.hp>0,row.name);
    const slot=first.moves.findIndex(m=>!m.disabled);
    const after=step(opened,[move(0,slot)],null);
    assert.ok(after.winner!==null||after.draw||after.turn===2,row.name);
  });
});

test('Prioritas mengalahkan Speed, imunitas dan spread cocok dengan simulator rujukan',()=>{
  const opened=start([mon('sylveon')],[mon('infernape')]);
  const first=step(opened,[move(0,2)],[move(0,2)]);
  assert.equal(first.events.find(e=>e.effect==='Quick Attack').side,0);
  assert.ok(first.events.findIndex(e=>e.effect==='Quick Attack')<first.events.findIndex(e=>e.effect==='Flare Blitz'));
  const doubles=start([mon('garchomp'),mon('rotomwash')],[mon('toxapex'),mon('incineroar')]);
  const direct=Battle.fromJSON(persist(doubles.state.battle));
  assert.ok(direct.choose('p1','move 2, move 4'));
  assert.ok(direct.choose('p2','move 3, move 4'));
  const adapted=step(doubles,[move(0,1),move(1,3)],[move(0,2),move(1,3)]);
  assert.deepEqual(combatants(Battle.fromJSON(persist(adapted.state.battle))),combatants(direct));
  const immune=start([mon('garchomp')],[mon('rotomwash')]);
  const after=step(immune,[move(0,1)],[move(0,1)]);
  assert.equal(after.teams[1][0].hp,immune.teams[1][0].hp);
  assert.ok(after.events.some(e=>e.text.includes('kebal')));
  assert.equal(doubles.teams[0][0].boosts.atk,-1,'Intimidate');
});

test('Jurus, ability dan item bentuk dapat diperoleh bersama sebelum level disetarakan',()=>{
  for(const build of builds){
    const species=battleForm(build.species);
    const released=!champions.species.get(species).isNonstandard;
    const validator=TeamValidator.get(released?'gen9championsvgc2026regmb':'gen9nationaldexag');
    // Validate a fully trained donor. Kaldera then gives every entrant the same investment and level.
    const donor={species,ability:build.ability,moves:build.moves.map(m=>m.id),item:build.requiredItem||'',
      level:100,nature:'Docile',evs:{hp:1,atk:0,def:0,spa:0,spd:0,spe:0}};
    assert.equal(validator.validateSet(donor,{}),null,build.species);
  }
});

test('Kecepatan, prioritas, dan semua nilai damage tanpa kritik cocok dengan Ninjask 0.4.0',()=>{
  const rolls=(fixture,orders,firstMove,target)=>{
    const damage=new Set();
    for(let i=0;i<160;i++){
      const teams=fixture.teams.map(side=>side.map(name=>mon(name)));
      const before=run({op:'start',kind:'trainer',teams,seed:[11,i,33,44]});
      if(fixture.speed)assert.deepEqual(before.teams.map(s=>s.map(u=>u.speed)),fixture.speed);
      const after=step(before,...orders);
      if(fixture.quickAttackBeforeFlareBlitz)assert.equal(after.events.find(e=>['Quick Attack','Flare Blitz'].includes(e.effect)).effect,'Quick Attack');
      const at=after.events.findIndex(e=>e.effect===firstMove);
      if(at<0)continue;
      const log=after.events.slice(at+1);
      const hit=log.findIndex(e=>e.effect==='damage'&&e.target_side===1&&e.target===target);
      if(hit<0||log.slice(0,hit).some(e=>e.text==='Serangan kritis!'))continue;
      const remaining=Number(/ · (\d+)\//.exec(log[hit].text)[1]);
      damage.add(before.teams[1][target].hp-remaining);
      if(fixture.earthquakeOnAlliedRotom===0)assert.equal(after.teams[0][1].hp,before.teams[0][1].hp);
    }
    return [...damage].sort((a,b)=>a-b);
  };
  const a=reference.firstMatch,b=reference.secondMatch;
  assert.deepEqual(rolls(a,[[move(0,0),move(1,2,1)],[move(0,2),move(1,2,1)]],'Flamethrower',0),a.flamethrowerOnVenusaur);
  assert.deepEqual(rolls(b,[[move(0,1),move(1,2,1)],[move(0,2),move(1,3)]],'Earthquake',0),b.earthquakeOnToxapexAfterIntimidate);
});

test('Barang tas menghabiskan giliran, diperiksa server dan berlaku sebelum jurus lawan',()=>{
  const initial=start([mon('toxapex')],[mon('rotomwash')],'wild');
  const sim=Battle.fromJSON(initial.state.battle);
  sim.p1.active[0].hp=35;
  initial.state.battle=sim.toJSON();
  const bag=[{actor:0,action:'potion',target:0}];
  const copy=persist(initial.state);
  assert.deepEqual(valid(initial,0,bag),{ok:true});
  assert.deepEqual(persist(initial.state),copy);
  const after=step(initial,bag,[move(0,3)]);
  assert.equal(after.teams[0][0].hp,55);
  assert.equal(after.teams[0][0].moves[0].pp,initial.teams[0][0].moves[0].pp);
  assert.ok(after.events[0].text.includes('potion'));
  assert.ok(after.events.some(e=>e.effect==='Protect'));
  const thrown=step(after,[{actor:0,action:'ball',target:0}],[move(0,0)]);
  assert.ok(thrown.events[0].text.includes('lolos'));
  assert.ok(thrown.events.some(e=>e.effect==='Hydro Pump'));
  assert.throws(()=>valid(start([mon('toxapex')],[mon('rotomwash')],'pvp'),0,bag));
  assert.throws(()=>valid(start([mon('toxapex')],[mon('rotomwash')],'wild'),0,bag));
});

test('Held item, Mega, validasi target dan pilihan PvP tetap benar setelah muat ulang',()=>{
  const duel=start([mon('charizard','charizarditex'),mon('venusaur')],[mon('toxapex'),mon('infernape')],'pvp');
  assert.equal(duel.teams[0][0].canMegaEvo,'Charizard-Mega-X');
  const left=[move(0,0,0,{gimmick:'mega'}),move(1,0)];
  const right=[move(0,2),move(1,0)];
  assert.throws(()=>valid(duel,0,[move(0,0,0,{target_side:0}),move(1,0)]));
  assert.throws(()=>valid(duel,0,[move(0,19),move(1,0)]));
  assert.deepEqual(valid(duel,0,left),{ok:true});
  const live=step(duel,left,right);
  const restored=step(persist(duel),left,right);
  assert.deepEqual(persist(restored),persist(live));
  assert.equal(live.teams[0][0].form,'Charizard-Mega-X');
  assert.equal(live.teams[0][0].ability,'Tough Claws');
  assert.ok(stones.every(s=>s.price===350&&s.kind==='held'&&champions.items.get(s.id).megaStone));
  const fast=start([mon('sylveon','choicescarf')],[mon('toxapex')]);
  const locked=step(fast,[move(0,0)],[move(0,2)]);
  assert.ok(locked.teams[0][0].moves[1].disabled);
});

test('Commander melewati sekutu di dalam Dondozo sampai dapat bergerak lagi',()=>{
  const ids=builds.filter(s=>s.species.startsWith('tatsugiri'));
  const commanding=ids.find(s=>s.ability==='Commander');
  assert.ok(commanding);
  const duel=start([mon('dondozo'),mon(commanding.species)],[mon('toxapex'),mon('rotomwash')]);
  assert.equal(duel.teams[0][1].canAct,false);
  assert.deepEqual(valid(duel,0,[move(0,0)]),{ok:true});
  assert.ok(step(duel,[move(0,0)],null).turn>=2);
});

test('PP habis membuka Struggle dan Full Heal menghapus status sebelum aksi lawan',()=>{
  const initial=start([mon('toxapex')],[mon('rotomwash')],'wild');
  const sim=Battle.fromJSON(initial.state.battle);
  const user=sim.p1.active[0];
  user.setStatus('brn');
  for(const slot of user.moveSlots)slot.pp=0;
  initial.state.battle=sim.toJSON();
  const after=step(initial,[{actor:0,action:'full_heal',target:0}],[move(0,3)]);
  assert.equal(after.teams[0][0].status,'');
  assert.equal(after.teams[0][0].moves[0].name,'Struggle');
  const struggled=step(after,[move(0,0)],[move(0,2)]);
  assert.ok(struggled.events.some(e=>e.effect==='Struggle'));
  assert.ok(struggled.teams[0][0].hp<after.teams[0][0].hp);
});
