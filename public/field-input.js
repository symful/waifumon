// Check a sequence only after its short leader has been deliberately typed in the field.
export function fieldKeyboard([leader,length],submit){
  let prefix='',sequence='',lastKey=0;
  function reset(){prefix='';sequence='';lastKey=0;}
  return {reset,handle(event){
    if(event.repeat)return false;
    if(event.ctrlKey||event.altKey||event.metaKey||!(/^[a-z]$/i.test(event.key))){reset();return false;}
    const now=performance.now();
    if(now-lastKey>4500)reset();
    lastKey=now;
    const letter=event.key.toLowerCase();
    if(!sequence){
      prefix=(prefix+letter).slice(-leader.length);
      if(prefix!==leader)return false;
      sequence=prefix;prefix='';return true;
    }
    sequence+=letter;
    if(sequence.length===length){
      const completed=sequence;reset();submit(completed);
    }
    return true;
  }};
}
