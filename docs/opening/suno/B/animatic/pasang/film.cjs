'use strict'
const {brush,palettes,edge,gold,rim,white,mix,sat,peak,sw,tween}=require('./studio.cjs')
const {actor}=require('./cast.cjs')
const {hand}=require('./limbs.cjs')
const {actorPass,scenery,grade}=require('./light.cjs')
const {passage}=require('./portraits.cjs')
const {contact}=require('./contact.cjs')
const {bridge,arena}=require('./sprint.cjs')
const {halo,glint,falling,hash,debris,birds,rain,speed,wash}=require('../effects.cjs')
const {vessel,bell,parchment}=require('../ayame/objects.cjs')
const {compass,note}=require('../ayame/letters.cjs')
const {cos,sin,PI,abs}=Math
const cuts=[0,42,66,117,158,218,268,331,361,411,470,524,549,563,571,605,664,723,773,806,865,923,983,1017,1050,1084,1138,1201,1226,1251,1276,1292,1350,1402,1452,1514,1557,1578,1603,1628,1661,1686,1711,1735,1760,1854,1883,1924,1954,1974,1994,2008,2023,2046,2084]
function draw(c,images,f){
 const {p,l,e,at,grad,shape,fill,line,blossom}=brush(c)
 const s=(a,b)=>sw(f,a,b),hit=(a,b)=>peak(f,a,b)
 const bg=n=>scenery(c,images,f,n)
 const cast=(id,x,y,k,o)=>actorPass(c,f,a=>actor(a,id,f,x,y,k,o))
 if(f<42){
  bg(11);vessel(c,f);birds(c,1211-f*19,177-1.9*f,1.42,f,5)
  halo(c,250,128,736,.42)
  wash(c,'#07081b',.8*(1-s(0,18)))
 }else if(f<66){
  bg(13)
  at(17,-11,0,()=>bell(c,f),1.58)
  const bend=20*sin(f*.17)-41*s(52,66)
  for(const [col,k] of [['#46212a',17],['#edbc73',9]])line(col,k,[627,336],[627+bend,474,624+bend,760])
  birds(c,1209-(f-42)*27,329,.81,f,3);falling(c,f,'sun',57)
 }else if(f<117){
  bg(13)
  bell(c,f)
  const a=s(67,86)-s(91,114)*.68,b=s(89,116)
  let anchor
  cast(6,924,225+36*a,1.19,{mirror:true,lean:.014+.106*a,tilt:-.21+.32*a,wind:.33+.35*b,yaw:.69-.51*b,
   spin:.53-.42*s(96,117),down:-.73+.82*a,gaze:.68-1.4*s(87,98),smile:.07+.76*b,blink:hit(89,2.34),
   right:[335-32*a,86+200*a,-1.93,.91],left:[-163+262*a,391-125*a,-2.61,.54],front:true,
   prop(A,B){
    anchor=[B[0]+29,B[1]-13]
   }})
  // Posisi ujung tali berada dalam transformasi aktor, termasuk rotasi tubuh.
  const r=.014+.106*a,ax=anchor[0]+sin(f*.085+6)*2.35,ay=anchor[1]-585
  const x=924-1.19*(ax*cos(r)-ay*sin(r)),y=225+36*a+1.19*(585+ax*sin(r)+ay*cos(r))
  const knot=386-245*sin(.29*sin((f-69)*.236)*s(66,82))
  for(const [col,k] of [['#46212a',12],['#edbc73',6]]){
   line(col,k,[knot,217],[knot-27,230,x-4,y-37,x,y-9])
   line(col,k,[x+2,y+8],[x+43*sin(f*.18),611,x-27,829])
  }
  halo(c,392,218,445,.46*hit(87,7));falling(c,f,'sun',49)
 }else if(f<158||f>=1883&&f<1924){
  bg(12)
  const end=f>1800,t=f-(end?1883:117),a=sw(t,6,25),b=sw(t,14,38)
  cast(15,446+24*b,328-28*a,2.05,{lean:.062*b,yaw:.11+.55*a,spin:.21+.32*b,tilt:.13-.26*a+.12*b,
   gaze:-.65+1.33*sw(t,2,9),down:.63-.92*a,blink:peak(t,11,2.1),smile:end?.11+.66*a:.04+.56*b,
   talk:end?tween(t,0,.02,5,.6,10,.11,14,.57,17,.12,22,.34,25,.09,30,.67,36,.02):.24*peak(t,19,5),
   right:[235+24*b,252-188*b,-2.87,.35*(1-b),177,.99],front:true})
  falling(c,f,'sun',52)
 }else if(f<331||f>=361&&f<470||f>=664&&f<773||f>=806&&f<983||f>=1138&&f<1201||f>=1350&&f<1514){
  passage(c,f,bg)
 }else if(f<361){
  bg(21)
  let a=s(331,361)
  parchment(c,f,616,427-92*a,-.3+.37*a,4.37)
  compass(c,207,562,101,1.41*a)
  at(1155-148*a,716-165*a,2.38,()=>{
   p('M-50 -409L-35 0H34L57 -409Z','#f6c7ae',edge,2)
   hand(c,palettes[15],0,0,0,.48*(1-a),1,2.3)
  })
 }else if(f<524){
  bg(145);note(c,f)
  compass(c,1071,572,96,.25*s(469,521))
  at(-120+235*s(470,510),327+19*sin(.13*f),-1.46,()=>{
   p('M-81 -436L-43 17L43 19L68 -429Z','#ffdfc6',edge,4)
   p('M-106 -389L-68 -76L70 -76L92 -369Z','#613c38',edge,4)
   l('M-57 -47H57',gold,11)
   hand(c,palettes[15],0,0,0,.18+.15*s(487,517),1,2.69,.38,true)
  })
  falling(c,f,'spring',18)
 }else if(f<571){
  bg(24)
  if(f>=549&&f<563)require('./sprint.cjs').tracking(c,f)
  else bridge(c,f)
 }else if(f<605){
  bg(14)
  const a=s(571,597)
  cast(6,356+125*a,281,1.83,{stride:1,step:f*.94,yaw:.98-.94*a,spin:.834-.38*s(577,604),tilt:-.14,blink:hit(584,2.4),
   gaze:.51-1.47*s(571,580),smile:.96,talk:.23+.31*sin(f*.36)**2,wind:.91})
  speed(c,f,.16);falling(c,f,'spring',22)
 }else if(f<664||f>=1924&&f<1954){
  const end=f>1900,t=f-(end?1924:605),a=sw(t,0,end?11:23),b=sw(t,9,25),w=.28*sin(t*.39)
  bg(end?13:23)
  cast(6,end?538:611,end?284:229,end?1.88:1.33,{mirror:true,yaw:.69-.55*a,spin:.58-.46*b,wind:.43+.22*b,
   tilt:.15-.31*b,down:-.17*b,gaze:.62-.78*sw(t,1,7),smile:.24+.67*a,
   blink:peak(t,end?19:42,3.15),talk:end?tween(t,0,.01,3,.54,8,.11,12,.64,16,.03,19,.57,24,.2,28,0):.34*peak(t,26,9),
   left:[-175-82*a+69*w*a,348-368*a,-(3.09+w)*a,.32*(1-a),147,1.13],
   right:[172-161*b,379-176*b,-2.83,.47],front:true})
  falling(c,f,'spring',31)
 }else if(f<806){
  bg(24);bridge(c,f);rain(c,f,s(786,806))
 }else if(f<1017){
  bg(41)
  const t=Math.max(0,(f-989)/28),a=s(987,1017),b=s(989,1009)
  // Retakan bermula di bawah sepatu. Pecahan bergulir dahulu sebelum jatuh bebas.
  for(let j=2;j>=0;j--){
   const dt=Math.max(0,f-988-j*2)
   at(671+j*39-(5-j)*dt,390+dt*dt*1.52,dt*(j-1.43)*.095,()=>{
    p('M-32 -3L33 -4L31 13L16 38L2 59L-25 25Z','#114064','#052f52',1.44)
    p('M-31 -3L19 -9L34 -4L27 6L-25 7Z','#a5dbed')
    p('M-20 7L17 7L8 29L-3 17L1 46Z','#3379a1')
    l('M-31 1L7 -3L27 0','#e8f4df',2.25)
   })
  }
  cast(15,700-201*a,88+819*t*t,.226,{legs:true,stance:93,fall:b,lean:.08-.5*b,tilt:-.32*b,spin:.77-.31*b,yaw:.72+.18*b,
   wind:.64,tense:-.67,smile:-.36,talk:.58*b,front:true,left:[-224-206*b,328-273*b,1.75,.07],right:[251+53*b,326-422*b,-2.61,.08]})
  debris(c,f-987,687,390,'rock',36,62);speed(c,f,.24*a,true)
 }else if(f<1050){
  bg(42)
  let a=s(1019,1048)
  cast(6,921+29*a,225-137*a,1.07,{mirror:true,lean:.11+.47*a,tilt:.01+.48*a,yaw:.26+.41*a,spin:.27+.27*a,smile:-.47,
   down:.81,gaze:.72,talk:tween(f,1017,.02,1029,.87,1033,.53,1041,.86,1049,.37),tense:-.65,wind:.41+.4*a,blink:hit(1022,2),
   left:[-139+255*a,323+53*a,-.62,.69*(1-a)],right:[175+244*a,243-98*a,-.73-.83*a,.49-.47*a,134+68*a,1.22],front:true})
 }else if(f<1084||f>=1628&&f<1661){
  bg(42)
  const t=f>1600?f-578:f
  contact(c,t)
  speed(c,t,.37*peak(t,1076,6),true)
 }else if(f<1138){
  bg(41)
  rescue(c,f)
  falling(c,f,'sun',57)
 }else if(f<1292){
  bg(141+Math.min(3,Math.floor((f-1201)/25)));bridge(c,f)
 }else if(f<1350){
  bg(24);bridge(c,f,true)
 }else if(f<1557){
  bg(52)
  const t=f-1514
  // Dua jalur lari dengan kedalaman berbeda. Kecepatan dihitung dari langkah.
  for(const j of [-1,1]){
   const k=j>0?.448:.375, v=k*71*.946
   const x=640-j*v*(t-21)+(j<0?-13:21)
   const phase=.946*t+(j<0?8.12:4.68)
   const y=j>0?691:609
   e(x,y,132,11,'#160d26a9')
   actorPass(c,f,layer=>{
    actor(layer,j<0?15:6,f,x,y-k*1313,k,{legs:true,stride:1,yaw:.92-.46*hit(1533+j*3,5.5),
     step:phase,mirror:j>0,wind:.88,tilt:-.18*hit(1535,7),spin:.869})
   },true)
  }
  halo(c,636,298,577,.15+.27*hit(1535,4))
 }else if(f<1578){
  const v=s(1557,1578)
  c.fillStyle='#fff9e9';c.fillRect(0,0,1280,720)
  actorPass(c,f,a=>{
   for(let j=0;j<6;j++){
    let d=j%2?1:-1
    actor(a,[1,8,2,9,4,3][j],f,660+d*(126+j*117+v*687),118+(j%3)*53,.46+j*.09,{legs:true,stride:.68,step:f*.66+2*j,mirror:d<0,wind:.48,spin:.85,yaw:.95})
   }
  },true)
  cast(6,650,223,1.21,{yaw:.9-.74*v,tilt:.12-.16*v,blink:hit(1565,2),spin:.59-.41*v,down:.43-.5*v,gaze:-.71+.92*s(1558,1567),wind:.63,smile:.68})
 }else if(f<1603){
  bg(146)
  let a=s(1578,1598)
  c.save()
  c.globalAlpha=.68
  actorPass(c,f,layer=>{
   for(const j of [-1,1]){
    actor(layer,j<0?15:6,f,640+j*(235-18*a),458-103*a,.53,{
     mirror:j>0,wind:.47,yaw:.87-.23*a,lean:-.04+.15*a,spin:.72,tilt:-.21+.09*a,front:true,
     right:[203+134*a,329-161*a,-.88-.72*a,.7-.47*a],
     left:[-159-61*a,427+21*a,.63,.43]})
   }
  },true)
  c.restore()
  birds(c,618,492-336*a,1.81,f,1,true)
 }else if(f<1628||f>=1711&&f<1735){
  bg(53)
  const late=f>1700,a=late?s(1711,1733):s(1603,1628)
  parchment(c,f,626+62*sin(.28*f),late?122+266*a:-63+400*a,late?.83-.68*a:f*.151,1.57)
  if(late)at(344+149*a,808-226*a,3.61,()=>{
   p('M-81 -348L-46 6L46 4L81 -348Z','#ffdfc6',edge,4)
   hand(c,palettes[15],0,0,0,.46*a,1,2.69)
  })
  falling(c,f,'ash',36)
 }else if(f<1711){
  const first=f<1686,t=f-(first?1661:1686),a=sw(t,4,21)
  bg(53)
  cast(first?15:6,first?474:802,309,2.95,{mirror:!first,yaw:.65-.48*a,spin:.56-.32*sw(t,9,25),tilt:.15-.27*a,down:.66-.79*a,
   blink:peak(t,9,2.13),gaze:-.68+1.28*sw(t,0,6),smile:-.17+1.04*a,wind:.31+.28*a})
  halo(c,112,353,716,.62)
 }else if(f<1760){
  const a=s(1735,1759),v=s(1741,1758)
  bg(53)
  cast(15,325,246,1.18,{lean:.01+.125*v,tilt:.16-.28*a,spin:.16+.44*v,yaw:.32+.44*a,
   blink:hit(1741,2.1),smile:.02+.84*v,wind:.62,down:.31-.54*a,gaze:.75,
   left:[-144+140*a,365-144*a,-2.35,.46],
   right:[263+198*v,398-219*v,-.44-1.24*v,.65-.64*v,144,1.24],front:true})
  halo(c,944,272,617,.64)
  falling(c,f,'sun',37)
 }else if(f<1854){
  bg(53);wash(c,'#33112b',.23);contact(c,f,true)
 }else if(f<1883){
  bg(53)
  for(let j of [-1,1]){
   const t=f-(j>0?1858:1852),a=sw(t,1,21),b=sw(t,14,24)
   cast(j<0?15:6,640+j*(399-95*a),315+34*a,1.94,{mirror:j>0,yaw:.88+.08*a,spin:.77,wind:.51-.25*a,
    tilt:.15-.27*a+.11*b,lean:.015+.057*a,gaze:.79,down:.39-.6*a,blink:peak(t,8,2.75),smile:.23+.67*a,talk:.29*b,
    right:[164,362,-1.59,.82]})
  }
  falling(c,f,'sun',45)
  halo(c,660,325,548,.79-.37*s(1858,1883))
 }else if(f<2046){
  if(f>=1994&&f<2008)require('./surge.cjs').split(c,f)
  else if(f>=2008&&f<2023)require('./surge.cjs').cross(c,f)
  else {bg(54);arena(c,f)}
 }else if(f<2084){
  bg(148);birds(c,162+(f-2046)*16,166,1.1,f,5,true)
  halo(c,1007,319,559,.67*hit(2066,7));wash(c,white,.77*(1-s(2046,2056)))
 }else{
  c.drawImage(images.title,0,0,1280,720)
  title(c,f)
 }
 grade(c,f)
}
function rescue(c,f){
 const a=sw(f,1084,1118),b=sw(f,1110,1137)
 const x=639+42*a,y=486-141*a
 actorPass(c,f,layer=>{
  const grip=[]
  for(let s of [-1,1]){
   const boy=s<0,X=x+s*(393+36*b),Y=boy?412-217*a:139+37*a+39*b,k=.981
   const spin=.61-.13*b
   const depth=-(128*spin)
   const dx=(abs(x-X)-34)/k-2.35*sin(f*.085+(boy?15:6))
   actor(layer,boy?15:6,f,X,Y,k,{mirror:!boy,legs:true,clasp:true,
    prop(left,right){
     const u=layer.getTransform(),r=1280/layer.canvas.width
     grip.push([r*(u.a*right[0]+u.c*right[1]+u.e),r*(u.b*right[0]+u.d*right[1]+u.f)])
    },yaw:.62+.07*a,spin,tilt:(boy?-.31:.25)*(1-a)+.12*b,wind:.47+.21*a,down:(boy?-.88:.84)*(1-a),
    tense:.49-.51*b,smile:-.4+.97*b,gaze:.73,blink:peak(f,boy?1122:1128,2.3),
    right:[dx*(1-depth/3700),(y-Y)/k*(1-depth/3700),-1.57,.91,depth],front:true,
    left:boy?[-156,384+121*a,.3,.48]:[-212-114*a,407-166*a,1.21,.39]})
  }
  require('./contact.cjs').clasp(layer,grip,a)
 })
 halo(c,x,y,356,.47*(1-a),'#9dfbff');debris(c,f-1084,628,448,'gold',31,47)
}
function title(c,f){
 const {at,p,l,e,grad,blossom}=brush(c)
 const a=sw(f,2084,2095)
 at(644,328,0,()=>{
  c.globalAlpha=a;c.textAlign='center';c.font='bold italic 96px Georgia'
  c.strokeStyle='#06132f';c.lineWidth=8;c.strokeText('WaifuMon',0,10)
  c.fillStyle=grad(0,-69,0,10,'#f1fbff','#ffffff','#ffe29c');c.fillText('WaifuMon',0,10)
  c.font='bold 22px Georgia';c.fillStyle=white;c.fillText('R I V A L   K A L D E R A',0,63)
  l('M-173 27H-15M15 27H173',gold,1.64)
  compass(c,0,27,15,a*.84)
  glint(c,-184,-62,18,.74*peak(f,2103,6))
 })
 halo(c,815,552,242,.18+.13*cos(f*.15))
 falling(c,f,'sun',71,.87);falling(c,f,'spring',12,.72)
}
module.exports={draw,cuts}
