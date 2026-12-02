const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
function control(label,fn){const b=el('button',label);b.type='button';b.onclick=fn;return b;}
const number=mon=>'#'+String(mon.national).padStart(4,'0');
export function speciesPicker(host,dex,ids,{known=new Set(ids),owned=new Set(),selected=[],pick,details=false}={}){
  let page=0,query='';
  const toolbar=el('div');toolbar.className='dex-tools';
  const search=el('input');search.type='search';search.placeholder='Cari nama atau nomor';search.setAttribute('aria-label',search.placeholder);
  const filter=el('select');filter.setAttribute('aria-label','Filter Pokédex');
  for(const [v,n] of [['all','Semua'],['seen','Sudah dilihat'],['owned','Sudah dimiliki']])filter.add(new Option(n,v));
  toolbar.append(search);if(details)toolbar.append(filter);
  const grid=el('div');grid.className='dex-grid';const foot=el('div');foot.className='dex-pages';
  const back=control('Sebelumnya',()=>{page--;draw();}),next=control('Berikutnya',()=>{page++;draw();}),counter=el('span');
  foot.append(back,counter,next);const info=el('section');info.className='dex-detail';info.setAttribute('aria-live','polite');
  host.append(toolbar,grid,foot,info);
  function draw(){
    const found=ids.filter(id=>{
      const m=dex[id],seen=known.has(id);
      return (filter.value!=='seen'||seen)&&(filter.value!=='owned'||owned.has(id))&&(!query||
        number(m).includes(query)||(seen&&m.name.toLocaleLowerCase().includes(query)));
    });
    const pages=Math.max(1,Math.ceil(found.length/18));page=Math.min(page,pages-1);
    grid.replaceChildren();counter.textContent=(page+1)+' / '+pages;back.disabled=page===0;next.disabled=page+1>=pages;
    if(!found.length)grid.append(el('p','Tidak ada entri yang cocok.'));
    for(const id of found.slice(page*18,page*18+18)){
      const m=dex[id],seen=known.has(id),index=selected.indexOf(id);
      const b=control('',()=>{if(pick){pick(id);draw();return;}
        info.replaceChildren(el('h3',number(m)+' · '+(seen?m.name:'???')));
        if(seen){
          const stats=m.baseStats;
          info.append(el('p',m.types.join(' / ')+' · '+(owned.has(id)?'Dimiliki':'Pernah ditemui')),
            el('p','Ability aktif · '+m.build.ability),el('p','Jurus · '+m.build.moves.map(v=>v.name).join(' / ')),
            el('p','HP '+stats.hp+' · Atk '+stats.atk+' · Def '+stats.def+' · SpA '+stats.spa+' · SpD '+stats.spd+' · Spe '+stats.spe));
        }
        info.scrollIntoView({block:'nearest'});
      });
      b.classList.toggle('unknown',!seen);b.classList.toggle('selected',index>=0);
      if(pick)b.setAttribute('aria-pressed',String(index>=0));
      const img=new Image();img.src='/art/pokemon/'+m.slug+'.png';img.alt='';img.loading='lazy';
      b.append(img,el('small',number(m)+(owned.has(id)?' ●':'')),el('strong',seen?m.name:'???'));
      if(index>=0)b.append(el('i',String(index+1)));grid.append(b);
    }
  }
  search.oninput=()=>{query=search.value.trim().toLocaleLowerCase();page=0;info.replaceChildren();draw();};
  filter.onchange=()=>{page=0;info.replaceChildren();draw();};draw();
}
export function fieldGuide(host,dex,p){
  const known=new Set([...p.seen,...p.owned]),owned=new Set(p.owned);
  const ids=dex.map((_,i)=>i).sort((a,b)=>dex[a].national-dex[b].national||dex[a].name.localeCompare(dex[b].name));
  host.append(el('h2','Pokédex Kaldera'),el('p',known.size+' ditemui · '+owned.size+' dimiliki · '+dex.length+' entri'));
  speciesPicker(host,dex,ids,{known,owned,details:true});
}
