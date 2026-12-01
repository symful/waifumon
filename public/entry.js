import {switchScene} from './transitions.js';
import {cue} from './game-audio.js';
const byId=id=>document.getElementById(id);
const title=byId('title-screen'),account=byId('account-screen');
let registering=false,switching=false;

export function setRegistration(on){
  registering=on;
  byId('mode-login').setAttribute('aria-pressed',String(!on));
  byId('mode-register').setAttribute('aria-pressed',String(on));
  byId('confirm-label').hidden=!on;
  const confirm=byId('confirm-pass');confirm.disabled=!on;confirm.required=on;confirm.value='';confirm.setCustomValidity('');
  byId('upass').autocomplete=on?'new-password':'current-password';
  byId('login').textContent=on?'Daftarkan trainer':'Masuk ke Kaldera';
  byId('login-error').textContent='';
}
async function openAccount(){
  if(switching||title.hidden)return;
  cue('start');
  switching=true;title.inert=true;account.inert=true;
  try{
    await switchScene(byId('entry'),'start',()=>{
      title.hidden=true;account.hidden=false;account.inert=false;
      byId('mode-login').focus({preventScroll:true});
    });
  }finally{
    title.inert=false;account.inert=false;switching=false;
  }
}
byId('title-start').onclick=openAccount;
window.addEventListener('keydown',e=>{
  if(byId('entry').hidden||title.hidden||e.target.closest?.('[data-sound-toggle]')||e.repeat||e.ctrlKey||e.metaKey||e.altKey||['Tab','Shift','Control','Alt','Meta'].includes(e.key))return;
  e.preventDefault();openAccount();
});
byId('back-title').onclick=()=>{
  if(switching)return;
  cue('menu-close');
  account.hidden=true;title.hidden=false;byId('upass').value='';setRegistration(false);
  byId('title-start').focus({preventScroll:true});
};
byId('mode-login').onclick=()=>{setRegistration(false);cue('select');};
byId('mode-register').onclick=()=>{setRegistration(true);cue('select');};
for(const field of [byId('upass'),byId('confirm-pass')]){
  field.oninput=()=>byId('confirm-pass').setCustomValidity('');
}
export function accountEndpoint(){
  if(registering&&byId('upass').value!==byId('confirm-pass').value){
    byId('confirm-pass').setCustomValidity('Ketik ulang kata sandi yang sama.');
    byId('confirm-pass').reportValidity();return null;
  }
  return registering?'/api/register':'/api/login';
}
export function lockAccount(locked){
  for(const id of ['login','mode-register','mode-login','back-title'])byId(id).disabled=locked;
}
