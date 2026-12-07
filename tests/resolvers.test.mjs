import test from 'node:test';
import assert from 'node:assert/strict';
import {pairs} from '../web/resolvers/stats.mjs';
test('same probe and UTC day, with refusals and missing replies visible',()=>{
 const yes=[5,[1,0,true]],no=[7,[2,5,false]];
 const rows=[['H',1,0,{a:yes,b:no}],['H',1,1,{a:yes,b:[4,null]}],['H',2,1,{b:yes}],['V',1,0,{a:yes,b:yes}]];
 const v=pairs(rows,'H','all','a','b');
 assert.deepEqual([v.n,v.probes,v.excluded,v.both,v.good],[2,1,1,1,0]);
 assert.equal(v.stats[1].answerTime,null);assert.equal(v.stats[1].refused,1);
 assert.equal(pairs(rows,'H','0','a','b').gap,2);
 assert.equal(pairs(rows,'V','all','a','b').stats[1].answerTime,1);
});
