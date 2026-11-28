import http from 'node:http';
import {staffAction} from './staff-controls.mjs';
import {playerSearch,listPlayers,playerDetails,hotelStats} from './staff.mjs';
import {isStaff,validateNews,publishedNews} from './news.mjs';
import { communitySection } from './community.mjs';
import { pool } from './db.mjs';
import { validName, validPassword, hashPassword, verifyPassword, token, digest } from './auth.mjs';
const origin = process.env.PORTAL_ORIGIN;
if (!origin || !/^https:\/\//.test(origin)) throw new Error('HTTPS PORTAL_ORIGIN required');
import { allowsOrigin } from './origin.mjs';
const dummy = await hashPassword(token());
const cookieName = '__Host-gobba';
const cookie = (value, age) => cookieName+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age;
import { parseSessionCookie } from './session-cookie.mjs';
const getToken = req => parseSessionCookie(req.headers.cookie,cookieName).token;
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
    const {token:t,count,distinct}=parseSessionCookie(req.headers.cookie,cookieName);
    if(!t) {
        console.warn('PORTAL_SESSION', JSON.stringify({path:req.url,reason:count===0?'cookie_missing':count>1?'cookie_duplicate':'cookie_invalid',cookieCount:count,distinctCount:distinct}));
        return null;
    }
    if(count>1) console.info('PORTAL_COOKIE_DEDUPLICATED', JSON.stringify({path:req.url,cookieCount:count}));
    const [rows]=await pool.execute('SELECT u.id,u.username,u.credits,u.look FROM gobba_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND NOT EXISTS (SELECT 1 FROM gobba_account_suspensions b WHERE b.user_id=u.id AND b.expires_at>UTC_TIMESTAMP())', [digest(t)]);
    if(!rows[0]) console.warn('PORTAL_SESSION', JSON.stringify({path:req.url,reason:'session_missing_or_expired',cookieCount:count}));
    return rows[0] || null;
}
async function audit(id,event) {
    try { await pool.execute('INSERT INTO gobba_access_events(user_id,event_type) VALUES(?,?)',[id,event]); }
    catch(e) { console.error('Portal audit failed:',e.code||e.name); }
}
async function issue(req,res,id,expectedHash) {
    const t=token(), old=getToken(req);
    const conn=await pool.getConnection();
    try{
        await conn.beginTransaction();
        const [rows]=await conn.execute('SELECT password_hash FROM gobba_accounts WHERE user_id=? FOR UPDATE',[id]);
        if(!rows[0]||rows[0].password_hash!==expectedHash){await conn.rollback();return send(res,401,{error:'Nome ou senha incorretos.'});}
        const [blocked]=await conn.execute('SELECT user_id FROM gobba_account_suspensions WHERE user_id=? AND expires_at>UTC_TIMESTAMP()',[id]);
        if(blocked.length){await conn.rollback();return send(res,403,{error:'Sua conta está temporariamente suspensa.'});}
        if(old) await conn.execute('DELETE FROM gobba_sessions WHERE token_hash=?',[digest(old)]);
        await conn.execute('INSERT INTO gobba_sessions(token_hash,user_id,expires_at) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 12 HOUR))',[digest(t),id]);
        await conn.commit();
    }catch(e){await conn.rollback();throw e;}finally{conn.release();}
    await audit(id, 'login_success');
    console.info('PORTAL_SESSION_ISSUED', JSON.stringify({userId:id,previousCookiePresent:!!old}));
    return send(res,200,{ok:true},{'Set-Cookie':cookie(t,43200)});
}
const server=http.createServer(async(req,res)=>{
    try {
        const path=req.url;
        if(req.method==='GET' && path==='/portal-api/health'){await pool.query('SELECT 1 FROM gobba_accounts LIMIT 1');return send(res,200,{ok:true});}
        if(req.method==='GET' && path==='/portal-api/news')return send(res,200,{news:await publishedNews(pool)});
        if(req.method==='GET' && /^\/portal-api\/staff\/(players|stats)$/.test(path)){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!await isStaff(pool,user.id))return send(res,403,{error:'Acesso restrito à equipe.'});
            if(path.endsWith('/stats'))return send(res,200,{stats:await hotelStats(pool)});
            return send(res,200,{players:await listPlayers(pool,'')});
        }
        if(req.method==='GET' && path==='/portal-api/staff'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!await isStaff(pool,user.id))return send(res,403,{error:'Acesso restrito à equipe.'});
            const [news]=await pool.execute('SELECT id,title,summary,article,image_key,published_at FROM gobba_news ORDER BY id DESC LIMIT 50');
            const [events]=await pool.execute('SELECT e.event_type,e.created_at,u.username FROM gobba_access_events e JOIN users u ON u.id=e.user_id ORDER BY e.created_at DESC LIMIT 50');
            return send(res,200,{news,events});
        }
        if(req.method==='GET' && path==='/portal-api/me'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            // Type 0 is Duckets; the primary seasonal currency is configured by Arcturus.
            const [settings]=await pool.execute("SELECT value FROM emulator_settings WHERE `key`='seasonal.primary.type'");
            const raw=settings[0]?.value;
            const primary=typeof raw==='string' && /^[1-9]\d*$/.test(raw) ? Number(raw) : null;
            const validPrimary=Number.isSafeInteger(primary) && primary>0 && primary<=2147483647;
            const [currencies]=await pool.execute('SELECT type,amount FROM users_currency WHERE user_id=? AND type IN (?,?)',[user.id,0,validPrimary?primary:0]);
            const amounts=new Map(currencies.map(row=>[Number(row.type),Number(row.amount)]));
            return send(res,200,{user:{...user,pixels:amounts.get(0) ?? 0,points:validPrimary?(amounts.get(primary) ?? 0):null}});
        }
        if(req.method==='GET' && /^\/portal-api\/community\/(profile|friends|rooms|badges)$/.test(path)){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            return send(res,200,await communitySection(pool,path.split('/').pop(),user.id));
        }
        if(req.method==='GET' && path==='/portal-api/online'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            const [rows]=await pool.execute("SELECT COUNT(*) AS total FROM users WHERE online=1");
            return send(res,200,{online:Number(rows[0].total)});
        }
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
        if(path==='/portal-api/logout'){const t=getToken(req);if(t){const user=await session(req);await pool.execute('DELETE FROM gobba_sessions WHERE token_hash=?',[digest(t)]);if(user)await audit(user.id,'logout');}return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)});}
        if(path==='/portal-api/staff/player-search'||path==='/portal-api/staff/player-details'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!await isStaff(pool,user.id))return send(res,403,{error:'Acesso restrito à equipe.'});
            const data=await body(req);
            if(path.endsWith('player-search')){
                const query=playerSearch(data.query);
                if(query===null)return send(res,400,{error:'Nome inválido.'});
                return send(res,200,{players:await listPlayers(pool,query)});
            }
            if(!Number.isSafeInteger(data.id)||data.id<=0)return send(res,400,{error:'Jogador inválido.'});
            const details=await playerDetails(pool,data.id);
            return details?send(res,200,details):send(res,404,{error:'Jogador não encontrado.'});
        }
        if(path==='/portal-api/staff/action'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!await isStaff(pool,user.id))return send(res,403,{error:'Acesso restrito à equipe.'});
            await staffAction(pool,user.id,digest(getToken(req)),await body(req));
            return send(res,200,{ok:true});
        }
        if(path==='/portal-api/staff/news'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!await isStaff(pool,user.id))return send(res,403,{error:'Acesso restrito à equipe.'});
            const data=validateNews(await body(req));
            if(!data)return send(res,400,{error:'Confira o título, resumo, texto e imagem.'});
            const [result]=await pool.execute('INSERT INTO gobba_news(author_id,title,summary,article,image_key,published_at) SELECT user_id,?,?,?,?,IF(?,UTC_TIMESTAMP(),NULL) FROM gobba_staff WHERE user_id=?',[data.title,data.summary,data.article,data.image_key,data.publish,user.id]);
            if(!result.affectedRows)return send(res,403,{error:'Acesso restrito à equipe.'});
            await audit(user.id,'news_created');
            return send(res,201,{ok:true});
        }
        if(path==='/portal-api/staff/news-status'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!await isStaff(pool,user.id))return send(res,403,{error:'Acesso restrito à equipe.'});
            const {id,publish}=await body(req);
            if(!Number.isSafeInteger(id)||id<=0||typeof publish!=='boolean')return send(res,400,{error:'Notícia inválida.'});
            const [result]=await pool.execute('UPDATE gobba_news n JOIN gobba_staff s ON s.user_id=? SET n.published_at=IF(?,COALESCE(n.published_at,UTC_TIMESTAMP()),NULL) WHERE n.id=?',[user.id,publish,id]);
            if(!result.affectedRows)return send(res,404,{error:'Notícia não encontrada.'});
            await audit(user.id,publish?'news_published':'news_unpublished');
            return send(res,200,{ok:true});
        }
        if(path==='/portal-api/change-password'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!admit())return send(res,429,{error:'Aguarde um minuto antes de tentar novamente.'});
            try {
                const {currentPassword,newPassword}=await body(req);
                if(!validPassword(currentPassword)||!validPassword(newPassword)||currentPassword===newPassword)
                    return send(res,400,{error:'Informe a senha atual e uma nova senha diferente, com pelo menos 12 caracteres.'});
                const [rows]=await pool.execute('SELECT password_hash FROM gobba_accounts WHERE user_id=?',[user.id]);
                const oldHash=rows[0]?.password_hash;
                if(!oldHash||!await verifyPassword(currentPassword,oldHash))
                    return send(res,400,{error:'Senha atual incorreta.'});
                const newHash=await hashPassword(newPassword);
                const conn=await pool.getConnection();
                try {
                    await conn.beginTransaction();
                    const [locked]=await conn.execute('SELECT password_hash FROM gobba_accounts WHERE user_id=? FOR UPDATE',[user.id]);
                    if(locked[0]?.password_hash!==oldHash){await conn.rollback();return send(res,409,{error:'A senha foi alterada. Entre novamente.'});}
                    const [sessions]=await conn.execute('SELECT user_id FROM gobba_sessions WHERE token_hash=? AND user_id=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE',[digest(getToken(req)),user.id]);
                    if(!sessions.length){await conn.rollback();return send(res,401,{error:'Entre na sua conta.'});}
                    await conn.execute('UPDATE gobba_accounts SET password_hash=? WHERE user_id=?',[newHash,user.id]);
                    await conn.execute('DELETE FROM gobba_ticket_leases WHERE user_id=?',[user.id]);
                    await conn.execute('DELETE FROM gobba_sessions WHERE user_id=?',[user.id]);
                    await conn.execute("INSERT INTO gobba_access_events(user_id,event_type) VALUES(?, 'password_changed')",[user.id]);
                    await conn.commit();
                } catch(e){await conn.rollback();throw e;} finally{conn.release();}
                return send(res,200,{ok:true},{'Set-Cookie':cookie('',0)});
            } finally{active--;}
        }
        if(path==='/portal-api/ticket'){
            const user=await session(req);
            if(!user)return send(res,401,{error:'Entre na sua conta.'});
            if(!admit())return send(res,429,{error:'Tente novamente em um minuto.'});
            try {
                await body(req);
                const ticket=token();
                await pool.execute('INSERT INTO gobba_ticket_leases(user_id,ticket_hash,expires_at,session_hash) VALUES(?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 60 SECOND),?) ON DUPLICATE KEY UPDATE ticket_hash=VALUES(ticket_hash),expires_at=VALUES(expires_at),session_hash=VALUES(session_hash)',[user.id,digest(ticket),digest(getToken(req))]);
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
                return await issue(req,res,row.id,row.password_hash);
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
            return await issue(req,res,id,hash);
        } finally {active--;}
    }catch(e){if(!e.status)console.error('Portal request failed:',e.code||e.name);if(!res.headersSent)send(res,e.status||500,{error:e.publicMessage||'Não foi possível concluir a operação.'});}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.listen(8082,'0.0.0.0');
setInterval(async()=>{
    for(const sql of [
        'DELETE FROM gobba_sessions WHERE expires_at<=UTC_TIMESTAMP()',
        'DELETE FROM gobba_ticket_leases WHERE expires_at<=UTC_TIMESTAMP()',
        'DELETE FROM gobba_consumed_tickets WHERE expires_at<=UTC_TIMESTAMP()',
        'DELETE FROM gobba_access_events WHERE created_at<DATE_SUB(UTC_TIMESTAMP(),INTERVAL 90 DAY)'
    ]) {
        try { await pool.execute(sql); } catch(e) { console.error('Portal cleanup failed:',e.code||e.name); }
    }
},60000).unref();
