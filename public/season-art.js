// Pixel patterns share a 1 px outline with the scenery drawn in the framebuffer.
const ink={k:'#443346',b:'#844333',r:'#ba3540',R:'#ff6850',p:'#d54e87',P:'#ff9aae',
  w:'#fff8dc',s:'#b1d7e6',g:'#226256',G:'#479562',l:'#a0c65c',y:'#ffcc58',o:'#e67828',
  a:'#3f6790',A:'#6fc5d8',v:'#85558d',t:'#c78548',d:'#624134'};
const sprites={
  Natal:[
    '.......y.......','.....yyyyy.....','......yyy......','.....y.g.y.....',
    '......gGg......','.....gGwGg.....','....gRwwGGg....','...gGwylGRGg...',
    '..gwwwGGGwwgg..','.....gRGGg.....','....gGwyGGg....','...gGwwGGGRg...',
    '..gwwGGRGGwwg..','.gGGlyGGwwwGGg.','ggwwwGGgGGlGGgg','...ggggbgggg...',
    '.rryrrdbd.wwpww','.RRyRRdbd.yypyy','.rryrrdbd.rryrr'],
  Halloween:[
    '.......gll.....','......gb.......','...kkkdbkkkk...',
    '.kkoootooookkk.','kooyooooyooookk','kokkooookkoorok','kokykookykorrok',
    'kooooorooooorok','krokookokookrok','.krokkkkkkrrok.','..krrroorrrok..','...kkkkkkkkk...'],
  Hanami:[
    '.....ppp....','..pppPPppp..','.pPPPwwPPPp.','pPPwwywwPPpp',
    '.pPwywywPpp.','..ppPwwPp...','.llgppppgll.','..gggddggg..','.....db.....','....ddb.....'],
  'Tahun Baru':[
    '....yy.....','..y.ww.y...','...yyyy....','y.yywwyy.y.','...yyyy....',
    '..y.ww.y...','....yy.....','...kaak....','..kaAAak...','..kayyak...','...kbbk....','....bb.....'],
  Panen:[
    '..y...y...y.','.oyy.yoy.yo.','..oo.yoo.oo.','.yyy.oyo.oy.','..oyyyyyyo..','...ooooyo...',
    '..bddddddb..','.btbtbbtbtb.','.dbtbtbtbbd.','..dbbbbbbd..','...dddddd...'],
  'Festival Laut':[
    '....aaa....','...awwwa...','..awAaAwa..','.aAAwwwAAa.','aAAAwgwAAAa',
    'aAAwwgwAAaa','.aawwwwAaa.','..aaaaaaa..','.....b.....','..krrbrrk..','...krrrk...','..AAAwwAA..'],
  wreath:['..gGGgg..','.gGyygGg.','gGrg.gGlg','gG.....Gg','gl.....rg','gG.....Gg','.gGrgrGg.','..grRrg..','..r...r..'],
  ghost:['..kkkk..','.kwwwwk.','kwwwwwwk','kwkkwkwk','kwkkwkwk','kwwwwwwk','kwswwswk','kswsswsk','k.kk.kk.'],
  lantern:['..kkk..','.pPPPp.','pPwwwPp','pPwyyPp','pPwyyPp','pPwwwPp','.pPPPp.','..kkk..','...y...','..ppp..'],
  bells:['...yy...','..RrrR..','.ry..yr.','.oy..yo.','oyyyyooy','oooooooo','..b..b..'],
  apple:['....bgG.','...bgg..','.rrbrRr.','rRRRrrRr','rRywRrrr','rRrrrrrr','.rrbrrb.','..bbdb..'],
  ring:['..arrrra..','.asRRRRsa.','assaaaaasa','rRa....aRr','rRa....aRr','assaaaaasa','.asrrrrsa.','..arrrra..'],
  board:[
    '...kk.......kk...','..kyyk.....kyyk..','.kkkkkkkkkkkkkkk.',
    'ktttttttttttttttk','kbyyyyyyyyyyyyybk','kbwdwdwdwwdwdwwbk',
    'kbwwdwwwdwwwwdwbk','kbwwwwwwwwwwwwwbk','kbwddddwddddwwwbk',
    'kbwwwwwwwwwwwwwbk','kbbbbbbbbbbbbbbbk','.kkdkkrkykrkkdkk.','..ktk.kyryk.ktk..','..kbk..kyk..kbk..','..kdk...k...kdk..'],
  coach:[
    '.....kkk.....','...kkrRRkk...','..krRwwRRrk..','..krryyrrrrk.',
    '.kbkkkkkkkk..','.kbtwwwwwbk..','.kdwkwkwtdk..','.kbwwttwtbk..',
    '.kddtwwtddk..','..krkyykrk...','.kRrkwakrRk..','kRrakwakrRrk.',
    'kwkagyagkwwk.','.kkaaaakkmk..','..kwwwwwkk...','..kakkkak....',
    '..kak.kak....','..ktk.ktk....','.kbbk.kbbk...','.kkkk.kkkk...'],
  snowman:[
    '...kkkk...','...krrk...','..kkkkkk..','..swwwws..','..skwkwooo','..swwwws..',
    '..rrrrrrr.','.swwwkwrs.','swwwwkwwss','swwwwkwwss','.ssssssss.'],
  sunflower:['..yyy..','.yoyoy.','yobbboy','.yoby..','..yyy..','l..g..l','.lgggl.','...g...'],
  blossom:['..PP..','.PwwP.','PwywwP','.PwwP.','..Pg..','.gggll'],
  mushroom:['..rrr..','.rwwrr.','rrrwrro','bbbwbbb','..ww...','..ss...'],
  frost:['..w..','w.w.w','.www.','w.w.w','..w..']
};
const atlas=new Map();
export function stamp(ctx,name,x,y,scale=1){
  if(!atlas.has(name)){
    const rows=sprites[name],art=document.createElement('canvas');
    art.width=Math.max(...rows.map(row=>row.length));art.height=rows.length;
    const c=art.getContext('2d');
    rows.forEach((row,j)=>Array.from(row).forEach((ch,i)=>{
      if(ch==='.')return;
      c.fillStyle=ink[ch]||ink.k;c.fillRect(i,j,1,1);
    }));
    atlas.set(name,art);
  }
  const img=atlas.get(name);
  ctx.drawImage(img,Math.round(x-img.width*scale/2),Math.round(y-img.height*scale),img.width*scale,img.height*scale);
}

export function bunting(ctx,x,y,width,festival){
  const palette={
    Natal:['#e94345','#fff1a6','#36ba85'],Halloween:['#ed8c31','#764379','#cc5531'],
    Hanami:['#e67399','#ffe9cf','#ff95a4'],Panen:['#f6c13c','#b0431d','#e67f2c'],
    'Festival Laut':['#39a0c3','#ffefbf','#e35846'],'Tahun Baru':['#ffd656','#f6f0dd','#67aeba']
  }[festival];
  for(let i=0;i<width;i++){
    const sag=Math.round(4*Math.sin(i*Math.PI/width));
    ctx.fillStyle='#594132';ctx.fillRect(x+i,y+sag,1,1);
    if(i%6===3){
      ctx.fillStyle=palette[Math.floor(i/6)%3];
      ctx.fillRect(x+i-1,y+sag+1,3,2);ctx.fillRect(x+i,y+sag+3,1,1);
      ctx.fillStyle='#fff5ba';ctx.fillRect(x+i,y+sag+1,1,1);
    }
  }
}
