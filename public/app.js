import {drawField, clearField, battlePanel,setMegaArt} from './battle.js';
import {speciesPicker,fieldGuide} from './field-guide.js';
function formFormat(parent){
  const label=node('label','Format pertarungan');
  const select=node('select');select.add(new Option('Singles · 1 lawan 1',1));select.add(new Option('Doubles · 2 lawan 2',2));
  select.value=mode;select.onchange=()=>{mode=Number(select.value);};label.append(select);parent.append(label);
}
function teamPanel(){
  panel.append(node('h2','Tim ekspedisi'),node('p','Pilih dua partner. Pilihan pertama bertarung di Singles, keduanya turun di Doubles.'));
  const summary=node('p');panel.append(summary);
  const show=()=>{summary.textContent=selected.map((i,n)=>(n+1)+'. '+dex[i].name).join('  /  ');};show();
  speciesPicker(panel,dex,state.profile.owned,{selected,pick(id){
    const i=selected.indexOf(id);if(i>=0)selected.splice(i,1);else if(selected.length<2)selected.push(id);else notice('Lepas satu partner sebelum memilih penggantinya.');show();
  }});
  const row=node('div',undefined,'actions');row.append(button('Simpan tim',()=>send({op:'team',members:selected}),true));panel.append(row);
  panel.append(node('h3','Item pegangan'));
  const recipient=node('select'),held=node('select');recipient.setAttribute('aria-label','Pemegang item');held.setAttribute('aria-label','Item pegangan');
  for(const id of state.profile.owned)recipient.add(new Option(dex[id].name,id));
  const storeHeld=button('Simpan pegangan',()=>send({op:'hold',species:Number(recipient.value),item:held.value||null}));
  const update=()=>{const current=state.profile.held[recipient.value],fixed=dex[recipient.value].build.requiredItem;
    held.disabled=storeHeld.disabled=Boolean(fixed);
    held.replaceChildren(new Option(fixed||'Tanpa item',''));if(fixed)return;
    for(const it of stock.filter(i=>i.kind==='held'&&(state.profile.bag[i.id]||i.id===current)))held.add(new Option(it.name,it.id));
    held.value=current||'';};update();recipient.onchange=update;
  panel.append(recipient,held,storeHeld);
  panel.append(node('h3','Catatan trainer'),node('p',state.profile.owned.length+'/'+dex.length+' entri · '+state.profile.wins+' kemenangan · '+spotted+' kali terlihat'));
  panel.append(node('p','Trainer aktif · '+world.data.trainers[state.profile.avatar][0]));
  if(state.profile.titles.length)panel.append(node('p','Gelar liga · '+state.profile.titles.map(t=>divisionName[t]).join(', ')));
}
