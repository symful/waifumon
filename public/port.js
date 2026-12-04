import {fleet,sailing,berth} from './dock-schedule.js';

const tile=8,center=berth.x*tile+4,quay=berth.y*tile+4;
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
const mix=(a,b,t)=>a+(b-a)*t;
let art,motion;
export async function loadPort(){
  [art,motion]=await Promise.all(['/art/port/fleet.webp','/art/kaldera/motion.webp'].map(async src=>{const i=new Image();i.src=src;await i.decode();return i;}));
}
export function paintTerminal(c,s){
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const {width:w,height:h}=s;
  rect(0,0,w,h,'#674938');
  for(let y=5;y<h-3;y+=8)for(let x=(y%16?0:-8);x<w;x+=16){
    rect(x+1,y,15,7,(x+y)%3?'#ba9467':'#c7a478');rect(x+2,y+5,10,1,'#b18b63');
  }
  rect(0,0,w,36,'#517b77');rect(0,3,w,3,'#a8bc9d');rect(0,31,w,5,'#355954');
  function window(x){rect(x,8,30,19,'#273e48');rect(x+2,9,26,15,'#8ab6b9');rect(x+3,11,23,4,'#c7ddd3');rect(x+13,8,2,17,'#e7cb99');rect(x-2,25,34,3,'#deb982');}
  for(const x of [14,62,198,245])window(x);
  rect(109,6,69,23,'#e0ba7c');rect(111,8,65,19,'#243d43');
  c.fillStyle='#f2dfac';c.font='bold 8px monospace';c.fillText('LAYAR TIMUR',116,20);
  function bench(x,y){rect(x,y+5,55,11,'#855038');rect(x+2,y+3,51,3,'#e4ac65');rect(x+2,y+8,51,2,'#d49050');rect(x+3,y+16,4,3,'#524337');rect(x+48,y+16,4,3,'#524337');}
  for(const [x,y] of [[24,92],[24,124],[192,84],[192,116]])bench(x,y);
  rect(24,39,82,16,'#785038');rect(24,38,82,5,'#e2bf87');rect(28,46,73,1,'#b78752');rect(118,38,38,18,'#355854');
  rect(119,39,36,3,'#edd29a');rect(123,44,10,4,'#efe3bd');rect(138,44,12,5,'#cf8c59');
  rect(124,h-17,31,15,'#497676');rect(127,h-16,25,12,'#5e9490');rect(1,0,3,h,'#324d4b');rect(w-4,0,3,h,'#324d4b');
}
function actor(c,style,x,y,step,walking=false,back=false,custom){
  const img=custom||motion;if(!img)return;
  const frame=walking?[1,2,3,4][Math.floor(step*8)%4]:0;
  c.drawImage(img,frame*40,((custom?0:style)*5+(back?1:0))*32,40,32,Math.round(x)-20,Math.round(y)-28,40,32);
}
function vessel(c,boat,x,y,time,people=0,custom=null){
  if(!art)return;
  const {width:w,height:h,kind}=boat,cell=art.width/2,bob=Math.round(Math.sin(time*2+kind)*.8);
  x=Math.round(x);y=Math.round(y)+bob;
  c.fillStyle='#e0e8c9';for(let i=0;i<4;i++)c.fillRect(x-w/2-4-i*4,y+2+(i%2)*2,3,1);
  c.drawImage(art,kind%2*cell,Math.floor(kind/2)*cell,cell,cell,x-w/2,y-h/2,w,h);
  for(let i=0;i<people;i++)deckPerson(c,boat,x,y,i,i===people-1?custom:null);
}
function deckPoint(boat,x,y,i){
  return [x-boat.width*.385+(i%3)*6,y+3+Math.floor(i/3)*4];
}
function deckPerson(c,boat,x,y,i,custom){
  const [px,py]=deckPoint(boat,x,y,i);
  c.save();c.translate(px,py);c.scale(.60,.60);actor(c,[18,19,21,22,16][i],0,0,0,false,false,custom);c.restore();
}
function disembark(c,boat,x,y,index,progress,t,custom){
  const [dx,dy]=deckPoint(boat,x,y,index),lane=index===4?0:(index%2?1:-1)*(index+1)*3;
  const px=mix(dx,center,clamp(progress/.24))+lane*ease((progress-.58)/.42);
  const py=progress<.25?mix(dy,quay+4,progress*4):mix(quay+4,26*8+4,(progress-.25)/.75);
  const scale=mix(.60,1,clamp(progress/.25));
  c.save();c.translate(Math.round(px),Math.round(py));c.scale(scale,scale);
  actor(c,[18,19,21,22,0][index],0,0,t,progress>0&&progress<1,progress>0,custom);c.restore();
}
function walkway(c){c.fillStyle='#5c4234';c.fillRect(center-5,quay-1,10,18);c.fillStyle='#d5ac73';c.fillRect(center-4,quay-2,8,18);for(let i=1;i<16;i+=4){c.fillStyle='#96704e';c.fillRect(center-4,quay+i,8,1);}}
function moored(c,t){
  vessel(c,fleet[1],17*8+56,43*8+15,t);
  vessel(c,fleet[3],85*8-60,42*8+12,t+.7);
  vessel(c,{...fleet[2],width:78,height:37},9*8,54*8,t+1.2);
  vessel(c,{...fleet[3],width:45,height:34},94*8,36*8,t+.2);
}
export function traffic(c,cx,cy,minutes,ms){
  const {boat,phase,slot}=sailing(minutes),t=ms/1000;
  const berthX=center+boat.width*.32;
  const x=phase<12?mix(-70,berthX,ease(phase/12)):phase<34?berthX:mix(berthX,930,ease((phase-34)/16));
  c.save();c.translate(-cx,-cy);moored(c,t);vessel(c,boat,x,quay+24,t,phase>=12&&phase<34?0:boat.kind===0?4:1);
  if(phase>=12&&phase<34){
    walkway(c);
    const count=boat.kind===0?4:boat.kind===2?1:2;
    for(let i=0;i<count;i++){
      const u=phase<24?clamp((phase-12-i*.7)/8):1-clamp((phase-24-i*.45)/7);
      if(u<1)disembark(c,boat,x,quay+24,i,u,t+i);
    }
  }
  c.restore();
}
export function arrivalShot(c,scene,hero,elapsed,reduced){
  const t=elapsed,boat=fleet[0],duration=reduced?4:10,progress=clamp(t/duration);
  const docking=ease(progress/.44),exit=clamp((progress-.60)/.36);
  const x=mix(center-235,center+boat.width*.32,docking),y=quay+24;
  const targetX=mix(x,center,ease(progress/.60)),targetY=mix(y-20,26*8+4,ease((progress-.55)/.43));
  const cx=Math.round(targetX-c.canvas.width/2),cy=Math.round(targetY-c.canvas.height/2);
  c.save();c.fillStyle='#478f99';c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.translate(-cx,-cy);c.drawImage(scene,0,0);moored(c,t);
  vessel(c,boat,x,y,t);
  if(progress>=.44)walkway(c);
  for(let i=0;i<5;i++){
    const u=i===4?exit:clamp((progress-.45-i*.026)/.44);
    disembark(c,boat,x,y,i,u,t+i,i===4?hero:null);
  }
  c.restore();return progress===1;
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

