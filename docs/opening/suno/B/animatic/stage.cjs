'use strict'
const {sat,smooth,mix,hash,local,wash,dot,halo,glint,birds,falling,rain,debris,speed,ribbon,beam}=require('./effects.cjs')
const {note,logo,compass}=require('./letters.cjs')
const {abs,cos,sin,exp,PI,floor}=Math
function burst(f,a,w=7){return exp(-((f-a)**2)/(w*w))}
function swipe(c,f,a,color,diagonal=1){
 if(abs(f-a)>5)return
 const k=(f-a+5)/10
 local(c,()=>{
  c.translate(-620+2400*k,0);c.fillStyle=color
  c.beginPath();c.moveTo(0,-5);c.lineTo(320,-5);c.lineTo(320+diagonal*230,725);c.lineTo(diagonal*230,725);c.fill()
  c.globalAlpha=.42;c.translate(340,0);c.fill()
 })
}
function sprint(c,art,f,begin,end,index){
 const t=(f-begin)/(end-begin)
 const cel=121+floor((f-1201)*9/17)%9
 const tick=(f-1201)*2*PI/17
 const type=['spring','summer','autumn','snow'][index]
 c.drawImage(art[141+index],-380*t,-140,1660,934)
 speed(c,f,.38)
 local(c,()=>{
  const x=(f-1201)/91
  const scale=1.04+.08*x
  c.translate(-32-117*x,14+7*sin(tick*2+.55))
  c.drawImage(art[cel],0,0,1280*scale,720*scale)
 })
 falling(c,f,type,index===3?143:48)
 for(let i=0;i<3;i++){
  const x=1410-((f-1201)*92+700*i)%2140
  if(x>1420||x<-200)continue
  local(c,()=>{
   c.globalAlpha=.41;c.fillStyle='#37262a'
   c.translate(x,685);c.rotate(-.12)
   c.fillRect(-24,-125,48,200)
  })
 }
 if(index===1)halo(c,320+t*930,0,460,.51)
 if(index===3)wash(c,'#a2ddff',.1)
}
function composite(c,art,current,end,f){
 const [a,cel,z0=1,z1=1,ax=.5,ay=.5,dx=0,dy=0]=current
 const t=(f-a)/(end-a)
 const u=.58*t+.42*smooth(t)
 const of=(m,n)=>f>=m&&f<n
 const at=(p,q)=>sat((f-p)/(q-p))
 const flashes=(list,len)=>Math.max(...list.map(m=>burst(f,m,len)))
 const running=of(1201,1292)
 if(running)sprint(c,art,f,a,end,cel-74)
 else {
  let s=mix(z0,z1,u),ang=0,x=ax,y=ay
  let shift=dx*(u-.5),lift=dy*(u-.5)
  if(of(170,218))s=1+.085*at(170,218)
  if(of(621,655))s=1+.046*at(621,655)
  if(of(664,723)){
   const k=flashes([676,685,693,702],2.2)
   lift+=.018*k*sin(2*f);s+=.055*k
  }
  if(of(983,1050)||of(1084,1117)){
   const k=flashes([983,997,1084,1088],4)
   ang=.024*sin(.72*f)*k;lift+=cos(f*1.6)*.014*k;s+=.02+.046*k
  }
  if(of(1050,1084)){s=1+.06*at(1050,1073);if(of(1073,1075))s=1.06}
  if(of(1463,1514))s=1+.18*burst(f,1476,7)
  if(of(1539,1603)){ang=.032*sin((f-1539)/8);s+=.078}
  if(of(1628,1661))s+=.07
  if(of(1888,1924)){s=1+.051*at(1888,1924);x=.49;y=.4}
  if(of(1924,1954)){s=1+.036*at(1924,1954);x=.58;y=.2}
  if(of(1954,2046)){
   const k=flashes([1979,1988,2005,2021],3)
   s+=k*.085
   if(f>=2005){ang=f<2021?-.07+.13*u:.12-.19*u;s+=.23}
  }
  if(of(2046,2067)){ang=-.11+.11*smooth(t);s+=.18*(1-t)}
  local(c,()=>{
   c.translate(640,360);c.rotate(ang);c.translate(-640,-360)
   const px=Math.max(1-s,Math.min(0,(1-s)*x+shift))
   const py=Math.max(1-s,Math.min(0,(1-s)*y+lift))
   c.drawImage(art[cel],px*1280,py*720,1280*s,720*s)
   if(cel===145)note(c,f)
  })
 }
 // Kebocoran cahaya dan objek dekat lensa bergerak terpisah dari kamera.
 if(f<66){
  if(f<36){
   wash(c,'#0a1631',.32*(1-t))
   wash(c,'#06142a',1-smooth(f/9))
   glint(c,731,419,71,burst(f,24,5))
   for(let i=0;i<13;i++){
    let x=hash(i+5)*1280,y=hash(i+37)*710+f*f*.055
    if(x<827&&x>448)continue
    local(c,()=>{c.globalAlpha=.5;c.translate(x,y);c.scale(.77,1.3);dot(c,0,0,7,'#2646688a');dot(c,2,3,2.6,'#fff5ce')})
   }
  }else if(f<52){
   glint(c,1165,204,88,burst(f,44,4))
   birds(c,125+f*5,143-f*.5,.52,f,3)
  }else{
   halo(c,920,280,320,.45*t)
  }
 }
 if(of(66,117)){
  halo(c,203,196,365,.5*burst(f,71,4))
  glint(c,336,191,42,burst(f,75,3))
  if(f<91)birds(c,-120+11*(f-66),508-2*(f-66),.49,f,2)
  else halo(c,228,55,420,.35)
 }
 if(of(117,158)){
  halo(c,1203-(f-117)*4,254,475,.5)
  glint(c,660,205,18,burst(f,135,6))
 }
 if(of(158,218)){
  falling(c,f,'sun',47)
  halo(c,1080,110,400,.38*at(158,190))
 }
 if(of(218,268)){
  halo(c,cel===31?895:280,468,374,.72+.18*sin(f*.29))
  if(f>257)birds(c,1020-(f-257)*89,214+(f-257)*21,(f-253)*1.96,f,1,true)
 }
 if(of(268,331)){
  halo(c,1105,12,382,.5)
  if(f>=297)glint(c,570,423,26,burst(f,308,5))
 }
 if(of(331,411)){
  ribbon(c,f,flashes([354,361,384,403],6),'#ae1d34',4)
  if(f>=361)falling(c,f,'spring',22)
  if(f<350)glint(c,237,158,35,burst(f,338,4))
 }
 if(of(411,524))falling(c,f,'sun',35)
 if(of(524,664)){
  falling(c,f,'spring',33)
  halo(c,63+sin(f*.03)*156,59,479,.37+.16*sin(f*.084))
  if(of(605,621))birds(c,174+7*(f-605),112,.51,f,4)
  if(cel===49)glint(c,800,252,44,.81)
 }
 if(of(664,723)){
  for(const hit of [676,685,693,702])debris(c,f-hit,545,531,'gold',15,42)
  debris(c,f-704,756,565,'water',12,50)
  halo(c,565,511,301,.33*flashes([676,685,693,702],2))
 }
 if(of(723,806)){
  speed(c,f,.23+.30*burst(f,764,6))
  if(f<773)ribbon(c,f,.89*burst(f,766,6),'#ffce45',15)
  if(f>=793)rain(c,f,at(793,806))
 }
 if(of(806,923)){
  if(f<865)rain(c,f,1-.8*at(843,865))
  if(of(841,865))glint(c,684,235,96,burst(f,855,5),'#adf0ff')
  if(of(865,913)){
   const s=burst(f,879,5)+burst(f,902,5)
   const x=f<895?798:1066
   halo(c,x,357,220,s,'#5bbfff')
   glint(c,x,357,72,s,'#5bbfff')
   for(let i=0;i<16;i++){
    const ang=i*PI/8+f*.18
    glint(c,x+sin(ang)*126,366+cos(ang)*114,10,s*hash(i+19),'#80defe')
   }
  }
 }
 if(of(923,983)){
  falling(c,f,'ash',43)
  halo(c,cel===58?183:975,418,250,.36+.15*sin(f*.42))
  if(cel===59)glint(c,936,316,78,burst(f,969,6))
 }
 if(of(983,1138)){
  debris(c,f-983,631,509,'rock',34)
  if(f<1084)falling(c,f,'snow',51,.54)
  if(f<1050)speed(c,f,.65*burst(f,997,8),true)
  if(f>=1050&&f<=1084){
   glint(c,636,345,83,burst(f,1066,4),'#a8eaff')
   wash(c,'#121431',.43*burst(f,1074,.83))
  }
  debris(c,f-1075,661,360,'gold',20,63)
  debris(c,f-1084,490,545,'rock',20)
  if(f>=1084){speed(c,f,.79*burst(f,1086,7),true);halo(c,672,78,592,.34+.47*burst(f,1084,6))}
  if(f>=1103&&f<1117)glint(c,469,238,32,burst(f,1111,4))
 }
 if(of(1138,1201)){
  const stars=cel===61?[[233,75],[308,120]]:cel===62?[[480,402],[657,232]]:[[738,118],[840,79]]
  stars.forEach(([x,y],i)=>glint(c,x,y,35+sin(i+f*.25)*16,.88))
  falling(c,f,'sun',64)
 }
 if(of(1292,1350)){
  speed(c,f,.21)
  falling(c,f,'spring',26)
  halo(c,1171,60,558,.56*at(1303,1334))
 }
 if(of(1350,1463)){
  falling(c,f,'sun',36)
  if(f>=1376&&f<1402)glint(c,650,520,47,burst(f,1397,5))
  if(f>=1402&&f<1427)glint(c,479,467,60,burst(f,1418,5))
  if(f>=1427&&f<1452){
   const v=at(1427,1452)
   local(c,()=>{
    c.translate(285+398*v,214-118*sin(PI*v)+149*v)
    c.rotate(-.54+3*v);c.scale(1,abs(cos(PI*3*v))*.94+.06)
    const r=22+185*v**2
    dot(c,0,0,r,'#78422e');dot(c,0,0,r*.94,'#f5bb63');dot(c,0,0,r*.83,'#9c562b')
    compass(c,0,0,r*.7,v*3)
   })
  }
 }
 if(of(1463,1539)){
  glint(c,599,376,63,burst(f,1476,2))
  wash(c,'#251b30',.33*burst(f,1475,.77))
  debris(c,f-1485,552,490,'gold',23)
  falling(c,f,'ash',37)
 }
 if(of(1539,1603)){
  if(f>=1578){
   const t=smooth(at(1578,1603)),q=smooth(at(1578,1590))
   local(c,()=>{
    c.globalAlpha=sat((1-t)*1.6)*.64
    c.globalCompositeOperation='multiply'
    for(const sign of [-1,1]){
     c.beginPath();c.moveTo(640+sign*865,920)
     c.lineTo(640+sign*(295-295*q),325-40*q)
     c.lineTo(640+sign*(369-311*q),310-40*q)
     c.lineTo(640+sign*1450,812)
     c.closePath();c.fillStyle='#251533';c.fill()
    }
    if(f>=1583){c.globalAlpha=sat((1-t)*3)*.78*smooth(at(1583,1589));birds(c,640,365-t*390,7*t+3,f,1,true)}
   })
  }
 }
 if(of(1603,1760)){
  if(of(1628,1661)){wash(c,'#366aa8',.19);falling(c,f,'snow',68)}
  else falling(c,f,'ash',38,.78)
  if(of(1685,1703))glint(c,822,284,14,burst(f,1697,3))
  if(of(1711,1735))speed(c,f,.56*burst(f,1712,6),true)
 }
 if(of(1760,1883)){
  const lift=burst(f,1837,7)
  halo(c,720,223,520,.28+.17*lift)
  if(f>=1837)glint(c,669,425,44,lift*.92)
  if(f>=1862)falling(c,f,'sun',24)
 }
 if(of(1883,1954)){
  halo(c,1026,211,387,.42)
  if(f>=1927)falling(c,f,'sun',45)
 }
 if(of(1954,2046)){
  speed(c,f,.18+.61*flashes([1979,1988,2005,2021],4),true)
  debris(c,f-1979,272,569,'water',24,81)
  debris(c,f-1988,963,216,'gold',22,105)
  if(f>=2005)beam(c,f,at(2005,2045),.84)
  if(f>=2021)debris(c,f-2021,643,343,'gold',33,170)
 }
 if(of(2046,2084)){
  halo(c,690,342,768,.85*burst(f,2046,5))
  if(f>=2067)glint(c,962,112,106,burst(f,2076,4))
 }
 if(f>=2084){
  birds(c,67+(f-2084)*3,357+cos(f*.05)*26,.49,f,3)
  for(let i=0;i<23;i++)glint(c,hash(i+18)*1240,623+hash(i+41)*94,hash(i+174)*16,sat(sin(f*.17+i*4))*.59)
  logo(c,f)
 }
 const lens=c.createRadialGradient(640,319,350,640,319,800)
 lens.addColorStop(0,'#180f2400');lens.addColorStop(1,'#16132d46')
 c.fillStyle=lens;c.fillRect(0,0,1280,720)
 for(const edge of [36,158,361,524,664,865,983,1084,1138,1201,1292,1402,1485,1628,1661,1883,1954,2021,2046,2084]){
  if(abs(f-edge)<=6)wash(c,'#fff4d9',burst(f,edge,2.5)*([1084,1485,1954,2046].includes(edge)?.73:.33))
 }
 swipe(c,f,218,'#ffefcd',-1)
 swipe(c,f,331,'#f6d693')
 swipe(c,f,605,'#f6d693',-1)
 swipe(c,f,773,'#ffc548')
 swipe(c,f,1514,'#a32038')
}
module.exports={composite}
