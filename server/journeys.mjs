import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {layout} from '../public/terrain.js';
import {dailyTrainers} from '../public/schedules.js';
import {phaseAt} from '../public/world-clock.js';
import {dockPeople} from '../public/dock-schedule.js';
import {errands} from '../public/civic-routes.js';

const read=file=>JSON.parse(readFileSync(new URL('../public/'+file,import.meta.url)));
const world=read('world.json'),periods=read('schedules.json'),plans=new Map(read('routines.json').map(r=>[r.id,r]));
const maps=world.areas.map((_,i)=>layout(world,i,{cave:true,lake:true,cuts:0}));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const cache=new Map();
function footpath(area,a,b){
  const key=[area,...a,...b].join('/');
  if(cache.has(key))return cache.get(key);
  const m=maps[area],w=m.cols,pack=([x,y])=>x+y*w,unpack=k=>[k%w,Math.floor(k/w)];
  const free=(x,y)=>x>0&&y>0&&x<w-1&&y<m.rows-1&&m.tiles[x+y*w]!==1;
  const from=pack(a),to=pack(b),parents=new Int32Array(w*m.rows).fill(-1),queue=[from];
  parents[from]=from;
  for(let head=0;head<queue.length&&parents[to]<0;head++){
    const here=queue[head],[x,y]=unpack(here);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const nx=x+dx,ny=y+dy,k=nx+ny*w;
      if(free(nx,ny)&&free(nx,y)&&free(x,ny)&&parents[k]===-1){parents[k]=here;queue.push(k);}
    }
  }
  if(parents[to]<0||!free(...a))throw Error('Jalur terputus '+m.area.name+' '+a+' → '+b);
  const steps=[];for(let k=to;k!==from;k=parents[k])steps.push(unpack(k));
  steps.push(a);steps.reverse();
  const path=steps.filter((point,i)=>i===0||i===steps.length-1||point[0]-steps[i-1][0]!==steps[i+1][0]-point[0]||point[1]-steps[i-1][1]!==steps[i+1][1]-point[1]);
  cache.set(key,path);return path;
}
function gates(from,to){
  const path=new Map([[from,[]]]),queue=[from];
  for(let i=0;i<queue.length;i++){
    const at=queue[i];if(at===to)return path.get(at);
    for(const e of maps[at].exits)if(!path.has(e.to)){
      path.set(e.to,[...path.get(at),e]);queue.push(e.to);
    }
  }
  throw Error('Kawasan terpisah '+from+' / '+to);
}
const destination=(area,point)=>({area,point});
function travel(from,to){
  let {area,point}=from;const parts=[];
  for(const door of gates(area,to.area)){
    parts.push(part(area,footpath(area,point,door.point),'travel','Berjalan menuju '+world.areas[to.area].name));
    point=maps[door.to].exits.find(e=>e.to===area).point;area=door.to;
  }
  parts.push(part(area,footpath(area,point,to.point),'travel','Berjalan menuju '+world.areas[to.area].name));
  return parts.filter(p=>p.length>0);
}
function part(area,points,pose,activity){
  let t=0,d=0;const keys=[];
  points.forEach(([x,y,wait=0],i)=>{
    if(i){const delta=dist([x,y],points[i-1]);d+=delta;t+=delta/2;}
    keys.push([x,y,t,d]);
    let pause=wait;
    if(points[i+1]){
      const [nx,ny]=points[i+1],[px,py]=points[i-1]||[x,y];
      const bend=Math.abs(Math.atan2((x-px)*(ny-y)-(y-py)*(nx-x),(x-px)*(nx-x)+(y-py)*(ny-y)));
      if(!i||bend>Math.PI/8)pause=Math.max(pause,.16);
    }
    if(pause){t+=pause;keys.push([x,y,t,d]);}
  });
  return {area,keys,pose,activity,length:t};
}
const duration=parts=>parts.reduce((n,p)=>n+p.length,0);
function walkCycle(a){
  if(a.pose==='off'||a.pose==='sleep')return part(a.area,[a.point],a.pose,a.activity);
  let points=a.workRoute||a.circuit;
  if(!points&&!same(a.point,a.path.slice(3,5)))points=[a.point,a.path.slice(3,5)];
  if(!points)return part(a.area,[a.point],a.pose==='idle'?'idle':'work',a.activity);
  // Reverse an open work route so the next round starts where the previous one ended.
  const loop=points.map(([x,y,w])=>[x,y,Math.min(w??2,12)]);
  if(!same(loop[0],loop.at(-1))){
    if(a.circuit)loop.push(loop[0].slice(0,2));
    else loop.push(...loop.slice(0,-1).reverse().map(([x,y])=>[x,y]));
  }
  return part(a.area,loop,'round',a.activity);
}
function scheduleWindows(boundaries,assignment){
  const slots=[];
  for(let i=0;i+1<boundaries.length;i++){
    const start=boundaries[i],end=boundaries[i+1],a=assignment(start);
    if(slots.at(-1)?.a.key===a.key)slots.at(-1).end=end;
    else slots.push({start,end,a});
  }
  return slots;
}
function atDays(n,boundaries){
  const times=new Set();for(let day=-1;day<=n;day++)for(const t of boundaries)times.add(day*1440+t);
  times.add((n+1)*1440);return [...times].sort((a,b)=>a-b);
}
export function buildJourneys(){
  const paths=[],ids=new Map(),actors=[];
  function pathId(keys){
    const key=JSON.stringify(keys);if(!ids.has(key)){ids.set(key,paths.length);paths.push(keys);}
    return ids.get(key);
  }
  function track(meta,period){
    const spans=[];actors.push({...meta,period,spans});
    return (start,end,p,repeat=1)=>{
      if(end<=0||start>=period||end-start<.00001)return;
      spans.push({start,end,area:p.area,pose:p.pose,activity:p.activity,route:pathId(p.keys),repeat});
    };
  }
  function writeParts(emit,parts,at,scale){
    for(const p of parts){const end=at+p.length*scale;emit(at,end,p);at=end;}return at;
  }
  function transitions(emit,windows){
    for(let i=1;i<windows.length-1;i++){
      const {a,start,end}=windows[i],before=windows[i-1].a,after=windows[i+1].a;
      const parked=a.pose==='sleep'||a.pose==='off';
      const incoming=parked?[]:travel(before,a),outgoing=!parked&&(after.pose==='sleep'||after.pose==='off')?travel(a,after):[];
      if(!parked&&before.pose==='sleep')incoming.unshift({...part(before.area,[before.point],'rise','Bangun tidur'),length:2});
      if(!parked&&after.pose==='sleep')outgoing.push({...part(after.area,[after.point],'lie','Bersiap tidur'),length:2});
      const scale=Math.min(1,(end-start)*.88/Math.max(.001,duration(incoming)+duration(outgoing)));
      const begin=writeParts(emit,incoming,start,scale),finish=end-duration(outgoing)*scale;
      const cycle=walkCycle(a),repeat=cycle.length?Math.max(1,Math.round((finish-begin)/cycle.length)):1;
      emit(begin,finish,cycle,repeat);writeParts(emit,outgoing,finish,scale);
    }
  }
  for(const [id,r] of plans){
    const gcd=(a,b)=>b?gcd(b,a%b):a,days=r.visits.reduce((a,v)=>a*v.every/gcd(a,v.every),1);
    const bounds=atDays(days,[0,360,660,960,1140,...r.sleep,...r.visits.flatMap(v=>[v.start,v.end])]);
    const identify=new Map();
    const windows=scheduleWindows(bounds,m=>{
      const t=dailyTrainers(periods[phaseAt(m)],plans,m).find(a=>a.path[0]===id);
      if(t.sleeping)return {key:'bed',pose:'sleep',area:r.home,point:world.areas[r.home].bed,activity:'Tidur'};
      if(!identify.has(t))identify.set(t,identify.size);
      return {...t,key:identify.get(t),point:t.workRoute?.[0].slice(0,2)||t.circuit?.[0]||t.path.slice(1,3)};
    });
    transitions(track({trainer:id,name:world.trainers[id][0],style:id},days*1440),windows);
  }
  const shelter={
    'Nenek Rumi':destination(0,[17,27]),'Bu Mira':null,'Pak Wira':destination(13,[32,2]),
    'Pak Bima, satpam':destination(0,[29,17]),'Bu Lintang, satpam':destination(12,[31,17])
  };
  const door=maps[8].exits.find(e=>world.areas[e.to].parent===8)||maps[8].exits[0];
  shelter['Bu Mira']=destination(8,door.point);
  const residents=new Map(Object.values(periods).flatMap(p=>p.residents.map(r=>[r.name,r.path[0]])));
  for(const [name,style] of residents){
    const windows=scheduleWindows(atDays(1,[0,360,660,960,1140]),m=>{
      const phase=phaseAt(m),a=periods[phase].residents.find(r=>r.name===name);
      return a?{...a,key:phase,point:a.path.slice(1,3),activity:a.line}:{...shelter[name],key:'off',pose:'off',activity:''};
    });
    transitions(track({name,style},1440),windows);
  }
  for(const e of errands){
    const emit=track({name:e.name,style:e.style},1440),first=e.legs[0],last=e.legs.at(-1);
    const from=destination(first.area,first.points[0].slice(0,2)),to=destination(last.area,last.points.at(-1).slice(0,2));
    const home=e.style===5?destination(39,maps[39].exits[0].point):e.name==='Bu Leli'||e.name==='Gilang'?destination(0,[61,37]):destination(10,[50,27]);
    const enter=travel(home,from),leave=travel(to,home),back=travel(to,from);
    const rounds=e.legs.map(l=>part(l.area,l.points.map(([x,y,wait])=>[x,y,Math.min(12,wait||0)]),'errand',l.line));
    const available=e.end-e.start-duration(enter)-duration(leave);
    const repeats=Math.max(1,Math.round((available+duration(back))/(duration(rounds)+duration(back))));
    const scale=available/(repeats*duration(rounds)+(repeats-1)*duration(back));
    let t=writeParts(emit,enter,e.start,1);
    for(let n=0;n<repeats;n++){
      if(n)t=writeParts(emit,back,t,scale);
      t=writeParts(emit,rounds,t,scale);
    }
    writeParts(emit,leave,t,1);
  }
  for(const [name,style,area,points,line] of dockPeople){
    const emit=track({name,style},1440);
    const stops=[...points,...points.slice(0,-1).reverse().map(([x,y])=>[x,y])];
    const routed=[stops[0]];
    for(let i=1;i<stops.length;i++){
      const leg=footpath(area,stops[i-1].slice(0,2),stops[i].slice(0,2)).slice(1);
      if(leg.length)leg[leg.length-1]=stops[i];
      routed.push(...leg);
    }
    const path=part(area,routed,'errand',line);
    const hours={
      'Nita, pengatur antrean':[330,1280],'Rafi, kuli angkut':[300,1160],
      'Bu Nuri, penjual sate':[420,1275],'Mbak Sari, penjual es':[500,1100],
      'Pak Man, penjual bekal':[295,1130],'Alya, penumpang':[340,1150],
      'Raka, penumpang':[390,1040],'Ibu Asih':[360,1080],'Bagas, pemusik keliling':[340,1260]
    }[name] || (area===42 && !name.startsWith('Bu Rini') && !name.startsWith('Yudi')?[320+style*2,1180+style]:null);
    if(!hours){emit(0,1440,path,Math.max(1,Math.round(1440/path.length)));continue;}
    const [start,end]=hours;
    const gate=destination(area,maps[area].exits[0].point),work=destination(area,points[0].slice(0,2));
    const enter=travel(gate,work),leave=travel(work,gate);
    const rest=part(area,[gate.point],'off','Selesai bertugas');
    emit(0,start,rest);
    const begin=writeParts(emit,enter,start,1),finish=end-duration(leave);
    emit(begin,finish,path,Math.max(1,Math.round((finish-begin)/path.length)));
    writeParts(emit,leave,finish,1);emit(end,1440,rest);
  }
  return {paths,actors};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(process.argv[2],JSON.stringify(buildJourneys()));

