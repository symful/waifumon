import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {climate} from '../public/almanac.js';
import {nearestBank,outside} from '../public/seasons.js';
import {layout,playerAt} from '../public/terrain.js';

const world=JSON.parse(readFileSync(new URL('../public/world.json',import.meta.url)));
const sky=(date,minute=0,data={})=>climate({date,day:0,current:0,seed:0,festivals:{},...data},minute);

test('Pergantian hari mengikuti tahun kabisat dan pergantian musim',()=>{
  for(const [year,leap] of [[1900,false],[2000,true],[2028,true],[2100,false]]){
    const next=sky(year+'-02-28',1440);
    assert.equal(next.iso,year+(leap?'-02-29':'-03-01'));
    assert.equal(next.winter,leap);
  }
  assert.equal(sky('2028-02-29',1440).season,'Semi');
  assert.equal(sky('2028-05-31',1440).season,'Panas');
  assert.equal(sky('2028-08-31',1440).season,'Gugur');
  assert.equal(sky('2028-11-30',1440).season,'Dingin');
  assert.equal(sky('2028-12-31',1440).iso,'2029-01-01');
  assert.equal(sky('2028-04-16',1440*9+31,{day:9}).iso,'2028-04-16');
});

test('Tanggal acara dapat berpindah dan dekorasi mengikuti batas tahun',()=>{
  const events=date=>sky(date,0,{festivals:{Natal:'12-25',Halloween:'10-28',Panen:'02-29','Tahun Baru':'01-01'}}).events;
  assert.deepEqual(events('2028-12-14'),[{name:'Natal',left:11}]);
  assert.deepEqual(events('2028-12-31'),[{name:'Tahun Baru',left:1}]);
  assert.deepEqual(events('2028-10-28'),[{name:'Halloween',left:0}]);
  assert.deepEqual(events('2028-02-29'),[{name:'Panen',left:0}]);
  assert.deepEqual(events('2029-03-01'),[]);
});

test('Cuaca otomatis memakai musim, waktu dan hasil pengundian masing-masing keadaan',()=>{
  const summer='2028-07-20',winter='2028-12-25';
  assert.equal(sky(summer,720).weather,'Terik');
  assert.equal(sky(summer,1230).weather,'Cerah');
  assert.equal(sky(summer,360,{current:1}).weather,'Kabut');
  assert.equal(sky(summer,720,{current:2}).weather,'Badai petir');
  assert.equal(sky(winter,720,{current:2}).weather,'Badai salju');
  assert.equal(sky(winter,720,{current:2,seed:45<<8}).weather,'Salju');
  for(const date of [summer,winter]){
    const rain=sky(date,720,{forced:'Hujan'});
    assert.ok(rain.wet&&rain.rain);
    assert.equal(rain.frost,date===winter);
    assert.ok(sky(date,740,{wetUntil:800}).wet);
    assert.equal(sky(date,800,{wetUntil:800}).wet,false);
  }
});

test('Air darat menjadi es bermomentum tanpa membuka jalan pintas di Telaga Tirai atau laut',()=>{
  const cold=sky('2028-12-25'),warm=sky('2029-03-01');
  const frozen=[];
  for(const [id,area] of world.areas.entries()){
    assert.equal(outside(area),Boolean(area.grid));
    const a=layout(world,id,undefined,cold),b=layout(world,id,undefined,warm);
    for(let i=0;i<a.tiles.length;i++){
      if(a.tiles[i]===b.tiles[i])continue;
      assert.equal(a.ground[i],10);
      assert.equal(a.tiles[i],2);
      assert.equal(b.tiles[i],1);
      if(!frozen.includes(id))frozen.push(id);
    }
  }
  assert.deepEqual(frozen,[1,10,11,14]);
  const canal=layout(world,14,undefined,warm);
  const [x,y]=playerAt([38,23]);
  const safe=(a,b)=>canal.tiles[Math.floor((b+13)/8)*canal.cols+Math.floor((a+8)/8)]!==1;
  assert.equal(safe(x,y),false);
  const bank=nearestBank(canal,x,y,safe);
  assert.ok(safe(...bank));
  assert.ok(Math.hypot(x-bank[0],y-bank[1])<75);
});
