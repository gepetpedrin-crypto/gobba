import test from 'node:test';
import assert from 'node:assert/strict';
import {validName,validPassword,hashPassword,verifyPassword,token,digest} from './auth.mjs';
test('password hashes are salted and verified',async()=>{const p='uma-senha-forte-123';const a=await hashPassword(p),b=await hashPassword(p);assert.notEqual(a,b);assert.ok(await verifyPassword(p,a));assert.equal(await verifyPassword('senha-errada-123',a),false);assert.equal(await verifyPassword(p,'bad'),false);});
test('validation and session token',()=>{assert.ok(validName('Gobba_1'));assert.ok(!validName("a' OR 1"));assert.ok(!validPassword('short'));assert.equal(token().length,64);assert.equal(digest(token()).length,32);});

import { allowsOrigin } from './origin.mjs';
test('Codespaces relay origin is accepted only with matching same-origin metadata',()=>{
 const expected='https://example-8000.app.github.dev';
 const h={origin:'https://localhost:8000',referer:expected+'/cms/account.html','sec-fetch-site':'same-origin'};
 assert.equal(allowsOrigin(h,expected,true),true);
 assert.equal(allowsOrigin(h,expected,false),false);
 assert.equal(allowsOrigin({...h,referer:'https://evil.example/'},expected,true),false);
 assert.equal(allowsOrigin({...h,'sec-fetch-site':'cross-site'},expected,true),false);
 assert.equal(allowsOrigin({...h,referer:undefined},expected,true),false);
 assert.equal(allowsOrigin({...h,origin:'https://localhost:9000'},expected,true),false);
 assert.equal(allowsOrigin({origin:expected},expected,false),true);
 assert.equal(allowsOrigin({...h,referer:'https://example.com/'},'https://example.com',true),false);
});
