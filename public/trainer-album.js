import {dayStops} from './journeys.js';
import {dailyTrainers} from './schedules.js';
import {phaseAt} from './world-clock.js?v=cast1';

const art='/art/keepsakes/';
function el(tag,text,className){
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(className)node.className=className;
  return node;
}
function artImage(file,alt){
  const im=el('img');im.src=art+file+'.webp';im.alt=alt;return im;
}
function hearts(value){
  const bar=el('span','â™¥'.repeat(value)+'â™¡'.repeat(5-value),'bond-hearts');
  bar.setAttribute('aria-label',value+' dari 5 hati');return bar;
}
const hhmm=value=>{const minute=Math.ceil(value-1e-7);return String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');};

export function itinerary(id,minutes,schedules,routines){
  const day=Math.floor(minutes/1440)*1440;
  const routine=routines.get(id);
  const boundaries=new Set([0,360,660,960,1140,1440,...(routine?.sleep||[])]);
  for(const visit of routine?.visits||[]){boundaries.add(visit.start);boundaries.add(visit.end);}
  const sorted=[...boundaries].sort((a,b)=>a-b),rows=[];
  for(let n=0;n+1<sorted.length;n++){
    const start=sorted[n],end=sorted[n+1],at=day+start;
    const actor=dailyTrainers(schedules[phaseAt(at)],routines,at).find(t=>t.path[0]===id);
    if(!actor)continue;
    const activity=actor.sleeping?'Tidur':actor.activity||'Berada di lokasi';
    const previous=rows.at(-1);
    if(previous?.area===actor.area&&previous.activity===activity&&previous.end===start)previous.end=end;
    else rows.push({start,end,area:actor.area,activity});
  }
  return rows;
}

export function trainerDex(panel,ctx){
  const {world,profile,catalog,routines,schedules,minutes}=ctx;
  const label=el('label','Pilih trainer'),select=el('select');label.append(select);
  for(let id=0;id<world.trainers.length;id++)select.add(new Option(world.trainers[id][0],id));
  select.value=String(ctx.selected);
  const sheet=el('article',undefined,'trainer-sheet'),schedule=el('div',undefined,'trainer-stops');
  panel.append(el('h2','Dex Trainer'),label,sheet,schedule);
  let day,rows=[];
  function stops(now){
    const id=Number(select.value),today=Math.floor(now/1440);
    if(day!==today){
      day=today;rows=ctx.journeys?dayStops(ctx.journeys.actors.find(a=>a.trainer===id),now):itinerary(id,now,schedules,routines);schedule.replaceChildren();
      if(!rows.length){schedule.append(el('p','Jadwal mengikuti perjalananmu.'));return;}
      const list=el('ol');schedule.append(el('h3','Jadwal hari ini'),list);
      for(const row of rows){
        const li=el('li');li.append(el('time',hhmm(row.start)+' â€“ '+hhmm(row.end)),el('strong',world.areas[row.area].name),el('small',row.activity));list.append(li);
      }
    }
    const minute=now-today*1440;
    rows.forEach((row,i)=>{
      const li=schedule.lastElementChild.children[i];
      if(minute>=row.start&&minute<row.end)li.setAttribute('aria-current','time');
      else li.removeAttribute('aria-current');
    });
  }
  function detail(now){
    const id=Number(select.value),name=world.trainers[id][0];ctx.onSelect(id);
    const info=el('div'),favorite=catalog.find(g=>g.trainer===id&&id>0);
    const icon=el('span',undefined,'dex-field-sprite');
    icon.setAttribute('role','img');icon.setAttribute('aria-label','Sprite eksplorasi '+name);
    icon.style.backgroundPositionY=(-id*5*32*2)+'px';
    info.append(icon,el('h3',name));
    if(id){info.append(hearts(profile.affection?.[id]||0));if(favorite)info.append(el('small','Hadiah favorit'),el('span',favorite.name));}
    else info.append(el('small','Karakter awal pemain'));
    sheet.replaceChildren(artImage('trainer-'+id,'Ilustrasi seluruh badan '+name),info);
    day=undefined;stops(now);
  }
  select.onchange=()=>detail(ctx.now());detail(minutes);
  return stops;
}

export function giftShelf(panel,{catalog,profile,trainer,names,choose}){
  const shop=trainer==null;
  panel.append(el('h2',shop?'Rumah Kado Kaldera':'Hadiah untuk '+names[trainer][0]));
  if(!shop)panel.append(hearts(profile.affection?.[trainer]||0));
  const list=shop?catalog:catalog.filter(g=>profile.bag[g.id]>0);
  if(!list.length){panel.append(el('p','Tas hadiahmu kosong. Rumah Kado ada di sisi timur Pusat Kota Kaldera.'));return;}
  const rack=el('div',undefined,'gift-rack');panel.append(rack);
  for(const g of list){
    const row=el('article',undefined,'gift-card'),description=el('div'),action=el('button',shop?'Beli Â· '+g.price+' koin':'Berikan Â· +'+Math.min(5-(profile.affection?.[trainer]||0),g.trainer===trainer?2:1)+' â™¥');
    action.type='button';action.disabled=shop?profile.coins<g.price:(profile.affection?.[trainer]||0)>=5;
    action.setAttribute('aria-label',(shop?'Beli ':'Berikan ')+g.name);
    action.onclick=()=>choose(g);
    description.append(el('h3',g.name),el('p',g.detail),el('small',(g.trainer?'Favorit '+names[g.trainer][0]+' Â· ':'')+'Di tas '+(profile.bag[g.id]||0)),action);
    row.append(artImage(g.id,''),description);rack.append(row);
  }
  if(!shop&&(profile.affection?.[trainer]||0)>=5)panel.prepend(el('p','Affection sudah penuh. Hadiah tetap di tasmu.'));
}

