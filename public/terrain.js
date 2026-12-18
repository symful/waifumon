import {shapePassage} from './passage-terrain.js';
// All terrain and building coordinates are authored in eight-pixel world cells.
export const CELL=8;
export const playerAt=([x,y])=>[x*CELL-4,y*CELL-9];
export const PROPS={
  babel:['babel',0,1.5],
  giftfront:['civic',2,.82],boutique:['town',0,0.85],hall:['town',1,.82],fountain:['town',5,.83],tree:['town',8,1],pine:['town',9,1.25],cart:['town',11,.88],rock:['town',12,.7],crystal:['town',13,.9],mooring:['town',14,.85],cave:['town',15,.74],shop:['shop',0,.84],
  falls:['land',0,.85],peak:['land',1,.95],arch:['land',2,.77],palm:['land',3,1],tidepool:['land',4,.6],wharf:['land',5,.68],hotspring:['land',6,.7],crop:['land',7,.63],banyan:['land',8,.95],blossom:['land',9,1],bridge:['land',10,.8],canopy:['land',11,.85],amber:['land',12,1],acacia:['land',13,.87],shrine:['land',14,.92],hedge:['land',15,.55]
};
export function shape(kind){
  if(kind==='terminal')return ['terminalFront',0,.275];
  if(kind.startsWith('stall'))return ['port',5,.76];
  if(kind.startsWith('relic'))return ['relics',Number(kind.slice(5)),1];
  if(kind.startsWith('civic'))return ['civic',Number(kind.slice(5)),.82];
  if(kind==='docklight')return ['docklight',0,23/16];
  if(kind.startsWith('detail'))return ['details',Number(kind.slice(6)),.84];
  return kind.startsWith('home')?['houses',Number(kind.slice(4)),.94]:PROPS[kind];
}
export function bounds([kind,col,row,width]){
  const height=Math.round(width*shape(kind)[2]);return [Math.round(col*8+4-width/2),row*8+4-height,width,height];
}
export function hash(x,y,seed){
  const v=Math.imul(x+seed*7,374761393)+Math.imul(y+seed*11,668265263);
  return Math.imul(v^(v>>>13),1274126177)>>>0;
}
function contains(points,x,y){
  let inPoly=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,ay]=points[i],[bx,by]=points[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inPoly=!inPoly;
  }
  return inPoly;
}
function along(a,b,paint){
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.max(Math.abs(dx),Math.abs(dy),1);
  for(let i=0;i<=n;i++)paint(Math.round(a[0]+i*dx/n),Math.round(a[1]+i*dy/n));
}
export function layout(world,id,progress,sky){
  const area=world.areas[id],[cols,rows]=area.size,ground=new Uint8Array(cols*rows).fill(area.base),tiles=new Uint8Array(cols*rows);
  const props=area.props.map(p=>[...p]),scene={id,area,cols,rows,width:cols*8,height:rows*8,ground,tiles,props,exits:area.exits,spawn:area.spawn,patrols:area.patrols,counter:area.counter};
  const set=(arr,x,y,t)=>{if(x>=0&&y>=0&&x<cols&&y<rows)arr[y*cols+x]=t};
  const rect=(arr,x,y,w,h,t)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)set(arr,i,j,t)};
  const indoor=area.parent!=null;
  if(indoor){
    // Furniture outlines follow each room painting. Entry and service positions are in world.json.
    const boxes=area.blocks||[];
    for(const [l,t,r,b] of boxes)rect(tiles,Math.floor(l*cols/100),Math.floor(t*rows/100),Math.ceil((r-l)*cols/100),Math.ceil((b-t)*rows/100),1);
    for(const [x,y,width,height] of area.solidTiles||[])rect(tiles,x,y,width,height,1);
  }else{
    for(const [tile,polygon] of area.regions){
      // A coast or cliff which reaches the boundary continues past the camera.
      const shore=polygon.map(([x,y])=>[x===2?-1:x===cols-3?cols+1:x,y===2?-1:y===rows-3?rows+1:y]);
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(contains(shore,x,y))ground[y*cols+x]=tile;
    }
    for(const [tile,r,pts] of area.roads)for(let i=1;i<pts.length;i++)along(pts[i-1],pts[i],(x,y)=>{
      for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
        if(k*k+j*j>(r+.25)**2)continue;
        const old=ground[(y+j)*cols+x+k];
        set(ground,x+k,y+j,tile===4&&(old===10||old===9)?9:tile);
      }
    });
    for(const e of area.exits.filter(e=>e.edge)){
      const [gx,gy]=e.point;
      if(e.label==='Utara')rect(ground,gx-1,0,3,gy+1,4);
      if(e.label==='Selatan')rect(ground,gx-1,gy,3,rows-gy,4);
      if(e.label==='Timur')rect(ground,gx,gy-1,cols-gx,3,4);
      if(e.label==='Barat')rect(ground,0,gy-1,gx+1,3,4);
    }
    // Still water can bear weight. The falls, sea and bridge works remain barriers.
    const skate=sky?.winter&&!area.passage&&['route','village','league','canal'].includes(area.type);
    for(let i=0;i<ground.length;i++){
      const g=ground[i];
      tiles[i]=g===10&&skate?2:[1,10,11,20].includes(g)?1:g===19?0:g;
    }
    // Foliage follows groves, escarpments and dunes rather than wrapping every map in trees.
    for(let y=2;!['cave','league','dock'].includes(area.type)&&y<rows-1;y+=3)for(let x=2;x<cols-1;x+=3){
      const n=hash(x,y,id+1),g=ground[y*cols+x];
      const density=area.type==='forest'?.7:area.type==='falls'?.48:area.type==='garden'?.18:area.type==='upland'?.12:.08;
      const grove=Math.sin(x*.13+y*.10)+Math.cos(y*.24-id)+Math.sin(x*.07-id*.8);
      if(![0,12,14,16,17,18].includes(g)||n%100>=density*100||grove<.05)continue;
      if(area.exits.some(e=>Math.hypot(e.point[0]-x,e.point[1]-y)<5)||props.some(p=>Math.hypot(p[1]-x,p[2]-y)<5))continue;
      const kind=g===17?'rock':g===18?'acacia':g===16?'palm':g===14?(n%3?'pine':'banyan'):g===12&&n%4===0?'blossom':'tree';
      props.push([kind,x,y,25+n%24]);
    }
    for(const p of props){
      const [kind]=p,[l,t,w,h]=bounds(p);
      if(kind.startsWith('relic')){
        // Only the stone base is solid. The taller sprite occludes actors walking behind it.
        const cx=p[1],cy=p[2];
        rect(tiles,cx-1,cy,3,1,1);
        continue;
      }
      if(kind==='babel'){
        rect(tiles,p[1]-4,p[2]-5,9,6,1);
        continue;
      }
      const canopy=['pine','tree','banyan','acacia','palm','blossom'].includes(kind);
      const wide=kind==='terminal'?.49:canopy?.12:.36,top=canopy?.80:.52;
      for(let y=Math.max(0,Math.floor(t/8));y<Math.min(rows,Math.ceil((t+h)/8));y++)for(let x=Math.max(0,Math.floor(l/8));x<Math.min(cols,Math.ceil((l+w)/8));x++){
        const px=x*8+4,py=y*8+4,g=ground[y*cols+x];
        if((g===4||g===9||g===19||g===2||g===3)&&!kind.startsWith('home')&&!kind.startsWith('civic')&&!['hall','shop','boutique','giftfront'].includes(kind))continue;
        if(Math.abs(px-l-w/2)<w*wide&&py>=t+h*top&&py<t+h-1)set(tiles,x,y,1);
      }
    }
  }
  for(let x=0;x<cols;x++){set(tiles,x,0,1);set(tiles,x,rows-1,1)}
  for(let y=0;y<rows;y++){set(tiles,0,y,1);set(tiles,cols-1,y,1)}
  if(scene.counter)rect(tiles,scene.counter[0]-1,scene.counter[1]-1,3,3,5);
  for(const exit of scene.exits){
    const [x,y]=exit.point;
    if(world.areas[exit.to].parent===id)rect(tiles,x-1,y-2,3,1,1);
    if(area.parent===exit.to)rect(tiles,x-1,y+2,3,1,1);
    rect(tiles,x-1,y-1,3,3,4);
    if(area.type==='cave')set(ground,x,y,exit.label==='Naik'?6:7);
  }
  shapePassage(scene,progress);
  return scene;
}
export function interaction(scene,x,y,facing){
  const px=x+8,py=y+13;
  const near=(pt,r)=>Math.abs(px-pt[0]*8-4)<=r&&Math.abs(py-pt[1]*8-4)<=r;
  const doorRange=e=>e.edge?13:15;
  const visible=e=>{
    const dx=e.point[0]*8+4-px,dy=e.point[1]*8+4-py;
    if(near(e.point,doorRange(e)))return true;
    if(e.edge||!facing)return false;
    const length=Math.hypot(...facing)||1,fx=facing[0]/length,fy=facing[1]/length;
    const ahead=dx*fx+dy*fy,side=Math.abs(dx*fy-dy*fx);
    return ahead>=0&&ahead<=20&&side<=9;
  };
  const exit=scene.exits.filter(visible).sort((a,b)=>Math.hypot(a.point[0]*8+4-px,a.point[1]*8+4-py)-Math.hypot(b.point[0]*8+4-px,b.point[1]*8+4-py))[0];
  if(exit)return {exit};
  if(scene.area.type==='terminal'){
    const board=scene.area.fixtures.find(([k,x,y])=>['board','map'].includes(k)&&near([x,y+1],14));
    if(board)return {board:board[0]==='map'?'Petunjuk terminal':board[1]<54?'Papan keberangkatan':'Papan kedatangan'};
  }
  if(scene.counter&&near(scene.counter,12))return {service:scene.area.type};
  if(scene.area.bed&&near(scene.area.bed,10))return {bed:true};
  return {};
}
export function outward(exit,mask){
  const direction=exit?.walkThrough||(exit?.edge&&exit.label);
  return Boolean(mask&({Utara:1,Selatan:2,Barat:4,Timur:8}[direction]||0));
}

