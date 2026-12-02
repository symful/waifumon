'use strict';

const { Dex, toID } = require('pokemon-showdown/dist/sim');
const champions = Dex.mod('champions');

// Each candidate must occur in this species' learnset. Order specifies the preferred moveset.
const sets = {
  charizard: ['flamethrower','airslash','heatwave','protect'],
  venusaur: ['petalblizzard','sludgebomb','sleeppowder','gigadrain'],
  toxapex: ['venoshock','toxic','recover','surf'],
  garchomp: ['dragonclaw','earthquake','rockslide','swordsdance'],
  tyranitar: ['rockslide','crunch','stoneedge','protect'],
  rotomwash: ['hydropump','thunderbolt','willowisp','protect'],
  sylveon: ['hypervoice','moonblast','quickattack','protect'],
  infernape: ['machpunch','closecombat','flareblitz','fakeout'],
  incineroar: ['fakeout','darkestlariat','flareblitz','protect'],
  whimsicott: ['tailwind','moonblast','gigadrain','encore'],
  shedinja: ['shadowsneak','xscissor','willowisp','protect'],
  wobbuffet: ['counter','mirrorcoat','encore','destinybond'],
  smeargle: ['spore','fakeout','followme','wideguard'],
  mew: ['psychic','aurasphere','nastyplot','recover'],
  ninjask: ['xscissor','aerialace','swordsdance','protect'],
  genesect: ['bugbuzz','flashcannon','technoblast','thunderbolt'],
  greninjabond: ['watershuriken','hydropump','darkpulse','icebeam'],
  ditto: ['transform']
};
const abilities = {
  incineroar:'Intimidate', toxapex:'Merciless', sylveon:'Pixilate', infernape:'Iron Fist',
  garchomp:'Rough Skin', venusaur:'Overgrow', whimsicott:'Prankster', ditto:'Imposter',
  politoed:'Drizzle', ninetalesalola:'Snow Warning', clefable:'Magic Guard'
};
const utility = ['spore','ragepowder','tailwind','quiverdance','swordsdance','nastyplot','bulkup','calmmind','thunderwave','willowisp','recover','roost','protect'];
const avoid = new Set(['explosion','selfdestruct','mistyexplosion','steelbeam','finalgambit','futuresight','doomdesire','dreameater','lastresort','belch','burnup','fling','focuspunch','shelltrap','snore','present','naturalgift','poltergeist','falseswipe','holdback','synchronoise','skydrop','lastrespects','ragefist']);
const preferredMoves = new Set(['earthquake','rockslide','icywind','heatwave','dazzlinggleam','surf','extremespeed','aquajet','machpunch','bulletpunch','shadowsneak','iceshard','suckerpunch','quickattack']);
function moveInfo(move){
  return {id:move.id,name:move.name,type:move.type,category:move.category,power:move.basePower,
    accuracy:move.accuracy===true?null:move.accuracy,priority:move.priority,target:move.target,pp:move.pp};
}
function battleSpecies(row){
  const names=[row.showdown,row.slug,row.name].filter(Boolean);
  const choices=names.map(x=>champions.species.get(x)).filter(x=>x.exists&&(!row.national||x.num===row.national));
  if(!choices.length)throw Error('Unrecognized Showdown species '+names.join(' / '));
  return choices[0];
}
function battleForm(id){
  return {xerneasneutral:'xerneas',miniormeteor:'minior'}[id]||id;
}
function movePool(sp){
  // Champions has a dedicated learnset for released forms. Extend the roster outside its release list
  // using the latest learnset for that species, including moves available in earlier generations.
  const form=battleForm(sp.id);
  const origin=champions.species.get(form).isNonstandard?Dex:champions;
  const pool=origin.species.getMovePool(form,true);
  if(sp.id==='smeargle'&&pool.has('sketch')){
    for(const id of sets.smeargle)if(!origin.moves.get(id).flags.nosketch)pool.add(id);
  }
  return pool;
}
function makeEntry(row){
  const sp=battleSpecies(row);
  const pool=movePool(sp);
  const selected=[];
  const choose=id=>{if(id&&pool.has(id)&&!selected.includes(id)&&selected.length<4)selected.push(id);};
  for(const id of sets[sp.id]||[])choose(id);
  const physical=sp.baseStats.atk>=sp.baseStats.spa;
  const usable=[...pool].map(id=>champions.moves.get(id)).filter(m=>m.exists&&!m.isZ&&!m.isMax&&m.category!=='Status'&&!avoid.has(m.id));
  const score=m=>{
    let power=Math.min(100,m.basePower||((m.damage||m.damageCallback)?65:45));
    if(m.multihit)power=Math.min(95,power*(typeof m.multihit==='number'?m.multihit:3));
    if(m.flags.charge||m.flags.recharge||m.selfdestruct)power*=0.4;
    const stat=m.category==='Physical'?sp.baseStats.atk:sp.baseStats.spa;
    return power*(m.accuracy===true?1:m.accuracy/100)*(stat/Math.max(sp.baseStats.atk,sp.baseStats.spa))+(preferredMoves.has(m.id)?8:0);
  };
  usable.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id));
  for(const t of sp.types)choose(usable.find(m=>m.type===t)?.id);
  choose(usable.find(m=>m.priority>0&&score(m)>30)?.id);
  const utilityOptions=utility.filter(id=>!(physical&&id==='nastyplot')&&!(!physical&&id==='swordsdance'));
  choose(utilityOptions.find(id=>pool.has(id)));
  for(const m of usable)if(!selected.some(id=>champions.moves.get(id).type===m.type))choose(m.id);
  for(const m of usable)choose(m.id);
  for(const id of pool)if(champions.moves.get(id).exists)choose(id);
  if(!selected.length)throw Error('Empty learnset '+sp.id);
  let ability=abilities[sp.id]||sp.abilities[0];
  if(!Object.values(sp.abilities).includes(ability))ability=sp.abilities[0];
  const stats=Object.fromEntries(Object.entries(sp.baseStats).map(([key,n])=>[key,key==='hp'?(sp.maxHP??n+75):n+20]));
  const entry={species:sp.id,ability,types:sp.types,stats,moves:selected.map(id=>moveInfo(champions.moves.get(id)))};
  if(sp.requiredItem)entry.requiredItem=sp.requiredItem;
  return entry;
}
module.exports={Dex,champions,toID,makeEntry,moveInfo,movePool,battleForm};
if(require.main===module){
  const fs=require('node:fs');
  const path=require('node:path');
  const pub=path.resolve(__dirname,'../../public');
  const roster=JSON.parse(fs.readFileSync(path.join(pub,'roster.json')));
  const data=roster.map(makeEntry);
  fs.writeFileSync(path.join(pub,'battle-data.json'),'[\n'+data.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n');
  const available=new Set(data.map(row=>row.species));
  const stones=champions.items.all().filter(item=>item.megaStone).flatMap(item=>{
    const names=Object.keys(item.megaStone).filter(name=>available.has(toID(name)));
    if(!names.length)return [];
    return [{id:item.id,name:item.name,kind:'held',price:350,effect:'Memungkinkan '+names.join(' atau ')+' melakukan Mega Evolution.'}];
  });
  fs.writeFileSync(path.join(pub,'mega-stones.json'),'[\n'+stones.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n]\n');
  console.log('Movesets checked: '+data.length);
}
