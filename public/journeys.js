const wrap=(n,period)=>((n%period)+period)%period;
export function spanAt(actor,minutes){
  const at=wrap(minutes,actor.period),spans=actor.spans;
  let lo=0,hi=spans.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(spans[mid].end<=at)lo=mid+1;else hi=mid;}
  return spans[lo]?.start<=at?spans[lo]:null;
}
export function sampleSpan(data,actor,span,minutes){
  const keys=data.paths[span.route],last=keys.at(-1);
  const progress=Math.max(0,Math.min(1,(wrap(minutes,actor.period)-span.start)/(span.end-span.start)));
  const t=progress===1?last[2]:((progress*span.repeat)%1)*last[2];
  let lo=1,hi=keys.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(keys[mid][2]<=t)lo=mid+1;else hi=mid;}
  const a=keys[Math.min(lo-1,keys.length-1)],b=keys[lo]||a,dx=b[0]-a[0],dy=b[1]-a[1];
  const f=b[2]>a[2]?(t-a[2])/(b[2]-a[2]):0;
  const prior=keys[Math.max(0,lo-2)],next=keys[Math.min(keys.length-1,lo+1)];
  const directionX=dx||dy?dx:a[0]-prior[0]||next[0]-b[0],directionY=dx||dy?dy:a[1]-prior[1]||next[1]-b[1];
  return {x:a[0]+dx*f,y:a[1]+dy*f,dx:directionX,dy:directionY||(!directionX?1:0),walking:Boolean(dx||dy),stride:((a[3]+(b[3]-a[3])*f)*8/19)%1,progress};
}
export function dayStops(actor,minutes){
  if(!actor)return [];
  const day=Math.floor(minutes/1440)*1440,offset=wrap(day,actor.period),rows=[];
  for(const s of actor.spans){
    const start=Math.max(0,s.start-offset),end=Math.min(1440,s.end-offset);
    if(end<=start||s.pose==='off')continue;
    const prev=rows.at(-1);
    if(prev&&prev.area===s.area&&prev.activity===s.activity)prev.end=end;
    else rows.push({start,end,area:s.area,activity:s.activity});
  }
  return rows;
}
export function worldCast(data){
  const views=new WeakMap(),delays=new Map();
  let talking=null;
  function local(actor,now){
    if(talking?.actor===actor)return talking.at;
    const delayed=delays.get(actor);
    if(!delayed)return now;
    const lag=Math.max(0,delayed.lag-(now-delayed.start)*.5);
    if(!lag){delays.delete(actor);return now;}
    return now-lag;
  }
  function view(actor,span){
    if(!views.has(span)){
      const [x,y]=data.paths[span.route][0];
      views.set(span,{actor,span,area:span.area,name:actor.name,path:[actor.style,x,y,x,y],line:span.activity,activity:span.activity});
    }
    return views.get(span);
  }
  return {
    data,local,begin(actor,now){if(actor)talking={actor,at:local(actor,now)};},
    end(now){if(talking){delays.set(talking.actor,{start:now,lag:Math.max(0,now-talking.at)});talking=null;}},
    reset(){talking=null;delays.clear();},
    at(actor,now){return spanAt(actor,local(actor,now));},
    area(base,schedule,phase,now,previous){
      const trainers=[],residents=[];let bedroom=null;
      for(const actor of data.actors){
        const span=spanAt(actor,local(actor,now));
        if(!span||span.area!==base.id||span.pose==='off')continue;
        const v=view(actor,span);
        if(['sleep','rise','lie'].includes(span.pose))bedroom=v;
        else (actor.trainer?trainers:residents).push(v);
      }
      const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
      if(previous?.id===base.id&&previous.phase===phase&&previous.bedroom===bedroom&&same(trainers,previous.scheduledTrainers)&&same(residents,previous.area.residents))return previous;
      const patrols=trainers.map(a=>a.path),area=base.area;
      const clerk=area.clerk?{...area.clerk,...schedule[phase].clerks[base.id]}:undefined;
      const slots=[...trainers,...(area.staff?[null]:[]),...residents];
      return {...base,phase,patrols,slots,bedroom,sleeper:bedroom?.actor.trainer,scheduledTrainers:trainers,area:{...area,clerk,residents,activities:trainers.map(t=>t.activity)}};
    },
    place(engine,scene,now){
      scene.slots.forEach((v,i)=>{
        if(!v)return;
        const p=sampleSpan(data,v.actor,v.span,local(v.actor,now));
        engine.place_scheduled_actor(i,p.x,p.y,p.dx,p.dy,p.stride,p.walking);
        engine.set_actor_working(i,!p.walking&&['work','errand','round'].includes(v.span.pose));
      });
    }
  };
}

