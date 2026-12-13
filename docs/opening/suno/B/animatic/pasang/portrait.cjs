'use strict'
const {brush,edge,gold,rim,white,sw,sat,mix}=require('./studio.cjs')
const {sin,cos,PI,abs}=Math
function iris(c,m,o,side,x,y,q){
 const {at,fill,line,e,clip,p,l,grad,path}=brush(c)
 const {yaw:t,gaze=0,down=0,blink=0,tense=0,smile=0}=o
 const {male,deep,shadow,eye,dark}=m
 if(q<.035)return
 const volume=[1,.81,1,.81,.85,1.06,.93,1.04,.91,.97,.76,.97,1.04,.8,.72,.78,.89][m.i]
 const slant=[0,.06,-.03,-.105,-.03,.067,-.04,.069,-.065,.05,-.108,.065,-.06,-.085,.04,-.095,-.08][m.i]
 const h=sat(1-blink), a=h*(male?.78:.89)*volume*(1-.24*abs(tense))
 at(x,y,side*slant,()=>{
  const b=(male?1:-2)+4.5*tense+(1-h)*.4
  fill(dark,[-19,-16+b],[-7,-20+2*b,3,-26-b,22,-23-b],[5,-24-b,-10,-15+b,-18,-14+b])
  if(male)line(dark,1.05,[-17,-16+b],[3,-23-b,15,-23-b])
  const outer=2-a*11+4*(1-h)*smile
  const bend=(1-h)*(-7*smile+1.1)
  const upper=[[-18,3],[-12,2-9*a+bend,-5,3-17*a+bend,7,3-15*a+bend],[16,-13*a+bend,19,outer]]
  const orbit=path(...upper,[16,16*a+1,2,13*a+3],[-11,14*a+3,-18,3])
  if(h>.025){
   clip(orbit,()=>{
    p(orbit,grad(0,-8,0,9,'#aa8fa6','#fffaf1','#fffaf7'))
    const u=side*(gaze*6+t*3)+.6,v=down*4.7
    const shade=m.i===12&&side<0?'#4b47bb':eye
    at(u,v,0,()=>{
     e(0,0,9.55,13.38,grad(0,-9,0,15,'#130f23','#201831',shade,shade,'#ffddac'),edge,1.05)
     e(.3,-1,4.25,8.2,grad(0,1,0,9,'#100b1c',dark,shade))
     fill('#fff4e47f',[-7,5],[-2,12,4,9],[1,13,-7,12,-7,5])
     for(let i=0;i<5;i++)at(0,0,(i-2)*.29,()=>l('M0 8.5L.5 11.5',white+'c1',.58))
     e(-side*4.2,-4.3,3.45,2.35,'white',null,0,side*-.28)
     e(side*5,5.8,1.42,1.42,white)
     e(-side*1.2,-1.9,.76,.8,white)
    },1,male?.72:.91)
    fill('#30172b54',...upper,[24,-5],[9,-4,-3,-4,-18,4])
   })
   line(deep,.79,[1,3+13*a],[12,4+13*a,17,6*a])
   line(edge,.75,[9,1+11*a],[14,1+10*a,17,7*a])
  }
  line(deep,.66,[-15,1-7*a],[-1,-21*a-4,14,-15*a-4])
  fill(edge,...upper,[25,outer-5],[22,outer-.3],[25,outer-1],[18,outer+5],[12,outer+2,1,outer-5*a+bend,-8,1-7*a+bend],[-15,2-2*a,-18,4])
  line(edge,male?.92:1.1,...upper)
  if(!male)for(let j=0;j<3;j++)line(edge,.84,[11+3*j,outer-2+j*.7],[15+3*j,outer-3.6+j],[17+3*j,outer-5+j])
 },side*q*(.89+.11*volume),1)
}
function face(c,m,o){
 const {p,l,e,at,grad,clip,path,line,fill,shape}=brush(c)
 const {male,skin,shadow,deep,dark,hair}=m
 const {yaw:t,down=0,smile=.15,talk=0,lit=1}=o
 const prof=sw(t,.45,.97),chin=57*t, jaw=(male?81:[5,7,9,12].includes(m.i)?76:80)+talk*2.4, cheek=68+4*t
 const nose=75*t, tip=23+down*4
 const sideX=69-2*prof
 const d=path([-76,-34],[-73,8,-69,35,-48+10*t,45-7*t],[-28+22*t,63,chin-14,jaw-4,chin-4,jaw-1],[chin,jaw+1,chin+4,jaw-1],
 [mix(37,66,t),mix(63,76,t),mix(59,63,t),mix(49,64,t),mix(65,68,t),mix(32,52,t)],
 [mix(69,68,t),mix(22,48,t),mix(69,70,t),mix(19,46,t)],[69+2*prof,mix(14,43,t),69,mix(12,40,t)],
 [69-2*prof,mix(10,37,t),sideX,mix(8,tip+6,t)],[sideX+7*prof,mix(4,tip+3,t),sideX+11*prof,mix(1,tip+1,t)],
 [sideX+11*prof,mix(-3,tip,t),sideX+3*prof,mix(-5,tip-9,t),sideX-4*prof,mix(-7,5,t)],
 [sideX-8*prof,-2,sideX+2,-11,sideX+3,-19],[76,-50,43,-94,-1,-92],[-45,-87,-79,-66,-76,-34])
 p(d,grad(40,-30,5,75,shadow,skin,skin,skin),'#472132',1.22)
 clip(d,()=>{
  fill(shadow,[-87,-18],[-47,17],[-58,31],[-40,57],[chin-6,83],[-95,81])
  fill(shadow,[-77,-40],[-45,7],[-49,-20],[-31,-8],[-33,-21],[-22,-17],[-22,-26],[-11,-14],[-14,-32],[29,-19],[18,-33],[65,-14],[84,-1],[88,-83],[-77,-83])
  if(o.night)fill('#33295652',[-86,-59],[-24,-18],[77,-39],[89,4],[-55,13],[-90,35])
  for(let s of [-1,1]){
   let far=s>0
   let pos=far?31+37*t-5*t*t:-31+67*t+3*t*t
   iris(c,m,o,s,pos,down*3+(far?1:0),far?1-sw(t,.51,.844)*.99:1-.17*t*t)
   if(!male&&(!far||prof<.35)){
    for(let i=0;i<6;i++)line('#d579765c',.74,[pos+s*(3+i*2.5),18+abs(i-3)*.7],[pos-2.2+s*(3+i*2.5),22+abs(i-3)*.3])
   }
  }
  const nx=nose+2*t
  fill(shadow,[nx-3-5*t,tip-1],[nx+1,tip-6],[nx+2+t*4,tip],[nx-2,tip+1])
  line('#8f4747',.79,[nx-1,tip+1],[nx+1,tip+.5])
  e(nx-1,tip-6,1.4,1,'#fff9e3')
  if(prof>.74)line('#fff9f3',.84,[67,13],[69,17,76,23])
  at(60*t,46+down*2,-.06*t,()=>{
   const w=(11+6*abs(smile))*(1-.34*t),j=talk*15
   const upper=[[-w,-3*smile],[-w*.3,2*smile-j*.5,w*.15,-j*.33+2*smile,w,-2*smile]]
   const open=path(...upper,[w*.62,1.35*j+smile,-w*.1,1.6*j+smile,-w,-3*smile])
   if(talk>.05){
    p(open,'#88394e','#662a3a',.82)
    clip(open,()=>{
     e(1,1.35*j,w*.83,.78*j,'#ec8178')
     fill(white,...upper,[0,.24*j+1.2*smile,-w,-3*smile])
    })
   }
   line('#5f2835',.99,...upper)
   e(-2,4.8+1.2*j,3.1,.75,'#fff4e4')
  })
  if(prof>.8)fill('#fff7dd',[64,43],[66,37],[68,38],[64,48])
 })


 const ex=-69+40*t
 at(ex,16,-.03,()=>{
  if(m.i===14){
   shape(skin,[12,-8],[-19,-1,-72,-25],[-49,4,-21,19,3,15])
   fill(shadow,[-3,5],[-56,-15],[-19,7],[1,12])
  }else{
   p('M9 -7 C1 -23 -22 -29 -17 -6 Q-14 10 -3 15 Q4 19 8 10',skin,'#5f2f3d',1.2)
   p('M-13 -6 Q-13 -25 2 -8 L1 2 L-3 7 Q-6 0 -10 -3 L-8 -8Z',shadow)
   l('M-13 -9Q-12 -18 -5 -14 L1 -9 M-7 0Q-1 2 -5 6',deep,.87)
  }
  if(!male)at(-2,14,o.swing*.18,()=>{
   e(0,0,2.85,3.5,gold,edge,.8)
   p('M0 4L-9 18L0 33L9 18Z M0 10L4 18L0 27L-4 18Z',gold,edge,.73)
   e(0,18,3.4,5.3,m.i===14?'#b01e3d':white,'#a5704f',.6)
   l('M-2 15L0 13M-3 4L-5 10','white',1.3)
   e(0,35,2.3,3.6,gold,edge,.66)
  })
 })
}
function crown(c,m,o){
 const {p,l,e,at,grad,fill,shape,line,blossom,clip}=brush(c)
 const {i,male,dark,hair,light,style}=m
 const {f,yaw:t,wind:wind,swing:s}=o
 const g=grad(-20,-110,4,13,hair,hair,hair,dark)
 const b=10+48*t,edgeLight=o.night?'#8cd8ff':'#ffe0c7'
 const men=male||i===3
 const x0=-75+49*t
 p('M-82 -4C-103 -58 -72 -109 -13 -113Q69 -122 81 -47L77 -23Q54 -41 '+b+' -65Q-8 -50 '+x0+' -3Z',g,edge,1.55)
 if(men){
  // Massa rambut membungkus kepala. Ujung tiap helai tertinggal beberapa frame.
  for(let j=0;j<8;j++){
   const h=j*.238-.22,n=cos(h),v=sin(h)
   at(-78*v,-5-77*n,-.25-h,()=>{
    const dx=-9*wind+5*sin(f*.16-j*.7)
    const d='M-32 28C-11 -24 21 -15 '+(21+dx)+' -44Q'+(38+dx)+' -23 13 0Q32 -10 38 -19Q36 10 10 13Q3 19 0 33'
    p(d,grad(3,-43,1,29,light,hair,dark),edge,1.08)
    l('M-24 20Q-10 -5 9 -13M0 16Q17 13 29 2',light,.77)
    p('M-19 3L-14 -1L-13 5L-6 -4L-4 -2L-23 10Z',light+'aa')
   },-.94,.91)
  }
  p('M-89 -20Q-70 -94 28 -87L6 -55Q-47 -27 -47 14L-56 -6L-68 5L-63 -28L-77 -17L-76 -37Z',g,edge,.94)
  for(let j=0;j<6;j++){
   const k=j*.68+f*.14, dx=b-j*15-9+5*sin(k)
   const y=-26+j*5+4*sin(k-.62)
   fill(j%2?g:hair,[b+1,-81],[b+7-j*4,-43,dx+16,y-17,dx,y],[dx+9,y-20,dx-16,y-44,b-33-j*3,-69])
   line(edge,.99,[b-3-j*3,-77],[b+5-j*7,-43,dx+14,y-20,dx,y],[dx+6,y-12,dx+2,y-17])
   line(light,1.11,[b-9-j*5,-69],[b-11-j*7,-44,dx+3,y-19])
  }
  fill(g,[b,-77],[b+22,-34,77,-61,88,-82],[83,-52,76,-51,70,-47],[87,-53,95,-62],[89,-34,b+17,-27,b,-77])
  line(edge,1,[b,-76],[b+18,-34,77,-61,88,-82],[83,-52,76,-51,70,-47],[87,-53,95,-62])
  line(edgeLight,1.16,[-83,-45],[-68,-92,-32,-94])
  line(light,1,[-73,-87],[-39,-104,-14,-90,1,-81])
 }else{
  const part=13+52*t+([1,4,7,8,10,11,13].includes(i)?-19:0)
  for(let j=0;j<9;j++){
   const u=j/8,dx=part-72+u*65-8*wind+3*sin(f*.13-j*.31)
   const yy=-25+9*sin(j*1.42)+sw(u,.72,1)*4
   const root=part-44+u*41
   fill(g,[root-5,-81],[dx-8,-52,dx-7,yy-18,dx-3,yy],[dx+12,yy-3],[dx+2,yy-17,root+13,-74])
   line(dark,1.04,[root,-76],[dx-12,-41,dx-5,yy-5,dx-3,yy],[dx+10,yy-2])
   fill(light+'cf',[dx-3,-61-3*u],[dx+1,-67],[dx+3,-59],[dx+6,-63],[dx+4,-52],[dx+1,-57],[dx-4,-51])
  }
  const lockX=x0+19+5*s
  fill(g,[part-40,-89],[x0-19,-78,x0-12,0,lockX,34],[lockX-6,17,lockX+9,4,lockX+10,-18],[lockX+12,-32,part-27,-65,part-18,-88])
  line(dark,1.19,[part-30,-84],[lockX+4,-41,lockX+25,12,lockX-3,31],[lockX+6,25,lockX+6,18])
  line(light,.72,[part-38,-80],[lockX+2,-60,lockX+2,5,lockX-4,17])
  const u=.18*f
  if(style!==3&&style!==0){
   let end=lockX-26-s*13-wind*98
   fill(g,[lockX-5,-28],[lockX+2,77,end-79,150,end+1,186],[end-61,140,lockX+23,77,lockX-5,-28])
   line(dark,1.06,[lockX-5,-12],[lockX+2,77,end-79,150,end+1,186])
   line(light,.65,[lockX+1,17],[lockX-4,80,end-42,137,end-19,167])
  }
  const far=mix(82,83,t)+2*sin(.14*f)
  for(let j=0;j<4;j++){
   let x=far-j*4,y=19-10*j-25*t+6*sin(.2*f-j*.4)
   fill(j%2?hair:g,[part-7,-86],[part+3,-46,x-12,-23,x,y],[x+1,y-15,x+22,-72,part-6,-87])
   line(dark,.97,[part-2,-74],[part+4,-49,x-12,-22,x,y])
   line(light,1.08,[part+14,-78],[x-15,-57,x-16,-34,x-7,-16])
  }
  line(edgeLight,1.29,[-88,-47],[-69,-124,11,-115,41,-101])
  line(light,.86,[-82,-46],[-77,-94,-9,-122,19,-104])
 }
 if(men){
  at(-1,0,0,()=>{
   p('M-5 -79 Q-32 -112 -73 -81 Q-44 -87 -24 -67 Q-52 -81 -99 -39 Q-70 -55 -57 -49 Q-101 -25 -106 -49 Q-112 -8 -74 -17 L-79 -4 Q-29 -28 -5 -79Z',g,edge,1)
   p('M-5 -79Q-22 -53 -69 -35 L-46 -39L-69 -19L-44 -33L-58 -20Q-13 -33 -5 -79',dark)
   p('M-72 -50 Q-44 -70 -35 -61L-52 -56L-42 -58L-59 -49L-56 -54Z M-31 -83L-22 -79L-21 -83L-12 -75L-28 -78Z',light)
   l('M-107 -39Q-95 -21 -62 -41 M-69 -78Q-40 -88 -18 -67 M-86 -57Q-62 -75 -43 -69',light,.82)
   l('M-93 -15Q-102 9 -76 20M-80 -45 Q-108 -32 -118 -51',edge,1.04)
  },1,.97)
  p('M-76 -67C-58 -106 -34 -122 8 -109Q35 -100 29 -131Q49 -121 45 -98 Q52 -108 62 -112Q52 -96 79 -85Q90 -77 87 -68Q70 -82 55 -80L61 -76Q26 -72 5 -93L9 -85Q-20 -105 -31 -94L-29 -103Q-50 -98 -76 -67',g,edge,1.1)
  p('M-55 -92Q-35 -113 -4 -101L-26 -104L-21 -99L-36 -103Z M40 -88Q58 -83 74 -79L50 -81L53 -84Z',light)
  p('M-62 -87 Q-48 -41 -100 -30 Q-54 -31 -52 -65 L-49 -56 Q-31 -73 -62 -87',hair,dark,.7)
  l('M-80 -70Q-54 -116 -9 -106 M37 -104Q53 -99 78 -89 M-25 -100Q14 -74 18 -102',light,1)
  l('M-95 -42Q-79 -42 -65 -54M-71 -80Q-70 -95 -44 -107',edgeLight,.74)
  const part=b-2
  for(let j=0;j<3;j++){
   let a=part-12-12*j+2*cos(f*.13+j),y=-7+8*j
   fill(hair,[part+1,-75],[part+1,-37,a-31,-38,a-25,y],[a-19,-18,part+18,-45,part+1,-75])
   line(edge,1.04,[part+1,-74],[part+3,-33,a-31,-41,a-25,y],[a-24,y-5,a-18,y-13])
   line(light,.74,[part-6,-70],[part-4,-39,a-20,-37,a-23,y-13])
  }
  fill(g,[b-2,-70],[b+21,-77,82,-43,107,-67],[98,-46,92,-42,70,-43],[81,-41,96,-41],[76,-18,b+11,-48,b-2,-70])
  line(edge,1.1,[b-2,-70],[b+21,-77,82,-43,107,-67],[98,-46,92,-42,70,-43],[81,-41,96,-41],[76,-18,b+11,-48,b-2,-70])
  line(edgeLight,.8,[-73,-70],[-49,-104,-13,-105,8,-85])
 }else{
  let a=17+49*t
  fill(g,[a,-83],[a+14,-43,74,-57,87,-5+3*s],[77,-11,76,-21,63,-18],[51,-27,a+1,-37,a,-83])
  for(let j=0;j<5;j++){
   const x=a+j*3-3,y=1-7*j+4*sin(f*.18-1)
   line(dark,.81,[x,-79],[x+11,-49,66,-28,76+j*2,y])
  }
  line(light,.74,[-70,-41],[-44,-117,-30,-85,10,-105])
  for(let j=0;j<8;j++){
   const x=mix(-58,a,j/8)
   fill(light+'b3',[x,-63],[x+7,-67],[x+4,-61],[x+8,-62],[x+1,-57],[x+3,-62])
   line(dark,.55,[x,-78],[x-2,-48,x-1,-45,x+3,-30])
  }
 }
 const sx=x0-9
  fill(dark,[sx-31,-22],[sx-11,-9,sx-6,4,sx-14,36],[sx+1,21,sx+9,-5,sx+15,-12],[sx+2,-39],[sx-19,-45])
  fill(g,[sx-30,-50],[sx+3,-55,sx+13,-19,sx+6,2],[sx+3,-9,sx-8,-13,sx-6,-35],[sx-6,-21,sx-13,-19,sx-16,-24])
  line(light,.7,[sx-16,-40],[sx+2,-24,sx-5,-16])
  line(dark,.68,[sx-12,-25],[sx+6,-7,sx-1,32,sx-10,39])
  fringe(c,m,o)
  ornament(c,m,o)
}
function fringe(c,m,o){
 const {i,hair,dark,light}=m,{f,yaw,swing,wind}=o
 const {at,p,l,line,shape,fill,grad,e}=brush(c)
 const g=grad(0,-81,19,12,hair,hair,dark)
 if([1,4,7,8,10,11,13].includes(i)){
  at(11+42*yaw,-83,.037*swing,()=>{
   const curl=sin(.13*f+i)*4-10*wind
   for(let j=2;j>=0;j--){
    const tip=-62+curl-j*6
    const y=76-j*14+(i===4?3:i===1?-12:0)
    fill(g,[-11-j*3,-9],[-23,32-j*8,tip+21,27,tip,y],[tip-1,36,tip+13,37,tip+18,18],[-25,-13,-1,-20,19,-12],[14,8,-6,17,-25,23])
    line(dark,1.13,[-4,4],[-23,31-j*8,tip+17,23,tip,y],[tip+3,42,tip+19,20])
    line(light,1.02,[-12,-2],[-25,18-j*6,tip+21,12,tip+9,y-30])
   }
   p('M-7 2Q40 -29 60 36Q55 26 36 26Q52 39 57 52Q33 44 18 34Q-4 24 -7 2',g)
   l('M-8 2Q4 27 48 42 M5 4Q35 -1 53 28',dark,1.1)
   l('M-6 3Q12 28 29 27 M-10 -6Q-31 -3 -39 19',light,1)
  })
 }
 if([1,2,5,7,9,12].includes(i)){
  for(let j=0;j<3;j++){
   const d=sin(.14*f-j*.7)*6
   const x=-74+23*yaw-6*j
   const y=(i===1?43:i===9?68:89)-9*j
   shape(g,[x,-53],[x-57,17,x+d+31,21,x+d-18,y],[x+d+3,y-1,x+d+11,20,x+1,1],[x-9,-12,x-5,-33,x+12,-62])
   line(light,1.26,[x-4,-39],[x-27,4,x+d+15,17,x+d-1,y-24])
  }
 }
 if(i===12)at(-17+39*yaw,-91,.085*swing,()=>{
  p('M-5 -2C42 -42 53 -77 25 -87C-1 -94 -17 -63 3 -57Q-9 -71 11 -75C37 -77 31 -45 -5 -2',hair,dark,1.46)
  l('M-3 -3Q37 -47 26 -68',light,1.24)
 })
}
function ornament(c,m,o){
 const {at,e,l,p,fill,line,blossom,gem,grad}=brush(c)
 const {i,hair,dark,light,cloth,shade,trim}=m,{yaw:t,f,swing:s}=o
 if([6,7,8,10,11,9,2].includes(i)){
  at(-77+14*t,-46,.05*s,()=>{
   if(i===6)for(let j=0;j<9;j++)at(0,-4,j*PI*2/9,()=>{
    p('M-7 0Q-20 -21 -9 -29Q6 -41 15 -26Q1 -28 4 -5Z',grad(-14,-18,8,-9,dark,hair,dark),edge,.93)
    l('M-15 -20Q-10 -33 6 -30',light,.94)
   })
   for(let j=0;j<5;j++)blossom(-14+7*j,-17+8*j,7+5*sin(j*PI/4),6,i===10?'#b51f39':white,i===11?'#8db9e3':'#e49243',.81*j)
   for(let j=0;j<2;j++)at(-14+j*11,4,.22*s+j*.12,()=>{
    l('M0 0V39',gold,.8)
    for(let h=0;h<3;h++)e(0,h*8,2.4,2.4,gold,edge,.7)
    gem(0,25,.53,trim);p('M0 30L-4 47L1 54L4 46Z',gold,edge,.65)
   })
  },i===6?1:.83)
 }
 if(i===10)p('M23 -103Q-43 -133 -55 -33 Q-52 15 -79 52 Q-42 22 -42 -35Q-30 -111 23 -103',white,dark,.68)
 if(i===4)for(let j=0;j<4;j++)at(-86+j*7,-29-j*13,j*.22,()=>{
  p('M0 -15L3 -4L13 0L4 3L0 14L-3 3L-11 0L-3 -4Z',gold,edge,.95)
  e(0,0,3,3,white)
 },1-j*.12)
 if(i===5)p('M-91 -31 Q-86 -156 69 -87 Q-57 -104 -91 -31 M-34 -86Q-94 -153 -88 -103 Q-80 -74 -34 -86 Q-45 -146 17 -140 Q10 -103 -34 -86',trim,edge,1.6)
 if(i===12||i===13)at(-51,-87,-.32,()=>{
  const hat=i===13
  p(hat?'M-102 -4 Q-79 -121 -19 -145Q28 -168 93 -96 L29 -118 L80 -4Z':'M-30 -2L-47 -68Q0 -80 40 -64L31 1Z',cloth,edge,1.8)
  p(hat?'M-95 -40L66 -58L87 -7L-102 0Z':'M-39 -34L39 -27L30 0H-32Z',trim,edge,1.45)
  e(0,-5,hat?194:62,hat?29:9,shade,light,2.5)
  blossom(-34,-16,18,7,trim,gold)
  if(!hat)for(let j=-2;j<=2;j++)p('M'+(18*j)+' -55l-9 -26l9 10l10 -10Z',gold,edge,1)
 })
}
module.exports={crown,face}
