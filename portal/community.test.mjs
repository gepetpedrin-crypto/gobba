import test from 'node:test';
import assert from 'node:assert/strict';
import {communitySection,sections} from './community.mjs';
for(const [section,def] of Object.entries(sections)){
 test(section+' uses authenticated user only',async()=>{
  const calls=[];
  const pool={query:async()=>[Object.entries(def.required).flatMap(([tbl,cols])=>cols.map(col=>({tbl,col})))],execute:async(sql,args)=>{calls.push({sql,args});return [[{example:1}]];}};
  assert.deepEqual(await communitySection(pool,section,42),{available:true,items:[{example:1}]});
  assert.deepEqual(calls[0].args,Array(def.repeat||1).fill(42));
 });
}
test('missing schema does not query game tables',async()=>{
 const pool={query:async()=>[[]],execute:async()=>{throw Error('must not execute');}};
 assert.deepEqual(await communitySection(pool,'friends',42),{available:false,items:[]});
 assert.equal(await communitySection(pool,'__proto__',42),null);
});
