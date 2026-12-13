'use strict'
const {brush,edge,white,rim,gold,mix,sw,peak,sat}=require('./studio.cjs')
const {actorPass}=require('./light.cjs')
const {halo,glint,falling,debris,speed,hash}=require('../effects.cjs')
const {PI,sin,cos,abs}=Math
// Bidang tangan untuk insert kamera dekat. Jempol depan melintas sesudah sentuhan.
function contact(c,f,calm=false){
 const a=calm?sw(f,1760,1804):sw(f,1045,1073)
 const b=calm?sw(f,1793,1843):sw(f,1048,1077)
 const lock=calm?sw(f,1836,1848):sw(f,1073,1082)
 const lift=calm?sw(f,1846,1864):sw(f,1078,1088)
 const t=calm?.085-.32*lift:-.74+.12*lock
 const x=614+44*lift,y=382-48*lift+5*sin(.16*f)
 actorPass(c,f,layer=>{
  const {at,p,l,shape,line,fill,e,grad}=brush(layer)
  const skin='#ffdbc2',shad='#d48d7d',light='#ffebdb',lo='#e9a6a0',linec='#69343b'
  function palm(front){
   at(-184-(1-a)*415+112*lock,46+(1-a)*93-17*lock,-.135+.21*(1-a)+.033*sin(f*.23),()=>{
    if(!front){
     p('M-940 172L-920 -21Q-494 -42 -307 -31Q-144 -19 -28 -44L-14 -29L-6 53Q-82 49 -136 88Q-418 118 -627 198Z',grad(0,-91,0,124,shad,skin,skin,shad),linec,2.4)
     p('M-661 78Q-205 88 18 16L32 49L-170 93Z',shad)
     p('M-805 -97L-310 -77Q-258 -37 -227 17L-238 56L-199 125L-641 180Z','#704438',edge,3)
     p('M-600 -33L-238 54L-503 31L-199 125L-538 166Z','#2c1e2e')
     p('M-351 -92L-279 -88L-211 125L-305 143Z','#9a5d42',edge,3)
     p('M-199 -28L-137 -34L-106 74L-166 91Z','#382432',edge,2.5)
     p('M-181 -23L-149 -25L-126 69L-147 78Z','#cc8252',edge,1.7)
     l('M-185 -21L-152 81 M-144 -27L-117 67',gold,3.8)
     p('M-51 -39 Q45 -73 112 -50L144 57Q99 78 14 62L-36 62',skin,linec,2)
     p('M-28 52L33 4L57 17L110 14L140 59L87 69L24 61Z',shad)
     for(let j=3;j>=0;j--){
      const k=sw(lock,.08*(3-j),.92+.02*(3-j))
      const length=[139,145,134,112][j]
      const curve=sw(a,.33,1)-.95*k
      at(98-7*j,-38+j*29,-.37+j*.18+(.28-.13*j)*(1-curve)-.52*k,()=>{
       const end=length*(.69+.31*curve)
       shape(skin,[-4,-16],[end*.55,-17],[end-8,-11],[end+21,-5,end+12,12,end-5,13],[end*.49,16],[1,16])
       fill(shad,[0,7],[end-3,3],[end+8,1,end+5,11,end-4,12],[end*.43,16],[0,15])
       line('#b67366',1.36,[end*.48,-6],[end*.48-2,1,end*.48,9])
       line(white,2,[22,-14],[end*.7,-13])
      })
     }
     p('M-9 31Q34 -32 106 -48 Q97 -3 128 24 L63 38Z',skin)
     l('M13 25Q58 21 81 -8M79 15L95 -15',shad,2.9)
    }else{
     at(9,34,.41-.3*a-.23*lock,()=>{
      p('M-20 18Q-3 -9 39 -26C67 -37 91 -46 121 -49Q150 -47 145 -35Q139 -23 108 -17Q77 -8 66 9Q28 38 -7 24',skin,linec,2)
      p('M-9 23Q43 11 57 -7L113 -19L84 0Q59 22 -9 23Z',shad)
      p('M106 -42Q133 -51 137 -39Q132 -30 109 -30Z','#ffd1c0','#a25b5e',1.2)
      l('M84 -37L87 -27',shad,1.3)
     })
    }
   })
  }
  at(x,y,t,()=>{
   palm(false)
   at(180+433*(1-b)-108*lock,-47-178*(1-b)+33*lock,-.115+.33*(1-b)+.025*sin(f*.26),()=>{
    p('M892 -126L423 -99L68 -45L-37 -55L-30 48Q282 31 568 79H870Z',grad(0,-40,12,46,light,light,lo),linec,2.65)
    p('M212 -71Q259 -173 449 -135L646 -206L796 -25L691 156L406 128L348 93Q265 144 184 69Z','#fff2e2',edge,2.8)
    p('M253 -46L513 -128L431 -73L553 -88L409 -49L310 8L328 31L626 20L451 68L593 122L364 77L333 87L217 66Z','#bfa5ac')
    p('M111 -75L224 -98Q215 0 249 89L132 102Z','#f7e2d5',edge,2.7)
    p('M136 44L241 11L248 87L134 97Z','#c29ea6')
    l('M131 -70L150 92M204 -91Q200 -9 230 85',white,3)
    for(let j of [1,2])e(176,48*j-45,13,15,grad(164,0,188,0,'#7b4736',gold,white,'#b77334'),edge,2)
    p('M66 -47Q-45 -63 -93 -51Q-132 -10 -125 53L-82 75Q-5 68 37 43L80 45',light,linec,2.22)
    p('M47 26L-114 59L-83 73L-38 67Z',lo)
    for(let j of [3,2,1,0]){
     const curl=sw(lock,.06*j,.78+.06*j)
     const len=[120,134,119,98][j],dy=30*j-37
     at(-84+6*j,dy,-.19*j+.18-.64*curl,()=>{
      const d=-len*(1-.31*curl),v=23*curl+12*sin(j*2)
      shape(light,[8,-16],[d*.57,-12],[d+7,v-12],[d-22,v-11,d-16,v+11,d+6,v+11],[d*.54,18],[15,16])
      fill(lo,[0,8],[d+1,v+5],[d-6,v+10],[d*.48,16],[4,14])
      line('#b07478',1.15,[d+4,v-8],[d+24,v-11,d+21,v+6],[d+1,v+5])
      line(lo,1.14,[d*.46,-7],[d*.48,7])
     })
    }
    p('M55 -40Q-15 -66 -86 -40Q-103 -6 -57 40L-3 46Z',light)
    l('M-78 -31L-15 -32M-65 -4L-27 -12M-53 19L-16 14',lo,1.35)
    at(27,-39,.26-.32*lock,()=>{
     p('M10 -4Q-36 -50 -88 -40L-125 -23Q-144 -5 -118 -4L-84 -14L-37 9',light,linec,2.07)
     p('M-121 -5L-83 -20L-55 -13L-81 -14Z',lo)
    })
   })
   palm(true)
  },1.05)
 })
 glint(c,613,369,116,calm?.62*peak(f,1847,6):.83*peak(f,1076,3))
 if(!calm)debris(c,f-1074,626,368,'gold',15,54)
 else falling(c,f,'sun',73)
}
// Pegangan pada gambar lebar memakai posisi kedua pergelangan sesudah proyeksi.
function clasp(c,[a,b],lift){
 const {at,p,l,grad,fill,line}=brush(c)
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
 const d=Math.hypot(b[1]-a[1],b[0]-a[0])
 const ink='#673740',pale='#ffdfca',amber='#efb89a'
 at((a[0]+b[0])/2,(a[1]+b[1])/2,angle,()=>{
  p('M-48 -12L-28 -14L11 -18Q25 -19 26 -10L19 13L8 21L-17 23L-32 15L-44 15Z',amber,ink,1.5)
  p('M-44 7L-19 13L-5 11L12 22L-17 24L-39 13Z','#cc8273')
  p('M46 -16L21 -17L6 -26L-13 -22L-26 -12Q-33 -5 -23 1L-13 4L5 11L17 18L33 15L46 14',grad(0,-26,1,12,pale,pale,'#db9480'),ink,1.27)
  at(2,-2,.07-.16*lift,()=>{
   p('M22 -19Q8 -26 -3 -23Q-15 -16 -23 -8Q-29 -2 -23 1Q-20 3 -16 0L-5 -7L7 -7',pale,ink,1.1)
   l('M-23 -6Q-22 -1 -18 0 M-4 -11L-1 -6','#c77772',1)
  })
  for(let j=0;j<4;j++)at(-13+7.9*j,14+3*sin(j),-.42-.04*j,()=>{
   const h=13+5*sin(j+.5)
   p('M-4 6L-4 -'+h+'q3 -7 8 -1L4 2Q2 9 -4 6',amber,ink,1.22)
   l('M-3 -4L3 -4 M-2 4L2 4','#c47c6e',1)
  })
  p('M28 -7Q23 -10 15 1L7 16Q5 23 13 23Q19 23 22 12L32 7',pale,ink,1.09)
  l('M9 15L15 18 M-23 8L-28 4 M-34 -8L-32 -2','#c87973',1)
 },d/68,1)
}
module.exports={contact,clasp}
