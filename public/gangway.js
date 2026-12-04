import {berth} from './dock-schedule.js?v=pesisir1';
import {turnAngle} from './motion-heading.js?v=pesisir1';

export const pierX=berth.x*8+4,pierY=berth.y*8+4;
export const arrivalSeconds=15;
const plazaY=26*8+4;
const pace=42,headway=1.48,firstOnDeck=.62;
const cache=new Map();
const destinations=[[-62,-8],[64,-8],[-32,4],[32,4],[0,0]];
const clamp=x=>Math.max(0,Math.min(1,x));

function route(boat,index){
 const [ox,oy]=destinations[index];
 const points=[[pierX+Math.max(27,boat.width*.18),pierY+25],[pierX,pierY+25],[pierX,plazaY]];
 if(ox||oy)points.push([pierX+ox,plazaY+oy]);
 let time=0,distance=0,lastAngle=null;const legs=[];
 for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[nx,ny]=points[i];
   const dx=nx-x,dy=ny-y,length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
   if(lastAngle!==null){
     const end=time+.17;
     legs.push({x,y,dx:0,dy:0,from:lastAngle,to:angle,start:time,end,distance,length:0});time=end;
   }
   const end=time+length/pace;
   legs.push({x,y,dx,dy,from:angle,to:angle,start:time,end,distance,length});
   distance+=length;time=end;lastAngle=angle;
 }
 return {legs,end:time};
}
function manifest(boat,count){
 const key=boat.kind+'/'+count;
 if(!cache.has(key)){
   const passengers=Array.from({length:count},(_,i)=>route(boat,i));
   const duration=Math.max(...passengers.map((r,i)=>r.end+i*headway))-firstOnDeck;
   cache.set(key,{passengers,duration});
 }
 return cache.get(key);
}
// Progress always follows the actual direction of travel, including the return voyage.
export function passengerState(boat,count,index,progress,boarding=false){
 const {passengers,duration}=manifest(boat,count),r=passengers[index];
 const u=clamp(progress),clock=firstOnDeck+(boarding?1-u:u)*duration-index*headway;
 const waiting=index===0?firstOnDeck:index===1?.16:-Infinity;
 const time=Math.max(clock,waiting);
 if(time<0)return null; // Inside the cabin until the preceding passenger clears the doorway.
 const leg=r.legs.find(s=>time<s.end)||r.legs.at(-1),f=clamp((time-leg.start)/(leg.end-leg.start));
 const angle=turnAngle(leg.from,leg.to,f)+(boarding?Math.PI:0);
 const y=leg.y+leg.dy*f,d=leg.distance+leg.length*f;
 return {x:leg.x+leg.dx*f,y,dx:Math.cos(angle),dy:Math.sin(angle),scale:.66+.34*clamp((pierY+20-y)/24),
   alpha:clamp(time/.18),walking:u>0&&u<1&&clock>waiting&&time<r.end&&leg.length>0,turning:!leg.length&&time<r.end,
   stride:d/20,atPlaza:time>=r.end};
}

