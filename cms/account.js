'use strict';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
let registering=params.get('mode')==='register';
let notice=params.has('sessionEnded')?'Sua sessão foi encerrada ou expirou. Entre novamente para continuar.':params.has('connectionEnded')?'A conexão com o hotel foi encerrada. Entre no hotel novamente para continuar.':params.has('hotelError')?'Não foi possível entrar no hotel. Se sua conta já estiver conectada em outro navegador, encerre aquela conexão antes de tentar novamente.':'';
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

const eventLabels={login_success:'Entrada na conta',logout:'Saída da conta',concurrent_login_blocked:'Tentativa de acesso simultâneo bloqueada',ticket_replay_blocked:'Credencial de entrada reutilizada e bloqueada'};
async function loadSecurity(){
    const button=$('security-refresh'), list=$('security-events'), status=$('security-status');
    button.disabled=true;list.replaceChildren();status.textContent='Carregando histórico…';
    try{
        const {events}=await api('security-history');
        for(const event of events){
            const item=document.createElement('li'),label=document.createElement('strong'),time=document.createElement('time');
            label.textContent=Object.hasOwn(eventLabels,event.event_type)?eventLabels[event.event_type]:'Evento de segurança';
            const date=new Date(Number(event.occurred_at)*1000);
            if(Number.isFinite(date.getTime())){time.dateTime=date.toISOString();time.textContent=date.toLocaleString('pt-BR');}
            item.append(label,time);list.append(item);
        }
        status.textContent=events.length?'Últimos '+events.length+' eventos da sua conta. Horários locais.':'Nenhum evento registrado.';
    }catch(e){status.textContent='Não foi possível carregar o histórico. Tente novamente.';if(e.status===401)location.replace('account.html?sessionEnded=1');}
    finally{button.disabled=false;}
}
$('security-toggle').onclick=()=>{const panel=$('security-panel');panel.hidden=false;$('security-toggle').setAttribute('aria-expanded','true');panel.scrollIntoView({block:'start'});void loadSecurity();};
$('security-refresh').onclick=loadSecurity;
