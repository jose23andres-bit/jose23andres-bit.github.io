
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
function save(){try{localStorage.setItem('vt-cart',JSON.stringify(cart))}catch(e){}$('#cart-n').textContent=Object.keys(cart).reduce(function(a,k){return a+cart[k]},0)}
function totals(){var t=0,n=0,g=0,k;for(k in cart){if(!cat[k])continue;t+=cat[k].price*cart[k];n+=cat[k].kg*cart[k];g+=cat[k].gross*cart[k]}return{t:t,n:n,g:g}}
function renderCart(){var k,h='',keys=Object.keys(cart).filter(function(x){return cat[x]});
if(!keys.length){$('#cart-body').innerHTML='<p>Tu selección está vacía. Elige una cesta del catálogo.</p>';$('#cart-foot').style.display='none';return}
$('#cart-foot').style.display='block';
keys.forEach(function(k){h+='<div class="ci"><div><b>'+esc(cat[k].name)+'</b><small>'+cat[k].kg+' kg · '+(PEND?'precio pendiente':eur(cat[k].price))+'</small></div><div class="q"><button data-m="'+esc(k)+'">−</button><b>'+cart[k]+'</b><button data-p="'+esc(k)+'">+</button></div><button data-d="'+esc(k)+'" aria-label="Quitar">×</button></div>'});
$('#cart-body').innerHTML=h;var T=totals();$('#c-w').textContent=T.n.toFixed(1)+' kg / '+T.g.toFixed(1)+' kg';$('#c-t').textContent=PEND?'Pendiente':eur(T.t);
$$('#cart-body [data-m]').forEach(function(b){b.onclick=function(){var k=b.dataset.m;cart[k]--;if(cart[k]<1)delete cart[k];save();renderCart()}});
$$('#cart-body [data-p]').forEach(function(b){b.onclick=function(){var k=b.dataset.p;if(cart[k]<20)cart[k]++;save();renderCart()}});
$$('#cart-body [data-d]').forEach(function(b){b.onclick=function(){delete cart[b.dataset.d];save();renderCart()}})}
$$('.add').forEach(function(b){b.onclick=function(){var k=b.dataset.code;cart[k]=Math.min(20,(cart[k]||0)+1);save();toast('Añadido a tu selección: '+b.dataset.name)}});
$('#b-cart').onclick=function(){renderCart();open('#ov-cart')};
// ---- Supabase ----
var ON=!!(C.SUPABASE_URL&&C.SUPABASE_ANON_KEY&&window.supabase);
if(ON){sb=window.supabase.createClient(C.SUPABASE_URL,C.SUPABASE_ANON_KEY);window.VT_SB=sb}else{$('#auth-on').style.display='none';$('#auth-off').style.display='block'}
function setUser(u){user=u;profile=null;$('#b-acc span').textContent=u?'Mi cuenta':'Entrar';
 if(u&&sb)sb.from('profiles').select('*').eq('id',u.id).single().then(function(r){profile=r.data})}
if(ON){sb.auth.getSession().then(function(r){setUser(r.data.session&&r.data.session.user)});sb.auth.onAuthStateChange(function(_e,s){setUser(s&&s.user)})}
var mode='in';$$('[data-tab]').forEach(function(b){b.onclick=function(){mode=b.dataset.tab;$$('[data-tab]').forEach(function(x){x.classList.toggle('on',x===b)});$('#up-f').style.display=mode=='up'?'block':'none';$('#auth-go').textContent=mode=='up'?'Crear cuenta':'Entrar';$('#auth-err').textContent=''}});
$('#f-auth').onsubmit=function(e){e.preventDefault();if(!ON)return;var f=new FormData(e.target),em=f.get('email'),pw=f.get('pass'),er=$('#auth-err');er.textContent='';
 var p=mode=='up'?sb.auth.signUp({email:em,password:pw,options:{emailRedirectTo:location.href.split('#')[0],data:{full_name:f.get('name')||'',phone:f.get('phone')||''}}}):sb.auth.signInWithPassword({email:em,password:pw});
 p.then(function(r){if(r.error){er.textContent=r.error.message;return}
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
function showAccount(){open('#ov-acc');$('#acc-who').textContent=(profile&&profile.full_name?profile.full_name+' · ':'')+user.email;
 sb.from('orders').select('*,order_items(*)').eq('user_id',user.id).order('created_at',{ascending:false}).then(function(r){$('#acc-orders').innerHTML=(r.data&&r.data.length)?r.data.map(function(o){return ordHtml(o,false)}).join(''):'<p class="sm">Todavía no tienes pedidos.</p>'});
 var A=$('#acc-admin');A.style.display='none';
 sb.from('profiles').select('is_admin').eq('id',user.id).single().then(function(p){if(!p.data||!p.data.is_admin)return;A.style.display='block';A.innerHTML='<h3 style="font-size:20px">Panel de administración</h3><div id="adm-list">Cargando…</div>';
  sb.from('orders').select('*,order_items(*)').order('created_at',{ascending:false}).limit(100).then(function(r){$('#adm-list').innerHTML=(r.data||[]).map(function(o){return ordHtml(o,true)}).join('')||'<p class="sm">Sin pedidos.</p>';
   $$('#adm-list [data-os]').forEach(function(s){s.onchange=function(){sb.from('orders').update({status:s.value}).eq('id',s.dataset.os).then(function(x){toast(x.error?'Error: '+x.error.message:'Estado actualizado')})}})})})}
// ---- Checkout ----
var pending=false;
function startCheckout(){closeAll();open('#ov-co')}  // sin cuenta: la cuenta es opcional (create_order admite pedidos de invitado)
$('#to-checkout').onclick=startCheckout;
function coDir(){var d=$('#co-dir'),ve=d&&d.value==='ve-es';if(!d)return;$('#co-h').textContent=ve?'Entrega en España':'Entrega en Venezuela';$('#co-ced').style.display=ve?'none':'';$('#co-st').textContent=ve?'Provincia':'Estado'}
function coFill(){var c=window.VT_client?VT_client():{};if($('#co-buyer')&&c.name)$('#co-buyer').value=c.name;if($('#co-sex')&&c.sex)$('#co-sex').value=c.sex;if($('#co-dir')&&c.dir)$('#co-dir').value=c.dir;coDir()}
if($('#co-dir')){$('#co-dir').onchange=coDir;coFill();if(window.VT_sexAuto)VT_sexAuto($('#co-buyer'),$('#co-sex'),$('#co-sexw'))}
function waLinks(num,T,rec){var dir=rec.dir==='ve-es'?'ve-es':'es-ve',TR=window.VT_TRAT||{};var L=['*Nuevo pedido '+num+'*','Envío: '+(dir==='ve-es'?'De Venezuela a España':'De España a Venezuela'),'Cliente: '+(rec.buyer||'')+(rec.sex?' ('+(TR[rec.sex]||'')+')':'')];Object.keys(cart).forEach(function(k){if(cat[k])L.push(cart[k]+' x '+cat[k].name+' ('+cat[k].kg+' kg)')});
 L.push(PEND?'Precio: pendiente de confirmar':'Total: '+eur(T.t)+' (IVA no incl.)','Peso neto/embalado: '+T.n.toFixed(1)+'/'+T.g.toFixed(1)+' kg','Destinatario: '+rec.name+' · '+rec.phone,'Dirección: '+rec.address+' '+(rec.city||'')+' '+(rec.state||''));
 if(user)L.push('Cliente: '+user.email);if(rec.message)L.push('Tarjeta: '+rec.message);
 if(window.VT_waBtn)return window.VT_waBtn(L.join('\n'),dir,rec.sex,{label:'Enviar pedido por WhatsApp'});var m=encodeURIComponent(L.join('\n'));return (C.ORDER_PHONES||[]).map(function(p,i){return '<a class="wab'+(i?' alt':'')+'" target="_blank" rel="noopener" href="https://wa.me/'+p.wa+'?text='+m+'">Enviar por WhatsApp a '+esc(p.label)+'</a>'}).join('')}
$('#f-co').onsubmit=function(e){e.preventDefault();var f=new FormData(e.target),rec={name:f.get('name'),phone:f.get('phone'),cedula:f.get('dir')==='ve-es'?'':f.get('cedula'),address:f.get('address'),state:f.get('state'),city:f.get('city'),reference:f.get('reference'),message:f.get('message'),buyer:String(f.get('buyer')||'').trim(),sex:f.get('sex'),dir:f.get('dir')},er=$('#co-err'),btn=$('#co-go');er.textContent='';
 if(!rec.buyer){er.textContent='Indica tu nombre.';return}if(!rec.sex&&window.VT_sexOf)rec.sex=VT_sexOf(rec.buyer);if(!rec.sex){$('#co-sexw').hidden=false;er.textContent='Indica el tratamiento (Señora o Señor).';return}if(window.VT_client)VT_client({name:rec.buyer,sex:rec.sex,dir:rec.dir});
 var items=Object.keys(cart).filter(function(k){return cat[k]}).map(function(k){return{code:k,qty:cart[k]}});if(!items.length){er.textContent='El pedido está vacío.';return}
 btn.disabled=true;btn.textContent='Enviando…';var T=totals();
 function done(num,tot){var T2={t:tot,n:T.n,g:T.g};$('#done-body').innerHTML='<p>Tu número de pedido es <b>'+esc(num)+'</b>. '+(PEND?'El precio final te lo confirmamos por WhatsApp antes de pagar.':'Total: <b>'+eur(tot)+'</b> (IVA no incl.).')+'</p><p class="sm">Para que lo recibamos al instante, envíanos el resumen por WhatsApp. Te confirmaremos el pago y el envío.</p>'+waLinks(num,T2,rec);cart={};save();open('#ov-done');btn.disabled=false;btn.textContent='Enviar solicitud';e.target.reset();coFill()}
 if(!ON){done('VT-'+Date.now().toString(36).toUpperCase(),T.t);return}
 // Con base de datos: se registra el pedido. Si la red falla o tarda, el pedido sigue por WhatsApp (nunca se pierde).
 var fin=false,to=setTimeout(local,12000);function local(){if(fin)return;fin=true;done('VT-'+Date.now().toString(36).toUpperCase(),T.t)}
 sb.rpc('create_order',{p_items:items,p_recipient:rec}).then(function(r){if(fin)return;clearTimeout(to);
  if(r.error){var m=String(r.error.message||'');if(/^(DATOS_DESTINATARIO|DATOS_NO_VALIDOS|NO_DISPONIBLE|PEDIDO_NO_VALIDO)\b/.test(m)){fin=true;m=m.replace(/^[A-Z_]+:\s*/,'');er.textContent=m.charAt(0).toUpperCase()+m.slice(1);btn.disabled=false;btn.textContent='Enviar solicitud';return}local();return}
  fin=true;done(r.data.number,r.data.total)},function(){clearTimeout(to);local()})};
save();
})();
