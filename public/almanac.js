const seasons=['Dingin','Semi','Panas','Gugur'];
const base=['Cerah','Berawan','Hujan'];
const day=86400000;
const dateLabel=(date,options)=>date.toLocaleDateString('id-ID',{...options,timeZone:'UTC'});
const dateAt=iso=>new Date(iso+'T00:00:00Z');
const isoOf=date=>date.toISOString().slice(0,10);
const percent=x=>Math.round(x*1000)/10+'%';

// Keep the three probabilities of the exercise. Each state has seasonal variants.
export function climate(data,minutes){
  const date=new Date(+dateAt(data.date)+(Math.floor(minutes/1440)-data.day)*day);
  const season=seasons[Math.floor(((date.getUTCMonth()+1)%12)/3)];
  const winter=season==='Dingin',summer=season==='Panas';
  const roll=(data.seed>>>8)%100;
  const hour=((minutes%1440)+1440)%1440/60;
  let weather=data.forced;
  if(!weather){
    if(data.current===0)weather=summer && hour>=10 && hour<16 && roll<60?'Terik':'Cerah';
    if(data.current===1)weather=roll<25 && hour<10?'Kabut':roll>76?'Angin kencang':'Berawan';
    if(data.current===2){
      if(winter)weather=roll<20?'Badai salju':roll<78?'Salju':roll<87?'Hujan es':'Hujan';
      else weather=roll<(summer?33:18)?'Badai petir':roll<50?'Gerimis':'Hujan';
    }
  }
  const snow=weather==='Salju'||weather==='Badai salju';
  const rain=['Gerimis','Hujan','Badai petir','Hujan es'].includes(weather);
  const storm=weather.startsWith('Badai');
  const wet=rain||minutes<data.wetUntil;
  const events=[];
  for(const [name,md] of Object.entries(data.festivals)){
    const lead=name==='Natal'?11:name==='Halloween'?6:2;
    for(const year of [date.getUTCFullYear()-1,date.getUTCFullYear(),date.getUTCFullYear()+1]){
      const when=dateAt(String(year).padStart(4,'0')+'-'+md);
      if(!Number.isFinite(+when)||isoOf(when).slice(5)!==md)continue;
      const left=(when-date)/day;
      if(left>=-1&&left<=lead){events.push({name,left});break;}
    }
  }
  events.sort((a,b)=>Math.abs(a.left)-Math.abs(b.left));
  const frost=winter||snow;
  const key=[season,weather,wet,...events.map(e=>e.name)].join('/');
  return {date,iso:isoOf(date),short:dateLabel(date,{day:'numeric',month:'short'}),season,weather,winter,summer,frost,snow,rain,storm,wet,events,key};
}

function element(tag,text,cls){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  return el;
}
function button(text,onClick){
  const el=element('button',text);el.type='button';el.onclick=onClick;return el;
}

export function calendarPanel(panel,data,sky,submit){
  let chosen=dateAt(sky.iso);
  const frame=element('section',null,'almanac');
  const heading=element('h2'),grid=element('div',null,'month-days');
  const label=element('p'),event=element('select');
  event.setAttribute('aria-label','Pilih acara tahunan');
  for(const name of Object.keys(data.festivals))event.add(new Option(name,name));
  const bar=element('div',null,'month-bar');
  function shift(by){
    chosen.setUTCDate(1);chosen.setUTCMonth(chosen.getUTCMonth()+by);draw();
  }
  const prev=button('◀',()=>shift(-1)),next=button('▶',()=>shift(1));
  prev.setAttribute('aria-label','Bulan lalu');next.setAttribute('aria-label','Bulan depan');
  bar.append(prev,heading,next);
  const festivalList=element('div',null,'festival-list');
  function draw(){
    const stamp=isoOf(chosen),prefix=stamp.slice(0,7);
    const first=dateAt(prefix+'-01'),end=new Date(+first);
    end.setUTCMonth(end.getUTCMonth()+1,0);
    prev.disabled=prefix==='0001-01';next.disabled=prefix==='9998-12';
    heading.textContent=dateLabel(first,{month:'long',year:'numeric'});
    grid.replaceChildren();festivalList.replaceChildren();
    for(const name of ['Sen','Sel','Rab','Kam','Jum','Sab','Min'])grid.append(element('span',name));
    for(let i=0;i<(first.getUTCDay()+6)%7;i++)grid.append(element('span'));
    for(let d=1;d<=end.getUTCDate();d++){
      const iso=prefix+'-'+String(d).padStart(2,'0');
      const festivals=Object.keys(data.festivals).filter(name=>data.festivals[name]===iso.slice(5));
      const cell=button(d,()=>{chosen=dateAt(iso);draw();grid.querySelector('[aria-pressed=true]').focus();});
      cell.setAttribute('aria-pressed',String(iso===stamp));
      if(iso===sky.iso)cell.setAttribute('aria-current','date');
      if(festivals.length){
        cell.className='festival-day';cell.title=festivals.join(', ');
        festivalList.append(element('span',d+' '+cell.title));
      }
      grid.append(cell);
    }
    label.textContent='Acara tahunan · '+dateLabel(chosen,{day:'numeric',month:'long'});
  }
  draw();
  const edit=element('div',null,'festival-edit');
  edit.append(event,button('Tetapkan',()=>submit({op:'festival',date:isoOf(chosen),name:event.value})));
  frame.append(bar,grid,festivalList,label,edit);
  const forecast=element('section',null,'forecast');
  forecast.append(element('h2',sky.weather+' · Musim '+sky.season),
    element('p',dateLabel(sky.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})));
  for(const e of sky.events)forecast.append(element('strong',e.name+(e.left>0?' · '+e.left+' hari lagi':e.left===0?' hari ini':' kemarin')));
  forecast.append(element('p',data.forced?'Cuaca dikunci. Perbarui untuk kembali otomatis.':'Cuaca diperbarui tiap 3 jam Kaldera.'),
    element('strong','Peluang berikutnya'));
  for(let i=0;i<3;i++){
    const row=element('div',null,'forecast-row'),meter=element('meter');
    meter.value=data.forecast[i];meter.setAttribute('aria-label',base[i]);
    row.append(element('span',base[i]),meter,element('span',percent(data.forecast[i])));forecast.append(row);
  }
  forecast.append(button('Perbarui cuaca',()=>submit({op:'advance',seed:data.seed})),
    element('p','Dari '+base[data.from]+' → '+base[data.current]+' · '+data.last.map(percent).join(' / ')),
    element('small','Urutan peluang · Cerah, Berawan, Hujan. Salju dan badai mengikuti keadaan Hujan.'));
  const wrap=element('div',null,'calendar-layout');wrap.append(frame,forecast);panel.append(wrap);
}
