import {stamp} from './season-art.js';
import {cue} from './game-audio.js';
const label={attack:'Serang',guard:'Bertahan',capture:'Tangkap',ongoing:'Berlanjut',win:'Menang',loss:'Kalah',captured:'Tertangkap'};
const percent=value=>(Math.round(value*1000)/10).toLocaleString('id-ID')+'%';
function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function button(text,fn){
  const b=el('button',text);b.type='button';b.onclick=fn;return b;
}
function art(mon,back=false){
  const img=new Image();img.alt=mon.name;
  img.src='/art/pokemon/'+(back?'back/':'')+mon.slug+'.png';
  return img;
}

export function tower(root,{api,save,refresh,dex,profile,model,weather,onClose,onBattle}){
  let info,partner,waiting=false;
  const pictures=new Map();
  const active=()=>root.open;
  const board=[34,26];
  const partners=()=>info.partners.filter(id=>profile().owned.includes(id));
  function update(data){
    info=data;
    if(!partners().includes(partner))partner=partners().find(id=>profile().team.includes(id))??partners()[0];
    for(const id of info.opponents.slice(1))if(!pictures.has(id))pictures.set(id,art(dex[id]));
  }
  function nearby(x,y){
    let best=23,near=null;
    [board,...info.posts].forEach(([col,row],index)=>{
      const dist=Math.hypot(x+4-col*8,y+9-row*8);
      if(dist<best){
        best=dist;
        const title=index===0?'Papan Babel Tower':index===1?'Tantang Mira':dex[info.opponents[index-1]].name+' liar';
        near={label:title,encounter:index-1};
      }
    });
    return near;
  }
  function draw(c,cx,cy,t){
    c.save();c.imageSmoothingEnabled=false;c.translate(-cx,-cy);
    const [x,y]=board;
    stamp(c,'board',x*8+4,y*8+4);
    for(const [i,[col,row]] of info.posts.entries()){
      const px=col*8+4,py=row*8+4;
      c.fillStyle='#38293766';c.fillRect(px-7,py-2,14,3);
      if(!i)stamp(c,'coach',px,py);
      else {
        const img=pictures.get(info.opponents[i]);
        if(img?.naturalWidth)c.drawImage(img,px-13,py-23,26,26);
      }
    }
    c.restore();
  }
  function page(title){
    root.replaceChildren();
    const header=el('header');
    header.append(el('h2',title),button('Tutup',close));root.append(header);
    if(!active())root.showModal();
    root.scrollTop=0;
  }
  function selectPartner(){
    const options=el('div',null,'tower-party');
    for(const id of partners()){
      const slot=button(dex[id].name,()=>{
        partner=id;
        for(const b of options.children)b.setAttribute('aria-pressed',String(b===slot));
        cue('select');
      });
      const icon=art(dex[id]);icon.alt='';
      slot.prepend(icon);slot.setAttribute('aria-pressed',String(id===partner));options.append(slot);
    }
    root.append(el('strong','Partner aktif'),options);
  }
  function journal(host){
    const summary=el('div',null,'tower-history');
    const {date,weather:sky}=weather();
    summary.append(el('strong','Catatan Pelataran Babel Tower'),
      el('p',date.toLocaleDateString('id-ID',{dateStyle:'long',timeZone:'UTC'})+' · '+sky),
      el('p','Tangkapan · '+(info.catches.map(id=>dex[id].name).join(', ')||'Belum ada')));
    const table=el('table');
    const head=table.createTHead().insertRow();
    for(const text of ['Giliran','Lawan','Kamu','Lawan bertindak','HP','Hasil'])head.append(el('th',text));
    const body=table.createTBody();
    for(const turn of info.turns){
      const row=body.insertRow();
      for(const text of [turn.turn,dex[info.opponents[turn.encounter]].name,label[turn.action],label[turn.enemy],turn.hp+' / '+turn.foe,label[turn.outcome]])row.insertCell().textContent=text;
    }
    summary.append(info.turns.length?table:el('p','Belum ada giliran tersimpan.'));
    host.append(summary);
  }
  function intro(encounter){
    if(info.duel)return battle();
    if(encounter<0){
      page('Latihan Distrik Liga');
      root.append(el('p','Pelataran Babel Tower · Pilih partner, lalu temui Mira di lingkaran perunggu. Ada tiga partner liar di tepi pelataran.'),
        el('p','Kalikan matriks P dengan peluang saat ini. Kolom menunjukkan aksi asal, baris menunjukkan aksi berikutnya. Tebakan persentase Serang yang tepat mendapat 1 poin.'));
      const result=el('p');
      root.append(button('Hitung peluang stasioner',()=>{
        const values=model.stationary_probabilities();
        result.textContent='Serang '+percent(values[0])+' · Bertahan '+percent(values[1])+' · Pπ = π, nilai eigen 1.';
      }),result);
      root.append(el('p','Pintu Babel Tower ada di utara papan ini, tepat di belakang Mira.'));
      selectPartner();journal(root);
    }else{
      page(encounter?'Pertemuan liar':'Mira · Pelataran Babel Tower');
      root.append(el('p',encounter?'Kurangi HP '+dex[info.opponents[encounter]].name+' hingga setengah atau kurang. Jaga agar tetap hidup.':'“Bisa tebak peluang partnerku menyerang? Bertahan akan memangkas damage menjadi setengah.”'));
      selectPartner();
      root.append(button(encounter?'Dekati '+dex[info.opponents[encounter]].name:'Mulai duel',()=>request({op:'start',encounter,partner})));
    }
  }
  function battle(message=''){
    const {state:s,id,max,score,attempts}=info.duel;
    const trainer=s.encounter===0,ongoing=s.outcome==='ongoing';
    const title=trainer?'Mira · Pelataran Babel Tower':'Pertemuan liar';
    page(ongoing?title:label[s.outcome]);
    onBattle(ongoing);
    const stage=el('div',null,'practice-arena');
    function fighter(i,mon,hp){
      const box=el('div',null,'practice-fighter');
      const meter=el('meter');meter.max=max[i];meter.value=hp;
      meter.setAttribute('aria-label','HP '+mon.name);
      const caption=el('span',mon.name+' · '+hp+'/'+max[i]+' HP');caption.append(meter);
      box.append(art(mon,!i),caption);stage.append(box);
    }
    fighter(0,dex[info.partners[s.active_slime]],s.player_hp);
    fighter(1,dex[info.opponents[s.encounter]],s.enemy_hp);
    root.append(stage);
    const report=el('section',null,'turn-report');
    report.append(el('strong',(s.turn_no?'Giliran '+s.turn_no:'Awal duel')+' · Serang '+percent(s.probabilities[0])+' · Bertahan '+percent(s.probabilities[1])));
    if(s.turn_no){
      const last=info.turns[0];
      report.append(el('p','Kamu · '+label[last.action]+'   /   Lawan · '+label[last.enemy]+(message?'   /   '+message:'')));
    }
    root.append(report);
    if(trainer)root.append(el('p','Skor prediksi · '+score+' poin dari '+attempts+' prediksi'));
    if(!ongoing){root.append(button('Kembali ke pelataran',close));return;}
    const guess=el('input');
    if(trainer){
      const row=el('div',null,'prediction'),table=el('table');
      for(const values of [['Tujuan / Asal','Serang','Bertahan'],...info.matrix.map((r,i)=>[i?'Bertahan':'Serang',...r.map(percent)])]){
        const tr=table.insertRow();for(const v of values)tr.insertCell().textContent=v;
      }
      const field=el('label','Peluang Serang berikutnya (%)');
      Object.assign(guess,{type:'number',min:'0',max:'100',step:'0.1',placeholder:'Boleh kosong'});
      field.append(guess);row.append(table,field);root.append(row);
    }
    function act(action){
      if(!guess.reportValidity())return;
      const value=guess.value===''?null:Math.round(guess.valueAsNumber*10);
      request({op:'turn',id,turn:s.turn_no+1,action,guess:value});
    }
    const actions=el('div',null,'practice-actions');
    actions.append(button('Serang',()=>act('attack')),button('Bertahan',()=>act('guard')));
    if(!trainer){
      const capture=button('Tangkap',()=>act('capture'));
      capture.disabled=s.enemy_hp>max[1]/2;
      actions.append(capture);
      if(capture.disabled)root.append(el('small','Tangkap saat HP lawan 1–'+Math.floor(max[1]/2)+'.'));
    }
    root.append(actions);
    actions.firstChild.focus({preventScroll:true});
  }
  async function request(cmd){
    if(waiting)return;
    waiting=true;root.inert=true;
    try{
      if(cmd.op==='start')await save();
      const previous=info.duel;
      update(await api('/api/tower',cmd));
      if(cmd.op==='leave'){root.close();return;}
      const state=info.duel.state;
      let message='';
      if(cmd.op==='turn'&&cmd.guess!=null)message=info.duel.score>previous.score?'Tepat! +1 poin':'Prediksi meleset';
      cue(cmd.op==='start'?'encounter':state.outcome==='captured'?'catch':cmd.action==='attack'?'hit':'select');
      battle(message);
      if(cmd.op==='start'||state.outcome==='captured')await refresh();
    }catch(e){root.append(el('p',e.message));}
    finally{waiting=false;root.inert=false;}
  }
  function close(){
    if(waiting)return;
    if(info.duel)request({op:'leave',id:info.duel.id});
    else root.close();
  }
  root.oncancel=e=>{e.preventDefault();close();};
  root.onclose=()=>{onBattle(false);onClose();};
  return {active,update,nearby,draw,intro,journal,close};
}
