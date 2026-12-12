'use strict'
const {pen,people,sat,mix,peak,sw,tween}=require('../ayame/ink.cjs')
const {sin,cos,atan2,hypot,sqrt,PI}=Math
const edge='#120f22',gold='#f7ce7e',white='#fff8e6',rim='#d3f5ff'
const skins={day:['#ffe3cf','#dca090','#964955'],amber:['#efac7a','#b4624e','#76333d'],tan:['#bc7252','#743541','#502238']}
const palettes=people.map((a,i)=>{
 if(!a)return
 const [skin,shadow,deep]=skins[i===16?'tan':[1,2,3,4,8,10].includes(i)?'amber':'day']
 const m={...a,skin,shadow,deep,male:i===15}
 if(i===6)Object.assign(m,{hair:'#222443',dark:'#090a21',light:'#45476a',cloth:'#15344c',shade:'#071423',trim:'#ffefdf',eye:'#8454a2'})
 if(i===15)Object.assign(m,{hair:'#733b33',dark:'#1d1525',light:'#b06f52',cloth:'#674036',shade:'#231927',trim:'#415331',eye:'#44744b'})
 return m
})
function brush(c){
 const basic=pen(c),{p,l,e,at,grad,clip}=basic
 const path=(...terms)=>terms.map((k,i)=>typeof k==='string'?k:(i===0?'M':({2:'L',4:'Q',6:'C'})[k.length])+k.join(' ')).join('')
 const fill=(color,...a)=>p(path(...a),color)
 const shape=(color,...a)=>p(path(...a),color,edge,1.15)
 const line=(color,width,...a)=>l(path(...a),color,width)
 function gem(x,y,sz,col){
  at(x,y,.18,()=>{
   e(0,0,10,13,grad(-8,0,9,3,'#9e6737',gold,white,'#cc8939','#61302e'),edge,1)
   e(0,0,7,10,grad(0,-10,1,10,'#131226',col,white),'#47203a',.72)
   e(-2,-4,2,3,'white')
   l('M2 -7Q8 0 2 7','#fff7deae',.8)
  },sz)
 }
 function section(a,b,fn){
  const x=b[0]-a[0],y=b[1]-a[1]
  at(a[0],a[1],atan2(-x,y),()=>fn(hypot(x,y)))
 }
 return {...basic,path,fill,line,shape,gem,section}
}
function vadd(a,b,k=1){return a.map((n,i)=>n+k*b[i])}
const norm=a=>a.map(n=>n/(hypot(...a)||1))
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
// Tiga titik tulang di ruang 3D. Pole mengarahkan siku atau lutut menjauhi sumbu anggota tubuh.
function solve(a,b,l1,l2,pole){
 const d=vadd(b,a,-1),u=norm(d),t=Math.min(l1+l2-.02,Math.max(Math.abs(l1-l2)+.01,hypot(...d)))
 const k=(t*t+l1*l1-l2*l2)/(2*t)
 const h=sqrt(Math.max(0,l1*l1-k*k))
 const v=norm(cross(cross(u,pole),u))
 return [a,vadd(vadd(a,u,k),v,h),vadd(a,u,t)]
}
function project(v){
 const k=3700/(3700-v[2])
 return [v[0]*k,v[1]*k]
}
module.exports={brush,palettes,sat,mix,peak,sw,tween,edge,white,rim,gold,solve,project}
