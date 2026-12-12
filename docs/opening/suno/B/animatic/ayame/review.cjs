'use strict'
const path=require('node:path')
const fs=require('node:fs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {cuts}=require('./film.cjs')
async function compare(){
 const out=path.join(process.env.FILM||'.','checks')
 const requested=process.argv.slice(2).map(Number)
 const frames=requested.length?requested:cuts.map((n,i)=>Math.floor((n+(cuts[i+1]||2160))/2))
 const board=createCanvas(352*3,Math.ceil(frames.length/3)*198),c=board.getContext('2d')
 for(let i=0;i<frames.length;i++){
  const x=(i%3)*352,y=Math.floor(i/3)*198
  c.drawImage(await loadImage(path.join(out,'f'+frames[i]+'.jpg')),x,y,352,198)
  c.fillStyle='#141429a3';c.fillRect(x,y,44,18)
  c.fillStyle='#fff';c.font='14px Arial';c.fillText(String(frames[i]),x+3,y+14)
 }
 fs.writeFileSync(path.join(out,'board.jpg'),board.toBuffer('image/jpeg',94))
}
compare().catch(e=>{console.error(e);process.exitCode=1})
