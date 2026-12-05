import {passengerState,arrivalSeconds,slipPose} from './gangway.js?v=dermaga2';
import {motionView} from './motion-heading.js?v=pesisir1';
import {fleet,sailing,berth} from './dock-schedule.js?v=pesisir1';

const tile=8,center=berth.x*tile+4,quay=berth.y*tile+4;
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
let art,islanders;
export async function loadPort(){
  [art,islanders]=await Promise.all(['/art/port/fleet.webp','/art/port/islanders.webp'].map(async src=>{const i=new Image();i.src=src;await i.decode();return i;}));
}
export function paintTerminal(c,s,sheet){
  const {width:w,height:h}=s;
  const rect=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
  rect(0,0,w,h,'#958773');
  for(let y=40;y<h-3;y+=8)for(let x=0;x<w;x+=8){
    const tile=(x/8+y/8)%2,vein=Math.sin(x*1.7+y*.9);
    rect(x,y,8,8,tile?'#cdbfa6':'#c9baa0');
    rect(x+1,y+1,7,7,tile?'#dbcbb0':'#d4c4a8');
    if(vein>.35)rect(x+3,y+2,3,1,'#e0d2b6');
  }
  rect(3,2,w-6,39,'#d4c4a7');rect(3,29,w-6,11,'#425957');
  for(let x=8;x<w;x+=34){rect(x,3,3,36,'#9a7953');rect(x+1,3,2,36,'#cfae76');}
  function stamp(i,x,y,sw,sh){const n=sheet.width/3;c.drawImage(sheet,i%3*n,Math.floor(i/3)*n,n,n,x,y,sw,sh);}
  for(let x=5;x<w-12;x+=66)stamp(8,x,4,31,23);
  for(const x of [7,19,45,57]){
    const l=x*8-29;rect(l-1,110,69,141,'#aa9775');rect(l,111,67,139,'#c9b590');rect(l+2,113,63,135,'#968b71');
    rect(l+3,114,61,133,'#c2b498');
    for(let y=117;y<245;y+=8)for(let i=0;i<7;i++){rect(l+5+i*8,y,1,1,'#a99c81');rect(l+7+i*8,y+4,2,1,'#dbcaab');}
  }
  for(let x=8;x<w-8;x+=8){rect(x,78,6,1,'#aa8e65');rect(x,80,6,1,'#e3c995');}
  const doorX=s.exits[0].point[0]*8+4;
  for(const [width,color] of [[36,'#856a49'],[34,'#cfad70'],[30,'#517c77'],[26,'#58857c']])rect(doorX-width/2,80,width,h-80,color);
  for(let y=91;y<h-15;y+=32){c.strokeStyle='#a8ab83';c.beginPath();c.moveTo(doorX,y-3);c.lineTo(doorX+4,y);c.lineTo(doorX,y+3);c.lineTo(doorX-4,y);c.closePath();c.stroke();}
  rect(0,0,4,h,'#374841');rect(w-4,0,4,h,'#374841');rect(0,h-5,w,5,'#5f4938');
  const ids=['ticket','board','bench','cart','luggage','map','security','palm','window'];
  s.depth=new Uint16Array(w*h);
  const buffer=document.createElement('canvas'),bc=buffer.getContext('2d',{willReadFrequently:true});
  let ticket=0;
  for(const [kind,col,row,sw,sh] of [...s.area.fixtures].sort((a,b)=>a[2]-b[2])){
    const x=col*8+4-Math.floor(sw/2),base=row*8+7,y=base-sh,i=ids.indexOf(kind),n=sheet.width/3;
    buffer.width=sw;buffer.height=sh;bc.drawImage(sheet,(i%3)*n,Math.floor(i/3)*n,n,n,0,0,sw,sh);
    c.drawImage(buffer,x,y);const rgba=bc.getImageData(0,0,sw,sh).data;
    for(let j=0;j<sh;j++)for(let k=0;k<sw;k++)if(rgba[(j*sw+k)*4+3]>170)s.depth[(y+j)*w+x+k]=base-3;
    if(kind==='ticket'){rect(x+sw/2-6,y+9,12,8,'#304c52');c.fillStyle='#fff0ba';c.font='bold 7px monospace';c.fillText('0'+ ++ticket,x+sw/2-5,y+16);}
  }
  for(const [col,row,label] of [[3,22,'PINTU'],[64,25,'BAGASI'],[28,33,'KELUAR']]){
    const x=col*8+4,y=row*8;rect(x-1,y-2,2,5,'#775d43');rect(x-13,y-9,26,8,'#435c57');
    rect(x-13,y-9,26,1,'#c1a070');c.font='bold 6px monospace';c.fillStyle='#ffe6ac';c.fillText(label,x-10,y-3);
  }
  rect(center-16,h-20,32,12,'#735e44');rect(center-14,h-19,28,9,'#e1cd92');
  c.font='bold 7px monospace';c.fillStyle='#324e4a';c.fillText('KELUAR',center-13,h-12);
}
function actor(c,style,pose,custom){
  const img=custom||islanders;if(!img)return;
  const {row,mirror}=motionView(pose.dx,pose.dy);
  const frame=pose.walking?1+Math.floor(pose.stride*8)%8:0;
  c.save();
  if(pose.waterline!=null){c.beginPath();c.rect(pose.x-45,pose.waterline-70,90,70);c.clip();}
  c.globalAlpha*=pose.alpha;c.translate(Math.round(pose.x),Math.round(pose.y));
  if(pose.rotation)c.rotate(pose.rotation);
  c.scale(mirror?-pose.scale:pose.scale,pose.scale);
  c.drawImage(img,frame*40,((custom?0:style)*5+row)*32,40,32,-20,-28,40,32);c.restore();
}
function vessel(c,boat,x,y,time){
  if(!art)return;
  const {width:w,height:h,kind}=boat,cell=art.width/2,bob=Math.round(Math.sin(time*2+kind)*.65);
  x=Math.round(x);y=Math.round(y)+bob;
  c.fillStyle='#e0e8c9';for(let i=0;i<4;i++)c.fillRect(x-w/2-4-i*4,y+2+(i%2)*2,3,1);
  c.drawImage(art,kind%2*cell,Math.floor(kind/2)*cell,cell,cell,x-w/2,y-h/2,w,h);
}
function people(c,boat,count,progress,boarding,boatOffset,hero,ambient=false,slot=0){
  const poses=[];
  for(let i=0;i<count;i++){
    const stumble=!ambient&&hero&&i===count-2?slipPose(boat,progress):null;
    const p=stumble||passengerState(boat,count,i,progress,boarding);
    if(!p)continue;
    p.x+=boatOffset;
    if(ambient&&p.y<26*8+12){
      // People leave the open apron toward the terminal before the outbound group arrives.
      const offset=Math.abs(p.x-center),threshold=[54,56,24,24][i]??24;
      const atEnd=Math.max(0,Math.min(1,(offset-threshold)/8));
      p.alpha*=1-atEnd;
    }
    poses.push({i,p});
  }
  const base=(slot*7+boat.kind*3+(boarding?11:0))%30;
  const styles=[12,2,24,8,18].map(offset=>(base+offset+30)%30);
  for(const {i,p} of poses.sort((a,b)=>a.p.y-b.p.y)){
    actor(c,styles[i],p,i===4?hero:null);
    if(p.splashAge>=0)paintSplash(c,p);
  }
}

function paintSplash(c,p){
  const t=p.splashAge;
  if(t<.13){
    c.save();c.translate(p.impactX,p.impactY);
    for(let ring=0;ring<2;ring++){
      const f=(t-ring*.021)/.11;if(f<=0||f>=1)continue;
      c.globalAlpha=1-f;c.strokeStyle=ring?'#f4fff0':'#c0f3ed';c.lineWidth=1.5;
      c.beginPath();c.ellipse(0,0,3+f*22,1.8+f*7,0,0,Math.PI*2);c.stroke();
    }
    const spray=t/.087;
    if(spray<1)for(let i=0;i<15;i++){
      const speed=10+(i*17%19),dx=(i-7)/7*speed;
      const rise=16+(i*11%19);
      c.fillStyle=i%3?'#f0fff1':'#8ed4de';
      c.fillRect(Math.round(dx*spray),Math.round(-rise*4*spray*(1-spray)),i%3?2:3,2+Math.round((1-spray)*2));
    }
    c.restore();
  }
  if(p.waterline!=null&&t>.028){
    c.fillStyle='#a8ded8';c.fillRect(Math.round(p.x)-7,Math.round(p.waterline),4,1);
    c.fillRect(Math.round(p.x)+3,Math.round(p.waterline+1),5,1);
  }
}
function walkway(c){c.fillStyle='#5c4234';c.fillRect(center-5,quay-1,10,18);c.fillStyle='#d5ac73';c.fillRect(center-4,quay-2,8,18);for(let i=1;i<16;i+=4){c.fillStyle='#96704e';c.fillRect(center-4,quay+i,8,1);}}
function moored(c,t){
  vessel(c,fleet[1],17*8+56,43*8+15,t);
  vessel(c,fleet[3],85*8-60,42*8+12,t+.7);
  vessel(c,{...fleet[2],width:78,height:37},9*8,54*8,t+1.2);
  vessel(c,{...fleet[3],width:45,height:34},94*8,36*8,t+.2);
}
export function traffic(c,cx,cy,minutes,ms){
  const {boat,phase}=sailing(minutes),t=ms/1000;
  const berthX=center+boat.width*.32;
  const x=phase<12?mix(-130,berthX,ease(phase/12)):phase<34?berthX:mix(berthX,960,ease((phase-34)/16));
  const count=boat.kind===0?4:boat.kind===2?1:2;
  c.save();c.translate(-cx,-cy);moored(c,t);vessel(c,boat,x,quay+24,t);
  if(phase>=12&&phase<34)walkway(c);
  const boarding=phase>=23.5;
  const progress=boarding?clamp((phase-23.5)/10.5):clamp((phase-12)/11.5);
  people(c,boat,count,progress,boarding,x-berthX,null,true,Math.floor(minutes/50));
  c.restore();
}
export function arrivalShot(c,scene,hero,elapsed,reduced){
  const t=elapsed,boat=fleet[0],progress=clamp(t/(reduced?7:arrivalSeconds));
  const docking=ease(progress/.27),walk=clamp((progress-.31)/.67);
  const berthX=center+boat.width*.32,x=mix(center-235,berthX,docking),y=quay+24;
  const mc=passengerState(boat,5,4,walk);
  const targetX=mix(x,center,ease(progress/.46)),targetY=mc?mc.y-24:y-23;
  const blend=ease((progress-.78)/.22);
  const cam=(value,size,view)=>size<=view?(size-view)/2:Math.max(0,Math.min(size-view,value-view/2));
  const cx=Math.round(mix(targetX-c.canvas.width/2,cam(mc?.x??center,scene.width,c.canvas.width),blend));
  const cy=Math.round(mix(targetY-c.canvas.height/2,cam((mc?.y??quay)-4,scene.height,c.canvas.height),blend));
  c.save();c.fillStyle='#478f99';c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.translate(-cx,-cy);c.drawImage(scene,0,0);moored(c,t);vessel(c,boat,x,y,t);
  if(progress>=.27)walkway(c);
  people(c,boat,5,walk,false,x-berthX,hero);
  c.restore();return mc;
}

export function paintQuay(c,scene){
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const tones=['#448e9c','#4594a1','#489aa5','#4ba0a9','#50a5ac','#57aab0','#61aeb1'];
 // Tone varies in world coordinates so a texture boundary never cuts through the channel.
 for(let y=29;y<scene.rows;y++)for(let x=0;x<scene.cols;x++){
   if(scene.ground[y*scene.cols+x]!==10)continue;
   for(let dy=0;dy<8;dy+=2)for(let dx=0;dx<8;dx+=4){
     const px=x*8+dx,py=y*8+dy,band=Math.sin(px*.038+py*.12+1.2*Math.sin(py*.034))+Math.sin(px*.014-py*.076);
     rect(px,py,4,2,tones[Math.max(0,Math.min(6,Math.round(3+band*1.1+(42-y)*.04)))]);
   }
   const n=((x*163+y*277)^(x*19*y))>>>0;
   if(n%7===0){rect(x*8+n%3,y*8+3,4+n%4,1,'#91ccc4');rect(x*8+3,y*8+2,3,1,'#70b8b8');}
 }
 // Salt-darkened coping, painted berth numbers and timber posts along the waterline.
 for(let x=0;x<scene.cols;x++){
  if(scene.ground[30*scene.cols+x]!==10)continue;
  rect(x*8,236,8,2,'#eee0b4');rect(x*8,238,8,3,'#8d8b78');rect(x*8,241,8,4,'#4f716e');
  if(x%5===0){rect(x*8,240,3,10,'#4b5751');rect(x*8,240,2,2,'#c1b08a');}
  if(x%7===0){rect(x*8,230,8,3,'#384d50');rect(x*8+1,228,6,2,'#8d9b8d');}
 }
 for(const [n,x] of [17,52,85].entries()){
  rect(x*8-9,217,22,13,'#536961');rect(x*8-8,218,20,1,'#e3d0aa');c.font='bold 8px monospace';c.fillStyle='#fff3c8';c.fillText('0'+(n+1),x*8-3,227);
 }
 for(const x of [50,79,92]){
  rect(x*8,142,24,2,'#ede0ba');for(let y=145;y<165;y+=5)rect(x*8,y,2,3,'#e9d6ac');
 }
 for(let i=0;i<11;i++){
  const x=13+i*13;rect(x,83+Math.round(Math.sin(i*.32)*5),13,1,'#705745');
  c.fillStyle=['#b75848','#e9bf68','#4d8b82'][i%3];c.beginPath();c.moveTo(x,84);c.lineTo(x+7,85);c.lineTo(x+3,91);c.fill();
 }
}

