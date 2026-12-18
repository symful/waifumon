import {calendarPanel,climate} from './almanac.js';
import {outside,weatherFrame,nearestBank,trail} from './seasons.js';
import {tower} from './tower.js?v=babel2';
import {createTrials} from './trials.js?v=babel2';
import {weatherSound} from './game-audio.js';
import {passageWorksite,nearbyPassage,paintPassageMotion,emptyPassages} from './passage-terrain.js';
import {createPassagePanel} from './passage-panel.js';
import {chartRegion,showChart} from './sea-chart.js';
import {loadPort,traffic} from './port.js?v=dermaga2';
import {sailing} from './dock-schedule.js?v=pesisir1';
import {fieldSheet,dialogueBust} from './appearance.js?v=dermaga2';
import {makePassport,playArrival} from './voyage.js?v=dermaga2';
import {giftShelf,trainerDex} from './trainer-album.js?v=layartimur1';
import {loadWorld, interaction, outward, playerAt} from './world.js?v=babel2';
import {drawField, clearField, battlePanel,setMegaArt} from './battle.js?v=dermaga2';
import {accountEndpoint,lockAccount,setRegistration} from './entry.js';
import {fieldKeyboard} from './field-input.js';
import {syncClock,clockReading,clockOrigin,clockMinutes} from './world-clock.js?v=cast1';
import {worldCast,sampleSpan} from './journeys.js?v=dermaga2';
import {createControls,fieldTabs} from './keybinds.js?v=hud1';
import {createMinimap} from './minimap.js?v=babel2';
import {bagPanel} from './bag.js';
import {loadSleepingAtlas,furnishedPixels} from './sleepers.js?v=journey1';
import {drawNightLights} from './town-art.js';
import {battleBackdrop} from './arenas.js?v=babel2';
import {encounterTile} from './habitat.js';
import {speciesPicker,fieldGuide} from './field-guide.js';
import {switchScene} from './transitions.js';
import {cue,playTheme,levels,setLevels,countStride,resetStride,footsteps,indexMoves} from './game-audio.js';
import {themeFor,surfaceFor,travelCue} from './soundscape.js?v=babel2';
import {createDialogue} from './dialogue.js?v=classic1';
import {playerSpeaker,trainerSpeaker,trainerConversation,residentConversation,clerkConversation} from './dialogue-content.js?v=dermaga2';

const $ = id => document.getElementById(id);
const canvas=$('gba'), ctx=canvas.getContext('2d'), panel=$('panel');
const visited=new Set();
let world, scene, identity,heroPortrait,heroIcon, inScene=false;
let almanac,sky,training,trials,forecastPending=false,calendarVersion=0,trialRunning=false;
const overlay=document.createElement('canvas');
overlay.width=400;overlay.height=225;overlay.className='sky-layer';
const overlayCtx=overlay.getContext('2d');

function mcSpeaker(){
 const actor=playerSpeaker(identity.nickname,state.profile.avatar||0);
 if(!state.profile.avatar){
   actor.portrait='trainer-15';
   actor.customPortrait=heroPortrait;
   actor.moodPortrait=async mood=>(await dialogueBust(identity.look,mood)).toDataURL('image/webp');
 }
 return actor;
}
let stock=[],gifts=[],giftTarget=null,albumTrainer=1,refreshAlbum=null;
let schedules,cast,sleepAtlas,phase,minute,clockRevision=0,clockSyncing=false;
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
const bindings=createControls(window.localStorage);
const directions={up:1,down:2,left:4,right:8};
const heldDirections=new Map();
const heldBits=new Set(),bitReleases=new Map();
let talking=null,meeting=Promise.resolve(),bedFrame=null;
const dialogue=createDialogue($('dialogue'),{
  onLine:()=>cue('dialogue'),
  onClose:keepCast=>{if(!keepCast)releaseSpeakers();mask=0;$('interact').focus({preventScroll:true});},
});
let passageProgress=emptyPassages, passageEffect=null, lastPickupTry=0;
function fieldObstacle(){
  if(scene.area.type==='babel')return trials.nearby(engine.get_pos_x(),engine.get_pos_y());
  if(area===11){
    const post=training.nearby(engine.get_pos_x(),engine.get_pos_y());
    if(post)return {...post,kind:'tower'};
  }
  return nearbyPassage(scene,passageProgress,engine.get_pos_x(),engine.get_pos_y());
}
function passageRequest(action){
  return api('/api/passages',{...action,area,x:engine.get_pos_x(),y:engine.get_pos_y()});
}
function applyPassages(next){
  world.setPassages(next);passageProgress=next;
  const base=world.area(area);
  scene={...scene,tiles:base.tiles,pixels:base.pixels};
  engine.update_passage_tiles(base.tiles);
  engine.replace_backdrop(scene.pixels);
}
const passagePanel=createPassagePanel($('passage-panel'),{
  progress:()=>passageProgress,
  evaluate:(a,b,k,l)=>engine.evaluate_bridge(passageProgress.mask,a,b,k,l),
  submit:passageRequest,
  done(next,kind){
    const duration=reducedMotion.matches?0:kind==='bridge'?520:320;
    passageEffect=duration?{area,kind,start:performance.now(),duration}:null;
    cue(kind==='bridge'?'door':'select');
    if(kind==='bridge'){
      busy=true;mask=0;
      setTimeout(()=>{applyPassages(next);busy=false;notice('Jembatan terbuka. Seberangi sungai.');},duration);
    }else{applyPassages(next);if(next.cuts===3)notice('Jalur ke Gua Prisma sudah bersih.');}
  },
  close(){mask=0;$('interact').focus({preventScroll:true});}
});
async function pickup(item){
  if(busy)return;
  busy=true;lastPickupTry=performance.now();
  try{
    const next=await passageRequest({op:'collect',item});passageProgress=next;world.setPassages(next);
    cue('select');notice('Pelat '+String.fromCharCode(65+item)+' masuk ke tas.');
  }catch(e){notice(e.message);}
  finally{busy=false;}
}
const arenaStyle=new URLSearchParams(location.search).get('visual');
const traces={
  cave:[0,'Kerikil bergeser di dekatmu…'],beach:[16,'Pasir bergerak di antara cangkang…'],
  mountain:[17,'Batu kecil bergulir dari lereng…'],badlands:[18,'Debu berputar di tanah retak…'],
  falls:[14,'Pakis di tepi telaga berdesir…'],upland:[12,'Bunga aster di dekatmu bergoyang…']
};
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
const requestTimeout=12000;
async function request(path,init){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),requestTimeout);
  try{
    return await fetch(path,{...init,signal:controller.signal});
  }catch(cause){
    const aborted=cause?.name==='AbortError';
    const error=new Error(aborted?'Server tidak menjawab dalam 12 detik.':'Koneksi ke server terputus. Periksa jaringan lalu coba lagi.');
    error.cause=cause;error.aborted=aborted;
    throw error;
  }finally{clearTimeout(timer);}
}
async function api(path,body){
  const init=body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)};
  let r;
  try{r=await request(path,init);}
  catch(error){
    // A read is safe to repeat, so a dropped GET gets exactly one more try.
    if(body!==undefined)throw error;
    r=await request(path,init);
  }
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
  if(s.battle||s.league){dialogue.close();releaseSpeakers();giftTarget=null;counterMenu=null;menuOpen=false;tab='field';fieldOptions=null;keyboardSequence?.reset();}
  state=s;
  if(changed){selected=[...s.profile.team];render();}
}
function syncTheme(){
  if(!scene||!state)return;
  if(scene.area.type==='babel'&&!state.battle){playTheme(trials.theme());return;}
  if(trialRunning){playTheme("battle-league");return;}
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
    if(cmd.op==='give_gift'||cmd.kind==='trainer')await meeting;
    if(['buy','buy_gift','give_gift','equip','encounter','join'].includes(cmd.op))await save();
    accept(await api('/api/game',cmd));
    if(cmd.op==='equip'){cue('outfit');notice('Sekarang kamu memakai '+world.data.trainers[state.profile.avatar][0]+'.');}
    if(cmd.op==='buy'){cue('shop');notice('Item masuk ke tas.');}
    if(cmd.op==='buy_gift'){cue('shop');notice('Hadiah masuk ke tas.');}
    if(cmd.op==='give_gift'){
      const g=gifts.find(item=>item.id===cmd.item);
      const actor=trainerSpeaker(cmd.trainer,world.data.trainers[cmd.trainer][0],state.profile.affection);
      const player=mcSpeaker();
      toggleMenu(false);
      faceSlot(scene.slots.findIndex(v=>v?.actor.trainer===cmd.trainer));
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
  const place=interaction(scene,engine.get_pos_x(),engine.get_pos_y(),[engine.facing_x(),engine.facing_y()]);
  const slot=place.exit||place.bed||place.board ? -1 : engine.nearest_actor(Boolean(place.service));
  const trainers=scene.patrols.length,hasClerk=Boolean(scene.area.staff);
  const npc=slot>=0&&slot<trainers?slot:-1;
  const resident=scene.area.residents?.[slot-trainers-Number(hasClerk)];
  const service=scene.area.selfService?place.service:hasClerk&&slot===trainers?scene.area.type:undefined;
  return {...place,service,slot,npc,resident,tile:engine.terrain()};
}
function trainerLocation(id){
  const actor=cast.data.actors.find(a=>a.trainer===id);
  const span=actor&&cast.at(actor,clockMinutes());
  return span&&world.data.areas[span.area];
}
function bedding(now){
  const v=scene.bedroom;
  if(!v)return {key:-1,rise:0};
  let frame=0;
  if(v.span.pose!=='sleep'){
    const progress=sampleSpan(cast.data,v.actor,v.span,cast.local(v.actor,now)).progress;
    frame=Math.round((v.span.pose==='rise'?progress:1-progress)*12);
  }
  return {key:v.actor.trainer*16+frame,rise:frame/12};
}
function updateCast(now){
  const next=cast.area(world.area(area),schedules,phase,now,scene);
  if(next!==scene){
    scene=next;engine.refresh_cast(trainerRoutes(),residentRoutes());previousNpc=-1;
  }
  const bed=bedding(now);
  if(bed.key!==bedFrame){engine.replace_backdrop(furnishedPixels(scene,sleepAtlas,bed.rise,world.motionSprites));bedFrame=bed.key;}
  cast.place(engine,scene,now);
  engine.face_speaker(talking===null?-1:scene.slots.findIndex(v=>talking==='clerk'?v===null:v?.actor===talking));
}
function releaseSpeakers(){
  if(talking===null)return;
  cast.end(clockMinutes());talking=null;engine.face_speaker(-1);
}
function faceSlot(slot,guest=false){
  if(slot<0)return;
  const person=scene.slots[slot]?.actor;
  if(!guest)talking=person||'clerk';
  if(person){
    const now=clockMinutes(),actor=scene.slots[slot],position=sampleSpan(cast.data,person,actor.span,cast.local(person,now));
    cast.begin(person,now,Math.atan2(engine.get_pos_y()-(position.y*8-9),engine.get_pos_x()-(position.x*8-4)));
  }
  if(!guest)engine.face_speaker(slot);
}
function skyIcon(){
  const c=$('weather').querySelector('canvas').getContext('2d');
  c.clearRect(0,0,24,20);
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  if(!sky.rain&&!sky.snow){
    for(let i=0;i<8;i++)box(10+Math.round(8*Math.cos(i*Math.PI/4)),9+Math.round(8*Math.sin(i*Math.PI/4)),2,2,'#ffcd62');
    box(6,6,10,8,'#ed9335');box(7,5,8,8,'#ffcf52');box(9,6,4,3,'#ffed98');
  }
  if(!['Cerah','Terik'].includes(sky.weather)){
    box(3,8,19,6,'#7c9eaf');box(6,5,14,7,'#cee2e7');box(8,3,8,8,'#eff9ff');
    box(3,8,17,4,'#eff9ff');
    if(sky.snow||sky.rain)for(let x=5;x<22;x+=6)box(x,15,2,sky.snow?2:4,sky.snow?'#f6fcff':'#48b6e9');
    if(sky.storm){box(11,10,4,5,'#ed9f32');box(9,14,4,4,'#f9cf4b');}
  }
  $('weather').querySelector('span').textContent=sky.short+' · '+sky.weather;
  $('weather').title=sky.iso+' · Musim '+sky.season+(sky.events.length?' · '+sky.events[0].name:'');
}
function setSky(data){
  almanac=data;
  const next=climate(data,clockReading().minutes);
  const repaint=sky?.key!==next.key;
  const thaw=sky?.winter&&!next.winter;
  sky=next;skyIcon();
  if(!repaint)return;
  world.setClimate(sky);
  if(scene&&outside(scene.area)){
    const base=world.area(area);
    scene={...scene,pixels:base.pixels,depth:base.depth,lamps:base.lamps,tiles:base.tiles};
    engine.update_passage_tiles(base.tiles);
    engine.replace_backdrop(base.pixels);
    engine.set_scenery_depth(base.depth);
    const x=engine.get_pos_x(),y=engine.get_pos_y();
    if(thaw&&!engine.can_stand(x,y)){
      const [px,py]=nearestBank(scene,x,y,(a,b)=>engine.can_stand(a,b));
      engine.land_from_scene(px,py,engine.facing_x(),engine.facing_y());
      notice('Es mencair. Kamu kembali ke tepi air.');
    }
  }
}
async function refreshWeather(change){
  if(forecastPending)return;
  const version=calendarVersion;
  forecastPending=true;
  try{
    const data=await api('/api/almanac',change);
    if(version!==calendarVersion)return;
    setSky(data);
    if(menuOpen&&tab==='calendar')render();
    if(change)notice(change.op==='advance'?'Cuaca · '+sky.weather:'Acara tahunan tersimpan.');
  }catch(e){notice(e.message);}
  finally{forecastPending=false;}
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
  if(Math.floor(reading.minutes/180)!==almanac.tick && !forecastPending)refreshWeather();
  if(reading.minutes===minute)return;
  if(climate(almanac,reading.minutes).key!==sky.key || Math.floor(reading.minutes/1440)!==almanac.day)setSky(almanac);
  const phaseChanged=phase!==reading.phase;
  minute=reading.minutes;phase=reading.phase;
  if(phaseChanged)syncTheme();
  updateCast(clockMinutes());
  if(menuOpen&&tab==='trainers'&&refreshAlbum)refreshAlbum(minute);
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
let tickTimer=0, clockTimer=0, pollTimer=0;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshClock();});
async function rest(){
  if(busy||state.battle||state.league||!mapContext().bed)return;
  busy=true;mask=0;panel.inert=true;clockRevision++;
  try{
    await save();
    const value=await api('/api/sleep',{origin_ms:clockOrigin()});
    cue('sleep');
    await switchScene(screen,'sleep',()=>{
      clockRevision++;cast.reset();syncClock(value);menuOpen=false;tab='field';tickClock();render();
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
  area=id;visited.add(chartRegion(world.data,id));const now=clockMinutes();scene=cast.area(world.area(id),schedules,phase,now);
  const bed=bedding(now);bedFrame=bed.key;
  screen.dataset.outside=String(Boolean(scene.area.grid));wildSign=null;
  engine.configure_scene(scene.cols,scene.rows,scene.tiles,furnishedPixels(scene,sleepAtlas,bed.rise,world.motionSprites),trainerRoutes());
  engine.set_residents(residentRoutes());cast.place(engine,scene,now);
  engine.set_scenery_depth(scene.depth||new Uint16Array());
  if(!engine.can_stand(x,y))[x,y]=playerAt(scene.spawn);
  engine.load_area(id,x,y);
  trials.visit(scene);
  resizeCamera();
}
async function travel(exit,walking=false){
  if(!exit||busy||state.battle||state.league)return;
  if(exit.requires&&!trials.done(exit.requires)){
    mask=0;cue('mt-wrong');
    notice(scene.area.babel===0?'Lift terkunci. Selesaikan '+areaName(exit.to)+' terlebih dahulu.':'Selesaikan tantangan di tengah ruangan dulu.');
    return;
  }
  const gate=scene.area.passage;
  if(!(menuOpen&&tab==='map')&&gate?.destination===exit.to&&((gate.tree&&passageProgress.cuts<3)||(area===3&&!passageProgress.cave)||(area===21&&!passageProgress.lake))){
    notice(gate.tree?'Pohon tumbang menutup mulut gua. Periksa batangnya.':'Turunkan jembatan untuk melanjutkan.');return;
  }
  const fromMap=menuOpen&&tab==='map';
  const [x,y]=playerAt(exit.arrival);
  busy=true;panel.inert=true;
  if(!walking)mask=0;
  try{
    await save(exit.to,x,y);
    const arrive=()=>{
      if(scene.area.type==='babel'){
        clearTimeout(noticeTimer);$('notice').textContent='';
      }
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
  if(id===0&&heroIcon){icon.style.backgroundImage='url('+heroIcon+')';icon.style.backgroundPosition='center';icon.style.backgroundSize='contain';}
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
  showChart(panel,world.data,visited,chartRegion(world.data,area),id=>travel({to:id,arrival:world.data.areas[id].spawn}));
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
    const speaker=control.querySelector('use');
    if(speaker)speaker.setAttribute('href','/field-icons.svg#'+(levels.muted?'silent':'audio'));
    (control.querySelector('.arena-symbol')||control).textContent=levels.muted?'♪̸':'♫';
    const label=levels.muted?'Aktifkan audio':'Senyapkan audio';
    control.setAttribute('aria-label',label);control.title=label;control.setAttribute('aria-pressed',String(levels.muted));
  }
}
document.addEventListener('kaldera-volume',updateMuteButtons);updateMuteButtons();
for(const control of document.querySelectorAll('[data-sound-toggle]')){
  control.onclick=()=>{setLevels({muted:!levels.muted});if(!levels.muted)cue('select');};
}
function fieldPanel(){
  if(scene.area.type==='babel')panel.append(node('p',trials.score()));
  if(scene.area.passage?.bridge||passageProgress.mask){
    const owned=['A','B','C','D'].filter((_,i)=>passageProgress.mask&(1<<i));
    panel.append(node('p','Pelat vektor · '+(owned.join(', ')||'Belum ada')));
    if(scene.area.passage?.bridge)panel.append(node('p','Posisi · '+Math.round(engine.get_pos_x())+', '+Math.round(engine.get_pos_y())));
    if(scene.area.passage?.bridge)panel.append(node('p','Katrol jembatan · '+((area===3?passageProgress.cave:passageProgress.lake)?'Terbuka':'Terkunci')));
  }
  const {tile,npc,exit,service,bed,board}=counterMenu?{service:counterMenu}:mapContext();
  if(board){
    panel.append(node('h2',board));
    if(board==='Petunjuk terminal')panel.append(node('p','Loket 01–04 di utara. Papan pelayaran di timur laut, bagasi di tenggara, dan pintu ke dermaga di selatan.'));
    else{
      const depart=board==='Papan keberangkatan',now=clockMinutes(),trip=sailing(now);
      const first=now>(depart?trip.departure:trip.arrival)?trip.slot+1:trip.slot;
      for(let n=0;n<4;n++){
        const t=sailing((first+n)*50),m=((depart?t.departure:t.arrival)%1440+1440)%1440;
        const time=String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
        panel.append(node('p',time+' · '+t.boat.name+' · '+t.boat.route));
      }
    }
    return;
  }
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
  }else if(exit&&scene.area.type!=='babel'&&world.data.areas[exit.to].type!=='babel'){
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
  panel.append(node('p',`Interaksi dengan ${bindings.label('interact')}, buka menu dengan ${bindings.label('menu')}, dan ganti mode jalan atau lari dengan ${bindings.label('run')}. Kamu bisa menggantinya di tab Kontrol.`,'notes'));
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
  if(!visible){
    const face=state.profile.avatar?'/art/dialogue/trainer-'+state.profile.avatar+'.webp':heroPortrait;
    if($('menu-face').getAttribute('src')!==face)$('menu-face').src=face;
    for(const b of document.querySelectorAll('[data-shortcut]')){
      const key=bindings.label(b.dataset.shortcut);
      b.querySelector('kbd').textContent=key;
      b.title=b.getAttribute('aria-label')+' · '+key;
    }
    $('interact').querySelector('kbd').textContent=bindings.label('interact');
  }
  $('area-title').textContent=state.battle?(state.battle.kind==='pvp'?'Arena liga':'Arena Kaldera'):areaName(area);
  $('wallet').textContent=state.profile.coins+' koin';
  $('tabs').hidden=Boolean(state.battle||state.league||fieldOptions);$('save').hidden=Boolean(fieldOptions);panel.replaceChildren();
  refreshAlbum=null;
  if(state.battle){
    mask=0;
    // The belt takes its height from --command-h in battle.css, so a value
    // measured off the belt must never stay behind as an inline override.
    screen.style.removeProperty('--command-h');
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
        const input=node(['time','date'].includes(spec)?'input':'select');input.required=true;
        if(spec==='time'){input.type='time';input.value=clockReading().text;}
        else if(spec==='date'){input.type='date';input.value=sky.iso;input.min='0001-01-01';input.max='9998-12-31';}
        else for(const [value,name] of spec)input.add(new Option(name,value,false,id===11&&name===(almanac.forced||'Otomatis')));
        caption.append(input);const apply=node('button',({5:'Terapkan jam',6:'Pindah lantai',10:'Ke tanggal',11:'Atur cuaca'})[id]);apply.type='submit';
        form.append(caption,apply);form.onsubmit=e=>{
          e.preventDefault();const [hour,min]=input.value.split(':').map(Number);
          if(spec==='date')chooseOption(id,undefined,undefined,input.value);
          else chooseOption(id,spec==='time'?hour*60+min:Number(input.value));
        };list.append(form);
      }
      panel.append(list);
    }else if(state.league) bracket(state.league);
    else if(tab==='team')teamPanel();
    else if(tab==='bag')bagPanel(panel,{profile:state.profile,stock,gifts,dex,plates:passageProgress.mask,openTeam:()=>toggleMenu(true,'team')});
    else if(tab==='dex')fieldGuide(panel,dex,state.profile);
    else if(tab==='trainers')refreshAlbum=trainerDex(panel,{world:world.data,profile:state.profile,catalog:gifts,journeys:cast.data,minutes:minute,now:()=>minute,selected:albumTrainer,onSelect:id=>{albumTrainer=id;}});
    else if(tab==='give'&&giftTarget!=null)giftShelf(panel,{catalog:gifts,profile:state.profile,trainer:giftTarget,names:world.data.trainers,choose:g=>send({op:'give_gift',trainer:giftTarget,item:g.id})});
    else if(tab==='audio')audioPanel();
    else if(tab==='controls')bindings.panel(panel);
    else if(tab==='calendar'){
      calendarPanel(panel,almanac,sky,refreshWeather);
      const journal=node('details');journal.append(node('summary','Riwayat Pelataran Babel Tower'));
      training.journal(journal);panel.append(journal);
    }
    else if(tab==='map')mapPanel();
    else if(menuOpen)fieldPanel();
  }
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
}
function moveFrame(){
  if(state.battle){readout('hud','Arena · pertarungan bergilir');readout('coords','');return;}
  updateCast(clockMinutes());
  if(wildSign&&performance.now()>=wildSign.until)forgetSign();
  if(dialogue.active||training?.active()||trials?.active()||passagePanel.active||menuOpen||busy||enteringBattle||state.league){
    engine.update_ambient();
    if(state.league){readout('hud','Lobi turnamen');readout('coords','');}
    return;
  }
  const x=engine.get_pos_x(),y=engine.get_pos_y();
  engine.set_input(tab==='field' && !busy?(mask|(running?16:0)):0);engine.update();
  const {tile,npc,resident,slot,exit,service,bed,board}=mapContext();
  const obstacle=fieldObstacle();
  if(obstacle?.kind==='item'&&performance.now()-lastPickupTry>1200){pickup(obstacle.item);return;}
  if(npc>=0&&previousNpc!==npc)spotted++;
  previousNpc=npc;
  const moved=Math.hypot(engine.get_pos_x()-x,engine.get_pos_y()-y);
  if(moved>.03&&(mask&15))countStride(moved,surfaceFor(scene.area.type,tile),running);
  if(outward(exit,mask)){travel(exit,true);return;}
  if(wildSign&&Math.hypot(x+8-wildSign.x,y+13-wildSign.y)>90)forgetSign();
  const trace=traces[scene.area.type];
  const atWorksite=(px,py)=>(area===11&&Math.hypot(px-276,py-180)<88)||passageWorksite(scene,Math.floor(px/8),Math.floor(py/8));
  const inHabitat=!exit&&!atWorksite(x+8,y+13)&&scene.area.habitat.length&&encounterTile(scene.area.type,tile);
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
        if(!engine.can_stand(sx,sy)||atWorksite(sx+8,sy+13))continue;
        wildSign={x:sx+8,y:sy+13,ready:performance.now()+650,until:performance.now()+10000};
        engine.mark_wild(wildSign.x,wildSign.y);cue('wild-sign');notice(trace?.[1]||'Rumput di dekatmu bergoyang…');break;
      }
    }
  }
  readout('coords',Math.round(x)+', '+Math.round(y));
  const opponent=npc<0?'':world.data.trainers[scene.patrols[npc][0]][0];
  if(slot>=0)engine.draw_actor_alert(slot,!reducedMotion.matches);
  readout('interaction-label',(obstacle?obstacle.label:exit?'Ke '+areaName(exit.to):board?'Baca · '+board:service?'Gunakan konter':bed?'Tempat tidur':npc>=0?'Bicara · '+opponent:resident?'Bicara · '+resident.name:nearSign()?'Periksa tanda !':'Interaksi'));
  readout('hud',obstacle?obstacle.label:exit?exit.label+' · '+areaName(exit.to):service?(scene.area.clerk?.name||'Meja bungkus')+' · '+areaName(area):npc>=0?opponent+' · '+scene.area.activities[npc]:resident?resident.name:nearSign()?'Ada Pokémon di sekitar sini':scene.area.type==='babel'?trials.score():
    ['Tanah','Dinding','Es · momentum','Arus →','Jalan','Konter','Tangga naik','Tangga turun','Rumput tinggi','Jembatan','Air','Tebing','Padang','Kebun','Lantai hutan','Pelataran','Pasir','Batu gunung','Tanah merah','Batu gua'][tile]||'Jalur gua');
}
function resizeCamera(){
  const width=screen.clientWidth,height=screen.clientHeight;
  if(!engine||!scene||!width||!height)return;
  // Show 30 tiles along the shorter edge, with a bounded framebuffer on ultrawide screens.
  let scale=Math.min(240/Math.min(width,height),640/Math.max(width,height));
  if(scene.area.grid||scene.area.type==='babel')scale=Math.min(scale,scene.width/width,scene.height/height);
  const viewWidth=Math.max(1,Math.round(width*scale)),viewHeight=Math.max(1,Math.round(height*scale));
  if(canvas.width===viewWidth&&canvas.height===viewHeight)return;
  engine.set_viewport(viewWidth,viewHeight);canvas.width=viewWidth;canvas.height=viewHeight;
}
const cameraObserver=new ResizeObserver(resizeCamera);
cameraObserver.observe(screen);
let frameImage;
const drawTrail=trail();
const minimap=createMinimap($('minimap').querySelector('canvas'),$('compass'));
function drawExploration(time){
    const {width,height}=canvas;
    const ptr=engine.get_buffer_ptr();
    if(!frameImage||frameImage.data.buffer!==memory.buffer||frameImage.data.byteOffset!==ptr||frameImage.width!==width||frameImage.height!==height){
      frameImage=new ImageData(new Uint8ClampedArray(memory.buffer,ptr,width*height*4),width,height);
    }
    ctx.putImageData(frameImage,0,0);
    if(!inScene&&!dialogue.active&&!state.league&&!menuOpen)minimap.draw(scene,engine,world.data.areas,time);
    if(outside(scene.area))drawTrail(ctx,scene,sky,time,engine.camera_x(),engine.camera_y(),engine.get_pos_x()+8,engine.get_pos_y()+13);
    if(scene.area.passage)paintPassageMotion(ctx,scene,passageProgress,engine.camera_x(),engine.camera_y(),time,passageEffect,reducedMotion.matches,world.fallenTree);
    if(area===41)traffic(ctx,engine.camera_x(),engine.camera_y(),clockMinutes(),time);
    if(scene.area.type==='babel')trials.draw(ctx,engine,time);
    if(area===11)training.draw(ctx,engine.camera_x(),engine.camera_y(),time);
    if(outside(scene.area))weatherFrame(ctx,sky,time,engine.camera_x(),engine.camera_y(),reducedMotion.matches,phase==='night',scene);
    drawNightLights(ctx,scene,engine.camera_x(),engine.camera_y(),phase,time);
}
function loop(time){
  carry+=Math.min(80,time-last);last=time;
  const advanced=carry>=1000/60;
  while(carry>=1000/60){moveFrame();carry-=1000/60;}
  requestAnimationFrame(loop);
  if(!advanced)return;
  if(!state.battle)drawExploration(time);
  const arena=state.battle?$('battlefield'):trialRunning?$('tower').querySelector('.practice-arena'):null;
  const location=state.battle?world.data.areas[state.battle.area??area]:scene.area;
  if(arena&&outside(location)){
    if(overlay.parentNode!==arena)arena.append(overlay);
    overlayCtx.clearRect(0,0,overlay.width,overlay.height);
    weatherFrame(overlayCtx,sky,time,0,0,reducedMotion.matches,phase==='night');
  }else if(overlay.parentNode)overlay.remove();
  weatherSound(sky,outside(location)?'field':location.type==='cave'?'cave':'room',phase==='night');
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
    const wasmVersion='jtk-45-1';
    const [mod,roster,game,atlas,dayPlans,journeyData,heads,items,stones,builds,giftCatalog,passport]=await Promise.all([import(`./pkg/game_wasm.js?v=${wasmVersion}`),api('/roster.json'),api('/api/game'),loadWorld(true),api('/schedules.json'),api('/api/journeys'),loadSleepingAtlas(),api('/items.json'),api('/mega-stones.json'),api('/battle-data.json'),api('/gifts.json'),api('/api/voyage'),loadPort(),api('/api/clock').then(syncClock),api('/art/pokemon/mega/forms.json').then(setMegaArt)]);
    const [passages,calendar,practice,progress]=await Promise.all([api('/api/passages'),api('/api/almanac'),api('/api/tower'),api('/api/trials')]);
    passageProgress=passages;atlas.setPassages(passageProgress);
    identity=passport;visited.clear();for(const id of passport.visited||[])visited.add(chartRegion(atlas.data,id));
    if(identity.stage===0){
      $('entry').hidden=true;
      identity=await makePassport(identity,atlas.motionSprites,cmd=>api('/api/voyage',cmd));
    }
    const hero=fieldSheet(atlas.motionSprites,identity.look);
    const icon=document.createElement('canvas');icon.width=40;icon.height=32;icon.getContext('2d').drawImage(hero.canvas,0,0,40,32,0,0,40,32);heroIcon=icon.toDataURL();
    atlas.motionSprites.set(hero.bytes);atlas.sprites.set(fieldSheet(atlas.sprites,identity.look,true).bytes);
    heroPortrait=(await dialogueBust(identity.look)).toDataURL('image/webp');
    stock=[...items,...stones];gifts=giftCatalog;
    indexMoves(builds);
    schedules=dayPlans;cast=worldCast(journeyData);sleepAtlas=heads;
    const reading=clockReading();phase=reading.phase;minute=reading.minutes;
    const wasm=await mod.default({module_or_path:new URL(`./pkg/game_wasm_bg.wasm?v=${wasmVersion}`,import.meta.url)});memory=wasm.memory;dex=roster.map((m,i)=>({...m,build:builds[i]}));
    engine=new mod.GameEngine(data.pos_x,data.pos_y);area=data.area;spotted=data.spotted_count;
    world=atlas;setSky(calendar);
    trials=createTrials($('trials'),{api,mod,bindings,syncTheme,notice,progress,boss:atlas.guardian});
    training=tower($('tower'),{api,save,dex,profile:()=>state?.profile??game.profile,model:new mod.Game(0,0,new Uint8Array()),weather:()=>sky,
      refresh:async()=>accept(await api('/api/game')),
      onClose:()=>{mask=0;$('interact').focus({preventScroll:true});},
      onBattle:active=>{trialRunning=active;syncTheme();}
    });
    training.update(practice);
    engine.set_trainer_atlas(world.sprites);engine.set_resident_atlas(world.residentSprites);engine.set_motion_atlas(world.motionSprites);
    if(arenaStyle==='forge')$('battlefield').style.backgroundImage="url('/art/forge/arena.png')";
    inScene=identity.stage===1;
    if(inScene){const [x,y]=playerAt(world.data.areas[41].spawn);loadArea(41,x,y);}else loadArea(area,data.pos_x,data.pos_y);
    nextEncounter=130;
    $('upass').value='';$('player-name').textContent=identity.nickname;
    $('entry').hidden=true;screen.hidden=false;document.body.classList.add('playing');resizeCamera();accept(game);tickClock();
    if(inScene){
      await playArrival(screen,scene,hero.canvas,async pose=>{
        identity=await api('/api/voyage',{op:'land'});syncClock(await api('/api/clock'));tickClock();
        engine.land_from_scene(pose.x-8,pose.y-13,pose.dx,pose.dy);
        drawExploration(performance.now());
      });
      inScene=false;mask=0;heldDirections.clear();$('interact').focus({preventScroll:true});
    }
    if(practice.duel&&area===11&&!game.battle&&!game.league)training.intro(0);
    last=performance.now();requestAnimationFrame(loop);
  }catch(e){inScene=false;$('passport').hidden=true;screen.hidden=true;$('entry').hidden=false;document.body.classList.remove('playing');$('login-error').textContent=e.message;}
  finally{lockAccount(false);}
};
$('weather').onclick=()=>toggleMenu(true,'calendar');
$('save').onclick=async()=>{if(busy)return;busy=true;$('save').disabled=true;try{await save();cue('save');notice('Posisi dan statistik tersimpan di SQLite.');}catch(e){notice(e.message);}finally{busy=false;$('save').disabled=false;}};
function toggleMenu(open,nextTab='field',sound){
  if(inScene||dialogue.active||training?.active()||trials?.active()||passagePanel.active||state.battle||state.league)return;
  bindings.cancel();
  if(giftTarget!=null&&(!open||nextTab!=='give')){releaseSpeakers();giftTarget=null;}
  if(!open)counterMenu=null;
  cue(sound===undefined?(open?(menuOpen?'select':'menu-open'):'menu-close'):sound);
  fieldOptions=null;keyboardSequence?.reset();
  menuOpen=open;tab=open?nextTab:'field';mask=0;render();
  if(open){
    menu.scrollTop=panel.scrollTop=0;
    menu.querySelector('[data-tab="'+tab+'"]')?.focus({preventScroll:true});
  }
  else $('start-menu').focus({preventScroll:true});
}
async function openFieldOptions(sequence){
  if(inScene||busy||dialogue.active||training?.active()||trials?.active()||passagePanel.active||menuOpen||state.battle||state.league)return;
  try{
    const options=await api('/api/field-input',{sequence});
    if(inScene||busy||dialogue.active||training?.active()||trials?.active()||passagePanel.active||menuOpen||state.battle||state.league)return;
    fieldOptions=options;menuOpen=true;mask=0;render();cue('menu-open');
    panel.querySelector('button')?.focus({preventScroll:true});
  }catch{/* Unrecognized field input has no visible effect. */}
}
async function chooseOption(choice,value,trainer,date){
  if(busy||!fieldOptions)return;
  busy=true;panel.inert=true;
  try{
    const result=await api('/api/field-input',{ticket:fieldOptions.ticket,choice,value,trainer,date});
    if(result.almanac){
      calendarVersion++;setSky(result.almanac);toggleMenu(false);notice(result.message);return;
    }
    if(fieldOptions?.affection)fieldOptions.affection.levels=result.state.profile.affection;
    if(result.visited)for(const id of result.visited)visited.add(chartRegion(world.data,id));
    if(result.clock){cast.reset();clockRevision++;syncClock(result.clock);tickClock();}
    if(result.arrival)await switchScene(screen,'travel',()=>{
      loadArea(...result.arrival);walked=0;nextEncounter=120;previousNpc=-1;toggleMenu(false,'field','teleport');
    });
    accept(result.state);notice(result.message);
  }catch(e){toggleMenu(false);notice(e.message);}
  finally{busy=false;panel.inert=false;}
}
function forgetSign(){wildSign=null;engine?.mark_wild(-1,-1);}
function nearSign(){return wildSign && encounterTile(scene.area.type,engine.terrain()) && Math.hypot(engine.get_pos_x()+8-wildSign.x,engine.get_pos_y()+13-wildSign.y)<=25;}
function speak({slot,npc,resident,service}){
  mask=0;keyboardSequence?.reset();resetStride();
  const player=mcSpeaker();
  if(service&&scene.area.selfService){counterMenu=service;toggleMenu(true,'field','select');return;}
  faceSlot(slot);
  if(resident){
    let line=resident.line;
    if(resident.name==='Bu Rini, petugas loket'){
      const trip=sailing(clockMinutes()),m=((trip.departure%1440)+1440)%1440;
      const hour=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
      line=trip.phase<34?trip.boat.name+' berangkat ke '+trip.boat.route+' pukul '+hour+'. Penumpang boleh menunggu di bangku dekat jendela.':'Kapal tadi sudah lepas tali. Kapal berikutnya adalah '+sailing(clockMinutes()+50).boat.name+'.';
    }
    dialogue.open(residentConversation(player,{...resident,line}));return;
  }
  if(service){
    const label={shop:'Lihat barang',boutique:'Coba pakaian',hall:'Lihat liga'}[service];
    dialogue.open(clerkConversation(player,service,scene.area.clerk),[
      {label,run:()=>{counterMenu=service;toggleMenu(true,'field','select');}},
    ]);
    return;
  }
  const id=scene.patrols[npc][0];
  meeting=save().then(()=>api('/api/game',{op:'talk_to',trainer:id})).catch(()=>{});
  const speaker=i=>trainerSpeaker(i,world.data.trainers[i][0],state.profile.affection);
  const partner=id===2?10:id===10?2:-1;
  const other=scene.patrols.findIndex(path=>path[0]===partner);
  const guest=other>=0&&engine.can_join_dialogue(npc,other)?speaker(partner):null;
  if(guest)faceSlot(other,true);
  dialogue.open(trainerConversation(player,speaker(id),guest),[{label:'Beri hadiah',keepCast:true,run:()=>{giftTarget=id;toggleMenu(true,'give','select');}},...[1,2].map(format=>({
    label:format===1?'Tantang · 1 lawan 1':'Tantang · 2 lawan 2',
    run:()=>{mode=format;send({op:'encounter',kind:'trainer',format,npc,trainer:id});},
  }))]);
}
function interact(){
  if(inScene||busy||dialogue.active||training?.active()||trials?.active()||passagePanel.active||menuOpen||state.battle||state.league)return;
  const obstacle=fieldObstacle();
  if(obstacle){
    mask=0;
    if(obstacle.kind==='altar'){
      heldDirections.clear();heldBits.clear();trials.use();
    }else if(obstacle.kind==='tower')training.intro(obstacle.encounter);
    else if(obstacle.kind==='item')pickup(obstacle.item);
    else passagePanel[obstacle.kind](areaName(area));
    return;
  }
  const {exit,service,bed,board,npc,resident,slot}=mapContext();
  if(exit)travel(exit);
  else if(bed||board)toggleMenu(true);
  else if(resident||service||npc>=0)speak({slot,npc,resident,service});
  else if(!service&&npc<0&&nearSign())send({op:'encounter',kind:'wild',format:mode});
}
$('interact').onclick=interact;
function shortcut(id){
  if(id==='menu')toggleMenu(!menuOpen);
  else if(fieldTabs.has(id))toggleMenu(!(menuOpen&&tab===id),id);
}
for(const item of document.querySelectorAll('[data-shortcut]'))item.onclick=()=>shortcut(item.dataset.shortcut);
$('close-menu').onclick=()=>toggleMenu(false);
$('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await screen.requestFullscreen();}
  catch{notice('Gunakan mode layar penuh peramban (F11).');}
};
document.addEventListener('fullscreenchange',()=>$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'Keluar layar penuh':'Aktifkan layar penuh'));
// --command-h is how tall the command belt is, so the near fighter can stand
// above it. battle.css derives the belt's own height from the same variable, so
// measuring the belt and writing the measurement back feeds its size into its
// own size: every observation adds another 12px and the belt grows for as long
// as it is on screen. While a battle is up the stylesheet owns the value.
const menuObserver=new ResizeObserver(()=>{
  if(state?.battle)return;
  const wanted=(menu.offsetHeight+12)+'px';
  if(screen.style.getPropertyValue('--command-h')!==wanted)screen.style.setProperty('--command-h',wanted);
});
menuObserver.observe(menu);
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{
  if(giftTarget!=null){releaseSpeakers();giftTarget=null;}
  bindings.cancel();tab=b.dataset.tab;mask=0;selected=[...state.profile.team];
  render();panel.scrollTop=0;cue('select');
});
window.addEventListener('keydown',e=>{
  if(trials?.active()){trials.press(e);return;}
  if(training?.active()){
    const action=bindings.action(e.code);
    if(action==='back'){e.preventDefault();training.close();}
    else if(action==='confirm'&&!['Space','Enter'].includes(e.code)&&e.target.closest('button')){
      e.preventDefault();if(!e.repeat)e.target.closest('button').click();
    }
    return;
  }
  if(passagePanel.active){
    const action=bindings.action(e.code);
    if(action==='back'){e.preventDefault();passagePanel.dismiss();}
    else if(action==='confirm'&&!['Enter','Space'].includes(e.code)&&e.target.closest('button')){
      e.preventDefault();if(!e.repeat)e.target.closest('button').click();
    }
    return;
  }
  if(inScene){if(e.code!=='Tab')e.preventDefault();return;}
  if(!engine||bindings.captureKey(e)||e.altKey||e.ctrlKey||e.metaKey)return;
  const action=bindings.action(e.code);
  if(dialogue.active){
    if(action==='interact'||action==='confirm'){
      if(e.repeat){e.preventDefault();return;}
      if(!(['Space','Enter'].includes(e.code)&&e.target.closest('button'))){e.preventDefault();dialogue.advance();}
    }else if(action==='back'){e.preventDefault();dialogue.close();}
    return;
  }
  if(busy)return;
  if(action==='back'&&!menu.hidden&&!e.repeat){
    e.preventDefault();
    if(state.battle)panel.querySelector('[data-back]')?.click();else toggleMenu(false);
    return;
  }
  if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(menu.hidden&&keyboardSequence?.handle(e)){e.preventDefault();return;}
  if(!state.battle&&!state.league&&(action==='menu'||fieldTabs.has(action))){
    e.preventDefault();
    if(!e.repeat)shortcut(action);
    return;
  }
  if(!menu.hidden){
    const items=[...menu.querySelectorAll('button:not(:disabled),select,input,summary')].filter(el=>el.getClientRects().length);
    if(!items.length)return;
    const index=items.indexOf(document.activeElement);
    if(action==='confirm'&&(!['Enter','Space'].includes(e.code)||index<0)){
      e.preventDefault();if(!e.repeat)(items[index]||items[0]).click();
    }else if(directions[action]){
      e.preventDefault();const delta=['down','right'].includes(action)?1:-1;
      items[(index+delta+items.length)%items.length].focus();
    }
    return;
  }
  if(directions[action]){e.preventDefault();heldDirections.set(e.code,directions[action]);mask|=directions[action];}
  else if(action==='run'||action==='interact'){e.preventDefault();if(!e.repeat){if(action==='run')toggleRun();else interact();}}
});
window.addEventListener('keyup',e=>{
  const bit=heldDirections.get(e.code);heldDirections.delete(e.code);
  if(bit&&![...heldDirections.values()].includes(bit))mask&=~bit;
});
window.addEventListener('blur',()=>{heldDirections.clear();heldBits.clear();mask=0;keyboardSequence?.reset();});
function toggleRun(){
  running=!running;
  $('run-mode').setAttribute('aria-pressed',String(running));
  notice(running?'Berada di Mode Lari':'Berada di Mode Jalan');
}
$('run-mode').onclick=toggleRun;
function nudgeBit(bit,hold=160){
  clearTimeout(bitReleases.get(bit));
  mask|=bit;
  bitReleases.set(bit,setTimeout(()=>{bitReleases.delete(bit);if(!heldBits.has(bit))mask&=~bit;},hold));
}
function clearNudges(){
  for(const [bit,id] of bitReleases){clearTimeout(id);if(!heldBits.has(bit))mask&=~bit;}
  bitReleases.clear();
}
document.querySelectorAll('[data-bit]').forEach(b=>{
  const bit=Number(b.dataset.bit);
  b.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();
    clearTimeout(bitReleases.get(bit));bitReleases.delete(bit);
    heldBits.add(bit);b.setPointerCapture(e.pointerId);mask|=bit;
  };
  b.onlostpointercapture=()=>{heldBits.delete(bit);mask&=~bit;};
  // Tab+Enter reaches the button as a click with no pointerdown, so it presses
  // the same direction through nudgeBit instead of doing nothing.
  b.addEventListener('click',e=>{if(e.detail===0)nudgeBit(bit);});
});
async function pollBattle(){
  if(!state || busy || polling || (!state.league && state.battle?.kind!=='pvp'))return;
  polling=true;
  const version=commandVersion;
  try{const data=await api('/api/game');if(version===commandVersion)accept(data);}catch(e){notice(e.message);}finally{polling=false;}
}
function stopTimers(){
  clearInterval(tickTimer);clearInterval(clockTimer);clearInterval(pollTimer);
  tickTimer=clockTimer=pollTimer=0;
}
function startTimers(){
  clearInterval(tickTimer);clearInterval(clockTimer);clearInterval(pollTimer);
  tickTimer=setInterval(tickClock,300);
  clockTimer=setInterval(refreshClock,60000);
  pollTimer=setInterval(pollBattle,1200);
}
window.addEventListener('pagehide',()=>{
  stopTimers();clearNudges();heldBits.clear();
  cameraObserver.disconnect();menuObserver.disconnect();
});
window.addEventListener('pageshow',()=>{
  startTimers();
  cameraObserver.observe(screen);menuObserver.observe(menu);
  resizeCamera();
});
startTimers();
