const $=id=>document.getElementById(id);
const groups={music:'OST',sfx:'efek suara',moves:'jurus'};
const player=$('player');
let all,group,selected;
const make=(tag,content,cls)=>{const el=document.createElement(tag);if(content!=null)el.textContent=content;if(cls)el.className=cls;return el;};
const time=n=>n<2?n.toLocaleString('id-ID',{maximumFractionDigits:2})+' dtk':Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const covers={title:'/art/kaldera/title.png',city:'plaza','city-night':'village',coast:'beach',highland:'mountain',interior:'home-0',league:'hall',cave:'prisma-1',ice:'prisma-4',ember:'prisma-5',crystal:'prisma-6',meadow:'garden',trainer:'route',forest:'forest'};
const moveCovers={Fire:'prisma-5',Ice:'prisma-4',Steel:'league',Water:'falls',Ground:'badlands',Ghost:'prisma-2',Rock:'mountain',Dragon:'prisma-6',Fairy:'garden',Grass:'forest',Electric:'canal',Flying:'upland',Poison:'prisma-3',Dark:'prisma-2',Psychic:'prisma-6'};
function cover(track){
  let name;
  if(group==='music')name=covers[track.id.replace(/^battle-/,'')];
  else if(group==='moves')name=moveCovers[track.type]||'route';
  else name=({outfit:'boutique',potion:'shop',shop:'shop',sleep:'home-0',door:'home-0',stairs:'prisma-1',catch:'forest','step-ice':'prisma-4','step-sand':'beach',victory:'hall',defeat:'hall'})[track.id]||'plaza';
  return name?.startsWith('/')?name:'/art/arenas/'+(name||'plaza')+'-1.webp';
}
function drawList(){
  const q=$('search').value.trim().toLocaleLowerCase('id');
  const list=all[group].filter(v=>[v.name,v.context,v.type,v.id].filter(Boolean).join(' ').toLocaleLowerCase('id').includes(q));
  const rows=document.createDocumentFragment();
  for(const track of list){
    const row=make('button');row.type='button';row.dataset.id=track.id;
    if(track===selected)row.setAttribute('aria-current','true');
    const label=make('span');label.append(make('span',track.name,'row-name'),make('span',track.context,'row-type'));
    const icon=make('span','▶','listen');icon.setAttribute('aria-hidden','true');
    row.append(icon,label,make('span',time(track.duration),'length'));
    row.onclick=()=>choose(track,true);rows.append(row);
  }
  if(!list.length)rows.append(make('p','Tidak ada audio yang cocok.'));
  $('tracks').replaceChildren(rows);$('count').textContent=list.length+' audio';
}
function noteKey(){return 'kaldera-review/'+group+'/'+selected.id;}
function play(){
  const url=player.src;
  player.play().catch(error=>{
    if(url===player.src&&error.name!=='AbortError')$('play-error').textContent='Audio belum diputar. Tekan tombol putar untuk mendengarkan.';
  });
}
function take(i,autoplay){
  const files=[selected.src,...(selected.variants||[])],file=files[i];
  player.pause();player.src=file;$('download').href=file;$('play-error').textContent='';
  const takes=$('takes');takes.replaceChildren();takes.hidden=files.length<2;
  if(!takes.hidden)files.forEach((_,j)=>{const b=make('button','Variasi '+(j+1));b.type='button';b.setAttribute('aria-pressed',String(i===j));b.onclick=()=>take(j,true);takes.append(b);});
  if(autoplay)play();
}
function choose(track,autoplay){
  if(selected===track){if(autoplay){player.currentTime=0;play();}return;}
  selected=track;
  $('track-name').textContent=track.name;$('context').textContent=track.context;
  $('kind').textContent=groups[group]+(track.bpm?' · '+track.bpm+' BPM':'');
  $('cover').src=cover(track);
  try{$('note').value=localStorage.getItem(noteKey())||'';}catch{$('note').value='';}
  take(0,autoplay);
  for(const row of $('tracks').children)if(row.dataset.id===track.id)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');
  if(location.hash!=='#'+group+'/'+track.id)history.replaceState(null,'','#'+group+'/'+track.id);
}
function openGroup(id,trackId){
  group=id;$('search').value='';$('list-title').textContent='Daftar '+groups[id];
  for(const b of $('groups').children)b.setAttribute('aria-pressed',String(b.dataset.group===id));
  drawList();$('tracks').scrollTop=0;
  choose(all[id].find(t=>t.id===trackId)||all[id][0],false);
  const list=$('tracks'),row=list.querySelector('[aria-current=true]');
  if(row&&row.getBoundingClientRect().bottom>list.getBoundingClientRect().bottom)
    list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
}
function fromHash(){
  const [id,trackId]=location.hash.slice(1).split('/');
  openGroup(Object.hasOwn(groups,id)?id:'music',trackId);
}
try{
  all=Object.fromEntries(await Promise.all(Object.keys(groups).map(async id=>{
    const r=await fetch('/audio/'+id+'.json');
    if(!r.ok)throw Error();return [id,await r.json()];
  })));
  for(const b of $('groups').children)b.onclick=()=>{if(group!==b.dataset.group)openGroup(b.dataset.group);};
  $('search').oninput=drawList;$('loop').onchange=()=>{player.loop=$('loop').checked;};
  $('note').oninput=()=>{try{const k=noteKey(),v=$('note').value;if(v)localStorage.setItem(k,v);else localStorage.removeItem(k);}catch{}};
  player.onerror=()=>{$('play-error').textContent='Rekaman gagal dimuat. Coba pilih kembali audionya.';};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)player.pause();});
  window.addEventListener('hashchange',fromHash);fromHash();
}catch{$('track-name').textContent='Koleksi gagal dimuat';$('context').textContent='Muat ulang halaman untuk mencoba lagi.';}
