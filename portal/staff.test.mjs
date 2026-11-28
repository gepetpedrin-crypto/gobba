import test from 'node:test';
import assert from 'node:assert/strict';
import {playerSearch,listPlayers,playerDetails,hotelStats} from './staff.mjs';
test('player search accepts only bounded player names',()=>{
 assert.equal(playerSearch(' Pedro '),'Pedro');
 assert.equal(playerSearch(''),'');
 assert.equal(playerSearch('%'),null);
 assert.equal(playerSearch("x' OR 1"),null);
 assert.equal(playerSearch('a'.repeat(26)),null);
});
test('player search uses parameters and bounded results',async()=>{
 const pool={execute:async(sql,args)=>{assert.deepEqual(args,['Pedro','Pedro']);assert.match(sql,/LIMIT 100/);assert.doesNotMatch(sql,/password|auth_ticket|token_hash/);return [[]];}};
 assert.deepEqual(await listPlayers(pool,'Pedro'),[]);
});
test('player details stops when player does not exist',async()=>{
 let calls=0;const pool={execute:async(sql,args)=>{calls++;assert.deepEqual(args,[42]);return [[]];}};
 assert.equal(await playerDetails(pool,42),null);assert.equal(calls,1);
});
test('hotel stats normalize numeric results',async()=>{
 const results=[[{players:'10',online:'2'}],[{total:'8'}],[{total:'3'}]];
 const pool={execute:async()=>[results.shift()]};
 assert.deepEqual(await hotelStats(pool),{players:10,online:2,accounts:8,news:3});
});
