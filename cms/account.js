'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let registering=params.get('mode')==='register';
let notice=params.has('passwordChanged')?'Senha alterada com sucesso. Entre novamente com sua nova senha.':params.has('sessionEnded')?'Sua sessão foi encerrada ou expirou. Entre novamente para continuar.':params.has('connectionEnded')?'A conexão com o hotel foi encerrada. Entre no hotel novamente para continuar.':params.has('hotelError')?'Não foi possível entrar no hotel. Se sua conta já estiver conectada em outro navegador, encerre aquela conexão antes de tentar novamente.':'';
function mode(){ $('heading').textContent=registering?'Criar sua conta':'Entrar na sua conta';$('submit').textContent=registering?'Criar conta':'Entrar';$('switch-mode').textContent=registering?'Já tenho conta':'Criar conta';$('password').autocomplete=registering?'new-password':'current-password';}
async function api(path,data){const response=await fetch('/portal-api/'+path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});const result=await response.json();if(!response.ok)throw Object.assign(new Error(result.error||'Não foi possível concluir.'),{status:response.status});return result;}
function showNotice(text){$('message').textContent=text;$('profile-message').textContent=text;$('profile-message').hidden=!text;}
function balance(value){return value==null?'—':Number(value).toLocaleString('pt-BR');}
let onlineTimer;
let avatarAccount=null;
function showAvatar(){const img=$('player-avatar');img.hidden=true;img.removeAttribute('src');try{const cached=JSON.parse(localStorage.getItem('gobba.avatar.preview')||'null');if(!avatarAccount||!cached||cached.userId!==Number(avatarAccount.id)||cached.figure!==avatarAccount.look||typeof cached.image!=='string'||cached.image.length>200000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(cached.image))return;img.src=cached.image;img.hidden=false;}catch{}}
$('player-avatar').addEventListener('error',()=>{$('player-avatar').hidden=true;});
window.addEventListener('storage',e=>{if(e.key==='gobba.avatar.preview')showAvatar();});
async function refreshOnline(){
    if($('profile').hidden||document.hidden)return;
    try{const {online}=await api('online');$('online-count').textContent=Number.isInteger(online)&&online>=0?'Online: '+online.toLocaleString('pt-BR'):'Online: —';}
    catch(e){$('online-count').textContent='Online: —';if(e.status===401)location.replace('account.html?sessionEnded=1');}
}
async function profile(){const {user}=await api('me');avatarAccount=user;showAvatar();$('player').textContent=user.username;$('balance').textContent=balance(user.credits);$('duckets').textContent=balance(user.pixels);$('diamonds').textContent=balance(user.points);$('access').hidden=true;$('profile').hidden=false;document.title='Minha página — Gobba Hotel';showNotice(notice);clearInterval(onlineTimer);void refreshOnline();onlineTimer=setInterval(refreshOnline,30000);}
$('switch-mode').onclick=()=>{registering=!registering;mode();};
$('auth-form').onsubmit=async e=>{e.preventDefault();$('submit').disabled=true;showNotice('');try{await api(registering?'register':'login',{username:$('username').value,password:$('password').value});$('password').value='';notice='';history.replaceState(null,'',location.pathname);await profile();}catch(e){showNotice(e.message);}finally{$('submit').disabled=false;}};
$('logout').onclick=async()=>{$('logout').disabled=true;try{await api('logout',{});location.replace('account.html');}catch(e){showNotice(e.message);$('logout').disabled=false;}};
$('play').onclick=()=>location.assign('/');
mode();showNotice(notice);
profile().catch(e=>{if(e.status!==401)showNotice('Não foi possível consultar sua conta. Tente novamente.');});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){void refreshOnline();if(!$('profile').hidden)api('me').then(({user})=>{avatarAccount=user;showAvatar();}).catch(()=>{});}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});

const settings=$('settings-dialog'),passwordForm=$('change-password-form');
$('settings-toggle').onclick=()=>{passwordForm.reset();$('settings-status').textContent='';settings.showModal();};
$('settings-close').onclick=()=>settings.close();
settings.addEventListener('close',()=>{passwordForm.reset();$('settings-status').textContent='';});
passwordForm.onsubmit=async e=>{
    e.preventDefault();const button=$('password-save'),status=$('settings-status');
    const currentPassword=$('current-password').value,newPassword=$('new-password').value;
    if(newPassword!==$('confirm-password').value){status.textContent='As novas senhas não coincidem.';return;}
    button.disabled=true;$('settings-close').disabled=true;status.textContent='Alterando senha…';
    try{await api('change-password',{currentPassword,newPassword});passwordForm.reset();location.replace('account.html?passwordChanged=1');}
    catch(e){status.textContent=e.message;if(e.status===401)location.replace('account.html?sessionEnded=1');}
    finally{button.disabled=false;$('settings-close').disabled=false;}
};
settings.addEventListener('cancel',e=>{if($('password-save').disabled)e.preventDefault();});
