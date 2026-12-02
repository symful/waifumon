// Efek dan peta memakai resolusi logis yang sama.
const colors={
  Flamethrower:['#c54432','#ff8745','#ffe596'], 'Flare Blitz':['#ec5231','#ffb441','#fff1ae'],
  'Petal Blizzard':['#b44f79','#ec8fac','#ffe3e1'], 'Leaf Storm':['#376854','#8dc956','#e8eda0'],
  'Hydro Pump':['#3376aa','#67d5ed','#e6fff8'], Venoshock:['#80439c','#bc85df','#f6d0ff'],
  Moonblast:['#9b74d1','#f6aedc','#fff3fa'], 'Dragon Claw':['#6754af','#8dcafa','#e2fcff'],
  'Stone Edge':['#846146','#c59259','#f9e2a0'], 'Darkest Lariat':['#483257','#9678ac','#eec0f4'],
  hit:['#ad754d','#ffd480','#fff9d8'],heal:['#529571','#9de9a4','#ecffe2'],
  ball:['#ae3c3c','#e66d52','#fff1d3'],run:['#769389','#c8d6ba','#f8ecd2']
};
function line(ctx,x,y,dx,dy,color,width=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
  ctx.fillStyle=color;
  for(let k=0;k<=n;k++)ctx.fillRect(Math.round(x+dx*k/n),Math.round(y+dy*k/n),width,width);
}
const typeColors={Bug:'#9cae48',Dark:'#75607c',Dragon:'#8b66d1',Electric:'#ebbd35',Fairy:'#e49fcd',Fighting:'#d27851',Fire:'#e86e38',Flying:'#9dbce7',Ghost:'#8f76b4',Grass:'#85b661',Ground:'#bb904f',Ice:'#93d8e1',Normal:'#b5a88d',Poison:'#ab70ba',Psychic:'#e180a0',Rock:'#baab6d',Steel:'#98aaaf',Water:'#61b6df'};
export function animateMove(field,source,target,effect,move){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const canvas=document.createElement('canvas');canvas.width=240;canvas.height=160;canvas.className='move-fx';
  field.append(canvas);
  const ctx=canvas.getContext('2d'), palette=colors[effect]||(move?['#4e4a57',typeColors[move.type]||'#be9e82','#fff1d4']:colors.hit);
  function anchor(el){return [(el.offsetLeft+el.offsetWidth*.5)/field.clientWidth*240,(el.offsetTop+el.offsetHeight*.52)/field.clientHeight*160];}
  const [sx,sy]=anchor(source),[tx,ty]=anchor(target),vx=tx-sx,vy=ty-sy;
  const sign=vx>=0?1:-1, start=performance.now(),tau=Math.PI*2;
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);}
  function spark(x,y,sz,c){rect(x-sz,y,sz*2+1,1,c);rect(x,y-sz,1,sz*2+1,c);}
  function frame(t){
    const u=Math.min(1,(t-start)/560),travel=Math.min(1,u/.72);
    if(u>=1||!canvas.isConnected){canvas.remove();return;}
    ctx.clearRect(0,0,240,160);
    const x=sx+vx*travel,y=sy+vy*travel;
    const [dark,mid,light]=palette;
    if(effect==='Flamethrower'||effect==='Flare Blitz'||effect==='Hydro Pump'){
      for(let i=0;i<24;i++){
        const f=Math.max(0,travel-i/48),off=Math.sin(i*2.5+u*22)*(effect==='Hydro Pump'?2:4);
        const px=sx+vx*f,py=sy+vy*f+off;
        rect(px,py,5,4,i%2?mid:dark);rect(px+1,py,3,2,light);
        if(effect==='Flare Blitz')line(ctx,px,py,-sign*8,2,mid);
      }
    }else if(effect==='Petal Blizzard'||effect==='Leaf Storm'){
      for(let i=0;i<14;i++){
        const f=Math.max(0,travel-i/45),ang=u*18+i*1.7;
        const px=sx+vx*f+Math.cos(ang)*8,py=sy+vy*f+Math.sin(ang)*10;
        line(ctx,px,py,Math.cos(ang)*4,Math.sin(ang)*3,mid,2);rect(px,py,2,1,light);
      }
    }else if(effect==='Venoshock'||effect==='Moonblast'||effect==='ball'){
      const count=effect==='Venoshock'?6:1;
      for(let i=0;i<count;i++){
        const f=Math.max(0,travel-i/24),px=sx+vx*f,py=sy+vy*f-Math.sin(f*Math.PI)*(effect==='ball'?24:8)+Math.sin(i*3)*4;
        const r=effect==='Moonblast'?6:3;rect(px-r,py-r+1,2*r,2*r-2,dark);rect(px-r+1,py-r,2*r-2,r,mid);rect(px-r+2,py-r+1,2,2,light);
        if(effect==='ball')rect(px-r+1,py+1,2*r-2,2,light);
        if(effect==='Moonblast')for(let j=0;j<5;j++)spark(px+Math.cos(u*12+j*tau/5)*10,py+Math.sin(u*12+j*tau/5)*10,1,light);
      }
    }else if(move?.category==='Status'){
      for(let i=0;i<8;i++){
        const a=i*tau/8+u*2,r=7+Math.sin(u*Math.PI)*10;
        spark(tx+Math.cos(a)*r,ty+Math.sin(a)*r-u*5,1,i%2?mid:light);
      }
    }else if(effect==='Stone Edge'){
      for(let i=0;i<6;i++){
        const f=i/5,h=Math.max(0,Math.sin(Math.min(1,Math.max(0,u*2-f))*Math.PI))*16;
        const px=sx+vx*f,py=sy+vy*f+7;
        for(let j=0;j<h;j++){const w=1+Math.floor((h-j)/4);rect(px-w,py-j,w,1,dark);rect(px,py-j,w,1,mid);}
        if(h>2)rect(px,py-h,1,2,light);
      }
    }else if(effect==='Dragon Claw'||effect==='Darkest Lariat'){
      for(let i=0;i<3;i++){
        const a=u*Math.PI*1.7+i*2,px=x+Math.cos(a)*12,py=y+Math.sin(a)*9;
        if(effect==='Darkest Lariat'){
          for(let j=0;j<12;j++)rect(x+Math.cos(a-j/20)*12,y+Math.sin(a-j/20)*9,2,2,j>5?mid:light);
        }else{line(ctx,x+i*4-8,y-10,sign*11,16,mid,2);line(ctx,x+i*4-8,y-10,sign*9,13,light);}
      }
    }else if(effect==='heal'){
      for(let i=0;i<5;i++)spark(tx+Math.sin(i*5)*11,ty+10-u*25+i%3*2,2,i%2?mid:light);
    }else{for(let i=0;i<4;i++)line(ctx,x-sign*i*4,y+i-2,-sign*5,1,i%2?mid:light);}
    if(u>.68 && effect!=='heal' && effect!=='run'){
      const f=(u-.68)/.32;
      for(let i=0;i<8;i++){const a=i*tau/8,r=5+f*12;line(ctx,tx+Math.cos(a)*r,ty+Math.sin(a)*r,Math.cos(a)*3,Math.sin(a)*3,i%2?mid:light);}
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
