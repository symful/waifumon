import {drawField, clearField, battlePanel,setMegaArt} from './battle.js';
import {syncClock,clockReading,clockOrigin,clockMinutes} from './world-clock.js';
import {dailyTrainers,scheduledScene,applyScheduledPoses,placeScheduledActors} from './schedules.js';
import {loadSleepingAtlas,furnishedPixels} from './sleepers.js';
import {drawNightLights} from './town-art.js';
import {speciesPicker,fieldGuide} from './field-guide.js';
function formFormat(parent){
  const label=node('label','Format pertarungan');
  const select=node('select');select.add(new Option('Singles · 1 lawan 1',1));select.add(new Option('Doubles · 2 lawan 2',2));
  select.value=mode;select.onchange=()=>{mode=Number(select.value);};label.append(select);parent.append(label);
}
function tickClock(){
  if(!state||!scene)return;
  const reading=clockReading();
  if($('clock-time').textContent!==reading.text){
    $('clock-time').textContent=reading.text;
    $('clock-time').dateTime=reading.text;
  }
  if(screen.dataset.phase!==reading.phase){
    screen.dataset.phase=reading.phase;
    $('clock-phase').textContent=reading.label;
  }
  if(reading.minutes===minute)return;
  const phaseChanged=phase!==reading.phase;
  minute=reading.minutes;phase=reading.phase;
  if(phaseChanged)syncTheme();
  cast=dailyTrainers(schedules[phase],routines,minute);
  const next=scheduledScene(world.area(area),schedules,phase,cast,minute);
  const sameResidents=next.area.residents.length===scene.area.residents.length&&next.area.residents.every((r,i)=>r===scene.area.residents[i]);
  if(!phaseChanged&&sameResidents&&next.sleeper===scene.sleeper&&next.scheduledTrainers.length===scene.scheduledTrainers.length&&next.scheduledTrainers.every((t,i)=>t===scene.scheduledTrainers[i]))return;
  const bedroomChanged=next.sleeper!==scene.sleeper;
  scene=next;
  if(bedroomChanged)engine.replace_backdrop(furnishedPixels(scene,sleepAtlas));
  engine.refresh_cast(trainerRoutes(),residentRoutes());
  applyScheduledPoses(engine,scene);
  previousNpc=-1;
  if(menuOpen&&!state.battle&&!state.league&&!fieldOptions&&tab==='field')render();
}
async function refreshClock(){
  if(!state||clockSyncing||document.hidden)return;
  clockSyncing=true;
  const revision=clockRevision;
  try{
    const value=await api('/api/clock');
    if(revision===clockRevision){syncClock(value);tickClock();}
  }catch{/* The last server sample continues to advance while offline. */}
  finally{clockSyncing=false;}
}
setInterval(tickClock,300);
setInterval(refreshClock,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshClock();});
async function rest(){
  if(busy||state.battle||state.league||!mapContext().bed)return;
  busy=true;mask=0;panel.inert=true;clockRevision++;
  try{
    await save();
    const value=await api('/api/sleep',{origin_ms:clockOrigin()});
    cue('sleep');
    await switchScene(screen,'sleep',()=>{
      clockRevision++;syncClock(value);menuOpen=false;tab='field';tickClock();render();
      $('start-menu').focus({preventScroll:true});notice('Selamat pagi. Kamu bangun pukul 06:00.');
    });
  }catch(e){notice(e.message);}
  finally{busy=false;panel.inert=false;}
}
function trainerRoutes(){
  const routes=[...scene.patrols];
  if(scene.area.staff){const [id,sx,sy]=scene.area.staff;routes.push([id,sx,sy,sx,sy]);}
  return new Uint8Array(routes.flat());
}
function residentRoutes(){
  return new Uint8Array((scene.area.residents||[]).flatMap(r=>r.path));
}
function teamPanel(){
  panel.append(node('h2','Tim ekspedisi'),node('p','Pilih dua partner. Pilihan pertama bertarung di Singles, keduanya turun di Doubles.'));
  const summary=node('p');panel.append(summary);
  const show=()=>{summary.textContent=selected.map((i,n)=>(n+1)+'. '+dex[i].name).join('  /  ');};show();
  speciesPicker(panel,dex,state.profile.owned,{selected,pick(id){
    const i=selected.indexOf(id);if(i>=0)selected.splice(i,1);else if(selected.length<2)selected.push(id);else notice('Lepas satu partner sebelum memilih penggantinya.');show();
  }});
  const row=node('div',undefined,'actions');row.append(button('Simpan tim',()=>send({op:'team',members:selected}),true));panel.append(row);
  panel.append(node('h3','Item pegangan'));
  const recipient=node('select'),held=node('select');recipient.setAttribute('aria-label','Pemegang item');held.setAttribute('aria-label','Item pegangan');
  for(const id of state.profile.owned)recipient.add(new Option(dex[id].name,id));
  const storeHeld=button('Simpan pegangan',()=>send({op:'hold',species:Number(recipient.value),item:held.value||null}));
  const update=()=>{const current=state.profile.held[recipient.value],fixed=dex[recipient.value].build.requiredItem;
    held.disabled=storeHeld.disabled=Boolean(fixed);
    held.replaceChildren(new Option(fixed||'Tanpa item',''));if(fixed)return;
    for(const it of stock.filter(i=>i.kind==='held'&&(state.profile.bag[i.id]||i.id===current)))held.add(new Option(it.name,it.id));
    held.value=current||'';};update();recipient.onchange=update;
  panel.append(recipient,held,storeHeld);
  panel.append(node('h3','Catatan trainer'),node('p',state.profile.owned.length+'/'+dex.length+' entri · '+state.profile.wins+' kemenangan · '+spotted+' kali terlihat'));
  panel.append(node('p','Trainer aktif · '+world.data.trainers[state.profile.avatar][0]));
  if(state.profile.titles.length)panel.append(node('p','Gelar liga · '+state.profile.titles.map(t=>divisionName[t]).join(', ')));
}
function bracket(l){
  panel.append(node('h2',divisionName[l.division]),node('p',l.players.length+'/'+l.capacity+' trainer · '+(l.format===2?'Doubles':'Singles')));
  if(!l.rounds.length){
    if(l.division==='duel'){panel.append(node('p','Bagikan kode ini kepada lawan.'),node('code',l.code));}
    panel.append(node('p','Peserta · '+l.players.join(', ')),button('Tinggalkan antrean',()=>send({op:'leave'})));
  }else{
    for(const [index,round] of l.rounds.entries()){
      panel.append(node('h3','Ronde '+(index+1)));
      for(const match of round) panel.append(node('p',match.players.join(' vs ')+(match.winner===null?' · berlangsung':' · '+match.players[match.winner]+' menang')));
    }
    if(l.champion)panel.append(node('h3','Juara · '+l.champion));
    else panel.append(node('p','Ronde berikutnya dimulai saat semua duel selesai.'));
  }
}
function leaguePanel(){
  panel.append(node('h2','Liga multiplayer'),node('p','Tantang teman dengan kode atau daftar ke turnamen. Braket dimulai saat seluruh kursi terisi.'));
  formFormat(panel);
  const privateRow=node('div',undefined,'actions');
  privateRow.append(button('Buat duel privat',()=>send({op:'join',division:'duel',format:mode}),true));panel.append(privateRow);
  const label=node('label','Kode lawan');const code=node('input');code.placeholder='8 karakter';code.maxLength=8;label.append(code);panel.append(label);
  const row=node('div',undefined,'actions');row.append(button('Gabung duel',()=>send({op:'join',division:'duel',format:mode,code:code.value.trim()})));panel.append(row);
  panel.append(node('h3','Master Series'));
  const series=node('div',undefined,'actions');
  for(const [div,n] of [['gym',2],['elite',4],['masters',8]])series.append(button(divisionName[div]+' · '+n,()=>send({op:'join',division:div,format:mode})));
  panel.append(series);
}
function moveFrame(){
  if(state.battle){readout('hud','Arena · pertarungan bergilir');readout('coords','');return;}
  placeScheduledActors(engine,scene,clockMinutes());
  if(wildSign&&performance.now()>=wildSign.until)forgetSign();
  if(menuOpen||busy||enteringBattle||state.league){
    engine.update_ambient();
    if(state.league){readout('hud','Lobi turnamen');readout('coords','');}
    return;
  }
  const x=engine.get_pos_x(),y=engine.get_pos_y();
  engine.set_input(tab==='field' && !busy?(mask|(running?16:0)):0);engine.update();
  const {tile,npc,resident,slot,exit,service,bed}=mapContext();
  if(npc>=0&&previousNpc!==npc)spotted++;
  previousNpc=npc;
  const moved=Math.hypot(engine.get_pos_x()-x,engine.get_pos_y()-y);
  if(moved>.03&&(mask&15))countStride(moved,surfaceFor(scene.area.type,tile),running);
  if(outward(exit,mask)){travel(exit,true);return;}
  if(wildSign&&Math.hypot(x+8-wildSign.x,y+13-wildSign.y)>90)forgetSign();
  const trace=traces[scene.area.type];
  const inHabitat=scene.area.habitat.length&&encounterTile(scene.area.type,tile);
  if(wildSign&&inHabitat&&moved>0&&performance.now()>wildSign.ready&&Math.hypot(x+8-wildSign.x,y+13-wildSign.y)<9){
    send({op:'encounter',kind:'wild',format:mode});return;
  }
  if(!wildSign && inHabitat && moved>0){
    walked+=moved;
    if(walked>=nextEncounter){
      walked=0;nextEncounter=160+Math.random()*180;
      const dx=engine.get_pos_x()-x,dy=engine.get_pos_y()-y;
      for(const [ox,oy] of [[dx/moved*14,dy/moved*14],[10,0],[-10,0],[0,10],[0,0]]){
        const sx=engine.get_pos_x()+ox,sy=engine.get_pos_y()+oy;
        if(!engine.can_stand(sx,sy))continue;
        wildSign={x:sx+8,y:sy+13,ready:performance.now()+650,until:performance.now()+10000};
        engine.mark_wild(wildSign.x,wildSign.y);cue('wild-sign');notice(trace?.[1]||'Rumput di dekatmu bergoyang…');break;
      }
    }
  }
  readout('coords',Math.round(x)+', '+Math.round(y));
  const opponent=npc<0?'':world.data.trainers[scene.patrols[npc][0]][0];
  if(slot>=0)engine.draw_actor_alert(slot);
  readout('interact',(exit?'Ke '+areaName(exit.to):service?'Gunakan konter':bed?'Tempat tidur':npc>=0?'Bicara · '+opponent:resident?'Bicara · '+resident.name:nearSign()?'Periksa tanda !':'Jelajah')+' · E');
  readout('hud',exit?exit.label+' · '+areaName(exit.to):service?scene.area.clerk.name+' · '+areaName(area):npc>=0?opponent+' · '+scene.area.activities[npc]:resident?resident.name:nearSign()?'Ada Pokémon di sekitar sini':
    ['Tanah','Dinding','Es · momentum','Arus →','Jalan','Konter','Tangga naik','Tangga turun','Rumput tinggi','Jembatan','Air','Tebing','Padang','Kebun','Lantai hutan','Pelataran','Pasir','Batu gunung','Tanah merah','Batu gua'][tile]||'Jalur gua');
}
