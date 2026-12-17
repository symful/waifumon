const kinds={ball:'Bola',medicine:'Obat',held:'Item pegangan',gift:'Hadiah',plate:'Pelat kuningan'};

export function inventory({profile,stock,gifts,dex,plates}){
  const result=[];
  for(const item of stock){
    const count=item.id==='ball'?profile.balls:item.id==='potion'?profile.potions:profile.bag[item.id];
    if(count>0)result.push({...item,count});
  }
  for(const gift of gifts){
    const count=profile.bag[gift.id];
    if(count>0)result.push({...gift,kind:'gift',effect:gift.detail,count});
  }
  for(const [i,name] of ['A','B','C','D'].entries()){
    if(plates&(1<<i))result.push({name:'Pelat '+name,kind:'plate',effect:'Untuk katrol Jembatan Vektor.',count:1});
  }
  // Item yang sudah dipasang dikeluarkan dari stok tas oleh server.
  const holders=Object.entries(profile.held).map(([id,item])=>({
    name:dex[id].name,item:stock.find(it=>it.id===item)?.name||item
  }));
  return {items:result,holders};
}
function el(tag,text){
  const element=document.createElement(tag);
  if(text)element.textContent=text;
  return element;
}
function picture(item){
  if(item.kind==='gift'){
    const img=el('img');img.alt='';img.src='/art/keepsakes/'+item.id+'.webp';return img;
  }
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  const use=document.createElementNS(ns,'use');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 48 48');
  use.setAttribute('href','/field-icons.svg#'+({ball:'team',plate:'dex'}[item.kind]||item.kind));
  svg.append(use);return svg;
}
export function bagPanel(panel,data){
  const {items,holders}=inventory(data);
  const list=el('section');list.className='inventory';
  list.append(el('h2','Tas'));
  if(!items.length)list.append(el('p','Tasmu masih kosong.'));
  for(const [kind,name] of Object.entries(kinds)){
    const group=items.filter(i=>i.kind===kind);
    if(!group.length)continue;
    list.append(el('h3',name));
    for(const item of group){
      const row=el('article'),copy=el('div');
      copy.append(el('strong',item.name),el('small',item.effect));
      row.append(picture(item),copy,el('b','×'+item.count));list.append(row);
    }
  }
  if(holders.length){
    list.append(el('h3','Sedang dipegang'));
    for(const holder of holders)list.append(el('p',holder.name+' · '+holder.item));
  }
  if(holders.length||items.some(item=>item.kind==='held')){
    const button=el('button','Atur pegangan di Tim');button.type='button';button.onclick=data.openTeam;
    list.append(button);
  }
  panel.append(list);
}
