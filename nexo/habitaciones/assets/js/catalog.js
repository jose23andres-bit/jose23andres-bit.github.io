(function(){
'use strict';
const $=id=>document.getElementById(id);
const db=()=>{try{return JSON.parse(localStorage.getItem('habinza_v2')||'{}')}catch(e){return {}}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n||0).toLocaleString('es-ES',{maximumFractionDigits:0})+' €';
function photoOf(r){let p=r.photos||r.images||r.photo||r.image||'';if(Array.isArray(p))p=p[0]||'';return typeof p==='string'?p:''}
function titleOf(r){return r.title||r.name||('Habitación en '+(r.zone||r.city||'España'))}
function allowed(r){return r.verified===true&&(r.status||'').toLowerCase()==='disponible'}
function render(){
 const data=db(), rooms=Array.isArray(data.rooms)?data.rooms:[];
 const city=($('cityFilter').value||'').trim().toLowerCase(),price=Number($('priceFilter').value||0),type=($('typeFilter').value||'').toLowerCase();
 const all=rooms.filter(allowed);
 const list=all.filter(r=>{
  const loc=((r.zone||'')+' '+(r.city||'')+' '+(r.location||'')).toLowerCase();
  const t=(r.type||r.roomType||'').toLowerCase();
  return (!city||loc.includes(city))&&(!price||Number(r.rent||r.price||0)<=price)&&(!type||t.includes(type));
 });
 $('resultCount').textContent=list.length+' '+(list.length===1?'resultado':'resultados');
 $('emptyState').hidden=all.length>0;$('noMatch').hidden=all.length===0||list.length>0;
 $('roomGrid').innerHTML=list.map((r,i)=>{
  const photo=photoOf(r),loc=[r.zone,r.city].filter(Boolean).join(', ')||'Ubicación por confirmar';
  const rent=Number(r.rent||r.price||0),typeLabel=r.type||r.roomType||'Habitación';
  const desc=r.description||r.details||'Consulta los detalles y condiciones con ROOMSEDITION.';
  return '<article class="room-card"><div class="room-photo">'+(photo?'<img loading="lazy" src="'+esc(photo)+'" alt="Fotografía de '+esc(titleOf(r))+'">':'<div class="room-photo-label">Fotografía pendiente de incorporar</div>')+'<span class="room-status">✓ Verificada</span></div><div class="room-info"><div class="room-location">'+esc(loc)+'</div><h3>'+esc(titleOf(r))+'</h3><div class="room-meta"><span>⌂ '+esc(typeLabel)+'</span>'+(r.availableFrom?'<span>◷ Desde '+esc(r.availableFrom)+'</span>':'')+(r.furnished?' <span>✓ Amueblada</span>':'')+'</div><div class="room-bottom"><div class="room-price">'+money(rent)+' <small>/ mes</small></div><button class="room-detail-btn" data-room="'+esc(r.id||i)+'">Ver detalles ↗</button></div></div></article>';
 }).join('');
}
function showDetail(id){
 const data=db(),r=(data.rooms||[]).find(x=>String(x.id)===String(id));if(!r)return;
 const photo=photoOf(r),loc=[r.zone,r.city].filter(Boolean).join(', ')||'Ubicación por confirmar';
 $('modalContent').innerHTML='<div class="catalog-eyebrow">ROOMSEDITION · HABITACIÓN VERIFICADA</div><h2 class="modal-room-title" id="modalTitle">'+esc(titleOf(r))+'</h2>'+(photo?'<img class="modal-room-image" src="'+esc(photo)+'" alt="Fotografía de la habitación">':'')+'<div class="modal-facts"><span>⌖ '+esc(loc)+'</span><span>⌂ '+esc(r.type||r.roomType||'Habitación')+'</span><span>€ '+money(r.rent||r.price||0)+' / mes</span></div><p class="modal-room-copy">'+esc(r.description||r.details||'Solicita información para conocer las características y condiciones completas de esta habitación.')+'</p><p class="modal-room-copy">La disponibilidad y las condiciones se confirman con el propietario antes de coordinar una visita. El contrato se celebra directamente entre propietario e inquilino.</p><a class="btn gold" href="entrar.html#registro">Solicitar información ↗</a>';
 $('roomModal').hidden=false;document.body.style.overflow='hidden';
}
function close(){ $('roomModal').hidden=true;document.body.style.overflow=''}
['cityFilter','priceFilter','typeFilter'].forEach(id=>$(id).addEventListener('input',render));
$('clearFilters').onclick=()=>{$('cityFilter').value='';$('priceFilter').value='';$('typeFilter').value='';render()};
$('resetFromEmpty').onclick=$('clearFilters').onclick;
$('roomGrid').addEventListener('click',e=>{const b=e.target.closest('[data-room]');if(b)showDetail(b.dataset.room)});
$('roomModal').addEventListener('click',e=>{if(e.target.hasAttribute('data-close'))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
window.addEventListener('storage',render);
render();
})();