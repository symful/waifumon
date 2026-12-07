const plates=[['A',1,2],['B',2,4],['C',1,1],['D',1,-1]];
const names=['ujung berdaun','cabang tengah','pangkal batang'];
function el(tag,text){const n=document.createElement(tag);if(text!=null)n.textContent=text;return n;}
function command(label,onClick){const n=el('button',label);n.type='button';n.onclick=onClick;return n;}
function plot(c,a,b,k,l){
  const g=c.getContext('2d'),w=c.width,h=c.height;
  const p=a<0?[0,0]:[plates[a][1]*k,plates[a][2]*k];
  const end=b<0?p:[p[0]+plates[b][1]*l,p[1]+plates[b][2]*l];
  const points=[[0,0],[4,2],p,end];
  const minX=Math.min(-1,...points.map(v=>v[0]))-1,maxX=Math.max(5,...points.map(v=>v[0]))+1;
  const minY=Math.min(-1,...points.map(v=>v[1]))-1,maxY=Math.max(3,...points.map(v=>v[1]))+1;
  const unit=Math.min((w-28)/(maxX-minX),(h-22)/(maxY-minY));
  const xy=([x,y])=>[Math.round(14+(x-minX)*unit),Math.round(h-11-(y-minY)*unit)];
  g.fillStyle='#f7edcb';g.fillRect(0,0,w,h);
  function line(a,b,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();}
  const step=Math.max(1,Math.ceil(Math.max(maxX-minX,maxY-minY)/18));
  for(let x=Math.ceil(minX/step)*step;x<=maxX;x+=step)line(xy([x,minY]),xy([x,maxY]),'#d8cba8');
  for(let y=Math.ceil(minY/step)*step;y<=maxY;y+=step)line(xy([minX,y]),xy([maxX,y]),'#d8cba8');
  line(xy([minX,0]),xy([maxX,0]),'#8b826c');line(xy([0,minY]),xy([0,maxY]),'#8b826c');
  function arrow(from,to,color){
    const [x,y]=xy(to),start=xy(from),angle=Math.atan2(y-start[1],x-start[0]);if(Math.hypot(start[0]-x,start[1]-y)<2)return;
    line(start,[x,y],color,3);
    for(const turn of [-.5,.5])line([x,y],[x-6*Math.cos(angle+turn),y-6*Math.sin(angle+turn)],color,2);
  }
  arrow([0,0],p,'#35776d');arrow(p,end,'#a46534');
  const [tx,ty]=xy([4,2]);line([tx,ty],[tx,ty-13],'#453e36',2);
  g.fillStyle='#ba5046';g.fillRect(tx+1,ty-13,10,5);
  const [ex,ey]=xy(end);g.fillStyle='#394e65';g.fillRect(ex-2,ey-2,5,5);
}
export function createPassagePanel(root,{progress,evaluate,submit,done,close}){
  let pending=false,animation=0;
  function dismiss(){if(!pending)root.close();}
  root.oncancel=e=>{if(pending)e.preventDefault();};
  root.onclose=()=>{cancelAnimationFrame(animation);close();};
  function base(title,place){
    root.replaceChildren();
    const header=el('header'),heading=el('div'),exit=command('×',dismiss);
    exit.setAttribute('aria-label','Tutup');heading.append(el('small',place),el('h2',title));
    header.append(heading,exit);root.append(header);
    const result=el('p');result.className='passage-result';result.setAttribute('role','status');
    root.showModal();return result;
  }
  async function commit(payload,kind,result){
    if(pending)return;
    pending=true;
    try{const next=await submit(payload);done(next,kind);return next;}
    catch(e){result.textContent=e.message;}
    finally{pending=false;}
  }
  function bridge(place){
    const result=base('Jembatan Vektor',place);
    const body=el('div');body.className='passage-body';
    const controls=el('section'),chart=el('figure'),canvas=el('canvas'),caption=el('figcaption');
    canvas.width=252;canvas.height=158;canvas.setAttribute('aria-label','Pratinjau penjumlahan vektor');
    chart.append(canvas,caption);body.append(controls,chart);
    const selectors=[],coeff=[];
    for(let i=0;i<2;i++){
      const row=el('div');row.className='passage-row';
      const label=el('label','Pelat '+(i+1)),s=el('select'),blank=el('option','Pilih pelat');blank.value='-1';s.append(blank);
      for(const [j,[letter,x,y]] of plates.entries())if(progress().mask&(1<<j)){
        const opt=el('option',letter+'   ('+x+', '+y+')');opt.value=j;s.append(opt);
      }
      label.append(s);selectors.push(s);
      const factor=el('label','Koefisien '+(i+1)),inp=el('input');inp.type='number';inp.step='any';inp.min=-999;inp.max=999;inp.value='1';factor.append(inp);coeff.push(inp);
      row.append(label,factor);controls.append(row);
    }
    const apply=command('Periksa koordinat',async()=>{
      const [a,b]=selectors.map(s=>Number(s.value)),[first,second]=coeff.map(c=>c.valueAsNumber);
      if(a<0||b<0){result.textContent='Pilih dua pelat yang sudah kamu pungut.';return;}
      if(coeff.some(c=>!c.value||!c.checkValidity())||![first,second].every(Number.isFinite)){result.textContent='Isi dua koefisien antara −999 dan 999.';return;}
      const code=evaluate(a,b,first,second);
      if(code!==3){result.textContent=['Pelat belum lengkap.','Vektor dependen. Kedua pelat hanya menjangkau satu garis.','Koordinat belum tepat. Ujung panah belum mencapai bendera.'][code];return;}
      if(await commit({op:'solve',a,b,first,second},'bridge',result))root.close();
    });
    function refresh(){
      const [a,b]=selectors.map(s=>Number(s.value)),[k,l]=coeff.map(c=>c.checkValidity()&&Number.isFinite(c.valueAsNumber)?c.valueAsNumber:0);
      plot(canvas,a,b,k,l);
      const sum=i=>(a<0?0:plates[a][i]*k)+(b<0?0:plates[b][i]*l);
      caption.textContent='Ujung ('+Number(sum(1).toFixed(3))+', '+Number(sum(2).toFixed(3))+')   ·   Bendera (4, 2)';
      result.textContent=a>=0&&b>=0&&evaluate(a,b,0,0)===1?'Vektor dependen. Kedua pelat hanya menjangkau satu garis.':
        a>=0&&b>=0?'Basis valid. Atur kedua koefisien.':'Cari pelat kuningan di jalan menuju sungai.';
    }
    for(const n of [...selectors,...coeff])n.oninput=refresh;
    controls.append(apply);root.append(el('p','Susun dua vektor sampai ujung panah mencapai bendera (4, 2).'),body,result);
    refresh();selectors[0].focus();
  }
  function tree(place){
    const result=base('Pohon tumbang',place);
    const figure=el('div');figure.className='cut-figure';
    const picture=el('img');picture.src='/art/kaldera/fallen-tree.png';picture.alt='Batang tumbang melintang di jalan';
    figure.append(picture);
    const instructions=el('p'),actions=el('div');actions.className='cut-actions';
    function show(){
      const stage=progress().cuts;
      instructions.textContent='Potongan '+(stage+1)+' dari 3. Pilih takik di '+names[stage]+' agar batang tidak menjepit gergaji.';
      result.textContent=stage?'Serpihan kayu terlepas.':'Mulailah dari sisi yang paling ringan.';
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const meter=el('div'),band=el('span'),needle=el('i'),saw=command('Tarik gergaji',cut);
    meter.className='saw-meter';meter.setAttribute('aria-hidden','true');meter.append(band,needle);
    let armed=null,phase=0,start=0,left=0;
    function sweep(now){
      phase=.5+.5*Math.sin((now-start)/430);
      needle.style.left=(phase*100)+'%';
      animation=requestAnimationFrame(sweep);
    }
    async function cut(){
      if(pending||armed===null)return;
      if(!reduced&&(phase<left||phase>left+.36)){
        result.textContent='Mata gergaji meleset. Tarik lagi saat jarum masuk ke bagian bergaris.';return;
      }
      const next=await commit({op:'cut',step:armed},'cut',result);
      if(!next){if(reduced)armed=null;return;}
      cancelAnimationFrame(animation);armed=null;meter.hidden=true;saw.hidden=true;
      for(const [i,btn] of [...actions.children].entries())btn.disabled=2-i<next.cuts;
      if(!reduced)picture.animate([{transform:'translateX(-3px)'},{transform:'translateX(3px)'},{transform:'none'}],180);
      if(next.cuts>=3)root.close();else {show();actions.querySelector('button:not(:disabled)').focus();}
    }
    for(const [i,label] of ['Pangkal','Cabang','Ujung'].entries()){
      const btn=command(label,()=>{
        if(pending||armed!==null)return;
        if(2-i!==progress().cuts){result.textContent='Gergaji terjepit. Coba takik pada '+names[progress().cuts]+'.';return;}
        armed=progress().cuts;
        if(reduced){cut();return;}
        left=[.12,.47,.29][armed];band.style.left=(left*100)+'%';
        for(const choice of actions.children)choice.disabled=true;
        meter.hidden=false;saw.hidden=false;start=performance.now();sweep(start);
        result.textContent='Tarik ketika jarum berada di bagian bergaris.';saw.focus();
      });
      btn.disabled=2-i<progress().cuts;actions.append(btn);
    }
    meter.hidden=true;saw.hidden=true;
    root.append(figure,instructions,actions,meter,saw,result);show();
  }
  return {bridge,tree,dismiss,get active(){return root.open;}};
}
