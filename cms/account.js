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
async function profile(){const {user}=await api('me');avatarAccount=user;showAvatar();$('player').textContent=user.username;$('balance').textContent=balance(user.credits);$('duckets').textContent=balance(user.pixels);$('diamonds').textContent=balance(user.points);$('access').hidden=true;$('profile').hidden=false;document.title='Minha página — Gobba Hotel';showNotice(notice);clearInterval(onlineTimer);void refreshOnline();void loadNews();onlineTimer=setInterval(refreshOnline,30000);}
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

const socialTitles={profile:'Meu perfil',friends:'Meus amigos',rooms:'Meus quartos',badges:'Meus emblemas'};
const socialEmpty={profile:'Perfil indisponível.',friends:'Você ainda não tem amigos.',rooms:'Você ainda não criou quartos.',badges:'Você ainda não conquistou emblemas.'};
const socialDialog=$('social-dialog');let socialRequest=0;
$('social-close').onclick=()=>socialDialog.close();
socialDialog.addEventListener('close',()=>{socialRequest++;$('social-list').replaceChildren();});
function socialItem(title,detail){const li=document.createElement('li'),strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=title;small.textContent=detail||'';li.append(strong,small);$('social-list').append(li);}
async function openSocial(section){
 const request=++socialRequest;$('social-title').textContent=socialTitles[section];$('social-list').replaceChildren();$('social-status').textContent='Carregando…';socialDialog.showModal();
 try{const result=await api('community/'+section);if(request!==socialRequest)return;
 if(!result.available){$('social-status').textContent='Esta área ainda não está disponível nesta versão do hotel.';return;}
 $('social-status').textContent=result.items.length?'':socialEmpty[section];
 for(const item of result.items){switch(section){
 case 'profile':socialItem(item.username,item.motto||'Sem missão');if(Number(item.account_created)>0)socialItem('Membro desde',new Date(Number(item.account_created)*1000).toLocaleDateString('pt-BR'));break;
 case 'friends':socialItem(item.username,Number(item.online)===1?'Online':'Offline');break;
 case 'rooms':socialItem(item.name,item.description||'Sem descrição');break;
 case 'badges':socialItem(item.badge_code,'Emblema conquistado');break;
 }}
 }catch(e){if(request!==socialRequest)return;$('social-status').textContent='Não foi possível carregar. Tente novamente.';if(e.status===401)location.replace('account.html?sessionEnded=1');}
}
document.querySelectorAll('[data-social]').forEach(button=>button.onclick=()=>openSocial(button.dataset.social));

const newsImages={opening:'assets/news-opening.png',rooms:'assets/news-rooms.png',fashion:'assets/news-fashion.png'};
$('news-close').onclick=()=>$('news-dialog').close();
async function loadNews(){
 try{const {news}=await api('news');if(!news.length)return;
 const grid=$('player-news');grid.replaceChildren();for(const n of news.slice(0,3)){
 const article=document.createElement('article'),thumb=document.createElement('div'),img=document.createElement('img'),body=document.createElement('div'),title=document.createElement('h3'),summary=document.createElement('p'),button=document.createElement('button');
 article.className='news';thumb.className='thumbnail';body.className='news-body';img.src=Object.hasOwn(newsImages,n.image_key)?newsImages[n.image_key]:newsImages.opening;img.alt='';img.loading='lazy';title.textContent=n.title;summary.textContent=n.summary;button.type='button';button.textContent='Ler mais';button.onclick=()=>{$('news-title').textContent=n.title;$('news-image').src=img.src;$('news-article').textContent=n.article;$('news-dialog').showModal();};thumb.append(img);body.append(title,summary,button);article.append(thumb,body);grid.append(article);
 }
 }catch{ /* Preserve the introductory cards if editorial content is unavailable. */ }
}
