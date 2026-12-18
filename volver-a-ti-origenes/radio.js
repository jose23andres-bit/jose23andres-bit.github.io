
(function(){
var C=window.VT_CONFIG||{},RC=C.RADIO||{};if(RC.on===false)return;
function nz(s){s=String(s||'').toLowerCase();try{s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')}catch(e){}return s}
var PREF=(RC.prefer||['La Mega','Exitos','La Romantica','Onda','Fiesta']).map(nz);
var API=RC.api||['https://de2.api.radio-browser.info','https://fi1.api.radio-browser.info','https://de1.api.radio-browser.info','https://nl1.api.radio-browser.info','https://at1.api.radio-browser.info','https://all.api.radio-browser.info'];
var BAD=/noticia|news|informativ|deport|sport|rnv|alba ciudad|vtv|yvke|catolic|cristian|evangel|gospel|iglesia|biblia|religi|talk/;
var SILENT='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA';
var KEY='vt-radio',pref=null;try{pref=localStorage.getItem(KEY)}catch(e){}
var au=new Audio();au.preload='none';au.setAttribute('playsinline','');
var bI=document.getElementById('mus-i'),bS=document.getElementById('radio'),list=null,pend=null,idx=0,cur=null,want=false,host=null,stallT=0,fadeT=0,resume=false;
var canH=!!(au.canPlayType&&au.canPlayType('application/vnd.apple.mpegurl'));
var hideT=0;function ui(st,sub){clearTimeout(hideT);if(bS){bS.classList.remove('gone');if(st==='err')hideT=setTimeout(function(){bS.classList.add('gone')},4500)}[bI,bS].forEach(function(b){if(!b)return;b.setAttribute('data-st',st);b.setAttribute('aria-pressed',st==='on'||st==='load'?'true':'false');
 var s=b.querySelector('.rs');if(s&&sub!=null)s.textContent=sub;var l=b.querySelector('.rl');if(l)l.textContent=st==='on'?'Música activada':st==='load'?'Conectando…':st==='err'?'Música no disponible':'Activar música'})}
function getJ(u,ms){return new Promise(function(res,rej){var k=0,t=setTimeout(function(){if(!k){k=1;rej(0)}},ms);
 fetch(u,{mode:'cors',credentials:'omit'}).then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(j){if(!k){k=1;clearTimeout(t);res(j)}}).catch(function(e){if(!k){k=1;clearTimeout(t);rej(e)}})})}
function api(path){var i=0;function nx(){if(i>=API.length)return Promise.reject(0);var h=API[i++];return getJ(h+path,4500).then(function(j){host=h;return j},nx)}return nx()}
function good(s){var u=s.url_resolved||s.url||'',c=String(s.codec||'').toUpperCase();if(!/^https:\/\//i.test(u)||s.lastcheckok!=1||s.ssl_error==1)return false;
 if(s.hls==1){if(!canH)return false}else if(c&&!/MP3|AAC/.test(c))return false;return !BAD.test(nz((s.name||'')+' '+(s.tags||'')))}
function rank(s){var n=nz(s.name);for(var i=0;i<PREF.length;i++)if(n.indexOf(PREF[i])>-1)return i;return PREF.length}
function resolve(){if(list)return Promise.resolve(list);if(pend)return pend;
 pend=api('/json/stations/search?countrycode=VE&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=60').then(function(a){var seen={};
  var out=(a||[]).filter(good).filter(function(s){var u=s.url_resolved||s.url;if(seen[u])return false;seen[u]=1;return true});
  out.sort(function(x,y){return rank(x)-rank(y)||(y.clickcount||0)-(x.clickcount||0)});
  list=out.slice(0,8).map(function(s){return{n:String(s.name).replace(/\s+/g,' ').trim(),u:s.url_resolved||s.url,id:s.stationuuid}});return list}).catch(function(e){pend=null;throw e});
 return pend}
function fade(v,cb){clearInterval(fadeT);var a=au.volume,i=0;fadeT=setInterval(function(){i++;try{au.volume=Math.max(0,Math.min(1,a+(v-a)*i/16))}catch(e){}if(i>=16){clearInterval(fadeT);if(cb)cb()}},55)}
function go(){if(!want)return;cur=list[idx];if(!cur){want=false;ui('err','No disponible ahora');return}
 clearTimeout(stallT);ui('load','Conectando con '+cur.n);try{au.volume=0}catch(e){}au.src=cur.u;var p=au.play();
 if(p&&p.catch)p.catch(function(e){if(!want)return;if(e&&e.name==='NotAllowedError'){want=false;ui('off','Toca para escuchar');arm()}else nxt()});
 stallT=setTimeout(function(){if(want&&(au.paused||au.readyState<3))nxt()},10000)}
function nxt(){idx++;go()}
function start(){if(want)return;want=true;pref='on';try{localStorage.setItem(KEY,'on')}catch(e){}
 if(list&&list.length){idx=0;go();return}
 try{au.src=SILENT;var p=au.play();if(p&&p.catch)p.catch(function(){})}catch(e){}  /* desbloquea el audio en iOS dentro del toque */
 ui('load','Conectando…');resolve().then(function(l){if(!want)return;if(!l.length)throw 0;idx=0;go()}).catch(function(){if(want){want=false;ui('err','No disponible ahora')}})}
function stop(save){want=false;clearTimeout(stallT);if(save!==false){pref='off';disarm();try{localStorage.setItem(KEY,'off')}catch(e){}}
 fade(0,function(){if(want)return;au.pause();au.removeAttribute('src');try{au.load()}catch(e){}});ui('off','Toca para escuchar')}
au.addEventListener('playing',function(){if(!want||!cur||String(au.src).indexOf('data:')===0)return;clearTimeout(stallT);ui('on',cur.n+' · en directo');fade(.6);
 if(host&&cur.id&&!cur.c){cur.c=1;getJ(host+'/json/url/'+encodeURIComponent(cur.id),4000).catch(function(){})}
 try{if('mediaSession' in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:cur.n,artist:'Radio de Venezuela · en directo',album:'Volver a Ti · Orígenes'})}catch(e){}});
au.addEventListener('error',function(){if(want&&cur&&String(au.src).indexOf('data:')!==0)nxt()});
function toggle(e){if(e){e.preventDefault();e.stopPropagation()}disarm();if(want)stop();else start()}
[bI,bS].forEach(function(b){if(b)b.addEventListener('click',toggle)});
/* al ir a WhatsApp u otra app se pausa; al volver sigue sonando */
document.addEventListener('visibilitychange',function(){if(document.hidden){if(want){resume=true;stop(false)}}else if(resume){resume=false;start()}});
/* primer toque en la página: arranca la música, salvo que el visitante la haya silenciado antes */
var EV=['click','touchend'];function first(e){var t=e.target;if(t&&t.closest&&t.closest('#radio,#mus-i'))return;disarm();if(!want)start()}
function disarm(){EV.forEach(function(x){document.removeEventListener(x,first,true)})}
function arm(){if(pref==='off')return;EV.forEach(function(x){document.addEventListener(x,first,true)})}
arm();setTimeout(function(){resolve().catch(function(){})},2500);
})();
