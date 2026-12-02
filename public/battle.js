import {canvasOf,fieldSheet,picture} from './appearance.js';
const uniforms=new Map();
function battleUniform(look){
 const key=JSON.stringify(look);
 if(!uniforms.has(key))uniforms.set(key,picture('/art/kaldera/trainer-detail.png').then(img=>{
   const c=canvasOf(440,2432),ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
   return fieldSheet(ctx.getImageData(0,0,c.width,c.height).data,look,true).canvas.toDataURL();
 }));
 return uniforms.get(key);
}
import {animateMove} from './effects.js';
import {speciesPicker} from './field-guide.js';
import {cue,moveSound,stopBattleSounds} from './game-audio.js';
const field = document.querySelector('#battlefield');
const targetLabels={normal:'Satu target dekat',any:'Satu target',self:'Diri sendiri',allAdjacent:'Semua di dekat pengguna',allAdjacentFoes:'Kedua lawan',all:'Seluruh arena',allySide:'Sisi tim',allyTeam:'Seluruh tim',foeSide:'Sisi lawan',adjacentAlly:'Rekan',adjacentAllyOrSelf:'Rekan atau diri sendiri',adjacentFoe:'Lawan di dekat pengguna',randomNormal:'Lawan acak',scripted:'Mengikuti efek jurus'};
const typeLabels={Bug:'Serangga',Dark:'Gelap',Dragon:'Naga',Electric:'Listrik',Fairy:'Peri',Fighting:'Petarung',Fire:'Api',Flying:'Terbang',Ghost:'Hantu',Grass:'Daun',Ground:'Tanah',Ice:'Es',Normal:'Normal',Poison:'Racun',Psychic:'Psikis',Rock:'Batu',Steel:'Baja',Water:'Air'};
let animation = 0;
let seen = '';
let megaArt={};
export function setMegaArt(forms){megaArt=forms;}
export function clearField(){
  if(seen)stopBattleSounds();
  field.hidden = true;
  field.replaceChildren();
  animation++;
  seen='';
}
export function drawField(b,dex){
  field.hidden=false;
  const key = [b.id,b.turn,b.reason,b.preview,b.winner].join('/');
  if (key===seen) return;
  seen=key;
  const cycle=++animation;
  field.replaceChildren();
  const coaches=(b.avatars||[]).map((avatar,side)=>{
    if(avatar==null)return null;
    const coach=document.createElement('div');
    const near=side===b.side;
    coach.className='battle-trainer '+(near?'player-coach':'rival-coach');
    coach.setAttribute('aria-label',b.names[side]);
    const sprite=document.createElement('i');
    sprite.style.backgroundPositionY=(((avatar*4+(near?3:2))/(19*4-1))*100)+'%';
    if(avatar===0&&b.looks?.[side])battleUniform(b.looks[side]).then(url=>{
      sprite.style.backgroundImage='url('+url+')';sprite.style.backgroundSize='1100% 400%';sprite.style.backgroundPositionY=(near?100:200/3)+'%';
    }).catch(()=>{});
    // The sheet contains eleven poses per row and four facings for each trainer.
    coach.append(sprite);field.append(coach);
    function gesture(frames){
      if(cycle!==animation)return;
      sprite.getAnimations().forEach(a=>a.cancel());
      sprite.animate(frames.map(([frame,opacity])=>({backgroundPositionX:frame/10*100+'%',opacity})),
        {duration:750,easing:'steps(1,end)',fill:'none'});
    }
    if(b.turn===1||b.winner===side)gesture([[0,1],[6,1],[7,1],[8,1],[0,0]]);
    return gesture;
  });
  for (const [side,team] of b.teams.entries()) {
    const info=document.createElement('div');
    info.className='party-health '+(side===b.side?'allied-party':'opposing-party');
    field.append(info);
    for (const [slot,u] of team.entries()){
      const mon=dex[u.species];
      const item=document.createElement('div');
      item.className=['fighter',side===b.side?'near':'far','slot'+slot,team.length===2?'double':'',u.hp?'':'out'].join(' ');
      item.dataset.unit=side+'-'+slot;
      const img=new Image();
      const mega=megaArt[(u.form||'').toLowerCase().replace(/[^a-z0-9]/g,'')];
      img.src='/art/pokemon/'+(mega?'mega/':'')+(side===b.side?'back/':'')+(mega||mon.slug)+'.png';
      img.alt=mon.name;
      const health=document.createElement('div');
      const friendly=side===b.side;
      health.className='health '+(friendly?'ally-hp':'enemy-hp');
      health.style.setProperty('--slot',slot);
      const name=document.createElement('strong');name.textContent=u.form?.includes('Mega')?u.form:mon.name;
      const bar=document.createElement('div');bar.className='hp-track';
      const mark=document.createElement('b');mark.textContent='HP';
      const max=u.maxhp||mon.hp;
      const hp=document.createElement('progress');hp.max=max;hp.value=u.hp;hp.setAttribute('aria-label','HP '+mon.name);
      hp.dataset.level=u.hp/max>.5?'green':u.hp/max>.2?'gold':'red';bar.append(mark,hp);const type=document.createElement('em');type.textContent=u.status?u.status.toUpperCase():u.types?.map(t=>typeLabels[t]||t).join(' / ')||mon.element;health.append(name,type,bar);
      if(friendly){const number=document.createElement('small');number.textContent=u.hp+' / '+max;health.append(number);}
      item.append(img);info.append(health);
      field.append(item);
    }
  }
  const valid=()=>cycle===animation&&!document.hidden;
  const play=id=>cue(id,{scope:'battle',valid});
  const events=b.events.filter(ev=>ev.audio||!['notice','draw'].includes(ev.effect));
  const spacing=b.modern?260:610;
  events.forEach((ev,i)=>setTimeout(()=>{
    if(cycle!==animation) return;
    const sound=ev.audio||({damage:'hit',ball:b.reason==='caught'?'caught':'missed-catch',run:'escape',heal:'potion',hit:'hit'})[ev.effect]||'move';
    if(sound==='caught'||sound==='missed-catch'){
      play('throw');setTimeout(()=>{if(valid())play(sound==='caught'?'catch':'break-free');},360);
    }else if(sound==='move')moveSound(ev.effect,{scope:'battle',valid});
    else if(sound==='failed-run')play('break-free');
    else if(sound!=='quiet')play(sound);
    if(ev.effect==='notice'||ev.effect==='draw')return;
    const unit=(side,slot)=>field.querySelector('[data-unit="'+side+'-'+slot+'"]');
    const source=unit(ev.side,ev.actor), target=unit(ev.target_side,ev.target);
    if(!source || !target) return;
    if(ev.effect==='damage'){target.classList.add('flash');setTimeout(()=>target.classList.remove('flash'),220);return;}
    const frames=ev.effect==='run'?[4,5,4,5]:ev.effect==='heal'?[0,9,9,6]:
      ev.effect==='ball'?[6,6,7,8]:[6,7,7,8];
    coaches[ev.side]?.([...frames.map(frame=>[frame,1]),[0,0]]);
    const mon=dex[b.teams[ev.side][ev.actor].species];
    const move=mon.build?.moves.find(m=>m.name===ev.effect);
    animateMove(field,source,target,ev.effect,move);
    source.classList.add('lunge');
    if(!b.modern)setTimeout(()=>target.classList.add('flash'),170);
    setTimeout(()=>{target.classList.remove('flash');source.classList.remove('lunge');},580);
  },i*spacing));
  if(b.winner!==null&&!['caught','escaped'].includes(b.reason)){
    setTimeout(()=>{if(valid())play(b.winner===b.side?'victory':'defeat');},events.length*spacing+120);
  }
}
let draft;
