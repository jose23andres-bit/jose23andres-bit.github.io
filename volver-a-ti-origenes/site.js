
(function(){
var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var eur=function(n){return Number(n).toFixed(2).replace('.',',')+' €'},kgf=function(n){return Number(n).toFixed(2).replace('.',',')+' kg'};
var D=window.VT_DATA,C=window.VT_CONFIG||{},PEND=!!D.pending&&!C.PRICES_CONFIRMED,PT='Pendiente';
function toast(t){var e=$('#toast');if(!e)return;e.textContent=t;e.classList.add('on');setTimeout(function(){e.classList.remove('on')},2400)}
/* ---- intro ---- */
(function(){var I=$('#intro');if(!I)return;
 /* la intro sale en cada visita o recarga; solo se omite al volver con el botón «atrás» */
 var back=false;try{var nv=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];back=!!nv&&nv.type==='back_forward'}catch(e){}
 if(back){I.classList.add('gone');return}document.body.style.overflow='hidden';
 var end=function(){if(I.classList.contains('out'))return;document.body.style.overflow='';I.classList.add('out');setTimeout(function(){I.classList.add('gone')},1100)};
 I.addEventListener('click',end);var rd=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function fallback(){I.classList.remove('globe');I.classList.add('show');setTimeout(end,4200)}
 if(!window.VT_startGlobe){fallback();return}
 var wait=window.VTPhotos?Promise.race([window.VTPhotos.ready,new Promise(function(r){setTimeout(r,1900)})]):Promise.resolve();
 wait.then(function(){var ok=false;try{ok=window.VT_startGlobe(I,end,{still:rd,fail:fallback})}catch(e){ok=false}if(!ok)fallback()})})();
/* ---- header, drawer, reveal ---- */
var H=$('#hdr');function onS(){H.classList.toggle('solid',window.scrollY>40)}onS();window.addEventListener('scroll',onS,{passive:true});
var dr=$('#drawer');function dro(o){dr.classList.toggle('on',o);dr.setAttribute('aria-hidden',o?'false':'true');document.body.style.overflow=o?'hidden':''}
$('#burger').onclick=function(){dro(true)};$('#dx').onclick=function(){dro(false)};$$('#drawer a').forEach(function(a){a.addEventListener('click',function(){dro(false)})});
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12});$$('.rv').forEach(function(el){io.observe(el)})}else{$$('.rv').forEach(function(el){el.classList.add('in')})}
/* ---- parallax hero ---- */
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduce){var hero=$('#inicio'),layers=$$('#inicio [data-d]'),mx=0,my=0,sy=0,tick=false;
 function paint(){tick=false;layers.forEach(function(l){var d=+l.dataset.d;l.style.transform='translate('+(mx*d*-1.2).toFixed(1)+'px,'+((my*d*-.6)+sy*d*.012).toFixed(1)+'px)'})}
 function req(){if(!tick){tick=true;requestAnimationFrame(paint)}}
 hero.addEventListener('mousemove',function(e){mx=(e.clientX/window.innerWidth-.5)*2;my=(e.clientY/window.innerHeight-.5)*2;req()});
 window.addEventListener('scroll',function(){if(window.scrollY<window.innerHeight*1.2){sy=window.scrollY;req()}},{passive:true})}
/* ---- escape cierra modales ---- */
document.addEventListener('keydown',function(e){if(e.key==='Escape'){$$('[data-close]').forEach(function(b){if(b.closest('.ov.on'))b.click()});dro(false)}});
/* ---- fotos opcionales (VT_PHOTOS en config.js) ---- */
var PH=C.PHOTOS||{};$$('.card').forEach(function(c){var u=PH[c.dataset.code];if(u){var im=$('.im',c),i=new Image();i.alt=c.dataset.name;i.loading='lazy';i.onload=function(){im.insertBefore(i,im.firstChild);var s=$('svg, img.render',im);if(s)s.style.display='none'};i.src=u}});
/* ---- filtros ---- */
var f={line:null,kg:null,gift:null,max:null,q:'',sort:''},cards=$$('#grid .card'),maxP=Math.max.apply(null,cards.map(function(c){return +c.dataset.price}));
var rg=$('#f-price');rg.max=Math.ceil(maxP);rg.value=Math.ceil(maxP);f.max=+rg.value;
if(PEND){$('#f-price-w').style.display='none';$$('#f-sort .po').forEach(function(o){o.remove()})}
function nz(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
cards.forEach(function(c,i){c.dataset.i=i;c.dataset.hay=nz(c.dataset.name+' '+c.dataset.cat+' '+c.dataset.code+' '+c.dataset.line)});
function applyF(){var n=0;cards.forEach(function(c){var ok=(!f.line||c.dataset.line==f.line)&&(!f.kg||c.dataset.kg==f.kg)&&(!f.gift||c.dataset.gift==f.gift)&&(PEND||+c.dataset.price<=f.max)&&(!f.q||c.dataset.hay.indexOf(nz(f.q))>=0);c.classList.toggle('hide',!ok);if(ok)n++;var o=+c.dataset.i,S=f.sort;if(S=='kg-a')o=+c.dataset.kg*1000+o;else if(S=='kg-d')o=-+c.dataset.kg*1000+o;else if(S=='p-a')o=+c.dataset.price*1000+o;else if(S=='p-d')o=-+c.dataset.price*1000+o;c.style.order=o});
 $('#fcount').textContent=n+(n==1?' pack':' packs');$('#empty').classList.toggle('on',n==0);$$('#chips button').forEach(function(b){b.classList.toggle('on',(b.dataset.line||'')==(f.line||''))});$('#f-price-o').textContent=eur(f.max)}
function clearF(){f={line:null,kg:null,gift:null,max:Math.ceil(maxP),q:'',sort:''};rg.value=f.max;$('#f-kg').value='';$('#f-gift').value='';$('#f-q').value='';$('#f-sort').value='';applyF()}
$('#f-q').oninput=function(){f.q=this.value.trim();applyF()};$('#f-sort').onchange=function(){f.sort=this.value;applyF()};
$$('#chips button').forEach(function(b){b.onclick=function(){f.line=b.dataset.line||null;applyF()}});
$('#f-kg').onchange=function(){f.kg=this.value||null;applyF()};$('#f-gift').onchange=function(){f.gift=this.value||null;applyF()};rg.oninput=function(){f.max=+this.value;applyF()};
$('#fclear').onclick=clearF;$('#fclear2').onclick=clearF;$('#ftog').onclick=function(){var o=$('#fbar').classList.toggle('open');this.setAttribute('aria-expanded',o)};
$$('[data-line-go]').forEach(function(a){a.addEventListener('click',function(){f.line=a.dataset.lineGo;applyF()})});applyF();
/* ---- ficha de producto ---- */
var ov=$('#ov-det'),pd=$('#pd-body');
function rel(card){var r=cards.filter(function(c){return c!==card&&c.dataset.line==card.dataset.line}).slice(0,3);if(!r.length)return '';return '<h4 style="font-family:var(--pf);font-size:18px;margin-top:14px">Relacionados</h4><div class="rel">'+r.map(function(c){return '<button data-rel="'+esc(c.dataset.code)+'">'+esc(c.dataset.name)+'<small>'+c.dataset.kg+' kg</small></button>'}).join('')+'</div>'}
function openDet(card){var code=card.dataset.code,comp=D.comp[code]||{items:[],total:0};
 var items=comp.items.map(function(i){var id=(D.pid||{})[i.n];return '<li class="t">'+(id?'<img src="img/r/prod/'+id+'-160.jpg" alt="" width="40" height="40" loading="lazy">':'<i class="nt"></i>')+'<span>'+esc(i.n)+'</span><em>'+i.q+' × '+i.g+' g</em></li>'}).join('');
 var msg='Hola, quiero información sobre el pack '+code+' - '+card.dataset.name;
 pd.innerHTML='<div><div class="pim">'+$('.im',card).innerHTML+'</div><p class="rcap">Recreación 3D ilustrativa del contenido. Marcas, envases y presentación final se confirman antes del envío.</p></div><div><span class="eyebrow">'+esc(card.dataset.cat)+' · Volver a Ti '+esc(card.dataset.line)+'</span><h3>'+esc(card.dataset.name)+'</h3><div class="pr">'+(PEND?'Precio pendiente':eur(card.dataset.price))+'</div><small style="color:var(--muted)">'+(PEND?'Precio, disponibilidad y marcas se confirman por WhatsApp antes de pagar.':'IVA no incluido · envío a Venezuela incluido en el precio')+'</small>'+
 '<div class="kvs"><div><b>Peso neto</b><br>'+card.dataset.kg+' kg</div><div><b>Peso embalado</b><br>'+card.dataset.gross+' kg</div><div><b>Referencia</b><br>'+esc(code)+'</div><div><b>Disponibilidad</b><br>Pendiente</div></div>'+
 '<h4 style="font-family:var(--pf);font-size:20px;margin-top:8px">Qué incluye</h4><ul>'+items+'</ul><p class="hint">Composición orientativa (≈ '+(comp.total/1000).toFixed(2).replace('.',',')+' kg de producto). Las marcas concretas se confirman con el proveedor. Solo productos envasados no perecederos.</p>'+rel(card)+
 '<button class="btn btn-gold" id="pd-add" style="width:100%;margin-top:14px">Añadir a mi selección</button><div class="pd-wa"><button class="btn btn-dark sm" type="button" id="pd-wa">'+(window.VT_WA_ICON||'')+'Consultar por WhatsApp</button></div></div>';
 $$('#pd-body [data-rel]').forEach(function(b){b.onclick=function(){openDet(cards.filter(function(c){return c.dataset.code==b.dataset.rel})[0])}});$('#pd-add').onclick=function(){$('.add',card).click();ov.classList.remove('on')};$('#pd-wa').onclick=function(){if(window.VT_openWA)VT_openWA({msg:msg,dir:'es-ve'})};$$('.ov').forEach(function(o){o.classList.remove('on')});ov.classList.add('on')}
$$('#grid .card').forEach(function(c){$('.det',c).onclick=function(){openDet(c)};var im=$('.im',c);im.onclick=function(){openDet(c)};im.onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openDet(c)}}});
/* ---- CREA TU PACK ---- */
var TARE={3:.5,5:.6,7:.7,10:.8,15:1,20:1.2},target=5,sel={},grp='Todos',RATE=D.rate,MK=D.markup,BOXF=.65,VDIV=6000;
function calc(){var P=0,net=0,vol=0,k;for(k in sel){var p=D.products[k],q=sel[k];P+=p.cost*q;net+=p.g*q/1000;vol+=p.vol*q}
 var gross=net>0?net+TARE[target]:0,volw=net>0?(vol/BOXF)/VDIV:0,bill=Math.max(gross,volw),kgn=net;
 var pack=net>0?1.3+.1*kgn:0,prep=net>0?2+.15*kgn:0,trans=Math.ceil(bill)*RATE*(net>0?1:0)||bill*RATE,other=net>0?.8+.05*kgn+.01*(P+trans):0,C0=P+pack+trans+prep+other,price=net>0?Math.ceil(C0*(1+MK))-.1:0;
 return{P:P,net:net,gross:gross,volw:volw,bill:Math.ceil(bill),trans:trans,price:price,prodShown:P*(1+MK),vol:vol}}
function renderB(){var c=calc(),pct=Math.min(100,c.net/target*100),left=Math.max(0,target-c.net);
 $('#b-bar').style.width=pct+'%';$('#b-barw').classList.toggle('full',left<.08&&c.net>0);$('#b-net').textContent=kgf(c.net);$('#b-left').textContent=kgf(left);$('#b-tg').textContent=target+' kg';
 $('#b-gross').textContent=c.net>0?kgf(c.gross):'—';$('#b-vol').textContent=c.net>0?kgf(c.volw):'—';$('#b-bill').textContent=c.net>0?c.bill+' kg':'—';
 $('#b-prod').textContent=PEND?PT:eur(c.prodShown);$('#b-ship').textContent=PEND?PT:eur(Math.max(0,c.price-c.prodShown));$('#b-total').textContent=PEND?'Pendiente de confirmar':(c.net>0?eur(c.price):'0,00 €');
 $('#b-warn').classList.toggle('on',c.volw>c.gross&&c.net>0);
 var L=Object.keys(sel).map(function(k){var p=D.products[k];return '<div class="li"><span>'+esc(p.n)+' <small>× '+sel[k]+' · '+(p.g*sel[k])+' g</small></span><span class="step"><button data-m="'+k+'" aria-label="Quitar uno">−</button><button data-p="'+k+'" aria-label="Añadir uno">+</button></span></div>'}).join('');
 $('#b-list').innerHTML=L||'<p class="hint">Aún no has añadido productos.</p>';
 $$('#b-list [data-m]').forEach(function(b){b.onclick=function(){dec(b.dataset.m)}});$$('#b-list [data-p]').forEach(function(b){b.onclick=function(){inc(b.dataset.p)}});
 $$('#bp .pi').forEach(function(el){var k=el.dataset.k,q=sel[k]||0,p=D.products[k];$('.q',el).textContent=q;$('[data-m]',el).disabled=q==0;$('[data-p]',el).disabled=(c.net+p.g/1000)>target+.0001});
 var mb=$('#minibar');mb.classList.toggle('on',c.net>0);$('#mb-t').textContent=kgf(c.net)+' / '+target+' kg'+(PEND?'':' · '+eur(c.price));$('#b-send').disabled=c.net<=0}
function inc(k){var p=D.products[k],c=calc();if(c.net+p.g/1000>target+.0001){toast('Superarías los '+target+' kg del pack');return}sel[k]=(sel[k]||0)+1;renderB()}
function dec(k){if(sel[k]){sel[k]--;if(!sel[k])delete sel[k]}renderB()}
$$('#bp .pi').forEach(function(el){$('[data-p]',el).onclick=function(){inc(el.dataset.k)};$('[data-m]',el).onclick=function(){dec(el.dataset.k)}});
$$('#tgt button').forEach(function(b){b.onclick=function(){var t=+b.dataset.t,c=calc();if(c.net>t+.0001){toast('Tu cesta ya pesa más de '+t+' kg. Quita productos primero.');return}target=t;$$('#tgt button').forEach(function(x){x.classList.toggle('on',x===b)});renderB()}});
$$('#gchips button').forEach(function(b){b.onclick=function(){grp=b.dataset.g;$$('#gchips button').forEach(function(x){x.classList.toggle('on',x===b)});$$('#bp .pi').forEach(function(el){el.style.display=(grp=='Todos'||D.products[el.dataset.k].grp==grp)?'':'none'})}});
$('#b-clear').onclick=function(){sel={};renderB()};$('#mb-go').onclick=function(){$('#bsum').scrollIntoView({behavior:reduce?'auto':'smooth'})};
if(window.VT_sexAuto)VT_sexAuto($('#b-name'),$('#b-sex'),$('#b-sexw'));
$('#b-send').onclick=function(){var btn=this,c=calc();if(c.net<=0)return;var bn=$('#b-name').value.trim(),bx=$('#b-sex').value||(window.VT_sexOf?VT_sexOf(bn):'');
 $('#b-name').classList.toggle('bad',!bn);if(!bn){toast('Escribe tu nombre');$('#b-name').focus();return}
 if(!bx){$('#b-sexw').hidden=false;$('#b-sex').classList.add('bad');toast('Indica el tratamiento (Señora o Señor)');$('#b-sex').focus();return}$('#b-sex').classList.remove('bad');
 if(window.VT_client)VT_client({name:bn,sex:bx,dir:'es-ve'});btn.disabled=true;btn.dataset.busy='1';setTimeout(function(){
 var TR=window.VT_TRAT||{},L=['*Pack personalizado ('+target+' kg)*','Envío: De España a Venezuela','Cliente: '+bn+' ('+(TR[bx]||'')+')'];Object.keys(sel).forEach(function(k){L.push(sel[k]+' x '+D.products[k].n+' ('+D.products[k].g*sel[k]+' g)')});
 L.push('Peso neto: '+kgf(c.net),'Peso embalado: '+kgf(c.gross),'Peso a cobrar (volumétrico incl.): '+c.bill+' kg',(PEND?'Precio: pendiente de confirmar':'Precio orientativo: '+eur(c.price)+' (IVA no incl.)'),'Quiero confirmar disponibilidad y precio final.');
 $('#b-wa').innerHTML=window.VT_waBtn?window.VT_waBtn(L.join('\n'),'es-ve',bx,{label:'Enviar mi cesta por WhatsApp'}):'';btn.disabled=false;delete btn.dataset.busy;toast('Tu selección está lista para enviar')},450)};
if(PEND){$$('#bp .pp-p').forEach(function(e){e.textContent=PT})}
renderB();
/* ---- barra inferior móvil ---- */
var bn=$('#bnav');if(bn){var sc=$$('section[id],#inicio');window.addEventListener('scroll',function(){var y=window.scrollY+200,cur='inicio';sc.forEach(function(s){if(s.offsetTop<=y)cur=s.id});$$('#bnav [data-s]').forEach(function(a){a.classList.toggle('cur',a.dataset.s==cur)})},{passive:true});$('#bn-cart').onclick=function(){$('#b-cart').click()}}
document.getElementById('tf').onsubmit=function(e){e.preventDefault();var n=document.getElementById('tn').value.trim();if(!n){toast('Escribe tu número de pedido');document.getElementById('tn').focus();return}
 if(window.VT_openWA)VT_openWA({msg:'Hola, quiero consultar el seguimiento de mi pedido: '+n,ask:false})};
/* ---- «Escríbenos por WhatsApp»: el nombre y el tipo de envío deciden a quién llega ---- */
(function(){var ov=$('#ov-wa');if(!ov)return;var dirW=$('#wa-dirw'),dirS=$('#wa-dir'),nm=$('#wa-name'),sx=$('#wa-sex'),sxW=$('#wa-sexw'),msgW=$('#wa-msgw'),msg=$('#wa-msg'),go=$('#wa-go'),to=$('#wa-to'),cur={msg:'',dir:null};
 if(window.VT_sexAuto)VT_sexAuto(nm,sx,sxW);
 function upd(){var d=cur.dir||dirS.value,n=nm.value.trim(),s=sx.value||(window.VT_sexOf?VT_sexOf(n):''),ok=n.length>=2&&(d==='ve-es'||!!s);
  go.classList.toggle('off',!ok);go.setAttribute('aria-disabled',ok?'false':'true');
  if(!ok){go.href='#';to.textContent=n.length<2?'Escribe tu nombre para continuar':'Indica el tratamiento para continuar';return}
  var p=VT_route(d,s),TR=window.VT_TRAT||{},L=[cur.msg,'Soy '+n+(s?' ('+TR[s]+')':'')+'.','Envío: '+(d==='ve-es'?'De Venezuela a España':'De España a Venezuela')],x=msg.value.trim();if(x)L.push(x);
  go.href='https://wa.me/'+String(p.wa||'').replace(/\D/g,'')+'?text='+encodeURIComponent(L.join('\n'));to.textContent='Te atiende '+(p.name||'')}
 [dirS,nm,sx,msg].forEach(function(el){el.addEventListener('input',upd);el.addEventListener('change',upd)});
 go.addEventListener('click',function(e){if(go.classList.contains('off')){e.preventDefault();(nm.value.trim().length<2?nm:sx).focus();return}var n=nm.value.trim();if(window.VT_client)VT_client({name:n,sex:sx.value||VT_sexOf(n),dir:cur.dir||dirS.value})});
 $('#f-wa').addEventListener('submit',function(e){e.preventDefault()});
 window.VT_openWA=function(o){o=o||{};cur={msg:o.msg||'Hola, quiero información sobre Volver a Ti · Orígenes.',dir:o.dir||null};dirW.hidden=!!o.dir;msgW.hidden=o.ask===false;msg.value='';
  if(!o.dir){var c=window.VT_client?VT_client():{};if(c.dir)dirS.value=c.dir}ov.classList.add('on');upd();setTimeout(function(){if(!nm.value)nm.focus()},80)};
 $$('[data-wa-open]').forEach(function(b){b.addEventListener('click',function(){VT_openWA({})})});
})();
/* ---- colaboraciones y presupuestos de eventos: preparan el mensaje para el equipo ---- */
function vform(id,build){var f=document.getElementById(id);if(!f)return;var out=f.querySelector('.fwa');
 f.addEventListener('submit',function(e){e.preventDefault();var bad=null;$$('[required]',f).forEach(function(i){var v=String(i.value||'').trim();i.classList.toggle('bad',!v);if(!v&&!bad)bad=i});
  if(bad){bad.focus();toast('Completa los campos marcados');return}
  var g=function(n){var el=f.elements[n];return el?String(el.value||'').trim():''};
  var dir=g('pais')==='Venezuela'?'ve-es':'es-ve',sx=g('sex')||(window.VT_sexOf?VT_sexOf(g('per')||g('nom')):'');if(window.VT_client)VT_client({sex:sx});
  out.innerHTML=window.VT_waBtn?window.VT_waBtn(build(g),dir,sx,{label:'Enviar por WhatsApp'}):'';
  out.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'})})}
if(window.VT_sexAuto){VT_sexAuto(document.getElementById('cf-per'),document.getElementById('cf-sex'),document.getElementById('cf-sexw'));VT_sexAuto(document.getElementById('ef-nom'),document.getElementById('ef-sex'),document.getElementById('ef-sexw'))}
var trat=function(x){return x&&x!=='x'?' ('+(window.VT_TRAT||{})[x]+')':''};
vform('cf',function(g){var L=['Hola, quiero colaborar con Volver a Ti · Orígenes.','Empresa o marca: '+g('emp'),'Contacto: '+g('per')+trat(g('sex')),'Teléfono: '+g('tel')];if(g('mail'))L.push('Email: '+g('mail'));
 L.push('País: '+g('pais'),'Producto: '+g('prod'),'Cesta en la que encaja: '+g('cesta'),'Tipo de colaboración: '+g('tipo'));if(g('cond'))L.push('Condiciones: '+g('cond'));return L.join('\n')});
vform('ef',function(g){var L=['Hola, quiero un presupuesto de cestas para: '+g('tipo'),'País del evento: '+g('pais'),'Nombre: '+g('nom')+trat(g('sex')),'Teléfono: '+g('tel')];if(g('fecha'))L.push('Fecha aproximada: '+g('fecha'));if(g('num'))L.push('Número de cestas: '+g('num'));
 if(g('lugar'))L.push('Lugar de entrega: '+g('lugar'));if(g('ppto'))L.push('Presupuesto orientativo por cesta: '+g('ppto'));if(g('det'))L.push('Detalles: '+g('det'));return L.join('\n')});
})();
