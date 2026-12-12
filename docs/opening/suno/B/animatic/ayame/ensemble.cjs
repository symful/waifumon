'use strict'
const {pen,ink,ivory,gold,sw,tween,peak}=require('./ink.cjs')
const {actor}=require('./motion.cjs')
const {glint,debris,halo,birds,rain,falling,wash}=require('../effects.cjs')
const {parchment}=require('./objects.cjs')
const {compass}=require('./letters.cjs')
const {sin,cos,abs,PI}=Math
function showcase(c,f,bg){
 const {e,p,l,at,grad,blossom}=pen(c)
 const s=(a,b)=>sw(f,a,b), hit=(a,b)=>peak(f,a,b)
 const cast=(id,x,y,k,o)=>actor(c,id,f,x,y,k,o)
 if(f<218){
  bg(14)
  const v=s(166,191),u=s(189,213)
  birds(c,70+(f-158)*6,151,1,f,4)
  cast(11,874-37*v,207-24*v,1.56,{mirror:true,turn:.68-.52*v,gaze:.72-1.44*s(161,171),tilt:.18-.37*v+.12*u,up:.24-.68*v,wind:.54+.37*v,
   left:[-158+164*v,223-105*v,-2.93,.22],right:[121+144*u,282-188*u,-1.82,.24],front:true,
   blink:hit(173,2.5)+s(198,213),talk:.27+.41*sin(.245*f)**2,smile:.79})
  falling(c,f,'spring',38)
  halo(c,1155,33,659,.44)
 }else if(f<268){
  bg(22)
  const v=s(219,249),w=s(235,263),x=169+65*v,y=223-179*v+sin(.17*f)*6
  wash(c,'#311635',.33)
  cast(8,368,205+18*v,1.37,{lean:-.065+.19*v,tilt:.16-.21*v,turn:.22+.45*v,gaze:.8,blink:hit(229,2.4),smile:.53,front:true,up:.65-1.06*v,
   right:[x,y,-1.87,.94],left:[-198+w*228,211-w*59,-2.48,.42],prop(){
    at(x+18,y-5,.48*sin(.17*f),()=>{
     l('M-35 48Q-8 -45 34 48',ink,4)
     e(0,74,43,49,grad(-42,76,50,76,'#ac3022','#ffd451','#fffddc','#fdb539','#a73238'),ink,2)
     for(let j=-2;j<3;j++)l('M-41 '+(74+13*j)+'q39 7 82 0','#ab5238',1)
     for(let j of [27,115])p('M-27 '+j+'h54v12h-54Z','#592434',ink,1.7)
     l('M0 125V154',gold,4)
     halo(c,0,79,173,.71+.17*sin(f*.37))
    })
   }})
  birds(c,895+w*285,432-262*w,1.7,f,1,true)
 }else if(f<331){
  bg(21)
  const a=s(271,295),b=s(295,310),d=s(309,327)
  cast(12,727,298-17*b,1.58,{mirror:true,wind:.18,turn:.49-.38*d,tilt:.1+.075*b-.23*d,gaze:.45-d,up:.76-.81*d,smile:.68,
   talk:.56*hit(291,5)+.28*d,blink:hit(300,5)+hit(322,2),left:[-99+94*a-69*d,211-113*a+75*d,-2.68,.88],
   right:[157,201,-1.89,.31],front:true,prop(){
    at(168,205,0,()=>{
     e(0,-7,79,17,ivory,ink,1.6);e(0,-9,62,9,null,gold,2)
     p('M-35 -61L31 -53L47 -13L-34 -16Z','#ffe3a2',ink,1.6)
     p('M-35 -39L36 -37L40 -28L-34 -32Z','#bd3452')
     p('M-35 -62Q-22 -76 13 -69L40 -48L-34 -51Z',ivory,ink)
     e(-1,-76,12,16,'#dd2847',ink);blossom(0,-88,8,5,'#799733',gold)
    })
    at(-91+94*a-69*d,195-113*a+75*d,.13*a,()=>{
     l('M-6 0L54 -35','#52394c',5);l('M-6 0L54 -35',ivory,2)
     e(56,-36,10,4,ivory,ink,1.2)
     if(f<295)e(56,-41,8,6,'#ef7772')
    })
   }})
  halo(c,83,150,605,.37)
 }else if(f<411){
  bg(22)
  const a=s(361,392), b=s(378,410)
  cast(5,664,245,1.45,{tilt:-.19+.34*a,turn:.59-.54*a,blink:hit(382,2.7),gaze:.71-1.3*b,up:.91-.68*b,talk:.38*b,
   left:[-77-118*a,224-109*a,2.53,.88],right:[86+92*a,249-67*b,-2.68,.89],front:true,prop(){
    at(0,0,0,()=>{
     let x=-81-118*a,y=207-109*a
     for(let j=-1;j<2;j++)l('M'+(x+j*2)+' '+y+' Q-7 '+(435-329*a+10*sin(.22*f+j))+' '+(96+92*a)+' '+(237-67*b+j*2),'#9e1532',2.6)
     l('M'+x+' '+y+' Q-363 '+(108+56*sin(.2*f))+' -586 240','#c62935',3)
     e(102+92*a,231-67*b,21,24,'#af1830',ink,1.7)
     for(let j=0;j<5;j++)l('M'+(85+92*a)+' '+(216-67*b+j*6)+'q13 12 35 2','#ff9171',1.5)
    })
   }})
 }else if(f<470){
  bg(22)
  const a=s(413,447),b=s(443,467)
  cast(15,1123-72*b,214-9*a,1.27,{mirror:true,lean:.14*b,turn:.65,smile:.09+.8*b,blink:hit(455,2.6),gaze:.78,up:.64-.67*b,
   left:[-71+197*b,256-87*b,-1.62,.37*b],right:[180,257-115*b,-1.65,.22],front:true})
  cast(1,369,205+11*sin(f*.17),1.3,{lean:.19*a,turn:.26+.45*a,tilt:.19-.23*a,gaze:.81,blink:hit(424,2),smile:.94,talk:.23+.22*sin(f*.51),wind:.44,
   left:[-45+130*a,227-58*a,-1.9,.52],right:[142+89*a,231-113*a,-1.57,.6],front:true,
   prop(){parchment(c,f,81+102*a,200-71*a,.19-.32*a,1.1)}})
  falling(c,f,'sun',49)
 }else if(f<723){
  bg(51)
  const a=hit(676,3.1)+hit(693,3.5),b=hit(685,3.4)+hit(709,4)
  cast(2,636,201+42*(a+b),1.24,{turn:.3+.19*sin(f*.24),tilt:.12*sin(f*.38),wind:.43,
   blink:hit(694,1.9),up:.52,gaze:sin(.2*f)*.61,smile:.9,talk:.1+.57*b,
   left:[-171+66*a,33+161*a,2.88,.97],right:[175-64*b,52+141*b,-2.78,.94],front:true,prop(){
    for(let sign of [-1,1]){
     const k=sign>0?b:a
     at(sign*(170-64*k),23+164*k,sign*(2.94-2.18*k),()=>{
      p('M-6 -34L-4 128Q0 141 5 128L6 -34Z','#e9a55e',ink,1.7)
      l('M-2 0V126',ivory,2)
     })
    }
   }})
  p('M239 569L272 764H1010L1041 569Z','#a92d24',ink,5)
  e(640,582,401,88,'#5b2e2b',ink,6)
  e(640,562,399,86,'#ffe2aa','#602b2a',9)
  e(640,562,370,70,null,'#bd8b5d',4)
  for(let [j,sign] of [[676,-1],[685,1],[693,-1],[709,1]]){
   if(Math.abs(f-j)<=1){
    const x=640+sign*132
    l('M'+x+' 462L'+(x-sign*98)+' 553',ink,16)
    l('M'+x+' 462L'+(x-sign*98)+' 553','#ffc173',11)
   }
   debris(c,f-j,640+sign*39,548,'gold',13,36)
  }
 }else if(f<773){
  bg(31)
  const a=s(728,758),b=s(751,771)
  cast(3,539,216,1.62,{turn:.41+.29*a,tilt:.22-.29*a,up:.35-.81*a,wind:.96,gaze:.71,blink:hit(738,2),anger:.65-.52*b,smile:b*.85,
   right:[146+63*a,237-212*a,-2,.56],front:true,left:[-191+234*a,260-57*a,-2.32,.36],
   prop(){
    const x=166+63*a,y=232-212*a
    for(let j of [1,-1]){
     const d=52*sin(f*.2+j)
     let r='M'+x+' '+y+'C92 '+(y+56+d*.37)+' -69 '+(171+47*j+d*.6)+' -259 '+(207+90*j-d*.6)+'Q-294 97 -521 '+(250*j+d)
     l(r,'#8e461b',13);l(r,'#fed046',10);l(r,ivory,1)
    }
   }})
  falling(c,f,'autumn',25)
 }else if(f<865){
  bg(32)
  const a=s(808,838),b=s(834,859)
  cast(7,819,275-20*a,1.55,{mirror:true,tilt:.27-.45*b,turn:.33+.33*a,wind:.46,smile:.33+.57*b,up:.22-.74*b,gaze:.7,blink:hit(843,4),
   left:[-102+90*a,198-58*a,-2.3,.28],right:[158+51*a,233-230*a,-3.01,.86],front:true,
   prop(){
    at(166+51*a,211-230*a,.15-.3*a+.08*sin(.26*f),()=>{
     l('M0 54V-80','#3c5430',7)
     p('M-208 -38Q-18 -169 156 -68Q47 -42 14 -66Q-32 -37 -68 -60Q-117 -27 -208 -38Z','#65a74c','#254737',2)
     l('M-189 -46Q-39 -118 145 -70M-59 -78L-82 -49M-8 -84L-29 -56M42 -85L72 -56','#d4ed82',2)
     e(-181,-28+(f%12)**2*.76,3.4,6.6,'#ddffff')
    })
   }})
  rain(c,f,.82)
 }else if(f<923){
  bg(33)
  const a=s(871,901),b=s(890,918)
  cast(14,365,203,1.52,{turn:.29+.33*a,tilt:-.1+.14*b,wind:.35,up:.4-.8*a,blink:hit(901,4.3),gaze:.67,smile:.18+.52*b,
   right:[102+146*a,277-207*a,-1.73,.13],front:true,left:[-130,291-63*b,-2,.4]})
  for(let j=0;j<2;j++)at(844+j*139,388-j*31-167*a+13*sin(.22*f+j),.46*sin(f*.22+j),()=>{
   p('M-32 -77H35L29 26Q84 41 60 75Q47 95 -33 71Z',ivory,ink,3)
   l('M-32 -60H31M-32 -42H31','#693447',8)
   l('M-14 16Q-19 47 2 46','#d3a3a2',7)
  })
  halo(c,898,276,341,a*.78,'#55fcf6');debris(c,f-889,876,283,'water',33,70)
  rain(c,f,.6*(1-a))
 }else if(f<983){
  bg(34)
  const a=s(927,953),b=s(950,982)
  cast(13,789,326,1.11,{mirror:true,turn:.27+.29*a,tilt:.11-.21*a,gaze:.54,up:.81-.93*a,talk:.36*hit(955,5),smile:.44,blink:hit(937,2.5),wind:.15+.66*a,
   right:[187+49*a,206-162*a,-1.97,.09],front:true,left:[-33,232,-1.44,.44],prop(){
    at(60,218,-.05,()=>{
     p('M0 0L-127 -46L-105 60L1 98L110 64L130 -52Z','#5d2945',ink,3)
     p('M0 -13Q-44 -53 -112 -59L-127 -46L-46 -9L0 0L130 -52Q63 -62 0 -13Z',ivory,ink,2)
     l('M2 4L2 92M16 6L109 -34L97 55L16 78Z',gold,2.1)
     compass(c,57,26,29,.14)
    })
   }})
  at(342,243,.034*f,()=>{
   e(0,0,134*a,134*a,null,gold,3);e(0,0,110*a,110*a,null,ivory,1.6)
   compass(c,0,0,113*a+.01,.1)
  })
  halo(c,342,243,482,a*.84,'#d17fff');falling(c,f,'ash',54)
 }else if(f<1201){
  bg(43)
  const a=s(1140,1179),b=s(1165,1197)
  cast(4,394,259,1.58,{turn:.72-.58*b,tilt:.25-.48*a,up:.65-1.19*a,wind:.58,blink:hit(1172,2.5),gaze:.56-.9*b,smile:.33+.6*b,
   right:[187+58*a,194-113*a,-1.73,.47],front:true,left:[-82+114*a,261-72*a,-1.71,.26]})
  at(860,391-140*a,.9*a,()=>{
   for(let i=0;i<3;i++)e(0,0,148,.5+122*abs(sin(i+f*.042)),null,gold,4,i*1.2)
   compass(c,0,0,108,f*.061)
   halo(c,0,0,330,.56)
  })
  falling(c,f,'sun',115)
  for(let j=0;j<5;j++)glint(c,775+j*92,126+67*sin(j*5),18,.5+.48*sin(.25*f+j))
 }else if(f<1402){
  bg(44)
  const a=s(1355,1381),b=s(1379,1401)
  cast(9,892,205,1.52,{mirror:true,turn:.72-.42*b,up:.56-.74*b,smile:.11+.8*b,tilt:.13-.33*b,gaze:.8,blink:hit(1380,2),
   left:[-60+143*a,245-95*a,-1.94,.46],right:[190+20*a,183-139*a,-1.58,.79],front:true})
  at(429,392,0,()=>{
   e(0,0,189,189,'#643744',ink,7);e(0,0,175,175,'#ffe6ae',gold,11)
   for(let j=0;j<60;j++)at(0,0,j*PI/30,()=>l('M0 -158V'+(j%5?-146:-123),ink,j%5?2:6))
   for(const [r,len] of [[3.14+3.14*a,137],[5.2+.27*a,98]])at(0,0,r,()=>p('M0 23L-7 -34L0 -'+len+'L7 -34Z',ink))
   e(0,0,12,12,gold,ink)
  })
  debris(c,f-1381,436,218,'gold',18,36)
 }else if(f<1452){
  bg(51)
  const a=s(1405,1416),b=s(1436,1451),v=(f-1414)/30
  cast(16,426,265,1.53,{turn:.4+.34*a,up:.44-1.13*a+1*b,smile:.78,tilt:.1-.31*a+.38*b,blink:hit(1444,2.4),gaze:.57,
   left:[-142+126*b,257-129*b,-2,.4],right:[224,179-86*a+33*b,-1.38,.56-.53*a+.79*b],front:true})
  const q=Math.max(0,Math.min(1,v))
  at(816,385+39*b-264*4*q*(1-q),.37*f,()=>{
   e(0,0,38,38,gold,ink,2);compass(c,0,0,32,.2)
   glint(c,-22,-27,31,.77)
  },1,.12+.88*abs(cos(f*.32)))
 }else{
  bg(53)
  const a=s(1463,1477),b=hit(1490,8),w=s(1493,1512)
  cast(10,703,211+73*b,1.84,{mirror:true,wind:.35,turn:.48-.37*w,up:.67*b,smile:.16+.72*w,tilt:.02+.17*b-.13*w,blink:b,anger:.46-.39*w,
   left:[-62-120*a,131+28*a,-2.74,.8],prop(){
    at(-69-119*a,115+35*a,.15-1.04*a,()=>{
     for(let j=-7;j<8;j++)at(0,0,j*(.167-.155*a),()=>{
      p('M0 0L-13 -130Q0 -139 13 -130Z',j%2?'#c12937':'#971732','#451433',1)
      l('M0 12V-96 M-10 -115H10',gold,1.8)
      if(j%3===0)blossom(0,-106,7,5,ivory,gold)
     })
     e(0,0,5,5,gold,ink)
    })
   }})
  debris(c,f-1476,427,371,'gold',23,51)
  falling(c,f,'spring',23)
 }
}
module.exports={showcase}
