// The visible lip and the solid side always use the same eight-pixel terrain boundary.
const ledges=[
  ['#a0a389','#636e5b','#424c44','#25292e'],['#c99f71','#876749','#624936','#332a34'],
  ['#80a8ad','#527983','#385765','#192c40'],['#a4d5df','#6991ac','#425f7b','#24384f'],
  ['#c49782','#856367','#594354','#2c2438'],['#bb9fce','#806a97','#554e71','#302b48']
];

function stairs(c,x,y,up){
  const draw=(dx,dy,w,h,color)=>{c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h)};
  draw(-10,-7,21,16,'#292d3b');
  draw(-8,-6,17,14,'#53576a');
  for(let k=0;k<4;k++){
    const half=up?5+k:8-k;
    draw(-half,-5+k*3,half*2+1,2,'#e6d29d');
    draw(-half,-4+k*3,half*2+1,1,'#88755f');
  }
  draw(-10,-7,2,15,'#dfbf82');draw(9,-7,2,15,'#a88866');
  draw(-11,-8,4,3,'#f0cf8d');draw(8,-8,4,3,'#f0cf8d');
}

export function paintPrisma(c,scene,materials){
  const {cols,rows,ground,id}=scene,level=id-2;
  const [rim,high,low,foot]=ledges[level];
  const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const at=(x,y)=>x<0||y<0||x>=cols||y>=rows?1:ground[y*cols+x];
  const liquid=t=>t===10||t===20;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const t=at(x,y),px=x*8,py=y*8;
    const texture=t===1?1:t===2?2:t===3||t===10?3:t===20?4:0;
    c.drawImage(materials,texture*96+px%96,level*96+py%96,8,8,px,py,8,8);
    if(t===1){
      // Multiple strata on the south-facing cliff produce a visible vertical face above the path.
      if(at(x,y+1)!==1){
        fill(px,py+1,8,1,rim);fill(px,py+2,8,2,high);fill(px,py+4,8,2,low);fill(px,py+6,8,2,foot);
        const seam=(x*7+y*3)%6;
        fill(px+seam,py+3,1,3,foot);fill(px+seam+1,py+2,1,2,rim);
      }
      if(at(x+1,y)!==1)fill(px+7,py,1,8,foot);
      if(at(x-1,y)!==1)fill(px,py,1,8,high);
      if(at(x,y-1)!==1)fill(px,py,8,1,rim);
      if(at(x+1,y)===1&&at(x-1,y)===1&&at(x,y+1)===1&&at(x,y-1)===1){
        const deep=at(x+2,y)===1&&at(x-2,y)===1&&at(x,y+2)===1&&at(x,y-2)===1;
        fill(px,py,8,8,deep?'#10122188':'#17172944');
      }
    }else if(liquid(t)){
      const hot=t===20,edge=hot?'#ffd16d':'#8fcbd0',shadow=hot?'#913d42':'#335766';
      if(at(x,y-1)!==t){fill(px,py,8,2,shadow);fill(px+1,py+2,6,1,edge)}
      if(at(x-1,y)!==t)fill(px,py,1,8,edge);
      if(at(x+1,y)!==t)fill(px+7,py,1,8,shadow);
      if(at(x,y+1)!==t)fill(px,py+7,8,1,edge);
    }else if(t===9){
      const horizontal=at(x-1,y)===9||at(x+1,y)===9;
      fill(px,py,8,8,'#956f54');
      if(horizontal){fill(px+6,py,2,8,'#534a48');fill(px,py,1,8,'#d3a579')}
      else{fill(px,py+6,8,2,'#534a48');fill(px,py,8,1,'#d3a579')}
      if(at(x,y-1)!==9){fill(px,py,8,2,'#5b4c43');fill(px,py,7,1,'#d0ad78');fill(px+1,py+2,1,1,'#424649')}
      if(at(x,y+1)!==9){fill(px,py+6,8,2,'#5b4c43');fill(px,py+6,7,1,'#c49b69')}
    }else if(t===3){
      if((x+y)%3===0){fill(px+3,py+3,3,1,'#baebd0');fill(px+5,py+4,2,1,'#93dad8')}
    }else{
      if(at(x,y-1)===1)fill(px,py,8,2,'#302c3938');
      if(at(x-1,y)===1)fill(px,py,1,8,'#302c3928');
    }
  }
  for(const e of scene.exits)stairs(c,e.point[0]*8+4,e.point[1]*8+4,e.label==='Naik');
}

