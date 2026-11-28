'use strict';
const $=id=>document.getElementById(id);
let registering=new URLSearchParams(location.search).get('mode')==='register';
function mode(){ $('heading').textContent=registering?'Criar sua conta':'Entrar na sua conta';$('submit').textContent=registering?'Criar conta':'Entrar';$('switch-mode').textContent=registering?'Já tenho conta':'Criar conta';$('password').autocomplete=registering?'new-password':'current-password';}
async function api(path, data){const response=await fetch('/portal-api/'+path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});const result=await response.json();if(!response.ok)throw new Error(result.error||'Não foi possível concluir.');return result;}
async function profile(){const {user}=await api('me');$('auth-form').hidden=true;$('profile').hidden=false;$('heading').textContent='Minha conta';$('player').textContent=user.username;$('balance').textContent='Créditos: '+Number(user.credits).toLocaleString('pt-BR');}
$('switch-mode').onclick=()=>{registering=!registering;mode();};
$('auth-form').onsubmit=async e=>{e.preventDefault();$('submit').disabled=true;$('message').textContent='';try{await api(registering?'register':'login',{username:$('username').value,password:$('password').value});$('password').value='';await profile();}catch(e){$('message').textContent=e.message;}finally{$('submit').disabled=false;}};
$('logout').onclick=async()=>{try{await api('logout',{});location.reload();}catch(e){$('message').textContent=e.message;}};
$('play').onclick=async()=>{ $('play').disabled=true; $('message').textContent=''; try{const {ticket}=await api('ticket',{});if(!/^[a-f0-9]{64}$/.test(ticket))throw new Error('Entrada inválida.');location.assign('/?sso='+encodeURIComponent(ticket));}catch(e){$('message').textContent=e.message;$('play').disabled=false;} };
mode();profile().catch(()=>{});

if(new URLSearchParams(location.search).has('hotelError')) $('message').textContent='Não foi possível conectar ao hotel. Tente entrar novamente.';
