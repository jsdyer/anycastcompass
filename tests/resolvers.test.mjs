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

import {readFileSync} from 'node:fs';
test('the Halifax example matches the six-day sample and does not rank refusals',()=>{
 const rows=JSON.parse(readFileSync(new URL('../web/resolvers/observations.json',import.meta.url)));
 const control=pairs(rows,'Halifax','all',44040749,44137248);
 assert.deepEqual([control.probes,control.n,...control.stats.map(x=>x.answers)],[3,18,0,18]);
 assert.equal(pairs(rows,'Vancouver','all',43869257,44040749).good,0);
 assert.equal(pairs(rows,'Halifax','all',156155996,156156173).n,0);
});
