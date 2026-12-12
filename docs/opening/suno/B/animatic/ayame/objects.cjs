'use strict'
const {pen,people,ink,ivory,gold,mix,sat,peak,sw,tween}=require('./ink.cjs')
const {hand,actor}=require('./motion.cjs')
const {halo,glint,birds,falling,debris,hash,wash,speed}=require('../effects.cjs')
const {compass}=require('./letters.cjs')
const {cos,sin,PI,abs}=Math
function parchment(c,f,x,y,r,k){
 const {p,l,e,at,grad}=pen(c)
 at(x,y,r,()=>{
  let d=18*sin(.18*f)
  p('M-93 -55L-30 -64L30 -52L95 -68Q72 6 94 '+(48+d)+'L31 58L-32 45L-89 61Z',grad(-90,20,90,10,'#ffefc1','#ebc27b',ivory,'#e2ad72'),ink,1.5)
  p('M-30 -64L30 -52L31 58L-32 45Z','#aa625536')
  l('M-84 -47L-31 -55L24 -43L87 -56M-80 49L-28 35L29 48L83 37','#875a42',1.7)
  p('M-71 7 Q-52 -37 -13 -29L-2 -15L22 -22L29 5L15 9L3 19L-25 11L-45 25L-41 12Z','#819d69','#3f6756',1)
  c.setLineDash([3,3]);l('M-71 -12Q-3 46 3 -5Q8 -30 45 7','#9e352c',2);c.setLineDash([])
  compass(c,60,-17,19,.18)
 },k)
}
function bell(c,f){
 const {p,e,l,at,grad}=pen(c)
 const a=.29*sin((f-69)*.236)*sw(f,66,82)
 at(386,-23,a,()=>{
  l('M0 0V199','#543234',12)
  e(0,198,18,20,'#9d632e',ink,3)
  p('M-109 174Q-79 162 -74 76Q-64 9 0 17Q64 9 74 76Q79 162 109 174L109 188H-109Z',grad(-115,122,104,106,'#572936','#bd7831','#ffdc79','#935027','#5e3434','#ffcc73'),ink,3)
  l('M-98 166H98M-69 73H69M-71 81H71',ivory,3)
  e(0,185,110,16,'#633633','#fbc65e',4)
  compass(c,0,125,35,.16)
 },1.24)
}
function vessel(c,f){
 const {p,l,e,at,grad}=pen(c)
 const x=148+f*7,y=571+sin(f*.185)*6
 at(x,y,.025*cos(f*.19),()=>{
  p('M-128 0L133 -13L93 32H-109Z','#2e405d',ink,2)
  p('M-116 22L106 15L93 32H-107Z','#b0513e')
  p('M-106 2L-102 -39L-27 -39L-25 -66L56 -66L65 -32L92 -32L105 -8Z',ivory,ink,1.7)
  for(let i=0;i<11;i++)e(-90+16*i,-20,5,6,'#395677',ink)
  for(let j=-1;j<=2;j++)p('M'+j*16+' -59h11v12h-11Z','#5ba2bd',ink)
  p('M-74 -40L-81 -85H-57L-51 -40Z','#c04f33',ink)
  l('M-84 -85H-56M8 -68V-139','#382737',5)
  p('M7 -137Q-23 '+(-146+8*sin(.42*f))+' -49 -126L-20 -121L7 -115Z','#ed5735')
  for(let j=0;j<18;j++)e(-82-j*12,-85-j*5+sin(f*.27-j)*9,6+j*1.7,5+j,'#fffaf733')
  for(let j=0;j<20;j++)e(108-j*18,32+6*sin(j+f*.45),20,3+2*cos(j+f*.3),ivory)
 },.76)
 for(let j=0;j<77;j++){
  const x=1280*hash(j),y=516+hash(j+411)*210
  glint(c,x,y+5*cos(j+f*.25),3+hash(j+6)*11,Math.max(0,sin(j+f*.16))*.93)
 }
}
function bridge(c,f,mode){
 const {p,l,e,at,grad}=pen(c)
 const seasons=mode===2, close=mode===3
 const size=close?1.38:.68
 const chase=sw(f,1201,1291), pass=sw(f,524,588)
 const start=seasons?1201:mode===0?524:773
 const distance=46*(f-start)
 if(!close){
  let v=(distance*size)%159
  for(let i=-1;i<10;i++){
   const x=i*159-v
   p('M'+x+' 619h161v110h-161Z',grad(0,620,0,720,'#5c3f41','#b17245','#e2a966','#784838'),'#51303a',3)
   for(let j=0;j<6;j++)l('M'+(x+11)+' '+(630+j*15)+'q89 '+(j%2?9:-6)+' 136 1',j%2?'#ca8f5a':'#905239',1.55)
   for(let j of [0,1])e(x+9,633+64*j,3.5,4,'#3a2634')
  }
  for(let j=-1;j<5;j++){
   let x=j*383-distance*.56%383
   p('M'+x+' 627v-158l24 -4v158Z','#733b35',ink,2)
   l('M'+x+' 477l21 -4M'+x+' 486l21 -4',gold,4)
  }
  l('M0 498H1280','#573839',14);l('M0 493H1280','#e3a666',3)
 }
 function runner(id,x,step,z,k){
  const b=close?233:667-771*k
  if(!close)e(x+3,668,131,10,'#24183471')
  actor(c,id,f,x,b,k,{run:true,step,tilt:-.09+.033*sin(step*.35),wind:.9+.058*sin(.2*f),
   turn:close?.62-z*.54:mode===0&&id===6?.72-.68*peak(f,571,13):.71-.32*peak(f,id===6?1254:1283,12),
   smile:close||id===6?.88:.07,anger:id===15&&!close?.75:0,blink:peak(f,id===6?1309:1322,2.3)+peak(f,id===6?1247:1275,1.8),
   talk:close?.25+.35*sin(f*.34)**2:id===6&&mode===0?.33+.3*sin(f*.34):.08+.13*peak(f,id===6?1255:1245,9),gaze:-.8*z+(id===6?-.85:.74)*peak(f,id===6?1249:1278,10)})
 }
 const mc=close?297:seasons?273+chase*175:mode===0?76+pass*178:221+sw(f,773,806)*140
 const a=close?881:seasons?833-chase*55:mode===0?529+pass*293:795+sw(f,773,806)*72
 runner(15,mc,f+(mc-227)/(46*size),sw(f,1307,1329),size)
 runner(6,a,f+2.1+(a-631)/(46*size),sw(f,1293,1318),size)
 if(!close){
  for(let j=0;j<2;j++){
   let x=j*874+834-(distance*1.17)%874
   p('M'+x+' 790V591l31 -5l34 206Z','#422438',ink,3)
   l('M'+x+' 608l29 -4M'+x+' 617l29 -4','#c18450',5)
  }
  speed(c,f,.26)
 }
 const season=seasons?Math.min(3,Math.floor((f-1201)/25)):0
 falling(c,f,['spring','summer','autumn','snow'][season],season===3?177:31,1.2)
}
function grip(c,f,quiet){
 const {at,p,l,e,grad}=pen(c)
 const catchTime=quiet?1836:1075
 const a=quiet?sw(f,1761,1794):sw(f,1051,1075)
 const b=quiet?sw(f,1807,1845):sw(f,1064,1079)
 const hold=sw(f,catchTime-2,catchTime+(quiet?14:5))
 // Masing-masing tangan mencapai satu titik. Siku berada di luar bidang.
 const X=635+hold*16+(quiet?sw(f,1846,1883)*42:0), Y=(quiet?372:359)+sin(.16*f)*5-hold*(quiet?17:45)-(quiet?sw(f,1847,1884)*67:0)
 at(X,Y,quiet?.09-.27*hold:-.72,()=>{
  const h=quiet?1:1.09
  at(-185-(1-a)*360,(1-a)*105,.22*(1-a)-.06,()=>{
   p('M-275 -42Q-27 -20 28 -14L26 16Q-97 22 -275 56Z','#ffdbbf',ink,1.5)
   p('M-275 22L31 7L27 15L-275 57Z','#de9783')
   p('M-220 -70L-67 -49L-45 41L-220 84Z','#764233',ink,2)
   p('M-74 -50L-55 -49L-34 43L-53 42Z','#b4774f',ink,1.7)
   p('M-26 -24L-16 -23L-9 23L-19 25Z','#623c32',ink,1.65)
   l('M-23 -23L-15 24',gold,2)
   hand(c,15,12,0,-PI/2-.09,.72*(1-a)+hold*.84,1,1.48,true)
  },4*h)
  at(202+(1-b)*281,-(1-b)*157-48+hold*65,.12-.24*b,()=>{
   p('M-25 -15L269 -49L280 49L-19 16Z','#ffe1cc',ink,1.5)
   p('M-25 1L164 7L168 29L-19 16Z','#efa296')
   p('M45 -37 Q56 -61 98 -43L113 -70L208 -76L194 70L84 52L62 37L33 39Z','#fff1db',ink,1.8)
   p('M86 -35L124 -29L98 -7L167 16L74 6L126 29L58 29L38 12Z','#d6acb1')
   p('M49 -36L22 -34L15 30L53 37Z','#ffe7d4',ink,1.3)
   for(let j=0;j<2;j++)e(27,9+j*12,3.9,3.9,gold,ink,.7)
   hand(c,6,-19,0,PI/2-.04,hold*.72+.14*(1-b),1,1.35)
  },3.65*h)
  at(-185-(1-a)*360,(1-a)*105,.22*(1-a)-.06,()=>at(113,18,.18-.26*hold,()=>{
   p('M-63 15Q-47 3 -19 -21L27 -47Q43 -49 39 -34Q32 -21 14 -14L-7 14Q-40 36 -64 28','#ffdfc6','#8c4b4a',1.4)
   p('M-52 25L-11 11L10 -13L20 -11L-5 24Z','#efa296')
   l('M19 -37Q38 -47 33 -36L25 -30Z','#d68e7e',1)
  },1.4))
 },1.19)
 halo(c,626,360,472,.38*hold,quiet?'#ffb257':'#6ceeff')
 if(!quiet)debris(c,f-1074,658,351,'gold',17,45)
}
function attack(c,f){
 const {p,e,l,at,grad}=pen(c)
 for(let i of [1,-1]){
  const a=sw(f,1962,1993),b=sw(f,1995,2012)
  const x=640-i*(381-109*a+16*b)
  e(x,673,136,14,'#52263a66')
  actor(c,i>0?15:6,f,x,146+12*peak(f,1981,10)-3*b,.68,{
   legs:true,mirror:i<0,stance:76,lean:-.17+.5*a-.13*b,turn:.79,tilt:-.22,wind:.28+a*.57,
   left:[-191+349*a,168-78*a-81*peak(f,1984,6),-1.7,.98-a*.91,1],
   right:[181-247*a,223+85*a,-.5,.66],anger:.89,talk:.5*peak(f,1995,12)})
 }
 for(let s of [-1,1]){
  const k=sw(f,1983,2029),t=f-1983
  if(t<0)continue
  const hue=s<0?'#ff8a19':'#36caff'
  let x,y
  for(let i=0;i<80;i++){
   const q=k-i*.0065
   if(q<=0)break
   x=640+s*182*(1-q)*cos(q*PI*2.65);y=250+110*sin(q*PI*1.5)+s*95*sin(q*PI*2.5)-251*q*q+16*sin(t*.26-2*q)
   const r=(1-i/80)*(29+7*sin(q*49))
   e(x,y,r*1.44,r,hue+'c7')
   if(i%3===0)at(x,y,Math.atan2(519*cos(q*PI*1.5)+s*746*cos(q*PI*2.5)-502*q,-s*182*(cos(q*PI*2.65)+(1-q)*8.33*sin(q*PI*2.65))),()=>{
    if(s<0)p('M20 0Q-12 -73 -69 -69Q-41 -44 -53 -41Q-69 -79 -119 -34Q-77 -55 -65 -12Q-21 26 20 0','#ff6928dc')
    else p('M22 0Q-3 -29 -40 -36 Q-85 -36 -66 6Q-63 -25 -49 -10 Q-20 19 22 0','#95faffc4')
   },r/46)
   e(x,y,r*1.14,r*.68,'#ffffec')
   if(i%6===0)halo(c,x,y,139,.46,hue)
   if(i%2===0)e(x+45*sin(i+t*.3),y+139*sin(i*246+t*.19),r*.4,r*.13,hue)
  }
 }
 debris(c,f-2018,640,360,'gold',28,95)
 speed(c,f,peak(f,2015,17)*.9,true)
 halo(c,640,336,1880,sw(f,2018,2044))
 glint(c,640,72,342,peak(f,2027,9))
}
module.exports={parchment,bridge,bell,vessel,grip,attack}
