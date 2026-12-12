'use strict'
const {brush,edge,white,gold,mix,peak,sw,tween}=require('./studio.cjs')
const {actor}=require('./cast.cjs')
const {actorPass}=require('./light.cjs')
const {glint,halo,debris,falling,birds,rain,wash}=require('../effects.cjs')
const {compass}=require('../ayame/letters.cjs')
const {parchment}=require('../ayame/objects.cjs')
const {sin,cos,abs,PI}=Math
function passage(c,f,bg){
 const {p,l,e,grad,at,shape,fill,line}=brush(c)
 const hit=(a,b)=>peak(f,a,b),s=(a,b)=>sw(f,a,b)
 function show(i,x,y,k,o){
  actorPass(c,f,layer=>{
   const {e,p,at,l,grad,fill,line,shape,blossom}=brush(layer)
   const prop=o.prop
   if(prop)o.prop=(a,b,t)=>prop(brush(layer),a,b,t,layer)
   actor(layer,i,f,x,y,k,o)
  })
 }
 if(f<218){
  bg(14)
  const v=s(162,188),h=s(189,217)
  birds(c,1372-(f-158)*23,150,.82,f,5)
  show(11,796,219-29*v,1.62,{mirror:true,lean:-.026+.072*v-.09*h,yaw:.69-.52*v,spin:.48-.33*s(171,201),tilt:.18-.31*v,wind:.45+.3*h,
   gaze:.57-1.17*s(160,173),blink:hit(176,2.1)+s(198,212),down:.46-.87*v,
   left:[-225+207*v,285-145*v,-2.87,.13],right:[219+157*h,333-175*h,-1.96,.12],front:true,
   talk:.14+.41*sin(.27*f)**2,smile:.7})
  falling(c,f,'spring',29)
 }else if(f<268){
  bg(22)
  const a=s(220,251),b=s(236,267)
  wash(c,'#1b112e',.44)
  show(8,324,189+31*a,1.29,{lean:.07-.115*a+.065*b,yaw:.25+.39*a,spin:.31+.23*a,tilt:.11-.23*a,smile:.72,blink:hit(230,2.15),
   gaze:.85,down:.67-.81*a,roll:5*a,front:true,right:[328+102*a,307-243*a,-2.12,.89],
   left:[-183+187*a,391-174*b,-2.47,.41],prop({e,l,at,grad,p},A,B,o,layer){
    at(B[0]+36,B[1]-22,.3*sin(.197*f),()=>{
     l('M-44 78Q-7 -57 41 78',edge,5)
     e(0,138,81,91,grad(-72,132,92,132,'#95222c','#ffb64a','#fffecd','#ffbd45','#9c1521'),edge,3.2)
     for(let j=-3;j<4;j++)l('M'+(-79+3*j*j)+' '+(138+j*21)+'q'+(80-3*j*j)+' 14 '+(158-6*j*j)+' 0','#b4492b',1.8)
     for(let k of [56,217])p('M-49 '+k+'h98v17h-98Z','#4f1a2b',edge,2)
     l('M0 232V267',gold,5)
     halo(layer,0,135,286,.66+.21*sin(.19*f))
    })
   }})
  birds(c,801+b*413,416-288*b,1.16,f,1,true)
 }else if(f<331){
  bg(21)
  const a=s(272,293),b=s(296,312),h=s(304,329)
  show(12,722,249-11*b,1.25,{mirror:true,lean:.012+.084*a-.134*b+.05*h,yaw:.51-.4*h,wind:.31,tilt:.09+.08*b-.29*h,spin:.38,down:.6-.6*h,
   gaze:.71-.87*h,smile:.34+.51*h,talk:.53*hit(291,5)+.21*h,blink:hit(299,4)+hit(321,2),
   left:[-219+171*a-132*h,317-212*a+166*h,-2.44,.72],right:[249,264,-1.33,.24],front:true,
   prop({at,e,l,p,blossom},A,B){
    at(B[0]+61,B[1]-13,0,()=>{
     e(0,-5,119,22,white,edge,2.75);e(0,-6,102,13,null,gold,2.35)
     p('M-53 -88L56 -81L75 -15L-53 -15Z','#f2be89',edge,2)
     p('M-53 -56L62 -53L70 -44L-53 -44Z','#be2741')
     p('M-53 -92L-2 -111Q38 -107 62 -79L59 -70L-53 -71Z',white,edge,1.75)
     e(-2,-114,16,19,'#bc2241',edge);blossom(0,-130,10,6,'#3c8649',gold)
     e(-8,-119,5,6,'#ff9981')
    })
    at(A[0]+14,A[1]-19,0,()=>{
     l('M-7 0L74 -40','#6c5263',6);l('M-7 -2L74 -42',white,2.63)
     e(76,-41,13,6,white,edge)
     if(f<295)e(76,-49,12,8,'#f2a287')
    })
   }})
  if(f>304){
   const w=s(305,330)
   parchment(c,f,174+325*w,1077-574*w,.41-.77*w,3.55)
  }
 }else if(f<411){
  bg(22)
  const a=s(362,392),b=s(378,410)
  show(5,655,191,1.23,{lean:.075-.104*a+.076*b,tilt:-.13+.3*a,yaw:.56-.46*a,spin:.42-.34*b,blink:hit(383,2),down:.69-.51*b,gaze:.68-1.3*b,talk:.32*b,
   left:[-124-193*a,277-129*a,2.85,.86],right:[134+146*a,297-102*b,-2.9,.81],front:true,
   prop({line,at,e,l},A,B){
    for(let i=-1;i<=1;i++)line('#9f182e',3,[A[0]+6,A[1]-37+i*3],[-62,653-529*a+12*sin(.22*f+i),B[0]+4,B[1]-33+i*3])
    line('#c02e3b',3.37,[A[0]+6,A[1]-39],[-438,165+93*sin(.21*f),-635,202])
    at(B[0]+17,B[1]-38,.44*a,()=>{
     e(0,0,35,37,'#ab142f',edge,2)
     for(let j=-2;j<=2;j++)l('M-29 '+(j*9-4)+'q24 17 55 1','#ff876b',2.14)
    })
   }})
 }else if(f<470){
  bg(22)
  const a=s(412,446),b=s(436,467)
  show(15,1052-58*b,180,1.08,{mirror:true,lean:.082*b,yaw:.64,tilt:.1*b,spin:.5+.19*b,smile:.18+.46*b,down:.49-.38*b,gaze:.66,blink:hit(456,2),
   left:[-167+381*b,372-96*b,-1.8,.2],right:[251+69*b,377-122*b,-1.42,.43],front:true})
  show(1,337,196+12*sin(f*.16),1.08,{lean:-.02+.119*a,spin:.24+.41*a,yaw:.26+.4*a,tilt:.15-.24*a,gaze:.77,wind:.41,
   blink:hit(421,2),smile:.71,talk:.19+.18*sin(f*.46),left:[-46+174*a,317-61*a,-1.51,.49],
   right:[248+148*a,317-115*a,-1.7,.67],front:true,prop(_,A,B,o,layer){
    parchment(layer,f,(A[0]+B[0])*.5+52,(A[1]+B[1])*.5-8,.17-.35*a,1.67)
   }})
  falling(c,f,'sun',39)
 }else if(f<723){
  bg(51)
  const a=hit(676,3.1)+hit(693,3.6),b=hit(685,3.3)+hit(709,4),sticks=[]
  show(2,623,194+7*(a+b),1.01,{lean:.046*(b-a),roll:12*(b-a),yaw:.22+.2*sin(f*.247),tilt:.113*sin(f*.41),spin:.17*(b-a),
   down:.42+.32*a,gaze:.53*sin(f*.21),smile:.86,blink:hit(694,2.3),talk:.18+.57*b,wind:.47,front:true,
   left:[-299+121*a,67+180*a,2.73,.94],right:[302-121*b,77+170*b,-2.71,.95],
   prop({at,p,l},A,B,o,layer){
    for(const [pt,d,k] of [[A,-1,a],[B,1,b]])at(pt[0]+d*12,pt[1]-29,d*(2.56-1.95*k),()=>{
     p('M-7 -35L-6 167Q0 186 6 167L7 -35Z','#f7b368',edge,2)
     l('M-3 0V157',white,3)
     const t=layer.getTransform(),r=1280/layer.canvas.width
     sticks.push([47,167].map(j=>[(t.e+j*t.c)*r,(t.f+j*t.d)*r]))
    })
   }})
  shape('#7b1c28',[169,606],[206,780],[1068,780],[1094,606])
  e(632,608,464,96,'#4e2930',edge,6)
  e(631,594,461,90,'#ffdbaa','#522432',9)
  e(631,593,427,76,null,'#aa644c',4)
  for(const [p0,p1] of sticks)if(p1[1]>482){
   line(edge,15,p0,p1);line('#f7b368',11,p0,p1);line(white,2,p0,p1)
  }
  for(let j of [676,685,693,709])debris(c,f-j,j%2?708:555,560,'gold',12,36)
 }else if(f<773){
  bg(31)
  const a=s(726,759),b=s(754,772)
  show(3,519,187,1.28,{lean:.101-.193*a+.11*b,roll:12-24*a,yaw:.38+.27*a,tilt:.16-.28*a,down:.63-.99*a,spin:.36+.21*a,gaze:.8,blink:hit(736,2.7),tense:.61-.37*b,smile:.76*b,
   right:[292+122*a,316-217*a,-2.21,.7],left:[-244+267*a,351-95*a,-2.4,.42],front:true,
   prop({line},A,B){
    for(const s of [1,-1]){
     let v=63*sin(.193*f+s)
     const pts=[[B[0]+21,B[1]-28],[153,309+v,-178,192+129*s+v,-315,193+124*s-v],[-474,127+v,-614,240*s+v]]
     line('#9b4b1f',18,...pts);line(gold,13,...pts);line(white,1.6,...pts)
    }
   }})
  falling(c,f,'autumn',18)
 }else if(f<865){
  bg(32)
  const a=s(809,843),b=s(836,860)
  show(7,794,252-31*a,1.38,{mirror:true,lean:.062-.111*a+.061*b,tilt:.16-.35*b,spin:.34,yaw:.29+.31*a,wind:.29,smile:.33+.62*b,
   down:.42-.87*b,gaze:.8,blink:hit(836,2.4),left:[-105+88*a,278-81*a,-2.69,.2],
   right:[302+63*a,288-264*a,-2.84,.91],front:true,prop({at,line,l,p,e},A,B){
    at(B[0]+7,B[1]-24,.08-.15*a+.04*sin(.21*f),()=>{
     l('M0 106V-92','#4e6227',8)
     p('M-271 -79Q-39 -211 182 -105Q138 -61 71 -94Q-22 -49 -84 -82Q-153 -53 -271 -79Z','#7da842','#213d34',2.3)
     p('M-311 -77Q-82 -122 233 -106L74 -93L134 -96L44 -84L-6 -74L-17 -94L-94 -86Z','#38594a')
     l('M-247 -82Q-52 -139 158 -111M-77 -116L-126 -86M32 -117L77 -97','#d1ea76',2.8)
     e(-242,-68+(f%14)**2*.92,5,9,'#ccffff')
    },.83,.91)
   }})
  rain(c,f,.93)
 }else if(f<923){
  bg(33)
  const a=s(871,901),b=s(890,918)
  show(14,285,214,1.24,{lean:.041-.081*a+.042*b,yaw:.28+.34*a,spin:.35+.29*a,tilt:-.12+.2*b,wind:.36,down:.54-.78*a,blink:hit(901,3.2),gaze:.78,smile:.16+.48*b,
   right:[225+171*a,356-243*a,-1.85,.14],front:true,left:[-188,407-103*b,-2.37,.38]})
  for(let j=0;j<2;j++)at(905+j*146,404-j*35-172*a+16*sin(.22*f+j),.36*sin(f*.22+j),()=>{
   p('M-32 -77H35L29 26Q84 41 60 75Q47 95 -33 71Z',white,edge,3)
   l('M-32 -60H31M-32 -42H31','#663149',7)
   l('M-14 16Q-19 47 2 46','#d3a3a2',7)
  })
  halo(c,942,262,310,a*.78,'#55fcf6')
  debris(c,f-891,921,312,'water',31,67);rain(c,f,.61*(1-a))
 }else if(f<983){
  bg(34)
  const a=s(927,953),b=s(950,982)
  show(13,897,308,1.07,{mirror:true,lean:-.047+.09*a-.067*b,yaw:.27+.34*a,spin:.34+.28*a,tilt:.11-.21*a,gaze:.61,down:.72-.99*a,talk:.43*hit(955,4),smile:.35,blink:hit(938,2.6),wind:.17+.72*a,
   right:[317+141*a,258-157*a,-1.93,.1],front:true,left:[-42,293,-1.71,.38],prop({at,p,l},A,B,o,layer){
    at(A[0]+58,A[1]-42,-.06,()=>{
     p('M0 0L-127 -46L-105 60L1 98L110 64L130 -52Z','#5d2945',edge,3)
     p('M0 -13Q-44 -53 -112 -59L-127 -46L-46 -9L0 0L130 -52Q63 -62 0 -13Z',white,edge,2)
     l('M2 4L2 92M16 6L109 -34L97 55L16 78Z',gold,2.1)
     compass(layer,57,26,29,.14)
    },1.42)
   }})
  at(288,215,.034*f,()=>{
   e(0,0,134*a,134*a,null,gold,3);e(0,0,110*a,110*a,null,white,1.6)
   compass(c,0,0,113*a+.01,.1)
  })
  halo(c,288,215,459,a*.84,'#c46eff');falling(c,f,'ash',49)
 }else if(f<1201){
  bg(43)
  const a=s(1141,1177),b=s(1165,1196)
  show(4,311,210,1.34,{lean:.053-.096*a+.061*b,yaw:.65-.51*b,spin:.56-.39*b,tilt:.23-.42*a,down:.62-1.07*a,wind:.47,blink:hit(1175,2.4),gaze:.53-.9*b,smile:.27+.54*b,
   right:[251+77*a,237-99*a,-1.73,.36],front:true,left:[-117+169*a,331-154*a,-2.43,.29]})
  at(874,451-155*a,.91*a,()=>{
   for(let j=0;j<3;j++)e(0,0,144,1+123*abs(sin(j+f*.042)),null,gold,4,j*1.22)
   compass(c,0,0,104,f*.061);halo(c,0,0,309,.55)
  })
  falling(c,f,'sun',92)
  for(let j=0;j<6;j++)glint(c,781+j*89,91+68*sin(j*5),17,.54+.42*sin(.22*f+j))
 }else if(f<1402){
  bg(44)
  const a=s(1355,1382),b=s(1379,1401)
  show(9,938,210,1.33,{mirror:true,lean:.006+.057*a-.094*b,yaw:.65-.43*b,spin:.42,down:.61-.7*b,smile:.13+.81*b,tilt:.16-.31*b,gaze:.68,blink:hit(1381,2.1),
   left:[-128+114*a,354-117*a,-2.26,.32],right:[262+78*a,242-139*a,-1.8,.77],front:true})
  at(389,403,0,()=>{
   e(0,0,204,204,'#5a3748',edge,7);e(0,0,187,187,'#fff0c4',gold,10)
   for(let j=0;j<60;j++)at(0,0,j*PI/30,()=>l('M0 -169V'+(j%5?-157:-126),edge,j%5?2:6))
   for(const [r,len] of [[3.14+3.14*a,144],[5.2+.27*a,110]])at(0,0,r,()=>p('M0 23L-7 -34L0 -'+len+'L7 -34Z',edge))
   e(0,0,14,14,gold,edge)
  })
  debris(c,f-1382,401,238,'gold',19,35)
 }else if(f<1452){
  bg(51)
  const a=s(1405,1416),b=s(1436,1451)
  show(16,416,204,1.41,{lean:.042-.095*a+.106*b,yaw:.37+.28*a,spin:.45,down:.44-1.17*a+.98*b,smile:.83,tilt:.06-.26*a+.34*b,blink:hit(1446,2.2),gaze:.73,
   left:[-168+193*b,334-186*b,-2.61,.4],right:[322,183-66*a+59*b,-1.57,.53-.44*a+.56*b],front:true})
  const q=Math.max(0,Math.min(1,(f-1415)/29))
  at(946,368+48*b-286*4*q*(1-q),.4*f,()=>{
   e(0,0,39,39,gold,edge,2);compass(c,0,0,31,.24)
   glint(c,-21,-24,28,.8)
  },1,.12+.88*abs(cos(f*.32)))
 }else{
  bg(53)
  const a=s(1462,1478),b=hit(1492,7),w=s(1496,1513)
  show(10,655,211+85*b,1.62,{mirror:true,lean:.018+.161*b-.041*w,wind:.4,yaw:.51-.38*w,spin:.41-.16*w,down:.68*b,smile:.13+.74*w,tilt:.06+.18*b-.17*w,blink:b,tense:.4-.42*w,
   left:[-105-138*a,147+24*a,-2.76,.8],prop({at,p,l,e,blossom},A){
    at(A[0]-10,A[1]-27,.47-1.34*a,()=>{
     for(let j=-7;j<8;j++)at(0,0,j*(.155-.146*a),()=>{
      p('M0 0L-16 -152Q0 -157 16 -152Z',j%2?'#ce3142':'#90182b','#471429',1)
      l('M0 12V-109M-10 -135H10',gold,2)
      if(j%3===0)blossom(1,-119,9,6,white,gold)
     })
     e(0,0,8,7,gold,edge)
    })
   }})
  debris(c,f-1477,930,394,'gold',23,46);falling(c,f,'spring',21)
 }
}
module.exports={passage}
