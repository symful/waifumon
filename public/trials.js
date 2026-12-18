import {towerTheme} from './soundscape.js?v=babel2';
import {cue} from './game-audio.js';
import {paintLocks,paintAltar} from './menara-art.js?v=babel2';

const result=['','Brankas terbuka. Determinan dan invers cocok.','Ketiga SPL terkalibrasi. Vektor homogen diterima.',
  'Lift bergerak mengikuti arah hasil perkalian silang.','Rank dan nulitas terverifikasi. Lift ke lobi terbuka.',
  'Basis ortonormal terbentuk. Ketiga kristal sejajar.','Laser mengenai reseptor. Pintu ke puncak terbuka.',
  'Metagross kalah. Guardian Eigen ditaklukkan dalam 3 pukulan!'];
const sounds=['','vault','spl','lift','rank','altar','beam','eigen'];
const layouts=[[],[1,3,3,3],[3,2,2],[3],[2,2,2,2],[3,3,3,3],[2,2,2],[2,2,2]];
const elem=(tag,text,css='')=>{
  const el=document.createElement(tag);el.className=css;
  if(text)el.textContent=text;return el;
};
function action(label,fn,primary=false){
  const b=elem('button',label,primary?'chosen':'');b.type='button';b.onclick=fn;return b;
}
const count=xs=>xs.filter(Boolean).length;

export function createTrials(root,{api,mod,bindings,syncTheme,notice,progress,boss}){
  const form=elem('form',null,'mt-sheet'),beam=JSON.parse(mod.tower_beam());
  let room,scene,begin=-Infinity,shots=0,reflected=false,busy=false,attempt,lift;
  root.append(form);
  root.oncancel=e=>{e.preventDefault();back();};
  const upper=()=>room>4;
  const number=()=>upper()?room-4:room;
  const done=id=>id>4?progress.summit[id-5]:progress.lab[id-1];
  const solved=()=>!!room&&done(room);
  const theme=()=>towerTheme(room,shots===3);
  const elapsed=()=> (performance.now()-begin)/1000;
  const score=()=>count(progress.lab)+'/4 panel · '+count(progress.summit)+'/3 tingkat';
  function locked(){
    if(!room)return false;
    if(room===7)return solved()?shots<3:elapsed()<1;
    return solved()&&elapsed()<1.2;
  }
  function back(){
    if(busy||!root.open)return;
    root.close();cue('menu-close');
  }
  function visit(next){
    scene=next;room=next.area.babel;attempt=null;reflected=false;begin=-Infinity;
    lift=null;shots=room===7&&solved()?3:0;
  }
  function nearby(x,y){
    if(!room)return;
    const [col,row]=scene.area.altar;
    const dx=Math.abs(x+8-(col*8+4)),dy=y+13-(row*8+4);
    const span=room===7?36:28;
    if(dx>span+15||dy>21||dy<-(room===7?59:49))return;
    const label=solved()?'Lihat hasil':room!==7?'Buka panel':reflected?'Pecahkan perisai':'Coba serangan biasa';
    return {kind:'altar',label};
  }
  function use(){
    if(!room||busy||locked())return;
    if(solved()){notice(result[room]);return;}
    if(room===7&&!reflected){
      reflected=true;begin=performance.now();cue('mt-reflect');
      notice('Serangan dipantulkan! Tekan '+bindings.label('interact')+' lagi untuk memecahkan perisai Eigen.');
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
    cue('menu-open');
    const task=JSON.parse((upper()?mod.tower_problem:mod.lab_problem)(number()));
    const error=elem('div',null,'mt-error');error.setAttribute('role','alert');
    const submit=action('Periksa jawaban',null,true);submit.type='submit';
    const footer=elem('div',null,'mt-actions');
    footer.append(action('Kembali',back),submit);
    form.replaceChildren(elem('strong',scene.area.name),elem('p',task.prompt));
    let i=0;
    for(const n of layouts[room]){
      const row=elem('div',null,'mt-row');
      for(let j=0;j<n;j++,i++)row.append(inputField(task.fields[i].label,i));
      form.append(row);
    }
    form.append(error,footer);root.showModal();root.scrollTop=0;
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
        if(room===3)lift=JSON.parse(data).map(Number);
        begin=performance.now();root.close();cue('mt-'+sounds[room]);
        notice(room===7?'Perisai pecah! Serangan Eigen dimulai.':result[room]);
      }catch(e){error.textContent=e.message;}
      finally{busy=false;submit.disabled=false;}
    };
  }
  function press(e){
    if(!root.open){e.preventDefault();return;}
    if(bindings.action(e.code)==='back'){
      e.preventDefault();if(!e.repeat)back();
    }
  }
  function draw(ctx,engine,now){
    const dx=engine.camera_x(),dy=engine.camera_y();
    paintLocks(ctx,scene,dx,dy,done);
    if(!room)return;
    if(room===7&&solved()&&shots<3&&elapsed()>shots*.64+.54){
      shots++;cue('mt-hit',{rate:1+shots*.1});
      if(shots===3){notice(result[7]);cue('mt-win');syncTheme();}
    }
    const [col,row]=scene.area.altar;
    const x=col*8+4-192,y=row*8+4-(room===7?106:82);
    const player={x:engine.get_pos_x()+8-x,y:engine.get_pos_y()+13-y,lift};
    ctx.save();ctx.translate(x-dx,y-dy);
    paintAltar(ctx,boss,room,player,now/1000,solved(),elapsed(),shots,beam);
    ctx.restore();
  }
  return {active:()=>root.open||locked(),visit,nearby,use,done,score,theme,draw,press};
}
