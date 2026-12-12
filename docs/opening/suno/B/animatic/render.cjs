// Render dari direktori paket lokal. Audio tetap dimulai pada sampel nol.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const {createCanvas,loadImage} = require('@napi-rs/canvas')
const plan = require('./plan.cjs')
const {composite} = require('./stage.cjs')
const root=path.resolve(process.env.FILM||'.')
const full=p=>path.resolve(root,p)
const L=2160, audio=full('../Nidome-no-Hikari-B.mp3')
const {createHash}=require('node:crypto')
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const id='66f7051a6a027118717c81fdd0c932e848c717ea7d16088a8bc31288f00b81d4'
const dest=process.argv[2]||'Cahaya-Kedua-B.mp4'
const width=Number(process.env.WIDTH)||1920, height=width*9/16
if(plan[0][0]!==0||plan.at(-1)[0]!==L||plan.some(([a],i)=>i>0&&a<=plan[i-1][0]))throw Error('Urutan frame tidak valid')
if(sha(audio)!==id)throw Error('Rekaman bukan master B')
const film=createCanvas(width,height)
const ctx=film.getContext('2d')
const stills={}
async function assets(){
 for(let i=1;i<=17;i++){
  const pict=await loadImage(path.join(__dirname,'art/s'+i+'.png'))
  const cw=pict.width/3,ch=pict.height/3
  for(let j=0;j<9;j++){
   const cel=createCanvas(544,306),c=cel.getContext('2d')
   c.imageSmoothingQuality='high'
   const crop=(ch-9)*16/9
   c.drawImage(pict,((j%3)+.5)*cw-crop/2,(Math.floor(j/3)+.5)*ch-(ch-9)/2,crop,ch-9,0,0,544,306)
   if(i===12){
    // Buang latar magenta sambil mempertahankan garis merah anggur.
    const data=c.getImageData(0,0,544,306),p=data.data
    for(let b=0;b<p.length;b+=4){
     let k=Math.min(p[b],p[b+2])-p[b+1]
     if(k<45)continue
     const mix=Math.min(1,(k-45)/155)
     p[b+3]=255*(1-mix)
     if(mix>0){p[b+2]=Math.min(p[b+2],p[b+1]+24);p[b]=Math.min(p[b],p[b+1]+80)}
    }
    c.putImageData(data,0,0)
   }
   stills[i*10+j+1]=cel
  }
 }
}
function frame(f){
 const n=plan.findIndex(v=>v[0]>f)-1
 if(n<0)throw Error('Di luar timeline')
 ctx.save()
 ctx.scale(width/1280,height/720)
 ctx.imageSmoothingQuality='high'
 composite(ctx,stills,plan[n],plan[n+1][0],f)
 ctx.restore()
}
async function render(){
 await assets()
 if(dest==='stills'){
  fs.mkdirSync(full('checks'),{recursive:true})
  const list=process.argv.slice(3).map(Number)
  for(const i of list.length?list:plan.slice(0,-1).map(r=>r[0])){frame(i);fs.writeFileSync(full('checks/f'+i+'.jpg'),film.toBuffer('image/jpeg',92))}
  return
 }
 const args=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-framerate','24','-i','pipe:0','-i',audio]
 for(const sub of ['ja-id','id','ja'])args.push('-i',path.resolve(__dirname,'../B-'+sub+'.srt'))
 args.push('-map','0:v','-map','1:a','-map','2','-map','3','-map','4','-vf','unsharp=5:5:0.48:3:3:0.12,scale=out_color_matrix=bt709,format=yuv420p',
 '-c:v','libx264','-crf',width>=1920?'16':'19','-preset',width>=1920?'fast':'veryfast','-threads','8','-tune','animation','-g','48',
 '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-af','apad=whole_len=4320000,atrim=end_sample=4320000',
 '-c:s','mov_text','-metadata:s:s:0','handler_name=Jepang + Indonesia','-metadata:s:s:1','handler_name=Indonesia','-metadata:s:s:1','language=ind','-metadata:s:s:2','handler_name=日本語','-metadata:s:s:2','language=jpn','-disposition:s:0','default','-disposition:s:1','0','-disposition:s:2','0','-metadata','title=WaifuMon: Rival Kaldera — 二度目の光','-movflags','+faststart',full(dest))
 const ff=spawn(process.env.FFMPEG||'ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(ff,'close')
 const t=Date.now()
 for(let f=0;f<L;f++){
  frame(f)
  if(!ff.stdin.write(Buffer.from(film.data())))await once(ff.stdin,'drain')
  if(f%240===0)console.log(f,Math.round((Date.now()-t)/1000)+' s')
 }
 ff.stdin.end()
 if((await done)[0]!==0)throw Error('Ekspor gagal')
 console.log('Selesai',L,Date.now()-t)
}
render().catch(e=>{console.error(e);process.exitCode=1})
