/* HABINZA — núcleo compartido: almacenamiento, sesión, roles, utilidades.
   Sin backend: los datos viven en localStorage del navegador (mismo origen).
   Todo lo que toque el admin (verificación, honorarios, usuarios) queda marcado. */
(function(){
'use strict';
const H = window.HABINZA = {};

/* ---------- Utilidades ---------- */
const $ = H.$ = id => document.getElementById(id);
H.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
H.euro = n => Number(n||0).toLocaleString('es-ES',{style:'currency',currency:'EUR',maximumFractionDigits:0});
H.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
H.todayISO = () => new Date().toISOString().slice(0,10);
H.toast = (msg, ms=2600) => {
  let t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
  requestAnimationFrame(()=>t.classList.add('show'));
  setTimeout(()=>{t.classList.remove('show'); setTimeout(()=>t.remove(),350)}, ms);
};

/* ---------- Almacenamiento (con migración del prototipo) ---------- */
const KEY = 'habinza_v2';
const DEF = () => ({
  users: [], sessions: { admin: false, user: null },
  owners: [], rooms: [], seekers: [], deals: [], visits: [], payments: [],
  settings: { bizum: '', email: '', feeFirstPct: 50, feeStayPct: 10, brandName: 'HABINZA' }
});
function load(){
  let d;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch(e){}
  if(!d) d = {};
  const base = DEF();
  // migrar prototipo v1 si existe
  try{
    const v1 = JSON.parse(localStorage.getItem('habinza_data'));
    if(v1 && !localStorage.getItem(KEY)){
      base.owners = v1.owners||[]; base.rooms = (v1.rooms||[]).map(r=>({id:H.uid(),...r,verified:false,ownerId:null}));
      base.seekers = v1.seekers||[]; base.deals = v1.deals||[];
    }
  }catch(e){}
  return Object.assign(base, d);
}
const db = H.db = load();
H.save = () => { localStorage.setItem(KEY, JSON.stringify(db)); };

/* ---------- Cuentas y sesión ---------- */
async function sha(str){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function hashPw(pw, salt){
  const s = salt || H.uid();
  return { salt: s, hash: await sha(s + '::' + pw) };
}
H.hashPw = hashPw;

/* Registro de usuario (propietario o candidato). Sin cuotas: 0 € para el candidato. */
H.register = async function({name, email, phone, password, role, extra}){
  email = (email||'').trim().toLowerCase();
  if(!name || !email || !phone || password.length < 6) return {ok:false, error:'Datos incompletos (contraseña mín. 6 caracteres).'};
  if(db.users.some(u => u.email === email)) return {ok:false, error:'Ese correo ya está registrado.'};
  const cred = await hashPw(password);
  const u = { id: H.uid(), name, email, phone, role, createdAt: H.todayISO(),
              status: 'Activo', credential: cred, extra: extra||{} };
  db.users.push(u); H.save();
  H.loginAs(u);
  return {ok:true, user:u};
};
H.login = async function(email, password){
  email = (email||'').trim().toLowerCase();
  const u = db.users.find(x => x.email === email);
  if(!u) return {ok:false, error:'Usuario no encontrado.'};
  const {hash} = await hashPw(password, u.credential.salt);
  if(hash !== u.credential.hash) return {ok:false, error:'Contraseña incorrecta.'};
  H.loginAs(u); return {ok:true, user:u};
};
H.loginAs = u => { db.sessions = { admin: u.role==='admin', user: u.id }; H.save(); };
H.logout = () => { db.sessions = {admin:false, user:null}; H.save(); location.href = 'index.html'; };
H.currentUser = () => db.users.find(u => u.id === db.sessions.user) || null;
H.isAdmin = () => { const u = H.currentUser(); return !!(u && u.role === 'admin') || db.sessions.admin; };

/* Acceso admin por PIN (se define la primera vez) */
H.adminPinSet = () => !!db.settings.adminPin;
H.setAdminPin = async pin => { if(!/^\d{4,8}$/.test(pin)) return false; db.settings.adminPin = await hashPw(pin); H.save(); return true; };
H.adminLogin = async pin => {
  const {hash} = await hashPw(pin, db.settings.adminPin.salt);
  if(hash !== db.settings.adminPin.hash) return false;
  db.sessions.admin = true; H.save(); return true;
};

/* Guarda de páginas: exige rol */
H.require = role => {
  if(role === 'admin' && !H.isAdmin()){ location.href = 'entrar.html?next=admin'; throw 'no-admin'; }
  const u = H.currentUser();
  if(role !== 'admin' && (!u || u.role !== role)){ location.href = 'entrar.html'; throw 'no-role'; }
  return u;
};

/* ---------- Motor de matching (multi-criterio, objetivo) ---------- */
/* Solo criterios comerciales objetivos: zona, presupuesto, fecha, duración y tipo. */
H.match = (seeker, room) => {
  if(!room || room.status !== 'Disponible' || !room.verified) return null;
  let score = 0, reasons = [];
  const z = (a,b) => (a||'').toLowerCase().includes((b||'').toLowerCase()) || (b||'').toLowerCase().includes((a||'').toLowerCase());
  const sz = (seeker.zones||seeker.zone||'').toLowerCase(), rz = (room.zone||'').toLowerCase();
  if(sz && (sz.includes(rz) || rz.includes(sz))){ score += 40; reasons.push('zona'); }
  const b = +seeker.budget || 0, r = +room.rent || 0;
  if(b && r <= b){ score += 30; reasons.push('presupuesto'); if(r >= b*0.7) score += 5; }
  if(seeker.date && room.availableFrom && seeker.date >= room.availableFrom){ score += 15; reasons.push('fecha'); }
  if(seeker.typePref && room.type === seeker.typePref){ score += 15; reasons.push('tipo'); }
  return score > 0 ? {score: Math.min(100, score), reasons} : null;
};

/* ---------- Honorarios (los paga el propietario; candidato 0 €) ---------- */
H.feeFor = rent => {
  const s = db.settings;
  const first = (+rent||0) * (+s.feeFirstPct||0) / 100;
  const stay  = (+rent||0) * 3 * (+s.feeStayPct||0) / 100; // permanencia 3 meses, ejemplo
  return { first, stay, total: first + stay };
};

/* ---------- Exportación (backup / portabilidad RGPD) ---------- */
H.exportJSON = () => {
  const blob = new Blob([JSON.stringify(db, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'habinza-backup.json'; a.click();
};

/* ---------- Datos demo cero: no se inventan habitaciones reales ---------- */
if(!db.rooms.length && !db.owners.length){ /* vacío por diseño */ }
})();
