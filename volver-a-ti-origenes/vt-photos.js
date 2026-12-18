
(function(){
var API='https://commons.wikimedia.org/w/api.php',TTL=7*864e5,$=function(s,r){return(r||document).querySelector(s)};
/* Lugares: cats = categorías de Wikimedia Commons, q = búsquedas de respaldo, k = palabras que debe contener el título (solo en búsquedas) */
var PL={
 caracas:{n:'Caracas',c:'VE',cats:['Caracas','Parque Nacional El Ávila'],q:['Caracas skyline','Caracas Avila Waraira Repano'],k:['caracas','avila','waraira']},
 lecheria:{n:'Lechería',c:'VE',cats:['Lechería (Anzoátegui)','Lechería'],q:['Lechería Anzoátegui','Lechería Puerto La Cruz'],k:['lecheria','anzoategui','puerto la cruz']},
 angel:{n:'Salto Ángel',c:'VE',cats:['Angel Falls'],q:['Angel Falls Canaima'],k:['angel','canaima']},
 roraima:{n:'Monte Roraima',c:'VE',cats:['Mount Roraima','Gran Sabana'],q:['Roraima tepui','Gran Sabana Venezuela'],k:['roraima','sabana']},
 merida:{n:'Mérida · Los Andes',c:'VE',cats:['Sierra Nevada de Mérida','Mérida (Venezuela)'],q:['Pico Bolívar Mérida','Sierra Nevada Mérida Venezuela'],k:['merida','bolivar','nevada']},
 morrocoy:{n:'Morrocoy',c:'VE',cats:['Morrocoy National Park'],q:['Morrocoy Cayo Sombrero','Parque Nacional Morrocoy'],k:['morrocoy','cayo']},
 medanos:{n:'Médanos de Coro',c:'VE',cats:['Médanos de Coro National Park'],q:['Médanos de Coro'],k:['medanos','coro']},
 margarita:{n:'Isla de Margarita',c:'VE',cats:['Isla de Margarita'],q:['Margarita Island Venezuela','Playa El Agua Margarita'],k:['margarita']},
 canaima:{n:'Canaima',c:'VE',cats:['Canaima National Park'],q:['Canaima National Park'],k:['canaima']},
 madrid:{n:'Madrid',c:'ES',cats:['Madrid','Puerta de Alcalá','Royal Palace of Madrid','Gran Vía (Madrid)'],q:['Madrid skyline','Gran Vía Madrid'],k:['madrid','alcala','gran via']},
 retiro:{n:'Parque del Retiro',c:'ES',cats:['Parque del Retiro'],q:['Parque del Retiro Madrid'],k:['retiro']},
 alhambra:{n:'La Alhambra · Granada',c:'ES',cats:['Alhambra'],q:['Alhambra Granada'],k:['alhambra','granada']},
 sagrada:{n:'Sagrada Familia · Barcelona',c:'ES',cats:['Sagrada Família'],q:['Sagrada Familia Barcelona'],k:['sagrada','barcelona']},
 sevilla:{n:'Plaza de España · Sevilla',c:'ES',cats:['Plaza de España (Sevilla)'],q:['Plaza de España Sevilla'],k:['sevilla','plaza de espana']},
 valencia:{n:'Ciudad de las Artes · Valencia',c:'ES',cats:['Ciutat de les Arts i les Ciències'],q:['Ciudad de las Artes y las Ciencias Valencia'],k:['valencia','ciutat','artes']},
 teide:{n:'Teide · Tenerife',c:'ES',cats:['Teide National Park','Teide'],q:['Teide Tenerife'],k:['teide','tenerife']},
 toledo:{n:'Toledo',c:'ES',cats:['Toledo (Spain)'],q:['Toledo Spain skyline'],k:['toledo']},
 cordoba:{n:'Mezquita de Córdoba',c:'ES',cats:['Mosque–Cathedral of Córdoba'],q:['Mezquita Córdoba'],k:['cordoba','mezquita']},
 bilbao:{n:'Guggenheim · Bilbao',c:'ES',cats:['Guggenheim Museum Bilbao'],q:['Guggenheim Bilbao'],k:['bilbao','guggenheim']},
 picos:{n:'Picos de Europa',c:'ES',cats:['Picos de Europa'],q:['Picos de Europa'],k:['picos']},
 santiago:{n:'Santiago de Compostela',c:'ES',cats:['Cathedral of Santiago de Compostela'],q:['Santiago de Compostela catedral'],k:['santiago','compostela']},
 cesta:{n:'Cesta gourmet',c:'PR',hero:1,cats:['Gift baskets','Food gift baskets','Hampers'],q:['gift basket gourmet','cesta regalo gourmet','food hamper'],k:['basket','hamper','cesta','gift']},
 p_navidad:{n:'Navidad',c:'PR',cats:['Turrón','Polvorones','Christmas food in Spain'],q:['turron navidad','polvorones','mantecados'],k:['turron','polvor','mantecado','navidad','christmas']},
 p_sabores:{n:'Sabores de España',c:'PR',cats:['Olive oil','Spanish cuisine','Canned food'],q:['aceite de oliva virgen extra','conservas españolas'],k:['aceite','olive','oliva','conserva','spanish','tapas']},
 p_desayunos:{n:'Desayunos',c:'PR',cats:['Breakfast','Coffee cups','Marie biscuits'],q:['desayuno tostadas cafe','breakfast coffee'],k:['desayuno','breakfast','coffee','cafe','tostada']},
 p_dulces:{n:'Dulces y chocolates',c:'PR',cats:['Chocolate','Spanish confectionery','Turrón'],q:['chocolate bars','dulces españoles'],k:['chocolate','dulce','sweet','cacao']},
 p_cuidado:{n:'Cuidado personal',c:'PR',cats:['Soap','Toiletries','Shampoo bottles'],q:['soap bars','shampoo bottles'],k:['soap','jabon','shampoo','toiletr','gel']},
 p_familia:{n:'Familia',c:'PR',cats:['Family meals','Family gatherings'],q:['family dinner table','familia comida'],k:['family','familia','dinner','comida']},
 p_hogar:{n:'Hogar',c:'PR',cats:['Household cleaning','Laundry detergent'],q:['cleaning products home','limpieza hogar'],k:['clean','limpieza','laundry','detergent','hogar']},
 p_regalos:{n:'Regalos',c:'PR',cats:['Gift wrapping','Gifts'],q:['gift box ribbon','regalo caja lazo'],k:['gift','regalo','ribbon','present']},
 p_especiales:{n:'Cestas especiales',c:'PR',cats:['Hampers','Wicker baskets'],q:['wicker basket food','cesta mimbre'],k:['basket','cesta','hamper','wicker']},
 cies:{n:'Islas Cíes · Galicia',c:'ES',cats:['Islas Cíes'],q:['Islas Cíes'],k:['cies']}
};
var BAD=/(map|mapa|flag|bandera|logo|coat of arms|escudo|diagram|stamp|sello|seal|plan |poster|banknote|billete|moneda|scan|portrait|retrato|locator|location|svg|person|people|persona|gente|man |woman|girl|boy|child|niñ|crowd|selfie|wedding|boda|market|mercado|team|group|family at|party|fiesta)/i;
var OKL=/^(CC[ -]?BY|CC0|PD|Public domain)/i;
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
function strip(h){var d=document.createElement('div');d.innerHTML=String(h||'');return(d.textContent||'').replace(/\s+/g,' ').trim().slice(0,60)}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function getJSON(u){return new Promise(function(res){var done=false,c=window.AbortController?new AbortController():null,tm=setTimeout(function(){if(!done){done=true;if(c)c.abort();res(null)}},7000);
 fetch(u,c?{signal:c.signal}:{}).then(function(r){return r.ok?r.json():null}).then(function(j){if(!done){done=true;clearTimeout(tm);res(j)}}).catch(function(){if(!done){done=true;clearTimeout(tm);res(null)}})})}
var BASE='action=query&format=json&origin=*&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1600&iiextmetadatafilter=LicenseShortName|Artist&iilimit=1';
function parse(j,keys,rx){var out=[];if(!j||!j.query||!j.query.pages)return out;var P=j.query.pages;Object.keys(P).forEach(function(id){var p=P[id],ii=p.imageinfo&&p.imageinfo[0];if(!ii||!ii.thumburl)return;
 if(ii.mime!=='image/jpeg'||ii.width<(rx?900:1400)||!ii.height)return;var r=ii.width/ii.height;if(r<(rx?.85:1.25)||r>2.4)return;var t=p.title||'';if(BAD.test(t))return;
 var md=ii.extmetadata||{},lic=(md.LicenseShortName&&md.LicenseShortName.value)||'';if(!OKL.test(lic))return;
 if(keys){var nt=norm(t),ok=false;keys.forEach(function(k){if(nt.indexOf(k)>=0)ok=true});if(!ok)return}
 out.push({u:ii.thumburl,w:ii.thumbwidth||1600,h:ii.thumbheight||900,p:ii.descriptionurl||('https://commons.wikimedia.org/wiki/'+encodeURIComponent(t)),a:strip(md.Artist&&md.Artist.value)||'Autor/a en Commons',l:lic.slice(0,24),t:t.replace(/^File:/,'')})});return out}
var mem={};
function load(key){if(mem[key])return mem[key];var pl=PL[key];if(!pl)return(mem[key]=Promise.resolve([]));
 try{var c=JSON.parse(localStorage.getItem('vtph1:'+key));if(c&&Date.now()-c.ts<TTL&&c.items&&c.items.length)return(mem[key]=Promise.resolve(c.items))}catch(e){}
 var items=[];function save(){try{localStorage.setItem('vtph1:'+key,JSON.stringify({ts:Date.now(),items:items}))}catch(e){}}
 var cats=shuffle(pl.cats),qs=pl.q.slice(),chain=Promise.resolve();
 cats.forEach(function(cn){chain=chain.then(function(){if(items.length>=6)return;return getJSON(API+'?'+BASE+'&generator=categorymembers&gcmtitle='+encodeURIComponent('Category:'+cn)+'&gcmtype=file&gcmlimit=60').then(function(j){items=items.concat(parse(j,null,pl.c==='PR'&&!pl.hero))})})});
 qs.forEach(function(q){chain=chain.then(function(){if(items.length>=6)return;return getJSON(API+'?'+BASE+'&generator=search&gsrnamespace=6&gsrlimit=50&gsrsearch='+encodeURIComponent(q+' filetype:bitmap')).then(function(j){items=items.concat(parse(j,pl.k,pl.c==='PR'&&!pl.hero))})})});
 mem[key]=chain.then(function(){var seen={};items=items.filter(function(x){if(seen[x.u])return false;seen[x.u]=1;return true});if(items.length)save();return items});return mem[key]}
var used={};
function pick(key){return load(key).then(function(it){if(!it.length)return null;var st=PL[key].c==='PR';if(st)it=it.slice().sort(function(a,b){return a.t<b.t?-1:1});var f=(st?it:shuffle(it)).filter(function(x){return!used[x.u]});var x=(f.length?f:it)[0];used[x.u]=1;var o={};for(var k in x)o[k]=x[k];o.key=key;o.place=PL[key].n;o.country=PL[key].c;return o})}
function credit(x){return 'Foto: '+x.a+' · '+x.l+' · Wikimedia Commons'}
function preload(x){return new Promise(function(res){if(!x)return res();var i=new Image();i.onload=i.onerror=function(){res()};i.src=x.u;setTimeout(res,4000)})}
var INTRO=['lecheria','caracas','madrid'],sel={};
var ready=Promise.all(INTRO.map(function(k){return pick(k).then(function(x){sel[k]=x;return preload(x)})}));
window.VTPhotos={PL:PL,sel:sel,ready:ready,pick:pick,credit:credit,shuffle:shuffle,_parse:parse,_norm:norm};
/* ---- fotos reales en colecciones y hero: [data-ph="clave"] ---- */
function initPh(){var els=[].slice.call(document.querySelectorAll('[data-ph]'));
 function go(el){if(el.dataset.phd)return;el.dataset.phd='1';pick(el.dataset.ph).then(function(x){if(!x)return;var im=new Image();im.alt=el.dataset.alt||'';im.decoding='async';im.onload=function(){im.className='phi';el.insertBefore(im,el.firstChild);requestAnimationFrame(function(){el.classList.add('hasph')});
  var c=document.createElement('a');c.className='phc';c.href=x.p;c.target='_blank';c.rel='noopener';c.textContent=credit(x);el.appendChild(c)};im.src=x.u})}
 if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.unobserve(e.target);go(e.target)}})},{rootMargin:'300px'});els.forEach(function(el){io.observe(el)})}else els.forEach(go)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initPh);else initPh();
/* ---- galería automática ---- */
function initGal(){var G=$('#gal'),S=$('#paisajes');if(!G||!S)return;var tiles=[],started=false,timer=0;
 for(var i=0;i<6;i++){var d=document.createElement('figure');d.className='gt';d.innerHTML='<div class="gi"></div><figcaption><b></b><span></span></figcaption>';G.appendChild(d);tiles.push(d)}
 function randKey(c,avoid){var ks=Object.keys(PL).filter(function(k){return PL[k].c===c&&avoid.indexOf(k)<0});if(!ks.length)ks=Object.keys(PL).filter(function(k){return PL[k].c===c});return ks[Math.floor(Math.random()*ks.length)]}
 function show(t,x){if(!x)return Promise.resolve(false);return new Promise(function(res){var im=new Image();im.alt=x.place+' ('+(x.country==='VE'?'Venezuela':'España')+')';im.onload=function(){var gi=t.firstChild,old=gi.querySelector('img');im.className='in';gi.appendChild(im);var u=Math.random()*14-7;im.style.transformOrigin=(50+u)+'% '+(50-u/2)+'%';requestAnimationFrame(function(){im.classList.add('on')});if(old)setTimeout(function(){old.remove()},1200);
  t.querySelector('b').textContent=x.place;var sp=t.querySelector('span');sp.innerHTML='';var a=document.createElement('a');a.href=x.p;a.target='_blank';a.rel='noopener';a.textContent=credit(x);sp.appendChild(document.createTextNode((x.country==='VE'?'Venezuela':'España')+' · '));sp.appendChild(a);t.dataset.key=x.key;t.classList.add('ok');res(true)};im.onerror=function(){res(false)};im.src=x.u})}
 function fill(){var cur=tiles.map(function(t){return t.dataset.key}).filter(Boolean),ps=[];tiles.forEach(function(t,i){var c=i%2?'ES':'VE',k=randKey(c,cur);cur.push(k);ps.push(pick(k).then(function(x){return show(t,x)}))});return Promise.all(ps).then(function(r){if(r.some(Boolean))S.classList.add('ready')})}
 function swap(){var i=Math.floor(Math.random()*tiles.length),c=i%2?'ES':'VE',cur=tiles.map(function(t){return t.dataset.key});pick(randKey(c,cur)).then(function(x){return show(tiles[i],x)})}
 function start(){if(started)return;started=true;fill().then(function(){timer=setInterval(function(){if(!document.hidden)swap()},5200)})}
 var m=$('#gal-more');if(m)m.onclick=function(){m.disabled=true;fill().then(function(){m.disabled=false})};
 if('IntersectionObserver' in window){var io=new IntersectionObserver(function(e){if(e[0].isIntersecting){io.disconnect();start()}},{rootMargin:'400px'});io.observe($('#gal-s')||S)}else start()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initGal);else initGal();
})();
