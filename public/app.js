import {drawField, clearField, battlePanel,setMegaArt} from './battle.js';
import {accountEndpoint,lockAccount,setRegistration} from './entry.js';
import {fieldKeyboard} from './field-input.js';
import {syncClock,clockReading,clockOrigin,clockMinutes} from './world-clock.js';
import {dailyTrainers,scheduledScene,applyScheduledPoses,placeScheduledActors} from './schedules.js';
import {loadSleepingAtlas,furnishedPixels} from './sleepers.js';
import {drawNightLights} from './town-art.js';
import {speciesPicker,fieldGuide} from './field-guide.js';
import {switchScene} from './transitions.js';
function node(tag,text,cls){
  const el=document.createElement(tag);
  if(text!==undefined)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function readout(id,value){
  const el=$(id);
  if(el.textContent!==value)el.textContent=value;
}
function button(text,fn,primary=false){
  const b=node('button',text,primary?'primary':'');b.type='button';b.addEventListener('click',fn);return b;
}
function notice(msg){
  clearTimeout(noticeTimer);$('notice').textContent=msg;
  noticeTimer=setTimeout(()=>{$('notice').textContent='';},6000);
}
async function api(path,body){
  const r=await fetch(path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok){
    const msg=(await r.json().catch(()=>({}))).error||'Permintaan gagal.';
    if(r.status===401 && engine){sessionStorage.setItem('session-message',msg);location.reload();}
    throw new Error(msg);
  }
  return r.headers.get('content-type')?.includes('json')?r.json():r.text();
}
async function save(id=area,x=engine.get_pos_x(),y=engine.get_pos_y()){
  await api('/api/save',{pos_x:x,pos_y:y,area:id,spotted_count:spotted});
}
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
function loadArea(id,x,y){
  resetStride();
  scene=scheduledScene(world.area(id),schedules,phase,cast,minute);area=id;
  screen.dataset.outside=String(Boolean(scene.area.grid));wildSign=null;
  engine.configure_scene(scene.cols,scene.rows,scene.tiles,furnishedPixels(scene,sleepAtlas),trainerRoutes());
  engine.set_residents(residentRoutes());applyScheduledPoses(engine,scene);
  engine.set_scenery_depth(scene.depth||new Uint16Array());
  if(!engine.can_stand(x,y))[x,y]=playerAt(scene.spawn);
  engine.load_area(id,x,y);
  resizeCamera();
}
async function travel(exit,walking=false){
  if(!exit||busy||state.battle||state.league)return;
  const fromMap=menuOpen&&tab==='map';
  const [x,y]=playerAt(exit.arrival);
  busy=true;panel.inert=true;
  if(!walking)mask=0;
  try{
    await save(exit.to,x,y);
    const arrive=()=>{
      cue(travelCue(scene.area.type,world.data.areas[exit.to].type,fromMap));
      loadArea(exit.to,x,y);
      menuOpen=false;tab='field';
      previousNpc=-1;walked=0;nextEncounter=120;render();
    };
    if(fromMap)await switchScene(screen,'travel',arrive);else arrive();
    if(fromMap){
      notice('Tiba di '+areaName(area)+'.');
      $('start-menu').focus({preventScroll:true});
    }
  }catch(e){mask=0;notice(e.message);}
  finally{busy=false;panel.inert=false;}
}
function atlasPortrait(id){
  const icon=node('span',undefined,'trainer-portrait');
  icon.style.backgroundPosition='0px -'+(id*4*32*2)+'px';
  icon.setAttribute('aria-hidden','true');return icon;
}
function wardrobe(){
  panel.append(node('h2','Butik Pita'),node('p','Pilih trainer untuk berganti. Menang dalam duel melawan seorang trainer akan membuka tampilannya.'));
  const list=node('div',undefined,'wardrobe');
  world.data.trainers.forEach(([name],id)=>{
    const active=id===state.profile.avatar,owned=state.profile.unlocked.includes(id);
    const location=trainerLocation(id);
    const b=button('',()=>send({op:'equip',avatar:id}));
    const text=node('span',name);text.append(node('small',active?'Dipakai':owned?'Gunakan':('Kalahkan di '+(location?.name||'Gua Prisma'))));
    b.disabled=active||!owned;b.classList.toggle('selected',active);b.append(atlasPortrait(id),text);list.append(b);
  });panel.append(list);
}
function mapPanel(){
  panel.append(node('h2','Peta Kepulauan Kaldera'),node('p','Pilih kawasan untuk teleport ke sana.'));
  const grid=node('div',undefined,'region-map');grid.setAttribute('aria-label','Denah kawasan, utara berada di atas');
  for(const [id,a] of world.data.areas.entries()){
    if(!a.grid)continue;
    const here=id===(scene.area.parent??area)||(id===9&&scene.area.type==='cave');
    const cell=button(a.name,()=>travel({to:id,arrival:a.spawn}));
    cell.style.gridColumn=a.grid[0]+2;cell.style.gridRow=a.grid[1]+1;
    if(here)cell.setAttribute('aria-current','location');grid.append(cell);
  }
  panel.append(grid,node('p','Utara Hutan Rimbun · Gua Prisma, lantai 1–6.'),node('p','Kampung Tenun · Butik Pita / Pasar Bunga · Kios Kenanga / Distrik Liga · Balai Liga.'));
}
function audioPanel(){
  panel.append(node('h2','Audio Kaldera'));
  for(const [id,label] of [['music','Musik'],['sfx','Efek suara'],['steps','Volume langkah']]){
    const row=node('label',label,'audio-level'),out=node('output'),slider=node('input');
    slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(levels[id]*100);
    slider.setAttribute('aria-label',label);out.value=slider.value+'%';
    slider.oninput=()=>{out.value=slider.value+'%';setLevels({[id]:Number(slider.value)/100});};
    if(id==='sfx')slider.onchange=()=>cue('select');
    if(id==='steps')slider.onchange=()=>footsteps(surfaceFor(scene.area.type,engine.terrain()),running);
    row.append(out,slider);panel.append(row);
  }
  const link=node('a','Buka ruang dengar');link.href='/audio.html';link.target='_blank';link.rel='noopener';
  panel.append(link);
}
function updateMuteButtons(){
  for(const control of document.querySelectorAll('[data-sound-toggle]')){
    control.textContent=levels.muted?'♪̸':'♫';
    const label=levels.muted?'Aktifkan audio':'Senyapkan audio';
    control.setAttribute('aria-label',label);control.title=label;control.setAttribute('aria-pressed',String(levels.muted));
  }
}
document.addEventListener('kaldera-volume',updateMuteButtons);updateMuteButtons();
for(const control of document.querySelectorAll('[data-sound-toggle]')){
  control.onclick=()=>{setLevels({muted:!levels.muted});if(!levels.muted)cue('select');};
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
function resizeCamera(){
  const width=screen.clientWidth,height=screen.clientHeight;
  if(!engine||!scene||!width||!height)return;
  // Show 30 tiles along the shorter edge, with a bounded framebuffer on ultrawide screens.
  let scale=Math.min(240/Math.min(width,height),640/Math.max(width,height));
  if(scene.area.grid)scale=Math.min(scale,scene.width/width,scene.height/height);
  const viewWidth=Math.max(1,Math.round(width*scale)),viewHeight=Math.max(1,Math.round(height*scale));
  if(canvas.width===viewWidth&&canvas.height===viewHeight)return;
  engine.set_viewport(viewWidth,viewHeight);canvas.width=viewWidth;canvas.height=viewHeight;
}
new ResizeObserver(resizeCamera).observe(screen);
let frameImage;
function toggleMenu(open,nextTab='field',sound){
  if(state.battle||state.league)return;
  cue(sound===undefined?(open?(menuOpen?'select':'menu-open'):'menu-close'):sound);
  fieldOptions=null;keyboardSequence?.reset();
  menuOpen=open;tab=open?nextTab:'field';mask=0;render();
  if(open)menu.querySelector('[data-tab="'+tab+'"]')?.focus({preventScroll:true});
  else $('start-menu').focus({preventScroll:true});
}
function toggleRun(){
  running=!running;
  $('run-mode').setAttribute('aria-pressed',String(running));
  notice(running?'Berada di Mode Lari':'Berada di Mode Jalan');
}
