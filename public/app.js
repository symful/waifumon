import {giftShelf,trainerDex} from './trainer-album.js';
import {loadWorld, interaction, outward, playerAt} from './world.js?v=cast1';
import {drawField, clearField, battlePanel,setMegaArt} from './battle.js';
import {accountEndpoint,lockAccount,setRegistration} from './entry.js';
import {fieldKeyboard} from './field-input.js';
import {syncClock,clockReading,clockOrigin,clockMinutes} from './world-clock.js?v=cast1';
import {dailyTrainers,scheduledScene,applyScheduledPoses,placeScheduledActors} from './schedules.js';
import {loadSleepingAtlas,furnishedPixels} from './sleepers.js';
import {drawNightLights} from './town-art.js';
import {battleBackdrop} from './arenas.js?v=cast1';
import {encounterTile} from './habitat.js';
import {speciesPicker,fieldGuide} from './field-guide.js';
import {switchScene} from './transitions.js';
import {cue,playTheme,levels,setLevels,countStride,resetStride,footsteps,indexMoves} from './game-audio.js';
import {themeFor,surfaceFor,travelCue} from './soundscape.js?v=cast1';
import {createDialogue} from './dialogue.js?v=emotes1';
import {playerSpeaker,trainerSpeaker,trainerConversation,residentConversation,clerkConversation} from './dialogue-content.js?v=emotes1';

const $ = id => document.getElementById(id);
const canvas=$('gba'), ctx=canvas.getContext('2d'), panel=$('panel');
let world, scene;
let stock=[],gifts=[],giftTarget=null,albumTrainer=1,refreshAlbum=null;
let schedules,routines,cast,sleepAtlas,phase,minute,clockRevision=0,clockSyncing=false;
const areaName=id=>world.data.areas[id].name;
const divisionName={duel:'Duel privat',gym:'Gym',elite:'Elite Four',masters:'Masters Eight'};
let engine, memory, dex, state, area=0, spotted=0, previousNpc=-1;
let mask=0, tab='field', mode=1, busy=false, polling=false, selected=[];
let last=0, carry=0, noticeTimer, nextEncounter=0, walked=0;
let commandVersion=0;
let menuOpen=false, wildSign=null, enteringBattle=false;
let counterMenu=null;
let running=false,keyboardSequence=null,fieldOptions=null;
const screen=$('game');
const menu=$('menu');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const dialogue=createDialogue($('dialogue'),{
  onLine:()=>cue('dialogue'),
  onClose:()=>{mask=0;$('interact').focus({preventScroll:true});},
});
const arenaStyle=new URLSearchParams(location.search).get('visual');
const traces={
  cave:[0,'Kerikil bergeser di dekatmu…'],beach:[16,'Pasir bergerak di antara cangkang…'],
  mountain:[17,'Batu kecil bergulir dari lereng…'],badlands:[18,'Debu berputar di tanah retak…'],
  falls:[14,'Pakis di tepi telaga berdesir…'],upland:[12,'Bunga aster di dekatmu bergoyang…']
};
const keys={ArrowUp:1,KeyW:1,ArrowDown:2,KeyS:2,ArrowLeft:4,KeyA:4,ArrowRight:8,KeyD:8};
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
function accept(s){
  const changed=JSON.stringify(s)!==JSON.stringify(state);
  if(state&&s.battle&&state.battle?.id!==s.battle.id)cue('encounter');
  if(state?.battle?.id!==s.battle?.id){clearTimeout(noticeTimer);$('notice').textContent='';}
  if(s.battle||s.league){dialogue.close();counterMenu=null;menuOpen=false;tab='field';fieldOptions=null;keyboardSequence?.reset();}
  state=s;
  if(changed){selected=[...s.profile.team];render();}
}
function syncTheme(){
  if(!scene||!state)return;
  const b=state.battle,id=b?.area??(b?.kind==='pvp'?17:area);
  playTheme(themeFor(world.data.areas[id].type,id,phase,b));
}
async function send(cmd){
  if(busy) return;
  commandVersion++;
  busy=true;mask=0;panel.inert=true;
  try{
    if(cmd.op==='encounter'){
      forgetSign();enteringBattle=true;screen.classList.add('encounter-start');
      await new Promise(resolve=>setTimeout(resolve,window.matchMedia('(prefers-reduced-motion: reduce)').matches?20:420));
    }
    if(['buy','buy_gift','give_gift','equip','encounter','join'].includes(cmd.op))await save();
    accept(await api('/api/game',cmd));
    if(cmd.op==='equip'){cue('outfit');notice('Sekarang kamu memakai '+world.data.trainers[state.profile.avatar][0]+'.');}
    if(cmd.op==='buy'){cue('shop');notice('Item masuk ke tas.');}
    if(cmd.op==='buy_gift'){cue('shop');notice('Hadiah masuk ke tas.');}
    if(cmd.op==='give_gift'){
      const g=gifts.find(item=>item.id===cmd.item);
      const actor=trainerSpeaker(cmd.trainer,world.data.trainers[cmd.trainer][0],state.profile.affection);
      const player=playerSpeaker($('player-name').textContent,state.profile.avatar);
      toggleMenu(false);
      dialogue.open({cast:[player,actor],lines:[
        [0,1,'Aku membawakan '+g.name+' untukmu.','wave'],
        [1,0,g.trainer===cmd.trainer?g.reply:'Terima kasih sudah memikirkanku. Akan kusimpan baik-baik.',g.trainer===cmd.trainer?'relief':'shy'],
      ]});
    }
    if(cmd.op==='team')notice('Susunan tim tersimpan.');
    if(cmd.op==='continue'){walked=0;nextEncounter=110;}
  }catch(e){notice(e.message);try{accept(await api('/api/game'));}catch{}}
  finally{busy=false;panel.inert=false;enteringBattle=false;screen.classList.remove('encounter-start');}
}
function formFormat(parent){
  const label=node('label','Format pertarungan');
  const select=node('select');select.add(new Option('Singles · 1 lawan 1',1));select.add(new Option('Doubles · 2 lawan 2',2));
  select.value=mode;select.onchange=()=>{mode=Number(select.value);};label.append(select);parent.append(label);
}
function mapContext(){
  const place=interaction(scene,engine.get_pos_x(),engine.get_pos_y());
  const slot=place.exit||place.bed ? -1 : engine.nearest_actor(Boolean(place.service));
  const trainers=scene.patrols.length,hasClerk=Boolean(scene.area.staff);
  const npc=slot>=0&&slot<trainers?slot:-1;
  const resident=scene.area.residents?.[slot-trainers-Number(hasClerk)];
  const service=scene.area.selfService?place.service:hasClerk&&slot===trainers?scene.area.type:undefined;
  return {...place,service,slot,npc,resident,tile:engine.terrain()};
}
function trainerLocation(id){
  const assignment=cast.find(t=>t.path[0]===id);
  return assignment&&world.data.areas[assignment.area];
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
  if(menuOpen&&tab==='trainers'&&refreshAlbum)refreshAlbum(minute);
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
  dialogue.close();
  counterMenu=null;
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
  panel.append(grid,node('p','Utara Hutan Rimbun · Gua Prisma, lantai 1–6.'),node('p','Pusat Kota · Rumah Kado (timur) / Kampung Tenun · Butik Pita / Pasar Bunga · Kios Kenanga / Distrik Liga · Balai Liga.'));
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
function fieldPanel(){
  const {tile,npc,exit,service,bed}=counterMenu?{service:counterMenu}:mapContext();
  if(bed){
    const message=scene.sleeper==null?'Beristirahat sampai pukul 06:00?':world.data.trainers[scene.sleeper][0]+' sedang tidur. Gunakan alas tidur tamu sampai 06:00?';
    panel.append(node('h2','Tempat tidur'),node('p',message),button('Tidur sampai 06:00',rest,true),button('Kembali',()=>toggleMenu(false)));
    return;
  }
  if(service&&scene.area.clerk){const clerk=scene.area.clerk;panel.append(node('h3',clerk.name+' · '+clerk.role),node('p',clerk.line));}
  if(service==='giftshop'){
    giftShelf(panel,{catalog:gifts,profile:state.profile,names:world.data.trainers,choose:g=>send({op:'buy_gift',item:g.id})});return;
  }
  if(service==='boutique'){wardrobe();return;}
  if(service==='hall'){leaguePanel();return;}
  if(service==='shop'){
    panel.append(node('h2','Kios Kenanga'));
    const select=node('select');select.setAttribute('aria-label','Barang kios');
    for(const entry of stock)select.add(new Option(entry.name+' · '+entry.price+' koin',entry.id));
    const desc=node('p'),buy=button('Beli',()=>send({op:'buy',item:select.value}),true);
    const show=()=>{const it=stock.find(i=>i.id===select.value);desc.textContent=it.effect;buy.disabled=it.price>state.profile.coins;};
    select.onchange=show;show();panel.append(select,desc,buy);
  }else if(exit){
    panel.append(node('h2',areaName(exit.to)),button('Ke '+areaName(exit.to)+' →',()=>travel(exit),true));
  }else{
    panel.append(node('h2',areaName(area)));
    if(npc>=0){
      const trainer=scene.patrols[npc][0],name=world.data.trainers[trainer][0];
      panel.append(node('p',name+' sedang '+scene.area.activities[npc]+'.'));
      formFormat(panel);panel.append(button('Tantang '+name,()=>send({op:'encounter',kind:'trainer',format:mode,npc,trainer}),true));return;
    }
    if(scene.area.parent!=null){
      panel.append(node('p',scene.area.clerk?scene.area.clerk.activity+' Dekati konternya untuk berbicara.':scene.area.description));
      if(scene.area.type==='home'&&!scene.patrols.length){
        const owner=scene.area.owner,work=trainerLocation(owner);
        if(scene.sleeper===owner)panel.append(node('p',world.data.trainers[owner][0]+' sedang tidur.'));
        else if(work)panel.append(node('p',world.data.trainers[owner][0]+' sedang berada di '+work.name+'.'));
      }
      return;
    }
    panel.append(node('p',scene.area.type==='cave'?'Ikuti lorong dan tangga. Es mempertahankan kecepatanmu.':
      scene.exits.map(e=>e.label+' · '+areaName(e.to)).join(' / ')));
    formFormat(panel);
    const row=node('div',undefined,'actions');
    if(scene.area.habitat.length&&encounterTile(scene.area.type,tile)){
      row.append(button('Cari Pokémon liar',()=>send({op:'encounter',kind:'wild',format:mode}),npc<0));panel.append(row);
    }
  }
  panel.append(node('h3','Tas trainer'),node('p',state.profile.balls+' Poké Ball · '+state.profile.potions+' Potion'));
  panel.append(node('p','WASD atau panah untuk bergerak, Shift untuk berganti mode jalan atau lari, E untuk berinteraksi.','notes'));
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
function affectionForm(settings){
  const form=node('form');
  form.setAttribute('aria-label','Atur affection');
  const trainerLabel=node('label','Atur affection per trainer');
  const trainer=node('select');
  trainer.name='trainer';
  for(const [id,name] of settings.trainers)trainer.add(new Option(name,id));
  if(settings.selected!==undefined)trainer.value=String(settings.selected);
  const heartLabel=node('label','Affection');
  const hearts=node('select');
  hearts.name='hearts';
  for(let n=0;n<=5;n++)hearts.add(new Option(n+' hati',n));
  const showLevel=()=>{
    settings.selected=Number(trainer.value);
    hearts.value=String(settings.levels[settings.selected]??0);
  };
  trainer.onchange=showLevel;
  showLevel();
  trainerLabel.append(trainer);heartLabel.append(hearts);
  const apply=node('button','Simpan affection');apply.type='submit';
  form.append(trainerLabel,heartLabel,apply);
  form.onsubmit=e=>{
    e.preventDefault();
    chooseOption(settings.choice,Number(hearts.value),Number(trainer.value));
  };
  return form;
}
function render(){
  if(!state||!engine)return;
  syncTheme();
  engine.set_avatar(state.profile.avatar||0);
  screen.classList.toggle('in-battle',Boolean(state.battle));
  screen.classList.toggle('in-league',Boolean(state.league));
  const visible=Boolean(menuOpen||state.battle||state.league);
  screen.classList.toggle('menu-open',visible);
  menu.hidden=!visible;
  $('start-menu').setAttribute('aria-expanded',String(visible));
  $('area-title').textContent=state.battle?(state.battle.kind==='pvp'?'Arena liga':'Arena Kaldera'):areaName(area);
  $('wallet').textContent=state.profile.coins+' koin';
  $('tabs').hidden=Boolean(state.battle||state.league||fieldOptions);$('save').hidden=Boolean(fieldOptions);panel.replaceChildren();
  refreshAlbum=null;
  if(state.battle){
    mask=0;
    const origin=state.battle.area??(state.battle.kind==='pvp'?17:area);
    const backdrop=arenaStyle==='forge'?'/art/forge/arena.png':arenaStyle==='codex'?'/art/kaldera.png':battleBackdrop(origin,state.battle.id,world.data.areas[origin]);
    $('battlefield').style.backgroundImage='url("'+backdrop+'"), url("/art/kaldera.png")';
    const battleDex=state.battle.legacy?.map((m,i)=>({...dex[i],...m}))||dex;
    drawField(state.battle,battleDex);battlePanel(panel,state.battle,battleDex,state.profile,send,stock);
    if(state.league?.champion)panel.append(node('h3','Juara '+divisionName[state.league.division]+' · '+state.league.champion));
  }else{
    clearField();
    if(fieldOptions){
      panel.append(node('h2',fieldOptions.title));
      const list=node('div',undefined,'field-options');
      if(fieldOptions.affection)list.append(affectionForm(fieldOptions.affection));
      for(const [id,label,spec] of fieldOptions.options){
        if(!spec){list.append(button(label,()=>chooseOption(id)));continue;}
        const form=node('form'),caption=node('label',label);
        const input=node(spec==='time'?'input':'select');input.required=true;
        if(spec==='time'){input.type='time';input.value=clockReading().text;}
        else for(const [value,name] of spec)input.add(new Option(name,value));
        caption.append(input);const apply=node('button',spec==='time'?'Terapkan jam':'Pindah lantai');apply.type='submit';
        form.append(caption,apply);form.onsubmit=e=>{
          e.preventDefault();const [hour,min]=input.value.split(':').map(Number);
          chooseOption(id,spec==='time'?hour*60+min:Number(input.value));
        };list.append(form);
      }
      panel.append(list);
    }else if(state.league) bracket(state.league);
    else if(tab==='team')teamPanel();
    else if(tab==='dex')fieldGuide(panel,dex,state.profile);
    else if(tab==='trainers')refreshAlbum=trainerDex(panel,{world:world.data,profile:state.profile,catalog:gifts,routines,schedules,minutes:minute,now:()=>minute,selected:albumTrainer,onSelect:id=>{albumTrainer=id;}});
    else if(tab==='give'&&giftTarget!=null)giftShelf(panel,{catalog:gifts,profile:state.profile,trainer:giftTarget,names:world.data.trainers,choose:g=>send({op:'give_gift',trainer:giftTarget,item:g.id})});
    else if(tab==='audio')audioPanel();
    else if(tab==='map')mapPanel();
    else if(menuOpen)fieldPanel();
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
}
function moveFrame(){
  if(state.battle){readout('hud','Arena · pertarungan bergilir');readout('coords','');return;}
  placeScheduledActors(engine,scene,clockMinutes());
  if(wildSign&&performance.now()>=wildSign.until)forgetSign();
  if(dialogue.active||menuOpen||busy||enteringBattle||state.league){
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
  if(slot>=0)engine.draw_actor_alert(slot,!reducedMotion.matches);
  readout('interact',(exit?'Ke '+areaName(exit.to):service?'Gunakan konter':bed?'Tempat tidur':npc>=0?'Bicara · '+opponent:resident?'Bicara · '+resident.name:nearSign()?'Periksa tanda !':'Jelajah')+' · E');
  readout('hud',exit?exit.label+' · '+areaName(exit.to):service?(scene.area.clerk?.name||'Meja bungkus')+' · '+areaName(area):npc>=0?opponent+' · '+scene.area.activities[npc]:resident?resident.name:nearSign()?'Ada Pokémon di sekitar sini':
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
function loop(time){
  carry+=Math.min(80,time-last);last=time;
  const advanced=carry>=1000/60;
  while(carry>=1000/60){moveFrame();carry-=1000/60;}
  if(!state.battle&&advanced){
    const {width,height}=canvas;
    const ptr=engine.get_buffer_ptr();
    if(!frameImage||frameImage.data.buffer!==memory.buffer||frameImage.data.byteOffset!==ptr||frameImage.width!==width||frameImage.height!==height){
      frameImage=new ImageData(new Uint8ClampedArray(memory.buffer,ptr,width*height*4),width,height);
    }
    ctx.putImageData(frameImage,0,0);
    drawNightLights(ctx,scene,engine.camera_x(),engine.camera_y(),phase,time);
  }
  requestAnimationFrame(loop);
}
$('login-error').textContent=sessionStorage.getItem('session-message')||'';sessionStorage.removeItem('session-message');
$('login-form').onsubmit=async e=>{
  e.preventDefault();
  const endpoint=accountEndpoint();if(!endpoint||$('login').disabled)return;
  lockAccount(true);
  if(!document.fullscreenElement && document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{});
  try{
    const data=await api(endpoint,{username:$('uname').value.trim(),password:$('upass').value});
    if(endpoint==='/api/register')setRegistration(false);
    keyboardSequence=fieldKeyboard(data.field_input,openFieldOptions);
    const wasmVersion='a3b2dba876a2';
    const [mod,roster,game,atlas,dayPlans,personalPlans,heads,items,stones,builds,giftCatalog]=await Promise.all([import(`./pkg/game_wasm.js?v=${wasmVersion}`),api('/roster.json'),api('/api/game'),loadWorld(true),api('/schedules.json'),api('/routines.json'),loadSleepingAtlas(),api('/items.json'),api('/mega-stones.json'),api('/battle-data.json'),api('/gifts.json'),api('/api/clock').then(syncClock),api('/art/pokemon/mega/forms.json').then(setMegaArt)]);
    stock=[...items,...stones];gifts=giftCatalog;
    indexMoves(builds);
    schedules=dayPlans;routines=new Map(personalPlans.map(r=>[r.id,r]));sleepAtlas=heads;
    const reading=clockReading();phase=reading.phase;minute=reading.minutes;cast=dailyTrainers(schedules[phase],routines,minute);
    const wasm=await mod.default({module_or_path:new URL(`./pkg/game_wasm_bg.wasm?v=${wasmVersion}`,import.meta.url)});memory=wasm.memory;dex=roster.map((m,i)=>({...m,build:builds[i]}));
    engine=new mod.GameEngine(data.pos_x,data.pos_y);area=data.area;spotted=data.spotted_count;
    world=atlas;engine.set_trainer_atlas(world.sprites);engine.set_resident_atlas(world.residentSprites);engine.set_motion_atlas(world.motionSprites);
    if(arenaStyle==='forge')$('battlefield').style.backgroundImage="url('/art/forge/arena.png')";
    loadArea(area,data.pos_x,data.pos_y);nextEncounter=130;
    $('upass').value='';$('player-name').textContent=$('uname').value.trim();
    $('entry').hidden=true;screen.hidden=false;document.body.classList.add('playing');resizeCamera();accept(game);tickClock();last=performance.now();requestAnimationFrame(loop);
  }catch(e){$('login-error').textContent=e.message;}
  finally{lockAccount(false);}
};
$('save').onclick=async()=>{if(busy)return;busy=true;$('save').disabled=true;try{await save();cue('save');notice('Posisi dan statistik tersimpan di SQLite.');}catch(e){notice(e.message);}finally{busy=false;$('save').disabled=false;}};
function toggleMenu(open,nextTab='field',sound){
  if(dialogue.active||state.battle||state.league)return;
  if(!open){counterMenu=null;giftTarget=null;}
  cue(sound===undefined?(open?(menuOpen?'select':'menu-open'):'menu-close'):sound);
  fieldOptions=null;keyboardSequence?.reset();
  menuOpen=open;tab=open?nextTab:'field';mask=0;render();
  if(open)menu.querySelector('[data-tab="'+tab+'"]')?.focus({preventScroll:true});
  else $('start-menu').focus({preventScroll:true});
}
async function openFieldOptions(sequence){
  if(busy||dialogue.active||menuOpen||state.battle||state.league)return;
  try{
    const options=await api('/api/field-input',{sequence});
    if(busy||dialogue.active||menuOpen||state.battle||state.league)return;
    fieldOptions=options;menuOpen=true;mask=0;render();cue('menu-open');
    panel.querySelector('button')?.focus({preventScroll:true});
  }catch{/* Unrecognized field input has no visible effect. */}
}
async function chooseOption(choice,value,trainer){
  if(busy||!fieldOptions)return;
  busy=true;panel.inert=true;
  try{
    const result=await api('/api/field-input',{ticket:fieldOptions.ticket,choice,value,trainer});
    if(fieldOptions?.affection)fieldOptions.affection.levels=result.state.profile.affection;
    if(result.clock){clockRevision++;syncClock(result.clock);tickClock();}
    if(result.arrival)await switchScene(screen,'travel',()=>{
      loadArea(...result.arrival);walked=0;nextEncounter=120;previousNpc=-1;toggleMenu(false,'field','teleport');
    });
    accept(result.state);notice(result.message);
  }catch(e){toggleMenu(false);notice(e.message);}
  finally{busy=false;panel.inert=false;}
}
function forgetSign(){wildSign=null;engine?.mark_wild(-1,-1);}
function nearSign(){return wildSign && encounterTile(scene.area.type,engine.terrain()) && Math.hypot(engine.get_pos_x()+8-wildSign.x,engine.get_pos_y()+13-wildSign.y)<=25;}
function speak({npc,resident,service}){
  mask=0;keyboardSequence?.reset();resetStride();
  const player=playerSpeaker($('player-name').textContent,state.profile.avatar);
  if(service&&scene.area.selfService){counterMenu=service;toggleMenu(true,'field','select');return;}
  if(resident){dialogue.open(residentConversation(player,resident));return;}
  if(service){
    const label={shop:'Lihat barang',boutique:'Coba pakaian',hall:'Lihat liga'}[service];
    dialogue.open(clerkConversation(player,service,scene.area.clerk),[
      {label,run:()=>{counterMenu=service;toggleMenu(true,'field','select');}},
    ]);
    return;
  }
  const id=scene.patrols[npc][0];
  const speaker=i=>trainerSpeaker(i,world.data.trainers[i][0],state.profile.affection);
  const partner=id===2?10:id===10?2:-1;
  const other=scene.patrols.findIndex(path=>path[0]===partner);
  const guest=other>=0&&engine.can_join_dialogue(npc,other)?speaker(partner):null;
  dialogue.open(trainerConversation(player,speaker(id),guest),[{label:'Beri hadiah',run:()=>{giftTarget=id;toggleMenu(true,'give','select');}},...[1,2].map(format=>({
    label:format===1?'Tantang · 1 lawan 1':'Tantang · 2 lawan 2',
    run:()=>{mode=format;send({op:'encounter',kind:'trainer',format,npc,trainer:id});},
  }))]);
}
function interact(){
  if(busy||dialogue.active||menuOpen||state.battle||state.league)return;
  const {exit,service,bed,npc,resident}=mapContext();
  if(exit)travel(exit);
  else if(bed)toggleMenu(true);
  else if(resident||service||npc>=0)speak({npc,resident,service});
  else if(!service&&npc<0&&nearSign())send({op:'encounter',kind:'wild',format:mode});
  else toggleMenu(true,'field',service||npc>=0?'dialogue':'menu-open');
}
$('interact').onclick=interact;
$('start-menu').onclick=()=>toggleMenu(!menuOpen);
$('close-menu').onclick=()=>toggleMenu(false);
$('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await screen.requestFullscreen();}
  catch{notice('Gunakan mode layar penuh peramban (F11).');}
};
document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Keluar layar penuh':'Aktifkan layar penuh'));
new ResizeObserver(()=>screen.style.setProperty('--command-h',(menu.offsetHeight+12)+'px')).observe(menu);
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;mask=0;selected=[...state.profile.team];render();cue('select');});
window.addEventListener('keydown',e=>{
  if(!engine)return;
  if(dialogue.active){
    if(['KeyE','KeyZ','Space','Enter'].includes(e.code)){
      const nativeButton=(e.code==='Space'||e.code==='Enter')&&e.target.closest('button');
      if(e.repeat){e.preventDefault();return;}
      if(!nativeButton){e.preventDefault();dialogue.advance();}
    }else if(e.code==='KeyX'){e.preventDefault();dialogue.close();}
    return;
  }
  if(busy){
    if(keys[e.code]&&menu.hidden){e.preventDefault();mask|=keys[e.code];}
    return;
  }
  if(e.code==='Escape'){
    if(state.battle)panel.querySelector('[data-back]')?.click();
    else if(menuOpen)toggleMenu(false);
    return;
  }
  if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(!menuOpen&&!state.battle&&!state.league&&keyboardSequence?.handle(e)){e.preventDefault();return;}
  if(e.key==='Shift'&&menu.hidden){e.preventDefault();if(!e.repeat)toggleRun();return;}
  if(e.code==='KeyM'&&!e.repeat){e.preventDefault();toggleMenu(!(menuOpen&&tab==='map'),'map');return;}
  if(!menu.hidden){
    if(!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','KeyZ','KeyX','Enter'].includes(e.code))return;
    const controls=[...menu.querySelectorAll('button:not(:disabled),select,input,summary')].filter(el=>el.getClientRects().length);
    if(!controls.length)return;
    if(e.target.tagName==='SELECT'&&['ArrowUp','ArrowDown'].includes(e.code))return;
    const idx=controls.indexOf(document.activeElement);
    if(e.code==='KeyX'){e.preventDefault();if(state.battle)panel.querySelector('[data-back]')?.click();else toggleMenu(false);}
    else if(e.code==='KeyZ'||(e.code==='Enter'&&idx<0)){e.preventDefault();(controls[idx]||controls[0]).click();}
    else if(e.code.startsWith('Arrow')){e.preventDefault();const d=['ArrowDown','ArrowRight'].includes(e.code)?1:-1;const step=state.battle&&['ArrowUp','ArrowDown'].includes(e.code)&&controls.length>=4?2:1;controls[(idx+d*step+controls.length)%controls.length].focus();}
    return;
  }
  if(keys[e.code]){e.preventDefault();mask|=keys[e.code];}
  if((e.code==='KeyE'||e.code==='KeyZ')&&!e.repeat){e.preventDefault();interact();}
});
window.addEventListener('keyup',e=>{mask&=~(keys[e.code]||0);});window.addEventListener('blur',()=>{mask=0;keyboardSequence?.reset();});
function toggleRun(){
  running=!running;
  $('run-mode').setAttribute('aria-pressed',String(running));
  notice(running?'Berada di Mode Lari':'Berada di Mode Jalan');
}
$('run-mode').onclick=toggleRun;
document.querySelectorAll('[data-bit]').forEach(b=>{
  const bit=Number(b.dataset.bit);
  b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);mask|=bit;};
  b.onlostpointercapture=()=>{mask&=~bit;};
});
setInterval(async()=>{
  if(!state || busy || polling || (!state.league && state.battle?.kind!=='pvp'))return;
  polling=true;
  const version=commandVersion;
  try{const data=await api('/api/game');if(version===commandVersion)accept(data);}catch(e){notice(e.message);}finally{polling=false;}
},1200);
