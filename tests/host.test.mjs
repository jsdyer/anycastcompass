import test from 'node:test';
import assert from 'node:assert/strict';
import {estimate,route} from '../web/hosting-k-root/model.mjs';
test('hosting and route choice are independent, and cache skips the root',()=>{
 assert.deepEqual(route('remote'),{host:false,destination:'remote'});
 assert.deepEqual(route('local'),{host:true,destination:'local'});
 assert.deepEqual(route('other'),{host:true,destination:'remote'});
 assert.deepEqual(route('cached'),{host:true,destination:null});
 assert.throws(()=>route('unknown'));
});
test('host estimate uses cents, separates upfront costs and needs explicit amounts',()=>{
 assert.deepEqual(estimate('200','0.01'),{first:20012,ongoing:12});
 assert.deepEqual(estimate('0','0'),{first:0,ongoing:0});
 for(const bad of ['','-1','1.001','100000001','Infinity'])assert.equal(estimate(bad,'10'),null);
});
