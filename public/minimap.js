// Satu petak dunia = 8 piksel. Gunakan gambar medan yang sama dengan kamera
// agar pintu, jembatan, perubahan musim dan lantai gua selalu cocok.
const tau=2*Math.PI;
const size=180, center=size/2, radius=84;
const pinArt={
  terminal:'M-5 -4H5V-2Q3 0 5 2V4H-5V2Q-3 0 -5 -2Z',
  home:'M-6 0 0-6 6 0H4V5H1V1H-1V5H-4V0Z',
  shop:'M-6 -2 -4 -5H4L6 -2V0H-6ZM-5 1H-3V4H0V1H5V5H-5Z',
  giftshop:'M-6 -2H-1V0H-6ZM1 -2H6V0H1ZM-5 1H-1V5H-5ZM1 1H5V5H1ZM0 -3Q-7 -3 -4 -6Q-2 -7 0 -3Q2 -7 4 -6Q7 -3 0 -3',
  boutique:'M-6 -3 -3 -5Q0 0 3 -5L6 -3 5 0 3 -1V5H-3V-1L-5 0Z',
  babel:'M0 -7 6 -1H4V5H1V2H-1V5H-4V-1H-6ZM-1 -2V0H1V-2Z',
  hall:'M-6 -4 -3 -1 0 -6 3 -1 6 -4 4 3H-4ZM-4 4H4V5H-4Z',
  cave:'M-6 4 -1 -5 1 -5 6 4H2L0 0 -2 4Z',
  stairs:'M-6 3H-3V0H0V-3H3V-6H6V5H-6Z',
  route:'M0 -6 5 1 0 -1 -5 1ZM-4 2 0 0 4 2 4 5 0 3 -4 5Z'
};
export function minimapPins(scene,areas,x,y,scale,rotation){
  const pins=[];
  for(const {point,to,edge} of scene.exits){
    const dx=(point[0]*8+4-x)*scale,dy=(point[1]*8+4-y)*scale;
    const distance=Math.hypot(dx,dy);
    const route=edge||scene.area.parent===to||(scene.area.type==='cave'&&areas[to].type!=='cave');
    const type=route?'route':['cave','babel'].includes(scene.area.type)?'stairs':areas[to].type;
    if(distance>radius&&!route&&type!=='stairs')continue;
    const angle=Math.atan2(dy,dx)+rotation;
    // Beri ruang untuk huruf utara di sisi cincin.
    const north=rotation-Math.PI/2;
    const r=Math.min(distance,Math.cos(angle-north)>.97?radius-24:radius-10);
    pins.push({x:r*Math.cos(angle),y:r*Math.sin(angle),distance,angle,type:pinArt[type]?type:'home'});
  }
  // Jalur keluar tetap terlihat jika ikon pintu berhimpitan di tepi minimap.
  const priority=pin=>pin.type==='route'||pin.type==='stairs'?0:1;
  const visible=[];
  for(const pin of pins.sort((a,b)=>priority(a)-priority(b)||a.distance-b.distance)){
    if(pin.distance>12&&!visible.some(p=>Math.hypot(p.x-pin.x,p.y-pin.y)<17))visible.push(pin);
  }
  return visible;
}
export function createMinimap(canvas,compass){
  const c=canvas.getContext('2d'),base=document.createElement('canvas');
  const paths=Object.fromEntries(Object.entries(pinArt).map(([id,d])=>[id,new Path2D(d)]));
  const arrow=new Path2D('M0 -11 8 9 0 5 -8 9Z');
  const key='kaldera.minimap.heading';
  let follow=false,source,lastX,lastY,lastYaw,rotation=0,lastTime=0,dirty=true;
  try{follow=localStorage.getItem(key)==='1';}catch{}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function mode(){
    dirty=true;
    compass.setAttribute('aria-pressed',String(follow));
    compass.title=follow?'Kunci utara di atas':'Ikuti arah hadap pemain';
  }
  mode();
  compass.onclick=()=>{
    follow=!follow;mode();
    try{localStorage.setItem(key,follow?'1':'0');}catch{}
  };
  function circle(r,fill,stroke,width=1){
    c.beginPath();c.arc(0,0,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function draw(scene,engine,areas,time){
    const x=engine.get_pos_x()+8,y=engine.get_pos_y()+13;
    const yaw=Math.atan2(engine.facing_y(),engine.facing_x())+Math.PI/2;
    const target=follow?-yaw:0;
    const delta=Math.atan2(Math.sin(target-rotation),Math.cos(target-rotation));
    if(!dirty&&source===scene.pixels&&lastX===x&&lastY===y&&lastYaw===yaw&&Math.abs(delta)<0.001)return;
    const step=1-Math.exp(-Math.min(35,time-lastTime)/56);
    rotation=reduced.matches||Math.abs(delta)<.01?target:rotation+delta*step;
    dirty=false;lastX=x;lastY=y;lastYaw=yaw;lastTime=time;
    if(source!==scene.pixels){
      source=scene.pixels;
      base.width=scene.width;base.height=scene.height;
      base.getContext('2d').putImageData(new ImageData(source,base.width,base.height),0,0);
    }
    const scale=radius*2/Math.min(384,Math.max(base.width,base.height));
    c.setTransform(canvas.width/size,0,0,canvas.height/size,0,0);
    c.clearRect(0,0,size,size);
    c.translate(center,center);c.lineJoin='round';
    c.save();
    circle(radius,'#234653');c.clip();
    c.rotate(rotation);
    c.scale(scale,scale);
    c.drawImage(base,-x,-y);
    c.restore();
    circle(radius,'rgba(19,58,62,.10)','#314249',2);
    for(const pin of minimapPins(scene,areas,x,y,scale,rotation)){
      c.save();c.translate(pin.x,pin.y);
      const route=pin.type==='route';
      if(route)c.rotate(pin.angle+Math.PI/2);
      circle(8,route?'#215d60':'#283b4c',route?'#fffde7':'#ffda89',1.6);
      c.fillStyle=route?'#fffde7':'#ffdf95';c.fill(paths[pin.type]);c.restore();
    }
    c.save();c.rotate(rotation+yaw);
    c.beginPath();c.moveTo(0,0);c.arc(0,0,37,-2.13,-1.01);c.closePath();
    c.fillStyle='rgba(210,255,255,.32)';c.fill();
    c.lineWidth=5;c.strokeStyle='#124451';c.stroke(arrow);
    c.fillStyle='#31dedb';c.fill(arrow);
    c.lineWidth=2;c.strokeStyle='white';c.stroke(arrow);c.restore();
    circle(85.5,null,'#fff8d8',2.5);
    circle(89,null,'#f6d89b',1);
    c.save();c.rotate(rotation);
    for(let i=0;i<32;i++){
      c.fillStyle=i%8===0?'#ffdf91':'#fffce6';
      c.fillRect(-1,-86,2,i%8===0?7:i%4===0?4:2);
      c.rotate(tau/32);
    }
    c.translate(0,-80);c.rotate(-rotation);
    circle(9,'#243b46','#ffeabd',1.5);
    c.textAlign='center';c.font='bold 12px Georgia';c.fillStyle='#fffbe6';c.fillText('N',0,4);
    c.restore();
  }
  return {draw};
}
