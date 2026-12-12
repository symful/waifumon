'use strict'
const {pen,people,ink,ivory,gold,mix,sat}=require('./ink.cjs')
const {sin,cos,PI,abs}=Math
function back(c,id,f,wind,turn){
 const {hair,dark,light,style}=people[id],{p,l,e,at,grad}=pen(c)
 const g=grad(-80,-80,30,180,hair,dark,hair,dark)
 if(style===0){
  p('M-60 -70 Q-99 -34 -86 -3 L-98 -9 Q-98 5 -81 17 L-87 13 Q-81 43 -63 40 L-68 54 Q-50 49 -42 48 L-40 78 L-26 66 L15 63 L47 23 L48 -63Z',g,ink,1.8)
  return
 }
 const short=style===3,tail=style===4,twin=style===5
 if(!tail&&!twin){
  p('M-82 -35 C-99 26 -63 51 -92 92 Q-24 124 80 88 Q72 47 83 -17Z',dark,ink,2)
 }
 if(!short&&!tail&&!twin){
  const d=wind*178, h=285-92*wind+10*cos(f*.17)
  p('M-73 -53 Q-102 4 '+(-117-d)+' '+(h*.71)+' Q'+(-52-d)+' '+h+' '+(67-d)+' '+(h-26)+' Q103 100 76 -42Z',dark)
 }
 for(let j=0;j<10;j++){
  const s=j<5?-1:1,k=j%5,t=.115*f-j*.62
  if(tail&&s>0)continue
  const a=tail?-70:s*(20+12*k)-turn*10
  const len=(short?96:tail?280:twin?318:325)-k*(short?4:11)+13*cos(j*5)
  const h=wind*(1+.04*k), x=a+s*(18+9*k)-h*(short?46:180)+sin(t)*14
  const y=len*(1-.26*Math.min(1,h*h))+sin(1.4*t)*10
  const xx=x+sin(t-.4)*24-s*19
  const b=short?11:30
  const strand='M'+a+' -57 C'+(a+s*48)+' 22 '+(x+s*b*2)+' '+y*.32+' '+xx+' '+y*.71+' Q'+(x-s*b)+' '+y+' '+(x+s*b)+' '+y+' Q'+(xx-s*2*b)+' '+(y+7)+' '+(xx-s*b)+' '+(y*.65)+' C'+x+' '+y*.22+' '+(a-s*48)+' 82 '+(a-s*31)+' -21Z'
  p(strand,j%3?g:dark,ink,1.4)
  l('M'+(a+s*10)+' 5C'+(a+s*29)+' 51 '+(x+s*b*1.4)+' '+y*.43+' '+xx+' '+y*.65,light+'aa',1)
  if(k===4)l('M'+a+' -35C'+(a+s*47)+' 21 '+(x+s*101)+' '+y*.38+' '+(xx+s*12)+' '+y*.83+' Q'+(xx-3)+' '+(y+24)+' '+(x+s*39)+' '+(y-9),dark,.9)
 }
 if(tail||twin||style===1)for(let s of (tail?[-1]:[-1,1])){
  at(s*78,-44+sin(f*.16)*3,.16*s,()=>{
   for(let j=0;j<9;j++){
    const x=cos(j*.72)*26,y=sin(j*.72)*31
    e(x,y,24,26,j%3?hair:dark,dark,1.6)
    l('M'+(x-14)+' '+(y+2)+'q-3 -22 19 -18q13 4 9 20',light,1.4)
   }
  },twin?.61:1)
 }
}
function eye(c,id,o,s,x,y,sz){
 const {eye,dark,deep,shadow}=people[id],{at,clip,p,e,l,grad}=pen(c)
 const {blink=0,gaze=0,up=0,anger=0}=o
 const mc=id===15,h=(1-sat(blink))*(mc?.73:1)*(1-.19*abs(anger))
 const brow=mc?3:2
 at(x,y,0,()=>{
  const dy=4*anger
  p('M-21 '+(-19+dy)+' Q-3 '+(-30-dy)+' 17 '+(-22-dy)+' Q4 '+(-26-dy)+' -16 '+(-18+brow+dy)+' Z',dark)
  l('M-14 '+(-10*h-3)+'Q0 '+(-20*h-6)+' 15 '+(-14*h-4),deep,.75)
  const base=5*(1-h),outer=base-12*h
  const top='M-19 '+(base+1)+'Q-4 '+(-20*h+base-2)+' 19 '+outer
  let d=top+' Q18 '+(16*h+base)+' -2 '+(15*h+base)+'Q-11 '+(15*h+base)+' -19 '+(base+1)
  if(h>.02){
   clip(d,()=>{
    p(d,'#fffaf3')
    const u=s*(gaze*6+o.turn*2),v=up*6
    at(u,v,0,()=>{
     e(0,0,11.8,16,grad(0,-12,0,15,'#161129','#241935',id===12&&s<0?'#625ad3':eye,ivory),ink,1.2)
     p('M-9 4Q-4 13 8 6Q3 16 -4 12Z',eye)
     e(0,0,5.1,9,'#1c1630')
     e(0,4,2.8,4,eye+'66')
     l('M-8 5L-6 4M-6 9L-4 7M6 6L8 7',ivory,1)
    },1,mc?.86:1)
    p(top+' L22 0Q-6 -6 -19 '+(base+2),'#3e244f3d')
    e(u-s*5,-5+v,3.8,3.3,'#ffffff')
    e(u+s*6,5+v,1.7,1.7,ivory)
    e(u+s*2,-6+v,.95,.95,'white')
   })
   l('M6 '+(13*h+base)+'q7 -1 10 -6',ink,.9)
  }
  p(top+' L25 '+(outer-6)+' L22 '+(outer-1)+' L26 '+(outer-2)+' Q20 '+(outer+4)+' 17 '+(outer+5)+' Q5 '+(-16*h+base)+' -19 '+(base+1),ink,ink,.55)
  if(!mc)l('M12 '+(outer-1)+'l3 -4M16 '+outer+'l5 -5M17 '+(outer+4)+'l6 1',ink,1.15)
  for(let q=0;q<5;q++)l('M'+(3+q*3)+' '+(21+q%2*1.5)+'l-2 4',shadow,1)
 },s*sz,1)
}
function head(c,id,f,o){
 const {hair,dark,light,skin,shadow,deep,trim,style}=people[id]
 const {p,l,e,at,clip,grad,blossom}=pen(c)
 const mc=id===15,t=o.turn, w=o.wind||0,u=o.up||0
 const {smile=.4,talk=0,anger=0}=o
 const ax=30*t, jaw=89+talk*3+3*u, chin=48*t, nx=78*t
 const b=sin(f*.17+id)*2.75+3*w,g=grad(-60,-98,0,21,light,hair,hair,dark)
 const face='M-77 -36 Q-77 23 -59 44 Q-46 65 '+(chin-7)+' '+(jaw-2)+' Q'+chin+' '+(jaw+3)+' '+(chin+6)+' '+(jaw-2)+' Q'+(64+10*t)+' 56 '+(69+6*t)+' 42 L'+(73+3*t)+' 29 L'+(76+12*t**4)+' 25 L'+(75+2*t)+' 15 Q87 -54 47 -73 Q-61 -110 -77 -36Z'
 p(face,grad(0,-27,4,75,shadow,skin,skin,skin),'#4d2737',1.55)
 clip(face,()=>{
  p('M-92 -60 Q-55 36 -40 53 Q-22 68 '+chin+' 92 L-95 71Z',shadow)
  p('M-93 -18 L-40 14 L-47 -9 Q-34 -18 -20 -12 L-28 -21 L-15 -16 L-18 -29 L7 -20 L0 -32 Q39 -14 84 -10 L80 -108 L-80 -101Z',shadow)
  for(let s of [-1,1]){
   let x=33*s+ax+6*t-6*s*t*t
   eye(c,id,o,s,x,2+u*6+2*s*t,1-(s>0?.64:.125)*t*t)
  }
  p('M'+(nx-2)+' '+(26+u*6)+' l3 -3 l'+(3+5*t)+' 5 l-5 2Z',shadow)
  l('M'+(nx-1)+' '+(27+u*6)+' l2 1','#914d49',.9)
  e(nx-1,21+u*6,1.65,1.2,ivory)
  at(55*t,48+5*u,-.07*t,()=>{
   const a=(12+7*abs(smile))*(1-.35*t),h=talk*20
   const lip='M'+(-a)+' '+(-smile*4)+' Q0 '+(5*smile-h*.6)+' '+a+' '+(-smile*4)
   if(talk>.06){
    const mouth=lip+'Q1 '+(h*2.2+smile*3)+' '+(-a)+' '+(-smile*4)+'Z'
    p(mouth,'#833848','#662738',1.2)
    clip(mouth,()=>{
     e(1,h,12,h*.55,'#ed8379')
     p(lip+' Q0 '+(smile*3+.7)+' '+(-a)+' '+(-smile*4),ivory)
    })
   }else l(lip,'#702f39',1.24)
   e(-3,6+h*.8,3,.85,ivory)
  })
 })
 at(-71+18*t,19,.14,()=>{
  if(id===14){
   p('M17 -13 Q-18 -8 -66 -23 Q-37 18 2 15Z',skin,ink,1.5)
   p('M9 -6L-44 -15L-7 9Z',shadow)
  }else{
   p('M8 -9 C-7 -31 -24 -16 -14 1 Q-5 22 9 11',skin,'#4e2935',1.25)
   p('M4 -7Q-10 -22 -11 -3L-7 -7Q0 -6 -3 4L3 9Z',shadow)
  }
  if(!mc)at(-2,11,.17*sin(f*.19)+.16*w,()=>{
   e(0,0,3,3,gold,ink,.65)
   p('M0 3L-7 15L0 29L7 15Z',gold,ink,.9)
   e(0,15,3.6,6,id===14?'#b82e3b':trim,ink,.8)
   e(-1,13,1.3,1.8,'white')
   e(0,30,2,3,ivory,'#825439',.65)
  })
 })
 // Akar poni mengikuti putaran kepala. Ujungnya menyusul arah angin.
 const part=(mc?8:12)+t*40
 p('M-66 13 Q-88 -3 -91 -41 C-96 -89 -49 -116 3 -114 C55 -117 95 -75 88 -18 L79 12 Q65 -20 '+part+' -51 Q-5 -46 -66 13Z',g,ink,1.7)
 at(0,0,0,()=>{
  for(let s of [1,-1]){
   for(let i=4;i>=0;i--){
    const frac=i/4,k=part+s*(22+frac*48)*(s>0?1-t*.65:1)
    const x=k+s*(i===0?2:12)+b*(1+frac)*.55
    const y=(i===0?-21:i===1?-13:i===2?-15:i===3?1:14)+sin(f*.14-i)*2+(mc?-8:0)
    const z=part+s*i*7
    let d='M'+z+' '+(-83+i*4)+' Q'+(k+s*8)+' -78 '+x+' '+y+' Q'+(k-19*s)+' '+(y-11)+' '+part+' -61'
    if(mc||id===3){
     d='M'+z+' '+(-95+i*7)+' Q'+(k+s*4)+' -76 '+(x+s*(i*4))+' '+(y-28)+' L'+(x+s*10)+' '+(y-26)+' Q'+(x+s*21)+' '+(y-6)+' '+(x+s*28)+' '+(y-19)+' Q'+(k+6*s)+' '+(y+11)+' '+(k-s*24)+' '+(y-12)+' L'+(k-s*18)+' '+(y-4)+' Q'+(k-28*s)+' '+(y-12)+' '+part+' -72'
    }
    p(d,i%2?g:hair)
    const q=d.indexOf('Q',d.indexOf('Q')+1)
    if(q>0&&!mc&&id!==3)l('M'+x+' '+y+' Q'+(k-19*s)+' '+(y-11)+' '+part+' -61',dark,1.24)
    l('M'+(z+s*5)+' '+(-83+i*4)+' Q'+(k+s*4)+' -64 '+(x-s*3)+' '+(y-9),dark,.82)
    p('M'+(k-13*s)+' '+(-61+6*i)+' l'+(s*7)+' -3 l'+(s*4)+' 10 l'+(s*3)+' -4 l'+(s*4)+' 10Z',light+'b8')
   }
  }
 })
 if(!mc&&id!==3){
  let x=-53+11*t,y=style===3?72:142
  let dx=sin(f*.135)*8-18*w
  p('M'+x+' -45 Q'+(x+19)+' 0 '+(x+10)+' 52 C'+(x+dx-5)+' 98 '+(x+dx-54)+' '+y+' '+(x+dx+1)+' '+y+' Q'+(x+dx-64)+' '+(y+14)+' '+(x+dx-21)+' 82 Q'+(x-2)+' 29 '+(x-12)+' -8',g,dark,1.1)
  l('M'+(x+6)+' 4 Q'+(x+13)+' 54 '+(x+dx-13)+' 85 Q'+(x+dx-40)+' 124 '+(x+dx-17)+' '+(y-6),light,1)
 }
 if(mc||id===3){
  p('M-79 -36 Q-119 -62 -104 -86 Q-99 -68 -64 -78 Q-80 -90 -72 -110 Q-70 -90 -36 -99 Q0 -126 13 -97 Q28 -100 24 -127 Q45 -116 41 -96 Q63 -112 71 -88 Q58 -96 55 -84 Q89 -85 93 -49 L78 -62 Q58 -82 29 -74 Q1 -91 -30 -72 L-22 -84 Q-44 -70 -60 -68 L-52 -60Q-78 -58 -89 -69Z',g,dark,1.45)
  p('M-63 -35 Q-98 -55 -112 -45 Q-98 -48 -85 -28 Q-109 -15 -117 -33 Q-116 -3 -78 -6 L-88 4Q-66 -3 -57 -14 M16 -86Q11 -59 -22 -54 L-16 -60Q-52 -44 -36 -13 Q-35 -33 -9 -36 Q-16 -30 -8 -14 Q-6 -35 31 -52',g,dark,1.45)
  l('M-56 -90Q-24 -116 8 -104 M-99 -61Q-84 -51 -63 -60 M32 -69Q56 -79 78 -61 M-9 -48Q17 -59 23 -81',light,1.45)
 }else{
  l('M-75 -65Q-54 -110 5 -106 Q29 -103 '+part+' -76 M-94 6Q-114 -77 -18 -112 M27 -104Q88 -91 91 -12',light,1.25)
 }
 ornament(c,id,f,t)
}
function ornament(c,id,f,t){
 const {p,l,e,at,grad,blossom}=pen(c),m=people[id]
 if(id===6||id===11||id===9||id===10||id===7||id===1||id===2){
  at(-77+7*t,-44,.07*sin(.12*f),()=>{
   if(id===6){
    e(-6,-14,33,34,m.dark,ink,1.5)
    for(let j=0;j<8;j++)at(-7,-13,j*.785,()=>{
     p('M-3 0 Q-24 -6 -13 -27 Q-7 -42 7 -29 Q-5 -21 6 -8Z',m.hair,ink,1)
     l('M-13 -12Q-15 -24 -8 -28',m.light,.9)
    })
   }
   for(let j=0;j<4;j++)blossom((j-1)*10,-j*10+5,j===1?14:8,6,id===10?'#c61d35':ivory,id===11?'#6dc5f5':'#f6a875',j)
   l('M-14 11Q-31 26 -18 47M-2 4Q-25 20 -18 40',gold,1.25)
   for(let i=0;i<4;i++)e(-20+sin(i*1.3)*3,13+i*9,2.5,3,gold,ink,.7)
  },id===1?.58:1)
 }
 if(id===4)for(let j=0;j<4;j++)blossom(-85+j*9,-22-j*16,10-j*.7,5,gold,ivory,j)
 if(id===5){
  p('M-83 -46Q-58 -155 68 -79 Q33 -94 -34 -60Z M-18 -88Q-77 -172 -76 -105Q-70 -70 -18 -88 Q-36 -149 29 -141Q28 -94 -18 -88','#186954',ink,1.8)
 }
 if(id===10)p('M24 -101Q-38 -119 -43 -28 Q-55 6 -83 22 Q-32 6 -30 -40 Q-26 -93 24 -101',ivory,m.dark,1)
 if(id===12||id===13)at(-54,-86,-.37,()=>{
  const hat=id===13
  p(hat?'M-105 0Q-92 -95 -58 -132 Q-18 -179 2 -146 L69 -120 L28 -121 Q43 -98 53 -65 L89 -7Z':'M-36 -6L-48 -69Q0 -79 48 -69L35 -6Z',m.cloth,ink,2)
  p(hat?'M-87 -47Q-32 -27 63 -45L74 -17L-96 -11Z':'M-39 -29H39V-14H-39Z',m.trim,ink,1.3)
  e(0,-5,hat?180:61,hat?24:10,m.shade,m.light,2.5)
  blossom(-47,-11,21,6,m.trim,gold)
  if(!hat)for(let j=-2;j<3;j++)p('M'+j*19+' -60l-9 -20l9 5l9 -5Z',gold,ink,.9)
 })
}
module.exports={head,back}
