// Render dari direktori paket lokal. Audio tetap dimulai pada sampel nol.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const {createCanvas,loadImage} = require('@napi-rs/canvas')
const {draw,cuts}=require('./film.cjs')
const root=path.resolve(process.env.FILM||'.')
const full=p=>path.resolve(root,p)
const L=2160, audio=full('../Nidome-no-Hikari-B.mp3')
const {createHash}=require('node:crypto')
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const id='66f7051a6a027118717c81fdd0c932e848c717ea7d16088a8bc31288f00b81d4'
const dest=process.argv[2]||'Cahaya-Kedua-Pasang.mp4'
const width=Number(process.env.WIDTH)||1920, height=width*9/16
if(sha(audio)!==id)throw Error('Rekaman bukan master B')
const film=createCanvas(width,height)
const ctx=film.getContext('2d')
const stills={}
async function assets(){
 stills.title=await loadImage(path.join(__dirname,'malam.png'))
 for(const sheet of [1,2,3,4,5,14]){
  const old=sheet===14, n=old?3:2
  const im=await loadImage(path.join(__dirname,(old?'../art/':'../ayame/latar/')+'s'+sheet+'.png'))
  const x=im.width/n,y=im.height/n,h=Math.min(y-10,(x-10)*9/16),w=h*16/9
  for(let j=0;j<n*n;j++){
   const cel=createCanvas(width,height),c=cel.getContext('2d')
   c.imageSmoothingQuality='high'
   c.drawImage(im,(j%n+.5)*x-w/2,(Math.floor(j/n)+.5)*y-h/2,w,h,0,0,width,height)
   stills[sheet*10+j+1]=cel
  }
 }
}
function frame(f){
 if(!Number.isInteger(f)||f<0||f>=L)throw Error('Di luar timeline')
 ctx.save()
 ctx.scale(width/1280,height/720)
 ctx.lineCap='round'
 ctx.lineJoin='round'
 draw(ctx,stills,f)
 ctx.restore()
}
async function render(){
 await assets()
 if(dest==='stills'){
  fs.mkdirSync(full('checks'),{recursive:true})
  const list=process.argv.slice(3).map(Number)
  for(const i of list.length?list:cuts.map((n,i)=>Math.floor((n+(cuts[i+1]||L))/2))){frame(i);fs.writeFileSync(full('checks/f'+i+'.jpg'),film.toBuffer('image/jpeg',92))}
  return
 }
 const args=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-framerate','24','-i','pipe:0','-i',audio]
 for(const sub of ['ja-id','id','ja'])args.push('-i',path.resolve(__dirname,'../../B-'+sub+'.srt'))
 args.push('-map','0:v','-map','1:a','-map','2','-map','3','-map','4','-vf',"format=rgb24,curves=all='0/0 0.17/0.11 0.35/0.32 0.61/0.72 0.84/0.934 1/1',scale=out_color_matrix=bt709,format=yuv420p",
 '-c:v','libx264','-crf',width>=1920?'15':'19','-preset',width>=1920?'fast':'veryfast','-threads','8','-tune','animation','-g','48',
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
