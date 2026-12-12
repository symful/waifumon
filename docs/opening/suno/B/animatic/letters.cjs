'use strict'
const {smooth,local,glint,halo}=require('./effects.cjs')
const {PI,sin,cos}=Math
function note(c,f){
 local(c,()=>{
  c.translate(640,376);c.rotate(-.095)
  c.globalCompositeOperation='multiply';c.textAlign='center'
  c.fillStyle='#39243a';c.font='bold 111px "Yu Gothic"'
  for(let i=0;i<4;i++){
   c.globalAlpha=(i<=1?.18:.42)+smooth((f-469-i*1.5)/14)*.47
   c.save()
   c.translate(117*(i-1.5),2*sin(i*2))
   c.rotate(.035*cos(3*i))
   c.fillText('待ってる'[i],0,23)
   c.restore()
  }
  c.strokeStyle='#6d4241';c.lineWidth=2.6
  c.globalAlpha=.65
  c.setLineDash([7,9])
  c.beginPath();c.moveTo(-237,71);c.quadraticCurveTo(0,50,237,72);c.stroke()
 })
 halo(c,280+(f-470)*19,260,450,.28)
}
function compass(c,x,y,r,angle){
 local(c,()=>{
  c.translate(x,y);c.rotate(angle)
  c.lineWidth=2;c.strokeStyle='#244368';c.fillStyle='#fff0bb'
  for(const scale of [.72,.8]){
   c.beginPath();c.arc(0,0,r*scale,0,2*PI);c.stroke();c.strokeStyle='#ffe79e'
  }
  for(let j=0;j<8;j++){
   const v=j%2?r*.58:r
   c.beginPath();c.moveTo(-r*.076,0);c.lineTo(0,-v);c.lineTo(r*.076,0);c.closePath()
   c.fill();c.stroke()
   c.fillStyle='#ecae54';c.beginPath();c.moveTo(0,-v);c.lineTo(r*.058,0);c.lineTo(0,0);c.fill()
   c.fillStyle='#fff0bb';c.rotate(PI/4)
  }
 })
}
function logo(c,f){
 const t=f-2084
 local(c,()=>{
  c.translate(640,251)
  const size=1+.10*Math.exp(-t/5.5)
  c.scale(size,size)
  const navy='#153455',cream='#fff9e5'
  c.lineJoin='round';c.textAlign='center'
  const title='WaifuMon'
  c.font='bold italic 157px Georgia'
  const g=c.createLinearGradient(0,-104,0,30)
  g.addColorStop(0,'#fffefa');g.addColorStop(.54,'#fff6d0');g.addColorStop(1,'#f3b65d')
  c.lineWidth=18;c.strokeStyle=navy;c.strokeText(title,0,33)
  c.lineWidth=12;c.strokeStyle='#d5a351';c.strokeText(title,0,28)
  c.lineWidth=8;c.strokeStyle=navy;c.strokeText(title,0,28)
  c.fillStyle=g;c.fillText(title,0,28)
  c.translate(0,14)
  c.font='bold 34px Georgia'
  c.fillStyle=navy
  c.beginPath();c.moveTo(-344,56);c.lineTo(344,56);c.lineTo(305,110);c.lineTo(-305,110);c.fill()
  c.fillStyle=cream;c.fillText('R I V A L   K A L D E R A',0,95)
  compass(c,-325,82,37,-.1-.45*Math.exp(-t/10))
  compass(c,325,82,37,.1+.45*Math.exp(-t/10))
  glint(c,-342,-83,27+5*sin(t*.14),.98)
  glint(c,347,17,25,.85)
  if(t>5&&t<48)halo(c,-360+(t-5)*17,-45,145,.47*sin((t-5)*Math.PI/43))
 })
}
module.exports={note,logo,compass}
