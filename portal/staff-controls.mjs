export function validateAction(data){
 if(!data||!Number.isSafeInteger(data.id)||data.id<=0||typeof data.reason!=='string')return null;
 const reason=data.reason.trim();if(!reason||reason.length>240)return null;
 if(!['suspend','unsuspend','grant_staff','revoke_staff','disconnect'].includes(data.action))return null;
 if(data.action==='suspend'&&(!Number.isInteger(data.hours)||data.hours<1||data.hours>720))return null;
 return {id:data.id,reason,action:data.action,hours:data.hours};
}
const error=(status,message)=>Object.assign(new Error(message),{status,publicMessage:message});
export async function staffAction(pool,actor,sessionHash,data){
 const v=validateAction(data);if(!v)throw error(400,'Operação inválida.');
 if(actor===v.id)throw error(400,'Não é possível alterar a própria conta.');
 const c=await pool.getConnection();
 try{
  await c.beginTransaction();
  // Serialize actions by the explicitly provisioned manager permission.
  const [manager]=await c.execute('SELECT user_id FROM gobba_staff_managers WHERE user_id=? FOR UPDATE',[actor]);
  if(!manager.length)throw error(403,'Permissão de gestor necessária.');
  const [session]=await c.execute('SELECT user_id FROM gobba_sessions WHERE token_hash=? AND user_id=? AND expires_at>UTC_TIMESTAMP() FOR UPDATE',[sessionHash,actor]);
  if(!session.length)throw error(401,'Entre na sua conta.');
  const [target]=await c.execute('SELECT user_id FROM gobba_accounts WHERE user_id=? FOR UPDATE',[v.id]);
  if(!target.length)throw error(404,'Conta não encontrada.');
  const [protectedStaff]=await c.execute('SELECT user_id FROM gobba_staff_managers WHERE user_id=? FOR UPDATE',[v.id]);
  if(protectedStaff.length)throw error(403,'Contas de gestores são protegidas.');
  const [staff]=await c.execute('SELECT user_id FROM gobba_staff WHERE user_id=? FOR UPDATE',[v.id]);
  if(staff.length&&!['revoke_staff'].includes(v.action))throw error(403,'Remova a permissão da equipe antes de moderar esta conta.');
  switch(v.action){
   case 'grant_staff': {
    const [blocked]=await c.execute('SELECT user_id FROM gobba_account_suspensions WHERE user_id=? AND expires_at>UTC_TIMESTAMP()',[v.id]);
    if(blocked.length)throw error(409,'Conta suspensa.');
    await c.execute('INSERT INTO gobba_staff(user_id) VALUES(?)',[v.id]);break;
   }
   case 'revoke_staff': await c.execute('DELETE FROM gobba_staff WHERE user_id=?',[v.id]);break;
   case 'suspend': await c.execute('INSERT INTO gobba_account_suspensions(user_id,expires_at,reason) VALUES(?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? HOUR),?) ON DUPLICATE KEY UPDATE expires_at=VALUES(expires_at),reason=VALUES(reason)',[v.id,v.hours,v.reason]);break;
   case 'unsuspend': await c.execute('DELETE FROM gobba_account_suspensions WHERE user_id=?',[v.id]);break;
  }
  if(v.action!=='unsuspend'){
   await c.execute('DELETE FROM gobba_ticket_leases WHERE user_id=?',[v.id]);
   await c.execute('DELETE FROM gobba_sessions WHERE user_id=?',[v.id]);
  }
  await c.execute('INSERT INTO gobba_staff_actions(actor_id,target_id,action_type,reason) VALUES(?,?,?,?)',[actor,v.id,v.action,v.reason]);
  await c.commit();
 }catch(e){await c.rollback();throw e;}finally{c.release();}
}
