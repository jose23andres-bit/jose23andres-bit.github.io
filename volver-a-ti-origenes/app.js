
(function(){
var C=window.VT_CONFIG||{},PEND=!!(window.VT_DATA&&window.VT_DATA.pending)&&!C.PRICES_CONFIRMED,sb=null,user=null,profile=null,cart={};
var $=function(s){return document.querySelector(s)},$$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var eur=function(n){return Number(n).toFixed(2).replace('.',',')+' €'};
try{cart=JSON.parse(localStorage.getItem('vt-cart')||'{}')}catch(e){cart={}}
var cat={};$$('.card').forEach(function(c){var b=c.querySelector('.add');if(b)cat[b.dataset.code]={name:b.dataset.name,price:+b.dataset.price,kg:+b.dataset.kg,gross:+b.dataset.gross}});
function toast(t){var e=$('#toast');e.textContent=t;e.classList.add('on');setTimeout(function(){e.classList.remove('on')},2400)}
function open(id){$$('.ov').forEach(function(o){o.classList.remove('on')});$(id).classList.add('on')}
function closeAll(){$$('.ov').forEach(function(o){o.classList.remove('on')})}
$$('[data-close]').forEach(function(b){b.onclick=closeAll});$$('.ov').forEach(function(o){o.addEventListener('click',function(e){if(e.target===o)closeAll()})});
function save(){try{localStorage.setItem('vt-cart',JSON.stringify(cart))}catch(e){}var n=Object.keys(cart).reduce(function(a,k){return a+cart[k]},0),e=$('#cart-n');e.textContent=n;e.setAttribute('data-n',n)}
function totals(){var t=0,n=0,g=0,k;for(k in cart){if(!cat[k])continue;t+=cat[k].price*cart[k];n+=cat[k].kg*cart[k];g+=cat[k].gross*cart[k]}return{t:t,n:n,g:g}}
function renderCart(){var k,h='',keys=Object.keys(cart).filter(function(x){return cat[x]});
if(!keys.length){$('#cart-body').innerHTML='<p>Tu selección está vacía. Elige una cesta del catálogo.</p>';$('#cart-foot').style.display='none';return}
$('#cart-foot').style.display='block';
keys.forEach(function(k){h+='<div class="ci"><div><b>'+esc(cat[k].name)+'</b><small>'+cat[k].kg+' kg · '+(PEND?'precio pendiente':eur(cat[k].price))+'</small></div><div class="q"><button data-m="'+esc(k)+'">−</button><b>'+cart[k]+'</b><button data-p="'+esc(k)+'">+</button></div><button data-d="'+esc(k)+'" aria-label="Quitar">×</button></div>'});
$('#cart-body').innerHTML=h;var T=totals();$('#c-w').textContent=T.n.toFixed(1)+' kg / '+T.g.toFixed(1)+' kg';$('#c-t').textContent=PEND?'Pendiente':eur(T.t);
$$('#cart-body [data-m]').forEach(function(b){b.onclick=function(){var k=b.dataset.m;cart[k]--;if(cart[k]<1)delete cart[k];save();renderCart()}});
$$('#cart-body [data-p]').forEach(function(b){b.onclick=function(){var k=b.dataset.p;if(cart[k]<20)cart[k]++;save();renderCart()}});
$$('#cart-body [data-d]').forEach(function(b){b.onclick=function(){delete cart[b.dataset.d];save();renderCart()}})}
function bindAdd(b){b.onclick=function(){var k=b.dataset.code;cart[k]=Math.min(20,(cart[k]||0)+1);save();toast('Añadido a tu selección: '+b.dataset.name)}}
$$('.add').forEach(bindAdd);
/* packs que publica el equipo desde el CRM (Venezuela y nuevos): entran en el carrito igual que los de la página */
window.VT_cartAdd=function(b){if(!b||!b.dataset.code)return;cat[b.dataset.code]={name:b.dataset.name,price:+b.dataset.price||0,kg:+b.dataset.kg||0,gross:+b.dataset.gross||0};bindAdd(b)};
$('#b-cart').onclick=function(){renderCart();open('#ov-cart')};
// ---- Supabase ----
var ON=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY&&window.supabase);
if(ON){sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);window.VT_SB=sb}else{$('#auth-on').style.display='none';$('#auth-off').style.display='block'}
// ---- Perfil: foto, nombre y teléfono (vt-avatar.js) y acceso al CRM para el equipo ----
var AV=window.VT_Avatar,ACC_ICON=$('#b-acc').innerHTML;
var isStaff=function(p){return !!(p&&p.active!==false&&(p.is_admin||(p.role&&p.role!=='customer')))};
function paintAccBtn(){var b=$('#b-acc');if(!b)return;
 if(user&&profile&&AV){b.innerHTML=AV.html(profile,44)+'<span style="display:none">Mi cuenta</span>';b.classList.add('has-av')}else if(AV){b.innerHTML=AV.icon(44)+'<span style="display:none">Entrar</span>';b.classList.add('has-av')}else{b.innerHTML=ACC_ICON;b.classList.remove('has-av')}
 b.setAttribute('aria-label',user?'Mi cuenta'+(profile&&profile.full_name?' de '+profile.full_name:''):'Entrar');
 var c=$('#b-crm');if(user&&isStaff(profile)){if(!c){c=document.createElement('a');c.id='b-crm';c.className='crm-b';c.href='crm/#/panel';c.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/></svg>CRM';c.title='Abrir el CRM del equipo';b.parentNode.insertBefore(c,b)}}else if(c)c.remove()}
var PF=!!$('#f-pf');// la tarjeta de perfil puede faltar si el navegador guarda una versión antigua de la página
function paintProfile(){if(!user)return;var p=profile||{email:user.email};if(!PF){var w=$('#acc-who');if(w)w.textContent=(p.full_name?p.full_name+' · ':'')+(user.email||'');return}
 $('#pf-img').innerHTML=AV?AV.html(p,96):'';$('#pf-name').textContent=p.full_name||'Mi cuenta';$('#acc-who').textContent=user.email||'';
 $('#pf-rm').hidden=!(p.avatar_url);$('#pf-ch').textContent=p.avatar_url?'Cambiar foto':'Añadir foto';
 var f=$('#f-pf');f.full_name.value=p.full_name||'';f.phone.value=p.phone||'';$('#pf-go').disabled=true;$('#pf-err').textContent='';
 var A=$('#acc-crm');if(isStaff(p)){A.hidden=false;A.innerHTML='<div><b>CRM del equipo</b><small>Tu sesión ya está iniciada: entras directamente a pedidos, clientes y avisos.</small></div><a href="crm/#/panel">Abrir el CRM</a>'}else{A.hidden=true;A.innerHTML=''}}
function setProfile(p){if(p)profile=Object.assign({},profile||{},p);paintAccBtn();if($('#ov-acc').classList.contains('on'))paintProfile();
 if(profile&&profile.full_name&&$('#co-buyer')&&!$('#co-buyer').value){$('#co-buyer').value=profile.full_name;$('#co-buyer').dispatchEvent(new Event('input'))}}
function setUser(u){var same=u&&user&&u.id===user.id;user=u;if(!same)profile=null;paintAccBtn();
 if(u&&sb&&!same)sb.from('profiles').select('*').eq('id',u.id).single().then(function(r){if(user&&user.id===u.id)setProfile(r.data||{email:u.email})})}
paintAccBtn();
function pfBusy(on){if(!PF)return;$('#pf-av').classList.toggle('busy',!!on);$('#pf-ch').disabled=!!on;$('#pf-rm').disabled=!!on}
function pfErr(e){var m=AV?AV.friendly(e):String(e&&e.message||e);$('#pf-err').style.color='';$('#pf-err').textContent=m;toast(m)}
function changePhoto(file){if(!ON||!user||!AV)return;pfBusy(true);$('#pf-err').textContent='';
 AV.change(sb,user.id,file).then(function(p){pfBusy(false);if(p){setProfile(p);toast('Foto de perfil actualizada')}},function(e){pfBusy(false);pfErr(e)})}
if(PF){$('#pf-av').onclick=function(){changePhoto()};$('#pf-ch').onclick=function(){changePhoto()};
if(AV)AV.bindDrop($('#pf-av'),function(f){changePhoto(f)});
$('#pf-rm').onclick=function(){if(!user||!confirm('¿Quitar tu foto de perfil?'))return;pfBusy(true);
 AV.clear(sb,user.id).then(function(p){pfBusy(false);setProfile(Object.assign({avatar_url:null},p));toast('Foto quitada')},function(e){pfBusy(false);pfErr(e)})};
$('#f-pf').addEventListener('input',function(){$('#pf-go').disabled=false;$('#pf-err').textContent=''});
$('#f-pf').onsubmit=function(e){e.preventDefault();if(!user)return;var f=e.target,btn=$('#pf-go'),fn=f.full_name.value.trim(),ph=f.phone.value.trim();
 if(ph&&!/^\+?[0-9][0-9 ().-]{5,24}$/.test(ph)){$('#pf-err').textContent='Escribe el teléfono con prefijo, por ejemplo +34 600 000 000.';return}
 btn.disabled=true;btn.textContent='Guardando…';
 var done=function(p){btn.textContent='Guardar cambios';setProfile(p);toast('Perfil guardado')},fail=function(x){btn.disabled=false;btn.textContent='Guardar cambios';pfErr(x)};
 // Sin 005_perfil_fotos.sql, los clientes aún pueden guardar su nombre y teléfono directamente.
 AV.save(sb,{full_name:fn,phone:ph}).then(done,function(x){if(/vt_update_my_profile|PGRST202|Could not find/i.test(String(x&&x.message))&&!isStaff(profile))
  sb.from('profiles').update({full_name:fn||null,phone:ph||null}).eq('id',user.id).select().single().then(function(r){if(r.error)fail(r.error);else done(r.data)});else fail(x)})}}
if(ON){sb.auth.getSession().then(function(r){setUser(r.data.session&&r.data.session.user)});sb.auth.onAuthStateChange(function(_e,s){setUser(s&&s.user)})}
var mode='in';$$('[data-tab]').forEach(function(b){b.onclick=function(){mode=b.dataset.tab;$$('[data-tab]').forEach(function(x){x.classList.toggle('on',x===b)});$('#up-f').style.display=mode=='up'?'block':'none';$('#auth-go').textContent=mode=='up'?'Crear cuenta':'Entrar';$('#auth-err').textContent=''}});
$('#f-auth').onsubmit=function(e){e.preventDefault();if(!ON)return;var f=new FormData(e.target),em=f.get('email'),pw=f.get('pass'),er=$('#auth-err');er.textContent='';
 var p=mode=='up'?sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:location.href.split('#')[0],data:{full_name:f.get('name')||'',phone:f.get('phone')||'',marketing:!!f.get('mkt')}}}):sb.auth.signInWithPassword({email:em,password:pw});
 p.then(function(r){if(r.error){var m=String(r.error.message||'');er.textContent=/Invalid login credentials/i.test(m)?'Correo o contraseña incorrectos.':/Email not confirmed/i.test(m)?'Confirma tu correo antes de entrar (revisa tu bandeja de entrada).':/already registered/i.test(m)?'Ese correo ya tiene cuenta. Entra o recupera la contraseña.':/rate limit|429/i.test(m)?'Demasiados intentos. Espera unos minutos.':/Password should|weak/i.test(m)?'La contraseña debe tener al menos 8 caracteres.':m;return}
  if(mode=='up'&&!r.data.session){er.style.color='#2a6b2a';er.textContent='Cuenta creada. Revisa tu correo para confirmarla y luego entra.';return}
  closeAll();toast('Sesión iniciada');if(pending){pending=false;startCheckout()}})};
$('#forgot').onclick=function(){if(!ON)return;var em=$('#f-auth [name=email]').value;if(!em){$('#auth-err').textContent='Escribe tu correo arriba.';return}
 sb.auth.resetPasswordForEmail(em,{redirectTo:location.href.split('#')[0]}).then(function(r){$('#auth-err').style.color=r.error?'#b00020':'#2a6b2a';$('#auth-err').textContent=r.error?r.error.message:'Te hemos enviado un correo para restablecer la contraseña.'})};
$('#b-acc').onclick=function(){if(!ON||!user){open('#ov-auth');return}showAccount()};
$('#logout').onclick=function(){sb.auth.signOut().then(function(){closeAll();toast('Sesión cerrada')})};
var ST={recibido:'Recibido',pagado:'Pagado',preparando:'Preparando',enviado:'Enviado',en_transito:'En tránsito',entregado:'Entregado',cancelado:'Cancelado'};
function ordHtml(o,adm){var it=(o.order_items||[]).map(function(i){return esc(i.qty)+'× '+esc(i.lot_name)}).join(', ');
 var s=adm?'<select data-os="'+esc(o.id)+'">'+Object.keys(ST).map(function(k){return '<option value="'+k+'"'+(k==o.status?' selected':'')+'>'+ST[k]+'</option>'}).join('')+'</select>':'<span class="st-b">'+esc(ST[o.status]||o.status)+'</span>';
 return '<div class="ord"><div class="h"><b>'+esc(o.number)+'</b>'+s+'</div><div class="sm">'+new Date(o.created_at).toLocaleDateString('es-ES')+' · '+eur(o.total)+' · '+Number(o.kg_net).toFixed(1)+' kg</div><div class="sm">'+it+'</div><div class="sm">Para: '+esc(o.recipient_name)+(adm?' · '+esc(o.recipient_phone)+' · '+esc(o.address)+' '+esc(o.city||'')+' '+esc(o.state||''):'')+'</div></div>'}
// La gestión de pedidos del equipo vive en el CRM (crm/): aquí cada persona ve su perfil y sus propios pedidos.
function showAccount(){open('#ov-acc');paintProfile();$('#acc-orders').innerHTML='<p class="sm">Cargando…</p>';
 sb.from('profiles').select('*').eq('id',user.id).single().then(function(r){if(r.data)setProfile(r.data)});
 sb.from('orders').select('*,order_items(*)').eq('user_id',user.id).order('created_at',{ascending:false}).then(function(r){$('#acc-orders').innerHTML=(r.data&&r.data.length)?r.data.map(function(o){return ordHtml(o,false)}).join(''):'<p class="sm">Todavía no tienes pedidos.</p>'})}
// ---- Checkout ----
var pending=false;
function startCheckout(){closeAll();open('#ov-co')}  // sin cuenta: la cuenta es opcional (create_order admite pedidos de invitado)
$('#to-checkout').onclick=startCheckout;
function coDir(){var d=$('#co-dir'),ve=d&&d.value==='ve-es';if(!d)return;$('#co-h').textContent=ve?'Entrega en España':'Entrega en Venezuela';$('#co-ced').style.display=ve?'none':'';$('#co-st').textContent=ve?'Provincia':'Estado'}
function coFill(){var c=window.VT_client?VT_client():{};if($('#co-buyer')&&c.name)$('#co-buyer').value=c.name;var cc=$('#co-contact');if(cc&&!cc.value){cc.value=c.phone||(profile&&profile.phone)||c.email||(user&&user.email)||'';try{cc.dispatchEvent(new Event('input'))}catch(e){}}if($('#co-sex')&&c.sex)$('#co-sex').value=c.sex;if($('#co-dir')&&c.dir)$('#co-dir').value=c.dir;coDir()}
if($('#co-dir')){$('#co-dir').onchange=coDir;coFill();if(window.VT_sexAuto)VT_sexAuto($('#co-buyer'),$('#co-sex'),$('#co-sexw'))}
function waLinks(num,T,rec,oid){var dir=rec.dir==='ve-es'?'ve-es':'es-ve',TR=window.VT_TRAT||{};var L=['*Nuevo pedido '+num+'*','Envío: '+(dir==='ve-es'?'De Venezuela a España':'De España a Venezuela'),'Cliente: '+(rec.buyer||'')+(rec.sex?' ('+(TR[rec.sex]||'')+')':'')];Object.keys(cart).forEach(function(k){if(cat[k])L.push(cart[k]+' x '+cat[k].name+' ('+cat[k].kg+' kg)')});
 L.push(PEND?'Precio: pendiente de confirmar':'Total: '+eur(T.t)+' (IVA no incl.)','Peso neto/embalado: '+T.n.toFixed(1)+'/'+T.g.toFixed(1)+' kg','Destinatario: '+rec.name+' · '+rec.phone,'Dirección: '+rec.address+' '+(rec.city||'')+' '+(rec.state||''));
 if(rec.email)L.push('Correo: '+rec.email);else if(user)L.push('Cliente: '+user.email);if(rec.terms_version)L.push('Condiciones aceptadas: versión '+rec.terms_version);if(oid)L.push('Ficha y copia firmada en PDF (para el equipo): '+location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/,'')+'crm/#/pedidos/'+oid);if(rec.message)L.push('Tarjeta: '+rec.message);
 if(window.VT_waBtn)return window.VT_waBtn(L.join('\n'),dir,rec.sex,{label:'Enviar pedido por WhatsApp'});var m=encodeURIComponent(L.join('\n'));return (C.ORDER_PHONES||[]).map(function(p,i){return '<a class="wab'+(i?' alt':'')+'" target="_blank" rel="noopener" href="https://wa.me/'+p.wa+'?text='+m+'">Enviar por WhatsApp a '+esc(p.label)+'</a>'}).join('')}
$('#f-co').onsubmit=function(e){e.preventDefault();var f=new FormData(e.target),rec={name:f.get('name'),phone:f.get('phone'),cedula:f.get('dir')==='ve-es'?'':f.get('cedula'),address:f.get('address'),state:f.get('state'),city:f.get('city'),reference:f.get('reference'),message:f.get('message'),buyer:String(f.get('buyer')||'').trim(),sex:f.get('sex'),dir:f.get('dir')},er=$('#co-err'),btn=$('#co-go');er.textContent='';
 if(!rec.buyer){er.textContent='Indica tu nombre.';return}if(!rec.sex)rec.sex=window.VT_sexGuess?VT_sexGuess(rec.buyer,f.get('contact')):(window.VT_sexOf?VT_sexOf(rec.buyer):'');  // el tratamiento es opcional: si no se sabe, el pedido sigue igual
 var cc=$('#co-contact'),ct=window.VT_contact?VT_contact(f.get('contact')):{};if(ct.bad){er.textContent='Escribe un WhatsApp o un correo válido, o déjalo en blanco (es opcional).';if(cc)cc.focus();return}
 rec.buyer_phone=ct.phone||'';rec.email=ct.email||(user&&user.email?String(user.email).toLowerCase():'');
 rec.marketing=!!f.get('mkt');rec.market=document.documentElement.getAttribute('data-mk')||'';
 var tc=$('#co-terms');if(tc){tc.closest('.terms').classList.toggle('bad',!tc.checked);if(!tc.checked){er.textContent='Para enviar el pedido tienes que aceptar las condiciones del pedido y del envío.';tc.focus();return}rec.terms_version=(window.VT_COND&&VT_COND.version)||'C1-2026-12';rec.terms_accepted=true}
 if(window.VT_client)VT_client({name:rec.buyer,sex:rec.sex,dir:rec.dir,email:rec.email,phone:rec.buyer_phone});
 var items=Object.keys(cart).filter(function(k){return cat[k]}).map(function(k){return{code:k,qty:cart[k]}});if(!items.length){er.textContent='El pedido está vacío.';return}
 btn.disabled=true;btn.textContent='Enviando…';var T=totals();
 var lines=Object.keys(cart).filter(function(k){return cat[k]}).map(function(k){return cart[k]+' × '+cat[k].name+' ('+cat[k].kg+' kg)'});
 function pdfData(num,tot,at){return{ref:num,tipo:'Pedido de la web',fecha:at||new Date().toISOString(),firma:rec.buyer,email:rec.email,telefono:rec.buyer_phone,envio:rec.dir==='ve-es'?'De Venezuela a España':'De España a Venezuela',
  destinatario:{nombre:rec.name,telefono:rec.phone,documento:rec.cedula,direccion:rec.address,ciudad:rec.city,estado:rec.state,referencia:rec.reference},contenido:lines,
  pesos:{neto:T.n.toFixed(2).replace('.',',')+' kg',embalado:T.g.toFixed(2).replace('.',',')+' kg'},precio:PEND||tot==null?'Pendiente de confirmar (te lo confirmamos antes de pagar)':eur(tot)+' (IVA no incluido)',version:rec.terms_version,logo:'img/marca/logo-corazon-256.png'}}
 function pdfBtn(num,tot,at,oid){if(!window.VT_COND||!rec.terms_version)return;var b=document.createElement('button');b.type='button';b.className='pdf-b';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>Descargar mi copia firmada (PDF)';
  var n=document.createElement('p');n.className='pdf-n';n.textContent=oid?'El equipo recibe la copia firmada con el enlace de tu WhatsApp. Esta es la tuya.':'Guárdala: es tu copia del pedido y de las condiciones que has aceptado.';
  b.onclick=function(){b.disabled=true;VT_COND.descargar(pdfData(num,tot,at)).catch(function(){toast('No se pudo crear el PDF. Inténtalo de nuevo.')}).then(function(){b.disabled=false})};var d=$('#done-body');d.appendChild(b);d.appendChild(n)}
 function done(num,tot,at,oid){var T2={t:tot,n:T.n,g:T.g};$('#done-body').innerHTML='<p>Tu número de pedido es <b>'+esc(num)+'</b>. '+(PEND?'El precio final te lo confirmamos por WhatsApp antes de pagar.':'Total: <b>'+eur(tot)+'</b> (IVA no incl.).')+'</p><p class="sm">Para que lo recibamos al instante, envíanos el resumen por WhatsApp. Te confirmaremos el pago y el envío.</p>'+waLinks(num,T2,rec,oid);pdfBtn(num,tot,at,oid);cart={};save();open('#ov-done');btn.disabled=false;btn.textContent='Enviar solicitud';e.target.reset();var tb=$('#co-terms');if(tb)tb.closest('.terms').classList.remove('bad');coFill()}
 if(!ON){done('VT-'+Date.now().toString(36).toUpperCase(),T.t);return}
 // Con base de datos: se registra el pedido. Si la red falla o tarda, el pedido sigue por WhatsApp (nunca se pierde).
 var fin=false,to=setTimeout(local,12000);function local(){if(fin)return;fin=true;done('VT-'+Date.now().toString(36).toUpperCase(),T.t)}
 sb.rpc('create_order',{p_items:items,p_recipient:rec}).then(function(r){if(fin)return;clearTimeout(to);
  if(r.error){var m=String(r.error.message||'');if(/^(DATOS_DESTINATARIO|DATOS_NO_VALIDOS|NO_DISPONIBLE|PEDIDO_NO_VALIDO|CONDICIONES_NO_ACEPTADAS|CORREO_NO_VALIDO)\b/.test(m)){fin=true;m=m.replace(/^[A-Z_]+:\s*/,'');er.textContent=m.charAt(0).toUpperCase()+m.slice(1);btn.disabled=false;btn.textContent='Enviar solicitud';return}local();return}
  fin=true;done(r.data.number,r.data.total,r.data.terms_accepted_at,r.data.id)},function(){clearTimeout(to);local()})};
save();
})();
