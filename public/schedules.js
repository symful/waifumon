import {errands} from './civic-routes.js';

const phaseStart={morning:360,day:660,evening:960,night:1140};
const localMinute=value=>((value%1440)+1440)%1440;

// Positions are sampled from the clock, including time spent off-camera or in another building.
function timeline(points,start){
  const events=[];
  let time=start,distance=0,dx=0,dy=1;
  function event(duration,x,y,walking){
    if(duration>0)events.push({start:time,end:time+duration,x,y,dx,dy,distance,walking});
    time+=duration;
  }
  for(let i=0;i<points.length;i++){
    const [x,y,wait=0]=points[i];
    event(wait,x,y,false);
    if(i+1===points.length){events.push({start:time,end:Infinity,x,y,dx,dy,distance,walking:false});break}
    const [nx,ny]=points[i+1],length=Math.hypot(nx-x,ny-y);
    if(!length)continue;
    dx=(nx-x)/length;dy=(ny-y)/length;
    event(length/2,x,y,true);distance+=length;
  }
  return {events,end:Math.ceil(time)};
}
const deliveries=errands.flatMap(resident=>{
  let at=resident.start;
  return resident.legs.map(({area,points,line},i)=>{
    const route=timeline(points,at),start=at;
    at=route.end;
    return {name:resident.name,line,area,path:[resident.style,...points[0].slice(0,2),...points[1].slice(0,2)],
      route,start,end:i===resident.legs.length-1?resident.end:at};
  });
});
export function residentsAt(period,area,minutes){
  const time=localMinute(minutes);
  return [...period.residents.filter(actor=>actor.area===area),
    ...deliveries.filter(actor=>actor.area===area&&actor.start<=time&&time<actor.end)];
}
export function sampleRoute(route,time){
  const leg=route.events.find(e=>time<e.end);
  const advanced=leg.walking?Math.max(0,time-leg.start)*2:0;
  return {x:leg.x+leg.dx*advanced,y:leg.y+leg.dy*advanced,dx:leg.dx,dy:leg.dy,
    stride:((leg.distance+advanced)*8/19)%1,walking:leg.walking};
}
export function placeScheduledActors(engine,scene,minutes){
  const time=localMinute(minutes);
  for(const {slot,route} of scene.timedActors){
    const p=sampleRoute(route,time);
    engine.place_scheduled_actor(slot,p.x,p.y,p.dx,p.dy,p.stride,p.walking);
  }
}
const workRoutes=new WeakMap();
// Each phase uses the same ordered trainer list for the renderer and the server's duel selection.
function inWindow(time,start,end){
  return start<end?time>=start&&time<end:time>=start||time<end;
}
export function dailyTrainers(period,routines,minutes){
  const time=((minutes%1440)+1440)%1440;
  return period.trainers.map(trainer=>{
    const routine=routines.get(trainer.path[0]);
    if(!routine)return trainer;
    if(inWindow(time,...routine.sleep))return {...trainer,area:routine.home,sleeping:true};
    const visit=routine.visits.find(v=>{
      const day=Math.floor(minutes/1440)-(v.start>v.end&&time<v.end?1:0);
      return inWindow(time,v.start,v.end)&&((day%v.every)+v.every)%v.every===v.offset;
    });
    return visit||trainer;
  });
}
export function scheduledScene(scene,schedules,phase,cast=schedules[phase].trainers,minutes=phaseStart[phase]){
  const period=schedules[phase];
  const present=cast.filter(actor=>actor.area===scene.id);
  const trainers=present.filter(actor=>!actor.sleeping);
  const residents=residentsAt(period,scene.id,minutes);
  const patrols=trainers.map(trainer=>trainer.path);
  const activities=trainers.map(trainer=>trainer.activity);
  const clerk=scene.area.clerk?{...scene.area.clerk,...period.clerks[scene.id]}:undefined;
  const timedActors=[];
  trainers.forEach((actor,slot)=>{
    if(!actor.workRoute)return;
    if(!workRoutes.has(actor))workRoutes.set(actor,timeline(actor.workRoute,actor.start??phaseStart[phase]));
    timedActors.push({slot,route:workRoutes.get(actor)});
  });
  const firstResident=trainers.length+(scene.area.staff?1:0);
  residents.forEach((actor,i)=>{if(actor.route)timedActors.push({slot:firstResident+i,route:actor.route})});
  return {...scene,patrols,timedActors,sleeper:present.find(t=>t.sleeping)?.path[0],scheduledTrainers:trainers,area:{...scene.area,patrols,activities,residents,clerk}};
}

export function applyScheduledPoses(engine,scene){
  const idle=scene.scheduledTrainers.flatMap((actor,i)=>actor.pose==='idle'?[i]:[]);
  engine.set_idle_trainers(new Uint8Array(idle));
  scene.scheduledTrainers.forEach((actor,i)=>{
    if(actor.circuit)engine.set_actor_circuit(i,new Uint8Array(actor.circuit.flat()));
  });
  scene.area.residents.forEach((actor,i)=>{
    if(actor.circuit)engine.set_resident_circuit(i,new Uint8Array(actor.circuit.flat()));
  });
}
