export function playerSearch(value){
 if(typeof value!=='string')return null;
 const q=value.trim();
 return /^[A-Za-z0-9_]{0,25}$/.test(q)?q:null;
}
export async function listPlayers(pool,query){
 const [players]=await pool.execute("SELECT u.id,u.username,u.online,u.rank,u.credits,u.account_created,CASE WHEN a.user_id IS NULL THEN 0 ELSE 1 END AS portal_account FROM users u LEFT JOIN gobba_accounts a ON a.user_id=u.id WHERE LOCATE(?,u.username)=1 OR ?='' ORDER BY u.username,u.id LIMIT 100",[query,query]);
 return players;
}
export async function playerDetails(pool,id){
 const [rows]=await pool.execute('SELECT u.id,u.username,u.online,u.rank,u.credits,u.account_created,CASE WHEN a.user_id IS NULL THEN 0 ELSE 1 END AS portal_account FROM users u LEFT JOIN gobba_accounts a ON a.user_id=u.id WHERE u.id=?',[id]);
 if(!rows.length)return null;
 const [events]=await pool.execute('SELECT event_type,created_at FROM gobba_access_events WHERE user_id=? ORDER BY created_at DESC LIMIT 30',[id]);
 const [currencies]=await pool.execute('SELECT type,amount FROM users_currency WHERE user_id=? ORDER BY type',[id]);
 const [sessions]=await pool.execute('SELECT COUNT(*) AS total FROM gobba_sessions WHERE user_id=? AND expires_at>UTC_TIMESTAMP()',[id]);
 return {player:rows[0],events,currencies,activeSessions:Number(sessions[0].total)};
}
export async function hotelStats(pool){
 const [rows]=await pool.execute('SELECT COUNT(*) AS players,COALESCE(SUM(online=1),0) AS online FROM users');
 const [accounts]=await pool.execute('SELECT COUNT(*) AS total FROM gobba_accounts');
 const [news]=await pool.execute('SELECT COUNT(*) AS total FROM gobba_news WHERE published_at<=UTC_TIMESTAMP()');
 return {players:Number(rows[0].players),online:Number(rows[0].online),accounts:Number(accounts[0].total),news:Number(news[0].total)};
}
