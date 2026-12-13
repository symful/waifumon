'use strict'
const {brush,edge,gold,white,peak,sw,mix}=require('./studio.cjs')
const {actorPass}=require('./light.cjs')
const {actor}=require('./cast.cjs')
const {halo,glint,debris,falling,hash,speed,wash}=require('../effects.cjs')
const {sin,cos,PI,abs}=Math
function runPlan(f,close=false){
 const chase=sw(f,1201,1292),pass=sw(f,524,571)
 const last=f>=1201
 const k=close?1.29:.427
 const first=f<773
 const mc=close?181:last?240+chase*224:first?88+pass*159:175+sw(f,773,806)*127
 const a=close?881:last?871-71*chase:first?564+pass*275:729+sw(f,773,806)*72
 return [[15,mc,k,f+(mc-175)/(71*k)],[6,a,k,f+(last?4.73:2.33)+(a-614)/(71*k)]]
}
function bridge(c,f,close=false){
 const {p,l,at,e,line,shape,grad}=brush(c)
 const t=f-(f<773?524:f<1201?773:1201),d=t*71*.427
 const season=f<1201?0:Math.min(3,Math.floor((f-1201)/25))
 if(!close){
  // Tiga bidang memiliki kecepatan berbeda dan tetap bersambung saat musim berganti.
  for(let j=-1;j<12;j++)at(129*j-d%129,622,0,()=>{
   p('M0 0H130V102H0Z',grad(0,0,0,100,'#512e2b','#a05b38','#dc995d','#723e30'),'#462737',2.2)
   for(let k=0;k<6;k++)l('M8 '+(8+k*16)+'q59 -8 109 0','#42203469',1.62)
   for(let k of [7,117])e(k,9,3,4,'#4a2e32')
   if(season===3)p('M0 0H129L113 16L85 6L61 14L13 7Z','#ddf3fa')
  })
  for(let j=0;j<6;j++)at(j*302-d*.68%302,613,0,()=>{
   p('M-17 19L-12 -160L14 -165L15 19Z','#75372f','#392136',3)
   p('M-15 -141L19 -143L18 -112L-15 -110Z','#bd7751',edge,2)
   l('M-15 -131L14 -133 M-13 -123L12 -125','#edb981',3)
   l('M0 -138 Q151 -84 302 -138','#45243a',8)
   l('M0 -140 Q151 -86 302 -140','#f5b676',3.5)
  })
 }
 const data=runPlan(f,close)
 if(!close)for(let [id,x,k,q] of data)e(x+4,665,139+17*sin(q*PI/4),9,'#1c0e2482')
 actorPass(c,f,a=>{
  for(let [id,x,k,q] of data){
   const girl=id===6
   const z=sw(f,girl?1295:1309,girl?1320:1338)
   const turn=peak(f,girl?1252:1274,9)
   const look=close?(girl?1.1:-.7):.73
   actor(a,id,f,x,close?211:667-1313*k,k,{stride:1,step:q,legs:true,
    lean:.22+.037*sin(f*.096+id)+.023*turn,tilt:-.071+.028*sin(q*.33),wind:.84+.102*sin(.2*f),yaw:close?.96-.78*z:.98-.59*turn,spin:close?.73-.25*z:.874,
    smile:close?.44+.5*z:girl?.7:.06+.68*turn,tense:girl?.02:.61*(1-z)*(1-turn),
    blink:peak(f,girl?1247:1271,2.2)+peak(f,girl?1329:1314,2.1),
    talk:close?.16+.48*sin(f*.34+id)**2:girl&&f<571?.24+.16*sin(.32*f):.1+.12*turn,gaze:close?look*(1-2*z):.47-turn*(girl?1.3:.33)})
  }
 })
 if(!close){
  for(let j=0;j<3;j++)at(j*673-149-d*1.52%673,586,0,()=>{
   p('M0 166L13 -18L61 -19L56 165Z','#401e30',edge,3)
   l('M12 5L60 3 M12 18L60 16 M12 28L60 29','#a86645',7)
  })
  speed(c,f,.19)
 }
 falling(c,f,['spring','summer','autumn','snow'][season],season===3?146:22,1)
}
function arena(c,f){
 const {p,l,e,grad,fill,line,shape,at}=brush(c)
 const load=peak(f,1972,9),fire=sw(f,1975,1994),release=sw(f,1998,2029)
 const burst=sw(f,1985,2034)
 const focus=f<1974,palms={}
 const k=focus?.83:.399
 if(!focus)for(let j of [1,-1])e(640+j*349,663,139,14,'#4f243e78')
 actorPass(c,f,a=>{
  for(let s of [1,-1]){
   const spin=.33-.12*load+.54*fire
   actor(a,s===1?15:6,f,640-s*(focus?332:408),focus?160:667-1313*k,k,{mirror:s<0,legs:true,stance:161,
    crouch:68*load,lean:-.15*load+.31*fire-.13*release,yaw:.58+.35*fire,spin,tilt:-.06-.2*fire+.15*load,
    wind:.33+.55*fire,tense:.87-.3*release,gaze:.87,smile:-.24+.85*release,talk:.58*peak(f,1996,11),
    left:[-285+556*fire,294-196*fire-94*peak(f,1986,5),-2.32+.71*fire,.92-.86*fire,222,1.18,[-1,1.35,.28]],
    prop(left){
     const m=a.getTransform(),z=1280/a.canvas.width
     const x=left[0]+102,y=left[1]-51
     palms[-s]=[z*(m.a*x+m.c*y+m.e),z*(m.b*x+m.d*y+m.f)]
    },
    right:[271-316*fire,256+72*fire,-.52-.36*load,.59]})
  }
 })
 if(f>=1985){
  for(let s of [-1,1]){
   const hot=s<0, color=hot?'#ff762c':'#42c9fa'
   const q=burst,detach=sw(f,1990,1998)
   const pt=u=>[640+s*(233*(1-u)*cos(PI*2.47*u)),226+235*sin(PI*u)-205*u+s*96*sin(PI*2.5*u)]
   const outer=[],inner=[]
   for(let j=0;j<=60;j++){
    const u=q-j*.01
    if(u<0)break
    const [x,y]=pt(u),[v,w]=pt(u-.006)
    const h=(1-j/61)*(.7+.3*sin(56*u+f*.27))*55
    const d=Math.hypot(x-v,y-w)
    outer.push([x+h*(w-y)/d,y+h*(x-v)/d])
    inner.push([x-h*(w-y)/d,y-h*(x-v)/d])
    if(j%3===0){
     const a=(f+j)*1.7
     e(x+h*cos(a)*2,y+h*sin(a)*2,h*.35,h*.13,color,null,0,a*.11)
    }
   }
   const [x,y]=pt(q).map((v,i)=>mix(palms[s][i],v,detach))
   if(outer.length>1&&detach>.01){
    c.save();c.globalAlpha=detach
    fill(color,...outer,...inner.reverse())
    line(hot?'#ffd77b':'#b8fdff',4,...outer)
    line('#ffffef',10,...outer.map((z,j)=>z.map((v,k)=>(v+inner[inner.length-j-1][k])/2)))
    c.restore()
   }
   const charge=sw(f,1984,1991)
   e(x,y,32*charge,32*charge,white);halo(c,x,y,226,.97*charge,color)
  }
  speed(c,f,.53*peak(f,2013,14),true)
  debris(c,f-2017,644,209,'gold',29,88)
  halo(c,640,162,1532,sw(f,2013,2045),'#fff6c3')
 }
}
// Kamera sejajar sol sepatu. Titik pijak memakai posisi pelari yang sama dengan sudut lebar.
function tracking(c,f){
 const {p,e,at,grad,line}=brush(c)
 const [id,x,k,q]=runPlan(f)[1]
 const rate=1.55, feet=667
 const {leg}=require('./limbs.cjs')
 const {palettes}=require('./studio.cjs')
 const y=feet-1313*rate,hip=585+18*sin(q*PI/4)-6*cos(q*PI/4)
 const d=q*71*rate,dx=d%329
 for(let j=-1;j<6;j++)at(j*329-dx,513,0,()=>{
  p('M0 0H330L329 212H0Z',grad(0,0,0,191,'#572c32','#a85a36','#ffe49b','#863c32'),'#251530',6)
  p('M0 8H329L302 25L92 27L73 16Z','#ffc880')
  for(const d of [19,304])e(d,43,9,6,'#4a2431')
  for(let i=0;i<7;i++)line('#48263680',3,[15,51+19*i],[135,32+19*i,280,66+19*i,312,50+19*i])
 })
 for(let j=0;j<4;j++)at(j*581-(d*.69)%581-74,0,0,()=>{
  p('M-32 0H53L34 514H-32Z','#4f2227',edge,4)
  p('M-41 276L50 278L48 330H-39Z','#ba774a',edge,3)
 })
 e(658,670,432,27,'#341d3799')
 actorPass(c,f,layer=>{
  const pen=brush(layer)
  pen.at(586,y,0,()=>{
   for(let s of [1,-1])leg(layer,palettes[id],{step:q,stride:1,sole:true},s,hip)
  },rate)
 })
 for(const side of [0,8]){
  const u=((q+side)%16+16)%16
  if(u>6)continue
  const z=586+rate*(143-71*u)
  for(let n=0;n<21;n++){
   const d=u*(6+hash(n)*33)
   const x=z+cos(.89*n)*d
   const y=664-d*(.44+hash(n+8))*(1-u/6)
   e(x,y,5.5-u*.73,7.8-u*1.2,'#ffdf9e',null,0,n)
  }
 }
 speed(c,f,.38)
 falling(c,f,'spring',44)
}
module.exports={runPlan,bridge,arena,tracking}
