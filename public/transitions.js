// Swap scenes while the two shutters meet. Reduced-motion users get the same swap immediately.
export async function switchScene(parent,kind,swap){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate){swap();return;}
  const cover=document.createElement('div');
  cover.className='scene-shutter '+kind;cover.setAttribute('aria-hidden','true');
  const panels=[document.createElement('i'),document.createElement('i')];
  cover.append(...panels);parent.append(cover);
  const timing=kind==='start'?[170,210]:[85,110];
  const animate=(from,to,duration)=>Promise.all(panels.map(p=>p.animate(
    [{transform:'scaleY('+from+')'},{transform:'scaleY('+to+')'}],
    {duration,fill:'forwards',easing:'cubic-bezier(.33,0,.24,1)'}).finished));
  try{
    await animate(0,1,timing[0]);swap();await animate(1,0,timing[1]);
  }finally{cover.remove();}
}
