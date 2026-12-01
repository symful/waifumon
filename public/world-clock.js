let sample,received;
export function syncClock(value){
  sample=value;received=performance.now();
}
export function clockOrigin(){return sample.origin_ms;}
export function clockMinutes(){
  const elapsed=sample.server_ms-sample.origin_ms+performance.now()-received;
  return 360+elapsed/sample.minute_ms;
}
export function phaseAt(minutes){
  const time=((minutes%1440)+1440)%1440;
  return time<360||time>=1140?'night':time<660?'morning':time<960?'day':'evening';
}
export function clockReading(){
  const minutes=Math.floor(clockMinutes());
  const time=((minutes%1440)+1440)%1440;
  const phase=phaseAt(minutes);
  const hour=String(Math.floor(time/60)).padStart(2,'0');
  const minute=String(time%60).padStart(2,'0');
  return {minutes,phase,text:hour+':'+minute,label:{morning:'Pagi',day:'Siang',evening:'Sore',night:'Malam'}[phase]};
}
