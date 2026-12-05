import {canvasOf,fieldSheet,picture} from './appearance.js?v=dermaga2';
const uniforms=new Map();
function battleUniform(look){
 const key=JSON.stringify(look);
 if(!uniforms.has(key))uniforms.set(key,picture('/art/kaldera/trainer-detail.png').then(img=>{
   const c=canvasOf(440,2432),ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
   return fieldSheet(ctx.getImageData(0,0,c.width,c.height).data,look,true).canvas.toDataURL();
 }));
 return uniforms.get(key);
}
import {animateMove,clearAnimations,preloadAnimations} from './battle-anim.js';
import {setBar, printText} from './gba/gba.js';
import {speciesPicker} from './field-guide.js';
import {cue,moveSound,stopBattleSounds} from './game-audio.js';
const field = document.querySelector('#battlefield');
const targetLabels={normal:'Satu target dekat',any:'Satu target',self:'Diri sendiri',allAdjacent:'Semua di dekat pengguna',allAdjacentFoes:'Kedua lawan',all:'Seluruh arena',allySide:'Sisi tim',allyTeam:'Seluruh tim',foeSide:'Sisi lawan',adjacentAlly:'Rekan',adjacentAllyOrSelf:'Rekan atau diri sendiri',adjacentFoe:'Lawan di dekat pengguna',randomNormal:'Lawan acak',scripted:'Mengikuti efek jurus'};
const typeLabels={Bug:'Serangga',Dark:'Gelap',Dragon:'Naga',Electric:'Listrik',Fairy:'Peri',Fighting:'Petarung',Fire:'Api',Flying:'Terbang',Ghost:'Hantu',Grass:'Daun',Ground:'Tanah',Ice:'Es',Normal:'Normal',Poison:'Racun',Psychic:'Psikis',Rock:'Batu',Steel:'Baja',Water:'Air'};
let animation = 0;
let seen = '';
let megaArt={};
const pendingTimers=new Set();
function later(fn,ms){
  const id=setTimeout(()=>{pendingTimers.delete(id);fn();},ms);
  pendingTimers.add(id);
  return id;
}
function clearTimers(){
  for(const id of pendingTimers)clearTimeout(id);
  pendingTimers.clear();
}
export function setMegaArt(forms){megaArt=forms;}
export function clearField(){
  if(seen)stopBattleSounds();
  field.hidden = true;
  clearAnimations(field);
  field.replaceChildren();
  animation++;
  clearTimers();
  seen='';
}
export function drawField(b,dex){
  field.hidden=false;
  const key = [b.id,b.turn,b.reason,b.preview,b.winner].join('/');
  if (key===seen) return;
  seen=key;
  const cycle=++animation;
  clearTimers();
  // Sheets arrive over the network; warm them now so the first move of the
  // match does not spend its frames waiting on 84 image requests.
  preloadAnimations();
  clearAnimations(field);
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
      item.className=['fighter',side===b.side?'near':'far','slot'+slot,team.length===2?'double':'',u.hp?'':'out',u.hp?'':'faint'].join(' ');
      item.dataset.unit=side+'-'+slot;
      const img=new Image();
      const mega=megaArt[(u.form||'').toLowerCase().replace(/[^a-z0-9]/g,'')];
      img.src='/art/pokemon/'+(mega?'mega/':'')+(side===b.side?'back/':'')+(mega||mon.slug)+'.png';
      img.alt=mon.name;
      const health=document.createElement('div');
      const friendly=side===b.side;
      health.className=['gba-hpbox',friendly?'ally':'foe',team.length===2?'double':'',slot?'slot1':''].join(' ');
      const max=u.maxhp||mon.hp;
      const top=document.createElement('div');top.className='gba-hpbox-top';
      const name=document.createElement('strong');name.className='gba-name';
      name.textContent=(u.form?.includes('Mega')?u.form:mon.name).toUpperCase();
      const lvl=document.createElement('span');lvl.className='gba-level';lvl.textContent='Lv'+(u.level||50);
      top.append(name,lvl);
      const barrow=document.createElement('div');barrow.className='gba-hpbox-bar';
      const mark=document.createElement('b');mark.textContent='HP';
      const bar=document.createElement('div');bar.className='gba-bar';bar.setAttribute('role','progressbar');
      bar.setAttribute('aria-label','HP '+mon.name);
      bar.setAttribute('aria-valuemin','0');
      bar.setAttribute('aria-valuetext',u.hp+' / '+max+' HP');
      const fill=document.createElement('i');bar.append(fill);barrow.append(mark,bar);
      health.append(top,barrow);
      setBar(bar,u.hp,max);
      if(friendly){const number=document.createElement('small');number.className='gba-hp-num';number.textContent=u.hp+' / '+max;health.append(number);}
      if(u.status){const chip=document.createElement('span');chip.className='gba-chip';chip.textContent=u.status.toUpperCase();top.append(chip);}
      item.append(img);info.append(health);
      field.append(item);
    }
  }
  const valid=()=>cycle===animation&&!document.hidden;
  const play=id=>cue(id,{scope:'battle',valid});
  const events=b.events.filter(ev=>ev.audio||!['notice','draw'].includes(ev.effect));
  const spacing=b.modern?260:610;
  events.forEach((ev,i)=>later(()=>{
    if(cycle!==animation) return;
    const sound=ev.audio||({damage:'hit',ball:b.reason==='caught'?'caught':'missed-catch',run:'escape',heal:'potion',hit:'hit'})[ev.effect]||'move';
    if(sound==='caught'||sound==='missed-catch'){
      play('throw');later(()=>{if(valid())play(sound==='caught'?'catch':'break-free');},360);
    }else if(sound==='move')moveSound(ev.effect,{scope:'battle',valid});
    else if(sound==='failed-run')play('break-free');
    else if(sound!=='quiet')play(sound);
    if(ev.effect==='notice'||ev.effect==='draw')return;
    const unit=(side,slot)=>field.querySelector('[data-unit="'+side+'-'+slot+'"]');
    const source=unit(ev.side,ev.actor), target=unit(ev.target_side,ev.target);
    if(!source || !target) return;
    if(ev.effect==='damage'){target.classList.add('flash');later(()=>target.classList.remove('flash'),220);return;}
    const frames=ev.effect==='run'?[4,5,4,5]:ev.effect==='heal'?[0,9,9,6]:
      ev.effect==='ball'?[6,6,7,8]:[6,7,7,8];
    coaches[ev.side]?.([...frames.map(frame=>[frame,1]),[0,0]]);
    const mon=dex[b.teams[ev.side][ev.actor].species];
    const move=mon.build?.moves.find(m=>m.name===ev.effect);
    animateMove(field,source,target,ev.effect,move);
    source.classList.add('lunge');
    if(!b.modern)later(()=>target.classList.add('flash'),170);
    later(()=>{target.classList.remove('flash');source.classList.remove('lunge');},580);
  },i*spacing));
  if(b.winner!==null&&!['caught','escaped'].includes(b.reason)){
    later(()=>{if(valid())play(b.winner===b.side?'victory':'defeat');},events.length*spacing+120);
  }
}
let draft;
export function battlePanel(panel,b,dex,profile,send,stock=[]){
  const key=[b.id,b.turn,b.side,b.waiting,b.winner,b.reason,b.preview].join('/');
  if(draft?.key!==key)draft={key,stage:'main',orders:[],move:null,leads:[],mega:false};
  const allies=b.teams[b.side],foes=b.teams[1-b.side];
  const living=team=>team.flatMap((u,i)=>u.hp>0?[i]:[]);
  const actors=living(allies).filter(i=>allies[i].canAct!==false);
  const redraw=()=>battlePanel(panel,b,dex,profile,send,stock);
  const stage=s=>{draft.stage=s;redraw();panel.querySelector('.battle-choices button:not(:disabled)')?.focus({preventScroll:true});};
  panel.replaceChildren();
  const copy=document.createElement('div');copy.className='battle-copy';
  const meta=document.createElement('small');
  meta.textContent=(b.preview?'Pemilihan tim':'Giliran '+b.turn)+' · '+((b.format||allies.length)===2?'Doubles':'Singles');
  const title=document.createElement('h2'), desc=document.createElement('p');
  desc.id='battle-tip';
  copy.append(meta,title,desc);
  if(b.events.length){
    const history=document.createElement('details'), label=document.createElement('summary');
    label.textContent='Catatan giliran';history.append(label);
    for(const e of b.events){const line=document.createElement('div');line.textContent=e.text;history.append(line);}
    copy.append(history);
  }
  const choices=document.createElement('div');choices.className='battle-choices';panel.dataset.stage=draft.stage;panel.append(copy,choices);
  choices.addEventListener('focusin',event=>{
    if(event.target.dataset.tip)desc.textContent=event.target.dataset.tip;
  });
  function choice(label,fn,disabled=false,tip=''){
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.disabled=disabled;button.onclick=fn;button.dataset.tip=tip;
    if(tip)button.setAttribute('aria-describedby','battle-tip');
    choices.append(button);
  }
  function back(fn=()=>stage('main')){choice('← Kembali',fn);choices.lastChild.dataset.back='true';}
  const previous=b.events.at(-1)?.text||'';
  if(b.winner!==null||b.reason==='draw'){
    title.textContent=b.reason==='draw'?'Pertarungan seri':b.reason==='caught'?'Pokémon tertangkap!':b.reason==='escaped'?'Berhasil kabur.':b.winner===b.side?'Kamu menang!':'Duel selesai';
    desc.textContent=b.reason==='caught'?'Partner tercatat di koleksi.':b.reason==='escaped'?'Kamu kembali ke jalur eksplorasi.':
      b.reason==='draw'?'Kedua tim kehabisan Pokémon.':b.names[b.winner]+' menang'+(b.winner===b.side?' · +'+({wild:20,trainer:45,pvp:60}[b.kind]??0)+' koin.':'.');
    choice('Lanjutkan',()=>send({op:'continue'}));return;
  }
  if(draft.stage==='forfeit'){
    title.textContent='Menyerah dalam duel ini?';desc.textContent='Kemenangan akan diberikan kepada lawan.';
    back();choice('Ya, menyerah',()=>send({op:'forfeit',id:b.id,turn:b.turn}));return;
  }
  if(b.waiting){
    title.textContent='Menunggu lawan…';desc.textContent='Perintahmu terkirim. Batas giliran '+new Date(b.deadline*1000).toLocaleTimeString('id-ID')+'.';
    choice('Menyerah',()=>stage('forfeit'));return;
  }
  if(b.preview){
    panel.dataset.stage='preview';title.textContent='Siapa yang turun melawan '+b.names[1-b.side]+'?';
    choices.classList.toggle('short-roster',profile.owned.length<=6);
    const needed=b.format;const selected=draft.leads;
    const apply=document.createElement('button');apply.type='button';apply.textContent='Kunci pilihan';
    const refresh=()=>{desc.textContent=selected.length?selected.map((id,i)=>(i+1)+'. '+dex[id].name).join(' / '):'Pilih '+needed+' Pokémon pembuka.';apply.disabled=selected.length!==needed;};
    speciesPicker(choices,dex,profile.owned,{selected,pick(id){const i=selected.indexOf(id);if(i>=0)selected.splice(i,1);else if(selected.length<needed)selected.push(id);else if(needed===1)selected[0]=id;refresh();}});
    apply.onclick=()=>send({op:'lead',id:b.id,members:selected});copy.append(apply);refresh();
    const quit=document.createElement('button');quit.type='button';quit.textContent='Menyerah';quit.onclick=()=>stage('forfeit');copy.append(quit);return;
  }
  const actor=actors[draft.orders.length];
  const mon=actor===undefined?null:dex[allies[actor].species];
  function select(action){draft.move=action;stage('target');}
  function assign(action,target,target_side){draft.orders.push({actor,action,target,target_side,slot:action==='move'?draft.slot:undefined,gimmick:action==='move'&&draft.mega?'mega':undefined});draft.move=null;draft.mega=false;stage(draft.orders.length===actors.length?'confirm':'main');}
  const itemCount=(kind,n)=>n-draft.orders.filter(o=>o.action===kind).length;
  function undo(){draft.orders.pop();stage('main');}
  switch(draft.stage){
    case 'fight':
      if(b.modern){
        const u=allies[actor];title.textContent='Pilih jurus';desc.textContent=mon.name+' · '+u.ability+(u.item?' · '+u.item:'');
        u.moves.forEach((m,i)=>{
          const tip=[typeLabels[m.type]||m.type,({Physical:'Fisik',Special:'Spesial',Status:'Status'})[m.category],'Daya '+(m.power||'—'),'Akurasi '+(m.accuracy??'—'),'Prioritas '+m.priority,targetLabels[m.target]||m.target].join(' · ');
          choice(m.name+'  '+m.pp+'/'+m.maxpp,()=>{
            draft.slot=i;
            if(m.targets?.length)select('move');
            else assign('move',m.target==='self'?actor:(living(foes)[0]??0),m.target==='self'?b.side:1-b.side);
          },m.disabled||m.pp===0,tip);
        });
        if(u.canMegaEvo&&!draft.orders.some(o=>o.gimmick))choice((draft.mega?'✓ ':'')+'Mega Evolution',()=>{draft.mega=!draft.mega;redraw();});
        back();break;
      }
      title.textContent='Pilih jurus';desc.textContent=mon.name+' · Energi '+allies[actor].energy+'/2';
      choice('Serangan biasa',()=>select('attack'),false,'NORMAL · Memulihkan 1 energi');
      choice(mon.skill,()=>select('skill'),!allies[actor].energy,mon.element.toUpperCase()+' · Energi '+allies[actor].energy+'/2');
      back();break;
    case 'bag':{
      title.textContent='Tas trainer';desc.textContent='Pilih item untuk giliran '+mon.name+'.';
      if(b.modern){
        for(const it of stock.filter(i=>i.kind!=='held')){
          const count=itemCount(it.id,it.id==='ball'?profile.balls:it.id==='potion'?profile.potions:(profile.bag[it.id]||0));
          if(count>0)choice(it.name+' ×'+count,()=>select(it.id),it.kind==='ball'&&living(foes).length>1,it.effect);
        }
        back();break;
      }
      const pots=itemCount('potion',profile.potions),balls=itemCount('ball',profile.balls);
      choice('Potion ×'+pots,()=>select('potion'),pots===0);
      if(b.kind==='wild')choice('Poké Ball ×'+balls,()=>select('ball'),balls===0);
      back();break;
    }
    case 'target':{
      if(b.modern){
        const move=allies[actor].moves[draft.slot],it=stock.find(i=>i.id===draft.move);
        title.textContent='Pilih target';desc.textContent=it?.name||move.name;
        const aims=it?it.kind:move.target;
        for(const side of [1-b.side,b.side]){
          const own=side===b.side;if((own&&['ball','adjacentFoe'].includes(aims))||(!own&&['medicine','adjacentAlly','adjacentAllyOrSelf'].includes(aims)))continue;
          for(const i of living(b.teams[side])){
            if(!it&&!move.targets.some(t=>t.target_side===side&&t.target===i))continue;
            const u=b.teams[side][i];choice((own?'Tim · ':'Lawan · ')+dex[u.species].name+' · '+u.hp+' HP',()=>assign(draft.move,i,side),
              it?.kind==='medicine'&&it.id!=='full_heal'&&u.hp===u.maxhp);
          }
        }
        back(()=>stage(it?'bag':'fight'));break;
      }
      title.textContent='Pilih target';desc.textContent=mon.name+' · '+({attack:'Serangan biasa',skill:mon.skill,potion:'Potion',ball:'Poké Ball'}[draft.move]);
      const team=draft.move==='potion'?allies:foes;
      for(const i of living(team)){
        const unit=team[i];choice(dex[unit.species].name+' · '+unit.hp+' HP',()=>assign(draft.move,i));
      }
      back(()=>stage(['potion','ball'].includes(draft.move)?'bag':'fight'));break;
    }
    case 'confirm':
      title.textContent='Kirim giliran ini?';
      desc.textContent=draft.orders.map(o=>{
        if(b.modern){
          const unit=allies[o.actor],m=unit.moves[o.slot],label=o.action==='move'?m.name:o.action==='run'?'Kabur':stock.find(i=>i.id===o.action)?.name;
          const spread=['allAdjacent','allAdjacentFoes','all','foeSide','allySide','allyTeam'].includes(m?.target);
          const target=b.teams[o.target_side??(1-b.side)]?.[o.target];
          return dex[unit.species].name+' · '+label+(o.gimmick?' (Mega)':'')+(spread?' · area':o.action==='run'||!target?'':' → '+dex[target.species].name);
        }
        const name=dex[allies[o.actor].species].name, move=({attack:'Serang',skill:dex[allies[o.actor].species].skill,potion:'Potion',ball:'Poké Ball',run:'Kabur'})[o.action];
        return name+' · '+move+(o.action==='run'?'':' → '+dex[(o.action==='potion'?allies:foes)[o.target].species].name);
      }).join(' / ');
      choice('Kirim giliran',()=>send({op:'turn',id:b.id,turn:b.turn,orders:draft.orders}));back(undo);break;
    case 'party':
      title.textContent='Pokémon aktif';desc.textContent=allies.map(u=>dex[u.species].name+' · '+u.hp+'/'+(u.maxhp||dex[u.species].hp)+' HP'+(u.ability?' · '+u.ability:'')+(u.item?' · '+u.item:'')).join('  /  ');
      back();break;
    case 'escape':
      title.textContent='Tinggalkan battle?';desc.textContent='Mencoba kabur memakai giliran Pokémon ini.';
      choice('Coba kabur',()=>assign('run',living(foes)[0]),allies[actor].canEscape===false,'Kecepatan dan kondisi Pokémon menentukan peluang kabur.');choice('Menyerah',()=>stage('forfeit'));back();break;
    default:
      title.textContent='Apa yang akan dilakukan '+mon.name+'?';
      desc.textContent=previous;
      choice('Bertarung',()=>stage('fight'));if(!b.modern||b.kind==='wild')choice('Tas',()=>stage('bag'));
      choice('Pokémon',()=>stage('party'));
      if(b.kind==='wild')choice('Kabur',()=>stage('escape'));else choice('Menyerah',()=>stage('forfeit'));
      if(draft.orders.length)back(undo);
  }
  if(panel.closest('#game.in-battle') && document.activeElement===document.body)
    choices.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
