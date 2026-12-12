'use strict'
const {sin,cos,PI,exp,pow,sqrt,abs}=Math,TAU=PI*2
const sat=x=>Math.max(0,Math.min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
const mix=(a,b,v)=>a+(b-a)*v
function hash(i){const t=sin(i*65.347+2.612)*9317.837;return t-Math.floor(t)}
function local(c,fn){c.save();fn();c.restore()}
function wash(c,color,a){
 if(a<=0)return
 local(c,()=>{c.globalAlpha=sat(a);c.fillStyle=color;c.fillRect(0,0,1280,720)})
}
function dot(c,x,y,r,col){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()
}
function halo(c,x,y,r,strength,tint='#ffca74'){
 if(strength<=.002)return
 local(c,()=>{
  c.globalCompositeOperation='screen'
  c.globalAlpha=sat(strength)
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'#fffdf8')
  g.addColorStop(.14,tint+'bd')
  g.addColorStop(.48,tint+'42')
  g.addColorStop(1,tint+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 })
}
function glint(c,x,y,r,a,tint){
 if(a<=0)return
 halo(c,x,y,r*1.1,a,tint)
 local(c,()=>{
  c.globalAlpha=sat(a);c.fillStyle='#fffced'
  c.translate(x,y)
  for(let n=0;n<4;n++){
   c.beginPath();c.moveTo(-r*.07,0);c.lineTo(0,n%2?r*1.15:r*.63);c.lineTo(r*.07,0)
   c.fill();c.rotate(PI/2)
  }
 })
}
function birds(c,x,y,s,f,n=4,shadow=false){
 local(c,()=>{
  c.translate(x,y);c.scale(s,s)
  for(let i=0;i<n;i++)local(c,()=>{
   c.translate(i*90,60*sin(i*2))
   const v=sin((f+i*7)*.37),w=cos(f*.37+i*.8)
   c.scale(.6+hash(i)*.45,.6+hash(i)*.45);c.rotate(-.12+.15*w)
   c.beginPath();c.moveTo(-4,1)
   c.quadraticCurveTo(-18,-14+v*22,-47,v*24)
   c.quadraticCurveTo(-20,-22+v*20,0,-6)
   c.quadraticCurveTo(16,-22+v*21,42,v*26)
   c.quadraticCurveTo(14,-12+v*22,3,2)
   c.lineTo(8,10);c.lineTo(-6,8);c.closePath()
   c.fillStyle=shadow?'#251533':'#fffcf0';c.fill();c.strokeStyle='#20314c83';c.lineWidth=1;c.stroke()
  })
 })
}
function falling(c,f,type,count,boost=1){
 local(c,()=>{
  const intensity=type==='ash'?2.7:type==='sun'?.76:1
  for(let i=1;i<=count;i++){
   const k=hash(i+7),d=.25+k*k*1.3
   const size=type==='snow'?3:type==='sun'?2.4:type==='ash'?2.8:11
   const r=size*(.45+d)*(.55+hash(i+4))
   const vx=type==='sun'?-.5:type==='ash'?1:type==='snow'?4:11
   const x=((hash(i+347)*1700-f*d*vx*intensity+sin(f*.038+i)*37)%1700+1700)%1700-200
   const y=((hash(i+245)*920+f*d*(type==='sun'?-1.2:type==='ash'?-4.1:2.7)+cos(i+f*.067)*13)%920+920)%920-100
   if(x< -30||x>1310||y< -35||y>755)continue
   c.globalAlpha=sat((.42+.36*sin(i+f*.09))*boost)
   if(type==='sun'||type==='snow'||type==='ash')dot(c,x,y,r,type==='sun'?'#fff9c9':type==='ash'?'#ffe38a':'#f3fcff')
   else local(c,()=>{
    c.translate(x,y);c.rotate(f*.074*(.4+k)+i)
    c.scale(.25+abs(cos(i+f*.13))*.8,1)
    c.fillStyle=type==='spring'?(i%2?'#ffc2d5':'#fff4f0'):type==='summer'?'#93c04c':i%2?'#ff7925':'#f6361e'
    c.beginPath();c.moveTo(0,-r);c.bezierCurveTo(-1.2*r,-.7*r,-.58*r,.64*r,0,r)
    c.bezierCurveTo(.85*r,.42*r,.88*r,-r,0,-r);c.fill()
   })
  }
 })
}
function rain(c,f,strength=1){
 local(c,()=>{
  c.strokeStyle='#dff7ff';c.lineCap='round'
  for(let i=0;i<160;i++){
   const d=hash(i)*.9+.25,x=(hash(i+5)*1490-(f*d*6)%1490+1490)%1490-80
   const y=(hash(i+83)*1000+f*d*46)%1000-130
   c.lineWidth=.6+d*d*1.4;c.globalAlpha=strength*(.12+d*.22)
   c.beginPath();c.moveTo(x,y);c.lineTo(x-9*d,y+68*d);c.stroke()
  }
 })
}
function debris(c,f,x,y,kind,life=28,n=48){
 if(f<0||f>life)return
 local(c,()=>{
  const k=f/life
  for(let i=0;i<n;i++){
   const a=TAU*hash(i+136),v=(40+hash(i+2)*640)*sqrt(k)
   const r=(1-k)*(.6+hash(i+8)**2*(kind==='rock'?22:6))
   c.globalAlpha=sat((1-k)*1.5)
   const u=x+v*cos(a),w=y+v*.66*sin(a)+320*k*k-160*k
   if(kind==='rock')local(c,()=>{
    c.translate(u,w);c.rotate(a+f*.14)
    c.fillStyle='#252439'
    c.beginPath();c.moveTo(-r,0);c.lineTo(r*.4,-r*.75);c.lineTo(r,r*.2);c.lineTo(r*.7,r);c.closePath();c.fill()
    c.fillStyle='#6ac3eb';c.beginPath();c.moveTo(-r,0);c.lineTo(r*.4,-r*.75);c.lineTo(r,r*.2);c.closePath();c.fill()
   })
   else dot(c,u,w,r,kind==='gold'?'#ffe6a1':'#dbf8ff')
  }
 })
}
function speed(c,f,amount,radial=false){
 local(c,()=>{
  for(let i=0;i<105;i++){
   const y=hash(i)*720,x=(1600+hash(i+200)*1600-f*(50+i%7*15)%1600)%1600
   const len=40+hash(i+555)*450
   c.fillStyle=i%4===0?'#2d2540':'#ffffee'
   c.globalAlpha=sat(amount)*(.06+hash(i+600)*.32)
   c.beginPath()
   if(radial){
    const a=i*2.401,r=(.8+sin(f*.6+i)*.13)*420
    c.moveTo(640+1.7*cos(a)*r,360+sin(a)*r)
    c.lineTo(640+1.7*cos(a+.002)*(r+len),360+sin(a+.002)*(r+len))
    c.lineTo(640+1.7*cos(a-.01)*(r+len),360+sin(a-.01)*(r+len))
   }else{c.moveTo(x,y);c.lineTo(x+len,y-1.1);c.lineTo(x+len,y+hash(i+346)*2.4)}
   c.fill()
  }
 })
}
function ribbon(c,f,strength,color,thick=1){
 local(c,()=>{
  c.globalAlpha=sat(strength)
  c.strokeStyle=color;c.lineWidth=thick;c.lineCap='round'
  c.beginPath()
  for(let i=0;i<=120;i++){
   const x=i/120,y=390+sin(x*6.8+f*.073)*137+cos(x*2.45+f*.103)*197
   c.lineTo(x*1400-60,y)
  }
  c.stroke()
 })
}
function beam(c,f,t,intensity){
 const x=640+cos(f*.047)*50,y=319+sin(f*.038)*45
 local(c,()=>{
  c.globalCompositeOperation='screen';c.lineCap='round'
  for(let k=0;k<2;k++)for(let i=0;i<14;i++){
   c.beginPath()
   for(let j=0;j<=48;j++){
    const q=j/48,theta=k*PI+q*4.4+t*3.5+i*.013
    const r=(740-q*680)*(1+.07*sin(i*7.6+q*14))*(1.12-t*.79)
    c.lineTo(x+1.48*cos(theta)*r,y+sin(theta)*r)
   }
   c.strokeStyle=k===0?'#ff8d24':'#34dbff'
   c.lineWidth=i===0?38:hash(i)*10+.5
   c.globalAlpha=intensity*(i===0?.24:.65);c.stroke()
  }
 })
 halo(c,x,y,180+340*t,t*.82)
}
module.exports={sat,smooth,mix,hash,local,wash,dot,halo,glint,birds,falling,rain,debris,speed,ribbon,beam}
