'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {createCanvas}=require('@napi-rs/canvas')
const {foot,chain,actor}=require('./motion.cjs')
const {people}=require('./ink.cjs')
const {cuts}=require('./film.cjs')
const {sin,cos,hypot}=Math

assert.equal(cuts[0],0)
assert.equal(cuts.length,47)
assert.ok(cuts.every((f,i)=>Number.isInteger(f)&&f<2160&&(!i||f>cuts[i-1])))
const refs=fs.readFileSync(path.join(__dirname,'referensi.md'),'utf8')
const ids=[...refs.matchAll(/^\| \d+ \| .*?watch\?v=([a-zA-Z0-9_-]+)\).*?(202[4-6])\]/gm)]
assert.equal(new Set(ids.map(x=>x[1])).size,109)
assert.equal(people.filter(Boolean).length,16)

for(let f=0;f<16;f+=.125){
 assert.deepEqual(foot(f,-1),foot(f+8,1))
 if(f>=5)continue
 const [x,y,r]=foot(f,1),p=r<0?-22:65
 const planted=x+p*cos(r)-36*sin(r)+46*f
 const ground=y+p*sin(r)+36*cos(r)
 assert.ok(Math.abs(ground-771)<1e-6)
 assert.ok(Math.abs(planted-(113+p))<1e-6)
}
for(const dir of [-1,1]){
 const [x,y]=chain([0,0],[46,121],125,119,dir)
 assert.ok(Math.abs(hypot(x,y)-125)<1e-7)
 assert.ok(Math.abs(hypot(x-46,y-121)-119)<1e-7)
}
const frame=createCanvas(430,540),c=frame.getContext('2d')
c.lineCap=c.lineJoin='round'
for(let id=1;id<people.length;id++){
 const seen=new Set()
 for(let f=0;f<16;f++){
  c.clearRect(0,0,430,540)
  actor(c,id,f,208,92,.56,{run:true})
  assert.equal(c.getTransform().a,1)
  const pixels=c.getImageData(0,0,430,540).data
  let hash=0
  for(let k=3;k<pixels.length;k+=4)hash=(Math.imul(hash,31)+pixels[k])>>>0
  seen.add(hash)
 }
 assert.equal(seen.size,16,people[id].name)
}
console.log('Lulus. Ada 109 referensi unik, 47 potongan, 16 siluet gerak berbeda per tokoh dan tumpuan kaki konsisten.')
