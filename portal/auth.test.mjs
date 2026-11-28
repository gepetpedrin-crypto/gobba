import test from 'node:test';
import assert from 'node:assert/strict';
import {validName,validPassword,hashPassword,verifyPassword,token,digest} from './auth.mjs';
test('password hashes are salted and verified',async()=>{const p='uma-senha-forte-123';const a=await hashPassword(p),b=await hashPassword(p);assert.notEqual(a,b);assert.ok(await verifyPassword(p,a));assert.equal(await verifyPassword('senha-errada-123',a),false);assert.equal(await verifyPassword(p,'bad'),false);});
test('validation and session token',()=>{assert.ok(validName('Gobba_1'));assert.ok(!validName("a' OR 1"));assert.ok(!validPassword('short'));assert.equal(token().length,64);assert.equal(digest(token()).length,32);});
