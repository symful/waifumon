'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const {brush,mix,sw,peak}=require('./studio.cjs')
const {halo,glint,wash,falling,hash}=require('../effects.cjs')
const {sin,cos}=Math
let pass,outline
function lighting(f){
 if(f<42||f>=2084)return ['#34465c','#ffc187','#ffeed6',.28]
 if(f>=983&&f<1138||f>=1628&&f<1661)return ['#070e2a','#339ee4','#88efff',.65]
 if(f>=723&&f<923)return ['#14213d','#6ab6e8','#b5f2ff',.46]
 if(f>=1138&&f<1201)return ['#101131','#538bff','#ffe6c2',.6]
 if(f>=1350&&f<1954)return ['#211533','#fa8d61','#ffdeb1',.53]
 if(f>=117&&f<158||f>=218&&f<331||f>=923&&f<983)return ['#2b1530','#ffa754','#ffdfaf',.47]
 return ['#18172f','#77c8ff','#fff6d7',.22]
}
function actorPass(c,f,draw,silhouette=false){
 const w=c.canvas.width,h=c.canvas.height
 if(!pass||pass.width!==w){pass=createCanvas(w,h);outline=createCanvas(w,h)}
 const a=pass.getContext('2d')
 a.save();a.clearRect(0,0,w,h);a.scale(w/1280,h/720)
 a.lineCap=a.lineJoin='round'
 draw(a)
 const [shade,key,edge,amount]=lighting(f),left=f<723||f>=1138&&f<1514
 const {grad,p}=brush(a)
 a.globalCompositeOperation='source-atop'
 if(silhouette){
  a.fillStyle='#08091a';a.fillRect(0,0,1280,720)
 }else{
  const x=left?0:1280,b=1-x/640
  a.fillStyle=grad(x,84,x+b*1150,525,key+'12',shade+'55',shade+'b8')
  a.globalAlpha=amount*.92;a.fillRect(0,0,1280,720)
  a.globalAlpha=.15+.31*amount
  a.fillStyle=grad(0,304,0,710,'#15153800',shade+'bc')
  a.fillRect(0,0,1280,720)
  if(f>=117&&f<158||f>=1883&&f<1924||f>=1350&&f<1402||f>=218&&f<268){
   const y=147+55*sin(.13*f)
   a.globalAlpha=.33
   p('M0 0H1280V'+(y+232)+'L0 '+(y-61)+'Z',shade)
   a.globalAlpha=.17
   p('M0 '+(y-61)+'L1280 '+(y+232)+'v36L0 '+(y-35)+'Z',key)
  }
  if(f>=524&&f<605||f>=1201&&f<1350){
   const wave=1.6*f
   a.globalAlpha=.44
   for(let j=-1;j<3;j++){
    const x=j*967-(wave*23.3)%967
    p('M'+x+' 0h139l-346 720h-174Z',grad(x,0,x-231,720,shade+'34',shade+'d6'))
   }
  }
  if(f>=1954&&f<2046){
   const lit=sw(f,1982,1998)
   a.globalCompositeOperation='source-atop'
   a.globalAlpha=.61*lit
   a.fillStyle=grad(78,0,1202,0,'#1a143a80','#ff882c47','#ffefca','#66ddff69','#16173a80')
   a.fillRect(0,0,1280,720)
  }
 }
 a.restore()
 const layer=outline.getContext('2d')
 layer.save();layer.clearRect(0,0,w,h)
 layer.drawImage(pass,0,0);layer.globalCompositeOperation='source-in'
 layer.fillStyle=edge;layer.fillRect(0,0,w,h);layer.restore()
 c.save();c.globalAlpha=.94
 c.drawImage(outline,left?-1.66:1.85,-1.49,1280,720)
 c.restore()
 c.drawImage(pass,0,0,1280,720)
}
function grade(c,f){
 const [shadow,lit,hi,level]=lighting(f)
 const {grad,p,l}=brush(c)
 const dark=f>=983&&f<1138||f>=1628&&f<1661
 if(f<2084){
  const g=c.createRadialGradient(640,360,264,640,360,784)
  g.addColorStop(0,shadow+'00');g.addColorStop(1,shadow+'91')
  c.fillStyle=g;c.fillRect(0,0,1280,720)
  if(dark||f>=1514&&f<1578){
   const x=820+55*sin(f*.085)
   p('M'+x+' -6L'+(x-377)+' 720H'+(x-231)+'L'+(x+64)+' 0Z',grad(0,0,0,630,hi+'47',hi+'00'))
   p('M'+(x+82)+' 0L'+(x-202)+' 720H'+(x-164)+'L'+(x+98)+' 0Z',grad(0,0,0,571,hi+'35',hi+'00'))
   halo(c,x+25,12,576,.58,lit)
   falling(c,f,'sun',46,.65)
  }else if(f>=118&&f<158||f>=1883&&f<1924)halo(c,873,194,615,.52,lit)
  else if(f>=664&&f<723||f>=1402&&f<1514||f>=1661&&f<1883)halo(c,37,244,753,.46,lit)
  else halo(c,60+83*sin(f*.033),-97,818,.18+.071*sin(f*.09),hi)
  wash(c,shadow,level*.096)
 }
}
function scenery(c,images,f,n){
 const [shade,lit,white]=lighting(f)
 c.drawImage(images[n],0,0,1280,720)
 const {grad}=brush(c)
 c.fillStyle=grad(0,0,0,720,shade+'18',shade+'03',shade+'86')
 c.fillRect(0,0,1280,720)
 if(f>=723&&f<983||f>=1514&&f<1954)wash(c,shade,f<1000?.2:.17)
 // Perubahan cahaya berada di belakang siluet. Sudut sinar mengikuti jendela dan pintu.
 if(f>=1514&&f<1557){
  halo(c,631,309,801,.72+.22*peak(f,1535,6),'#ffeed0')
 }else if(f>=983&&f<1138||f>=1628&&f<1661){
  halo(c,842,54,772,.76,'#83d8ff')
  halo(c,526,631,699,.74*peak(f,f>1500?1654:1076,11),'#b5f7ff')
 }else if(f>=923&&f<983){
  wash(c,'#100729',.28*sw(f,932,961))
  halo(c,294,216,928,.46*sw(f,929,979),'#ffbd83')
 }else if(f>=1138&&f<1201){
  halo(c,912,211,817,.65*sw(f,1141,1192),'#98b9ff')
 }else if(f>=524&&f<664||f>=1201&&f<1350){
  halo(c,879+213*sin(.052*f),-61,1141,.64+.13*cos(.18*f),'#ffedbd')
 }else if(f>=1954&&f<2046){
  halo(c,654,328,1029,.68-.61*sw(f,1954,1979),'#fff7d2')
  wash(c,'#091339',.63*sw(f,1972,1989)*(1-sw(f,2010,2035)))
 }else if(f>=411&&f<470||f>=158&&f<218||f>=361&&f<411){
  halo(c,411+144*sin(.064*f),65,993,.75,'#ffedc7')
 }else if(f>=1661&&f<1924){
  halo(c,706,297,1072,.64,'#ffe3ab')
 }
}
module.exports={actorPass,grade,scenery}
