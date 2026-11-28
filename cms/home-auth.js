'use strict';
const dialog=document.getElementById('home-auth'),form=document.getElementById('home-auth-form'),username=document.getElementById('home-username'),password=document.getElementById('home-password'),submit=document.getElementById('home-submit'),close=document.getElementById('home-close'),status=document.getElementById('home-status'),toggle=document.getElementById('home-switch');
let registering=false,busy=false;
function mode(register){registering=register;document.getElementById('home-auth-title').textContent=register?'Criar sua conta':'Entrar na sua conta';submit.textContent=register?'Criar conta':'Entrar';toggle.textContent=register?'Já tenho conta':'Criar conta';password.autocomplete=register?'new-password':'current-password';password.value='';status.textContent='';}
for(const link of document.querySelectorAll('[data-auth-mode]'))link.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||typeof dialog.showModal!=='function')return;
 e.preventDefault();form.reset();mode(link.dataset.authMode==='register');dialog.showModal();username.focus();
});
toggle.onclick=()=>{if(!busy)mode(!registering);};
close.onclick=()=>{if(!busy)dialog.close();};
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
dialog.addEventListener('close',()=>{form.reset();status.textContent='';});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;submit.disabled=close.disabled=toggle.disabled=true;status.textContent='Aguarde…';
 try{
  const response=await fetch('/portal-api/'+(registering?'register':'login'),{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:username.value,password:password.value})});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'Não foi possível entrar.');
  if(data.ok!==true)throw new Error('Não foi possível confirmar o acesso.');
  form.reset();location.assign('account.html');
 }catch(e){status.textContent=e.message==='Failed to fetch'?'Não foi possível conectar. Tente novamente.':e.message;password.value='';password.focus();}
 finally{busy=false;submit.disabled=close.disabled=toggle.disabled=false;}
});

const entryParams=new URLSearchParams(location.search);
if(['login','register'].includes(entryParams.get('mode'))&&typeof dialog.showModal==='function'){
 mode(entryParams.get('mode')==='register');dialog.showModal();username.focus();
 status.textContent=entryParams.has('passwordChanged')?'Senha alterada. Entre com sua nova senha.':entryParams.has('sessionEnded')?'Sua sessão expirou ou foi encerrada. Entre novamente.':entryParams.has('hotelError')?'Não foi possível entrar no hotel. Entre novamente.':entryParams.has('connectionEnded')?'A conexão com o hotel foi encerrada.':'';
 for(const key of ['mode','passwordChanged','sessionEnded','hotelError','connectionEnded'])entryParams.delete(key);
 history.replaceState(null,'',location.pathname+(entryParams.size?'?'+entryParams.toString():'')+location.hash);
}
