'use strict'
// Lakukan pengukuran selama pemanggilan renderer yang sebenarnya agar pengujian tidak menyalin koreografi.
const fs=require('node:fs'),path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const {hypot,abs,PI,min,max,sin,cos}=Math
const stage=require('./studio.cjs'),limb=require('./limbs.cjs'),portrait=require('./portrait.cjs')
const {stepFoot}=limb,{palettes}=stage
const w=256,h=144,canvas=createCanvas(w,h),c=canvas.getContext('2d')
const dummy=createCanvas(w,h),background=new Proxy({}, {get:()=>dummy})
c.scale(w/1280,h/720)
let now,rows=[],hist=[],avatar
const len=(p,q)=>hypot(...p.map((x,i)=>x-q[i]))
const Span=a=>max(...a)-min(...a)
const point=(c,x,y)=>{
 const t=c.getTransform()
 return [(x*t.a+y*t.c+t.e)*1280/w,(x*t.b+y*t.d+t.f)*720/h]
}
const origSolve=stage.solve
let maximumLegError=0,ankleError=0,legs=0,arms=0,armError=0
// Limb uses the solver captured at load time. Test actual leg targets via the same function and arguments.
const oldLeg=limb.leg
limb.leg=(c,m,o,s,hip)=>{
 const [x,y,r]=stepFoot(o.step,s,o.stride,o.stance,o.fall)
 const start=[s*(57-46*o.stride),hip,s*-42],end=[x,y,s*-42]
 const [a,b,d]=origSolve(start,end,367,358,[1,0,s*.23])
 maximumLegError=max(maximumLegError,abs(len(a,b)-367),abs(len(b,d)-358))
 ankleError=max(ankleError,len(d,end))
 legs++
 if(!o.sole)avatar.knees.push(...b)
 return oldLeg(c,m,o,s,hip)
}
const oldFace=portrait.face
portrait.face=(ctx,m,o)=>{
 avatar.head=point(ctx,0,0)
 avatar.yaw=o.yaw
 avatar.spin=o.spin
 avatar.lid=o.blink||0
 avatar.wind=o.wind
 avatar.lean=o.lean
 avatar.smile=o.smile||0
 avatar.step=o.step
 avatar.stride=o.stride||0
 return oldFace(ctx,m,o)
}
const oldArm=limb.arm
limb.arm=(ctx,m,o,s,z)=>{
 const [a,b,d]=z.world
 arms++
 armError=max(armError,abs(len(a,b)-211),abs(len(b,d)-194))
 const hand=[]
 for(const [i,j] of [[-24,22],[-15,94],[-1,100],[24,85],[-48,49],[27,48]]){
  const r=z.angle,k=m.male?1:.92
  hand.push(point(ctx,z.d[0]+k*(i*s*cos(r)-j*sin(r)),z.d[1]+k*(i*s*sin(r)+j*cos(r))))
 }
 avatar[s<0?'left':'right']={elbow:b,wrist:d,point:point(ctx,...z.d),clench:z.g,angle:z.angle,hand}
 return oldArm(ctx,m,o,s,z)
}
const cast=require('./cast.cjs')
const oldActor=cast.actor
cast.actor=(ctx,id,f,x,y,k,o)=>{
 avatar={id,f,x,y,k,knees:[]}
 const p=oldActor(ctx,id,f,x,y,k,o)
 rows.push(avatar)
 return p
}
const {draw,cuts}=require('./film.cjs')
const {runPlan}=require('./sprint.cjs')
const tests=[]
function gate(label,v){
 tests.push([label,!!v])
 if(!v)console.log('GAGAL',label)
}
for(now=0;now<2160;now++){
 rows=[]
 c.save()
 draw(c,background,now)
 c.restore()
 hist.push(rows)
}
const all=hist.flat(),stats={}
const speed=[],accel=[],jumps=[],lids=[],heights=[]
for(const r of all){
 const {id,f}=r
 if(cuts.includes(f))continue
 const prev=hist[f-1].find(z=>z.id===id)
 if(!prev)continue
 const prev2=!cuts.includes(f-1)&&hist[f-2]?.find(z=>z.id===id)
 for(const side of ['left','right'])for(const key of ['elbow','wrist']){
  const p=r[side][key],q=prev[side][key]
  speed.push([len(p,q),f,id,side,key])
  if(prev2)accel.push([len(p.map((i,k)=>2*q[k]-i),prev2[side][key]),f,id,side,key])
 }
 jumps.push([len(r.head,prev.head)/r.k,f,id])
 lids.push(abs(r.lid-prev.lid))
 heights.push(r.head[1])
}
const order=a=>a.sort((p,q)=>q[0]-p[0]).slice(0,8)
for(let id=1;id<=16;id++){
 const name=palettes[id].name
 const list=all.filter(r=>r.id===id&&(r.f<1514||r.f>=1603))
 const span=k=>Span(list.map(r=>r[k]))
 const pathLen=side=>list.slice(1).reduce((acc,z,j)=>acc+(cuts.includes(z.f)?0:len(z[side].wrist,list[j][side].wrist)),0)
 const a=stats[name]={frames:list.length,first:list[0].f,last:list.at(-1).f,yaw:span('yaw'),tilt:span('lean'),blink:span('lid'),spin:span('spin'),hair:span('wind'),left:pathLen('left'),right:pathLen('right')}
 gate(name+' punya setidaknya 40 frame di luar montase siluet',a.frames>=40)
 gate(name+' menggerakkan tangan relatif terhadap dada lebih dari 90 unit',max(a.left,a.right)>90)
 gate(name+' berganti arah wajah sedikitnya 0,15 pada skala rotasi',a.yaw>.15)
 gate(name+' menggerakkan sumbu tubuh di luar perubahan posisi kamera',a.tilt>.035||a.spin>.22)
 gate(name+' melewati minimal satu kedipan',a.blink>.93)
}
let contact=0,ground=0,slide=0,air=0,bend=0,cycles=0
const fly=[]
for(const [a,b] of [[524,571],[773,806],[1201,1292]]){
 const locked={}
 for(let f=a;f<b;f++){
  for(const [id,x,k,t] of runPlan(f)){
   let planted=0
   for(const s of [1,-1]){
    const phase=t+(s===1?0:8),q=((phase%16)+16)%16
    const [u,v,r]=stepFoot(t,s)
    const tip=r<0?-34:101
    if(q<5){
     const key=[id,s,Math.floor(phase/16)].join('/')
     const tx=x+k*(u+tip*cos(r)-50*sin(r)-tip)+71*.427*(f-a)
     if(!(key in locked)){locked[key]=tx;cycles++}
     slide=max(slide,abs(tx-locked[key]))
     ground=max(ground,abs(v+tip*sin(r)+50*cos(r)-1313))
     planted++
     contact++
    }else{
     bend=max(bend,r)
     fly.push([v+max(-34*sin(r),101*sin(r))+50*cos(r)-1313,f,id])
    }
   }
   if(!planted)air++
  }
 }
}
const diff=order(speed),delta=order(accel),heads=order(jumps),foot=order(fly)
const kinematics={arms,armError,legs,maximumLegError,ankleError,cycles,contact,slide,ground,air,bend,foot,diff,delta,heads,blink:max(...lids)}
console.log(JSON.stringify(kinematics))
gate('Semua panjang lengan tetap',armError<1e-6)
gate('Semua panjang kaki tetap',maximumLegError<1e-6)
gate('Pergelangan dan ujung betis terhubung',ankleError<.1)
gate('Minimal 40 siklus penopang',cycles>=40)
gate('Minimal 150 kontak telapak',contact>=150)
gate('Pivot kaki menapak bergerak kurang dari 0,25 piksel',slide<.25)
gate('Tinggi pijakan berjarak di bawah 0,25 unit',ground<.25)
gate('Ada fase kedua kaki terangkat',air>60)
gate('Kaki berayun tidak masuk ke lantai',foot[0][0]<1)
gate('Ujung kaki memutar sewaktu mulai melayang',bend>1.28)
gate('Tidak ada koordinat non-finit',!JSON.stringify(all).includes('null'))
gate('Batas potongan kronologis',cuts[0]===0&&cuts.every((f,i)=>f<(cuts[i+1]||2160)))
gate('Tidak ada loncatan satu lengan utuh dalam satu frame',diff[0][0]<.55*194)
gate('Perubahan laju siku dan pergelangan di bawah sepertiga lengan bawah per frame kuadrat',delta[0][0]<194/3)
gate('Kelopak melalui posisi antara sebelum menutup',max(...lids)<.5)
gate('Arah kepala Ayame berputar dari profil ke depan',hist[571][0].yaw>.9&&hist[600][0].yaw<.15)
gate('Dua tokoh melintasi pintu arena dengan arah berlawanan',hist[1523][0].x<hist[1523][1].x&&hist[1543][0].x>hist[1543][1].x)
gate('Peran berbalik. MC yang mengulurkan tangan setelah kilas balik',hist[1759].length===1&&hist[1759][0].id===15&&hist[1759][0].right.clench<.1)
gate('Kedua tokoh tetap terpisah di depan kamera setelah meraih tangan',hist.slice(1854,1883).every(r=>r.length===2&&r[1].head[0]-r[0].head[0]>301))
gate('Kelopak MC dan Ayame tidak menutup serempak pada adegan akhir',hist.slice(1854,1883).every(r=>min(...r.map(z=>z.lid))<.5))
gate('Arah langkah mengikuti titik pijak di sepanjang jembatan',hist.slice(1201,1292).every((row,i)=>row.every((r,j)=>!i||r.step>hist[1200+i][j].step)))
gate('Seluruh 2160 frame diperiksa',hist.length===2160)
gate('Ayame mengawali adegan karakter',all[0].id===6)
gate('Aruna muncul di bagian peta',hist[445].some(r=>r.id===1))
gate('Penyelamat di gua adalah Ayame',hist[1048].length===1&&hist[1048][0].id===6)
gate('Bidang burung cahaya bebas dari lapisan aktor',hist.slice(2008,2023).every(r=>!r.length))
gate('Dua tokoh saja pada aksi akhir',hist.slice(1974,2046).filter((_,i)=>i+1974<2008||i+1974>=2023).every(row=>row.length===2&&row.every(z=>[6,15].includes(z.id))))
const margins={}
for (const [a,b,id,side] of [[205,217,11,'right'],[622,663,6,'left'],[1934,1953,6,'left'],[151,157,15,'right'],[1917,1923,15,'right'],[1754,1759,15,'right'],[1044,1049,6,'right']]){
 const samples=hist.slice(a,b+1).map(ms=>ms.find(x=>x.id===id)[side].hand).flat()
 const margin=min(...samples.map(([x,y])=>min(x,y,1280-x,720-y)))
 margins[a]=margin
 gate('F'+a+'–'+b+' siluet telapak dan jari '+palettes[id].name+' berada di dalam bidang',margin>2)
}
const rescue=hist.slice(1084,1138).map(r=>len(r[0].right.point,r[1].right.point))
const bridge=hist.slice(1201,1292)
const gap=r=>r[1].x-r[0].x
gate('Pegangan kedua pergelangan di gua tidak putus',min(...rescue)>42&&max(...rescue)<85)
gate('Pergelangan tangan terangkat ketika Ayame menarik MC',hist[1084][1].right.point[1]-hist[1118][1].right.point[1]>100)
gate('Jarak ke Ayame berkurang sepanjang keempat musim',bridge.every((r,i)=>!i||gap(r)<=gap(bridge[i-1])))
gate('Arah ayunan kaki dua pelari tidak disalin pada fase yang sama',bridge.every(r=>abs((r[0].step-r[1].step+24)%16-8)>.5))
gate('Arah gerak kedua tangan Kirana bergantian ketika memukul', [676,685,693,709].every((f,i)=>{const r=hist[f][0];return (r.left.point[1]-r.right.point[1])*(i%2?-1:1)>95}))
console.log('Batas gambar',margins,'genggaman',min(...rescue),max(...rescue))
const count=tests.filter(t=>t[1]).length
const file=path.resolve(process.env.FILM||'.','audit.json')
fs.writeFileSync(file,JSON.stringify({tests,stats,kinematics,cuts,margins,rescue},(k,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n')
console.log(count,'/',tests.length)
if(count!==tests.length)process.exitCode=1
