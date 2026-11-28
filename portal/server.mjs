import http from 'node:http';
import { pool } from './db.mjs';
import { validName, validPassword, hashPassword, verifyPassword, token, digest } from './auth.mjs';
const origin = process.env.PORTAL_ORIGIN;
if (!origin || !/^https:\/\//.test(origin)) throw new Error('HTTPS PORTAL_ORIGIN required');
import { allowsOrigin } from './origin.mjs';
const dummy = await hashPassword(token());
const cookieName = '__Host-gobba';
const cookie = (value, age) => cookieName+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age;
const getToken = req => {
    const matches = (req.headers.cookie || '').split(';').map(s=>s.trim()).filter(s=>s.startsWith(cookieName+'='));
    const value = matches.length===1 ? matches[0].slice(cookieName.length+1) : '';
    return /^[a-f0-9]{64}$/.test(value) ? value : null;
};
function send(res, status, data, headers={}) {
    res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
    res.end(JSON.stringify(data));
}
async function body(req) {
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw Object.assign(new Error(),{status:415});
    let size=0; const chunks=[];
    for await (const chunk of req) { size+=chunk.length; if(size>4096) throw Object.assign(new Error(),{status:413}); chunks.push(chunk); }
    try { const value=JSON.parse(Buffer.concat(chunks)); if(!value || typeof value!=='object' || Array.isArray(value)) throw new Error(); return value; } catch { throw Object.assign(new Error(),{status:400}); }
}
let windowStart=Date.now(), attempts=0, active=0;
function admit() {
    if(Date.now()-windowStart>=60000){windowStart=Date.now();attempts=0;}
    if(attempts>=30 || active>=2) return false;
    attempts++;active++;return true;
}
async function session(req) {
    const t=getToken(req);
    const count=(req.headers.cookie || '').split(';').map(v=>v.trim()).filter(v=>v.startsWith(cookieName+'=')).length;
    if(!t) {
        console.warn('PORTAL_SESSION', JSON.stringify({path:req.url,reason:count===0?'cookie_missing':count>1?'cookie_duplicate':'cookie_invalid',cookieCount:count}));
        return null;
    }
    const [rows]=await pool.execute('SELECT u.id,u.username,u.credits FROM gobba_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()', [digest(t)]);
    if(!rows[0]) console.warn('PORTAL_SESSION', JSON.stringify({path:req.url,reason:'session_missing_or_expired',cookieCount:count}));
    return rows[0] || null;
}
async function issue(req,res,id) {
    const t=token(), old=getToken(req);
    if(old) await pool.execute('DELETE FROM gobba_sessions WHERE token_hash=?',[digest(old)]);
    await pool.execute('INSERT INTO gobba_sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))',[digest(t),id]);
    console.info('PORTAL_SESSION_ISSUED', JSON.stringify({userId:id,previousCookiePresent:!!old}));
    return send(res,200,{ok:true},{'Set-Cookie':cookie(t,43200)});
}
const server=http.createServer(async(req,res)=>{
    try {
        const path=req.url;
        if(req.method==='GET' && path==='/portal-api/health'){await pool.query('SELECT 1 FROM gobba_accounts LIMIT 1');return send(res,200,{ok:true});}
        if(req.method==='GET' && path==='/portal-api/me'){const user=await session(req);return send(res,user?200:401,user?{user}:{error:'Entre na sua conta.'});}
        if(req.method!=='POST') return send(res,404,{error:'Não encontrado.'});
        if(!allowsOrigin(req.headers, origin, process.env.PORTAL_CODESPACES === '1')) {
            const safeOrigin = value => {
                if(typeof value !== 'string') return '(ausente)';
                try { const u = new URL(value); return u.origin; } catch { return value === 'null' ? 'null' : '(inválida)'; }
            };
            console.warn('PORTAL_ORIGIN_REJECTED', JSON.stringify({
                expected: origin,
                received: safeOrigin(req.headers.origin),
                refererOrigin: safeOrigin(req.headers.referer),
                fetchSite: ['same-origin','same-site','cross-site','none'].includes(req.headers['sec-fetch-site']) ? req.headers['sec-fetch-site'] : '(ausente ou inválido)'
            }));
            return send(res,403,{error:'Origem não autorizada.'});
        }
        if(path==='/portal-api/logout'){const t=getToken(req);if(t)await pool.execute('DELETE FROM gobba_sessions WHERE token_hash=?',[digest(t)]);return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)});}
        if(path==='/portal-api/ticket'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!admit())return send(res,429,{error:'Tente novamente em um minuto.'});
            try {
                await body(req);
                const ticket=token();
                await pool.execute('INSERT INTO gobba_ticket_leases(user_id,ticket_hash,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 60 SECOND)) ON DUPLICATE KEY UPDATE ticket_hash=VALUES(ticket_hash),expires_at=VALUES(expires_at)',[user.id,digest(ticket)]);
                return send(res,200,{ticket});
            } finally {active--;}
        }
        if(!['/portal-api/login','/portal-api/register'].includes(path))return send(res,404,{error:'Não encontrado.'});
        if(!admit())return send(res,429,{error:'Muitas tentativas. Tente novamente em um minuto.'},{'Retry-After':'60'});
        try {
            const {username,password}=await body(req);
            if(!validName(username)||!validPassword(password))return send(res,400,{error:'Use nome de 3 a 25 letras, números ou _ e senha de pelo menos 12 caracteres.'});
            if(path.endsWith('/login')){
                const [rows]=await pool.execute('SELECT u.id,a.password_hash FROM users u JOIN gobba_accounts a ON a.user_id=u.id WHERE u.username=?',[username]);
                const row=rows[0];const ok=await verifyPassword(password,row?.password_hash||dummy);
                if(!row||!ok)return send(res,401,{error:'Nome ou senha incorretos.'});
                return await issue(req,res,row.id);
            }
            const hash=await hashPassword(password);
            const conn=await pool.getConnection();let id;
            try {
                await conn.beginTransaction();
                const [result]=await conn.execute("INSERT INTO users(username,password,real_name,account_created,ip_register,ip_current,rank,auth_ticket,credits,pixels,points) VALUES(?,?,?,UNIX_TIMESTAMP(),'','',1,'',0,0,0)",[username,token(),username]);
                id=result.insertId;
                await conn.execute('INSERT INTO gobba_accounts(user_id,password_hash) VALUES(?,?)',[id,hash]);
                await conn.commit();
            } catch(e){await conn.rollback();if(e.code==='ER_DUP_ENTRY')return send(res,409,{error:'Nome indisponível.'});throw e;}finally{conn.release();}
            return await issue(req,res,id);
        } finally {active--;}
    }catch(e){if(!e.status)console.error('Portal request failed:',e.code||e.name);if(!res.headersSent)send(res,e.status||500,{error:'Não foi possível concluir a operação.'});}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.listen(8082,'0.0.0.0');
setInterval(()=>pool.execute('DELETE FROM gobba_sessions WHERE expires_at<=UTC_TIMESTAMP()').catch(()=>{}),3600000).unref();
