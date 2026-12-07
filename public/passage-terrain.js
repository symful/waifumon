// Coordinates are eight-pixel world cells, as in terrain.js and world.json.
export const emptyPassages = {mask:0, cave:false, lake:false, cuts:0};
export const bridgeOpen = (scene,p) => scene.id === 3 ? p.cave : p.lake;

export function shapePassage(scene, progress = emptyPassages) {
  const site=scene.area.passage;
  if(!site)return;
  const {cols,rows,ground,tiles}=scene;
  const set=(x,y,g,t)=>{
    if(x>0&&y>0&&x<cols-1&&y<rows-1){ground[y*cols+x]=g;tiles[y*cols+x]=t;}
  };
  if(site.tree){
    const [x,y]=site.tree;
    if(progress.cuts<3){
      for(let dx=-2;dx<=2;dx++)tiles[y*cols+x+dx]=1;
    }
    return;
  }
  const [bx,by,width]=site.bridge,cave=scene.id===3;
  if(cave){
    // A rockfall closes the old diagonal shortcut above the landing.
    for(let y=by-8;y<=by-6;y++)for(let x=bx-1;x<cols-1;x++)set(x,y,1,1);
  }
  for(let y=cave?by-5:1;y<(cave?by+6:rows-1);y++){
    const bend=cave?0:y>by+2?Math.min(4,y-by-2):y<by-3?Math.min(3,by-3-y):0;
    for(let x=bx+bend;x<bx+bend+width;x++){
      set(x,y,10,1);
    }
  }
  for(let y=by-1;y<=by+1;y++)for(let x=bx-3;x<=bx+width+2;x++){
    if(x<bx||x>=bx+width)set(x,y,cave?19:4,cave?0:4);
    else set(x,y,10,bridgeOpen(scene,progress)?9:1);
  }
}

// Keep the plate sites, winding gear and logging crew clear of wild encounters.
export function passageWorksite(scene,x,y){
  const site=scene.area.passage;
  if(!site)return false;
  if(site.tree)return Math.abs(x-site.tree[0])<=3&&Math.abs(y-site.tree[1])<=2;
  const [bx,by,w]=site.bridge;
  return (x>=bx-3&&x<=bx+w+2&&Math.abs(y-by)<=2)||
    site.items.some(([px,py])=>Math.abs(x-px)<=1&&Math.abs(y-py)<=1);
}

const distance=(point,x,y)=>Math.hypot(point[0]*8+4-(x+8),point[1]*8+4-(y+13));
export function nearbyPassage(scene,p,x,y){
  const site=scene.area.passage;
  if(!site)return null;
  if(site.tree)return p.cuts<3&&distance(site.tree,x,y)<=34?{kind:'tree',label:'Bersihkan pohon tumbang'}:null;
  const item=site.items.findIndex((pos,i)=>!(p.mask&(1<<i))&&distance(pos,x,y)<=15);
  if(item>=0)return {kind:'item',item,label:'Ambil pelat '+String.fromCharCode(65+item)};
  const [bx,by,w]=site.bridge;
  if(!bridgeOpen(scene,p)&&Math.min(distance([bx-2,by],x,y),distance([bx+w+1,by],x,y))<=22)
    return {kind:'bridge',label:'Periksa jembatan'};
  return null;
}

function plank(c,x,y,index){
  c.fillStyle='#493728';c.fillRect(x,y,5,22);
  c.fillStyle=index%2?'#b48149':'#c19355';c.fillRect(x+1,y+1,4,19);
  c.fillStyle='#e0ba78';c.fillRect(x+1,y+1,1,17);
  c.fillStyle='#745036';c.fillRect(x+3,y+3+index%4,1,6);
  c.fillStyle='#4e4641';c.fillRect(x+2,y+2,1,1);c.fillRect(x+2,y+18,1,1);
}
export function deck(c,b,amount){
  const [bx,by,w]=b,x=bx*8-4,y=by*8-7,span=w*8+8,n=Math.ceil(span/5);
  c.save();c.imageSmoothingEnabled=false;
  for(let i=0;i<n;i++){
    const pos=Math.round(i*5*amount),lift=Math.round((1-amount)*(n-i)*1.4);
    plank(c,x+pos,y-lift,i);
  }
  if(amount>.92){c.fillStyle='#704a35';c.fillRect(x,y,span,2);c.fillRect(x,y+20,span,2);}
  c.restore();
}
export function paintFixtures(c,s,assets,p){
  const site=s.area.passage;
  if(!site)return;
  if(site.tree){
    const [tx,ty]=site.tree,x=tx*8+4,y=ty*8+5;
    if(p.cuts<3){
      c.drawImage(assets.fallenTree,x-22,y-14,45,20);
      for(let i=0;i<p.cuts;i++){c.fillStyle='#f8d191';c.fillRect(x-3+i*5,y-6,2,5);}
    }else {c.fillStyle='#66513b';c.fillRect(x-24,y-2,6,4);c.fillStyle='#d1a367';c.fillRect(x-23,y-3,4,2);}
    return;
  }
  const [x,y,w]=site.bridge;
  deck(c,site.bridge,bridgeOpen(s,p)?1:.10);
  for(const dx of [x*8-6,(x+w)*8+2])for(const dy of [y*8-9,y*8+11]){
    c.fillStyle='#503e32';c.fillRect(dx,dy,4,7);c.fillStyle='#cba36c';c.fillRect(dx,dy,3,2);
  }
  const wx=(x-2)*8+1,wy=y*8-3;
  c.fillStyle='#483933';c.fillRect(wx,wy,7,9);c.fillStyle='#d9b476';c.fillRect(wx+1,wy+1,5,4);
  c.fillStyle='#68594d';c.fillRect(wx+2,wy+2,3,2);
}

const marks=['010101111101101','110101110101110','011100100100011','110101101101110'];
export function paintPassageMotion(c,s,p,cameraX,cameraY,time,effect,reduced,treeArt){
  const site=s.area.passage;if(!site)return;
  c.save();c.translate(-cameraX,-cameraY);
  const beat=reduced?0:Math.floor(time/230)%4;
  for(const [i,pos] of (site.items||[]).entries()){
    if(p.mask&(1<<i))continue;
    const x=pos[0]*8+4,y=pos[1]*8+3-[0,1,2,1][beat];
    c.fillStyle='#624d32';c.fillRect(x-5,y-4,10,9);c.fillStyle='#f2cd77';c.fillRect(x-4,y-5,8,8);
    c.fillStyle='#705037';for(let j=0;j<15;j++)if(marks[i][j]==='1')c.fillRect(x-1+j%3,y-4+Math.floor(j/3),1,1);
    if(beat===1){c.fillStyle='#fff5cc';c.fillRect(x+5,y-6,3,1);c.fillRect(x+6,y-7,1,3);}
  }
  if(effect&&effect.area===s.id&&time<=effect.start+effect.duration){
    const t=Math.min(1,(time-effect.start)/effect.duration);
    if(t>=0&&t<1){
      if(effect.kind==='bridge')deck(c,site.bridge,.1+.9*t);
      else if(effect.kind==='cut'){
        const [x,y]=site.tree;
        if(p.cuts===3&&treeArt){
          c.save();c.globalAlpha=1-t;
          c.drawImage(treeArt,x*8-18+Math.round(22*t),y*8-9-Math.round(5*Math.sin(t*Math.PI)),45,20);
          c.restore();
        }
        for(let i=0;i<9;i++){
          c.fillStyle=i%2?'#deb174':'#81643c';c.fillRect(x*8+4+Math.round((i-4)*6*t),y*8+Math.round(13*t*t-11*Math.sin(t*Math.PI)*(i%3+1)),2,2);
        }
      }
    }
  }
  c.restore();
}
