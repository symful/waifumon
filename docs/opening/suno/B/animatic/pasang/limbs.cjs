'use strict'
const {brush,edge,rim,white,gold,solve,project,sw,sat,mix}=require('./studio.cjs')
const {cos,sin,PI,abs,hypot,atan2}=Math
const U=211,L=194
function hand(c,m,x,y,r,grip=0,side=1,size=1,spread=.8,back=false){
 const {e,p,at,line,l,grad,shape,fill}=brush(c)
 const {skin,shadow,deep}=m
 at(x,y,r,()=>{
  const g=grad(0,-20,3,71,shadow,skin,skin,skin)
  if(grip>.73){
   p('M-17 -11L-20 4L-29 16L-29 45Q-27 53 -15 57L12 52L26 35L18 -8',g,deep,1.52)
   for(let j=3;j>=0;j--)at(-20+j*12,20-j*2,.22,()=>{
    p('M-5 0L-6 29Q-5 36 1 36Q8 35 7 29L6 7L4 -1',skin,deep,1.2)
    p('M-6 15L-4 31Q0 39 6 32L6 21L-2 24Z',shadow)
    l('M-4 21Q2 23 5 19',deep,.81)
   })
   p('M-15 -3Q-28 11 -32 23L-28 40Q-24 45 -19 41L-3 28Q2 20 -5 19L-20 24L-14 14',skin,deep,1.11)
   l('M-7 21L-14 26L-9 30',shadow,1.2)
   return
  }
  p('M-17 -12L-19 4Q-30 21 -24 40L-19 60L15 54Q26 40 21 28L17 -11',g,'#502834',1.35)
  fill(shadow,[-20,4],[-19,23],[-1,44],[-14,23])
  for(let j=3;j>=0;j--){
   const h=[45,51,46,35][j],bend=sw(grip,.04*j,.76+.074*j),d=(1.34-j)*.139*spread*(1-bend),x=-16+10.7*j
   at(x,48-2.4*j,d,()=>{
    let b=h*(1-.64*bend)
    const end=-bend*9+(j-1.5)*2*spread,join=end*.33
    const points=[[-6,-1],[-5,b*.28],[join-5,b*.49],[end-4,b-3],[end-4,b+4,end+4,b+4,end+4,b-3],[join+6,b*.48],[5,0]]
    fill(skin,...points)
    line('#703640',1,...points)
    fill(shadow,[-5,0],[-4,b*.35],[end-3,b-1],[join,b*.46])
    if(bend>.33){
     const reach=16*sw(bend,.33,.94)
     fill(shadow,[end-3,b],[end-3,b-reach],[end-2,b-reach-3,end+3,b-reach-2],[end+3,b-1])
     line(deep,.69,[end-3,b-reach+1],[end+1,b-reach-2,end+3,b-reach+1])
    }
    if(!back&&bend<.55)line(deep,.62,[end-2,b-6],[end-2,b-10,end+2,b-10,end+2,b-6])
    line('#b76e6b',.65,[join-2,b*.51],[join+2,b*.53])
   })
  }
  const k=grip
  const X=-49+51*k,Y=47+9*k
  fill(skin,[-16,3],[-30,10,-32,30,X, Y-9],[X-6,Y-2,X-2,Y+7,X+6,Y+2],[-15,37],[-3,38,-2,23])
  line('#703640',1.1,[-18,4],[-28,11,-33,29,X,Y-9],[X-6,Y-2,X-2,Y+7,X+6,Y+2],[-14+k*19,37+k*6])
  fill(shadow,[X+4,Y+2],[-9,29],[-20,42],[X+8,Y+3])
  line(shadow,1.16,[-9,14],[-1,20,-3,40])
  if(back)line(shadow,1,[8,14],[14,33,9,46])
 },side*size,size)
}
function frill(c,a,r,sy,base,lo){
 const {p,l,at}=brush(c)
 at(0,a,r,()=>{
  p('M-50 -21 Q-57 12 -75 50 Q-61 40 -43 58 Q-31 49 -11 60 Q4 51 17 64 Q31 47 45 54 Q65 39 73 50 C59 19 56 -2 48 -15',base,edge,1.45)
  p('M-50 -16Q-56 26 -71 46L-49 36L-42 56L-20 6L-24 50L-12 56L4 29L19 61L33 45L32 16L46 51L58 41L38 4L35 9L19 -11L-8 29L-16 0L-33 28L-37 -14Z',lo)
  l('M-49 22L-34 -10L-37 22M14 13L19 53M-43 42L-24 16M51 42L39 11','#fffdf8aa',2.1)
  l('M-43 58Q-31 36 -28 24M-11 60Q0 42 -3 31M44 52Q38 34 42 27','#815663',1)
 },1,sy)
}
function arm(c,m,o,s,pose){
 const {section,p,l,e,at,line,fill,grad,shape,blossom}=brush(c)
 const {i,skin,shadow,male,cloth,shade,trim}=m
 const puff=[5,6,7,9,11,12,13,14].includes(i), short=i===2
 const base=puff&&![5,12,13].includes(i)?'#fce9dc':cloth,lo=base===cloth?shade:'#c7a5ae'
 const {a,b,d,g,angle,spread}=pose

 section(a,b,h=>{
  at(0,0,0,()=>{
   const shape1='M-44 -6Q-40 -29 -14 -40 Q12 -50 35 -26Q56 0 51 58L38 104Q30 127 39 153L36 203C25 231 -15 232 -32 205L-41 132Q-46 92 -48 73Z'
   p(shape1,short?skin:base,edge,1.84)
   if(short){
    p('M-49 7Q-12 -68 49 3L55 65Q11 55 -58 65Z',trim,edge,2)
    p('M-40 64L-23 132 L5 62Z',shadow)
    l('M-40 88Q0 102 39 86',gold,6)
    p('M-51 7Q-14 -78 47 -15Q59 10 58 39L19 28L-59 46Z',trim,edge,1)
    p('M-51 8L11 7L-19 11L37 26L-41 38Z','#963123')
    l('M-53 36L31 19',gold,2)
   }else{
    p('M-43 12L-27 54L-15 81L-16 56L-4 99L29 65L-13 128L-29 140L5 131L-26 167L11 155L-35 202L-37 157L-43 111Z',lo)
    p('M35 80Q20 116 18 142L35 184L28 137Z',lo)
    l('M-41 1Q-31 -22 1 -26 Q7 -27 21 -25',rim,2.4)
    l('M-36 125L-5 111 M28 96L18 126L24 146M-30 170L11 152',lo,2.15)
    if(!short){
     p('M-42 27L-28 -16L-25 19L10 1L-23 42L-9 67L-39 55Z',lo)
     l('M-37 20Q-12 3 20 11 M5 43L26 21',lo,1.2)
    }
    if(puff&&![12,13,14].includes(i)){
     frill(c,49,.065*s,.98,base,lo)
     frill(c,18,-.04*s,1.09,base,lo)
    }else if(i===3||i===16){
     p('M-47 -7L-49 134L-8 99L-17 147L43 57L-2 82L-4 -13Z',trim,edge,1.35)
     l('M-44 2L-45 93M23 48L32 31',white,2)
    }else if([1,4,8,10,14].includes(i)){
     p('M-42 -16C-60 2 -55 46 -65 92Q-9 44 70 99L59 39Q45 -43 1 -44L-19 -40',i===10?cloth:trim,edge,1.57)
     p('M-48 -2L-26 11L-37 56L28 37L10 53L53 74L-57 71Z',lo+'8a')
     l('M-63 83Q-3 37 66 88M-60 75Q-3 29 66 80',gold,2.2)
     blossom(8,35,i===4?22:14,i===4?5:7,gold,shade)
    }else if(!male){
     p('M-52 40Q2 56 57 41L56 86Q2 97 -52 80Z',trim,edge,1.65)
     l('M-49 50Q0 66 52 50 M-49 73Q6 89 52 77',gold,2)
     blossom(4,65,13,5,gold,shade)
    }
   }
  },1,h/U)
 })
 section(b,d,h=>{
  at(0,0,0,()=>{
   p('M-33 0 Q-30 104 -19 167L-17 198L17 198Q19 144 32 96Q45 30 34 0Q31 -33 3 -34Q-29 -34 -33 0',skin,edge,1.45)
   p('M-31 -2L-24 117L-17 185L-14 103L-1 56L-17 66L-23 10L-8 -22L-24 -18Z',shadow)
   if(male){
    p('M-38 -22Q-21 -33 0 -19Q18 -35 41 -19Q54 -5 42 15L49 28L39 58L6 57L-37 68Q-54 49 -46 24Q-53 2 -38 -22Z','#80513d',edge,2)
    p('M-39 -14L-26 10L6 6L-32 30L-19 61L-40 62L-46 23Z M-12 -4L18 -15L37 3L26 -21Z M11 14L44 16L27 29L38 44L-23 52Z',lo)
    l('M-36 35Q5 16 40 30M-36 61L17 51','#b57049',1.95)
    p('M-23 147L21 149L19 170L-20 169Z','#301c2c',edge,1.87)
    p('M-11 147H6V166H-11Z',null,gold,2.3)
    l('M-26 93L-14 148','#fff4da',1.8)
   }else if(!short){
    p('M-33 -20Q-54 -6 -40 28C-41 61 -74 115 -32 152Q4 169 33 144Q65 119 44 67L38 15Q51 -19 32 -23',base,edge,1.68)
    p('M-39 -3Q-39 -21 -11 -17L7 -19L37 -8L36 9Q25 -3 7 5L-13 -3L3 10Q-14 1 -39 4',lo)
    l('M-16 -1L7 14L-2 7L16 11M30 -9L20 -6',lo,1.77)
    p('M-42 -2Q-35 24 -10 21L-30 46L-31 92L-8 54L-13 107L10 149L-21 130L-30 109L-24 140L-38 125L-40 66L-35 35L-46 16Z M18 109L41 49L32 111L17 150L1 147Z',lo)
    l('M-26 138Q-19 115 -22 86M-18 28L3 12M17 140Q15 121 25 106',lo,1.33)
    p('M-30 147Q-4 140 28 147L24 190L-23 190Z',base,edge,1.64)
    p('M-28 148L-17 146L-14 189L-22 189Z',lo)
    l('M-20 184L21 184',white,1.48)
    for(let j=0;j<2;j++)e(-13,155+j*20,4.7,5,gold,edge,1.06)
    if([4,8,10,12,13,14].includes(i)){
     l('M-30 132Q0 146 34 127M-25 185H24',gold,4.55)
     blossom(4,158,12,5,gold,trim)
    }
   }
  },1,h/L)
 })
 if(!(o.clasp&&s===1))hand(c,m,...d,angle,g,s,male?1:.92,spread,s<0)
}
function armPose(s,m,o){
 const {spin,step,stride=0}=o
 const depth=-s*128*spin, X=s*(m.male?152:135)*Math.sqrt(1-.92*spin*spin)
 const a=[X,174+s*(o.roll||0),depth]
 let b,d,g=.23,r=.02,spread=.7
 const input=s===1?o.right:o.left
 if(!input&&stride){
  const t=step*PI/8+(s<0?0:PI)+1.21
  const aa=(-.3+.95*sin(t))*stride,bb=(1.85+.78*sin(t-.28))*stride
  b=[a[0]+U*sin(aa),a[1]+U*cos(aa),depth]
  d=[b[0]+L*sin(bb),b[1]+L*cos(bb),depth]
  r=-bb-.11;g=.22+.73*stride
 }else{
  const [x,y,turn,close,z,air,reach]=input||[X+s*27,564,.02,.27,depth+42,.4]
  const pole=reach||[s*(.71-.68*sw(Math.abs(x-X),113,287)),1.05+sw(174-y,0,179),-1.38]
  const t=solve(a,[x,y,z??depth+134],U,L,pole)
  b=t[1];d=t[2];r=turn??atan2(b[0]-d[0],d[1]-b[1]);g=close??.37;spread=air??.64
 }
 return {a:project(a),b:project(b),d:project(d),g,angle:r,spread,world:[a,b,d]}
}
function stepFoot(phase,s,st=1,stance=77,fall=0){
 const t=((phase+(s===1?0:8))%16+16)%16
 const neutral=[s*stance+fall*(s>0?123:-161),1263-fall*(s>0?266:64),fall*(s>0?-.44:.93)]
 let x,y,r
 if(t<5){
  r=-.17+.17*sw(t,0,1)+.48*sw(t,3,5)
  const u=r<0?-34:101
  x=176-71*t+u*(1-cos(r))+50*sin(r)
  y=1313-u*sin(r)-50*cos(r)
 }else{
  const u=(t-5)/11,v=1-u
  x=-144*v**3-3*418*u*v*v+3*419*u*u*v+167*u**3
  y=mix(1222,1258,u)-(257+90*cos(PI*u))*sin(PI*u)
  r=.48+1.09*sin(u*PI)-.65*sw(u,.33,1)
 }
 return [x,y,r].map((v,j)=>mix(neutral[j],v,st))
}
function leg(c,m,o,s,hip){
 const {p,l,e,at,section,grad}=brush(c)
 const {male,skin,shadow}=m,{step,stride=0,stance}=o
 const [x,y,r]=stepFoot(step,s,stride,stance,o.fall)
 const pelvis=[s*(57-46*stride),hip,s*-42]
 const target=[x,y,pelvis[2]]
 const [a,b,d]=solve(pelvis,target,367,358,[1,0,s*.23])
 const cloth=male?'#42313a':'#292439', shade=male?'#211827':'#141126'
 section(a,b,h=>at(0,0,0,()=>{
  p('M-61 -33 Q-75 33 -49 218Q-43 251 -37 345 Q-28 401 13 394Q44 393 40 347L62 95 Q81 -21 39 -49Z',male?cloth:skin,edge,2.4)
  p('M-60 3Q-55 202 -28 356L2 344L-19 305L-19 207L-12 227L-4 177L49 98 L26 34Z',male?shade:shadow)
  if(male){
   p('M-47 48L36 39L27 163L-34 170Z','#48303a',edge,1.91)
   p('M-50 46L38 37L36 85L-49 94Z','#5d4041',edge,2)
   l('M-42 57L34 48M-27 219L-32 273L-11 306','#8e6553',2.3)
   e(-10,71,4,5,gold)
   p('M-24 298L27 339L36 363L12 357L34 374L5 374L-23 345L21 352Z',shade)
   l('M29 307L36 335 M-27 315L-15 324','#b78d76',1.64)
  }
  if(!male){
   p('M-36 308L-4 344L17 367L-27 352Z',shadow)
   l('M28 317L34 351L28 362','#faefe4',1.8)
  }
 },1,h/367))
 section(b,d,h=>at(0,0,0,()=>{
  p('M-35 -9C-32 47 -55 63 -39 138Q-21 226 -28 338L-23 365H31Q17 317 30 184Q42 73 36 0Q22 -8 15 -6Q-1 -17 -35 -9',cloth,edge,2.5)
  p('M-35 -9Q-33 15 -39 48Q-49 94 -33 153L-25 218L-1 109L-12 55L20 6L-3 19Z',shade)
  l('M-33 17L19 2M-25 39L1 24M15 138L26 48',shade,4)
  p('M-39 206L34 190L29 331L37 369L-33 373L-31 268Z','#653836',edge,2)
  p('M-39 214L35 197L38 227L-42 242Z M-34 304L30 290L35 317L-35 329Z','#2f1c2b',edge,2)
  p('M-27 243L-8 239L-25 301L-33 294Z','#392031')
  l('M-35 206L34 193 M-20 304L-16 325L4 319L2 298Z M-9 261L14 271M-9 278L12 289',gold,2.9)
 },1,h/358))
 at(x,y,r,()=>{
  p('M-30 -26L23 -34Q33 4 83 13Q102 17 105 34L99 50H-32Q-43 32 -30 -26Z','#744033',edge,2.7)
  p('M-35 28L4 34Q22 44 103 31L99 50H28L13 45L7 50H-34Z','#231927',edge,2.4)
  l('M-23 -17L-22 18L-31 23 M30 -15L4 -10M39 -4L13 6M50 5L29 16M76 19L92 22','#d69857',3.2)
 })
}
module.exports={armPose,arm,leg,hand,stepFoot}
