'use strict'
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(process.env.FILM||'.')
const parse=s=>s.trim().split(/\r?\n\r?\n/).map(t=>{
 const [,range,...lines]=t.split(/\r?\n/),[a,b]=range.split(' --> ').map(v=>{
  const [h,m,s]=v.replace(',','.').split(':').map(Number)
  return h*3600+m*60+s
 })
 return [a,b,lines.join('\n')]
})
const tracks=['ja-id','id','ja'].map((key,i)=>[
 ['Jepang + Indonesia','Indonesia','日本語'][i],['mul','id','ja'][i],parse(fs.readFileSync(path.join(__dirname,'../../B-'+key+'.srt'),'utf8'))])
const html=fs.readFileSync(path.join(__dirname,'../layar.html'),'utf8').replaceAll('Cahaya-Kedua-B.mp4','Cahaya-Kedua-Pasang.mp4')
fs.writeFileSync(path.join(root,'Tonton-Pasang.html'),html.replace('/*TRACKS*/[]',JSON.stringify(tracks)))
const data=[]
let group=''
for(const line of fs.readFileSync(path.join(__dirname,'visual.md'),'utf8').split(/\r?\n/)){
 if(line.startsWith('## '))group=line.slice(3)
 const hit=line.match(/^- \[x\] \*\*(V\d+) · F(\d+)–(\d+)\*\* +(.+)$/)
 if(hit){
  const [,id,a,b,text]=hit
  if(!group||+a>+b||+b>=2160)throw Error('Rentang di luar film '+id)
  data.push({group,id,start:+a,end:+b,text})
 }
}
if(data.length<100||new Set(data.map(row=>row.id)).size!==data.length)throw Error('Daftar pemeriksaan visual perlu diperiksa')
const review=fs.readFileSync(path.join(__dirname,'tinjau.html'),'utf8')
fs.writeFileSync(path.join(root,'Tinjau-Pasang.html'),review.replace('/*DATA*/[]',JSON.stringify(data)))
console.log('Pemeriksaan visual',data.length)
