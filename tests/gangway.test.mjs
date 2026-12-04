import test from 'node:test';
import assert from 'node:assert/strict';
import {fleet,berth} from '../public/dock-schedule.js';
import {passengerState} from '../public/gangway.js';
import {motionView} from '../public/motion-heading.js';
import {sampleSpan} from '../public/journeys.js';

test('Penumpang naik dan turun menghadap lintasan dengan jarak badan yang cukup',()=>{
 for(const boat of fleet){
  const groups=boat.kind===0?[4,5]:[boat.kind===2?1:2];
  for(const count of groups)for(const boarding of [false,true]){
   let before=[];
   for(let frame=0;frame<=1200;frame++){
    const poses=Array.from({length:count},(_,i)=>passengerState(boat,count,i,frame/1200,boarding));
    for(const [i,p] of poses.entries()){
     if(!p||p.alpha<.1)continue;
     const old=before[i];
     if(old&&p.walking){
      const dx=p.x-old.x,dy=p.y-old.y;
      if(Math.hypot(dx,dy)>.001)assert.ok(dx*p.dx+dy*p.dy>=Math.hypot(dx,dy)*.999);
     }
     if(p.y<berth.y*8-30&&p.y>28*8&&p.walking){
       assert.ok(boarding?p.dy>.99:p.dy<-.99);
       assert.equal(motionView(p.dx,p.dy).row,boarding?0:1);
     }
     for(const other of poses.slice(0,i)){
       if(!other||other.alpha<.1)continue;
       const scale=Math.max(p.scale,other.scale);
       assert.ok(Math.abs(p.x-other.x)>=16*scale||Math.abs(p.y-other.y)>=26*scale,boat.name+' '+frame);
     }
    }
    before=poses;
   }
  }
 }
});
test('Rute pekerja berbalik di tempat sebelum melanjutkan langkah',()=>{
 const data={paths:[[[2,3,0,0],[8,3,3,6],[8,3,3.16,6],[2,3,6.16,12]]]};
 const span={area:1,route:0,start:0,end:6.16,repeat:1},actor={period:1440,spans:[span]};
 const pose=m=>sampleSpan(data,actor,span,m);
 const a=pose(3.01),b=pose(3.08),c=pose(3.15),moving=pose(3.2);
 assert.deepEqual([a.x,b.x,c.x],[8,8,8]);assert.ok(a.dx>.9&&c.dx<-.9);
 assert.ok(!b.walking&&b.pivoting&&moving.walking&&moving.dx<0&&moving.x<c.x);
 assert.deepEqual(motionView(1,0),{row:2,mirror:true});
 assert.deepEqual(motionView(-1,0),{row:2,mirror:false});
});


test('Penumpang tepat di depan MC tercebur ke air lalu naik lagi ke dermaga',async()=>{
 const {slipPose,slipStart,waterImpact}=await import('../public/gangway.js');
 const {layout}=await import('../public/terrain.js'),{readFileSync}=await import('node:fs');
 const dock=layout(JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url))),41);
 const tile=p=>dock.ground[Math.floor(p.y/8)*dock.cols+Math.floor(p.x/8)];
 const boat=fleet[0],start=passengerState(boat,5,3,slipStart),foot=slipPose(boat,slipStart),wet=slipPose(boat,waterImpact+.001);
 assert.equal(slipPose(boat,slipStart-.001),null);assert.deepEqual([foot.x,foot.y],[start.x,start.y]);
 assert.equal(tile({x:wet.impactX,y:wet.impactY}),10);assert.notEqual(wet.waterline,null);
 assert.equal(slipPose(boat,1).walking,true);assert.equal(tile(slipPose(boat,1)),9);
 assert.equal(passengerState(boat,5,4,1).atPlaza,true);
});
