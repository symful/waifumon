'use strict';

const {Battle} = require('pokemon-showdown/dist/sim');
const {champions,moveInfo,battleForm} = require('./catalog.cjs');
const builds = require('../../public/battle-data.json');
const medicine={potion:20,super_potion:60,hyper_potion:120,max_potion:Infinity};
const items=new Set([...Object.keys(medicine),'full_heal','ball','run']);
const stats={atk:'Attack',def:'Defense',spa:'Sp. Atk',spd:'Sp. Def',spe:'Speed',accuracy:'akurasi',evasion:'evasion'};
const ailments={brn:'terbakar',par:'lumpuh',psn:'keracunan',tox:'keracunan berat',slp:'tertidur',frz:'membeku'};

function check(value,message){if(!value)throw new Error(message);}
function start(req){
  const {teams,kind}=req;
  check(['wild','trainer','pvp'].includes(kind),'Jenis pertandingan tidak dikenal.');
  check(Array.isArray(teams)&&teams.length===2&&teams.every(s=>Array.isArray(s)&&[1,2].includes(s.length)),'Jumlah Pokémon aktif tidak sesuai.');
  check(teams[0].length===teams[1].length,'Kedua pihak harus membawa jumlah Pokémon yang sama.');
  const doubles=teams.some(t=>t.length===2);
  const formatid=doubles?'gen9championsdoublescustomgame':'gen9championscustomgame';
  const b=new Battle({formatid,seed:req.seed});
  teams.forEach((rows,i)=>{
    const team=rows.map(row=>{
      const build=builds[row.species];
      check(build,'Spesies tidak tersedia.');
      const held=row.item||build.requiredItem;
      const item=held?champions.items.get(held):null;
      check(!item||item.exists,'Held item tidak tersedia.');
      check(!build.requiredItem||item?.name===build.requiredItem,'Wujud ini harus memegang '+build.requiredItem+'.');
      return {species:battleForm(build.species),ability:build.ability,moves:build.moves.map(m=>m.id),item:item?.name||'',
        level:50,nature:'Serious',evs:{hp:0,atk:0,def:0,spa:0,spd:0,spe:0}};
    });
    b.setPlayer('p'+(i+1),{name:i?'Lawan':'Partner',team});
  });
  if(b.requestState==='teampreview')b.makeChoices(...teams.map(t=>t.length===2?'team 12':'team 1'));
  return project(b,{kind,ids:teams.map(t=>t.map(u=>u.species))});
}

function canAct(unit){return unit?.hp>0&&!unit.volatiles.commanding;}
function choicesFor(b,mon,target){
  const result=[];
  for(const side of b.sides)for(const [index,unit] of side.active.entries()){
    if(unit?.hp>0&&!unit.volatiles.commanding&&b.validTarget(unit,mon,target))result.push({target_side:side.n,target:index});
  }
  return result;
}
function cpuOrders(b,side){
  const orders=[];
  for(const [actor,mon] of side.active.entries()){
    if(!canAct(mon))continue;
    const request=mon.getMoveRequestData();
    const possible=[];
    request.moves.forEach((move,slot)=>{
      if(move.disabled||move.pp===0)return;
      const target=move.target||b.dex.moves.get(move.id).target;
      let options=b.actions.targetTypeChoices(target)?choicesFor(b,mon,target):[];
      const foes=options.filter(o=>o.target_side!==side.n);
      if(foes.length)options=foes;
      if(!options.length&&b.actions.targetTypeChoices(target)&&side.active.length>1)return;
      const aim=options.length?b.sample(options):{};
      const order={actor,action:'move',slot,...aim};
      possible.push(order);
      if(b.dex.moves.get(move.id).category!=='Status')possible.push(order);
    });
    if(possible.length){
      const order=b.sample(possible);
      if(request.canMegaEvo&&orders.every(o=>!o.gimmick))order.gimmick='mega';
      orders.push(order);
    }else{
      orders.push({actor,action:'auto'});
    }
  }
  return orders;
}
function submit(b,sideIndex,orders,meta,allowCpu){
  const side=b.sides[sideIndex];
  check(side,'Pihak pemesan salah.');
  const cpu=orders==null&&allowCpu;
  if(cpu)orders=cpuOrders(b,side);
  check(Array.isArray(orders)&&orders.length===side.active.filter(canAct).length,'Pilih satu aksi untuk setiap Pokémon aktif.');
  const sorted=[...orders].sort((a,c)=>a.actor-c.actor);
  const bags=[];
  for(const o of sorted){
    check(Number.isInteger(o.actor)&&o.actor===side.getChoiceIndex(),'Pelaku aksi tidak tersedia.');
    const mon=side.active[o.actor];
    if(o.action==='auto'&&cpu){check(side.chooseMove(),side.choice.error);continue;}
    if(items.has(o.action)){
      check(meta.kind==='wild','Tas hanya dapat dipakai saat bertemu Pokémon liar.');
      const recipient=(o.action==='ball'||o.action==='run'?b.sides[1-sideIndex]:side).active[o.target];
      check(recipient?.hp>0,'Target item tidak tersedia.');
      if(o.action in medicine)check(recipient.hp<recipient.maxhp,'HP target masih penuh.');
      if(o.action==='full_heal')check(recipient.status||recipient.volatiles.confusion,'Target tidak memiliki gangguan status.');
      side.choice.actions.push({choice:'pass',pokemon:mon});
      bags.push({o,mon,recipient});
      continue;
    }
    check(o.action==='move'&&Number.isInteger(o.slot)&&o.slot>=0,'Pilih jurus yang tersedia.');
    const request=mon.getMoveRequestData();
    const move=request.moves[o.slot];
    check(move&&!move.disabled&&move.pp!==0,'PP habis atau jurus sedang terkunci.');
    check(!o.gimmick||o.gimmick==='mega'&&request.canMegaEvo,'Mega Evolution tidak tersedia.');
    const target=move.target||b.dex.moves.get(move.id).target;
    let loc=0;
    if(b.actions.targetTypeChoices(target)){
      const aimSide=o.target_side??(1-sideIndex);
      const aim=b.sides[aimSide]?.active[o.target??0];
      if(aim?.hp>0&&!aim.volatiles.commanding&&b.validTarget(aim,mon,target))loc=mon.getLocOf(aim);
      else check(side.active.length===1&&!choicesFor(b,mon,target).length,'Target jurus tidak dapat dipilih.');
    }
    check(side.chooseMove(o.slot+1,loc,o.gimmick||''),side.choice.error||'Jurus tidak tersedia.');
  }
  check(side.isChoiceDone(),'Perintah giliran belum lengkap.');
  return bags;
}

function applyBag(b,bag){
  const {o,mon,recipient}=bag;
  const item=o.action;
  b.add('bag',mon,recipient,item);
  if(item in medicine){
    // Bag medicine restores HP directly, like an in-game trainer item.
    const healed=recipient.heal(Math.min(medicine[item],recipient.maxhp-recipient.hp));
    if(healed)b.add('-heal',recipient,recipient.getHealth,'[from] item: '+item.replaceAll('_',' '));
  }else if(item==='full_heal'){
    recipient.cureStatus();
    recipient.removeVolatile('confusion');
  }
}
function run(req){
  if(req.op==='start')return start(req);
  const state=req.state;
  check(state?.version===1&&Array.isArray(state.ids),'Sesi battle tidak dikenal.');
  const b=Battle.fromJSON(structuredClone(state.battle));
  check(!b.ended&&b.requestState==='move','Giliran ini telah selesai.');
  if(req.op==='validate'){
    submit(b,req.side,req.orders,state,false);
    return {ok:true};
  }
  check(req.op==='turn'&&Array.isArray(req.orders)&&req.orders.length===2,'Permintaan battle tidak dikenal.');
  const bags=req.orders.flatMap((orders,i)=>submit(b,i,orders,state,state.kind!=='pvp'&&i===1));
  for(const bag of bags)applyBag(b,bag);
  b.commitChoices();
  return project(b,state);
}

function eventLog(lines){
  const events=[];
  const parse=id=>{
    const m=/^p([12])([ab]): (.+)$/.exec(id||'');
    return m?{side:Number(m[1])-1,slot:m[2]==='a'?0:1,name:m[3]}:null;
  };
  let source=null;
  for(let i=0;i<lines.length;i++){
    let line=lines[i];
    if(line.startsWith('|split|')){line=lines[i+1];i+=2;}
    if(!line)continue;
    const [,kind,a,c,d,...rest]=line.split('|');
    const unit=parse(a);
    let target=unit,effect='notice',text='';
    if(kind==='move'&&unit){
      source=unit;target=parse(d)||unit;effect=c;text=unit.name+' menggunakan '+c+'.';
    }else if(kind==='bag'){
      source=unit;target=parse(c)||unit;effect=d==='ball'?'ball':d==='run'?'run':'heal';
      text=d==='run'?'Usaha kabur gagal.':d==='ball'?target.name+' lolos dari Poké Ball.':'Trainer memakai '+d.replaceAll('_',' ')+' untuk '+target.name+'.';
    }else if(kind==='-damage'&&unit){
      effect='damage';text=unit.name+' · '+c.replace(' fnt','')+' HP'+(d?.startsWith('[from]')?' ('+d.slice(7)+')':'')+'.';
    }else if(kind==='-heal'&&unit){effect='heal';text=unit.name+' pulih menjadi '+c+' HP.';}
    else if(kind==='-immune'&&unit){text=unit.name+' kebal'+(c?.includes('ability:')?' berkat '+c.split('ability: ')[1]:' terhadap serangan itu')+'.';}
    else if(kind==='-ability'&&unit){text=unit.name+' mengaktifkan '+c+'.';}
    else if(kind==='-item'||kind==='-enditem'){if(unit)text=unit.name+' memakai '+c+'.';}
    else if(kind==='-status'&&unit){text=unit.name+' '+(ailments[c]||c)+'.';}
    else if(kind==='-curestatus'&&unit){text=unit.name+' pulih dari gangguan status.';}
    else if((kind==='-boost'||kind==='-unboost')&&unit){text=(stats[c]||c)+' '+unit.name+(kind==='-boost'?' naik ':' turun ')+d+' tingkat.';}
    else if(kind==='-mega'&&unit){text=unit.name+' melakukan Mega Evolution!';}
    else if(kind==='-miss'){target=parse(c)||unit;text='Serangan meleset.';}
    else if(kind==='-crit'){text='Serangan kritis!';}
    else if(kind==='-supereffective'){text='Serangan sangat efektif!';}
    else if(kind==='-resisted'){text='Target menahan sebagian kerusakan.';}
    else if(kind==='-fail'){text='Jurus gagal.';}
    else if(kind==='cant'&&unit){text=unit.name+' tidak dapat bergerak ('+c+').';}
    else if(kind==='faint'&&unit){text=unit.name+' tumbang.';}
    else if((kind==='-activate'||kind==='-start'||kind==='-singleturn'||kind==='-end')&&unit){text=unit.name+' · '+(c||'').replace(/^(move|ability|item): /,'')+(kind==='-end'?' berakhir.':'.');}
    else if(kind==='-weather'||kind==='-fieldstart'||kind==='-fieldend'||kind==='-sidestart'||kind==='-sideend'){
      text=[a,c].filter(Boolean).join(' · ').replace(/move: /g,'')+'.';
    }
    if(text){
      const origin=(kind==='move'||kind==='bag'?unit:source)||target||{side:0,slot:0};
      target=target||origin;
      const audio=kind==='move'?'move':kind==='bag'?(d==='ball'?'missed-catch':d==='run'?'failed-run':'potion'):
        ({faint:'faint','-mega':'mega','-damage':'hit','-heal':'quiet'})[kind];
      events.push({side:origin.side,actor:origin.slot,target_side:target.side,target:target.slot,effect,text,...(audio?{audio}:{})});
    }
  }
  return events;
}
function project(b,meta){
  const events=eventLog(b.log);
  const winner=b.winner?b.sides.findIndex(s=>s.name===b.winner):null;
  const teams=b.sides.map((side,i)=>meta.ids[i].map((id,index)=>{
    const mon=side.pokemon[index];
    const request=mon.hp?mon.getMoveRequestData():{moves:[]};
    return {species:id,hp:mon.hp,maxhp:mon.maxhp,status:mon.status,ability:mon.getAbility().name,item:mon.getItem().name,
      canAct:canAct(mon),speed:mon.getStat('spe'),canEscape:mon.hasType('Ghost')||mon.hasAbility('runaway')||mon.hasItem('smokeball')||!mon.trapped,
      guaranteedEscape:mon.hasType('Ghost')||mon.hasAbility('runaway')||mon.hasItem('smokeball'),
      form:mon.species.name,types:mon.getTypes(),boosts:mon.boosts,canMegaEvo:request.canMegaEvo?mon.canMegaEvo:null,
      moves:request.moves.map(m=>{
        const move=b.dex.moves.get(m.id);
        const target=m.target||move.target;
        const targets=b.actions.targetTypeChoices(target)?choicesFor(b,mon,target):[];
        return {...moveInfo(move),pp:m.pp??1,maxpp:m.maxpp??1,target,targets,disabled:!!m.disabled};
      })};
  }));
  // History is already translated to events for the persisted battle. Keep the engine snapshot bounded.
  b.log=[];b.inputLog=[];b.sentLogPos=0;b.lastMoveLine=-1;
  const state={version:1,kind:meta.kind,ids:meta.ids,battle:b.toJSON()};
  return {state,teams,events,winner,draw:b.ended&&winner===null,turn:b.turn};
}

module.exports={run,eventLog};
if(require.main===module){
  const answer=line=>{
    try{return run(JSON.parse(line));}catch(e){return {error:e.message};}
  };
  if(process.argv.includes('--stream')){
    const rl=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
    rl.on('line',line=>process.stdout.write(JSON.stringify(answer(line))+'\n'));
  }else{
    const input=require('node:fs').readFileSync(0,'utf8').replace(/^\uFEFF/,'');
    process.stdout.write(JSON.stringify(answer(input))+'\n');
  }
}
