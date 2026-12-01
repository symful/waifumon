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
function bracket(l){
  panel.append(node('h2',divisionName[l.division]),node('p',l.players.length+'/'+l.capacity+' trainer · '+(l.format===2?'Doubles':'Singles')));
  if(!l.rounds.length){
    if(l.division==='duel'){panel.append(node('p','Bagikan kode ini kepada lawan.'),node('code',l.code));}
    panel.append(node('p','Peserta · '+l.players.join(', ')),button('Tinggalkan antrean',()=>send({op:'leave'})));
  }else{
    for(const [index,round] of l.rounds.entries()){
      panel.append(node('h3','Ronde '+(index+1)));
      for(const match of round) panel.append(node('p',match.players.join(' vs ')+(match.winner===null?' · berlangsung':' · '+match.players[match.winner]+' menang')));
    }
    if(l.champion)panel.append(node('h3','Juara · '+l.champion));
    else panel.append(node('p','Ronde berikutnya dimulai saat semua duel selesai.'));
  }
}
function leaguePanel(){
  panel.append(node('h2','Liga multiplayer'),node('p','Tantang teman dengan kode atau daftar ke turnamen. Braket dimulai saat seluruh kursi terisi.'));
  formFormat(panel);
  const privateRow=node('div',undefined,'actions');
  privateRow.append(button('Buat duel privat',()=>send({op:'join',division:'duel',format:mode}),true));panel.append(privateRow);
  const label=node('label','Kode lawan');const code=node('input');code.placeholder='8 karakter';code.maxLength=8;label.append(code);panel.append(label);
  const row=node('div',undefined,'actions');row.append(button('Gabung duel',()=>send({op:'join',division:'duel',format:mode,code:code.value.trim()})));panel.append(row);
  panel.append(node('h3','Master Series'));
  const series=node('div',undefined,'actions');
  for(const [div,n] of [['gym',2],['elite',4],['masters',8]])series.append(button(divisionName[div]+' · '+n,()=>send({op:'join',division:div,format:mode})));
  panel.append(series);
}
