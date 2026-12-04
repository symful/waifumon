const portraitRevision=new URL(import.meta.url).search;
// A line stores the indices of its speaker and addressee, then the spoken text.
export function createDialogue(element,{onLine,onClose}) {
  const stage=element.querySelector('.dialogue-cast');
  const name=element.querySelector('.dialogue-name');
  const hearts=element.querySelector('.dialogue-hearts');
  const text=element.querySelector('.dialogue-line');
  const actions=element.querySelector('.dialogue-actions');
  const next=element.querySelector('.dialogue-next');
  let scene, line=0, choices=[];

  function present() {
    const [speaker,listener,words]=scene.lines[line];
    const actor=scene.cast[speaker];
    [...stage.children].forEach((portrait,index)=>{
      portrait.classList.toggle('speaking',index===speaker);
      const toward=index===speaker?listener:speaker;
      portrait.dataset.facing=toward>index?'right':'left';
    });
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
    actions.replaceChildren();
    const last=line===scene.lines.length-1;
    if(last)for(const choice of choices){
      const button=document.createElement('button');
      button.type='button';button.textContent=choice.label;
      button.onclick=()=>{close();choice.run();};
      actions.append(button);
    }
    next.textContent=last?'Selesai':'Lanjut ▸';
    onLine();
  }
  function advance(){
    if(!element.open)return;
    if(line+1===scene.lines.length)close();
    else {line++;present();}
  }
  function close(){
    if(!element.open)return;
    element.close();
    element.closest('#game').classList.remove('in-dialogue');
    stage.replaceChildren();actions.replaceChildren();
    scene=null;choices=[];onClose();
  }
  function open(conversation,options=[]){
    if(element.open)return;
    scene=conversation;line=0;choices=options;
    stage.replaceChildren(...scene.cast.map(actor=>{
      const figure=document.createElement('div');
      const img=document.createElement('img');
      img.src='/art/dialogue/'+actor.portrait+'.webp'+portraitRevision;img.alt='';
      figure.dataset.portrait=actor.portrait;
      figure.className='dialogue-portrait';figure.append(img);
      return figure;
    }));
    element.closest('#game').classList.add('in-dialogue');
    present();element.showModal();next.focus({preventScroll:true});
  }
  next.onclick=advance;
  element.querySelector('.dialogue-dismiss').onclick=close;
  element.addEventListener('cancel',event=>{event.preventDefault();close();});
  return {get active(){return element.open;},open,advance,close};
}

