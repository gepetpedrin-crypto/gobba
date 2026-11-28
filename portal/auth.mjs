import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
const derive = promisify(scrypt);
const params = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export const validName = name => typeof name === 'string' && /^[A-Za-z0-9_]{3,25}$/.test(name);
export const validPassword = password => typeof password === 'string' && password.length >= 12 && Buffer.byteLength(password) <= 256;
export const token = () => randomBytes(32).toString('hex');
export const digest = value => createHash('sha256').update(value).digest();
export async function hashPassword(password) {
    const salt = randomBytes(16);
    const key = await derive(password, salt, 64, params);
    return 'scrypt-v1:' + salt.toString('hex') + ':' + key.toString('hex');
}
export async function verifyPassword(password, encoded) {
    if(typeof encoded !== 'string' || !/^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{128}$/.test(encoded)) return false;
    const [, salt, expected] = encoded.split(':');
    const key = await derive(password, Buffer.from(salt,'hex'),64,params);
    return timingSafeEqual(key, Buffer.from(expected,'hex'));
}
