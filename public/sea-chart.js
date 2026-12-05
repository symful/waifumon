// Survey coordinates put both eastern exits of Pelabuhan Senja on the east coast.
const survey={
  21:[236,108,'falls'],22:[376,96,'upland'],8:[213,202,'orchard'],9:[362,187,'forest'],
  1:[508,170,'trail'],19:[651,148,'mountain'],10:[222,289,'village'],0:[365,269,'city'],
  11:[512,248,'league'],20:[668,245,'badlands'],18:[86,356,'beach'],12:[208,375,'market'],
  13:[355,366,'harbor'],41:[496,329,'dock'],14:[519,401,'canal']
};
const edges=[[180,91],[208,70],[229,75],[250,47],[286,58],[306,47],[324,54],[349,40],[375,49],[400,38],[424,61],[440,75],[423,94],[451,100],[480,83],[511,101],[539,96],[560,109],[594,83],[612,93],[632,75],[670,72],[681,94],[697,87],[710,102],[695,128],[718,143],[706,161],[738,179],[747,206],[735,218],[755,244],[722,258],[706,279],[687,276],[670,296],[637,282],[611,297],[589,278],[569,286],[576,306],[600,317],[579,333],[565,330],[544,351],[575,367],[600,365],[621,384],[607,405],[578,405],[555,430],[517,445],[497,431],[472,443],[444,428],[426,440],[401,421],[372,431],[353,416],[329,431],[304,410],[286,424],[252,416],[229,435],[201,427],[184,442],[159,416],[127,405],[99,412],[82,398],[50,388],[47,366],[69,354],[60,339],[79,326],[83,303],[112,299],[118,284],[139,292],[150,269],[144,244],[122,235],[128,215],[112,206],[127,190],[119,164],[148,158],[153,143],[144,125],[167,119]];
const ns='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},label)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(label)n.textContent=label;return n;};
const fmt=x=>x.toFixed(1);
const warp=([x,y])=>[x+5*Math.sin(y*.087+x*.031)+3*Math.sin(y*.132-x*.025),y+4*Math.sin(x*.067+y*.06)+3*Math.sin(x*.134-y*.032)];
function traced(loop,coast=false){
 const samples=[];
 for(let i=0;i<loop.length;i++){
  const [x,y]=loop[i],[nx,ny]=loop[(i+1)%loop.length],steps=Math.ceil(Math.hypot(nx-x,ny-y)/5);
  for(let j=0;j<steps;j++){
   const t=j/steps,xx=x+(nx-x)*t,yy=y+(ny-y)*t;
   const p=coast?[xx+1.8*Math.sin(yy*.53+xx*.18),yy+1.6*Math.cos(xx*.51-yy*.31)]:warp([xx,yy]);
   samples.push(p.map(fmt).join(' '));
  }
 }
 return 'M'+samples.join('L')+'Z';
}
function province(id){
 const [x,y]=survey[id];let poly=[[0,0],[800,0],[800,480],[0,480]];
 for(const [other,[ox,oy]] of Object.entries(survey)){
  if(+other===id)continue;
  const side=p=>(p[0]-(x+ox)/2)*(ox-x)+(p[1]-(y+oy)/2)*(oy-y),result=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],sa=side(a),sb=side(b);
   if(sa<=0)result.push(a);
   if((sa<0)!==(sb<0)){const t=sa/(sa-sb);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }poly=result;
 }return traced(poly);
}
const tones={falls:'#a8c1b0',upland:'#d4c49e',orchard:'#b9c895',forest:'#98b598',trail:'#d7c39a',mountain:'#b6aca0',village:'#dbc394',city:'#e2c495',league:'#ceba9b',badlands:'#cf9b76',beach:'#e8ce9c',market:'#d9b68a',harbor:'#c8b893',dock:'#dbbd91',canal:'#acbfb0'};
const glyphs={
 forest:'M0 -10l-5 7h3l-5 6h5v4h3v-4h6l-5-6h3Z',mountain:'M-10 6L-2 -8 3 0 6 -4 13 6M-4 -4l2 2 2-2',
 city:'M-9 5v-8l5-3 5 4v7m1 0v-12l3-4 4 5v11M-7 1h2m1-3h2m7-2v2',harbor:'M-9 0h19l-4 5h-10ZM0 -1v-12l-7 9h7m2-7 5 8H2',
 village:'M-8 0l8-7 8 7m-13-2v8H5v-8M-1 6V2h2v4',orchard:'M-1 5v-5c-8 2-9-7-3-8 2-7 10-3 9 1 6 5 1 9-4 7v5',
 falls:'M-9 -6q6-3 12-1v8q0 4 6 4M-5 -3l-1 7m5-7-1 9m-8 1q3-2 5 0t6 0',beach:'M-3 6q5-10 3-14m0 1q-6-7-10 0 5-2 10 0 6-7 11 0-8-2-11 0',
 trail:'M-10 5q4-5 10-5t8-6M-8 7q4-4 8-4',badlands:'M-12 6l4-4 2-8h6l2 8 5 4M-6-2h6'
};
Object.assign(glyphs,{league:glyphs.city,dock:glyphs.harbor,market:glyphs.village,canal:glyphs.falls,upland:glyphs.mountain});
// Pencil relief, river branches and groves are clipped at the survey boundary.
function landscapeMarks(id,x,y,kind,uid){
 const g=svg('g',{'clip-path':'url(#'+uid+'-survey-'+id+')',fill:'none','pointer-events':'none'});
 const line=(d,col,width)=>g.append(svg('path',{d,stroke:col,'stroke-width':width,'stroke-linecap':'round',opacity:.78}));
 if(['mountain','upland','badlands'].includes(kind)){
   for(let band=0;band<5;band++){
     const points=[];for(let i=0;i<=28;i++){
       const t=i*Math.PI/14,r=18+band*7+4*Math.sin(3*t+.4)+2*Math.sin(6*t);
       points.push([x+28+Math.cos(t)*r*1.25,y-26+Math.sin(t)*r*.67].map(fmt).join(' '));
     }line('M'+points.join('L')+'Z','#9e8b6c',.65);
   }
 }
 if(['falls','forest','canal','orchard'].includes(kind)){
   const reach='M'+(x-70)+' '+(y-23)+'q27 -6 43 6t22 19q14 19 32 20t42 26';
   line(reach,'#a2aa84',4.1);line(reach,'#72999a',2.3);
   line('M'+(x-10)+' '+(y-43)+'q-12 23 2 40t16 20','#80a1a1',1.55);
 }
 if(['forest','orchard','village','trail','upland'].includes(kind)){
   for(let n=0;n<29;n++){
     const xx=x+Math.sin(n*37+id)*48,yy=y+Math.sin(n*16.1+id*3)*38;
     if(Math.abs(xx-x)<27&&Math.abs(yy-y)<17)continue;
     g.append(svg('path',{d:glyphs[kind==='orchard'?'orchard':'forest'],transform:'translate('+fmt(xx)+' '+fmt(yy)+') scale(.44)',fill:'#8caa81',stroke:'#69856e','stroke-width':1.2,opacity:.7}));
   }
 }
 if(['city','market','league','dock','harbor','village'].includes(kind)){
   for(let i=0;i<11;i++){const xx=x-49+(i%5)*8,yy=y-23+Math.floor(i/5)*6;
     line('M'+xx+' '+yy+'l3 -2 3 2v3h-6Z','#9b8669',.8);}
 }
 if(['beach','dock','harbor','canal'].includes(kind)){
   for(let i=0;i<5;i++)line('M'+(x-38+i*14)+' '+(y+29+i%2*3)+'q3 -2 7 0t6 0','#a49774',.8);
 }
 return g;
}
// Buildings point at the region that owns their map screen. A malformed parent
// chain stops at the first area it has already walked instead of recursing forever.
export function chartRegion(world,id,chain=new Set()){
  const a=world.areas[id];
  if(!a)return null;
  if(a.type==='cave')return 9;
  if(a.parent==null)return id;
  if(chain.has(id))return id;
  chain.add(id);
  return chartRegion(world,a.parent,chain);
}
let chartRevision=0;
export function showChart(panel,world,visited,current,travel){
 const uid='kaldera-chart-'+(++chartRevision);
 const coastId=uid+'-coast',strokeId=uid+'-strokes',blankId=uid+'-unsurveyed';
 const art=svg('svg',{viewBox:'0 0 800 480',class:'sea-chart',role:'group','aria-label':'Peta Kepulauan Kaldera, utara di atas'});
 const defs=svg('defs'),clip=svg('clipPath',{id:coastId}),coast=traced(edges,true);
 clip.append(svg('path',{d:coast}));defs.append(clip);
 const paper=svg('pattern',{id:strokeId,width:40,height:24,patternUnits:'userSpaceOnUse'});paper.append(svg('path',{d:'M2 15q3 -2 6 0t6 0 M25 6q2-1 5 0',fill:'none',stroke:'#76978a','stroke-width':.7,opacity:.56}));defs.append(paper);
 const blank=svg('pattern',{id:blankId,width:10,height:10,patternUnits:'userSpaceOnUse'});blank.append(svg('rect',{width:10,height:10,fill:'#d9d5c7'}),svg('path',{d:'M1 9l2-2M7 3l1-1',stroke:'#bcb8aa',opacity:.5,'stroke-width':.7}));defs.append(blank);art.append(defs);
 art.append(svg('rect',{x:6,y:6,width:788,height:468,rx:4,fill:'#bdd1bd',stroke:'#997e55','stroke-width':2}),svg('rect',{x:10,y:10,width:780,height:460,fill:'url(#'+strokeId+')',stroke:'#718f81','stroke-width':.8}));
 for(const [width,color] of [[14,'#abc5b4'],[9,'#d1d7b9'],[5,'#e8dfbc']])art.append(svg('path',{d:coast,fill:'none',stroke:color,'stroke-width':width,'stroke-linejoin':'round'}));
 const land=svg('g',{'clip-path':'url(#'+coastId+')'}),labels=svg('g',{});art.append(land);
 const details=svg('g',{'pointer-events':'none'}),routes=svg('g',{'pointer-events':'none'});const entered=new Set();
 for(const [key,[x,y,kind]] of Object.entries(survey)){
  const id=+key,seen=visited.has(id),name=world.areas[id].name,zone=svg('path',{d:province(id),fill:seen?tones[kind]:'url(#'+blankId+')',stroke:'#998f7c','stroke-width':.85,'data-region':id,role:'button',tabindex:seen?'0':'-1','aria-disabled':String(!seen),'aria-label':seen?name:'Wilayah belum dipetakan'});
  if(seen){zone.addEventListener('click',()=>travel(id));zone.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();travel(id);}});}
  if(current===id)zone.setAttribute('aria-current','location');land.append(zone);
  if(!seen)continue;
  const outline=svg('clipPath',{id:uid+'-survey-'+id});outline.append(svg('path',{d:province(id)}));defs.append(outline);
  details.append(landscapeMarks(id,x,y,kind,uid));
  const group=svg('g',{transform:'translate('+x+' '+(y-7)+')',fill:'none',stroke:'#536c57','stroke-width':1.5,'stroke-linecap':'round','stroke-linejoin':'round'});
  group.append(svg('path',{d:glyphs[kind]}));details.append(group);
  for(const [dx,dy] of [[-22,-19],[21,-15],[-32,11],[26,16]]){const g=svg('path',{d:glyphs[kind],transform:'translate('+(x+dx)+' '+(y+dy)+') scale(.48)',fill:'none',stroke:'#7c8061','stroke-width':1,opacity:.73});details.append(g);}
  const label=svg('text',{x,y:y+13,class:'chart-label','text-anchor':'middle'},name.replace('Pusat Kota Kaldera','Pusat Kota'));labels.append(label);
  if(current===id)labels.append(svg('path',{d:'M'+(x-3)+' '+(y-22)+'l3-5 3 5 -3 5Z',fill:'#a64432',stroke:'#fff2d6','stroke-width':1.1}));
  for(const exit of world.areas[id].exits.filter(e=>e.edge&&survey[e.to]&&visited.has(e.to))){
   const key=[id,exit.to].sort((a,b)=>a-b).join('-');if(entered.has(key))continue;entered.add(key);
   const [ex,ey]=survey[exit.to],mx=(x+ex)/2,my=(y+ey)/2;
   routes.append(svg('path',{d:'M'+x+' '+y+(Math.abs(ex-x)>Math.abs(ey-y)?' C'+mx+' '+y+' '+mx+' '+ey:' C'+x+' '+my+' '+ex+' '+my)+' '+ex+' '+ey,fill:'none',stroke:'#946b46','stroke-width':1.5,'stroke-dasharray':'3 3','data-route':key}));
  }
 }
 land.append(details,routes);labels.setAttribute('pointer-events','none');art.append(svg('path',{d:coast,fill:'none',stroke:'#647463','stroke-width':1.45,'pointer-events':'none'}),labels);
 const compass=svg('g',{transform:'translate(62 90)',fill:'#695f49','text-anchor':'middle'});compass.append(svg('text',{x:0,y:-27,'font-size':13},'U'),svg('circle',{r:16,fill:'none',stroke:'#8e9277'}),svg('path',{d:'M0 -24l5 19 19 5-19 4-5 20-4-20-20-4 20-5Z',stroke:'#77694c',fill:'#eee2c0'}),svg('path',{d:'M0-24V0l5-5ZM24 0H0l5 4ZM0 24V0l-4 4ZM-24 0H0l-4-5Z'}));art.append(compass);
 art.append(svg('text',{x:37,y:37,class:'chart-title'},'Kepulauan Kaldera'),svg('text',{x:762,y:453,class:'chart-count','text-anchor':'end'},visited.size+' / '+Object.keys(survey).length+' kawasan'));
 const wrap=document.createElement('div');wrap.className='chart-scroll';wrap.append(art);const caption=document.createElement('p');caption.className='chart-key';caption.textContent='◆  Lokasimu　 ···  Jalur darat　 ▧  Belum dipetakan';panel.append(wrap,caption);
}