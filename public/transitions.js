// Swap scenes while the two shutters meet. Reduced-motion users, browsers
// without WAAPI, and background tabs get the swap immediately — an animation
// that never finishes must never strand the caller.
export async function switchScene(parent,kind,swap){
  const noAnimation=!Element.prototype.animate
    || matchMedia('(prefers-reduced-motion: reduce)').matches
    || document.hidden
    || !document.hasFocus();
  if(noAnimation){swap();return;}
  const cover=document.createElement('div');
  cover.className='scene-shutter '+kind;cover.setAttribute('aria-hidden','true');
  const panels=[document.createElement('i'),document.createElement('i')];
  cover.append(...panels);parent.append(cover);
  const timing=kind==='start'?[170,210]:[85,110];
  const animate=(from,to,duration)=>panels.map(p=>p.animate(
    [{transform:'scaleY('+from+')'},{transform:'scaleY('+to+')'}],
    {duration,fill:'forwards',easing:'cubic-bezier(.33,0,.24,1)'}).finished);
  // A throttled tab pauses WAAPI; race the animation against a timer so the
  // scene still swaps and the caller never waits forever.
  const settled=(promises,duration)=>Promise.race([
    Promise.all(promises.map(p=>p.catch(()=>{}))),
    new Promise(resolve=>setTimeout(resolve,duration+150)),
  ]);
  try{
    await settled(animate(0,1,timing[0]),timing[0]);
    swap();
    await settled(animate(1,0,timing[1]),timing[1]);
  }finally{cover.remove();}
}
