import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {itinerary} from '../public/trainer-album.js';
import {phaseAt} from '../public/world-clock.js';
import {dailyTrainers} from '../public/schedules.js';
const root=new URL('../public/',import.meta.url);
const data=file=>JSON.parse(readFileSync(new URL(file,root)));
const world=data('world.json'),schedules=data('schedules.json'),routines=new Map(data('routines.json').map(r=>[r.id,r]));

test('Jadwal Dex mengikuti jadwal penghuni, termasuk tidur dan kunjungan yang lewat tengah malam',()=>{
  for(let day=0;day<6;day++){
    const entries=world.trainers.map((_,id)=>itinerary(id,day*1440,schedules,routines));
    assert.deepEqual(entries[0],[]);
    for(let minute=0;minute<1440;minute++){
      const now=day*1440+minute;
      for(const actor of dailyTrainers(schedules[phaseAt(now)],routines,now)){
        const rows=entries[actor.path[0]].filter(r=>r.start<=minute&&minute<r.end);
        assert.equal(rows.length,1);
        assert.equal(rows[0].area,actor.area);
        assert.equal(rows[0].activity,actor.sleeping?'Tidur':actor.activity);
      }
    }
  }
});
test('Setiap trainer yang bisa ditemui punya ilustrasi utuh dan hadiah favorit berikon',()=>{
  const gifts=data('gifts.json');
  assert.equal(new Set(gifts.map(g=>g.id)).size,gifts.length);
  for(let id=0;id<world.trainers.length;id++){
    assert.ok(existsSync(new URL('art/keepsakes/trainer-'+id+'.webp',root)));
    const [g]=gifts.filter(g=>g.trainer===id);
    assert.ok(g.price>0&&(!id||g.reply));
    assert.ok(existsSync(new URL('art/keepsakes/'+g.id+'.webp',root)));
  }
});
