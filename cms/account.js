'use strict';
const $=id=>document.getElementById(id);
let registering=new URLSearchParams(location.search).get('mode')==='register';
function mode(){ $('heading').textContent=registering?'Criar sua conta':'Entrar na sua conta';$('submit').textContent=registering?'Criar conta':'Entrar';$('switch-mode').textContent=registering?'Já tenho conta':'Criar conta';$('password').autocomplete=registering?'new-password':'current-password';}
async function api(path, data){const response=await fetch('/portal-api/'+path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});const result=await response.json();if(!response.ok)throw new Error(result.error||'Não foi possível concluir.');return result;}
async function profile(){const {user}=await api('me');$('auth-form').hidden=true;$('profile').hidden=false;$('heading').textContent='Minha conta';$('player').textContent=user.username;$('balance').textContent='Créditos: '+Number(user.credits).toLocaleString('pt-BR');}
$('switch-mode').onclick=()=>{registering=!registering;mode();};
$('auth-form').onsubmit=async e=>{e.preventDefault();$('submit').disabled=true;$('message').textContent='';try{await api(registering?'register':'login',{username:$('username').value,password:$('password').value});$('password').value='';await profile();}catch(e){$('message').textContent=e.message;}finally{$('submit').disabled=false;}};
$('logout').onclick=async()=>{try{await api('logout',{});location.reload();}catch(e){$('message').textContent=e.message;}};
$('play').onclick=()=>location.assign('/');
mode();profile().catch(()=>{});

if(new URLSearchParams(location.search).has('hotelError')) $('message').textContent='Não foi possível entrar no hotel. Se sua conta já estiver conectada em outro navegador, encerre aquela conexão antes de tentar novamente.';

if(new URLSearchParams(location.search).has('sessionEnded')) $('message').textContent='Sua sessão foi encerrada ou expirou. Entre novamente para continuar.';
else if(new URLSearchParams(location.search).has('connectionEnded')) $('message').textContent='A conexão com o hotel foi encerrada. Entre no hotel novamente para continuar.';
