import { pool } from './db.mjs';
import { validPassword, hashPassword } from './auth.mjs';
try {
    const chunks=[];let size=0;for await(const chunk of process.stdin){size+=chunk.length;if(size>1024)throw new Error('Input too large');chunks.push(chunk);}
    const password=Buffer.concat(chunks).toString('utf8').replace(/\r?\n$/,'');
    if(!validPassword(password))throw new Error('Senha inválida: mínimo 12 caracteres.');
    const hash=await hashPassword(password);
    await pool.execute('INSERT INTO gobba_accounts(user_id,password_hash) VALUES(1,?)',[hash]);
    console.log('Credencial do jogador 1 criada. Nenhum privilégio alterado.');
}catch(e){console.error(e.code==='ER_DUP_ENTRY'?'Conta já vinculada. Nenhuma alteração realizada.': 'Falha ao vincular conta.');process.exitCode=1;}finally{await pool.end();}
