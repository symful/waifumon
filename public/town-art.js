import {hash} from './terrain.js';

export function paintLeagueRoads(ctx,scene){
  const colours=['#89979b','#9aa7a4','#a5aeaa','#899c9f','#9eaaa8','#92a09e'];
  const paving=document.createElement('canvas');paving.width=96;paving.height=56;
  const stone=paving.getContext('2d');
  stone.fillStyle='#6d8083';stone.fillRect(0,0,paving.width,paving.height);
  for(let row=0;row<8;row++)for(let col=-1;col<7;col++){
    const n=hash(col,row,11),x=col*16+(row%2)*8,y=row*7;
    stone.fillStyle=colours[n%colours.length];stone.fillRect(x+1,y+1,15,6);
    stone.fillStyle='#b2bcb4';stone.fillRect(x+2,y+1,7+(n%7),1);
    if(n%3===0){stone.fillStyle='#819397';stone.fillRect(x+6+n%4,y+4,3,1)}
  }
  const pattern=ctx.createPattern(paving,'repeat');
  const streets=scene.area.roads.map(([,r,points])=>{
    const p=new Path2D();p.moveTo(points[0][0]*8+4,points[0][1]*8+4);
    for(const [x,y] of points.slice(1))p.lineTo(x*8+4,y*8+4);
    return [p,(r*2+1)*8-2];
  });
  for(const exit of scene.exits.filter(e=>e.edge)){
    const [x,y]=exit.point,p=new Path2D();p.moveTo(x*8+4,y*8+4);
    p.lineTo(exit.label==='Barat'?0:x*8+4,exit.label==='Utara'?0:exit.label==='Selatan'?scene.height:y*8+4);
    streets.push([p,30]);
  }
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  // Paint every curb before the pavers so cross streets meet without seams.
  for(const [extra,ink] of [[4,'#7b806f'],[2,'#eddda9'],[-2,pattern]]){
    ctx.strokeStyle=ink;
    for(const [path,width] of streets){ctx.lineWidth=width+extra;ctx.stroke(path)}
  }
  ctx.restore();
  function rect(x,y,w,h,ink){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h)}
  // An inset brass compass marks the branch from the canal into the arena forecourt.
  const cx=36*8+4,cy=32*8+4;
  for(let dy=-11;dy<=11;dy++)for(let dx=-11;dx<=11;dx++){
    const distance=Math.abs(dx)+Math.abs(dy);
    if(distance>11)continue;
    const rim=distance>=9,cross=dx===0||dy===0;
    rect(cx+dx,cy+dy,1,1,rim?(distance===11?'#555954':'#e5c282'):cross||distance<3?'#d6b579':'#456775');
  }
}

// Counter faces are traced in world pixels against each room's painted furniture.
// Occlude actors whose feet are behind the lip, while leaving customers in front visible.
const fronts={
  boutique:[[229,116,236,141],[237,114,248,141],[249,118,271,142],[272,114,289,140]],
  shop:[[12,68,20,85],[21,69,74,89],[75,65,87,87]],
  hall:[[57,192,67,207],[68,194,129,212],[130,185,140,206]]
};

export function markFurniture(scene){
  const bands=fronts[scene.area.type];
  if(!bands)return;
  scene.depth??=new Uint16Array(scene.width*scene.height);
  for(const [left,top,right,front] of bands)
    for(let y=top;y<front;y++)scene.depth.fill(front,y*scene.width+left,y*scene.width+right);
}

export function drawDocklight(ctx,w,h){
  // An iron-capped lantern on a rope-bound bollard, using the pier's wood palette.
  const rect=(x,y,sw,sh,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,sw,sh)};
  ctx.save();ctx.scale(w/16,h/23);
  rect(5,20,7,2,'#4b4239');rect(7,9,3,12,'#554736');rect(8,10,1,10,'#a27d56');
  rect(6,16,5,1,'#d0ad7a');rect(6,18,5,1,'#bd996c');
  rect(5,4,7,6,'#423b36');rect(6,5,5,3,'#d8c29b');rect(8,5,1,4,'#8a7861');
  rect(4,3,9,1,'#4c4844');rect(6,2,5,1,'#757675');rect(8,1,1,1,'#715a3c');
  ctx.restore();
}

function glowTexture(radius){
  const size=radius*2,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(radius,radius,0,radius,radius,radius);
  g.addColorStop(0,'rgba(255,196,94,.48)');g.addColorStop(.3,'rgba(254,174,69,.35)');
  g.addColorStop(.68,'rgba(248,150,69,.15)');g.addColorStop(1,'rgba(239,143,52,0)');
  c.fillStyle=g;c.fillRect(0,0,size,size);return canvas;
}
let halo;
export function drawNightLights(ctx,scene,cameraX,cameraY,phase,time){
  if(phase!=='night'||!scene?.lamps?.length)return;
  halo??=glowTexture(38);
  ctx.save();ctx.globalCompositeOperation='screen';
  for(const {x,y,footY,radius} of scene.lamps){
    const px=Math.round(x-cameraX),py=Math.round(y-cameraY),fy=Math.round(footY-cameraY);
    if(px+radius<0||py+radius<0||px-radius>=ctx.canvas.width||py-radius>=ctx.canvas.height)continue;
    ctx.globalAlpha=.92+.055*Math.sin(time*.002+x);
    ctx.drawImage(halo,px-radius,fy-radius*.57,2*radius,radius*1.14);
    ctx.drawImage(halo,px-radius*.48,py-radius*.48,radius*.96,radius*.96);
    ctx.globalAlpha=.98;ctx.fillStyle='#ffd485';ctx.fillRect(px-1,py-1,3,3);
    ctx.fillStyle='#fff2bb';ctx.fillRect(px,py-1,1,2);
  }
  ctx.restore();
}
