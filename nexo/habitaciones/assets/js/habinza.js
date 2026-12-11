/* HABINZA — Living & Rooms · Núcleo v3
   ARQUITECTURA SIN BACKEND (fase actual):
   - Todos los datos viven en localStorage del navegador (mismo origen).
   - La capa Store está aislada para sustituirse por un backend real
     (Supabase/REST) sin tocar las páginas. Las funciones marcadas
     [BACKEND-PENDIENTE] requieren servidor.
   No se simula persistencia: cada pantalla lo advierte. */
(function(){
'use strict';
const H = window.HABINZA = {};

/* ============ UTILIDADES ============ */
const $ = H.$ = id => document.getElementById(id);
H.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
H.euro = n => Number(n||0).toLocaleString('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:0});
H.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
H.todayISO = () => new Date().toISOString().slice(0,10);
H.toast = (msg, ms=2800) => {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  requestAnimationFrame(()=>t.classList.add('show'));
  setTimeout(()=>{t.classList.remove('show'); setTimeout(()=>t.remove(),350)}, ms);
};
H.fmtDate = iso => { if(!iso) return '—'; const d = new Date(iso+'T00:00'); return d.toLocaleDateString('es-ES',{day:'2-digit',month:'short',year:'numeric'}); };

/* ============ SCHEMA + STORE (sustituible por backend) ============ */
const KEY = 'habinza_v3';
const STAGES = H.STAGES = ['Nuevo contacto','Contactado','Cualificado','Información pendiente',
  'Habitación publicada','Candidato interesado','Visita programada','Negociación',
  'Contrato entre las partes','Operación cerrada','Perdido'];

const DEF = () => ({
  users: [], owners: [], rooms: [], seekers: [], deals: [], visits: [],
  payments: [], tasks: [], notes: [], presentations: [], boostOrders: [],
  sessions: { admin:false, user:null },
  settings: {
    bizum:'', email:'',
    feeFirstPct: 50, feeStayPct: 10, stayMonths: 3,
    baseViews: 10, boostPrice: 20, boostViews: 10,
    weights: { budget:25, zone:20, date:12, duration:8, occupants:10, features:15, prefs:10 }
  }
});
function load(){
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch(e){}
  if(!d){
    d = DEF();
    /* Migración desde v2 del prototipo */
    try{
      const v2 = JSON.parse(localStorage.getItem('habinza_v2'));
      if(v2){
        d.owners = (v2.owners||[]).map(o=>({id:o.id||H.uid(), userId:o.userId||null, name:o.name, phone:o.phone||'',
          email:'', city:'', address:'', roomCount:o.count||0, conditions:'', availability:'',
          docs:'Pendiente', captureDate:o.createdAt||H.todayISO(), status:o.status||'Nuevo contacto',
          source:o.source||'Web', comms:[], nextAction:'', tags:[], ...o}));
        d.rooms = (v2.rooms||[]).map(r=>({id:r.id, ref:'', ownerId:r.ownerId||null, zone:r.zone, city:'',
          rent:r.rent, utilitiesIncluded:'Por confirmar', deposit:'', availableFrom:r.availableFrom||'',
          type:r.type||'Individual', features:[], rules:'', desc:r.desc||'', photos:[],
          status:r.status||'Disponible', verified:!!r.verified, credits:10, usedCredits:0,
          createdAt:r.createdAt||H.todayISO(), tags:[], ...r}));
        d.seekers = (v2.seekers||[]).map(s=>({id:s.id, userId:s.userId||null, name:s.name, phone:'',
          email:'', budgetMin:0, budgetMax:s.budget||0, zones:s.zone||'', city:'', date:s.date||'',
          duration:s.duration||'', occupants:1, prefs:{}, convivencia:{}, status:s.status||'Nuevo contacto',
          proposedRooms:[], history:[], tags:[], ...s}));
        d.users = v2.users||[]; d.sessions = v2.sessions||d.sessions;
        d.settings = Object.assign(d.settings, v2.settings||{});
      }
    }catch(e){}
  }
  return Object.assign(DEF(), d);
}
const db = H.db = load();
H.save = () => localStorage.setItem(KEY, JSON.stringify(db));

/* ============ AUTENTICACIÓN ============ */
async function sha(str){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
H.hashPw = async (pw, salt) => { const s = salt||H.uid(); return { salt:s, hash: await sha(s+'::'+pw) }; };

H.register = async function({name, email, phone, password, role, extra}){
  email = (email||'').trim().toLowerCase();
  if(!name || !email || !phone || (password||'').length < 6) return {ok:false, error:'Datos incompletos (contraseña mín. 6 caracteres).'};
  if(db.users.some(u=>u.email===email)) return {ok:false, error:'Ese correo ya está registrado.'};
  const cred = await H.hashPw(password);
  const u = { id:H.uid(), name, email, phone, role, createdAt:H.todayISO(), status:'Activo', credential:cred, extra:extra||{} };
  db.users.push(u); H.save(); H.loginAs(u);
  return {ok:true, user:u};
};
H.login = async function(email, password){
  email = (email||'').trim().toLowerCase();
  const u = db.users.find(x=>x.email===email);
  if(!u) return {ok:false, error:'Usuario no encontrado.'};
  const {hash} = await H.hashPw(password, u.credential.salt);
  if(hash !== u.credential.hash) return {ok:false, error:'Contraseña incorrecta.'};
  H.loginAs(u); return {ok:true, user:u};
};
H.loginAs = u => { db.sessions = { admin: u.role==='admin', user:u.id }; H.save(); };
H.logout = () => { db.sessions = {admin:false, user:null}; H.save(); location.href='index.html'; };
H.currentUser = () => db.users.find(u=>u.id===db.sessions.user) || null;
H.isAdmin = () => { const u=H.currentUser(); return !!((u&&u.role==='admin')||db.sessions.admin); };
H.adminPinSet = () => !!db.settings.adminPin;
H.setAdminPin = async pin => { if(!/^\d{4,8}$/.test(pin)) return false; db.settings.adminPin = await H.hashPw(pin); H.save(); return true; };
H.adminLogin = async pin => {
  const {hash} = await H.hashPw(pin, db.settings.adminPin.salt);
  if(hash!==db.settings.adminPin.hash) return false;
  db.sessions.admin = true; H.save(); return true;
};
H.require = role => {
  if(role==='admin' && !H.isAdmin()){ location.replace('entrar.html'); return null; }
  const u = H.currentUser();
  if(role!=='admin' && (!u || u.role!==role)){ location.replace('entrar.html'); return null; }
  return u;
};

/* ============ ANTI-SALTO (protección de intermediación) ============
   1) El contacto de cada parte solo se revela cuando ambos confirman la visita.
   2) Cada presentación queda registrada como soporte del contrato de exclusividad.
   3) Los créditos de visibilidad limitan a cuántos candidatos se muestra la habitación. */
H.recordPresentation = (roomId, seekerId) => {
  if(!db.presentations.some(p=>p.roomId===roomId && p.seekerId===seekerId)){
    db.presentations.push({ id:H.uid(), roomId, seekerId, date:H.todayISO() });
    H.save();
  }
};
H.contactUnlocked = (roomId, seekerId) => {
  const v = db.visits.find(v=>v.roomId===roomId && v.seekerId===seekerId && v.confirmed && v.ownerConfirmed);
  return !!v;
};
H.roomVisibleToSeekers = room => room.verified && room.status==='Disponible' && (room.usedCredits||0) < (room.credits||0);
H.consumeViewCredit = roomId => {
  const r = db.rooms.find(x=>x.id===roomId);
  if(r && (r.usedCredits||0) < (r.credits||0)){ r.usedCredits=(r.usedCredits||0)+1; H.save(); }
};
H.requestBoost = roomId => {
  db.boostOrders.push({ id:H.uid(), roomId, date:H.todayISO(),
    price:db.settings.boostPrice, views:db.settings.boostViews, status:'Pendiente de pago (Bizum)' });
  H.save();
};

/* ============ MOTOR DE MATCHING v3 (explicable) ============
   Solo criterios comerciales objetivos. Sin categorías protegidas.
   Puntuación orientativa: NO garantiza el cierre de ninguna operación. */
H.match = function(seeker, room){
  if(!room || !H.roomVisibleToSeekers(room)) return null;
  const w = db.settings.weights;
  const why = [], met = [], unmet = [], incompat = [];
  let score = 0;

  // 1. Presupuesto (min–max)
  const bMin = +seeker.budgetMin||0, bMax = +seeker.budgetMax||0, rent = +room.rent||0;
  if(bMax){
    if(rent <= bMax){ score += w.budget; met.push('Presupuesto'); why.push(`renta ${H.euro(rent)} dentro del presupuesto (máx. ${H.euro(bMax)})`);
      if(bMin && rent < bMin*0.9) unmet.push('Renta por debajo del mínimo declarado (revisar calidad/expectativa)');
    } else { incompat.push(`Renta ${H.euro(rent)} supera el presupuesto máximo ${H.euro(bMax)}`); }
  } else met.push('Presupuesto sin definir (se valida en visita)');

  // 2. Zona / ciudad
  const zs = (seeker.zones||'').toLowerCase(), rs = (room.zone||'').toLowerCase();
  if(zs && (zs.includes(rs) || rs.includes(zs))){ score += w.zone; met.push('Zona'); why.push(`zona coincidente: ${room.zone}`); }
  else if(zs) unmet.push(`Zona solicitada (${seeker.zones}) distinta de la oferta (${room.zone})`);

  // 3. Fecha de entrada
  if(seeker.date && room.availableFrom){
    if(seeker.date >= room.availableFrom){ score += w.date; met.push('Fecha'); why.push('disponible en la fecha de entrada'); }
    else incompat.push(`Ocupada/habitación no disponible hasta ${H.fmtDate(room.availableFrom)} (entrada solicitada ${H.fmtDate(seeker.date)})`);
  }

  // 4. Duración (compatibilidad cualitativa con permanencia ofertada)
  if(room.stayType==='Larga' && /Más de 12/.test(seeker.duration||'')){ score += w.duration; met.push('Duración'); why.push('ambas partes buscan estancia larga'); }
  else if(room.stayType==='Corta' && /1-3/.test(seeker.duration||'')){ score += w.duration; met.push('Duración'); why.push('ambas partes buscan estancia corta'); }
  else if(seeker.duration) met.push('Duración flexible / compatible');

  // 5. Ocupantes
  const occ = +seeker.occupants||1;
  if(occ===1){ score += w.occupants; met.push('Ocupantes'); why.push('1 ocupante: encaja en habitación individual'); }
  else if(room.type==='Doble' || room.type==='Suite' || room.type==='Estudio'){ score += w.occupants; met.push('Ocupantes'); why.push(`habitación apta para ${occ} ocupantes`); }
  else incompat.push(`${occ} ocupantes no encajan en habitación ${room.type}`);

  // 6. Características de la habitación vs preferencias
  const feats = room.features||[];
  const wanted = (seeker.prefs && seeker.prefs.features) || [];
  if(wanted.length){
    const hit = wanted.filter(f=>feats.includes(f));
    if(hit.length){ score += w.features * hit.length / wanted.length; met.push('Características'); why.push(`incluye: ${hit.join(', ')}`); }
    const miss = wanted.filter(f=>!feats.includes(f));
    if(miss.length) unmet.push(`No incluye: ${miss.join(', ')}`);
  } else met.push('Características sin preferencias declaradas');

  // 7. Preferencias de tipo
  if(seeker.prefs && seeker.prefs.type && seeker.prefs.type===room.type){ score += w.prefs; met.push('Tipo preferido'); why.push(`tipo ${room.type} solicitado`); }
  else if(seeker.prefs && seeker.prefs.type) unmet.push(`Tipo solicitado (${seeker.prefs.type}) distinto del ofertado (${room.type})`);

  // 8. Convivencia (condiciones objetas de la vivienda, p.ej. mascotas permitidas)
  if(seeker.convivencia && seeker.convivencia.pets && room.rules && /no se permiten mascotas/i.test(room.rules))
    incompat.push('Mascota no permitida según normas de la vivienda');
  if(seeker.convivencia && seeker.convivencia.smoking && room.rules && /no fumar/i.test(room.rules))
    unmet.push('Vivienda sin tabaco (candidato fumador)');

  if(!met.length && !why.length) return null;
  const pct = Math.min(100, Math.round(score));

  // Recomendación de siguiente paso
  let nextStep;
  if(incompat.length) nextStep = 'Revisar incompatibilidades antes de proponer visita';
  else if(pct >= 75) nextStep = 'Proponer visita al candidato con prioridad';
  else if(pct >= 50) nextStep = 'Enviar información y valorar visita';
  else nextStep = 'Buscar alternativas más ajustadas al perfil';

  return { pct, why, met, unmet, incompat, nextStep };
};

/* ============ FINANZAS ============ */
H.feeFor = rent => {
  const s = db.settings, r = +rent||0;
  const initial = r * (+s.feeFirstPct||0)/100;
  const conditional = r * (+s.stayMonths||3) * (+s.feeStayPct||0)/100;
  return { initial, conditional, total: initial + conditional };
};
/* Estados económicos: previsto (contacto en funnel) · devengado (contrato firmado
   u honorarios cobrados) · cobrado (payment registrado). */
H.financeSummary = () => {
  const ACCRUED = ['Contrato entre las partes','Operación cerrada','Honorarios cobrados'];
  const accr = db.deals.filter(d=>ACCRUED.includes(d.status));
  const accrued = accr.reduce((a,d)=>a + H.feeFor(d.rent).total, 0);
  const collected = db.payments.reduce((a,p)=>a + (+p.amount||0), 0);
  const pending = db.payments.filter(p=>p.status==='Pendiente').reduce((a,p)=>a+(+p.amount||0),0);
  const expected = db.deals.filter(d=>!/Perdido|cancelad/i.test(d.status)).reduce((a,d)=>a+H.feeFor(d.rent).total,0);
  const cancelled = db.deals.filter(d=>/Perdido|cancelad/i.test(d.status)).length;
  return { expected, accrued, collected, pending, accruedCount:accr.length,
    openCount:db.deals.length-accr.length-cancelled, cancelled, paymentsCount:db.payments.length };
};
H.monthly = (field='collected') => {
  const map = {};
  (db.payments||[]).forEach(p=>{ const m=(p.date||'').slice(0,7); map[m]=(map[m]||0)+(+p.amount||0); });
  return map;
};

/* ============ EMBUDO / CONVERSIONES ============ */
H.funnelCount = kind => {
  const src = kind==='owner' ? db.owners : db.seekers;
  const counts = {}; STAGES.forEach(s=>counts[s]=0);
  src.forEach(x=>{ const st = STAGES.includes(x.status)?x.status:'Nuevo contacto'; counts[st]++; });
  return counts;
};
H.conversion = kind => {
  const c = H.funnelCount(kind);
  const total = db.owners.length||0;
  const closed = c['Operación cerrada'];
  return total ? Math.round(100*closed/total) : 0;
};

/* ============ Duplicados ============ */
H.findDuplicates = kind => {
  const src = kind==='owner'?db.owners:db.seekers;
  const seen = {}, dups = [];
  src.forEach(x=>{
    const k = (x.phone||'')+'|'+(x.email||'').toLowerCase();
    if((x.phone||x.email) && seen[k]) dups.push([seen[k], x]);
    else seen[k]=x;
  });
  return dups;
};

/* ============ CSV ============ */
H.toCSV = (rows, cols) => {
  const head = cols.map(c=>c[0]).join(';');
  const body = rows.map(r=>cols.map(c=>{
    const v = typeof c[1]==='function' ? c[1](r) : r[c[1]];
    return '"'+String(v??'').replace(/"/g,'""')+'"';
  }).join(';')).join('\n');
  return head+'\n'+body;
};
H.downloadCSV = (name, rows, cols) => {
  const blob = new Blob(['\ufeff'+H.toCSV(rows,cols)], {type:'text/csv;charset=utf-8'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name+'.csv'; a.click();
};
H.exportJSON = () => {
  const blob = new Blob([JSON.stringify(db,null,2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download='habinza-backup.json'; a.click();
};

/* ============ Datos ficticios claramente marcados (solo demo del motor) ============ */
H.seedDemo = () => {
  if(db.rooms.length || db.owners.length){ H.toast('Ya existen datos: no se añade demo.'); return; }
  const oid = H.uid();
  db.owners.push({ id:oid, userId:null, name:'[DEMO] Propietario Ejemplo', phone:'000000000', email:'demo@ejemplo.invalid',
    city:'Madrid', address:'Calle Ficticia 1', roomCount:1, conditions:'50% primera mensualidad',
    availability:'Inmediata', docs:'Pendiente', captureDate:H.todayISO(), status:'Nuevo contacto',
    source:'Demo', comms:[], nextAction:'', tags:['DEMO'] });
  db.rooms.push({ id:H.uid(), ref:'DEMO-0001', ownerId:oid, zone:'Chamberí', city:'Madrid', rent:550,
    utilitiesIncluded:'Sí (agua y comunidad)', deposit:550, availableFrom:H.todayISO(), type:'Individual',
    features:['Amueblada','Ventana exterior','Wifi'], rules:'No fumar. Orden y limpieza.',
    desc:'[DEMO] Habitación ficticia para probar el motor de matching. No es un anuncio real.',
    photos:[], status:'Disponible', verified:false, credits:10, usedCredits:0, createdAt:H.todayISO(), tags:['DEMO'] });
  db.seekers.push({ id:H.uid(), userId:null, name:'[DEMO] Candidato Ejemplo', phone:'000000000', email:'demo2@ejemplo.invalid',
    budgetMin:400, budgetMax:600, zones:'Chamberí, Centro', city:'Madrid', date:H.todayISO(),
    duration:'6-12 meses', occupants:1, prefs:{type:'Individual', features:['Amueblada','Wifi']},
    convivencia:{}, status:'Nuevo contacto', proposedRooms:[], history:[], tags:['DEMO'] });
  H.save();
  H.toast('Datos DEMO ficticios añadidos (etiquetados).');
};
})();
