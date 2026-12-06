import test from 'node:test';
import assert from 'node:assert/strict';
import {choices,next,nextCity} from '../web/replay-model.mjs';

test('repeat taps compare distinct codes first, then other probes and missing replies',()=>{
  const p=(id,...codes)=>({id,region:'Ontario',samples:codes.map(code=>({code}))});
  const m=choices([p(1,'a','a'),p(2,'a'),p(3,'b',null)]);
  const list=m.region('Ontario');
  assert.deepEqual(list.map(r=>r.sample.code),['a','b','a',null]);
  assert.equal(m.latest(1).index,1);
  assert.equal(next(list,list.at(-1)),list[0]);
  assert.equal(nextCity(m,list[0]).sample.code,'b');
  assert.deepEqual(m.city('a').map(r=>r.probe.id),[1,2]);
});

test('an entirely unmapped window keeps the time selector usable',()=>{
  const m=choices([{id:1,region:'Québec',samples:[{code:null,name:null}]}]);
  assert.equal(m.cities.length,0);
  assert.equal(m.first.probe.id,1);
});
