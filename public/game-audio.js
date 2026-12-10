const defaults={music:.55,sfx:.76,steps:.4,muted:false};
const key='kaldera-audio-v1';
function readLevels(){
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
  const level=k=>Number.isFinite(saved[k])?Math.max(0,Math.min(1,saved[k])):defaults[k];
  return {music:level('music'),sfx:level('sfx'),steps:level('steps'),muted:saved.muted===true};
}
export const levels=readLevels();
let context,musicBus,effectsBus,stepBus,current,desired='title',sequence=0,voiceGeneration=0;
let step=0,stridePhase=0,lastFootfall=-Infinity;
const buffers=new Map(),loading=new Map(),voices=new Map();
const moveIds=new Set(['struggle']);
export function indexMoves(builds){
  for(const row of builds)for(const m of row.moves)moveIds.add(m.id);
}
function applyLevels(){
  if(context){
    musicBus.gain.setTargetAtTime(levels.muted?0:levels.music,context.currentTime,.025);
    effectsBus.gain.setTargetAtTime(levels.muted?0:levels.sfx,context.currentTime,.015);
    stepBus.gain.setTargetAtTime(levels.steps,context.currentTime,.015);
  }
  document.dispatchEvent(new Event('kaldera-volume'));
}
export function setLevels(changes){
  Object.assign(levels,changes);
  try{localStorage.setItem(key,JSON.stringify(levels));}catch{}
  applyLevels();if(!levels.muted)ensureMusic();
}
window.addEventListener('storage',e=>{if(e.key===key){Object.assign(levels,readLevels());applyLevels();ensureMusic();}});

function unlock(){
  if(document.hidden)return;
  if(!context){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{context=new Audio({latencyHint:'interactive'});}catch{return;}
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-8;limiter.knee.value=8;limiter.ratio.value=5;
    limiter.connect(context.destination);
    musicBus=context.createGain();effectsBus=context.createGain();stepBus=context.createGain();
    stepBus.connect(effectsBus);
    musicBus.connect(limiter);effectsBus.connect(limiter);applyLevels();
    for(const id of ['start','menu-open','select'])buffer('/audio/sfx/'+id+'.wav').catch(()=>{});
  }
  if(context.state!=='running')context.resume().then(ensureMusic).catch(()=>{});
  else ensureMusic();
}
// The first deliberate input unlocks browser audio. Later inputs also recover interrupted devices.
const unlockEvents=['pointerdown','keydown','click'],unlockOptions={capture:true,passive:true};
function onVisibility(){if(document.hidden)quiet();else if(context)unlock();}
function attachInput(){
  for(const event of unlockEvents)document.addEventListener(event,unlock,unlockOptions);
  document.addEventListener('visibilitychange',onVisibility);
}
function detachInput(){
  for(const event of unlockEvents)document.removeEventListener(event,unlock,unlockOptions);
  document.removeEventListener('visibilitychange',onVisibility);
}
function quiet(){
  voiceGeneration++;
  if(context?.state==='running')context.suspend().catch(()=>{});
  stopVoices();
}
attachInput();
window.addEventListener('pagehide',()=>{detachInput();quiet();});
window.addEventListener('pageshow',()=>{attachInput();if(context)unlock();});

async function buffer(url){
  if(buffers.has(url)){
    const hit=buffers.get(url);buffers.delete(url);buffers.set(url,hit);return hit;
  }
  if(loading.has(url))return loading.get(url);
  const pending=(async()=>{
    const response=await fetch(url);if(!response.ok)throw Error('Audio '+response.status);
    const decoded=await context.decodeAudioData(await response.arrayBuffer());
    buffers.set(url,decoded);
    const music=url.endsWith('.ogg');
    const group=[...buffers.keys()].filter(k=>k.endsWith('.ogg')===music);
    if(group.length>(music?2:48))buffers.delete(group[0]);
    return decoded;
  })();
  loading.set(url,pending);
  try{return await pending;}finally{loading.delete(url);}
}
let pendingMusic=null;
function fadeOut(track){
  if(!track)return;
  const t=context.currentTime,gain=track.gain.gain;
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
  else{const value=gain.value;gain.cancelScheduledValues(t);gain.setValueAtTime(value,t);}
  gain.linearRampToValueAtTime(0,t+.30);track.source.stop(t+.32);
}
async function ensureMusic(){
  if(!context||document.hidden||context.state!=='running'||levels.muted||!levels.music||!desired||
      current?.id===desired||pendingMusic===desired)return;
  const id=desired,version=sequence;pendingMusic=id;
  try{
    const data=await buffer('/audio/music/'+id+'.ogg');
    if(version!==sequence||document.hidden||levels.muted||!levels.music)return;
    const source=context.createBufferSource(),gain=context.createGain(),t=context.currentTime;
    source.buffer=data;source.loop=true;source.connect(gain);gain.connect(musicBus);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+.32);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    fadeOut(current);current={id,source,gain};source.start();
  }catch{/* Exploration stays available if the audio device or a file is unavailable. */}
  finally{if(version===sequence)pendingMusic=null;}
}
export function playTheme(id){
  if(id===desired)return;
  desired=id;sequence++;pendingMusic=null;
  if(!id||levels.muted||!levels.music){fadeOut(current);current=null;return;}
  ensureMusic();
}

let ambience,requestedSky='',thunderAt=-1,retrySkyAt=0;
export async function weatherSound(sky,shelter,night){
  if(!context||context.state!=='running'||document.hidden)return;
  const tracks={'Badai petir':'rain','Badai salju':'blizzard','Angin kencang':'gale',
    'Gerimis':'drizzle','Hujan es':'hail','Salju':'snow','Hujan':sky.winter?'sleet':'rain'};
  const seasons={Semi:night?'leaves':'spring',Panas:'summer',Gugur:'leaves',Dingin:'snow'};
  const id=shelter==='cave'?'':shelter==='room'?(sky.rain||sky.storm?'indoor':''):tracks[sky.weather]||seasons[sky.season];
  const volume=shelter==='room'?.10:sky.storm?.34:sky.rain?.23:.115;
  const key=id+'-'+volume;
  const now=performance.now()/1000;
  if(sky.weather==='Badai petir'&&id&&now%13<.6&&thunderAt!==Math.floor(now/13)){
    thunderAt=Math.floor(now/13);
    sample('/audio/weather/thunder.wav',{volume:shelter==='room'?.1:.38});
  }
  if(key===requestedSky||now<retrySkyAt)return;
  requestedSky=key;
  if(!id){fadeOut(ambience);ambience=null;return;}
  try{
    const data=await buffer('/audio/weather/'+id+'.wav');
    if(key!==requestedSky)return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=data;source.loop=true;
    source.connect(gain);gain.connect(effectsBus);
    gain.gain.setValueAtTime(0,context.currentTime);
    gain.gain.linearRampToValueAtTime(volume,context.currentTime+.7);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    fadeOut(ambience);ambience={source,gain};source.start();
  }catch{
    if(requestedSky===key){requestedSky='';retrySkyAt=now+12;}
  }
}
function stopVoices(group){
  for(const [source,scope] of voices)if(!group||scope===group){try{source.stop();}catch{}}
}
export const stopBattleSounds=()=>stopVoices('battle');
async function sample(url,{volume=1,rate=1,scope='field',valid,expiry=1300}={}){
  if(!context||document.hidden||levels.muted||!levels.sfx)return;
  const start=performance.now(),generation=voiceGeneration;
  try{
    const data=await buffer(url);
    if(context.state!=='running'||generation!==voiceGeneration||document.hidden||levels.muted||!levels.sfx||
       performance.now()-start>expiry||(valid&&!valid()))return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=data;source.playbackRate.value=rate;gain.gain.value=volume;
    if(voices.size>=14)voices.keys().next().value.stop();
    voices.set(source,scope);source.connect(gain);gain.connect(scope==='steps'?stepBus:effectsBus);
    source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};source.start();
  }catch{/* Sound is optional when the browser is offline or media playback is unavailable. */}
}
export const cue=(id,options)=>id&&sample('/audio/sfx/'+id+'.wav',options);
export function footsteps(surface,running){
  if(!levels.steps)return;
  const variants=['','-2','-3','-2','','-3'];
  const pitch=[.97,1,.98,1.01,.99,.96];
  const i=step++%variants.length;
  cue('step-'+surface+variants[i],{scope:'steps',volume:running ? .75 : .80,rate:pitch[i],expiry:110});
}
export function countStride(distance,surface,running){
  // One audible contact per full sprite gait cycle, even on a diagonal.
  stridePhase+=distance/(running?43:36);
  if(stridePhase<1)return;
  stridePhase%=1;
  const now=performance.now();
  if(now-lastFootfall<(running?280:360))return;
  lastFootfall=now;
  footsteps(surface,running);
}
export function resetStride(){stridePhase=0;lastFootfall=-Infinity;}
export function moveSound(name,options){
  const id=name.toLowerCase().replace(/[^a-z0-9]/g,'');
  if(id.startsWith('hiddenpower'))return sample('/audio/moves/hiddenpower.wav',options);
  if(moveIds.has(id))return sample('/audio/moves/'+id+'.wav',options);
  // A called move outside the equipped catalog can still make a short, reproducible accent.
  const seed=Array.from(id).reduce((n,ch)=>(Math.imul(n,31)+ch.charCodeAt(0))>>>0,7);
  return cue('hit',{...options,volume:.65,rate:.72+(seed%90)/100});
}
