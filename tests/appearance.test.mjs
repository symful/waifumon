import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultLook,palettes,tintBenchPixels} from '../public/appearance.js';

test('Pewarnaan mengikuti masker meskipun rambut dan pipi memiliki warna sumber yang sama',()=>{
  const parts=Uint8Array.from([0,1,2,3,4,5]);
  const source=Uint8ClampedArray.from(Array.from(parts,()=>[147,102,85,220]).flat());
  const render=look=>{
    const output=new Uint8ClampedArray(source.length);
    tintBenchPixels(output,source,parts,look);
    return output;
  };
  const baseline=render(defaultLook);
  for(const [region,material] of [null,'hair','coat','trousers','scarf','skin'].entries()){
    if(!material)continue;
    for(let color=1;color<palettes[material].length;color++){
      const tinted=render({...defaultLook,[material]:color});
      for(const [pixel,part] of parts.entries()){
        const start=pixel*4;
        assert.equal(tinted[start+3],220);
        assert.equal(tinted.slice(start,start+3).some((v,j)=>v!==baseline[start+j]),part===region);
      }
    }
  }
  assert.deepEqual(render(defaultLook),baseline);
  assert.deepEqual([...source.slice(-4)],[147,102,85,220]);
});