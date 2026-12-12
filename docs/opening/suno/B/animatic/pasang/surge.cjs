'use strict'
const {brush,edge,white,gold,sw,peak,mix}=require('./studio.cjs')
const {actorPass}=require('./light.cjs')
const {actor}=require('./cast.cjs')
const {halo,glint,speed,hash}=require('../effects.cjs')
const {sin,cos,PI}=Math
function split(c,f){
 const {at,p,line,clip,fill,grad,l,e}=brush(c)
 const t=f-1994,v=sw(t,0,13),k=4.62
 for(const d of [-1,1]){
  const col=d<0?'#ff8943':'#38c7ff'
  const side=d<0?'M-1 -1H756L526 721H-1Z':'M754 -1H1281V721H524Z'
  clip(side,()=>{
   c.fillStyle=grad(640+d*600,0,640-d*12,200,'#100e29',col,'#fff8ea')
   c.fillRect(0,0,1280,720)
   actorPass(c,f,a=>{
    actor(a,d<0?15:6,f,640+d*(558+28*v),386-81*v,k,{mirror:d>0,
     yaw:.39+.18*v,spin:.58,lean:.025+.025*v,tilt:.14-.21*v,wind:.95,
     down:.16-.42*v,gaze:.96,smile:-.35+.92*v,tense:.99-.37*v,blink:0,talk:.26+.34*v})
   })
   for(let i=0;i<31;i++){
    const x=640+d*((hash(i+47)*930+t*(23+47*hash(i)))%930)
    const y=hash(i+6)*928-93
    if(y>233&&y<412)continue
    fill(i%3?col+'a9':'#fffcf4cc',[x,y],[x+242*d,y+(y-320)*.35],[x,y+8*hash(i+577)])
   }
   halo(c,640+d*61,603,495,.49,col)
  })
 }
 l('M755 -3L525 724',edge,27)
 l('M755 -3L525 724',white,9)
 glint(c,755-230*v,720*v,158,.63)
}
// Sepasang burung cahaya. Bahu, lipatan sayap, ujung bulu dan ekor punya fase sendiri.
function wing(c,f,dir,scale,base,deep,bright){
 const {at,p,l,fill,line,shape,grad}=brush(c)
 const phase=f*.415+(dir<0?1.23:0)
 const wrist=-99*cos(phase-.44)-46,elbow=-54*cos(phase)-51
 at(0,0,.17*sin(phase),()=>{
  for(let j=0;j<9;j++){
   const u=j/8,delay=phase-.38-u*.67
   const y=mix(elbow,wrist,u)+16*sin(PI*u)
   const w=mix(11,149,u)
   const x2=31+w+u*119+18*cos(delay), y2=y-(63+u*84)*cos(delay-.51)+27
   const x3=x2+61+26*u, y3=y2+55*sin(delay)
   fill(j%3?deep:base,[-w,y],[-x2+37,y2,-x3,y3],[-x2+9,y2+25,-w+32,y+52],[0,8])
   line(bright,j%3?2:4,[-w,y+4],[-x2+37,y2,-x3,y3])
  }
  fill(base,[-7,10],[-29,elbow-33,-99,wrist+4,-164,wrist-17],[-128,wrist+27,-62,elbow+27,7,20])
  line(white,6,[-3,1],[-29,elbow-34,-99,wrist,-164,wrist-19])
  fill(bright,[3,11],[-7,-31,-57,elbow-21,-106,wrist],[-73,elbow+32,-26,-5,-12,19])
 },scale,scale)
}
function familiar(c,f,x,y,dir,k,rotation){
 const warm=dir>0
 const base=warm?'#ff9c29':'#00baff',deep=warm?'#e83723':'#2755df',bright=warm?'#ffe476':'#aaffff'
 const {at,p,e,l,fill,grad,line}=brush(c)
 at(x,y,rotation,()=>{
  halo(c,-17,-13,317,.86,base)
  at(-8,-4,.07,()=>wing(c,f,dir,.84,base,deep,bright),.8,-.77)
  for(let i=-2;i<=2;i++){
   let t=f*.27+i*.7,a=61*sin(t),b=92*sin(t-.8)+34*i,d=-382+33*i
   fill(i%2?bright:base,[-16,10],[-162,a,d+86,b,d,b-28],[d+102,b-15,-114,a+34,2,17])
   line(bright,4,[-6,10],[-138,a,d+23,b,d,b-28])
  }
  p('M-139 3C-61 21 -43 -49 22 -28C56 -16 47 -44 69 -42L40 -51Q90 -67 108 -25L143 -18L104 -5Q68 -4 55 14Q7 62 -57 24Z',grad(0,-24,0,39,white,bright,base,deep),bright,2.4)
  p('M-23 6Q11 12 52 -13L37 5L54 1Q9 28 -15 26L9 19Z',base)
  p('M65 -36L97 -29Q70 -12 65 -36Z',edge)
  e(83,-30,4,3,white)
  wing(c,f,dir,1,base,deep,bright)
  l('M-110 2Q-31 53 44 18',white,2)
 },dir*k,k)
}
function cross(c,f){
 const {at,p,line,shape,grad,fill}=brush(c)
 const t=f-2008,v=sw(t,-4,17)
 c.fillStyle=grad(700,-15,627,752,'#0d0d28','#18283b','#08091d')
 c.fillRect(0,0,1280,720)
 for(const d of [-1,1]){
  const x=640+d*(-842+1770*v),y=356+d*(127+89*sin(v*5.38))
  const a=d*(-.32+.55*v)
  for(let j=0;j<56;j++){
   const z=hash(j*19+32)
   const h=y+(z-.5)*560+31*sin(t*.51+j)
   const p0=640+d*((hash(j)*1801+t*(47+56*hash(173+j)))%1801-900)
   fill(d===1?'#ff902f99':'#63cfff99',[p0,h],[p0+432*d,h+a*192*d],[p0+34*d,h+2+z*8])
  }
  familiar(c,f,x,y,d,1.21+.68*sin(v*PI),a)
 }
 halo(c,617,369,981,.94*peak(t,7,3),'#dffaff')
}
module.exports={split,cross}
