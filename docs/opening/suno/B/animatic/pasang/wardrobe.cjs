'use strict'
const {brush,edge,rim,white,gold,mix,sw}=require('./studio.cjs')
const {sin,cos,PI}=Math
const {collar}=require('./costume.cjs')
function locks(c,m,o){
 const {hair,dark,light,style,male,i}=m,{f,wind:w,yaw:t}=o
 const {shape,fill,line,p,at,l,e,grad}=brush(c)
 const base=grad(-56,-66,-17,200,hair,dark,dark,hair)
 if(!style){
  p('M-77 -43 C-112 -17 -69 18 -101 21 Q-88 27 -72 17 L-84 42 L-69 34 L-68 57 L-55 45 L-51 68 L-28 39 L-3 65 L17 -38Z',base,edge,1.35)
  l('M-88 8Q-69 1 -67 -31M-74 26L-59 17M-66 39L-55 29',light,1)
  return
 }
 p('M-77 -49Q-95 -11 -75 51Q-28 81 70 39L78 -30L45 -71Z',dark,edge,1)
 const pony=style===4,bob=style===3,curl=style===1
 if(!pony&&!bob&&!curl)shape(dark,[-74,-29],[-124,79,-119-w*185,113,-159-w*162,261-w*137],[-24-w*157,202,117-w*93,198,72,-34])
 if(!pony&&!bob&&!curl)for(let j=0;j<4;j++){
  const d=sin(.128*f+j*.54)
  const end=-85-w*125+11*j+25*d
  shape(base,[58-j*12,-18],[84,96,-13-w*135,121,end,313-w*113],[end+61,232-w*102,84,183,73,-49])
 }
 if(pony||style===5||curl){
  for(let s of pony?[-1]:[-1,1])at(s*78,-53+5*sin(.18*f),0,()=>{
   for(let j=0;j<9;j++){
    const r=j*PI*2/9
    at(sin(r)*26,cos(r)*30,-r,()=>{
     e(0,0,26,24,grad(-15,8,24,-12,dark,hair,light),dark,1)
     l('M17 -11 Q31 8 4 16Q-17 17 -12 0Q-9 -5 1 1',dark,2)
     l('M-16 -11Q-8 -25 13 -18',light,1)
    })
   }
  },curl?1:.75)
 }
 for(let j=0;j<11;j++){
  const s=j<5?1:-1,k=j<5?j:10-j
  if(pony&&s===1)continue
  const u=f*.145-j*.58,x=pony?-76-k*4:s*(74-k*10)-16*t
  const h=(i===1?59:i===9?78:bob?102:curl?92:385)+(bob?12:31)*sin(j*3.51)+cos(u)*(bob?6:17)
  const flow=(bob||curl?.24:1)*w*(.92+.17*sin(u))*(.51+.078*k)
  const y=h*(1-.48*flow)+22*sin(u-.37)
  const end=x+s*((bob?17:56)+8*sin(j))-flow*(bob?204:392)+sin(u-1.05)*(bob?11:38)
  const v=x+(end-x)*.7-25*cos(u)
  const curve=[[x,-51],[x+s*57,35,v-s*41,.32*y,v,.57*y],[v+s*51,.78*y,end+51*s,y,end,y]]
  shape(j%3?base:dark,...curve,[end+45*s,y-14,v+s*6,.78*y,v-28*s,.58*y],[v-77*s,.23*y,x+s*22,68,x-s*24,-38])
  fill(hair+'ce',[v-6*s,.54*y],[v+s*53,.78*y,end+43*s,y,end,y],[end+42*s,y-7,v+s*5,.75*y,v-6*s,.54*y])
  line(light+'bd',.97,[x+s*8,-12],[x+s*37,41,v-s*47,.33*y,v-4*s,.57*y],[v+s*19,.75*y,v+s*30,.68*y,end+s*12,y*.91])
  if(k===0||k===3)line(hair,1.31,[x,-34],[x+s*107,14,v-62*s,y*.42,v+27*s,y*.72],[v+41*s,y*.9,end+13*s,y+11,end-29*s,y+2])
 }
}
function travel(c,m,o){
 const {p,fill,line,shape,e,l,at,grad}=brush(c),{f,wind:w}=o
 const {shade,cloth}=m
 at(-123,184,-.18,()=>{
  p('M-53 3Q-105 23 -94 128L-103 258Q-109 292 -47 306H48L81 28Z','#382532',edge,2)
  p('M-92 123Q-47 141 -11 116L-11 232Q-55 251 -103 232Z','#5b3730',edge,2)
  p('M-107 137L-85 168L-25 173L-25 137Z','#88523b',edge,2)
  p('M-80 145L-56 151L-59 173L-83 170Z',null,gold,3)
  e(-39,4,64,63,'#9d6c4e',edge,2.1)
  e(-40,3,49,48,'#c18c69','#572e31',3)
  p('M-32 -7Q-49 -15 -45 4 C-31 34 4 5 -9 -15 C-29 -54 -87 -28 -76 11 Q-64 54 -22 51 Q-78 68 -84 8 Q-90 -48 -34 -36 C17 -34 20 27 -24 26 Q-58 25 -49 -6Q-48 -16 -32 -7Z',shade)
  l('M-95 1 Q-93 -42 -47 -54',rim,2.7)
 },.93)
 const y=149+37*sin(f*.146-1.6),x=-192-w*196
 for(let j of [0,1]){
  const h=y+46*j-73*w
  shape(j?'#35462e':'#465733',[-9,132],[-156,101,x+112,h+52*sin(.2*f),x-27*j,h],[x+15,h+27],[x-8,h+56],[-217+24*j,h+35,-104,183,7,177])
  line('#83905c',1.35,[-81,135],[x*.43,146,x*.73,h+42*sin(f*.2),x-8,h+12])
 }
}
function torso(c,m,o){
 const {p,l,e,fill,line,shape,at,grad,gem,blossom}=brush(c)
 const {male,cloth,shade,trim,i,skin,shadow}=m
 const {f,spin,wind}=o
 const base=grad(-134,176,112,252,shade,cloth,cloth,cloth,shade)
 const turn=spin*66, fc=turn*.66
 if(male){
  p('M-66 126L-148 156L-153 248L-129 370L-157 554L-82 585L128 538L114 364L163 230L141 161L72 125Z',base,edge,2.25)
  at(fc,0,0,()=>{
   p('M-83 185L70 152L62 505L-65 481Z','#e2be97',edge,1.7)
   p('M-62 310L-7 395L-33 341L37 399L-12 375L-55 411L-23 437L37 416L-19 462L38 475L-73 466Z','#a57a6b')
   p('M-2 176L25 218L23 304L7 309Z','#c79a75',edge,1.7)
   for(let j=0;j<3;j++)e(14,242+26*j,4.4,5.2,'#583137',edge)
   for(let s of [-1,1])at(0,0,0,()=>{
    p('M36 176L68 129Q118 115 156 169L124 296L110 379L146 541L100 567L51 525L46 357Z',base,edge,2)
    p('M64 201L127 169L105 234L63 243L94 260L50 375L35 226Z','#81513f',edge,1.7)
    p('M43 305L54 357L95 301L72 392L104 385L74 425L107 524L60 494L54 384Z',shade)
    p('M54 143L114 121L98 153L123 163L50 223Z',shade,edge,1.7)
    l('M57 344L62 465L90 532M62 244L113 202M81 461L121 438M80 467L120 448','#c07e55',1.47)
    for(let j=0;j<4;j++){
     e(53+j*3,317+48*j,5.7,6.9,'#9e613a',edge,1.37)
     e(51+j*3,314+48*j,2,2,white)
    }
   },s,1)
  },1-.24*spin,1)
 }else{
  p('M-52 119Q-133 129 -142 171L-123 264Q-122 309 -106 351 L-85 476Q-22 520 84 472 Q74 441 106 370Q136 311 129 261L138 164Q121 138 57 118Z',base,edge,1.81)
  fill(shade,[-119,244],[-72,325],[-96,269],[-56,321,59,325,110,290],[83,318],[95,312],[64,346],[-16,321,-73,362],[-21,389],[-77,371],[-47,451],[-79,453])
  for(let j=-4;j<=4;j++){
   const a=turn+j*21
   line(shade,1.45,[a,167],[a+j*6+spin*22,276,a+j*1.5,336],[fc+j*16,455])
   if(j%2===0)line('#ffffff20',1.29,[a-3,179],[a+j*8+spin*16,257,fc+j*17,398])
  }
  line('#ffffff42',2.3,[-108,149],[-87,184,fc-32,222,turn,228],[51+turn,201,112,153])
  for(let j=0;j<5;j++)at(turn-j*(turn-fc)*.25,231+j*49,0,()=>{
   e(0,0,6.8,8,grad(-4,-6,4,4,white,gold,'#95502a'),edge,1.2)
   e(-2,-3,2.4,2.4,white)
  })
 }
 // Pinggang menjadi titik tumpu lipatan saat bahu dan pinggul berlawanan arah.
 p('M-96 437 Q8 455 99 435L99 475Q-6 492 -98 475Z',male?'#41282b':'#171324',edge,2)
 l('M-93 442Q4 457 95 441','#ffffff45',1.75)
 at(fc,461,-spin*.07,()=>{
  p('M-16 -17H20Q24 -17 24 -12V10Q24 15 20 15H-16Z',null,'#623430',8)
  p('M-16 -17H20Q24 -17 24 -12V10Q24 15 20 15H-16Z',null,gold,4.6)
  l('M-19 -1H5',gold,3.65)
  for(let j=0;j<3;j++)e(-36-14*j,0,2.14,2.3,'#9a6847')
 })
 if(male){
  p('M-139 145L-102 143L99 444L75 465Z','#7a553e',edge,2)
  l('M-131 152L78 457M-112 147L93 444','#c39769',1.75)
  at(-49,239,-.54,()=>{
   p('M-21 -17H21V17H-21Z','#442933',gold,3)
   l('M-11 -8H10V7H-11Z','#cb985d',2.3)
  })
 }
 const neck=turn*.41
 at(neck,1,0,()=>{
  p('M-35 32L-36 102Q-43 124 -63 131L-6 187L67 132L41 117Q32 104 36 41',skin,edge,1.29)
  p('M-35 37L-36 104L-44 120L-3 146L-25 110L6 96L34 74L35 39Z',shadow)
  l('M-32 109Q-20 127 -16 139M29 126L15 147','#b0746b',1.05)
 })
 if(male){
  p('M-71 90Q-94 86 -117 101L-84 138L-93 158L-18 207L32 219L100 173L103 114L85 99Q-14 130 -71 90Z','#50613f',edge,1.7)
  p('M-110 101L-54 146L-73 134Q-38 174 35 166L-1 182L42 178L-21 185L44 210L89 161L76 170L98 117Q63 148 17 151L47 138Q-34 146 -110 101M-77 156L-60 179L-28 192Z','#202c28')
  l('M-88 100Q-17 136 79 106 M-83 132Q-7 180 77 133 M-24 187L40 204','#9da76c',1.7)
  return
 }
 const puff=[6,9,11,5,12].includes(i)
 if(!puff&&i!==8)return collar(c,m,o,fc)
 if(!puff){
  for(let s of [-1,1])at(fc,0,0,()=>{
   const hi=[2,3,4,7,8,10,14].includes(i)?trim:cloth
   p('M17 134Q75 82 146 150 Q171 192 197 235Q115 188 81 191L26 253L-2 211Z',hi,edge,2)
   p('M42 177L80 126L67 172L136 149L110 169L158 176L129 180L148 188L63 178L25 227Z',shade+'bf')
   l('M10 157Q93 78 154 183M37 216Q67 139 182 222',gold,2.6)
   for(let j=0;j<3;j++)blossom(65+j*17,142+j*3,8-j,5,white,gold)
  },s*(1-.2*spin),1)
 }else at(fc,0,0,()=>{
  for(let s of [-1,1])at(0,0,0,()=>{
   p('M0 157L34 91Q36 102 47 95L56 113L73 114L70 130L81 139L62 152L52 169L17 175Z',white,edge,1.26)
   p('M33 104L25 136L46 115L28 150L66 129L56 150L37 153L40 162L9 156Z','#cca99e')
   const y=226+sin(f*.21+s)*6
   shape(trim,[3,171],[48,134,67,152,91,170],[76,184],[98,y],[71,y-8,63,y+4],[50,y-7,32,y+2],[21,y-13,10,y-14],[15,182])
   fill(shade+'79',[4,165],[76,164],[26,168],[51,182],[36,181],[63,y+2],[28,197],[33,y-1],[20,199])
   line(shade+'9b',1.05,[9,166],[38,184,59,182,87,207])
   line('#ffffffd1',2.1,[29,159],[50,145,74,162])
  },s,1)
 })
 gem(fc,166,1.56,i===6?'#62b8d6':trim)
 collar(c,m,o,fc)
 if(i===6)at(fc,0,0,()=>{
  l('M-26 205Q-22 258 -7 312 M19 205Q30 263 13 320','#93b1cd8b',1)
  for(const s of [-1,1])at(0,0,0,()=>{
   p('M32 102L40 122L64 118L55 142L47 147L44 138L46 127L36 129Z','#d8bab2')
   l('M33 99L39 114L47 109L55 123L66 124L63 134M31 107L38 123L45 119L52 132',gold,1.4)
   l('M19 176Q49 147 76 171M53 162L64 174L58 180','#b690866c',1.5)
   l('M24 237Q35 292 29 325 M41 226L46 242','#cde9f659',1.32)
  },s,1)
  e(-5,154,2.7,2.8,white)
 })
 if(i===11||i===12)blossom(fc-21,161,16,6,trim,gold)
}
module.exports={locks,travel,torso}
