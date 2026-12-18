const sectorTypes=new Set(['dock','terminal','plaza','route','garden','forest','village','league','market','harbor','canal','boutique','shop','giftshop','hall','post','beach','mountain','badlands','falls','upland']);

export function battleBackdrop(areaId,battleId,area){
  let group=area?.type;
  if(group==='lodge')return '/art/arenas/home-15-'+(1+Math.abs(battleId||0)%2)+'.webp';
  let variants=2;
  if(group==='babel'){
    group='babel-'+area.babel;
  }else if(group==='cave'&&areaId>=2&&areaId<=7){
    group='prisma-'+(areaId-1);
    variants=4;
  }else if(group==='home'&&Number.isInteger(area.owner)&&area.owner>=0&&area.owner<16){
    group='home-'+area.owner;
  }else if(!sectorTypes.has(group)){
    return '/art/kaldera.png';
  }
  // The server's battle ID is shared by both trainers and survives a reconnect.
  const seed=Number.isSafeInteger(battleId)?battleId:0;
  const index=((seed+(Number(areaId)||0))%variants+variants)%variants;
  return '/art/arenas/'+group+'-'+(index+1)+'.webp';
}
