import test from 'node:test';
import assert from 'node:assert/strict';
import {choices,next,nextCity,comparison,regionalResults} from '../web/replay-model.mjs';

test('repeat taps compare distinct codes first, then other probes and missing replies',()=>{
  const p=(id,...codes)=>({id,region:'Ontario',samples:codes.map(code=>({code}))});
  const m=choices([p(1,'a','a'),p(2,'a'),p(3,'b',null)]);
  const list=m.region('Ontario');
  assert.deepEqual(list.map(r=>r.sample.code),['a','b','a',null]);
  assert.equal(m.latest(1).index,1);
  assert.equal(next(list,list.at(-1)),list[0]);
  assert.equal(next(list,null),list[0]);
  assert.equal(nextCity(m,list[0]).sample.code,'b');
  assert.deepEqual(m.city('a').map(r=>r.probe.id),[1,2]);
});

test('an entirely unmapped window keeps the time selector usable',()=>{
  const m=choices([{id:1,region:'Québec',samples:[{code:null,name:null}]}]);
  assert.equal(m.cities.length,0);
  assert.equal(m.first.probe.id,1);
});

test('the example compares different networks in one region using real samples',()=>{
  const sample=(code,second)=>({code,time:`2026-01-01T00:00:${second}Z`});
  const a={region:'Ontario',id:1,asn:10,samples:[sample('us-mia',10),sample('us-mia',25)]};
  const b={region:'Ontario',id:2,asn:20,samples:[sample('nl-ams',10),sample('ca-van',26)]};
  const [home,away]=comparison([a,b]);
  assert.equal(home.sample,b.samples[1]);
  assert.equal(away.sample,a.samples[1]);
  assert.equal(away.index,1);
  for (const change of [{region:'Alberta'},{id:1},{asn:'10'},{asn:null},
    {samples:[sample(null,10)]},{samples:[sample('us-mia',10)]}])
    assert.equal(comparison([a,{...b,...change}]),null);
});

test('hour counts include missing tests and keep the latest example per device and city',()=>{
  const p=(region,...codes)=>({region,samples:codes.map(code=>({code}))});
  const result=regionalResults([p('A','x',null,'y','x'),p('A','y'),p('B','z')],'A');
  assert.deepEqual(result.codes,['x','y']);
  assert.equal(result.incomplete,true);
  assert.equal(result.changing,1);
  assert.equal(result.devices.length,2);
  assert.deepEqual(result.devices[0].groups.map(g=>[g.code,g.count,g.row.index]),[['x',2,3],[null,1,1],['y',1,2]]);
});
