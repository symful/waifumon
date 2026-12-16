import {towerTheme} from './soundscape.js?v=jtk45';
import {cue} from './game-audio.js';
import {loadTemple,paintTemple} from './menara-art.js';

const names=['Pelataran Babel Tower','B1 · Brankas matriks','B2 · Panel SPL','B3 · Lift vektor','B4 · Arsip rank dan nulitas',
  'Lantai 1 · Altar Ortonormal','Lantai 2 · Ruang Cermin','Puncak · Guardian Eigen'];
const result=['','Brankas terbuka. Determinan dan invers cocok.','Ketiga SPL terkalibrasi. Vektor homogen diterima.',
  'Lift bergerak mengikuti arah hasil perkalian silang.','Rank dan nulitas terverifikasi. Tangga menara terbuka.',
  'Basis ortonormal terbentuk. Ketiga kristal sejajar.','Laser mengenai reseptor. Pintu ke puncak terbuka.',
  'Metagross kalah. Guardian Eigen ditaklukkan dalam 3 pukulan!'];
const sounds=['','vault','spl','lift','rank','altar','beam','eigen'];
const layouts=[[],[1,3,3,3],[3,2,2],[3],[2,2,2,2],[3,3,3,3],[2,2,2],[2,2,2]];
const moves={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const elem=(tag,text,css='')=>{
  const el=document.createElement(tag);el.className=css;
  if(text)el.textContent=text;return el;
};
function action(label,fn,primary=false){
  const b=elem('button',label,primary?'chosen':'');b.type='button';b.onclick=fn;return b;
}
const count=xs=>xs.filter(Boolean).length;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(x,y,id)=>({x,y,id});

export function createTrials(root,{api,mod,hero,bindings,syncTheme,running,toggleRun}){
  const canvas=elem('canvas'),ctx=canvas.getContext('2d');
  canvas.width=384;canvas.height=216;
  const route=elem('div',null,'mt-route');
  const top=elem('div',null,'mt-top'),title=elem('strong'),score=elem('span'),user=elem('span');
  const bottom=elem('div',null,'mt-bottom'),msg=elem('div'),nav=elem('div'),form=elem('form',null,'mt-sheet');
  const stage=elem('div',null,'mt-stage'),held=new Map(),beam=JSON.parse(mod.tower_beam());
  let room=0,progress,art,goal,last,begin,shots=0,reflected=false,busy=false,raf,spots=[],attempt;
  const p={x:192,y:170,dx:0,dy:-1,walk:false,stride:0,run:false};
  form.hidden=true;msg.setAttribute('role','status');
  top.append(title,route,user,score,action('Keluar',leave));
  bottom.append(msg,nav);stage.append(canvas);
  root.append(top,stage,bottom,form);
  root.oncancel=e=>{e.preventDefault();back();};
  window.addEventListener('blur',()=>held.clear());
  const active=()=>root.open;
  const upper=()=>room>4;
  const number=()=>upper()?room-4:room;
  const solved=()=>!!room&&(upper()?progress.summit:progress.lab)[number()-1];
  const theme=()=>towerTheme(room,shots===3);
  const elapsed=()=> (performance.now()-begin)/1000;
  function locked(){
    if(busy||!progress)return busy;
    if(room===7)return solved()?shots<3:elapsed()<1;
    return solved()&&elapsed()<1.2;
  }
  function stop(){goal=null;held.clear();p.walk=false;}
  function leave(){
    if(locked())return;
    stop();cancelAnimationFrame(raf);form.hidden=true;root.querySelector('.mt-loading')?.remove();root.close();syncTheme();cue('menu-close');
  }
  function back(){
    if(locked())return;
    if(root.querySelector('.mt-loading')){leave();return;}
    if(!form.hidden){form.hidden=true;nav.querySelector('.chosen')?.focus();cue('menu-close');}
    else if(room)visit(0);else leave();
  }
  async function enter(){
    if(active())return;
    busy=true;form.hidden=true;top.hidden=bottom.hidden=stage.hidden=true;
    const loading=elem('div','Memasuki pelataran…','mt-loading');root.append(loading);root.showModal();
    try{
      [progress,art]=await Promise.all([api('/api/trials'),art||loadTemple()]);
      top.hidden=bottom.hidden=stage.hidden=false;loading.remove();
      visit(0);last=performance.now();raf=requestAnimationFrame(frame);
    }catch(error){
      loading.textContent='Menara belum bisa dibuka. '+error.message+' ';
      loading.append(action('Tutup',()=>{loading.remove();leave();}));
    }finally{busy=false;}
  }
  function visit(id){
    stop();room=id;form.hidden=true;attempt=null;reflected=false;begin=-Infinity;
    p.lift=null;
    shots=room===7&&solved()?3:0;
    Object.assign(p,{x:192,y:room?166:150,dx:0,dy:-1,stride:0});
    spots=room?[point(25,130,'left'),point(192,room===7?135:107,'panel'),point(359,130,'right')]:
      [point(48,173,'lab'),point(192,97,'summit')];
    update();syncTheme();cue('mt-door');
  }
  function update(){
    user.textContent=progress.username;title.textContent=names[room];
    route.replaceChildren();
    const flags=upper()?progress.summit:progress.lab;
    flags.forEach((solved,i)=>{
      const done=solved&&!(room===7&&i===2&&shots<3);
      const stop=elem('span',(upper()?'L':'B')+(i+1),done?'lit':'');
      stop.setAttribute('aria-label',stop.textContent+(done?' selesai':' terkunci'));
      route.append(stop);
    });
    const a=count(progress.lab)+'/4 panel',b=(room===7&&solved()&&shots<3?2:count(progress.summit))+'/3 tingkat';
    score.textContent=room?(upper()?b:a):a+' · '+b;
    canvas.setAttribute('aria-label',names[room]+'. '+score.textContent);
    nav.replaceChildren();
    function go(id,label,primary=false){
      nav.append(action(label,()=>walkTo(spots.find(s=>s.id===id)),primary));
    }
    if(!room){
      msg.textContent='Tangga barat menuju lab. Pintu utara menuju menara. Berjalan atau pilih tujuan.';
      go('lab','Turun ke lab',true);go('summit','Masuk menara');return;
    }
    const first=room===1||room===5;
    go('left',first?'Pelataran':'Kembali');
    if(room===7&&!solved()&&!reflected)go('panel','Coba serangan biasa',true);
    else go('panel',solved()?'Lihat hasil':room===7?'Pecahkan perisai':'Buka panel',!solved());
    const next=room===4?'Naik ke menara':room===7?'Ke pelataran':upper()?'Naik satu lantai':'Ruang berikutnya';
    go('right',next,solved());
    nav.lastChild.disabled=!solved()||(room===7&&shots<3);
    msg.textContent=solved()?result[room]:room===7?'Metagross menjaga puncak. Uji perisai Eigen.':
      'Dekati altar di utara lalu tekan '+bindings.label('interact')+', atau pilih Buka panel.';
  }
  function walkTo(target){
    if(busy||!form.hidden)return;
    stop();goal=target;
  }
  function use(id){
    if(locked())return;
    if(id==='lab')return visit(1);
    if(id==='summit')return visit(5);
    if(id==='left')return visit(room===1||room===5?0:room-1);
    if(id==='right'){
      if(!solved()){msg.textContent='Pintu masih terkunci. Selesaikan panel di tengah.';cue('mt-wrong');return;}
      return visit(room===7?0:room+1);
    }
    if(id!=='panel')return;
    p.dx=0;p.dy=-1;
    if(solved()){msg.textContent=result[room];return;}
    if(room===7&&!reflected){
      reflected=true;begin=performance.now();cue('mt-reflect');update();
      msg.textContent='Serangan biasa dipantulkan! Cari dua pasangan eigen untuk menembus perisai.';
      return;
    }
    showProblem();
  }
  function inputField(label,i){
    const box=elem('label'),zone=label.startsWith('Zona'),kind=label.startsWith('Jenis');
    const control=elem(kind||zone?'select':'input');
    if(zone||kind){
      for(const value of zone?['','ya','tidak']:['','unik','tak hingga','tidak konsisten']){
        control.add(new Option(value||'Pilih',value));
      }
    }else{
      control.maxLength=40;control.inputMode='text';control.autocomplete='off';control.spellcheck=false;
    }
    control.name='v'+i;control.required=true;
    box.append(elem('span',zone?label.slice(0,6):label),control);return box;
  }
  function showProblem(){
    stop();cue('menu-open');
    const task=JSON.parse((upper()?mod.tower_problem:mod.lab_problem)(number()));
    const error=elem('div',null,'mt-error');error.setAttribute('role','alert');
    const submit=action('Periksa jawaban',null,true);submit.type='submit';
    const footer=elem('div',null,'mt-actions');
    footer.append(action('Kembali',back),submit);
    form.replaceChildren(elem('strong',names[room]),elem('p',task.prompt));
    let i=0;
    for(const n of layouts[room]){
      const row=elem('div',null,'mt-row');
      for(let j=0;j<n;j++,i++)row.append(inputField(task.fields[i].label,i));
      form.append(row);
    }
    form.append(error,footer);form.hidden=false;form.scrollTop=0;
    form.elements[0].focus({preventScroll:true});
    form.onsubmit=async event=>{
      event.preventDefault();if(busy)return;
      const data=JSON.stringify(Array.from(new FormData(form).values(),v=>v.trim().replaceAll('−','-')));
      const check=(upper()?mod.tower_check:mod.lab_check)(number(),data);
      if(!attempt||attempt.submitted_result!==data){
        attempt={[upper()?'floor':'room']:number(),submitted_result:data,is_correct:check,
          attempt_id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')};
      }
      busy=true;submit.disabled=true;error.textContent='Memeriksa…';
      try{
        progress=await api(upper()?'/api/summit':'/api/lab',attempt);
        attempt=null;
        if(!progress.accepted){
          cue('mt-wrong');error.textContent='Jawaban ditolak. Periksa lagi nilai dan urutan komponennya.';
          error.scrollIntoView({block:'nearest'});return;
        }
        if(room===3)p.lift=JSON.parse(data).map(Number);
        begin=performance.now();form.hidden=true;update();cue('mt-'+sounds[room]);
        if(room===7)msg.textContent='Perisai pecah! Serangan Eigen dimulai.';
      }catch(e){error.textContent=e.message;}
      finally{busy=false;submit.disabled=false;}
    };
  }
  function press(e){
    const key=bindings.action(e.code);
    if(key==='back'){e.preventDefault();if(!e.repeat)back();return;}
    if(!form.hidden||e.ctrlKey||e.metaKey||e.altKey||!progress||root.querySelector('.mt-loading'))return;
    if(e.target.closest('button')&&['Space','Enter'].includes(e.code))return;
    if(key in moves){
      e.preventDefault();if(!locked()){goal=null;held.set(e.code,moves[key]);}
    }else if(key==='interact'||key==='confirm'){
      e.preventDefault();if(e.repeat||locked())return;
      stop();const near=spots.find(s=>dist(p,s)<32);
      if(near)use(near.id);else msg.textContent='Dekati penanda atau pilih tujuan di bawah.';
    }else if(key==='run'&&!e.repeat){toggleRun();msg.textContent=running()?'Mode Lari':'Mode Jalan';}
  }
  function step(dt){
    let dx=0,dy=0;
    if(goal){
      dx=goal.x-p.x;dy=goal.y-p.y;
      if(Math.hypot(dx,dy)<1){const id=goal.id;stop();if(id)use(id);return;}
    }else for(const [x,y] of held.values()){dx+=x;dy+=y;}
    const len=Math.hypot(dx,dy);p.walk=false;
    if(!len)return;
    p.run=running();p.dx=dx/len;p.dy=dy/len;
    const delta=Math.min(dt*(p.run?150:95),goal?len:Infinity);
    const x=Math.max(25,Math.min(359,p.x+delta*p.dx)),y=Math.max(room===7?119:94,Math.min(197,p.y+delta*p.dy));
    const moved=Math.hypot(x-p.x,y-p.y);p.walk=moved>.01;p.stride+=moved/5;p.x=x;p.y=y;
  }
  canvas.onclick=e=>{
    const box=canvas.getBoundingClientRect();
    const target=point((e.clientX-box.left)*384/box.width,(e.clientY-box.top)*216/box.height);
    const spot=spots.find(s=>dist(s,target)<32||(s.x===192&&Math.abs(target.x-192)<43&&target.y<s.y));
    walkTo(spot||point(Math.max(25,Math.min(359,target.x)),Math.max(room===7?119:94,Math.min(197,target.y))));
  };
  function frame(now){
    if(!active())return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(!form.hidden||locked())p.walk=false;else step(dt);
    if(room===7&&solved()&&shots<3&&elapsed()>shots*.64+.54){
      shots++;cue('mt-hit',{rate:1+shots*.1});
      msg.textContent='Pukulan Eigen '+shots+'/3 · HP Metagross '+(3-shots)+'/3';
      if(shots===3){update();cue('mt-win');syncTheme();}
    }
    paintTemple(ctx,art,hero,room,p,now/1000,solved(),elapsed(),shots,beam);
    raf=requestAnimationFrame(frame);
  }
  return {active,enter,theme,press,release:code=>held.delete(code)};
}
