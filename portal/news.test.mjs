import test from 'node:test';
import assert from 'node:assert/strict';
import {validateNews,isStaff,publishedNews} from './news.mjs';
const valid={title:'Notícia',summary:'Resumo',article:'Texto',image_key:'opening',publish:true};
test('editorial validation',()=>{assert.deepEqual(validateNews(valid),valid);for(const x of [{title:''},{article:'a'.repeat(2001)},{image_key:'../../secret'},{publish:'true'},{summary:null}])assert.equal(validateNews({...valid,...x}),null);});
test('staff permission is explicit and scoped',async()=>{const pool={execute:async(sql,args)=>{assert.deepEqual(args,[2]);return [[]];}};assert.equal(await isStaff(pool,2),false);});
test('published feed excludes drafts and future articles',async()=>{const pool={execute:async(sql)=>{assert.match(sql,/published_at<=UTC_TIMESTAMP/);return [[]];}};assert.deepEqual(await publishedNews(pool),[]);});
