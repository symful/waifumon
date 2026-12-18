// The atlas uses the same 8 px world cells as the other interiors.
export function paintBabelRoom(c,scene,atlas,stairs){
  const slot=scene.area.babel,w=atlas.width/3,h=atlas.height/3;
  c.save();
  c.imageSmoothingEnabled=true;
  c.drawImage(atlas,w*(slot%3)+1,h*Math.floor(slot/3)+1,w-2,h-2,0,0,scene.width,scene.height);
  const tile=stairs.width/3;
  for(const {point:[col,row],sign,lift,label} of scene.exits){
    if(!sign)continue;
    const x=col*8+4,y=row*8+4,frame=lift?2:label==='Naik'?1:0;
    c.fillStyle='#30162655';c.beginPath();c.ellipse(x,y+9,22,6,0,0,Math.PI*2);c.fill();
    c.drawImage(stairs,frame*tile,0,tile,stairs.height,x-22,y-17,44,33);
    const half=Math.max(13,sign.length*3+2);
    c.fillStyle='#462a23';c.fillRect(x-half-1,y-30,half*2+2,14);
    c.fillStyle='#e2ab54';c.fillRect(x-half,y-29,half*2,12);
    c.fillStyle='#192c40';c.fillRect(x-half+1,y-28,half*2-2,10);
    c.textAlign='center';c.fillStyle='#fff3c8';c.font='bold 9px monospace';
    c.fillText(sign,x,y-20,half*2-3);
  }
  c.restore();
}

// A small status lamp is attached to the stair, not to the viewport.
export function paintLocks(c,scene,dx,dy,done){
  for(const door of scene.exits){
    if(!door.requires)continue;
    const x=door.point[0]*8+4-dx,y=door.point[1]*8+4-dy;
    for(const side of [-16,16]){
      c.fillStyle='#3f251e';c.fillRect(x+side-3,y+6,7,7);
      c.fillStyle=done(door.requires)?'#2efc9e':'#ff5035';c.fillRect(x+side-2,y+7,5,5);
      c.fillStyle='#fffad0';c.fillRect(x+side-1,y+8,2,1);
    }
  }
}

const ink='#202342',gold='#ffc25c',light='#fff3c8',sea='#2af8cf',iris='#bfa3ff';
const clamp=x=>Math.min(1,Math.max(0,x));

// Keep the old effect coordinates local to each altar, anchored at its base.
export function paintAltar(c,boss,room,p,time,solved,elapsed,shots,beam){
  function rect(x,y,w,h,col){
    c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(x,y,u,v,col,width=1){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function disc(x,y,r,col,h=r){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill();
  }
  function arc(x,y,r,col,h=r){
    c.lineWidth=1;c.strokeStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.stroke();
  }
  function jewel(x,y,r,col){
    for(let j=-r;j<=r;j++){
      const d=Math.floor((r-Math.abs(j))*.67);
      rect(x-d-1,y+j,2*d+3,1,ink);rect(x-d,y+j,d+1,1,j<0?light:col);
      rect(x+1,y+j,d,1,j<0?col:'#4466aa');
    }
  }
  function spark(x,y,col){
    rect(x-2,y,5,1,col);rect(x,y-2,1,5,col);rect(x,y,1,1,light);
  }
  function marker(x,y,col){
    y+=Math.sin(time*4)*1.6;
    for(let k=0;k<6;k++){rect(x-6+k,y+k,13-2*k,1,ink);if(k>0)rect(x-5+k,y+k,11-2*k,1,col);}
  }
  const glow=solved?sea:gold, t=solved?clamp(elapsed/1.2):0;
  if(room<=6){
    disc(192,81,35,'#19182a80',6);
    rect(164,73,56,9,ink);rect(165,73,54,3,gold);rect(163,80,58,2,gold);
    for(let i=0;i<4;i++)rect(173+i*12,77,3,2,glow);
  }
  if(room===1){
    rect(169,33,46,40,ink);rect(171,35,42,36,gold);rect(173,37,38,32,ink);
    jewel(192,52,10,sea);
    const x=192-33*t;
    rect(x-20,35,40,36,ink);rect(x-18,37,36,32,'#ad6636');rect(x-15,40,30,26,'#65434a');
    disc(x,53,12,ink);disc(x,53,10,gold);disc(x,53,8,'#965033');
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+(solved?t*3:time*.3);
      line(x,53,x+Math.cos(a)*10,53+Math.sin(a)*10,light,2);
    }
    disc(x,53,4,ink);disc(x,53,2,glow);
  }
  if(room===2){
    for(let i=0;i<3;i++){
      const x=174+18*i,v=4+Math.sin(time*3+i)*2+t*(22-i*4);
      rect(x-7,36,14,37,ink);rect(x-5,40,10,31,'#184763');rect(x-4,70-v,8,v,glow);
      rect(x-4,69-v,8,2,light);rect(x-8,34,16,4,gold);rect(x-7,37,14,1,light);
      for(let j=0;j<3;j++)rect(x-5,46+j*7,4,1,light);
      if(solved)spark(x+Math.sin(time+i)*4,30-(15*time+i*5)%14,sea);
    }
  }
  // Proyeksikan perpindahan lift (x, y, z) ke lantai dan ketinggian layar.
  if(room===3){
    for(const x of [169,215]){
      rect(x-2,29,5,45,ink);rect(x,30,1,44,iris);
      disc(x,32,5,ink);disc(x,32,3,gold);
    }
    const y=68-31*t;
    rect(165,y,54,6,ink);rect(166,y,52,2,light);rect(166,y+3,52,2,iris);
    jewel(192,y-10,9,glow);
    if(p.lift&&t>0&&t<1){
      const [u,v,w]=p.lift;
      const scale=21*Math.sin(t*Math.PI)/(Math.hypot(u,v,w)||1);
      const liftX=(u-v*.45)*scale,liftY=-(w+v*.5)*scale;
      const x=192+liftX,y=68+liftY;
      disc(x,y,19,ink,6);disc(x,y,17,iris,4);arc(x,y,14,light,3);
    }
  }
  if(room===4){
    rect(171,32,42,41,ink);rect(174,34,36,38,'#14384e');
    for(let i=0;i<6;i++)rect(174+i*6,34,3,37*(1-t),gold);
    for(let i=0;i<3;i++)jewel(180+i*12,51-13*t,7,glow);
    rect(169,30,46,4,gold);rect(170,31,44,1,light);
    if(solved){arc(192,61,11,sea,6);spark(192,60,light);}
  }
  if(room===5){
    const a=time*1.45;
    for(let i=0;i<3;i++){
      const phase=a+i*2*Math.PI/3;
      const x=192+(1-t)*Math.cos(phase)*24+t*(i-1)*23;
      const y=51+(1-t)*Math.sin(phase)*12+Math.sin(time*3)*2-t*(i===1?12:0);
      if(t===1)line(192,70,x,y,light,1.5);
      jewel(x,y,14,[iris,sea,gold][i]);spark(x-4,y-6,light);
    }
    arc(192,68,27,glow,4);
  }
  if(room===6){
    const [dx,dy]=beam, len=Math.hypot(dx,dy)||1;
    const x=192+dx/len*88,y=58-dy/len*88;
    disc(x,y,10,ink);disc(x,y,8,gold);disc(x,y,6,ink);disc(x,y,4,t===1?sea:'#c6454c');
    line(114,97,192,58,'#1470a9',5);line(114,97,192,58,light,2);
    if(t>0){
      line(192,58,192+t*(x-192),58+t*(y-58),sea,5);
      line(192,58,192+t*(x-192),58+t*(y-58),light,2);
      spark(192+t*(x-192),58+t*(y-58),light);
    }
    jewel(114,97,10,iris);jewel(192,58,17,glow);arc(192,58,14,light);
    if(t===1)arc(x,y,11+Math.sin(time*6)*2,sea);
  }
  if(room===7){
    const won=solved&&shots===3;
    const shake=solved&&elapsed<2.1&&elapsed%.64<.19?Math.sin(time*70)*3:0;
    const y=won?88:78+Math.sin(time*2.6)*3;
    disc(192,95,36,'#18132c80',7);
    c.drawImage(boss,Math.round(151+shake),Math.round(y-52),82,82);
    if(!solved){
      arc(192,69,48,iris,35);arc(192,69,50,'#a3ecff',36);
      for(let i=0;i<3;i++)jewel(192+49*Math.cos(time+2.094*i),69+35*Math.sin(time+2.094*i),6,iris);
      if(elapsed<1){
        const k=Math.sin(elapsed*Math.PI);
        disc(p.x+(192-p.x)*k,p.y-20+(101-p.y+20)*k,5,gold);
        if(k>.88)arc(192,100,10+Math.sin(time*9)*5,light);
      }
    }else if(!won){
      const a=clamp((elapsed-shots*.64)/.52);
      const x=p.x+(192-p.x)*a,y=p.y-20+(72-p.y+20)*a;
      line(p.x,p.y-20,x,y,sea,3);disc(x,y,5,light);
      if(a>.76)for(let j=0;j<8;j++)spark(192+Math.sin(j*.785)*a*32,72+Math.cos(j*.785)*a*30,gold);
    }
    rect(160,16,64,7,ink);for(let j=0;j<3;j++)rect(162+j*20,18,19,3,j<3-shots?glow:'#604659');
    if(won)jewel(192,42+Math.sin(time*3)*2,10,gold);
  }
  if(room&&room<7&&!solved)marker(192,18,gold);
  if(solved)for(let i=0;i<16;i++){
    const step=(time*.58+i*.134)%1;
    const x=192+Math.sin(i*11.7+time*.6)*52,y=92-step*64;
    if(i%4===0)spark(x,y,light);else rect(x,y,2,2,sea);
  }
}
