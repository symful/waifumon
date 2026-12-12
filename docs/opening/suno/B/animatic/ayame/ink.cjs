'use strict'
const {Path2D}=require('@napi-rs/canvas')
const ink='#291e35', gold='#f7bf64', ivory='#fff7de'
const {cos,sin,PI}=Math
function pen(c){
 function paint(d,fill,stroke,w){
  if(fill){c.fillStyle=fill;c.fill(d)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w||1.15;c.stroke(d)}
 }
 function p(s,fill,stroke,w){paint(new Path2D(s),fill,stroke,w)}
 function l(s,stroke=ink,w){p(s,null,stroke,w)}
 function e(x,y,a,b,col,line,w,r=0){
  let d=new Path2D()
  d.ellipse(x,y,a,b,r,0,PI*2)
  paint(d,col,line,w)
 }
 function at(x,y,r,fn,sx=1,sy=sx){c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy);fn();c.restore()}
 function clip(s,fn){c.save();c.clip(new Path2D(s));fn();c.restore()}
 function grad(x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k))
  return g
 }
 function blossom(x,y,r,n,a,b,ang=0){
  at(x,y,ang,()=>{
   for(let i=0;i<n;i++)at(0,0,i*2*PI/n,()=>{
    p('M0 0Q-8 -8 -3 -13L0 -12Q7 -16 5 -7L0 0',a,'#50314a',.7)
    p('M0 0L-2 -9L2 -5Z',b)
   })
   e(0,0,3.5,3.5,gold,ink,.7);e(-1,-1,1.4,1.4,ivory)
  },r/13)
 }
 return {p,l,e,at,clip,grad,blossom}
}
function mix(a,b,t){return a+(b-a)*t}
function sat(x){return Math.min(1,Math.max(0,x))}
function smooth(v){v=sat(v);return v*v*(3-2*v)}
function sw(f,a,b){return smooth((f-a)/(b-a))}
function peak(f,a,d){return Math.exp(-(((f-a)/d)**2))}
function tween(f,...ks){
 for(let i=2;i<ks.length;i+=2)if(f<=ks[i])return mix(ks[i-1],ks[i+1],sw(f,ks[i-2],ks[i]))
 return ks.at(-1)
}
const people=[
 null,
 ['Aruna','6c334d 391f3a bf6872 286161 203640 c36438 9e5628',3],
 ['Kirana','c34129 642036 ff9860 582e3a 302031 efa82a d78d46',1],
 ['Laras','d5c9cf 826e87 fff4ee 234080 1f2149 ffbd2c 943d2b',0],
 ['Ratih','482a55 271b39 9a5b91 633761 391e49 b36d9d 974fb3',2],
 ['Maira','ffdda0 bb745a fffce1 e8755a 993e4a 2b8779 318f87',1],
 ['Ayame','34314f 191832 666692 294957 162639 ffe4d1 8661a5',2],
 ['Yuzuki','ec9962 a75645 ffdf94 69733b 42372b eed17a 7db245',4],
 ['Akari','a32b35 531b2c ee6c53 602d2c 301f2d d4402c f4883b',4],
 ['Mio','b17cba 69426c e6bad7 244356 132436 804079 ad5c9a',3],
 ['Reina','3f2537 20152b 814851 822236 38182d c83b44 c74a34',2],
 ['Shizuku','8ed1ec 4b739e e4ffff f0f5ff 818cc7 747ed4 539bda',2],
 ['Furina','deeaff 8185c6 ffffff 242759 121337 4e78d4 179dea',3],
 ['Sienna','d17db6 7c4079 ffc3de 46254d 211832 9f3051 91ac4e',2],
 ['Frieren','e9deed a08cb4 fffbfe fff7ea c1a3ac d3a03e 5aa07c',5],
 ['MC','814133 421f2a d17b50 784737 3d272b 66834b 6a9853',0],
 ['Mira','b85237 602133 eb9845 1c3a5d 16182f e49746 55909a',4]
].map((v,i)=>{
 if(!v)return
 const [hair,dark,light,cloth,shade,trim,eye]=v[1].split(' ').map(s=>'#'+s)
 const [skin,shadow,deep]=([1,2,3,4,5,8,10].includes(i)?['#ffc58f','#db795f','#a04c50']:i===16?['#bf7856','#94423e','#5c2938']:['#ffe1cc','#efa296','#be6466'])
 return {i,name:v[0],style:v[2],hair,dark,light,cloth,shade,trim,eye,skin,shadow,deep}
})
module.exports={pen,ink,gold,ivory,mix,sat,smooth,sw,peak,tween,people}
