'use strict'
const {brush,palettes,edge,rim,gold,white,mix,sw}=require('./studio.cjs')
const {face,crown}=require('./portrait.cjs')
const {locks,travel,torso}=require('./wardrobe.cjs')
const {leg,arm,armPose}=require('./limbs.cjs')
const {sin,cos,PI,abs}=Math
function drape(c,m,o){
 const {p,l,line,shape,fill,grad,path,clip,at,e}=brush(c)
 const {step,stride,f,wind:w,spin}=o
 const cyc=step*PI/8,flap=27*cos(2*cyc-1)*stride+14*sin(f*.19)
 if(m.male){
  p('M-97 475Q-122 532 -99 601L-47 626L6 597L64 633L125 591L101 477Z','#43323a',edge,2)
  l('M-100 522Q0 467 114 516M-5 480L1 579L14 597','#251728',3.1)
  return
 }
 const d=115*w+90*stride,q=621+flap*.63
 const left=-185-d,right=169+64*stride
 const outline=path([-90,457],[-125,524,left+63,q-19,left-5,q+72-90*w],[left+31,q+63-89*w,left+72,q+121-111*w,left+106,q+88-82*w],[-5,q+122,18,q+79,55,q+83],[119,q+93,137,q+68,right,q+76-64*stride],[118,552,105,466],[61,465],[-84,461])
 p(outline,grad(left,525,right,685,m.shade,m.cloth,m.shade,m.cloth,m.shade),edge,2.7)
 clip(outline,()=>{
  for(let j=-5;j<=5;j++){
   const a=j*17+spin*21,b=j*34+spin*48-d*(.52-j*.097)+22*stride
   fill(m.shade,[a,463],[a-6,517,b-25,627,b-36,754],[b+20,754],[b+11,552,a+7,540,a,463])
   line('#eeeaff22',1.8,[a+3,469],[a+3,547,b+21,651,b+21,763])
  }
  line(m.trim,3.3,[left-2,q+57-90*w],[left+31,q+48-89*w,left+72,q+106-111*w,left+106,q+73-82*w],[-5,q+107,18,q+64,55,q+68],[119,q+78,137,q+53,right,q+61-64*stride])
 })
}
function actor(c,id,f,x,y,scale,opt={}){
 const m=palettes[id],{p,l,at,grad,line,fill}=brush(c)
 const {stride=0,step=f,mirror=false,legs=!!stride,front=false}=opt
 const q=step*PI/8,run=sin(q+.48)*stride
 const yaw=opt.yaw??(.19+.72*stride)
 const lean=(opt.lean??(.218*stride))+.019*stride*sin(2*q-.95)
 const spin=(opt.spin??(.12+.68*stride))-.105*run
 const swing=sin(.16*f+id)*.42+stride*cos(q*2-1.5)*.49+(opt.tug||0)
 const wind=(opt.wind??(.14+.78*stride))+.047*sin(.14*f-2)
 const hip=585+stride*(18*sin(q*2)-6*cos(q*2))+(opt.crouch||0)
 const o={...opt,step,stride,yaw,spin,lean,f,wind,swing,roll:run*10+(opt.roll||0)}
 const sx=sin(f*.085+id)*2.35-4*run
 const sy=9+cos(f*.123+id)*2.45+3*stride*sin(2*q-1)
 const tilt=(opt.tilt||0)-lean*.68+.018*sin(.127*f)+.027*stride*cos(q*2-.52)
 const pose=[armPose(-1,m,o),armPose(1,m,o)]
 const tx=yaw*15+sx*.56
 at(x,y,0,()=>{
  if(legs)for(const s of [1,-1])leg(c,m,o,s,hip)
  at(0,hip,lean,()=>{
   c.translate(sx,-585)
   at(tx,sy,tilt,()=>locks(c,m,o))
   if(m.male)at(0,0,0,()=>travel(c,m,o),.86+.15*spin,1)
   if(!front)arm(c,m,o,1,pose[1])
   drape(c,m,o)
   at(0,1.44*sin(f*.112),0,()=>torso(c,m,o),1-.21*spin*spin,1)
   if(front)arm(c,m,o,1,pose[1])
   at(tx,sy,tilt,()=>{
    face(c,m,o)
    crown(c,m,o)
   })
   arm(c,m,o,-1,pose[0])
   if(id===6||id===13||id===11||id===4||id===10)at(tx,sy,tilt,()=>{
    const d=-57+35*yaw
    const end=d-66*wind+18*swing
    const y=229+22*cos(.16*f)-61*stride
    fill(m.hair,[d,-3],[d+20,97,end-121,y-29,end+6,y+33],[end-63,y-11,d+33,113,d,-3])
    line(m.dark,1.54,[d,-5],[d+24,94,end-113,y-19,end+6,y+33],[end-64,y-11,d+29,111,d,-3])
    line(m.light,.84,[d+1,33],[d+1,94,end-91,y-18,end-11,y+20])
   })
   if(opt.prop)opt.prop(pose[0].d,pose[1].d,o)
  })
 },mirror?-scale:scale,scale)
 return pose
}
module.exports={actor}
