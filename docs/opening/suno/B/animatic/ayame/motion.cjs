'use strict'
const {pen,people,ink,ivory,gold,mix,sat,sw,peak}=require('./ink.cjs')
const {head,back}=require('./face.cjs')
const {cos,sin,PI,hypot,atan2,sqrt,abs}=Math
// Titik siku atau lutut pada perpotongan dua lingkaran.
function chain(a,b,A,B,dir){
 const dx=b[0]-a[0],dy=b[1]-a[1],r=Math.max(.01,hypot(dx,dy))
 const k=(r*r+A*A-B*B)/(2*r), h=sqrt(Math.max(0,A*A-k*k))*dir
 return [a[0]+(dx*k-dy*h)/r,a[1]+(dy*k+dx*h)/r]
}
function segment(c,a,b,fn){
 const x=b[0]-a[0],y=b[1]-a[1]
 pen(c).at(...a,atan2(-x,y),()=>fn(hypot(x,y)))
}
// Ujung jari memiliki fase menutup sendiri, telapak dapat diputar atau dibalik.
function hand(c,id,x,y,r,grip=0,side=1,k=1,noThumb=false){
 const {p,e,l,at,grad}=pen(c),{skin,shadow,deep}=people[id]
 at(x,y,r,()=>{
  const g=grad(0,-10,0,27,shadow,skin,skin)
  p('M-10 -6Q-11 2 -15 13L-12 30Q0 35 14 27L10 -4',g,'#592d37',1.26)
  for(let j=3;j>=0;j--){
   const bend=sat(grip*1.28-j*.08), len=[24,27,24,19][j]
   at(-10+j*7,25-j*.8,(1.62-j)*.145*(1-bend),()=>{
    const h=len*(1-.54*bend)
    p('M-3.8 -2L-3.4 '+(h-4)+'Q-2 '+(h+5)+' 3.4 '+(h-1)+'L3.4 0',skin,deep,.89)
    p('M-3.2 1L-3 '+(h-4)+'L0 '+(h-1)+'Z',shadow)
    if(bend>.06)at(0,h-2,bend*2.9,()=>{
     p('M-3 0L-3 9Q1 15 4 9L4 1',shadow,deep,.86)
     l('M-1 8L2 9',skin,1.5)
    },1,bend)
   })
  }
  if(!noThumb)p('M-10 1Q-13 7 -21 13 L'+(-30+24*grip)+' '+(24+grip*4)+' Q'+(-29+24*grip)+' '+(30+grip*3)+' '+(-23+24*grip)+' '+(26+grip*3)+'L-8 18Q-3 17 -4 11',skin,deep,.95)
  l('M-8 8Q-1 11 -1 19 M8 9L10 16',shadow,1.1)
 },k*side,k)
}
function foot(f,s){
 const phase=((f+(s<0?8:0))%16+16)%16
 if(phase<5){
  const roll=-.17+.17*sw(phase,0,1)+.3*sw(phase,3,5)
  const pivot=roll<0?-22:65
  return [113-phase*46+pivot*(1-cos(roll))+36*sin(roll),771-pivot*sin(roll)-36*cos(roll),roll]
 }
 const u=(phase-5)/11
 // Ankle follows a cubic return. Its horizontal velocity matches stance at both ends.
 const x=-103.46*(1-u)**3-3*286*u*(1-u)**2+3*276*u*u*(1-u)+106.59*u**3
 return [x,mix(717.4,731.8,u)-(151+63*cos(u*PI))*sin(u*PI),.3+1.14*sin(PI*u)-.47*sw(u,.39,1)]
}
function leg(c,m,s,o,H){
 const {p,l,e,at,grad}=pen(c)
 const {run,step}=o,mc=m.i===15
 const settle=o.settle||0
 const a=[H[0]+s*(run?10:32),H[1]],rest=[s*59+(o.stance||0)*s,735,0]
 const b=run?foot(step,s).map((v,i)=>mix(v,rest[i],settle)):rest
 const k=chain(a,b,214,211,-1)
 const col=mc?'#594248':'#34314b',shade=mc?'#372833':'#1b182d'
 const thigh=mc?col:m.skin
 segment(c,a,k,d=>{
  at(0,0,0,()=>{
   p('M-39 -8C-41 72 -26 189 -24 214 Q-10 245 26 218 L33 127 Q44 81 33 0Z',thigh,ink,2.2)
   p('M-38 6L-22 209L3 214L-10 202L-19 42L37 99L32 -3Z',mc?shade:m.shadow)
   if(mc)l('M-7 29L6 173L-3 198M-15 195L20 185L0 202',shade,2.7)
  },1,d/214)
 })
 segment(c,k,b,d=>{
  at(0,0,0,()=>{
   p('M-24 -4 Q-34 38 -16 160 L-17 211L17 211L26 24Q30 -10 19 -15',col,ink,2)
   p('M-23 1L-19 76 L-3 158 L-1 34 L15 24 L-1 22Z',shade)
   p('M-30 134 L24 124L20 159L14 216L-21 220L-20 158Z','#744135',ink,2)
   p('M-27 149L22 139L22 158L-24 168Z','#472735',ink,1.6)
   l('M-25 139L25 129M-12 173L10 185M-14 188L4 200',gold,2)
  },1,d/211)
 })
 at(...b,()=>{
  p('M-18 -20 L16 -22 Q19 3 52 11 Q73 22 63 35L-22 35Q-28 21 -18 -20Z','#834c3a',ink,2)
  p('M-23 19Q33 32 66 24L65 36L-24 36Z','#332433',ink,2)
  l('M13 -10L1 -2M20 1L10 10M30 8L24 15 M45 17L55 20','#f3bc76',2.4)
 })
}
function costume(c,m,f,o){
 const {p,l,e,at,grad,blossom}=pen(c)
 const {i,cloth,shade,skin,shadow,trim}=m,mc=i===15
 const g=grad(-75,120,70,185,shade,cloth,cloth,shade,cloth)
 if(mc){
  p('M-69 101 Q-113 51 -45 76L57 92L102 111L78 254L102 340L-82 369L-93 256Z',shade,ink,2.25)
  p('M-55 115L60 113L56 310Q8 330 -59 308Z','#f5dcbd',ink,1.6)
  p('M-42 136L5 254L-34 209L1 281L-38 267L-20 307L-56 293Z','#bea092')
  l('M11 146L10 217M30 147L28 214L12 217M26 297L52 278','#845449',1.6)
  for(let s of [-1,1])at(0,0,0,()=>{
   p('M27 107L74 100L98 120L75 247L91 353L45 370L27 218Z',g,ink,2)
   p('M20 132L59 100L71 151L47 148L62 171L34 252Z','#995840',ink,1.75)
   l('M34 226L49 331L73 352M53 289L80 278M55 294L78 287','#d89160',1.4)
   for(let j=0;j<4;j++)e(35+j*4,211+j*40,3.4,4.5,gold,ink)
  },s,1)
  p('M-86 110L-62 99L77 299L59 317Z','#9a7050',ink,2)
  l('M-77 111L63 306','#f6c99a',2.45)
  p('M-61 145L-34 127L-22 146L-47 165Z',null,gold,5)
 }else{
  p('M-51 103L-82 118Q-67 159 -73 182 Q-77 215 -56 260 L-51 301 L48 305 Q60 245 73 206Q80 181 68 154L82 121L42 100Z',g,ink,1.85)
  p('M-67 153 Q-69 201 -32 210 L-43 194Q-8 238 55 207L35 233L59 221L48 285L35 239Q-14 231 -45 254L-37 263L-53 275L-59 238Z',shade)
  for(let j=-2;j<3;j++)l('M'+j*21+' 141q'+j*6+' 50 0 89l'+(-j*4)+' 61',shade,1.24)
  l('M-51 109Q-6 169 39 110 L49 119 Q14 193 -59 116Z',trim,1.9)
  for(let j=0;j<4;j++)e(4,179+j*31,4,5,gold,ink,1)
  if([4,7,8,10,14,16,2,1].includes(i))for(let s of [-1,1])at(0,0,0,()=>{
   p('M12 112Q85 74 105 123L141 185Q80 165 39 148Z',trim,ink,1.9)
   l('M29 130Q60 151 127 172M46 137Q75 153 112 146',gold,2.2)
   blossom(77,126,10,5,gold,shade)
  },s,1)
 }
 p('M-59 283Q0 293 57 283L60 307Q0 315 -59 305Z','#312337',ink,1.95)
 p('M-4 289H23V307H-4Z',null,gold,3.35)
 l('M22 297H13',gold,2.1)
 for(let j=0;j<3;j++)e(-18-13*j,296,1.95,1.95,gold)
 p('M-24 49L-26 92L-42 109L8 148L41 107L24 90L25 49',skin,ink,1.45)
 p('M-24 58L-25 91L8 117L22 81L24 57Z',shadow)
 if(mc){
  p('M-65 79Q4 94 67 97L53 144L33 157L-39 142L-74 100Z','#536536',ink,2)
  p('M-71 84Q-20 119 54 103Q32 134 -2 121L25 137Q-42 129 -71 84M-43 126Q23 158 53 131L42 155L26 163Z','#313e31')
  l('M-66 82Q-5 113 53 100M-63 101Q-10 136 30 132','#afbd6c',2.4)
 }else{
  const frill=[6,9,11,12,5].includes(i)
  if(frill)for(let s of [-1,1])at(2,0,0,()=>{
   p('M0 124L25 85Q29 94 36 90L40 98L53 102L44 117L49 128L7 137Z',ivory,ink,1.35)
   p('M36 96L7 125L35 109L27 115L38 111L39 119L9 132Z','#d5a9a8')
   p('M0 130Q43 103 53 129L46 140L59 150L41 156L50 184Q36 175 27 189L8 179L3 156Z',trim,ink,1.45)
   p('M5 132L46 128L19 134L39 148L15 141L34 177L18 161L23 182Z',shade+'75')
  },s,1)
  e(2,131,13,16,gold,ink,1.4)
  e(2,130,9,12,grad(1,118,7,140,'#294770','#6ec5ce',ivory),shade,1.1)
  e(-1,126,3,3,'white')
 }
}
function arm(c,m,s,A,B,r,grip,dir){
 const {p,l,e,at,grad}=pen(c)
 const {skin,shadow,i,cloth,shade}=m
 const puff=[5,6,9,11,14].includes(i),mc=i===15
 const base=puff?i===5?'#ed8467':'#fff0dd':cloth,lo=puff?i===5?'#bc4747':'#d6acb1':shade
 const E=chain(A,B,125,119,dir||1)
 if(!dir){
  // Proyeksikan lengkungan siku ke sisi tubuh saat lengan menyilang ke depan dada.
  const dx=B[0]-A[0], dy=B[1]-A[1], h=Math.sqrt(Math.max(0,122**2-(dx*dx+dy*dy)/4))
  const q=sw(dy,7,140)*(1-sw(Math.abs(dx),67,170))
  const a=1-2*sw(dx,-49,49)
  E[0]=(A[0]+B[0])*.5+h*mix(a*dy/Math.max(1,hypot(dx,dy)),s,q)
  E[1]=(A[1]+B[1])*.5+h*mix(Math.min(1,(Math.abs(dx)+24)/Math.max(1,hypot(dx,dy))),.33,q)
 }
 segment(c,A,E,d=>at(0,0,0,()=>{
  p('M-30 3 Q-29 -33 11 -26Q38 -22 32 36L27 85Q39 114 20 144L-23 144Q-38 122 -27 100Z',base,ink,1.8)
  p('M-29 7Q-22 89 14 100L-11 99L5 114L-23 107L-11 135L-28 118Z',lo)
  l('M24 82L5 92M20 112L-8 122M-9 -15Q6 -27 20 -8',lo,1.7)
  if(puff&&i!==14)for(let j of [1,0])at(0,j*23,0,()=>{
   p('M-28 0Q-34 22 -43 49Q-31 46 -25 55Q-13 48 1 58 Q14 50 27 57 Q31 49 42 51Q28 9 29 0',base,ink,1.45)
   p('M-28 7L-41 48L-18 32L-23 51L-1 21L-7 52L7 49L17 28L27 55L34 51L18 11L11 24L-3 4L-20 32Z',lo)
  })
 },1,Math.max(.48,d/125)))
 segment(c,E,B,d=>at(0,0,0,()=>{
  p('M-19 0L-10 123L11 123L21 0',skin,ink,1.6)
  p('M-17 1L-11 110L-7 34L13 23L18 2Z',shadow)
  if(mc){
   p('M-28 -10Q0 -20 27 -10L28 23L-28 25Z','#99614b',ink,1.8)
   l('M-26 17L8 5L-3 14L25 16',shade,2)
  }else{
   p('M-26 -11Q-36 6 -23 29C-20 49 -52 73 -18 97L-14 115H16L21 94Q45 83 25 42L24 -3',base,ink,1.6)
   p('M-27 -1L-24 21Q-23 52 -28 62 L-6 43L-11 66L0 37L-8 16L4 1L-13 9ZM-30 75L-17 96L-5 94L-22 83L-10 71L-24 76L-18 55Z',lo)
   p('M-19 91Q0 87 20 92L16 116L-15 116Z',base,ink,1.4)
   for(let j=0;j<2;j++)e(-11,97+j*10,2.5,2.5,gold,ink,.8)
  }
 },1,Math.max(.46,d/119)))
 hand(c,i,...B,r,grip,s)
}
function actor(c,id,f,x,y,scale,o={}){
 const {p,l,e,at,grad}=pen(c),m=people[id],mc=id===15
 const {run=false,step=f,mirror=false,wind=run?1:.14,lean=run?.255:0,turn=run?.73:.18,tilt=0}=o
 const cyc=step*PI/8, drive=run?1-(o.settle||0):0
 const bob=mix(2.7*sin(f*.09+id),14*sin(2*cyc)-3*cos(2*cyc),drive)
 const H=[0,345+bob],sway=mix(2.4*cos(f*.077),sin(cyc)*8,drive)
 const yaw=mix(1-.25*abs(turn),.66+.065*sin(cyc+.62),drive),hx=turn*10+sway*.62
 at(x,y,0,()=>{
  if(o.legs||run)for(let s of [1,-1])leg(c,m,s,{run,step,stance:o.stance,settle:o.settle},H)
  at(...H,lean+drive*.023*sin(cyc*2-.9),()=>{
   c.translate(sway,-345)
   const opts={...o,turn,wind}
   const heada=tilt-lean*.45+(run?.04*cos(2*cyc-.4):.016*sin(f*.14))
   const hy=run?cos(cyc*2)*5:sin(f*.1)*1.6
   at(hx,hy,heada,()=>back(c,id,f,wind,turn))
   if(mc){
    let h=sin(f*.21)*23+42*wind
    p('M-38 86 C-119 123 -130 '+(182-h)+' -239 '+(165-h)+'L-209 '+(184-h)+'L-243 '+(200-h)+' Q-154 '+(217-h)+' -40 132Z','#637f47',ink,1.8)
    l('M-55 105Q-137 '+(177-h)+' -209 '+(183-h),'#303f32',5)
   }
   const armAt=s=>{
    const reach=s>0?o.right:o.left
    const X=s*74*yaw
    let [u,v,r,g,d]=reach||[X+s*21,353,0,.31]
    if(run&&!reach){
     const a=cyc+(s<0?0:PI)+.65
     const upper=.91*sin(a)-.32,fore=1.64+.71*sin(a-.34)
     u=X+125*sin(upper)+118*sin(fore)
     v=125+125*cos(upper)+118*cos(fore)
     r=-fore-.1;g=.92;d=1
    }
    const len=hypot(u-X,v-125)
    if(len>243){u=X+(u-X)*243/len;v=125+(v-125)*243/len}
    arm(c,m,s,[X,125],[u,v],r||0,g||0,d)
   }
   if(!o.front)armAt(1)
   at(0,0,0,()=>{
    if(!mc){
     const h=26*sin(.26*f)+drive*22*sin(cyc*2-1),flow=wind*84
     const bottom=425+(id===6?17:0)+h*.17
     const d='M-51 279Q-70 342 '+(-117-flow)+' '+(bottom-32*wind+h*.5)+' Q'+(-46-flow)+' '+(bottom+34)+' '+(109-flow*.08)+' '+bottom+'L51 280Z'
     p(d,grad(-109-flow,320,91,393,m.shade,m.cloth,m.shade,m.cloth),ink,1.9)
     for(let j=-3;j<=3;j++){
      const k=j*26-flow*(.55-j*.11)
      p('M'+j*13+' 306Q'+(k*.7)+' 386 '+(k-12)+' '+(bottom-13)+'L'+(k+8)+' '+(bottom-8)+'Z',m.shade)
     }
     l('M'+(-107-flow)+' '+(bottom-37*wind+h*.5-6)+' Q'+(-46-flow)+' '+(bottom+17)+' '+(103-flow*.08)+' '+(bottom-13),m.trim,2)
    }
    costume(c,m,f,opts)
   },yaw,1)
   if(o.front)armAt(1)
   at(hx,hy,heada,()=>head(c,id,f,opts))
   armAt(-1)
   if(o.prop)o.prop(c,f)
  })
 },mirror?-scale:scale,scale)
}
module.exports={actor,foot,chain,hand}
