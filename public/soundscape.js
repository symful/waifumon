const builtUp=new Set(['plaza','village','market','league','hall','boutique','shop','post','home']);
const bySea=new Set(['beach','dock','harbor','canal','falls']);
const highGround=new Set(['mountain','badlands','upland']);
const indoor=new Set(['terminal','lodge','home','giftshop','shop','boutique','post','hall']);

export function themeFor(kind,area,phase,battle){
  if(battle?.winner!=null||['draw','caught','escaped'].includes(battle?.reason))return null;
  if(battle?.kind==='pvp')return 'battle-league';
  if(kind==='cave'){
    const theme=({5:'ice',6:'ember',7:'crystal'})[area]||'cave';
    return battle?'battle-'+theme:theme;
  }
  if(kind==='league'||kind==='hall')return battle?'battle-league':'league';
  if(bySea.has(kind)){
    if(battle)return 'battle-coast';
    if(kind==='falls')return 'forest';
    return kind==='harbor'&&phase==='night'?'city-night':'coast';
  }
  if(highGround.has(kind))return battle?'battle-highland':'highland';
  if(battle)return battle.kind==='trainer'?'battle-trainer':'battle-meadow';
  if(indoor.has(kind))return 'interior';
  if(builtUp.has(kind))return phase==='night'?'city-night':'city';
  return 'forest';
}

export function travelCue(from,to,teleport){
  if(teleport)return 'teleport';
  if(from==='babel'||to==='babel')return 'mt-door';
  if(indoor.has(from)||indoor.has(to))return 'door';
  if(from==='cave'||to==='cave')return 'stairs';
  return null;
}

export function surfaceFor(kind,tile){
  if(tile===2)return 'ice';
  if(tile===9||['home','giftshop','shop','boutique','post'].includes(kind))return 'wood';
  if(tile===16)return 'sand';
  if([8,12,13,14].includes(tile))return 'grass';
  if(kind==='cave'||[4,5,6,7,15,17,19].includes(tile))return 'stone';
  return 'earth';
}

export function towerTheme(room,guardianDown){
  if(room===7&&!guardianDown)return 'menara-eigen';
  return room>4?'menara-langit':'menara-lab';
}
