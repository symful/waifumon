import {continueConversation} from './dialogue-stories.js?v=emotes1';
import {printText} from './gba/gba.js';
const portraitRevision=new URL(import.meta.url).search;
function portraitUrl(actor,mood){
  if(actor.customPortrait&&!mood)return actor.customPortrait;
  const path=mood?'expressions/'+(actor.expressionSet||actor.portrait)+'/'+mood:actor.portrait;
  return '/art/dialogue/'+path+'.webp'+portraitRevision;
}
export function createDialogue(element,{onLine,onClose}) {
  const stage=element.querySelector('.dialogue-cast');
  const name=element.querySelector('.dialogue-name');
  const hearts=element.querySelector('.dialogue-hearts');
  const text=element.querySelector('.dialogue-line');
  const actions=element.querySelector('.dialogue-actions');
  const next=element.querySelector('.dialogue-next');
  let scene, line=0, choices=[];
  let firstPartner,partner;
  let printCancel=null, printing=false;
  const visits=new Map();
  const loaded=new Map();

  function loadPortrait(actor,mood){
    const url=portraitUrl(actor,mood);
    const key=actor.moodPortrait&&mood?'mc/'+mood:url;
    if(!loaded.has(key)){
      const source=mood&&actor.moodPortrait?actor.moodPortrait(mood):url;
      const result=Promise.resolve(source).then(async src=>{
        const image=new Image();image.src=src;await image.decode();return image;
      }).catch(()=>null);
      loaded.set(key,result);
    }
    return loaded.get(key);
  }
  function setPortrait(figure,actor,mood){
    const url=portraitUrl(actor,mood);
    figure.dataset.expression=mood||'neutral';
    if(figure.dataset.request===url)return;
    figure.dataset.request=url;
    loadPortrait(actor,mood).then(image=>{
      if(figure.dataset.request!==url||figure.parentNode!==stage)return;
      if(!image){figure.firstChild.src=portraitUrl(actor);return;}
      const nextImage=image.cloneNode();nextImage.alt='';
      figure.replaceChildren(nextImage);
    });
  }
  function more(){
    const key=scene.cast[partner].portrait;
    const visit=visits.get(key)||0;
    const nextScene=continueConversation(scene.cast,partner,visit);
    if(!nextScene)return;
    visits.delete(key);
    visits.set(key,visit+1);
    // Only the most recent 200 portraits matter; older visits drop off first.
    while(visits.size>200)visits.delete(visits.keys().next().value);
    scene=nextScene;line=0;
    if(scene.cast.length===3)partner=partner===1?2:1;
    present();(actions.querySelector('button')||next).focus({preventScroll:true});
  }

  function present() {
    const [speaker,listener,words,mood,reaction]=scene.lines[line];
    const actor=scene.cast[speaker];
    [...stage.children].forEach((portrait,index)=>{
      portrait.classList.toggle('speaking',index===speaker);
      const toward=index===speaker?listener:speaker;
      portrait.dataset.facing=toward>index?'right':'left';
      setPortrait(portrait,scene.cast[index],index===speaker?mood:index===listener?reaction:undefined);
    });
    const upcoming=scene.lines[line+1];
    if(upcoming){
      loadPortrait(scene.cast[upcoming[0]],upcoming[3]);
      if(upcoming[4])loadPortrait(scene.cast[upcoming[1]],upcoming[4]);
    }
    name.textContent=actor.name;
    hearts.hidden=actor.hearts===undefined;
    hearts.replaceChildren();
    if(!hearts.hidden){
      hearts.setAttribute('aria-label',actor.hearts+' dari 5 hati');
      for(let i=0;i<5;i++){
        const heart=document.createElement('span');
        heart.textContent=i<actor.hearts?'♥':'♡';
        heart.setAttribute('aria-hidden','true');
        hearts.append(heart);
      }
    }
    text.textContent=words;
    // GBA dialogue prints a glyph every other frame, and the first A press
    // completes the line instead of skipping it.
    printCancel?.();
    printing=true;
    printCancel=printText(text,words,{done(){printing=false;}});
    actions.replaceChildren();
    const last=line===scene.lines.length-1;
    if(last)for(const choice of choices){
      const button=document.createElement('button');
      button.type='button';button.textContent=choice.label;
      button.onclick=()=>{close(choice.keepCast===true);choice.run();};
      actions.append(button);
    }
    if(last&&firstPartner){
      const button=document.createElement('button');
      button.type='button';button.textContent='Ngobrol lagi';button.onclick=more;
      actions.append(button);
    }
    next.textContent=last?'Selesai':'Lanjut ▸';
    next.dataset.last=String(last);
    // Choices appear with the last line: put the caret on the first one so
    // Enter picks it and Tab still reaches the rest.
    if(element.open&&last&&choices.length)actions.firstElementChild?.focus({preventScroll:true});
    onLine();
  }
  function advance(){
    if(!element.open)return;
    if(printing){printCancel?.();printing=false;return;}
    if(line+1===scene.lines.length)close();
    else {line++;present();}
  }
  function close(keepCast=false){
    if(!element.open)return;
    element.close();
    element.closest('#game').classList.remove('in-dialogue');
    stage.replaceChildren();actions.replaceChildren();
    scene=null;choices=[];loaded.clear();onClose(keepCast===true);
  }
  function open(conversation,options=[]){
    if(element.open)return;
    scene=conversation;line=0;choices=options;
    firstPartner=scene.lines[0][0]||scene.lines[0][1];partner=firstPartner;
    stage.replaceChildren(...scene.cast.map(actor=>{
      const figure=document.createElement('div');
      const img=document.createElement('img');
      img.src=portraitUrl(actor);img.alt='';
      figure.dataset.portrait=actor.portrait;
      figure.className='dialogue-portrait';figure.append(img);
      return figure;
    }));
    element.closest('#game').classList.add('in-dialogue');
    present();element.showModal();
    (actions.querySelector('button')||next).focus({preventScroll:true});
  }
  next.onclick=advance;
  element.querySelector('.dialogue-dismiss').onclick=close;
  element.addEventListener('cancel',event=>{event.preventDefault();close();});
  return {get active(){return element.open;},open,advance,close};
}

