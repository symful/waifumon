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
const html=fs.readFileSync(path.join(__dirname,'../layar.html'),'utf8').replaceAll('Cahaya-Kedua-B.mp4','Cahaya-Kedua-Ayame.mp4')
fs.writeFileSync(path.join(root,'Tonton-Ayame.html'),html.replace('/*TRACKS*/[]',JSON.stringify(tracks)))
