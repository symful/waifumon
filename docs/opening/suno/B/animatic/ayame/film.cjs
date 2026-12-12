'use strict'
const {pen,ink,gold,ivory,sw,peak,tween}=require('./ink.cjs')
const {actor,hand}=require('./motion.cjs')
const {halo,glint,wash,birds,rain,falling,debris,speed}=require('../effects.cjs')
const {note,compass,logo}=require('./letters.cjs')
const {showcase}=require('./ensemble.cjs')
const {parchment,bridge,bell,vessel,grip,attack}=require('./objects.cjs')
const {sin,cos,PI,abs}=Math
const cuts=[0,42,66,117,158,218,268,331,361,411,470,524,571,605,664,723,773,806,865,923,983,1017,1050,1084,1138,1201,1226,1251,1276,1292,1350,1402,1452,1514,1578,1603,1628,1661,1686,1711,1735,1760,1883,1924,1954,2046,2084]
function draw(c,images,f){
 const {p,l,e,at,grad,blossom}=pen(c)
 const bg=n=>c.drawImage(images[n],0,0,1280,720)
 const s=(a,b)=>sw(f,a,b), hit=(a,b)=>peak(f,a,b)
 const cast=(id,x,y,k,o)=>actor(c,id,f,x,y,k,o)
 if(f<42){
  bg(11);vessel(c,f);birds(c,1180-f*18,178-2*f,1.37,f,5)
  halo(c,233,157,654,.35)
  wash(c,'#0c1e38',.76*(1-s(0,13)))
 }else if(f<66){
  bg(13)
  at(20,-48,0,()=>bell(c,f+39),1.63)
  l('M638 284Q616 531 685 856','#694136',14)
  birds(c,1274-(f-42)*27,323,1.04,f,2)
  falling(c,f,'sun',44)
 }else if(f<117){
  bg(13)
  bell(c,f)
  const a=s(70,87)-s(91,113)*.63,b=s(89,114)
  cast(6,878,218+51*a,1.39,{mirror:true,lean:.04+.18*a,tilt:-.19+.35*a,wind:.48,turn:.68-.57*b,up:-.64+.81*a,gaze:.77-1.54*b,smile:.16+.71*b,blink:hit(88,2.25),
   right:[232-38*a,9+161*a,-2.1,.96],left:[-108+184*a,276-89*a,-2,.55],front:true,prop(){
    const x=248-38*a,y=161*a
    const matrix=c.getTransform()
    const k=matrix.a**2+matrix.b**2
    const startX=386*c.canvas.width/1280-matrix.e,startY=211*c.canvas.height/720-matrix.f
    const U=(startX*matrix.a+startY*matrix.b)/k,V=(startX*matrix.c+startY*matrix.d)/k
    l('M'+U+' '+V+'Q'+(U+18)+' '+(V+53)+' '+x+' '+y,'#5d2f27',10)
    l('M'+U+' '+V+'Q'+(U+18)+' '+(V+53)+' '+x+' '+y,'#fbd285',5)
    l('M'+x+' '+(y+16)+'q10 98 -19 493','#5d2f27',11)
    l('M'+x+' '+(y+16)+'q10 98 -19 493','#d7a055',6)
   }})
  halo(c,436,209,499,.49*hit(87,7))
  falling(c,f,'sun',46)
 }else if(f<158||f>=1883&&f<1924){
  bg(12)
  const end=f>1800,t=f-(end?1883:117),u=sw(t,5,24),v=sw(t,14,38)
  cast(15,416+v*89,307-36*u,2.01,{lean:.075*v,tilt:.13-.27*u+.09*v,turn:.09+.61*u,gaze:-.63+1.45*sw(t,2,10),
   smile:end?.19+.64*u:.03+.62*v,up:.41-.74*u,blink:peak(t,12,2.2),
   talk:end?tween(t,0,0,6,.6,10,.12,13,.58,17,.05,22,.37,25,.13,29,.66,36,.02):.28*peak(t,17,6),
   right:[161+34*v,202-185*v,-2.86,.37*(1-v)],front:true})
  halo(c,998,160,644,.51)
  falling(c,f,'sun',63)
 }else if(f<331||f>=361&&f<470||f>=664&&f<773||f>=806&&f<983||f>=1138&&f<1201||f>=1350&&f<1514){
  showcase(c,f,bg)
 }else if(f<361){
  bg(21)
  const a=s(331,356)
  parchment(c,f,631,424-88*a,-.32+.37*a,4.16)
  compass(c,225,558,97,1.3*a)
  at(1231-197*a,692-131*a,2.26,()=>hand(c,15,0,0,0,.35*(1-a),-1,5.7))
 }else if(f<524){
  bg(145);note(c,f)
  compass(c,1063,549,84,.32*s(470,519))
  at(-80+342*s(472,514),293+38*sin(f*.086),-1.31,()=>{
   p('M-62 -419L-48 19L48 19L72 -419Z','#ffdfc6',ink,6)
   p('M-85 -384L-69 -72L77 -72L83 -384Z','#7d4138',ink,6)
   l('M-59 -44H63',gold,11)
   hand(c,15,0,0,0,.57,1,4.9)
  })
  falling(c,f,'spring',18)
 }else if(f<571){
  bg(24);bridge(c,f,0)
 }else if(f<605){
  bg(14)
  const a=s(571,592)
  cast(6,532+118*a,305,1.89,{run:true,turn:.69-.66*a,tilt:-.19,blink:hit(591,3),gaze:.63-1.52*s(571,578),smile:.91,talk:.28+.33*sin(f*.33)**2,wind:.77})
  speed(c,f,.14);falling(c,f,'spring',33)
 }else if(f<664||f>=1924&&f<1954){
  const end=f>1900,t=f-(end?1924:605),a=sw(t,1,end?12:21),b=sw(t,14,25)
  bg(end?13:23)
  const r=.32*sin(.42*t)
  cast(6,end?739:679,end?299:214,end?1.85:1.39,{mirror:true,wind:.46,turn:.64-.56*a,lean:-.076*b,tilt:.21-.36*b,up:-.17*a,gaze:.61-.72*sw(t,0,8),
   blink:peak(t,end?19:42,3.4),smile:.36+.61*a,talk:end?tween(t,0,.08,3,.5,8,.15,11,.63,15,.03,19,.51,23,.21,28,0):.36*peak(t,27,11),
   left:[-159-46*a+r*a*68,244-267*a,(-3.04+r)*a,.31*(1-a)],right:[132-127*b,283-139*b,-2.91,.57],front:true})
  halo(c,1047,83,683,.4)
  falling(c,f,'spring',38)
 }else if(f<806){
  bg(24);bridge(c,f,1);rain(c,f,s(785,806))
 }else if(f<1017){
  bg(41)
  const a=s(983,1014),b=s(989,1010)
  cast(15,709-297*a,93+634*a*a,.396,{legs:true,stance:77,turn:.72,lean:-.13+.4*a,tilt:-.24,wind:.81,smile:-.33,anger:-.89,talk:.66*b,
   right:[146+65*a,197-239*b,-2.6,.09],left:[-176-37*b,226-222*b,2.1,.12],front:true})
  debris(c,f-987,685,391,'rock',36,65)
  speed(c,f,.39*a,true)
 }else if(f<1050){
  bg(42)
  const a=s(1017,1043)
  cast(6,879-207*a,191+92*a,1.51,{mirror:true,lean:.15+.47*a,tilt:.07+.43*a,turn:.36+.38*a,smile:-.39,anger:-.66,up:.91,gaze:.51,wind:.22+.58*a,blink:hit(1022,1.7),
   talk:tween(f,1017,.03,1028,.84,1034,.51,1041,.89,1049,.31),left:[-91+212*a,199+60*a,-.87,.78*(1-a)],right:[127+136*a,185+65*a,-.9,.14],front:true})
  falling(c,f,'snow',50)
 }else if(f<1084||f>=1628&&f<1661){
  bg(42)
  const t=f>1600?f-578:f
  grip(c,t,false)
  wash(c,'#b8e6ff',.14)
  speed(c,t,.33*hit(f,f>1600?1652:1075,8),true)
 }else if(f<1138){
  bg(41)
  const a=s(1084,1119),b=s(1114,1137)
  const x=635+33*a,y=464-110*a
  // Kedua lengan memakai titik pertemuan yang sama di ruang layar.
  for(let j of [-1,1]){
   const isMC=j<0,X=x+j*(292+17*b),Y=isMC?417-218*a:188-8*a+35*b
   const k=1.16
   cast(isMC?15:6,X,Y,k,{mirror:!isMC,legs:true,turn:.69,tilt:(isMC?-.36:.33)*(1-a)+.12*b,wind:.47,up:(isMC?-.94:.98)*(1-a),anger:.54-.54*b,smile:-.4+.99*b,
    gaze:.81,blink:peak(isMC?f:f-6,1123,2.3),right:[(abs(x-X)-17)/k,(y-Y)/k,-1.57,.95],front:true,left:isMC?[-149,237+68*a,.19,.43]:[-142-69*a,269-104*a,1.34,.39]})
  }
  halo(c,x,y,414,.56*(1-a),'#92ffff')
  debris(c,f-1084,635,429,'gold',37,62)
  falling(c,f,'sun',65)
 }else if(f<1292){
  bg(141+Math.min(3,Math.floor((f-1201)/25)))
  bridge(c,f,2)
 }else if(f<1350){
  bg(24);bridge(c,f,3)
 }else if(f<1578){
  bg(52)
  const a=s(1515,1560)
  for(let i=0;i<2;i++){
   const x=i?1113-248*a:167+248*a
   e(x,673,94,11,'#24162770')
   cast(i?6:15,x,149,.68,{run:true,step:(i?10:2)+7.9*(a-1),settle:s(1543,1559),mirror:!!i,wind:.24+.36*(1-a),lean:.16-.16*a,tilt:-.24+.26*s(1552,1568),turn:.79,smile:.8,left:[-104+91*a,214-64*a,-2.8,.83],right:[171-100*a,173+151*a,-1.1+.78*a,.45]})
  }
  wash(c,'#2b1439',.25-.19*a);halo(c,650,217,548,.59)
 }else if(f<1603){
  bg(146)
  const a=s(1578,1598)
  for(let i of [-1,1])at(640+i*187,829,i*.24*a,()=>{
   e(0,-434,78,86,'#211830ab')
   if(i>0)p('M-55 -489Q-84 -466 -75 -379Q-129 -306 -104 -244L-55 -257Q30 -230 96 -276Q110 -358 68 -443Z','#24173380')
   p('M-87 0L-68 -336Q0 -423 68 -336L84 0Z M-54 -245L-118 -294L-73 -340L0 -289Z','#211830ac')
   l('M0 -317L'+(-i*163*a)+' -278','#211830b3',45)
  })
  birds(c,611,483-318*a,1.9,f,1,true)
 }else if(f<1628||f>=1711&&f<1735){
  bg(53)
  const catchIt=f>1700,a=catchIt?s(1711,1732):s(1603,1628)
  parchment(c,f,624+71*sin(.27*f),catchIt?139+225*a:-64+431*a,catchIt?.8-.62*a:f*.15,1.51)
  if(catchIt)at(364+181*a,798-214*a,3.46,()=>{p('M-73 -344L-51 4L52 4L65 -348Z','#ffdfc6',ink,5);hand(c,15,0,0,0,.42*a,1,5.14)})
  falling(c,f,'ash',41)
 }else if(f<1711||f>=1735&&f<1760){
  const first=f<1686, t=f-(first?1661:f<1711?1686:1735),a=sw(t,4,21)
  bg(53)
  cast(first?15:6,first?518:759,336,2.72,{mirror:!first,turn:.63-.46*a,tilt:.17-.26*a,up:.65-.76*a,blink:peak(t,9,2.15),gaze:-.71+1.38*sw(t,0,6),smile:-.23+1.16*a,wind:.31+.27*a})
  halo(c,114,378,621,.51)
 }else if(f<1883){
  bg(53);wash(c,'#672537',.32);grip(c,f,true)
  falling(c,f,'sun',68)
 }else if(f<2046){
  bg(54);attack(c,f)
 }else if(f<2084){
  bg(148);birds(c,165+(f-2046)*14,168,1.15,f,5,true)
  halo(c,899,290,758,.77*hit(2066,8))
  wash(c,ivory,.61*(1-s(2046,2055)))
 }else{
  bg(11);vessel(c,f-2054);birds(c,427+(f-2084)*9,103,1,f,4)
  logo(c,f);falling(c,f,'sun',62)
 }
 // Cahaya balik dari jendela, bukaan gua dan gerbang.
 if(f>=66&&f<470||f>=524&&f<773||f>=1201&&f<1350||f>=1402&&f<1514||f>=1883&&f<2046){
  halo(c,50+116*sin(f*.033),-110,781,.21+.056*cos(.11*f),'#ffe393')
 }
 if(f>=983&&f<1138){
  halo(c,830,9,749,.46+.06*sin(f*.11),'#56e9fa')
  falling(c,f,'sun',36,.71)
 }
 // Kontinuitas warna latar dan tokoh.
 if((f>=983&&f<1138)||(f>=1628&&f<1661))wash(c,'#1d4e89',.19)
 if(f>=1514&&f<1954)wash(c,'#ff9c69',.067)
 const g=c.createRadialGradient(640,360,361,640,360,764)
 g.addColorStop(0,'#27133100');g.addColorStop(1,'#14133844')
 c.fillStyle=g;c.fillRect(0,0,1280,720)
}
module.exports={draw,cuts}
