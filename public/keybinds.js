// Pertahankan pilihan lama jika huruf bawaan pintasan baru sudah dipakai.
const added={trainers:['Karakter','KeyC'],bag:['Tas','KeyB'],team:['Tim','KeyT'],dex:['Pokédex','KeyK']};
export const fieldTabs=new Set(['map',...Object.keys(added)]);
export const controls={
  up:['Atas','KeyW','ArrowUp'],down:['Bawah','KeyS','ArrowDown'],left:['Kiri','KeyA','ArrowLeft'],right:['Kanan','KeyD','ArrowRight'],
  interact:['Interaksi','KeyE'],menu:['Menu','KeyF'],map:['Peta','KeyM'],run:['Jalan / lari','ShiftLeft','ShiftRight'],
  confirm:['Pilih / lanjut','KeyZ','Enter'],back:['Kembali','KeyX','Escape'],...added
};
const storageKey='kaldera.controls.v1';
const allowed=code=>/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Enter|Escape|Numpad[0-9]|Bracket(Left|Right)|Comma|Period|Slash|Minus|Equal|Semicolon|Quote|Backslash|Backquote)$/.test(code);
export const keyName=code=>({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Shift kiri',ShiftRight:'Shift kanan',Space:'Spasi',Escape:'Esc'}[code]||code?.replace(/^Key|^Digit/,'')||'—');
function defaults(){return Object.fromEntries(Object.entries(controls).map(([id,[,a,b]])=>[id,[a,b||null]]));}
export function createControls(storage){
  let keys=defaults(),capture=null;
  try{
    const saved=JSON.parse(storage.getItem(storageKey)),seen=new Set();
    const own=id=>typeof saved==='object'&&saved!==null&&Object.hasOwn(saved,id);
    const known=Object.keys(keys).filter(id=>own(id)||!Object.hasOwn(added,id));
    if(saved&&known.every(id=>own(id)&&Array.isArray(saved[id])&&saved[id].length===2&&saved[id][0]&&saved[id].every(k=>{
      if(k===null)return true;if(typeof k!=='string'||!allowed(k)||seen.has(k))return false;seen.add(k);return true;
    }))){
      for(const id of known)keys[id]=[...saved[id]];
      for(const id of Object.keys(added)){
        if(own(id))continue;
        const fallback=[keys[id][0],...Array.from('1234567890',n=>'Digit'+n),...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',n=>'Key'+n)].find(k=>!seen.has(k));
        keys[id]=[fallback,null];seen.add(fallback);
      }
    }
  }catch{}
  const action=code=>Object.keys(keys).find(id=>keys[id].includes(code));
  const save=()=>{try{storage.setItem(storageKey,JSON.stringify(keys));}catch{}};
  function assign(id,slot,code){
    if(!(id in keys)||(slot!==0&&slot!==1)||(!code&&slot===0)||(code&&!allowed(code)))return 'Tombol ini tidak tersedia.';
    const owner=action(code);
    if(code&&owner&&(owner!==id||keys[id][slot]!==code))return 'Tombol sudah dipakai untuk '+controls[owner][0]+'.';
    keys[id][slot]=code;save();return '';
  }
  function panel(parent){
    const h=document.createElement('h2');h.textContent='Pengaturan tombol';parent.append(h);
    const hint=document.createElement('p');hint.setAttribute('role','status');hint.textContent='Pilih tombol yang ingin diganti. Backspace membatalkan.';parent.append(hint);
    const grid=document.createElement('div');grid.className='binding-grid';parent.append(grid);
    for(const [id,[label]] of Object.entries(controls)){
      const name=document.createElement('strong');name.textContent=label;grid.append(name);
      for(let slot=0;slot<2;slot++){
        const button=document.createElement('button');button.type='button';button.textContent=keyName(keys[id][slot]);
        button.setAttribute('aria-label',label+' · '+(slot?'alternatif':'utama'));
        button.onclick=()=>{if(capture)capture.button.textContent=keyName(keys[capture.id][capture.slot]);capture={id,slot,button,hint};button.textContent='Tekan tombol…';hint.textContent=slot?'Tekan tombol baru. Delete mengosongkan alternatif.':'Tekan tombol baru. Backspace membatalkan.';};
        grid.append(button);
      }
    }
    const reset=document.createElement('button');reset.type='button';reset.textContent='Pulihkan tombol bawaan';
    reset.onclick=()=>{capture=null;keys=defaults();save();parent.replaceChildren();panel(parent);};parent.append(reset);
  }
  return {action,assign,panel,label:id=>keyName(keys[id][0]),cancel(){capture=null;},captureKey(e){
    if(!capture||!capture.button.isConnected){capture=null;return false;}
    e.preventDefault();
    if(e.repeat)return true;
    const {id,slot,button,hint}=capture;
    if(e.code!=='Backspace'){
      const error=e.ctrlKey||e.metaKey||e.altKey?'Pilih satu tombol.':assign(id,slot,e.code==='Delete'?null:e.code);
      if(error){hint.textContent=error;return true;}
    }
    capture=null;button.textContent=keyName(keys[id][slot]);hint.textContent=e.code==='Backspace'?'Perubahan dibatalkan.':'Tombol tersimpan.';return true;
  }};
}

