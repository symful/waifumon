import {turnAngle} from './motion-heading.js';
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
  let directionX=dx,directionY=dy,pivoting=false;
  if(!dx&&!dy){
    let prior=keys[lo-2],next=keys[lo+1];
    if(!prior&&actor.spans){
      const at=actor.spans.indexOf(span);
      const previous=progress*span.repeat>=1?span:actor.spans[(at+actor.spans.length-1)%actor.spans.length];
      if(previous?.area===span.area)prior=data.paths[previous.route].findLast(k=>k[0]!==a[0]||k[1]!==a[1]);
    }
    const incoming=prior?Math.atan2(a[1]-prior[1],a[0]-prior[0]):Math.PI/2;
    const outgoing=next?Math.atan2(next[1]-a[1],next[0]-a[0]):incoming;
    pivoting=Boolean(next)&&b[2]-t<=.16&&Math.cos(outgoing-incoming)<.99;
    const angle=turnAngle(incoming,outgoing,1-(b[2]-t)/.16);
    directionX=Math.cos(angle);directionY=Math.sin(angle);
  }
  return {x:a[0]+dx*f,y:a[1]+dy*f,dx:directionX,dy:directionY,walking:Boolean(dx||dy),pivoting,stride:((a[3]+(b[3]-a[3])*f)*8/19)%1,progress};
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
  const conversations=new Map(),lastPlaced=new WeakMap();
  function local(actor,now){
    const held=conversations.get(actor);
    if(held)return held.at;
    const delayed=delays.get(actor);
    if(!delayed)return now;
    if(now<delayed.start)return delayed.at;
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
    data,local,
    begin(actor,now,angle){
      if(!actor||conversations.has(actor))return;
      // Pin the frame the player actually approached, even at an area or midnight boundary.
      const at=lastPlaced.get(actor)??local(actor,now);
      conversations.set(actor,{at,angle});
    },
    end(now){
      for(const [actor,{at,angle}] of conversations){
        const start=now+(angle==null?0:.18);
        delays.set(actor,{start,at,angle,lag:Math.max(0,start-at)});
      }
      conversations.clear();
    },
    reset(){conversations.clear();delays.clear();},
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
        const at=local(v.actor,now),p=sampleSpan(data,v.actor,v.span,at);
        lastPlaced.set(v.actor,at);
        const held=conversations.get(v.actor),resting=!p.walking&&!p.pivoting;
        const delay=delays.get(v.actor),turning=delay&&now<delay.start;
        if(held){
          if(held.angle!=null){p.dx=Math.cos(held.angle);p.dy=Math.sin(held.angle);}
          p.walking=false;p.pivoting=false;
        }else if(turning){
          const heading=turnAngle(delay.angle,Math.atan2(p.dy,p.dx),1-(delay.start-now)/.18);
          p.dx=Math.cos(heading);p.dy=Math.sin(heading);p.walking=false;
        }
        engine.place_scheduled_actor(i,p.x,p.y,p.dx,p.dy,p.stride,p.walking);
        if(scene.area.type==='terminal'){
          const sitting=v.actor.style>=8&&resting&&scene.area.fixtures.some(([kind,x,y])=>kind==='bench'&&Math.abs(x-p.x)<=2&&y+1===p.y);
          engine.set_actor_seated(i,sitting);
        }
        engine.set_actor_working(i,(v.actor.name==='Nenek Rumi'||!turning)&&resting&&['work','errand','round'].includes(v.span.pose));
      });
    }
  };
}

