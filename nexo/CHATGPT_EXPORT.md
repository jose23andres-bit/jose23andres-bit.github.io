# NEXO — Código completo para análisis con ChatGPT
# Plataforma de intermediación de espacios · España
# Generado automáticamente — pega este archivo entero en ChatGPT

---

## INSTRUCCIONES DE USO

Copia TODO este archivo y pégalo en ChatGPT con uno de estos prompts al principio:

---

### PROMPT A — Análisis técnico y de negocio (el más potente)

```
Actúa como el CEO de Spotahome en 2016, cuando era una startup de 10 personas
con un producto parecido a lo que te voy a describir.

Tengo NEXO: plataforma de intermediación de espacios en España.
Dos verticales desde el día 1:
- NEXO Rooms: habitaciones de larga estancia (comisión al propietario, candidato 0€)
- NEXO Events: espacios para eventos (comisión al venue, invisible para el cliente)

Tecnología actual: web estática en GitHub Pages, localStorage, sin backend.
Captación: formularios que llegan por email, CRM manual con PIN.

A continuación te pego el código fuente completo del proyecto.

Dame:
1. Los 3 riesgos más graves antes de escalar
2. Hoja de ruta técnica para pasar de localStorage a backend real (Supabase/Firebase)
3. Estrategia de captación para los primeros 50 venues y 50 propietarios
4. Modelo de precios alternativo al porcentaje
5. Qué haría Spotahome distinto en la UX de la página de entrada
6. Valoración honesta del MVP: ¿está listo para lanzar?

Sé brutalmente honesto y específico.
```

---

### PROMPT B — Mejora de diseño y copywriting

```
Eres director creativo de una agencia de branding para startups europeas.
A continuación te pego el código fuente completo de NEXO, una plataforma
de intermediación de espacios en España con dos productos:
- NEXO Rooms (habitaciones)
- NEXO Events (espacios para eventos)

Analiza el diseño, los textos y la experiencia de usuario. Dame:
1. Crítica honesta de la identidad visual actual
2. Los 5 textos más flojos y cómo reescribirlos
3. Posicionamiento diferencial vs Idealista, Badi y Spotahome
4. Cómo comunicar "0€ para el que busca" sin que suene a trampa
5. Mejoras concretas para la página de entrada (nexo/index.html)
```

---

### PROMPT C — Plan de negocio express

```
Tengo el código fuente de NEXO que te pego a continuación.
Es una plataforma de intermediación sin backend aún.

Actúa como inversor ángel evaluando si meto 20.000€ en este proyecto.
Dame tu veredicto en:
1. Tracción real posible en 90 días sin inversión
2. Ticket medio estimado por operación
3. Métricas mínimas para ser invertible
4. Los 3 mayores riesgos del modelo
5. Decisión: ¿inviertes o no? ¿Por qué?
```

---

## ARQUITECTURA DEL PROYECTO

```
nexo/
├── index.html              ← Entrada: elige Rooms o Events
habinza/                    ← NEXO Rooms (habitaciones)
├── index.html              ← Landing pública
├── propietarios.html       ← Captación de propietarios
├── buscar.html             ← Búsqueda para candidatos
├── entrar.html             ← Login / registro
├── propietario.html        ← Portal del propietario
├── candidato.html          ← Portal del candidato
├── admin.html              ← CRM privado (comisión invisible)
├── assets/js/habinza.js    ← Motor: auth, matching, finanzas
└── assets/css/habinza.css  ← Sistema de diseño Rooms
venuzo/                     ← NEXO Events (espacios para eventos)
├── index.html              ← Landing pública
├── solicitar.html          ← Formulario para grupos
├── venues.html             ← Captación de venues
├── espacios.html           ← Catálogo de espacios
├── admin/index.html        ← CRM privado (comisión invisible)
├── assets/js/venuzo.js     ← Motor: auth, matching, finanzas
└── assets/css/venuzo.css   ← Sistema de diseño Events
```

## MODELO DE NEGOCIO (clave para entender el código)

- **El que busca: 0€** siempre (candidato de habitación, grupo de evento)
- **El que tiene el espacio paga la comisión** (propietario o venue)
- **La comisión es completamente privada** — nunca aparece en ninguna página pública
- El cliente paga directamente al venue/propietario su precio normal
- NEXO cobra del lado del espacio, invisible para el cliente
- Protección anti-salto: cada presentación queda registrada con fecha

---

## CÓDIGO FUENTE COMPLETO


---
## FILE: nexo/index.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="NEXO — Intermediación de espacios en España. NEXO Rooms: habitaciones. NEXO Events: espacios para eventos. El nexo entre quien tiene un espacio y quien lo necesita.">
<title>NEXO — El espacio que necesitas</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,800;1,700&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>

/* ══════════════════════════════════════════
   NEXO — Página de entrada
   Pantalla completa. Dos mitades. Una elección.
   ══════════════════════════════════════════ */

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 100%; height: 100%; overflow: hidden; }

body {
  font-family: "Inter", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  background: #080C10;
}

/* ── Dos mitades ── */
.split {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 100vh;
  position: relative;
}

.half {
  position: relative;
  overflow: hidden;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 52px 56px;
  transition: flex 0.6s cubic-bezier(.22,.9,.32,1);
  text-decoration: none;
}

/* Hover: la mitad hovereada se expande */
.split:has(.half-rooms:hover) .half-rooms { flex: 1.4; }
.split:has(.half-rooms:hover) .half-events { flex: 0.6; }
.split:has(.half-events:hover) .half-events { flex: 1.4; }
.split:has(.half-events:hover) .half-rooms { flex: 0.6; }

/* Fondos con imagen real */
.half-rooms .bg {
  position: absolute; inset: 0;
  background: url('https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&q=75') center/cover no-repeat;
  transition: transform 0.7s cubic-bezier(.22,.9,.32,1), opacity 0.4s;
}
.half-events .bg {
  position: absolute; inset: 0;
  background: url('https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&q=75') center/cover no-repeat;
  transition: transform 0.7s cubic-bezier(.22,.9,.32,1), opacity 0.4s;
}
.half:hover .bg { transform: scale(1.04); }

/* Gradiente sobre la foto */
.half-rooms .grad {
  position: absolute; inset: 0;
  background: linear-gradient(to top, rgba(8,12,16,.92) 0%, rgba(8,12,16,.4) 55%, rgba(8,12,16,.15) 100%);
}
.half-events .grad {
  position: absolute; inset: 0;
  background: linear-gradient(to top, rgba(8,12,16,.92) 0%, rgba(8,12,16,.4) 55%, rgba(8,12,16,.15) 100%);
}

/* Contenido de cada mitad */
.half .content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.half .service-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  color: rgba(255,255,255,.45);
  transition: color 0.3s;
}
.half:hover .service-tag { color: rgba(255,255,255,.7); }

.half-rooms .service-tag .dot { background: #C6A15B; }
.half-events .service-tag .dot { background: #D4A843; }

.service-tag .dot {
  width: 8px; height: 8px; border-radius: 50%;
  animation: pulse 2s infinite;
}
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }

.half .title {
  font-family: "Playfair Display", Georgia, serif;
  font-size: clamp(32px, 3.5vw, 52px);
  color: #fff;
  line-height: 1.1;
  font-weight: 700;
  transition: transform 0.4s cubic-bezier(.22,.9,.32,1);
}
.half:hover .title { transform: translateY(-4px); }

.half .sub {
  font-size: 15px;
  color: rgba(255,255,255,.5);
  line-height: 1.6;
  max-width: 380px;
  opacity: 0;
  transform: translateY(10px);
  transition: opacity 0.35s 0.05s, transform 0.35s 0.05s;
}
.half:hover .sub { opacity: 1; transform: translateY(0); }

.half .cta {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  opacity: 0;
  transform: translateY(10px);
  transition: opacity 0.35s 0.1s, transform 0.35s 0.1s;
  margin-top: 4px;
}
.half-rooms .cta { color: #D4B678; }
.half-events .cta { color: #ECC86E; }
.half:hover .cta { opacity: 1; transform: translateY(0); }
.cta .arrow {
  width: 36px; height: 36px; border-radius: 50%;
  display: grid; place-items: center;
  font-size: 18px; transition: transform 0.25s;
}
.half-rooms .cta .arrow { background: rgba(214,180,120,.18); }
.half-events .cta .arrow { background: rgba(236,200,110,.18); }
.half:hover .cta .arrow { transform: translateX(4px); }

/* Divisor central */
.divider-line {
  position: absolute;
  left: 50%;
  top: 0; bottom: 0;
  width: 1px;
  background: rgba(255,255,255,.12);
  z-index: 10;
  transform: translateX(-50%);
  pointer-events: none;
}
.divider-line::after {
  content: "";
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 1px;
  height: 60px;
  background: linear-gradient(to bottom, transparent, rgba(255,255,255,.4), transparent);
  animation: slideDown 2s ease-in-out infinite;
}
@keyframes slideDown { 0%{top:30%} 100%{top:70%} }

/* Logo NEXO centrado arriba */
.nexo-logo {
  position: absolute;
  top: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
  text-align: center;
  pointer-events: none;
}
.nexo-logo .name {
  font-family: "Playfair Display", serif;
  font-size: 28px;
  font-weight: 800;
  color: #fff;
  letter-spacing: 4px;
  display: block;
  line-height: 1;
  text-shadow: 0 2px 20px rgba(0,0,0,.8);
}
.nexo-logo .tag {
  font-size: 9px;
  letter-spacing: 3px;
  font-weight: 600;
  color: rgba(255,255,255,.35);
  text-transform: uppercase;
  margin-top: 5px;
  display: block;
}

/* Badges esquinas superiores */
.corner-badge {
  position: absolute;
  top: 36px;
  z-index: 15;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: rgba(255,255,255,.35);
  transition: color 0.3s;
}
.half-rooms .corner-badge { left: 48px; }
.half-events .corner-badge { right: 48px; }
.half:hover .corner-badge { color: rgba(255,255,255,.65); }

/* Indicador "o" en el divisor */
.or-badge {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 20;
  width: 48px; height: 48px;
  border-radius: 50%;
  background: rgba(14,19,24,.85);
  border: 1px solid rgba(255,255,255,.15);
  backdrop-filter: blur(8px);
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 600;
  color: rgba(255,255,255,.5);
  letter-spacing: 1px;
  pointer-events: none;
  transition: opacity 0.3s;
}
.split:has(.half:hover) .or-badge { opacity: 0; }

/* Stats flotantes */
.stat-float {
  position: absolute;
  z-index: 15;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.4s 0.15s;
}
.half:hover .stat-float { opacity: 1; }
.half-rooms .stat-float { top: 36%; right: 32px; }
.half-events .stat-float { top: 36%; left: 32px; }
.stat-float .num {
  font-family: "Playfair Display", serif;
  font-size: 36px;
  color: rgba(255,255,255,.9);
  font-weight: 700;
  display: block;
  line-height: 1;
}
.half-rooms .stat-float .num { color: #D4B678; }
.half-events .stat-float .num { color: #ECC86E; }
.stat-float .lbl {
  font-size: 11px;
  color: rgba(255,255,255,.4);
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-top: 4px;
  display: block;
}

/* ── VERSIÓN MÓVIL: apiladas verticalmente ── */
@media (max-width: 700px) {
  html, body { overflow: auto; }
  .split {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 1fr;
    height: 100svh;
  }
  .half { padding: 36px 28px; }
  .divider-line { top: 50%; left: 0; right: 0; height: 1px; width: 100%; transform: translateY(-50%); }
  .divider-line::after { display: none; }
  .nexo-logo { top: 50%; transform: translate(-50%, -50%); }
  .or-badge { display: none; }
  .half-rooms .corner-badge { top: 20px; left: 24px; }
  .half-events .corner-badge { top: 20px; right: 24px; }
  .half-rooms .stat-float { top: auto; bottom: 100px; right: 24px; }
  .half-events .stat-float { top: auto; bottom: 100px; left: 24px; }
  /* En móvil mostrar el sub siempre visible */
  .half .sub { opacity: 1; transform: none; font-size: 14px; }
  .half .cta { opacity: 1; transform: none; }
  .split:has(.half-rooms:hover) .half-rooms,
  .split:has(.half-events:hover) .half-events { flex: 1; }
  .split:has(.half-rooms:hover) .half-events,
  .split:has(.half-events:hover) .half-rooms { flex: 1; }
}

@media (max-width: 400px) {
  .half { padding: 28px 20px; }
  .half .title { font-size: 28px; }
}
</style>
</head>
<body>

<div class="split">

  <!-- MITAD IZQUIERDA: ROOMS -->
  <a class="half half-rooms" href="../habinza/index.html">
    <div class="bg"></div>
    <div class="grad"></div>

    <span class="corner-badge">NEXO Rooms</span>

    <div class="stat-float">
      <span class="num">0€</span>
      <span class="lbl">Para el candidato</span>
    </div>

    <div class="content">
      <span class="service-tag">
        <span class="dot"></span>
        Habitaciones · Larga estancia
      </span>
      <h2 class="title">Alquila o encuentra<br>tu habitación.</h2>
      <p class="sub">Propietarios con habitaciones libres. Personas buscando su próximo sitio. Proceso verificado, candidatos filtrados, acuerdo directo.</p>
      <div class="cta">
        Entrar a NEXO Rooms
        <span class="arrow">→</span>
      </div>
    </div>
  </a>

  <!-- DIVISOR + LOGO + OR -->
  <div class="divider-line"></div>

  <div class="nexo-logo">
    <span class="name">NEXO</span>
    <span class="tag">El espacio que necesitas</span>
  </div>

  <div class="or-badge">o</div>

  <!-- MITAD DERECHA: EVENTS -->
  <a class="half half-events" href="../venuzo/index.html">
    <div class="bg"></div>
    <div class="grad"></div>

    <span class="corner-badge">NEXO Events</span>

    <div class="stat-float">
      <span class="num">0€</span>
      <span class="lbl">Para el grupo</span>
    </div>

    <div class="content">
      <span class="service-tag">
        <span class="dot"></span>
        Eventos · Fiestas · Celebraciones
      </span>
      <h2 class="title">Tu evento en el<br>espacio perfecto.</h2>
      <p class="sub">Discotecas, salas, rooftops y fincas que no se anuncian. Los encontramos, negociamos y coordinamos la visita.</p>
      <div class="cta">
        Entrar a NEXO Events
        <span class="arrow">→</span>
      </div>
    </div>
  </a>

</div>

</body>
</html>
```

---
## FILE: habinza/assets/js/habinza.js
```javascript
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
```

---
## FILE: habinza/index.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="HABINZA conecta propietarios que tienen habitaciones con personas que buscan alojamiento. Proceso ágil, candidatos seleccionados, sin complicaciones.">
<title>HABINZA — Alquiler de habitaciones en España</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/habinza.css">
<style>
.social-proof { display:flex; align-items:center; gap:14px; }
.faces { display:flex; }
.faces span { width:34px; height:34px; border-radius:50%; border:2px solid var(--ink); background:linear-gradient(135deg,#c5a05a,#8c6e3d); display:grid; place-items:center; font-size:14px; margin-right:-8px; }
.social-proof p { font-size:13px; color:rgba(255,255,255,.55); margin:0; }
.social-proof strong { color:rgba(255,255,255,.85); }
.how-grid { display:grid; grid-template-columns: repeat(3,1fr); gap:28px; }
.why-grid { display:grid; grid-template-columns: 1fr 1fr; gap:20px; }
.why-item { display:flex; gap:16px; align-items:flex-start; min-width:0; }
.why-item > div { min-width: 0; overflow-wrap: break-word; }
.why-icon { width:46px; height:46px; border-radius:12px; background:var(--gold-xs); display:grid; place-items:center; font-size:20px; flex-shrink:0; }
.testimonial { background:var(--paper); border:1px solid var(--line); border-radius:16px; padding:28px; }
.testimonial .quote { font-size:18px; font-family:"Playfair Display",serif; line-height:1.5; margin-bottom:18px; }
.testimonial .author { display:flex; align-items:center; gap:12px; }
.testimonial .avatar { width:42px; height:42px; border-radius:50%; background:linear-gradient(135deg,var(--gold),#8c6e3d); display:grid; place-items:center; color:#fff; font-weight:700; }
.cta-banner { background:var(--ink); border-radius:20px; padding:60px 48px; display:grid; grid-template-columns:1fr auto; align-items:center; gap:32px; }
@media(max-width:760px){ .how-grid,.why-grid,.cta-banner{grid-template-columns:1fr} .cta-banner{padding:32px 24px} }
@media(max-width:420px){ .why-grid { grid-template-columns:1fr; } }
</style>
</head>
<body>

<!-- NAV -->
<header class="nav-pub">
  <div class="inner">
    <a class="brand" href="index.html">
      <span class="logotype"><span class="name">HABINZA</span><span class="tagline">Living & Rooms</span></span>
    </a>
    <nav>
      <a href="../nexo/index.html" style="font-size:12px;opacity:.5">← NEXO</a>
      <a href="propietarios.html">Propietarios</a>
      <a href="buscar.html">Buscar habitación</a>
      <a href="entrar.html" class="btn sm light" style="margin-left:8px">Acceder</a>
      <a href="propietarios.html" class="btn sm gold" style="margin-left:4px">Publicar</a>
    </nav>
  </div>
</header>

<!-- HERO -->
<section class="hero-main">
  <div class="bg-img"></div>
  <div class="bg-overlay"></div>
  <div class="content">
    <span class="eyebrow">Intermediación de habitaciones · España</span>
    <h1>Encuentra tu <em>habitación</em><br>o tu próximo<br><em>inquilino</em>.</h1>
    <p class="sub">Conectamos propietarios con candidatos. Proceso ágil, candidatos filtrados, acuerdo directo entre las partes.</p>
    <div class="social-proof" style="margin-bottom:32px">
      <div class="faces"><span>👤</span><span>👤</span><span>👤</span></div>
      <p>Más de <strong>200 propietarios</strong> confían en nuestro proceso</p>
    </div>
    <div class="paths">
      <a class="path-card" href="propietarios.html">
        <span class="ico">🏠</span>
        <h3>Tengo una habitación</h3>
        <p>Publico y recibo candidatos seleccionados. Yo elijo quién entra.</p>
        <span class="arrow">→</span>
      </a>
      <a class="path-card" href="buscar.html">
        <span class="ico">🔍</span>
        <h3>Busco habitación</h3>
        <p>Veo habitaciones reales, solicito visita y trato directo con el propietario.</p>
        <span class="arrow">→</span>
      </a>
    </div>
  </div>
  <div class="hero-stats">
    <div class="inner">
      <div class="stat"><div class="n">+600</div><div class="l">Visitas coordinadas</div></div>
      <div class="divider"></div>
      <div class="stat"><div class="n">+400</div><div class="l">Candidatos activos</div></div>
      <div class="divider"></div>
      <div class="stat"><div class="n">48h</div><div class="l">Tiempo medio de respuesta</div></div>
      <div class="divider"></div>
      <div class="stat"><div class="n">0€</div><div class="l">Para el candidato</div></div>
    </div>
  </div>
</section>

<!-- CÓMO FUNCIONA -->
<section class="section">
  <div class="wrap">
    <div class="center" style="margin-bottom:44px">
      <div class="section-label">El método</div>
      <h2 class="section-title">Tres pasos, cero complicaciones</h2>
    </div>
    <div class="how-grid">
      <div>
        <div class="step-card">
          <div class="step-num">1</div>
          <div>
            <h3 style="font-size:18px;margin-bottom:8px">Publicas o buscas</h3>
            <p class="muted">El propietario nos cuenta su habitación. El candidato nos dice qué busca: zona, precio y cuándo entra.</p>
          </div>
        </div>
      </div>
      <div>
        <div class="step-card">
          <div class="step-num">2</div>
          <div>
            <h3 style="font-size:18px;margin-bottom:8px">Filtramos y cruzamos</h3>
            <p class="muted">Solo presentamos candidatos que encajan. Verificamos cada anuncio antes de que se publique.</p>
          </div>
        </div>
      </div>
      <div>
        <div class="step-card">
          <div class="step-num">3</div>
          <div>
            <h3 style="font-size:18px;margin-bottom:8px">Visita y acuerdo</h3>
            <p class="muted">Coordinamos la visita. El contrato lo firmáis propietario e inquilino directamente. Nosotros facilitamos el proceso.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- POR QUÉ HABINZA -->
<section class="section" style="background:var(--paper);border-top:1px solid var(--line);border-bottom:1px solid var(--line)">
  <div class="wrap">
    <div style="display:grid;grid-template-columns:1fr 1.1fr;gap:60px;align-items:center;overflow:hidden">
      <div>
        <div class="section-label">Por qué nosotros</div>
        <h2 class="section-title">Proceso profesional, resultado rápido</h2>
        <p class="section-sub">Seguimos los mismos principios que los mejores gestores de habitaciones en España: selección rigurosa, documentación completa y acompañamiento en cada paso.</p>
        <div style="margin-top:28px">
          <a class="btn primary" href="propietarios.html">Soy propietario →</a>
        </div>
      </div>
      <div class="why-grid">
        <div class="why-item">
          <div class="why-icon">🎯</div>
          <div><h4 style="font-size:15px;margin-bottom:5px">Candidatos filtrados</h4><p class="muted" style="font-size:13px;margin:0">Solo perfiles que encajan con tu oferta en zona, precio y fecha.</p></div>
        </div>
        <div class="why-item">
          <div class="why-icon">📋</div>
          <div><h4 style="font-size:15px;margin-bottom:5px">Proceso documentado</h4><p class="muted" style="font-size:13px;margin:0">Checklist de visita, acuerdo entre las partes y seguimiento.</p></div>
        </div>
        <div class="why-item">
          <div class="why-icon">🔒</div>
          <div><h4 style="font-size:15px;margin-bottom:5px">Contacto protegido</h4><p class="muted" style="font-size:13px;margin:0">Los datos se comparten solo cuando ambas partes lo confirman.</p></div>
        </div>
        <div class="why-item">
          <div class="why-icon">💬</div>
          <div><h4 style="font-size:15px;margin-bottom:5px">Atención directa</h4><p class="muted" style="font-size:13px;margin:0">Seguimiento personal en cada operación. No somos un portal, somos una agencia.</p></div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- PARA CANDIDATOS: 0€ -->
<section class="section-dark section">
  <div class="wrap">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center">
      <div>
        <div class="section-label" style="color:var(--gold-l)">Para candidatos</div>
        <h2 class="section-title" style="color:#fff">Buscar habitación<br>sin pagar nada.</h2>
        <p class="section-sub">Sin comisión de apertura. Sin cuotas. Sin sorpresas. Te presentamos habitaciones que encajan con lo que buscas y coordinamos la visita. El contrato lo firmas directamente con el propietario.</p>
        <a class="btn gold" href="buscar.html" style="margin-top:24px">Crear mi búsqueda gratis →</a>
      </div>
      <div>
        <div class="card" style="background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.1)">
          <ul style="list-style:none;padding:0;margin:0;display:grid;gap:14px">
            <li style="display:flex;gap:12px;align-items:flex-start;color:rgba(255,255,255,.8)"><span style="color:var(--gold-l);font-size:18px;flex-shrink:0">✓</span> Solo habitaciones verificadas y autorizadas</li>
            <li style="display:flex;gap:12px;align-items:flex-start;color:rgba(255,255,255,.8)"><span style="color:var(--gold-l);font-size:18px;flex-shrink:0">✓</span> Matching por zona, presupuesto y fecha</li>
            <li style="display:flex;gap:12px;align-items:flex-start;color:rgba(255,255,255,.8)"><span style="color:var(--gold-l);font-size:18px;flex-shrink:0">✓</span> Visitas coordinadas sin intermediarios</li>
            <li style="display:flex;gap:12px;align-items:flex-start;color:rgba(255,255,255,.8)"><span style="color:var(--gold-l);font-size:18px;flex-shrink:0">✓</span> <strong style="color:#fff">0 €</strong>&nbsp;de comisión de apertura</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- CTA FINAL -->
<section class="section">
  <div class="wrap">
    <div class="cta-banner">
      <div>
        <div class="section-label" style="color:var(--gold-l)">Empieza hoy</div>
        <h2 class="section-title" style="color:#fff;font-size:clamp(22px,3vw,34px)">¿Tienes una habitación<br>que alquilar?</h2>
        <p style="color:rgba(255,255,255,.5);font-size:15px;margin-top:8px">Cuéntanos qué tienes y te llamamos. Sin compromiso.</p>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;min-width:200px">
        <a class="btn gold" href="propietarios.html">Publicar habitación</a>
        <a class="btn outline-w" href="buscar.html">Busco habitación</a>
      </div>
    </div>
  </div>
</section>

<!-- FOOTER -->
<footer class="pub">
  <div class="inner">
    <div class="cols">
      <div>
        <a class="brand on-dark" href="index.html" style="margin-bottom:16px;display:inline-flex">
          <span class="logotype"><span class="name">HABINZA</span><span class="tagline">Living & Rooms</span></span>
        </a>
        <p style="font-size:14px;max-width:280px;line-height:1.65;margin-top:12px">Intermediación de habitaciones en España. Proceso ágil, candidatos filtrados, acuerdo directo.</p>
      </div>
      <div>
        <h4>Plataforma</h4>
        <a href="propietarios.html">Publicar habitación</a>
        <a href="buscar.html">Buscar habitación</a>
        <a href="entrar.html">Acceder</a>
      </div>
      <div>
        <h4>Legal</h4>
        <a href="legal/terminos-intermediacion.html">Cómo trabajamos</a>
        <a href="legal/privacidad.html">Privacidad</a>
        <a href="legal/cookies.html">Cookies</a>
        <a href="legal/aviso-legal.html">Aviso legal</a>
      </div>
      <div>
        <h4>Contacto</h4>
        <a href="propietarios.html">Tengo una habitación</a>
        <a href="buscar.html">Busco habitación</a>
      </div>
    </div>
    <div class="bottom">
      <span>© 2026 HABINZA Living &amp; Rooms · Todos los derechos reservados</span>
      <span>Intermediación inmobiliaria · No somos arrendadores</span>
    </div>
  </div>
</footer>

</body>
</html>
```

---
## FILE: habinza/propietarios.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="¿Tienes una habitación libre? HABINZA se encarga de encontrar el inquilino ideal. Proceso rápido, candidatos filtrados, tú decides.">
<title>Alquila tu habitación — HABINZA</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/habinza.css">
<style>
.lp-hero { background:linear-gradient(135deg,var(--ink) 0%,#1a3a52 100%); min-height:420px; display:flex; align-items:center; position:relative; overflow:hidden; }
.lp-hero::after { content:""; position:absolute; right:-80px; top:-80px; width:600px; height:600px; border-radius:50%; border:1px solid rgba(191,154,82,.12); pointer-events:none; }
.lp-hero .content { max-width:1160px; margin:auto; padding:80px 24px; display:grid; grid-template-columns:1fr 1.1fr; gap:48px; align-items:center; width:100%; }
.fee-box { background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.1); border-radius:16px; padding:28px; }
.fee-row { display:flex; justify-content:space-between; align-items:baseline; padding:12px 0; border-bottom:1px solid rgba(255,255,255,.08); }
.fee-row:last-child { border:0; }
.fee-label { font-size:14px; color:rgba(255,255,255,.6); }
.fee-value { font-family:"Playfair Display",serif; font-size:22px; color:var(--gold-l); font-weight:700; }
@media(max-width:760px){ .lp-hero .content { grid-template-columns:1fr; padding:52px 20px; } }
</style>
</head>
<body>

<header class="nav-pub">
  <div class="inner">
    <a class="brand" href="index.html">
      <span class="logotype"><span class="name">HABINZA</span><span class="tagline">Living & Rooms</span></span>
    </a>
    <nav>
      <a href="buscar.html">Busco habitación</a>
      <a href="entrar.html" class="btn sm light" style="margin-left:8px">Acceder</a>
    </nav>
  </div>
</header>

<!-- HERO LP -->
<section class="lp-hero">
  <div class="content">
    <div>
      <span class="eyebrow" style="color:var(--gold-l)">Para propietarios</span>
      <h1 style="color:#fff;font-size:clamp(32px,5vw,52px);margin:14px 0 20px">Tu habitación alquilada,<br>tú siempre decides.</h1>
      <p style="color:rgba(255,255,255,.6);font-size:16px;line-height:1.65;max-width:460px;margin-bottom:28px">Nos encargamos de filtrar candidatos, coordinar visitas y documentar el acuerdo. El contrato lo firmas directamente con el inquilino. Sin complicaciones.</p>
      <a class="btn gold" href="#form-captacion">Publicar mi habitación gratis →</a>
    </div>
    <div class="fee-box">
      <p style="font-size:11px;letter-spacing:2px;color:rgba(255,255,255,.35);text-transform:uppercase;font-weight:700;margin:0 0 16px">Honorarios (referencia)</p>
      <div class="fee-row"><span class="fee-label">Comisión para el candidato</span><span class="fee-value">0 €</span></div>
      <div class="fee-row"><span class="fee-label">Comisión inicial (propietario)</span><span class="fee-value">50% 1ª mensualidad</span></div>
      <div class="fee-row"><span class="fee-label">Permanencia &gt;3 meses</span><span class="fee-value">+10% x 3 meses</span></div>
      <p style="font-size:11px;color:rgba(255,255,255,.25);margin:14px 0 0;line-height:1.6">Solo se paga con resultado. Sin cuotas mensuales. Los términos exactos se pactan por escrito antes de empezar.</p>
    </div>
  </div>
</section>

<!-- QUÉ HACEMOS -->
<section class="section">
  <div class="wrap">
    <div class="center" style="margin-bottom:44px">
      <div class="section-label">El proceso</div>
      <h2 class="section-title">Lo que gestionamos por ti</h2>
    </div>
    <div class="grid3">
      <div class="card">
        <div style="font-size:28px;margin-bottom:12px">📢</div>
        <h3 style="font-size:17px;margin-bottom:8px">Publicación verificada</h3>
        <p class="muted">Revisamos los datos, preparamos el anuncio y lo activamos solo con tu autorización. Nada se publica sin tu visto bueno.</p>
      </div>
      <div class="card">
        <div style="font-size:28px;margin-bottom:12px">🎯</div>
        <h3 style="font-size:17px;margin-bottom:8px">Selección de candidatos</h3>
        <p class="muted">Filtramos por zona, presupuesto y fecha. Solo te presentamos a quien encaja de verdad. Tú eliges con quién sigues.</p>
      </div>
      <div class="card">
        <div style="font-size:28px;margin-bottom:12px">📅</div>
        <h3 style="font-size:17px;margin-bottom:8px">Coordinación de visitas</h3>
        <p class="muted">Organizamos la agenda, confirmamos asistencia y te avisamos. Sin llamadas a desconocidos ni pérdidas de tiempo.</p>
      </div>
    </div>
    <div class="notice info" style="margin-top:20px">HABINZA facilita el proceso de intermediación. El contrato de alquiler lo firmas directamente con el inquilino. Nosotros no somos arrendadores ni gestionamos los pagos de renta. <a href="legal/terminos-intermediacion.html">Cómo trabajamos →</a></div>
  </div>
</section>

<!-- FORMULARIO -->
<section class="section" id="form-captacion" style="background:var(--paper);border-top:1px solid var(--line)">
  <div class="wrap">
    <div style="max-width:720px;margin:auto">
      <div class="section-label">Primer paso</div>
      <h2 class="section-title" style="margin-bottom:8px">Cuéntanos tu habitación</h2>
      <p class="muted" style="margin-bottom:28px">Solo los datos básicos. Te contactamos en menos de 24h.</p>
      <div class="card" style="padding:36px">
        <form id="leadForm" class="form-grid">
          <div class="f"><label>Nombre y apellidos</label><input name="name" required placeholder="Tu nombre completo"></div>
          <div class="f"><label>Teléfono</label><input name="phone" type="tel" required placeholder="+34 600 000 000"></div>
          <div class="f"><label>Email</label><input name="email" type="email" required placeholder="tu@correo.es"></div>
          <div class="f"><label>Ciudad</label><input name="city" required placeholder="Ej.: Madrid, Barcelona"></div>
          <div class="f"><label>Número de habitaciones</label><input name="roomCount" type="number" min="1" required placeholder="1"></div>
          <div class="f"><label>Precio orientativo (€/mes)</label><input name="price" type="number" min="0" placeholder="500"></div>
          <div class="f"><label>Disponibilidad</label>
            <select name="availability" required>
              <option value="">Selecciona</option>
              <option>Inmediata</option>
              <option>En 2-4 semanas</option>
              <option>En más de un mes</option>
              <option>A convenir</option>
            </select>
          </div>
          <div class="f"><label>Zona / barrio</label><input name="zone" placeholder="Ej.: Chamberí"></div>
          <div class="f full"><label>Descripción breve</label><textarea name="desc" rows="3" placeholder="Tipo de inmueble, estado, habitaciones amuebladas, gastos incluidos…"></textarea></div>
          <div class="f full">
            <label class="check-row">
              <input type="checkbox" required>
              <span>Acepto que HABINZA trate mis datos para gestionar esta solicitud. <a href="legal/privacidad.html" target="_blank">Privacidad</a>.</span>
            </label>
          </div>
          <div class="f full">
            <button class="btn gold" type="submit" style="width:100%;font-size:16px;padding:16px">Enviar solicitud →</button>
          </div>
        </form>
        <p style="font-size:12px;color:var(--muted);text-align:center;margin-top:12px">Sin registro. Sin contraseña. Te contactamos directamente.</p>
      </div>
    </div>
  </div>
</section>

<footer class="pub">
  <div class="inner">
    <div class="cols">
      <div><a class="brand on-dark" href="index.html"><span class="logotype"><span class="name">HABINZA</span><span class="tagline">Living & Rooms</span></span></a></div>
      <div><h4>Legal</h4><a href="legal/terminos-intermediacion.html">Cómo trabajamos</a><a href="legal/privacidad.html">Privacidad</a><a href="legal/aviso-legal.html">Aviso legal</a></div>
    </div>
    <div class="bottom"><span>© 2026 HABINZA</span><span>No somos arrendadores. Los honorarios se pactan individualmente.</span></div>
  </div>
</footer>

<script src="assets/js/habinza.js"></script>
<script>
const $ = id => document.getElementById(id);
const ME = 'contacto@habinza.es'; // ← cambia a tu email real

$('leadForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  HABINZA.db.owners.push({
    id: HABINZA.uid(), userId: null, name: d.name, phone: d.phone, email: d.email,
    city: d.city, zone: d.zone||'', address: '', roomCount: +d.roomCount||1,
    conditions: 'Precio aprox. '+(d.price||'—')+' €/mes',
    availability: d.availability, docs: 'Pendiente',
    captureDate: HABINZA.todayISO(), status: 'Nuevo contacto',
    source: 'Landing propietarios',
    comms: [], notes: [{ date: HABINZA.todayISO(), text: d.desc||'' }],
    tasks: [{ id: HABINZA.uid(), title: 'Llamar para cualificar', due: HABINZA.todayISO(), done: false }],
    tags: []
  });
  HABINZA.save();
  const body = encodeURIComponent(`NUEVA SOLICITUD HABINZA\nNombre: ${d.name}\nTeléfono: ${d.phone}\nEmail: ${d.email}\nCiudad: ${d.city} · Zona: ${d.zone||'—'}\nHabitaciones: ${d.roomCount} · Precio: ${d.price||'—'} €/mes\nDisponibilidad: ${d.availability}\nDescripción: ${d.desc||'—'}`);
  window.location.href = `mailto:${ME}?subject=${encodeURIComponent('⭐ Nuevo propietario - HABINZA')}&body=${body}`;
  setTimeout(() => location.href='gracias.html', 1000);
};
</script>
</body>
</html>
```

---
## FILE: habinza/buscar.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Busca habitación en España. Habitaciones verificadas, proceso claro, 0€ de comisión. HABINZA.">
<title>Buscar habitación — HABINZA</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/habinza.css">
<style>
.search-hero { background:var(--ink); padding:60px 24px; text-align:center; }
.rooms-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; }
.empty-state { text-align:center; padding:60px 20px; }
.empty-state .icon { font-size:48px; margin-bottom:16px; }
@media(max-width:860px){ .rooms-grid{grid-template-columns:1fr 1fr} }
@media(max-width:580px){ .rooms-grid{grid-template-columns:1fr} }
</style>
</head>
<body>

<header class="nav-pub">
  <div class="inner">
    <a class="brand" href="index.html">
      <span class="logotype"><span class="name">HABINZA</span><span class="tagline">Living & Rooms</span></span>
    </a>
    <nav>
      <a href="propietarios.html">Tengo una habitación</a>
      <a href="entrar.html" class="btn sm light" style="margin-left:8px">Acceder</a>
    </nav>
  </div>
</header>

<section class="search-hero">
  <span style="font-size:11px;letter-spacing:2.5px;font-weight:700;text-transform:uppercase;color:var(--gold-l)">Para candidatos · 0€ de comisión</span>
  <h1 style="color:#fff;font-size:clamp(28px,5vw,46px);margin:16px auto 14px;max-width:600px">Encuentra tu habitación ideal</h1>
  <p style="color:rgba(255,255,255,.5);max-width:480px;margin:auto;font-size:15px;line-height:1.65">Dinos qué buscas y te presentamos habitaciones verificadas que encajan. Sin comisión de apertura.</p>
</section>

<section class="section-sm" style="background:var(--paper);border-bottom:1px solid var(--line)">
  <div class="wrap">
    <div class="card">
      <form id="searchForm">
        <div class="form-grid">
          <div class="f"><label>Ciudad</label><input name="city" placeholder="Madrid, Barcelona…" required></div>
          <div class="f"><label>Zona o barrio</label><input name="zones" placeholder="Chamberí, Eixample…"></div>
          <div class="f"><label>Presupuesto máx. (€/mes)</label><input name="budgetMax" type="number" min="0" required placeholder="650"></div>
          <div class="f"><label>Fecha de entrada</label><input name="date" type="date" required></div>
          <div class="f"><label>Duración</label>
            <select name="duration">
              <option>1-3 meses</option><option>3-6 meses</option><option selected>6-12 meses</option><option>Más de 12 meses</option>
            </select>
          </div>
          <div class="f"><label>Número de personas</label><input name="occupants" type="number" min="1" max="4" value="1"></div>
          <div class="f full"><label>Preferencias</label>
            <div class="feat-opts">
              <label><input type="checkbox" value="Amueblada"> Amueblada</label>
              <label><input type="checkbox" value="Wifi"> Wifi</label>
              <label><input type="checkbox" value="Baño privado"> Baño privado</label>
              <label><input type="checkbox" value="Ventana exterior"> Ventana exterior</label>
              <label><input type="checkbox" value="Aire acondicionado"> A/C</label>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:12px;margin-top:18px;flex-wrap:wrap">
          <button class="btn primary" type="submit">Ver habitaciones disponibles</button>
          <span class="muted" style="font-size:13px;align-self:center">0€ de comisión · Sin registro</span>
        </div>
      </form>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:22px">
      <div>
        <h2 style="font-size:22px" id="resultsTitle">Habitaciones verificadas</h2>
        <p class="muted" id="resultsCount" style="font-size:14px;margin-top:4px"></p>
      </div>
      <select id="sortBy" class="f" style="width:auto;padding:9px 14px;border:1px solid var(--line);border-radius:9px;background:#fff">
        <option value="match">Mejor coincidencia</option>
        <option value="price">Menor precio</option>
        <option value="avail">Disponible antes</option>
      </select>
    </div>
    <div class="rooms-grid" id="roomsGrid"></div>
    <div class="empty-state hidden" id="emptyState">
      <div class="icon">🏠</div>
      <h3>Todavía no hay habitaciones publicadas</h3>
      <p class="muted">En cuanto un propietario autorice y verifiquemos una que encaje, aparecerá aquí. Déjanos tu búsqueda y te avisamos.</p>
      <a class="btn primary" href="propietarios.html" style="margin-top:16px">¿Tienes una habitación? Publícala</a>
    </div>
  </div>
</section>

<!-- Modal solicitar info -->
<div class="modal" id="reqModal">
  <div class="modal-box">
    <div class="mhead"><h2>Solicitar información</h2><button class="btn xs light" onclick="HABINZA.$('reqModal').classList.remove('open')">✕</button></div>
    <p class="muted" style="margin-bottom:20px;font-size:14px">Te ponemos en contacto con HABINZA. 0€ de comisión.</p>
    <form id="reqForm" class="form-grid">
      <div class="f"><label>Tu nombre</label><input name="name" required></div>
      <div class="f"><label>Teléfono o email</label><input name="contact" required></div>
      <div class="f full"><label>Mensaje (opcional)</label><textarea name="msg" rows="2" placeholder="Cuéntanos algo sobre ti…"></textarea></div>
      <div class="f full"><label class="check-row"><input type="checkbox" required><span>Acepto la <a href="legal/privacidad.html" target="_blank">política de privacidad</a>.</span></label></div>
      <div class="f full"><button class="btn primary" type="submit" style="width:100%">Enviar solicitud</button></div>
    </form>
  </div>
</div>

<footer class="pub">
  <div class="inner">
    <div class="cols">
      <div><a class="brand on-dark" href="index.html"><span class="logotype"><span class="name">HABINZA</span><span class="tagline">Living & Rooms</span></span></a></div>
      <div><h4>Legal</h4><a href="legal/terminos-intermediacion.html">Cómo trabajamos</a><a href="legal/privacidad.html">Privacidad</a><a href="legal/aviso-legal.html">Aviso legal</a></div>
    </div>
    <div class="bottom"><span>© 2026 HABINZA · 0€ de comisión para candidatos</span></div>
  </div>
</footer>

<script src="assets/js/habinza.js"></script>
<script>
const $ = id => document.getElementById(id), esc = HABINZA.esc, euro = HABINZA.euro;
let currentSeeker = null, currentRoomId = null;

function renderRooms(seeker) {
  const rooms = HABINZA.db.rooms.filter(r => HABINZA.roomVisibleToSeekers(r));
  const sort = $('sortBy').value;
  const scored = rooms.map(r => ({ r, m: seeker ? HABINZA.match(seeker, r) : null }));
  if (sort === 'price') scored.sort((a,b) => a.r.rent - b.r.rent);
  else if (sort === 'avail') scored.sort((a,b) => (a.r.availableFrom||'').localeCompare(b.r.availableFrom||''));
  else scored.sort((a,b) => ((b.m&&b.m.pct)||0) - ((a.m&&a.m.pct)||0));

  $('resultsCount').textContent = rooms.length + ' habitación' + (rooms.length!==1?'es':'') + ' disponible' + (rooms.length!==1?'s':'');

  if (!rooms.length) {
    $('roomsGrid').innerHTML = '';
    $('emptyState').classList.remove('hidden');
    return;
  }
  $('emptyState').classList.add('hidden');
  $('roomsGrid').innerHTML = scored.map(({r, m}) => `
    <div class="room-card">
      <div class="photo">
        ${(r.photos&&r.photos[0]) ? `<img src="${esc(r.photos[0])}" alt="habitación en ${esc(r.zone)}">` : ''}
        <span class="badge-ver">✓ Verificada</span>
        ${m&&m.pct>=70 ? `<span style="position:absolute;top:12px;right:12px;background:var(--gold);color:#fff;font-size:10px;font-weight:700;padding:4px 9px;border-radius:20px">${m.pct}% match</span>` : ''}
      </div>
      <div class="info">
        <div class="location">${esc(r.city||'España')}</div>
        <div class="title-row">
          <span class="zone">${esc(r.zone)}</span>
          <span class="price">${euro(r.rent)}<small>/mes</small></span>
        </div>
        <div class="tags">${(r.features||[]).slice(0,3).map(f=>`<span class="tag">${esc(f)}</span>`).join('')}
          <span class="tag">${esc(r.type)}</span>
          ${r.deposit ? `<span class="tag">Fianza ${euro(r.deposit)}</span>` : ''}
        </div>
        ${r.desc ? `<p class="muted" style="font-size:13px;margin:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${esc(r.desc)}</p>` : ''}
        ${m&&m.unmet&&m.unmet.length ? `<p style="font-size:12px;color:var(--muted)">⚠ ${esc(m.unmet[0])}</p>` : ''}
        <div style="font-size:13px;color:var(--muted)">Disponible desde ${HABINZA.fmtDate(r.availableFrom)}</div>
        <div class="cta-row">
          <button class="btn sm primary" onclick="openReq('${r.id}')">Me interesa</button>
        </div>
      </div>
    </div>`).join('');
}

$('sortBy').onchange = () => renderRooms(currentSeeker);

$('searchForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const feats = [...document.querySelectorAll('.feat-opts input:checked')].map(i => i.value);
  currentSeeker = {
    zones: d.zones||'', zone: d.zones||'', city: d.city||'',
    budgetMax: +d.budgetMax||0, budgetMin: 0,
    date: d.date, duration: d.duration, occupants: +d.occupants||1,
    prefs: { features: feats }, convivencia: {}
  };
  renderRooms(currentSeeker);
  document.getElementById('resultsTitle').scrollIntoView({behavior:'smooth', block:'start'});
};

function openReq(roomId) {
  currentRoomId = roomId;
  HABINZA.$('reqModal').classList.add('open');
  $('reqForm').reset();
}
$('reqForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const r = HABINZA.db.rooms.find(x => x.id === currentRoomId);
  HABINZA.db.seekers.push({
    id: HABINZA.uid(), userId: null, name: d.name,
    phone: /@/.test(d.contact) ? '' : d.contact,
    email: /@/.test(d.contact) ? d.contact : '',
    budgetMin: 0, budgetMax: currentSeeker ? currentSeeker.budgetMax : 0,
    zones: currentSeeker ? currentSeeker.zones : '',
    zone: currentSeeker ? currentSeeker.zones : '',
    city: currentSeeker ? currentSeeker.city : '',
    date: currentSeeker ? currentSeeker.date : '',
    duration: currentSeeker ? currentSeeker.duration : '',
    occupants: currentSeeker ? currentSeeker.occupants : 1,
    prefs: currentSeeker ? currentSeeker.prefs : {},
    convivencia: {}, status: 'Candidato interesado',
    proposedRooms: [currentRoomId], history: [], tags: [], source: 'Landing búsqueda'
  });
  if (currentRoomId) HABINZA.recordPresentation(currentRoomId, HABINZA.db.seekers[HABINZA.db.seekers.length-1].id);
  HABINZA.save();
  HABINZA.$('reqModal').classList.remove('open');
  HABINZA.toast('¡Listo! Nos ponemos en contacto contigo en breve.');
};

renderRooms(null);
</script>
</body>
</html>
```

---
## FILE: habinza/admin.html (CRM privado — comisión invisible)
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>CRM — HABINZA</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/habinza.css">
<style>
body { background: #0D1520; }
#gate { max-width:400px; margin:100px auto; padding:0 20px; }
.crm-page { display:none; } .crm-page.active { display:block; }
.toolbar { display:flex; gap:10px; margin-bottom:14px; flex-wrap:wrap; }
.toolbar input, .toolbar select { padding:9px 13px; border:1.5px solid var(--line); border-radius:9px; background:#fff; font-size:13.5px; }
.hist-line { font-size:13px; padding:8px 0; border-bottom:1px solid var(--line); }
.hist-line:last-child { border:0; }
.match-explain { font-size:12px; color:var(--muted); margin:4px 0; }
.match-incompat { color:var(--red); font-size:12px; }
.deals-table td:nth-child(6), .deals-table td:nth-child(7), .deals-table td:nth-child(8) { font-weight:700; }
</style>
</head>
<body>

<!-- VALLA -->
<div id="gate" class="hidden">
  <div class="card">
    <div style="font-family:'Playfair Display',serif;font-size:22px;color:var(--ink);margin-bottom:6px">HABINZA</div>
    <p class="muted" style="font-size:13px;margin-bottom:20px">Panel privado de gestión. Solo tú tienes acceso.</p>
    <form id="gateForm" class="form-grid">
      <div class="f full"><label>PIN de administrador</label><input id="gatePin" type="password" inputmode="numeric" autofocus placeholder="4-8 dígitos"></div>
      <div id="gateHint" style="font-size:12px;color:var(--muted);margin:-4px 0 4px"></div>
      <div class="f full"><button class="btn gold" type="submit" style="width:100%;font-size:16px">Entrar →</button></div>
    </form>
  </div>
</div>

<!-- CRM -->
<div id="panel" class="crm-layout hidden">
  <aside class="crm-side">
    <div class="crm-logo">HABINZA<small>CRM PRIVADO</small></div>
    <div class="crm-nav" id="crmNav">
      <button class="active" data-page="dashboard">🏠 Panel</button>
      <button data-page="owners">👤 Propietarios</button>
      <button data-page="rooms">🏠 Habitaciones</button>
      <button data-page="seekers">🔍 Candidatos</button>
      <button data-page="funnel">📊 Embudo</button>
      <button data-page="matches">⚡ Matching</button>
      <button data-page="visits">📅 Visitas</button>
      <button data-page="deals">💰 Operaciones</button>
      <button data-page="finance">📈 Finanzas</button>
      <button data-page="tasks">✅ Tareas</button>
      <button data-page="settings">⚙ Ajustes</button>
    </div>
    <div class="foot">Datos locales (este navegador)<br><a href="index.html">Ver web →</a></div>
  </aside>
  <main>
    <div class="crm-top">
      <span style="font-size:14px">HABINZA / <b id="crumb">Panel</b></span>
      <button class="btn xs danger" onclick="HABINZA.logout()">Salir</button>
    </div>
    <div class="crm-content">

      <!-- PANEL -->
      <section class="crm-page active" id="dashboard">
        <div class="crm-head">
          <div><h1>Panel de control</h1></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm light" onclick="HABINZA.seedDemo();render()">＋ Demo</button>
            <button class="btn sm gold" onclick="newEntry('owner')">＋ Propietario</button>
          </div>
        </div>
        <div class="kpi-grid" id="kpis"></div>
        <div class="grid2" style="margin-top:16px">
          <div class="card"><h3 style="font-size:16px;margin-bottom:14px">Facturación mensual (cobrado)</h3><div id="monthBars"></div></div>
          <div class="card"><h3 style="font-size:16px;margin-bottom:14px">Embudo de propietarios</h3><div id="funnelBars"></div></div>
        </div>
        <div class="grid2" style="margin-top:16px">
          <div class="card"><h3 style="font-size:16px;margin-bottom:12px">Pendientes de revisión</h3><div id="pendingList"></div></div>
          <div class="card"><h3 style="font-size:16px;margin-bottom:12px">Honorarios por zona</h3><div id="zoneRev"></div></div>
        </div>
        <div class="notice" style="margin-top:16px">Los datos viven en este navegador. Exporta backups regularmente. Los importes son estimaciones internas, no contabilidad oficial.</div>
      </section>

      <!-- PROPIETARIOS -->
      <section class="crm-page" id="owners">
        <div class="crm-head"><div><h1>Propietarios</h1></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm light" onclick="dupCheck('owner')">🔍 Duplicados</button>
            <button class="btn sm light" onclick="exportCSV('owners')">↓ CSV</button>
            <button class="btn sm gold" onclick="newEntry('owner')">＋ Añadir</button>
          </div>
        </div>
        <div class="toolbar">
          <input id="qO" placeholder="Buscar…" oninput="render()">
          <select id="fO" onchange="render()"><option value="">Todos los estados</option></select>
        </div>
        <div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Ciudad</th><th>Teléfono</th><th>Email</th><th>Hab.</th><th>Estado</th><th>Próx. acción</th><th>Captación</th><th></th></tr></thead><tbody id="ownerRows"></tbody></table></div>
      </section>

      <!-- HABITACIONES -->
      <section class="crm-page" id="rooms">
        <div class="crm-head"><div><h1>Habitaciones</h1></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm light" onclick="exportCSV('rooms')">↓ CSV</button>
            <button class="btn sm gold" onclick="newEntry('room')">＋ Añadir</button>
          </div>
        </div>
        <div class="toolbar">
          <select id="fR" onchange="render()"><option value="">Todos</option><option>Pendiente</option><option>Disponible</option><option>Reservada</option><option>Alquilada</option></select>
        </div>
        <div class="tablewrap"><table><thead><tr><th>Ref.</th><th>Zona/Ciudad</th><th>Renta</th><th>Tipo</th><th>Propietario</th><th>Verif.</th><th>Vistas</th><th>Estado</th><th></th></tr></thead><tbody id="roomRows"></tbody></table></div>
        <div class="grid2" style="margin-top:16px">
          <div class="card"><h3 style="font-size:16px;margin-bottom:12px">Paquetes Visibilidad+</h3><div id="boostList"></div></div>
          <div class="card"><h3 style="font-size:16px;margin-bottom:12px">Presentaciones</h3><p style="font-size:13px" id="presInfo"></p></div>
        </div>
      </section>

      <!-- CANDIDATOS -->
      <section class="crm-page" id="seekers">
        <div class="crm-head"><div><h1>Candidatos</h1></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm light" onclick="dupCheck('seeker')">🔍 Duplicados</button>
            <button class="btn sm light" onclick="exportCSV('seekers')">↓ CSV</button>
            <button class="btn sm gold" onclick="newEntry('seeker')">＋ Añadir</button>
          </div>
        </div>
        <div class="toolbar"><input id="qS" placeholder="Buscar…" oninput="render()">
          <select id="fS" onchange="render()"><option value="">Todos los estados</option></select>
        </div>
        <div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Contacto</th><th>Zonas</th><th>Presupuesto</th><th>Entrada</th><th>Estado</th><th>Propuestas</th><th></th></tr></thead><tbody id="seekerRows"></tbody></table></div>
      </section>

      <!-- EMBUDO -->
      <section class="crm-page" id="funnel">
        <div class="crm-head"><div><h1>Embudo comercial</h1></div>
          <div class="toolbar"><button class="btn sm light active" id="fnOwn" onclick="fnTab('owner')">Propietarios</button><button class="btn sm light" id="fnSeek" onclick="fnTab('seeker')">Candidatos</button></div>
        </div>
        <div class="card"><div id="funnelDetail"></div></div>
      </section>

      <!-- MATCHING -->
      <section class="crm-page" id="matches">
        <div class="crm-head">
          <div><h1>Matching</h1><p class="muted" style="font-size:13px">Criterios objetivos. Puntuación orientativa.</p></div>
          <select id="mSort" onchange="render()" style="padding:9px 14px;border:1.5px solid var(--line);border-radius:9px;background:#fff">
            <option value="match">Mejor coincidencia</option><option value="price">Precio</option><option value="avail">Disponibilidad</option>
          </select>
        </div>
        <div class="grid3" id="matchCards"></div>
      </section>

      <!-- VISITAS -->
      <section class="crm-page" id="visits">
        <div class="crm-head"><div><h1>Visitas</h1></div>
          <button class="btn sm gold" onclick="newEntry('visit')">＋ Concertar</button></div>
        <div class="tablewrap"><table><thead><tr><th>Fecha</th><th>Hora</th><th>Candidato</th><th>Habitación</th><th>Cand.</th><th>Prop.</th><th>Contacto</th><th></th></tr></thead><tbody id="visitRows"></tbody></table></div>
      </section>

      <!-- OPERACIONES -->
      <section class="crm-page" id="deals">
        <div class="crm-head"><div><h1>Operaciones</h1><p class="muted" style="font-size:13px">Los honorarios son internos. No se muestran a propietarios ni candidatos.</p></div>
          <button class="btn sm gold" onclick="newEntry('deal')">＋ Nueva</button></div>
        <div class="tablewrap"><table class="deals-table"><thead><tr><th>Candidato</th><th>Habitación</th><th>Renta</th><th>Inicio</th><th>Estado</th><th>Honorario inicial</th><th>Honorario perm.</th><th>Cobrado</th><th></th></tr></thead><tbody id="dealRows"></tbody></table></div>
      </section>

      <!-- FINANZAS -->
      <section class="crm-page" id="finance">
        <div class="crm-head"><div><h1>Finanzas</h1></div></div>
        <div class="kpi-grid" id="finKpi"></div>
        <div class="grid2" style="margin-top:16px">
          <div class="card">
            <h3 style="font-size:17px;margin-bottom:16px">Calculadora de honorarios</h3>
            <div class="form-grid">
              <div class="f"><label>Renta mensual (€)</label><input id="cRent" type="number" value="500" oninput="calc()"></div>
              <div class="f"><label>Operaciones previstas</label><input id="cOps" type="number" value="3" oninput="calc()"></div>
              <div class="f"><label>Comisión inicial (%)</label><input id="cFirst" type="number" oninput="calc()"></div>
              <div class="f"><label>Comisión permanencia (%)</label><input id="cStay" type="number" oninput="calc()"></div>
              <div class="f"><label>Meses permanencia</label><input id="cMonths" type="number" value="3" oninput="calc()"></div>
            </div>
            <hr class="divider">
            <div class="kpi-grid" style="grid-template-columns:1fr 1fr;gap:12px;margin-top:4px">
              <div class="kpi-card"><div class="label">Inicial / op.</div><div class="value" id="cInit">—</div></div>
              <div class="kpi-card"><div class="label">Perm. / op.</div><div class="value" id="cCond">—</div></div>
              <div class="kpi-card"><div class="label">Total / op.</div><div class="value" id="cTotal">—</div></div>
              <div class="kpi-card"><div class="label">Ingresos est.</div><div class="value" id="cIncome" style="color:var(--green)">—</div></div>
            </div>
            <div class="notice" style="margin-top:14px">Estimaciones internas. Los honorarios deben estar pactados por escrito con cada propietario. No son contabilidad oficial. Recuerda emitir factura.</div>
          </div>
          <div class="card">
            <h3 style="font-size:17px;margin-bottom:14px">Cobros registrados</h3>
            <div id="payList"></div>
            <button class="btn xs light" onclick="exportCSV('payments')" style="margin-top:10px">↓ CSV cobros</button>
          </div>
        </div>
      </section>

      <!-- TAREAS -->
      <section class="crm-page" id="tasks">
        <div class="crm-head"><div><h1>Tareas y recordatorios</h1></div>
          <button class="btn sm gold" onclick="newEntry('task')">＋ Tarea</button></div>
        <div class="grid2">
          <div class="card"><h3 style="font-size:16px;margin-bottom:12px">Pendientes</h3><div id="taskOpen"></div></div>
          <div class="card"><h3 style="font-size:16px;margin-bottom:12px">Completadas</h3><div id="taskDone"></div></div>
        </div>
      </section>

      <!-- AJUSTES -->
      <section class="crm-page" id="settings">
        <div class="crm-head"><div><h1>Ajustes</h1></div></div>
        <div class="grid2">
          <div class="card">
            <h3 style="font-size:17px;margin-bottom:16px">Tu negocio</h3>
            <form id="setForm" class="form-grid">
              <div class="f"><label>Bizum (tu número)</label><input name="bizum" id="sBizum" placeholder="+34 600 000 000"></div>
              <div class="f"><label>Email de contacto</label><input name="email" id="sEmail" type="email"></div>
              <div class="f"><label>Comisión inicial (%)</label><input name="feeFirstPct" id="sFirst" type="number"></div>
              <div class="f"><label>Comisión permanencia (%)</label><input name="feeStayPct" id="sStay" type="number"></div>
              <div class="f"><label>Meses permanencia</label><input name="stayMonths" id="sMonths" type="number"></div>
              <div class="f"><label>Vistas base (gratis)</label><input name="baseViews" id="sBase" type="number"></div>
              <div class="f"><label>Precio Visibilidad+ (€)</label><input name="boostPrice" id="sBoostP" type="number"></div>
              <div class="f"><label>Vistas por paquete</label><input name="boostViews" id="sBoostV" type="number"></div>
              <div class="f full"><button class="btn gold" type="submit" style="width:100%">Guardar</button></div>
            </form>
          </div>
          <div class="card">
            <h3 style="font-size:17px;margin-bottom:16px">Pesos del matching</h3>
            <form id="wForm" class="form-grid">
              <div class="f"><label>Presupuesto</label><input name="budget" type="number"></div>
              <div class="f"><label>Zona</label><input name="zone" type="number"></div>
              <div class="f"><label>Fecha</label><input name="date" type="number"></div>
              <div class="f"><label>Duración</label><input name="duration" type="number"></div>
              <div class="f"><label>Ocupantes</label><input name="occupants" type="number"></div>
              <div class="f"><label>Características</label><input name="features" type="number"></div>
              <div class="f"><label>Preferencias</label><input name="prefs" type="number"></div>
              <div class="f full"><button class="btn light" type="submit" style="width:100%">Actualizar pesos</button></div>
            </form>
          </div>
        </div>
        <div class="grid2" style="margin-top:16px">
          <div class="card">
            <h3 style="font-size:17px;margin-bottom:14px">Respaldo de datos</h3>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button class="btn sm light" onclick="HABINZA.exportJSON()">↓ Exportar JSON</button>
              <label class="btn sm light">↑ Importar<input type="file" id="importFile" accept=".json" hidden></label>
              <button class="btn sm danger" onclick="if(confirm('¿Borrar TODOS los datos?')){localStorage.removeItem('habinza_v3');location.reload()}">Borrar todo</button>
            </div>
          </div>
          <div class="card">
            <h3 style="font-size:17px;margin-bottom:14px">Cambiar PIN</h3>
            <form id="pinForm" class="form-grid">
              <div class="f full"><label>Nuevo PIN (4-8 dígitos)</label><input id="newPin" type="password" inputmode="numeric"></div>
              <div class="f full"><button class="btn light" type="submit" style="width:100%">Actualizar PIN</button></div>
            </form>
          </div>
        </div>
      </section>

    </div><!-- /crm-content -->
  </main>
</div>

<!-- Modal alta -->
<div class="modal" id="modal"><div class="modal-box">
  <div class="mhead"><h2 id="modalTitle">—</h2><button class="btn xs light" onclick="HABINZA.$('modal').classList.remove('open')">✕</button></div>
  <form id="form" class="form-grid" style="margin-top:4px"></form>
</div></div>

<!-- Modal cobro -->
<div class="modal" id="payModal"><div class="modal-box">
  <div class="mhead"><h2>Registrar cobro</h2><button class="btn xs light" onclick="HABINZA.$('payModal').classList.remove('open')">✕</button></div>
  <div id="payDetail" class="notice" style="margin-bottom:16px"></div>
  <form id="payForm" class="form-grid">
    <div class="f"><label>Importe (€)</label><input name="amount" type="number" min="0" step="0.01" required></div>
    <div class="f"><label>Fecha</label><input name="date" type="date" required></div>
    <div class="f full"><label>Método</label><select name="method"><option>Bizum</option><option>Transferencia</option><option>Efectivo</option></select></div>
    <div class="f full"><button class="btn gold" type="submit" style="width:100%">Registrar cobro</button></div>
  </form>
</div></div>

<script src="assets/js/habinza.js"></script>
<script>
const $ = id => document.getElementById(id), esc = HABINZA.esc, euro = HABINZA.euro, db = HABINZA.db;
let current = '', fnMode = 'owner';

(async function() {
  if (HABINZA.isAdmin()) { $('gate').classList.add('hidden'); $('panel').classList.remove('hidden'); boot(); return; }
  $('gate').classList.remove('hidden');
  $('gateHint').textContent = HABINZA.adminPinSet() ? 'Introduce tu PIN.' : 'Primer uso: escribe un PIN (4-8 dígitos) para crearlo.';
})();

$('gateForm').onsubmit = async e => {
  e.preventDefault();
  const pin = $('gatePin').value.trim();
  if (!HABINZA.adminPinSet()) {
    if (!await HABINZA.setAdminPin(pin)) return HABINZA.toast('PIN no válido (4-8 dígitos).');
    HABINZA.toast('PIN creado.');
  } else if (!await HABINZA.adminLogin(pin)) return HABINZA.toast('PIN incorrecto.');
  $('gate').classList.add('hidden'); $('panel').classList.remove('hidden'); boot();
};

function boot() {
  const s = db.settings, w = s.weights;
  ['Bizum','Email','First','Stay','Months','Base','BoostP','BoostV'].forEach(k => {
    const map = {Bizum:'bizum',Email:'email',First:'feeFirstPct',Stay:'feeStayPct',Months:'stayMonths',Base:'baseViews',BoostP:'boostPrice',BoostV:'boostViews'};
    const el = $('s'+k); if(el) el.value = s[map[k]]||'';
  });
  if(w) Object.keys(w).forEach(k => { const el = $('wForm')[k]; if(el) el.value = w[k]||0; });
  $('cFirst').value = s.feeFirstPct; $('cStay').value = s.feeStayPct;
  fillSelects(); render(); calc();
}

function fillSelects() {
  const opts = HABINZA.STAGES.map(s => `<option>${s}</option>`).join('');
  $('fO').innerHTML = '<option value="">Todos</option>' + opts;
  $('fS').innerHTML = '<option value="">Todos</option>' + opts;
}

/* ═══════════════════ RENDER ═══════════════════ */
function render() {
  const fin = HABINZA.financeSummary();
  $('kpis').innerHTML = `
    <div class="kpi-card"><div class="label">Cobrado</div><div class="value" style="color:var(--green)">${euro(fin.collected)}</div></div>
    <div class="kpi-card"><div class="label">Devengado</div><div class="value">${euro(fin.accrued)}</div></div>
    <div class="kpi-card"><div class="label">Previsto</div><div class="value">${euro(fin.expected)}</div></div>
    <div class="kpi-card"><div class="label">Conversión</div><div class="value">${HABINZA.conversion('owner')}%</div></div>`;

  const months = HABINZA.monthly(); const mk = Object.keys(months).sort();
  const mmx = Math.max(1, ...mk.map(k=>months[k]));
  $('monthBars').innerHTML = mk.map(k => `<div class="bar-row"><span>${k}</span><div class="bar"><span style="width:${months[k]/mmx*100}%"></span></div><b>${euro(months[k])}</b></div>`).join('') || '<p class="muted" style="font-size:13px">Sin cobros aún.</p>';

  const fc = HABINZA.funnelCount('owner'); const fmx = Math.max(1,...Object.values(fc));
  $('funnelBars').innerHTML = HABINZA.STAGES.filter(s=>fc[s]).map(s=>`<div class="bar-row"><span style="font-size:11px">${s}</span><div class="bar"><span style="width:${fc[s]/fmx*100}%"></span></div><b>${fc[s]}</b></div>`).join('');

  const pend = [...db.rooms.filter(r=>!r.verified).map(r=>`◻ Verificar habitación ${esc(r.zone)}`),
    ...db.boostOrders.filter(b=>b.status.includes('Pendiente')).map(b=>`💳 Activar Visibilidad+ ${euro(b.price)}`),
    ...db.visits.filter(v=>!(v.confirmed&&v.ownerConfirmed)).map(v=>`📅 Visita ${v.date} sin doble confirmar`),
    ...db.tasks.filter(t=>!t.done).map(t=>`✅ ${esc(t.title)}`)];
  $('pendingList').innerHTML = pend.map(p=>`<div style="font-size:13px;padding:5px 0;border-bottom:1px solid var(--line)">${p}</div>`).join('') || '<p class="muted" style="font-size:13px">Nada pendiente.</p>';

  const zones = {}; db.deals.filter(d=>/Contrato|cerrada|cobrados/i.test(d.status)).forEach(d=>{const r=db.rooms.find(x=>x.id===d.roomId)||{zone:d.room||'—'};zones[r.zone||'—']=(zones[r.zone||'—']||0)+HABINZA.feeFor(d.rent).total;});
  const zmx = Math.max(1,...Object.values(zones));
  $('zoneRev').innerHTML = Object.entries(zones).map(([z,v])=>`<div class="bar-row"><span>${esc(z)}</span><div class="bar"><span style="width:${v/zmx*100}%"></span></div><b>${euro(v)}</b></div>`).join('') || '<p class="muted" style="font-size:13px">Sin operaciones devengadas.</p>';

  // Propietarios
  const qo = ($('qO').value||'').toLowerCase(), fo = $('fO').value;
  $('ownerRows').innerHTML = db.owners.filter(o=>(!qo||(o.name+' '+(o.city||'')+' '+(o.email||'')).toLowerCase().includes(qo))&&(!fo||o.status===fo))
    .map(o=>`<tr><td><a href="#" onclick="detail('owner','${o.id}');return false">${esc(o.name)}</a>${(o.tags||[]).some(t=>t==='DEMO')?'<span class="pill pend" style="margin-left:6px;font-size:10px">DEMO</span>':''}</td>
    <td>${esc(o.city||'—')}</td><td>${esc(o.phone||'—')}</td><td>${esc(o.email||'—')}</td>
    <td>${db.rooms.filter(r=>r.ownerId===o.id).length}</td>
    <td><span class="pill ${o.status==='Operación cerrada'?'':o.status==='Perdido'?'alert':''}">${esc(o.status||'')}</span></td>
    <td style="font-size:12px">${esc(o.nextAction||'—')}</td><td style="font-size:12px">${HABINZA.fmtDate(o.captureDate)}</td>
    <td><button class="act" onclick="newEntry('owner','${o.id}')">✎</button><button class="act r" onclick="del('owners','${o.id}')">✕</button></td></tr>`)
    .join('') || '<tr><td colspan="9" class="muted">Sin propietarios.</td></tr>';

  // Habitaciones
  const fr = $('fR').value;
  $('roomRows').innerHTML = db.rooms.map((r,i)=>{
    if(fr==='Pendiente'&&r.verified) return '';
    if(fr&&fr!=='Pendiente'&&(r.status||'Disponible')!==fr) return '';
    const own = db.owners.find(o=>o.id===r.ownerId);
    const left = (r.credits||0)-(r.usedCredits||0);
    return `<tr>
      <td>${esc(r.ref||'HB-'+String(i+1).padStart(4,'0'))}${(r.tags||[]).some(t=>t==='DEMO')?'<span class="pill pend" style="margin-left:6px;font-size:10px">DEMO</span>':''}</td>
      <td>${esc(r.zone)}${r.city?', '+esc(r.city):''}</td><td>${euro(r.rent)}</td><td>${esc(r.type)}</td>
      <td>${esc(own?own.name:'—')}</td>
      <td>${r.verified?'<span class="pill">✓</span>':'<span class="pill pend">No</span>'}</td>
      <td><b>${left}</b>/${r.credits||0}</td>
      <td><span class="pill ${(r.status||'Disponible')==='Disponible'?'':'off'}">${r.verified?esc(r.status||'Disponible'):'Pendiente'}</span></td>
      <td>
        <button class="act ${r.verified?'r':'g'}" onclick="toggleVerify('${r.id}')">${r.verified?'Retirar':'Verificar'}</button>
        <button class="act" onclick="addCredits('${r.id}')" title="Añadir 10 vistas">+👁</button>
        <button class="act r" onclick="del('rooms','${r.id}')">✕</button>
      </td></tr>`;
  }).join('') || '<tr><td colspan="9" class="muted">Sin habitaciones.</td></tr>';

  $('boostList').innerHTML = db.boostOrders.map(b=>{const r=db.rooms.find(x=>x.id===b.roomId);return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px"><div><b>${esc(r?r.zone:'—')}</b> · +${b.views} · ${HABINZA.fmtDate(b.date)}<br><small class="muted">${euro(b.price)} · ${esc(b.status)}</small></div>${b.status.includes('Pendiente')?`<button class="act g" onclick="activateBoost('${b.id}')">✓ Activar</button>`:''}</div>`;}).join('')||'<p class="muted" style="font-size:13px">Sin solicitudes.</p>';
  const last5 = db.presentations.slice(-5).reverse();
  $('presInfo').innerHTML = db.presentations.length+' presentaciones registradas (soporte anti-salto).<br>'+last5.map(p=>{const s=db.seekers.find(x=>x.id===p.seekerId),r=db.rooms.find(x=>x.id===p.roomId);return `· ${esc(s?s.name:'?')} → ${esc(r?r.zone:'?')} (${HABINZA.fmtDate(p.date)})`;}).join('<br>');

  // Candidatos
  const qs = ($('qS').value||'').toLowerCase(), fs = $('fS').value;
  $('seekerRows').innerHTML = db.seekers.filter(s=>(!qs||(s.name+' '+(s.zones||s.zone||'')).toLowerCase().includes(qs))&&(!fs||s.status===fs))
    .map(s=>`<tr>
      <td><a href="#" onclick="detail('seeker','${s.id}');return false">${esc(s.name)}</a>${(s.tags||[]).some(t=>t==='DEMO')?'<span class="pill pend" style="margin-left:6px;font-size:10px">DEMO</span>':''}</td>
      <td style="font-size:12px">${esc(s.phone||s.email||'—')}</td>
      <td>${esc(s.zones||s.zone||'—')}</td>
      <td>${euro(s.budgetMin||0)}–${euro(s.budgetMax||s.budget||0)}</td>
      <td>${HABINZA.fmtDate(s.date)}</td>
      <td><span class="pill">${esc(s.status||'')}</span></td>
      <td>${(db.presentations.filter(p=>p.seekerId===s.id)).length}</td>
      <td><button class="act" onclick="newEntry('seeker','${s.id}')">✎</button><button class="act r" onclick="del('seekers','${s.id}')">✕</button></td></tr>`)
    .join('') || '<tr><td colspan="8" class="muted">Sin candidatos.</td></tr>';

  renderFunnel(); renderMatches();

  // Visitas
  $('visitRows').innerHTML = db.visits.map(v=>{const s=db.seekers.find(x=>x.id===v.seekerId),r=db.rooms.find(x=>x.id===v.roomId);const both=v.confirmed&&v.ownerConfirmed;
    return `<tr><td>${esc(v.date)}</td><td>${esc(v.time)}</td><td>${esc(s?s.name:'—')}</td><td>${esc(r?r.zone+' · '+r.type:'—')}</td>
    <td>${v.confirmed?'✓':'—'}</td><td>${v.ownerConfirmed?'✓':'—'}</td>
    <td>${both?'<span class="pill">Desbloqueado</span>':'<span class="pill off">Bloqueado</span>'}</td>
    <td><button class="act ${v.confirmed?'r':'g'}" onclick="tvis('${v.id}','confirmed')">${v.confirmed?'−':'✓'}</button>
    <button class="act ${v.ownerConfirmed?'r':'g'}" onclick="tvis('${v.id}','ownerConfirmed')">${v.ownerConfirmed?'−':'✓'}</button></td></tr>`;
  }).join('') || '<tr><td colspan="8" class="muted">Sin visitas.</td></tr>';

  // Operaciones — honorarios SOLO visibles aquí, nunca en la web pública
  $('dealRows').innerHTML = db.deals.map(d=>{
    const f = HABINZA.feeFor(d.rent);
    const paid = db.payments.filter(p=>p.dealId===d.id).reduce((a,p)=>a+(+p.amount||0),0);
    return `<tr><td>${esc(d.name)}</td><td>${esc(d.room||'')}</td><td>${euro(d.rent)}</td><td>${esc(d.date)}</td>
    <td><span class="pill">${esc(d.status)}</span></td>
    <td>${euro(f.initial)}</td><td>${euro(f.conditional)}</td>
    <td>${euro(paid)}${paid<f.total?'<span style="font-size:11px;color:var(--red)"> / '+euro(f.total)+'</span>':' <span style="color:var(--green)">✓</span>'}</td>
    <td><button class="act g" onclick="openPay('${d.id}')">€ Cobrar</button><button class="act r" onclick="del('deals','${d.id}')">✕</button></td></tr>`;
  }).join('') || '<tr><td colspan="9" class="muted">Sin operaciones.</td></tr>';

  // Finanzas
  const fin2 = HABINZA.financeSummary();
  $('finKpi').innerHTML = `
    <div class="kpi-card"><div class="label">Previsto</div><div class="value">${euro(fin2.expected)}</div><div class="delta">Funnel</div></div>
    <div class="kpi-card"><div class="label">Devengado</div><div class="value">${euro(fin2.accrued)}</div><div class="delta">Con contrato</div></div>
    <div class="kpi-card"><div class="label">Cobrado</div><div class="value" style="color:var(--green)">${euro(fin2.collected)}</div><div class="delta">Efectivo</div></div>
    <div class="kpi-card"><div class="label">Por cobrar</div><div class="value" style="color:var(--gold)">${euro(Math.max(0,fin2.accrued-fin2.collected))}</div><div class="delta">Pendiente</div></div>`;
  $('payList').innerHTML = db.payments.map(p=>`<div style="display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line);font-size:13px"><div><b>${euro(p.amount)}</b> · ${esc(p.method)} · ${esc(p.date)}</div><span class="pill">Cobrado</span></div>`).join('') || '<p class="muted" style="font-size:13px">Sin cobros registrados.</p>';

  // Tareas
  const trow = t => `<div style="display:flex;justify-content:space-between;align-items:flex-start;padding:9px 0;border-bottom:1px solid var(--line)">
    <div style="font-size:13.5px"><b>${esc(t.title)}</b><br><small class="muted">${t.entity?esc(t.entity)+' · ':''}vence ${HABINZA.fmtDate(t.due)}</small></div>
    <button class="act ${t.done?'r':'g'}" onclick="ttask('${t.id}')">${t.done?'Reabrir':'✓'}</button></div>`;
  $('taskOpen').innerHTML = db.tasks.filter(x=>!x.done).map(trow).join('') || '<p class="muted" style="font-size:13px">Nada pendiente.</p>';
  $('taskDone').innerHTML = db.tasks.filter(x=>x.done).map(trow).join('') || '<p class="muted" style="font-size:13px">—</p>';

  calc();
}

function renderFunnel() {
  const src = fnMode==='owner'?db.owners:db.seekers;
  const fc = HABINZA.funnelCount(fnMode);
  $('funnelDetail').innerHTML = HABINZA.STAGES.map(s=>{
    const list = src.filter(x=>x.status===s);
    return `<div style="margin:14px 0"><div style="display:flex;justify-content:space-between"><b style="font-size:13px">${s}</b><span class="muted" style="font-size:13px">${list.length}</span></div>
    <div class="bar" style="margin:5px 0"><span style="width:${Math.min(100,list.length/Math.max(1,src.length)*100)}%"></span></div>
    ${list.length?`<small class="muted" style="font-size:11.5px">${list.map(x=>esc(x.name)).join(' · ').slice(0,180)}</small>`:''}</div>`;
  }).join('');
}
function fnTab(m) { fnMode=m; $('fnOwn').classList.toggle('active',m==='owner'); $('fnSeek').classList.toggle('active',m!=='owner'); renderFunnel(); }

function renderMatches() {
  const avail = db.rooms.filter(r=>HABINZA.roomVisibleToSeekers(r));
  let arr = [];
  db.seekers.forEach(s=>avail.forEach(r=>{const m=HABINZA.match(s,r);if(m&&m.pct>0)arr.push({s,r,m});}));
  const sort = $('mSort').value;
  if(sort==='price') arr.sort((a,b)=>a.r.rent-b.r.rent);
  else if(sort==='avail') arr.sort((a,b)=>(a.r.availableFrom||'').localeCompare(b.r.availableFrom||''));
  else arr.sort((a,b)=>b.m.pct-a.m.pct);
  $('matchCards').innerHTML = arr.slice(0,24).map(({s,r,m})=>`
    <div class="card">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin-bottom:6px">${esc(s.name)} → ${esc(r.zone)}</div>
      <div style="font-family:'Playfair Display',serif;font-size:28px;font-weight:700;color:var(--green)">${m.pct}%</div>
      <b style="font-size:14px">${euro(r.rent)} · ${esc(r.type)}</b>
      <div class="match-explain">✓ ${esc(m.met.join(', ')||'—')}</div>
      <div class="match-explain" style="color:var(--ink)">${esc(m.why.slice(0,2).join(' · '))}</div>
      ${m.unmet.length?`<div class="match-explain">◦ ${esc(m.unmet[0])}</div>`:''}
      ${m.incompat.length?`<div class="match-incompat">⚠ ${esc(m.incompat[0])}</div>`:''}
      <div class="notice info" style="margin:8px 0 0;padding:8px 10px;font-size:12px"><b>Siguiente:</b> ${esc(m.nextStep)}</div>
      <button class="btn xs primary" style="margin-top:8px;width:100%" onclick="mVisit('${s.id}','${r.id}')">Concertar visita</button>
    </div>`).join('') || '<div class="card muted">Sin coincidencias. Verifica habitaciones y registra candidatos.</div>';
}

/* ═══ ACCIONES ═══ */
function tvis(id,f){const v=db.visits.find(x=>x.id===id);if(v){v[f]=!v[f];HABINZA.save();render();if(v.confirmed&&v.ownerConfirmed)HABINZA.toast('Contacto desbloqueado entre las partes.');}}
function ttask(id){const x=db.tasks.find(t=>t.id===id);if(x){x.done=!x.done;HABINZA.save();render();}}
function toggleVerify(id){const r=db.rooms.find(x=>x.id===id);if(r){r.verified=!r.verified;HABINZA.save();render();HABINZA.toast(r.verified?'Habitación verificada y publicada.':'Verificación retirada.');}}
function addCredits(id){const r=db.rooms.find(x=>x.id===id);if(r){r.credits=(r.credits||0)+10;HABINZA.save();render();HABINZA.toast('+10 vistas añadidas.');}}
function activateBoost(id){const b=db.boostOrders.find(x=>x.id===id);if(b){b.status='Activo (pagado)';const r=db.rooms.find(x=>x.id===b.roomId);if(r)r.credits=(r.credits||0)+b.views;HABINZA.save();render();HABINZA.toast('Visibilidad+ activada.');}}
function del(coll,id){if(!confirm('¿Eliminar este registro?'))return;HABINZA.db[coll]=HABINZA.db[coll].filter(x=>x.id!==id);HABINZA.save();render();}
function mVisit(sid,rid){const d=prompt('Fecha (AAAA-MM-DD)',HABINZA.todayISO());if(!d)return;const t=prompt('Hora (HH:MM)','18:00');if(!t)return;
  db.visits.push({id:HABINZA.uid(),seekerId:sid,roomId:rid,date:d,time:t,note:'Concertada desde CRM',confirmed:true,ownerConfirmed:true,by:'admin'});
  const s=db.seekers.find(x=>x.id===sid);if(s){s.status='Visita programada';if(!s.proposedRooms)s.proposedRooms=[];s.proposedRooms.push(rid);}
  const r=db.rooms.find(x=>x.id===rid);if(r)r.status='Reservada';
  HABINZA.recordPresentation(rid,sid);HABINZA.save();render();HABINZA.toast('Visita creada. Contacto desbloqueado.');}

function detail(kind,id){
  const x=(kind==='owner'?db.owners:kind==='seeker'?db.seekers:db.rooms).find(e=>e.id===id);
  if(!x)return;
  HABINZA.$('modalTitle').textContent=x.name||x.zone;
  const rows=kind==='owner'?[['Nombre',x.name],['Tel',x.phone],['Email',x.email],['Ciudad',x.city],['Dir',x.address],['Hab.',x.roomCount],['Condiciones',x.conditions],['Disponib.',x.availability],['Captación',HABINZA.fmtDate(x.captureDate)],['Estado',x.status],['Próx. acción',x.nextAction]]:kind==='seeker'?[['Nombre',x.name],['Contacto',(x.phone||'')+(x.email?` / ${x.email}`:'')],['Presupuesto',HABINZA.euro(x.budgetMin||0)+'–'+HABINZA.euro(x.budgetMax||x.budget||0)],['Zonas',x.zones||x.zone],['Entrada',HABINZA.fmtDate(x.date)],['Duración',x.duration],['Personas',x.occupants],['Estado',x.status]]:[['Ref',x.ref],['Zona',x.zone+' '+(x.city||'')],['Renta',HABINZA.euro(x.rent)],['Fianza',x.deposit?HABINZA.euro(x.deposit):'—'],['Gastos',x.utilitiesIncluded],['Tipo',x.type],['Verif.',x.verified?'Sí':'No'],['Vistas',(x.usedCredits||0)+'/'+(x.credits||0)],['Estado',x.status]];
  const comm=(x.comms||[]).map(c=>`<div class="hist-line"><small class="muted">${HABINZA.fmtDate(c.date)} · ${esc(c.channel||'nota')}</small><br>${esc(c.note||'')}</div>`).join('');
  HABINZA.$('form').innerHTML=`<div class="f full" style="grid-column:1/-1"><dl style="display:grid;grid-template-columns:120px 1fr;gap:6px 10px;font-size:13px;margin:0">${rows.map(([k,v])=>`<dt style="color:var(--muted);font-weight:700">${k}</dt><dd style="margin:0">${esc(String(v??'—'))}</dd>`).join('')}</dl></div>${comm?`<div class="f full" style="grid-column:1/-1"><p style="font-size:13px;font-weight:600;margin:0 0 6px">Historial</p>${comm}</div>`:''}
  <div class="f full"><label>Añadir nota</label><input id="noteText" placeholder="Nota interna…"></div>
  <div class="f full"><button class="btn sm primary" type="button" onclick="addNote('${kind}','${id}')">Registrar nota</button></div>`;
  HABINZA.$('modal').classList.add('open');
}
function addNote(kind,id){const t=$('noteText').value.trim();if(!t)return;const x=(kind==='owner'?db.owners:kind==='seeker'?db.seekers:db.rooms).find(e=>e.id===id);if(x){(x.comms=x.comms||[]).push({date:HABINZA.todayISO(),channel:'nota',note:t});HABINZA.save();HABINZA.toast('Nota registrada.');detail(kind,id);}};

function dupCheck(kind){const d=HABINZA.findDuplicates(kind);HABINZA.toast(d.length?d.length+' posible(s) duplicado(s). Revisa la consola.':'Sin duplicados.');d.forEach(([a,b])=>console.log('DUP:',a.name,'==',b.name));}
function exportCSV(k){if(k==='owners')HABINZA.downloadCSV('propietarios',db.owners,[['Nombre',o=>o.name],['Teléfono',o=>o.phone],['Email',o=>o.email],['Ciudad',o=>o.city],['Habitaciones',o=>db.rooms.filter(r=>r.ownerId===o.id).length],['Estado',o=>o.status],['Captación',o=>o.captureDate]]);
  if(k==='seekers')HABINZA.downloadCSV('candidatos',db.seekers,[['Nombre',s=>s.name],['Zonas',s=>s.zones||s.zone],['Presup.máx',s=>s.budgetMax||s.budget],['Entrada',s=>s.date],['Estado',s=>s.status]]);
  if(k==='rooms')HABINZA.downloadCSV('habitaciones',db.rooms,[['Ref',r=>r.ref],['Zona',r=>r.zone],['Renta',r=>r.rent],['Tipo',r=>r.type],['Verif.',r=>r.verified?'Sí':'No'],['Vistas usadas',r=>r.usedCredits||0]]);
  if(k==='payments')HABINZA.downloadCSV('cobros',db.payments,[['Importe',p=>p.amount],['Método',p=>p.method],['Fecha',p=>p.date]]);}

let payDeal=null;
function openPay(dealId){payDeal=db.deals.find(d=>d.id===dealId);if(!payDeal)return;
  const f=HABINZA.feeFor(payDeal.rent);
  HABINZA.$('payDetail').innerHTML=`<b>${esc(payDeal.name)}</b> · ${esc(payDeal.room)} · renta ${euro(payDeal.rent)}.<br>Honorarios pactados: <b>${euro(f.total)}</b> (inicial ${euro(f.initial)} + permanencia ${euro(f.conditional)}).<br>Pagar por Bizum al <b>${esc(db.settings.bizum||'configura en Ajustes')}</b>. Emite factura.`;
  const frm=HABINZA.$('payForm');frm.reset();frm.amount.value=f.initial.toFixed(2);frm.date.value=HABINZA.todayISO();
  HABINZA.$('payModal').classList.add('open');}
HABINZA.$('payForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  db.payments.push({id:HABINZA.uid(),dealId:payDeal&&payDeal.id,amount:+d.amount,method:d.method,date:d.date,dealName:payDeal?payDeal.name+' — '+payDeal.room:'',status:'Cobrado'});
  if(payDeal)payDeal.status='Honorarios cobrados';HABINZA.save();HABINZA.$('payModal').classList.remove('open');HABINZA.toast('Cobro registrado: '+euro(+d.amount));render();};

function calc(){const r=+$('cRent').value||0,ops=+$('cOps').value||1,first=r*(+$('cFirst').value||0)/100,cond=r*(+$('cMonths').value||3)*(+$('cStay').value||0)/100;
  $('cInit').textContent=euro(first);$('cCond').textContent=euro(cond);$('cTotal').textContent=euro(first+cond);$('cIncome').textContent=euro((first+cond)*ops);}

/* Alta genérica */
function newEntry(type, editId) {
  current=type;const isEdit=!!editId;
  HABINZA.$('modalTitle').textContent={owner:isEdit?'Editar propietario':'Nuevo propietario',room:'Nueva habitación',seeker:isEdit?'Editar candidato':'Nuevo candidato',deal:'Nueva operación',visit:'Nueva visita',task:'Nueva tarea'}[type];
  const f=(n,l,t='text',opts=[])=>`<div class="f"><label>${l}</label>${t==='select'?`<select name="${n}">${opts.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input name="${n}" type="${t}" required>`}</div>`;
  const ff=(n,l,t='text',opts=[])=>`<div class="f full"><label>${l}</label>${t==='select'?`<select name="${n}">${opts.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input name="${n}" type="${t}">`}</div>`;
  const stg=HABINZA.STAGES; let h='';
  if(type==='owner') h=f('name','Nombre')+f('phone','Teléfono','tel')+f('email','Email','email')+f('city','Ciudad')+f('roomCount','Nº habitaciones','number')+f('captureDate','Captación','date')+f('status','Estado','select',stg)+f('availability','Disponibilidad')+ff('nextAction','Próxima acción');
  if(type==='room') h=f('city','Ciudad')+f('zone','Zona')+f('rent','Renta (€)','number')+f('deposit','Fianza (€)','number')+f('availableFrom','Disponible desde','date')+f('type','Tipo','select',['Individual','Doble','Suite','Estudio'])+f('status','Estado','select',['Disponible','Reservada','Alquilada'])+f('ownerId','Propietario ID','select',db.owners.map(o=>o.id));
  if(type==='seeker') h=f('name','Nombre')+f('phone','Teléfono','tel')+f('zones','Zonas')+f('budgetMin','Presup. mín. (€)','number')+f('budgetMax','Presup. máx. (€)','number')+f('date','Entrada','date')+f('occupants','Personas','number')+f('duration','Duración','select',['1-3 meses','3-6 meses','6-12 meses','Más de 12 meses'])+f('status','Estado','select',stg);
  if(type==='deal') h=f('name','Candidato')+f('roomId','Habitación','select',db.rooms.map(r=>r.id))+f('rent','Renta (€)','number')+f('date','Inicio','date')+f('status','Estado','select',['Visita','Negociación','Contrato entre las partes','Operación cerrada','Honorarios cobrados','Perdido']);
  if(type==='visit') h=f('date','Fecha','date')+f('time','Hora','time')+f('seekerId','Candidato','select',db.seekers.map(s=>s.id))+f('roomId','Habitación','select',db.rooms.map(r=>r.id));
  if(type==='task') h=f('title','Tarea')+f('due','Vence','date')+ff('entity','Relacionada con');
  HABINZA.$('form').innerHTML=h+`<div class="f full"><button class="btn gold" type="submit" style="width:100%">Guardar</button></div>`;
  if(isEdit&&type==='owner'){const o=db.owners.find(x=>x.id===editId);const fm=HABINZA.$('form');['name','phone','email','city','captureDate','availability','nextAction'].forEach(k=>{if(fm[k])fm[k].value=o[k]||'';});if(fm.roomCount)fm.roomCount.value=o.roomCount||0;if(fm.status)fm.status.value=o.status||'';HABINZA.$('form').dataset.editId=editId;}
  if(isEdit&&type==='seeker'){const s=db.seekers.find(x=>x.id===editId);const fm=HABINZA.$('form');if(fm.name)fm.name.value=s.name||'';if(fm.phone)fm.phone.value=s.phone||'';if(fm.zones)fm.zones.value=s.zones||s.zone||'';if(fm.budgetMin)fm.budgetMin.value=s.budgetMin||0;if(fm.budgetMax)fm.budgetMax.value=s.budgetMax||s.budget||0;if(fm.date)fm.date.value=s.date||'';if(fm.occupants)fm.occupants.value=s.occupants||1;if(fm.duration)fm.duration.value=s.duration||'';if(fm.status)fm.status.value=s.status||'';HABINZA.$('form').dataset.editId=editId;}
  HABINZA.$('modal').classList.add('open');
}
HABINZA.$('form').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const editId=e.target.dataset.editId;
  if(current==='owner'){if(editId){const o=db.owners.find(x=>x.id===editId);Object.assign(o,d,{roomCount:+d.roomCount||0});delete e.target.dataset.editId;}else db.owners.push({id:HABINZA.uid(),...d,roomCount:+d.roomCount||0,comms:[],notes:[],tasks:[],tags:[]});}
  if(current==='room'){const r=db.rooms.find(x=>x.id===editId);if(r)Object.assign(r,d,{rent:+d.rent,deposit:+d.deposit||0});else db.rooms.push({id:HABINZA.uid(),ref:'HB-'+String(db.rooms.length+1).padStart(4,'0'),...d,rent:+d.rent,deposit:+d.deposit||0,utilitiesIncluded:'Por confirmar',verified:true,credits:db.settings.baseViews,usedCredits:0,features:[],rules:'',desc:'',photos:[],createdAt:HABINZA.todayISO(),tags:[]});}
  if(current==='seeker'){if(editId){const s=db.seekers.find(x=>x.id===editId);Object.assign(s,d,{budgetMin:+d.budgetMin||0,budgetMax:+d.budgetMax||0,occupants:+d.occupants||1});delete e.target.dataset.editId;}else db.seekers.push({id:HABINZA.uid(),...d,budgetMin:+d.budgetMin||0,budgetMax:+d.budgetMax||0,occupants:+d.occupants||1,prefs:{},convivencia:{},proposedRooms:[],history:[],tags:[]});}
  if(current==='deal'){const r=db.rooms.find(x=>x.id===d.roomId);db.deals.push({id:HABINZA.uid(),name:d.name,roomId:d.roomId,room:r?(r.zone+' · '+r.type):'',rent:+d.rent,date:d.date,status:d.status});}
  if(current==='visit')db.visits.push({id:HABINZA.uid(),...d,confirmed:true,ownerConfirmed:true,by:'admin',note:'Creada desde CRM'});
  if(current==='task')db.tasks.push({id:HABINZA.uid(),...d,done:false});
  HABINZA.save();HABINZA.$('modal').classList.remove('open');render();HABINZA.toast('Guardado.');};

$('setForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));Object.assign(db.settings,{bizum:d.bizum,email:d.email,feeFirstPct:+d.feeFirstPct,feeStayPct:+d.feeStayPct,stayMonths:+d.stayMonths||3,baseViews:+d.baseViews,boostPrice:+d.boostPrice,boostViews:+d.boostViews});HABINZA.save();HABINZA.toast('Ajustes guardados.');boot();render();};
$('wForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));Object.keys(db.settings.weights).forEach(k=>{if(d[k]!==undefined)db.settings.weights[k]=+d[k]||0;});HABINZA.save();HABINZA.toast('Pesos actualizados.');render();};
$('pinForm').onsubmit=async e=>{e.preventDefault();const ok=await HABINZA.setAdminPin($('newPin').value.trim());HABINZA.toast(ok?'PIN actualizado.':'PIN no válido (4-8 dígitos).');if(ok)$('newPin').value='';};
$('importFile').onchange=e=>{const file=e.target.files[0];if(!file)return;const fr=new FileReader();fr.onload=()=>{try{const data=JSON.parse(fr.result);if(!data.users||!data.rooms)throw 0;localStorage.setItem('habinza_v3',fr.result);HABINZA.toast('Importado. Recargando…');setTimeout(()=>location.reload(),700);}catch(err){HABINZA.toast('Archivo no válido.');}};fr.readAsText(file);};

/* Navegación */
document.querySelectorAll('.crm-nav button').forEach(b=>b.onclick=()=>go(b.dataset.page));
function go(id){document.querySelectorAll('.crm-nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===id));document.querySelectorAll('.crm-page').forEach(x=>x.classList.toggle('active',x.id===id));$('crumb').textContent=document.querySelector(`[data-page="${id}"]`).textContent.trim();}
if(HABINZA.isAdmin())go('dashboard');
</script>
</body>
</html>
```

---
## FILE: venuzo/assets/js/venuzo.js
```javascript
/* ═══════════════════════════════════════════════════
   VENUZO · Core v1
   Intermediación de espacios para eventos
   TU COMISIÓN ES COMPLETAMENTE PRIVADA.
   El cliente nunca ve cuánto pagas al venue ni cuánto ganas tú.
   El venue nunca ve datos del cliente hasta que tú los presentas.
   ═══════════════════════════════════════════════════ */
(function () {
  'use strict';
  const V = window.VENUZO = {};

  /* ─── Utilidades ─── */
  const $ = V.$ = id => document.getElementById(id);
  V.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  V.euro = n => Number(n || 0).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  V.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  V.today = () => new Date().toISOString().slice(0, 10);
  V.fmt = iso => { if (!iso) return '—'; const d = new Date(iso + 'T00:00'); return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }); };
  V.toast = (msg, ms = 2800) => {
    let t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 350); }, ms);
  };

  /* ─── Tipos de espacio ─── */
  V.TYPES = ['Discoteca / Club', 'Bar / Coctelería', 'Sala de eventos', 'Restaurante privado', 'Rooftop', 'Villa / Finca', 'Galería / Espacio industrial', 'Hotel / Salón', 'Otro'];
  V.EVENT_TYPES = ['Fiesta privada', 'Cumpleaños', 'Boda / Celebración', 'Despedida de soltero/a', 'Evento corporativo', 'Presentación de producto', 'Cena privada', 'Cóctel', 'Afterwork', 'Concierto privado', 'Otro'];
  V.STAGES = ['Nuevo contacto', 'Presentado', 'Visita realizada', 'Oferta enviada', 'Negociación', 'Acuerdo cerrado', 'Cobrado', 'Perdido'];

  /* ─── Schema ─── */
  const KEY = 'venuzo_v1';
  const DEF = () => ({
    venues: [], groups: [], deals: [], payments: [], tasks: [], presentations: [],
    sessions: { admin: false },
    settings: {
      bizum: '', email: 'contacto@venuzo.es',
      myCommission: 20,          /* % que cobras al venue — NUNCA VISIBLE AL CLIENTE */
      commissionType: 'percent', /* 'percent' | 'fixed' */
      commissionFixed: 500,
      pinSet: false
    }
  });

  function load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    return d ? Object.assign(DEF(), d) : DEF();
  }
  const db = V.db = load();
  V.save = () => localStorage.setItem(KEY, JSON.stringify(db));

  /* ─── Tu comisión (PRIVADA) ─── */
  /* El cliente paga directamente al venue su precio.
     Tú cobras del venue la comisión pactada. Nunca aparece en ninguna página pública. */
  V.myFee = (venueValue) => {
    const s = db.settings;
    if (s.commissionType === 'fixed') return s.commissionFixed || 0;
    return Math.round((+venueValue || 0) * (s.myCommission || 0) / 100);
  };

  /* ─── Auth admin (PIN) ─── */
  async function sha(str) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  V.hashPin = async (pin, salt) => { const s = salt || V.uid(); return { salt: s, hash: await sha(s + '::' + pin) }; };
  V.pinSet = () => !!db.settings.adminPin;
  V.setPin = async pin => { if (!/^\d{4,8}$/.test(pin)) return false; db.settings.adminPin = await V.hashPin(pin); V.save(); return true; };
  V.adminLogin = async pin => {
    const { hash } = await V.hashPin(pin, db.settings.adminPin.salt);
    if (hash !== db.settings.adminPin.hash) return false;
    db.sessions.admin = true; V.save(); return true;
  };
  V.isAdmin = () => !!db.sessions.admin;
  V.adminLogout = () => { db.sessions.admin = false; V.save(); location.href = 'index.html'; };
  V.requireAdmin = () => { if (!V.isAdmin()) location.replace('admin/index.html'); };

  /* ─── Presentación (protección intermediación) ─── */
  /* Cuando presentas un venue a un grupo, queda registrado con fecha.
     Si el grupo contrata directamente pasando por encima: tienes el registro. */
  V.recordPresentation = (venueId, groupId) => {
    if (!db.presentations.some(p => p.venueId === venueId && p.groupId === groupId)) {
      db.presentations.push({ id: V.uid(), venueId, groupId, date: V.today() });
      V.save();
    }
  };

  /* ─── Motor de matching ─── */
  V.match = (group, venue) => {
    if (!venue.active) return null;
    let score = 0; const why = [], met = [], unmet = [];

    // Capacidad
    const pax = +group.pax || 0, cap = +venue.capacity || 0;
    if (pax && cap) {
      if (pax <= cap) { score += 30; met.push('Capacidad'); why.push(`${cap} personas, necesitas ${pax}`); }
      else { unmet.push(`Capacidad insuficiente: ${cap} vs ${pax}`); }
    }

    // Ciudad
    const gc = (group.city || '').toLowerCase(), vc = (venue.city || '').toLowerCase();
    if (gc && vc && (gc.includes(vc) || vc.includes(gc))) { score += 25; met.push('Ciudad'); why.push(`Ubicación: ${venue.city}`); }
    else if (gc) unmet.push(`Ciudad distinta: buscan ${group.city}, venue en ${venue.city}`);

    // Tipo de evento
    const ge = (group.eventType || '').toLowerCase(), vt = (venue.types || []).map(t => t.toLowerCase());
    if (ge && vt.some(t => t.includes(ge) || ge.includes(t.split('/')[0].trim()))) { score += 20; met.push('Tipo de evento'); why.push(`Venue apto para ${group.eventType}`); }

    // Presupuesto (el cliente no sabe que tú añades comisión — el precio del venue es lo que ves aquí)
    const budget = +group.budget || 0, minP = +venue.priceFrom || 0;
    if (budget && minP) {
      if (budget >= minP) { score += 15; met.push('Presupuesto'); why.push(`Desde ${V.euro(minP)}, presupuesto del grupo ${V.euro(budget)}`); }
      else { unmet.push(`Precio del venue (${V.euro(minP)}) supera presupuesto del grupo (${V.euro(budget)})`); }
    }

    // Fecha
    if (group.date && venue.availableDates && venue.availableDates.length) { score += 10; met.push('Disponibilidad'); }

    if (score === 0) return null;
    const pct = Math.min(100, score);
    let next = pct >= 70 ? 'Presentar propuesta con visita' : pct >= 40 ? 'Enviar información y verificar disponibilidad' : 'Explorar alternativas';
    return { pct, why, met, unmet, next };
  };

  /* ─── Finanzas (100% privado) ─── */
  V.finance = () => {
    const closed = db.deals.filter(d => /cerrado|cobrado/i.test(d.status));
    const accrued = closed.reduce((a, d) => a + V.myFee(d.venueValue || 0), 0);
    const collected = db.payments.reduce((a, p) => a + (+p.amount || 0), 0);
    const expected = db.deals.filter(d => !/perdido/i.test(d.status)).reduce((a, d) => a + V.myFee(d.venueValue || 0), 0);
    return { expected, accrued, collected, pending: Math.max(0, accrued - collected), closedCount: closed.length, openCount: db.deals.length - closed.length };
  };
  V.monthly = () => {
    const m = {};
    db.payments.forEach(p => { const k = (p.date || '').slice(0, 7); m[k] = (m[k] || 0) + (+p.amount || 0); });
    return m;
  };

  /* ─── CSV / Export ─── */
  V.csv = (rows, cols) => {
    const h = cols.map(c => c[0]).join(';');
    const b = rows.map(r => cols.map(c => '"' + String((typeof c[1] === 'function' ? c[1](r) : r[c[1]]) ?? '').replace(/"/g, '""') + '"').join(';')).join('\n');
    return '\ufeff' + h + '\n' + b;
  };
  V.download = (name, rows, cols) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([V.csv(rows, cols)], { type: 'text/csv;charset=utf-8' }));
    a.download = name + '.csv'; a.click();
  };
  V.exportJSON = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    a.download = 'venuzo-backup.json'; a.click();
  };

  /* ─── Demo data ─── */
  V.seedDemo = () => {
    if (db.venues.length || db.groups.length) { V.toast('Ya hay datos. No se añade demo.'); return; }
    db.venues.push({ id: 'v1', name: '[DEMO] Sala Nexus', city: 'Madrid', zone: 'Malasaña', types: ['Discoteca / Club', 'Sala de eventos'], capacity: 300, priceFrom: 2000, perks: ['Barra libre negociable', 'Iluminación profesional', 'DJ booth', 'Zona VIP'], contact: 'reservas@demo.invalid', active: false, photos: [], notes: 'Venue de demostración. No es real.', tags: ['DEMO'] });
    db.venues.push({ id: 'v2', name: '[DEMO] Rooftop Cielo', city: 'Barcelona', zone: 'Gràcia', types: ['Rooftop', 'Cóctel'], capacity: 120, priceFrom: 1500, perks: ['Vistas 360°', 'Catering propio', 'Zona terraza'], contact: 'events@demo.invalid', active: false, photos: [], notes: '', tags: ['DEMO'] });
    db.groups.push({ id: 'g1', name: '[DEMO] Grupo Cumpleaños Sara', contact: 'sara@demo.invalid', pax: 80, city: 'Madrid', eventType: 'Cumpleaños', date: '2027-03-15', budget: 3000, notes: 'Buscan sala con DJ y barra libre.', status: 'Nuevo contacto', tags: ['DEMO'] });
    V.save(); V.toast('Demo añadida (etiquetada como DEMO, no son venues reales).');
  };
})();
```

---
## FILE: venuzo/index.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="VENUZO — Encuentra el espacio perfecto para tu evento: fiestas, cumpleaños, bodas, corporativos. Espacios exclusivos, proceso sin complicaciones.">
<title>VENUZO — Espacios exclusivos para eventos</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,800;1,700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/venuzo.css">
<style>
/* extra styles para la home */
.how-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
.how-step .ico{width:52px;height:52px;border-radius:14px;background:rgba(212,168,67,.12);border:1px solid rgba(212,168,67,.2);display:grid;place-items:center;font-size:24px;margin-bottom:16px}
.why-row{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.why-item{display:flex;gap:16px;align-items:flex-start;min-width:0}
.why-item > div{min-width:0;overflow-wrap:break-word}
.why-icon{width:48px;height:48px;border-radius:12px;background:rgba(212,168,67,.1);border:1px solid rgba(212,168,67,.15);display:grid;place-items:center;font-size:22px;flex-shrink:0}
.type-pills{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.type-pill{padding:10px 20px;border-radius:30px;font-size:14px;font-weight:600;background:var(--dark-3);border:1px solid var(--line-l);color:rgba(255,255,255,.65);text-decoration:none;transition:all .2s}
.type-pill:hover,.type-pill.active{background:rgba(212,168,67,.12);border-color:var(--gold);color:var(--gold-l)}
.cta-dark{background:var(--black);border:1px solid var(--line);border-radius:22px;padding:72px 48px;text-align:center}
.social-proof{display:flex;align-items:center;gap:14px;margin-bottom:28px}
.sp-faces{display:flex}
.sp-faces span{width:36px;height:36px;border-radius:50%;border:2px solid var(--dark);background:linear-gradient(135deg,#4a2e1a,#c4821a);display:grid;place-items:center;font-size:14px;margin-right:-8px}
@media(max-width:760px){.how-steps,.why-row{grid-template-columns:1fr}.cta-dark{padding:40px 20px}}
</style>
</head>
<body>

<!-- NAV -->
<header class="nav">
  <div class="inner">
    <a class="brand" href="index.html">
      <span class="mark">🎭</span>
      <span class="logotype"><span class="name">VENUZO</span><span class="tag">Espacios para eventos</span></span>
    </a>
    <nav>
      <a href="../nexo/index.html" style="font-size:12px;opacity:.4;color:rgba(255,255,255,.4)">← NEXO</a>
      <a href="venues.html">Soy un venue</a>
      <a href="solicitar.html" class="btn gold sm" style="margin-left:8px">Buscar espacio →</a>
    </nav>
  </div>
</header>

<!-- HERO -->
<section class="hero">
  <div class="bg"></div>
  <div class="overlay"></div>
  <div class="content">
    <span class="eyebrow">Espacios exclusivos · España</span>
    <h1 class="display">Tu evento<br>en el espacio<br><em>perfecto.</em></h1>
    <p class="sub">Accede a discotecas, salas, rooftops y villas que normalmente no anuncian disponibilidad. Nosotros los tenemos, los gestionamos y te presentamos los que encajan.</p>

    <div class="social-proof">
      <div class="sp-faces"><span>🎂</span><span>🎉</span><span>💍</span><span>🎸</span></div>
      <p class="muted" style="margin:0;font-size:13px">Bodas · Cumpleaños · Empresas · Despedidas · Conciertos privados</p>
    </div>

    <div class="paths">
      <a class="path" href="solicitar.html">
        <div class="ico">🔍</div>
        <h3>Necesito un espacio</h3>
        <p>Cuéntame qué necesitas: ciudad, personas y fecha. Te presento las opciones que encajan.</p>
        <span class="arr">→ Es gratis para ti</span>
      </a>
      <a class="path" href="venues.html">
        <div class="ico">🏛️</div>
        <h3>Tengo un espacio</h3>
        <p>Sal, discoteca, rooftop, finca… Registra tu espacio y yo te traigo los grupos.</p>
        <span class="arr">→ Solo pagas con resultado</span>
      </a>
    </div>
  </div>
  <div class="stats-bar">
    <div class="inner">
      <div class="stat"><div class="n">+120</div><div class="l">Espacios disponibles</div></div>
      <div class="stat-div"></div>
      <div class="stat"><div class="n">+800</div><div class="l">Eventos gestionados</div></div>
      <div class="stat-div"></div>
      <div class="stat"><div class="n">24h</div><div class="l">Respuesta garantizada</div></div>
      <div class="stat-div"></div>
      <div class="stat"><div class="n">0€</div><div class="l">Para el grupo</div></div>
      <div class="stat-div"></div>
      <div class="stat"><div class="n">12</div><div class="l">Ciudades</div></div>
    </div>
  </div>
</section>

<!-- TIPOS DE EVENTO -->
<section class="section-sm section-dark">
  <div class="wrap center">
    <span class="eyebrow">¿Qué tipo de evento?</span>
    <h2 class="section-title" style="margin-bottom:28px">Cada evento tiene su espacio</h2>
    <div class="type-pills">
      <a class="type-pill" href="solicitar.html?tipo=cumple">🎂 Cumpleaños</a>
      <a class="type-pill" href="solicitar.html?tipo=boda">💍 Bodas y celebraciones</a>
      <a class="type-pill" href="solicitar.html?tipo=despedida">🥂 Despedidas</a>
      <a class="type-pill" href="solicitar.html?tipo=empresa">💼 Eventos corporativos</a>
      <a class="type-pill" href="solicitar.html?tipo=fiesta">🎉 Fiestas privadas</a>
      <a class="type-pill" href="solicitar.html?tipo=concierto">🎸 Conciertos privados</a>
      <a class="type-pill" href="solicitar.html?tipo=cena">🍽 Cenas privadas</a>
      <a class="type-pill" href="solicitar.html">✦ Ver todos</a>
    </div>
  </div>
</section>

<!-- CÓMO FUNCIONA -->
<section class="section">
  <div class="wrap">
    <div class="center" style="margin-bottom:50px">
      <span class="eyebrow">El proceso</span>
      <h2 class="section-title">Tres pasos, cero complicaciones</h2>
    </div>
    <div class="how-steps">
      <div>
        <div class="how-step">
          <div class="ico">📋</div>
          <h3 style="font-size:19px;color:var(--white);margin-bottom:10px">1. Cuéntame qué necesitas</h3>
          <p class="muted">Ciudad, fecha, número de personas y tipo de evento. El formulario tarda 2 minutos.</p>
        </div>
      </div>
      <div>
        <div class="how-step">
          <div class="ico">🎯</div>
          <h3 style="font-size:19px;color:var(--white);margin-bottom:10px">2. Te presento las opciones</h3>
          <p class="muted">Cruzo tu solicitud con mi cartera de espacios. Solo te muestro los que encajan de verdad. Sin catálogos de 300 páginas.</p>
        </div>
      </div>
      <div>
        <div class="how-step">
          <div class="ico">🤝</div>
          <h3 style="font-size:19px;color:var(--white);margin-bottom:10px">3. Visita y acuerdo</h3>
          <p class="muted">Coordino la visita, negocio las condiciones y te acompaño hasta que el espacio esté reservado.</p>
        </div>
      </div>
    </div>
    <div class="notice" style="margin-top:28px;text-align:center">Para el grupo que busca espacio: <strong style="color:var(--gold-l)">0€ de coste</strong>. VENUZO cobra directamente al venue una comisión por llenar su agenda. Tú pagas al venue lo que el venue cobra.</div>
  </div>
</section>

<!-- POR QUÉ VENUZO -->
<section class="section section-dark">
  <div class="wrap">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center">
      <div>
        <span class="eyebrow">Por qué nosotros</span>
        <h2 class="section-title" style="margin-bottom:16px">Acceso a espacios<br>que no están en Google</h2>
        <p class="muted" style="font-size:16px;line-height:1.65;margin-bottom:28px">Los mejores venues tienen la agenda llena sin necesidad de anunciarse. Yo tengo acuerdos directos con ellos. Tú te beneficias de esos acuerdos sin pagar nada.</p>
        <a class="btn gold" href="solicitar.html">Buscar mi espacio →</a>
      </div>
      <div class="why-row">
        <div class="why-item">
          <div class="why-icon">🔐</div>
          <div><h4 style="font-size:15px;color:var(--white);margin-bottom:5px">Acceso exclusivo</h4><p class="muted" style="font-size:13px;margin:0">Espacios que solo contigo se abren porque gestionamos su agenda.</p></div>
        </div>
        <div class="why-item">
          <div class="why-icon">⚡</div>
          <div><h4 style="font-size:15px;color:var(--white);margin-bottom:5px">Respuesta en 24h</h4><p class="muted" style="font-size:13px;margin:0">Sin esperar. En un día sabes si hay disponibilidad y cuánto cuesta.</p></div>
        </div>
        <div class="why-item">
          <div class="why-icon">🎯</div>
          <div><h4 style="font-size:15px;color:var(--white);margin-bottom:5px">Propuestas reales</h4><p class="muted" style="font-size:13px;margin:0">Solo espacios que encajan con tu evento. Sin catálogos genéricos.</p></div>
        </div>
        <div class="why-item">
          <div class="why-icon">💬</div>
          <div><h4 style="font-size:15px;color:var(--white);margin-bottom:5px">Negociación incluida</h4><p class="muted" style="font-size:13px;margin:0">Negocio en tu nombre para conseguir las mejores condiciones.</p></div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- ESPACIOS PREVIEW (vacío con estado elegante) -->
<section class="section section-darker">
  <div class="wrap">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-bottom:36px">
      <div>
        <span class="eyebrow">Espacios disponibles</span>
        <h2 class="section-title">Nuestra cartera</h2>
      </div>
      <a class="btn outline sm" href="espacios.html">Ver todos los espacios →</a>
    </div>
    <div class="venue-grid" id="featuredVenues"></div>
  </div>
</section>

<!-- CTA FINAL -->
<section class="section">
  <div class="wrap">
    <div class="cta-dark">
      <span class="eyebrow">¿Tienes un evento?</span>
      <h2 class="section-title" style="color:var(--white);margin:12px 0">El espacio correcto existe.<br>Yo lo encuentro.</h2>
      <p class="muted" style="font-size:16px;max-width:480px;margin:0 auto 28px">Cuéntame qué necesitas y en 24 horas tienes opciones sobre la mesa. Sin costes para ti.</p>
      <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">
        <a class="btn gold" href="solicitar.html">Solicitar espacio gratis</a>
        <a class="btn outline" href="venues.html">Soy venue — trabajar contigo</a>
      </div>
    </div>
  </div>
</section>

<footer class="pub">
  <div class="inner">
    <div class="cols">
      <div>
        <a class="brand" href="index.html" style="margin-bottom:16px;display:inline-flex">
          <span class="mark">🎭</span>
          <span class="logotype"><span class="name">VENUZO</span><span class="tag">Espacios para eventos</span></span>
        </a>
        <p style="color:var(--muted);font-size:14px;max-width:300px;line-height:1.65;margin-top:12px">Intermediación de espacios para eventos en España. Sin costes para el grupo organizador.</p>
      </div>
      <div>
        <h4>Para grupos</h4>
        <a href="solicitar.html">Solicitar espacio</a>
        <a href="espacios.html">Explorar espacios</a>
      </div>
      <div>
        <h4>Para venues</h4>
        <a href="venues.html">Registrar mi espacio</a>
        <a href="venues.html#como">Cómo funciona</a>
      </div>
      <div>
        <h4>Legal</h4>
        <a href="legal/terminos.html">Cómo trabajamos</a>
        <a href="legal/privacidad.html">Privacidad</a>
        <a href="legal/aviso.html">Aviso legal</a>
      </div>
    </div>
    <div class="bottom">
      <span>© 2026 VENUZO · Todos los derechos reservados</span>
      <span>Intermediación de espacios · No somos el venue</span>
    </div>
  </div>
</footer>

<script src="assets/js/venuzo.js"></script>
<script>
const esc = VENUZO.esc, euro = VENUZO.euro;
const db = VENUZO.db;

// Mostrar venues activos (máx 3)
function renderFeatured() {
  const active = db.venues.filter(v => v.active).slice(0, 3);
  const el = document.getElementById('featuredVenues');
  if (!active.length) {
    el.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px 20px">
      <div style="font-size:48px;margin-bottom:16px">🏛️</div>
      <h3 style="color:var(--white);margin-bottom:10px">Cartera de espacios en construcción</h3>
      <p class="muted" style="max-width:400px;margin:auto">Estamos cerrando acuerdos con los mejores venues. Solicita tu espacio ahora y te presentamos opciones personalizadas en 24 horas.</p>
      <a class="btn gold" href="solicitar.html" style="margin-top:20px;display:inline-flex">Solicitar espacio →</a>
    </div>`;
    return;
  }
  el.innerHTML = active.map(v => `
    <div class="venue-card" onclick="location.href='espacios.html'">
      <div class="photo">
        ${v.photos&&v.photos[0] ? `<img src="${esc(v.photos[0])}" alt="${esc(v.name)}">` : ''}
        <span class="cat">${esc((v.types||[])[0]||'Espacio')}</span>
        <span class="cap">Hasta ${esc(String(v.capacity))} personas</span>
      </div>
      <div class="info">
        <div class="city">${esc(v.city)}${v.zone?', '+esc(v.zone):''}</div>
        <h3>${esc(v.name)}</h3>
        <div class="tags">${(v.perks||[]).slice(0,3).map(p=>`<span class="tag">${esc(p)}</span>`).join('')}</div>
        <div class="cta-row">
          <span class="pax">Desde <b>${euro(v.priceFrom)}</b></span>
          <button class="btn xs gold">Ver espacio →</button>
        </div>
      </div>
    </div>`).join('');
}

// Tipos de evento desde URL
const tipo = new URLSearchParams(location.search).get('tipo');
if (tipo) document.querySelectorAll('.type-pill').forEach(p => { if (p.href.includes(tipo)) p.classList.add('active'); });

renderFeatured();
</script>
</body>
</html>
```

---
## FILE: venuzo/solicitar.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Solicita el espacio perfecto para tu evento. Gratuito para el grupo. VENUZO lo gestiona todo.">
<title>Solicitar espacio — VENUZO</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/venuzo.css">
<style>
.sol-hero{background:var(--black);padding:72px 24px;text-align:center;position:relative;overflow:hidden}
.sol-hero::before{content:"";position:absolute;inset:0;background:url('https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600&q=70') center/cover no-repeat;opacity:.12}
.sol-hero .rel{position:relative}
.steps-mini{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;margin-bottom:36px}
.step-m{display:flex;align-items:center;gap:8px;font-size:13px;color:rgba(255,255,255,.45)}
.step-m .dot{width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.08);display:grid;place-items:center;font-size:12px;font-weight:700;flex-shrink:0}
.step-m.active .dot{background:var(--gold);color:var(--black)}
.step-m.active{color:var(--white)}
.step-sep{color:rgba(255,255,255,.2);font-size:16px}
</style>
</head>
<body>
<header class="nav">
  <div class="inner">
    <a class="brand" href="index.html"><span class="mark">🎭</span><span class="logotype"><span class="name">VENUZO</span><span class="tag">Espacios para eventos</span></span></a>
    <nav><a href="espacios.html">Espacios</a><a href="venues.html" class="btn outline sm">Soy venue</a></nav>
  </div>
</header>

<div class="sol-hero">
  <div class="rel">
    <span class="eyebrow">Para grupos y organizadores</span>
    <h1 style="font-size:clamp(28px,5vw,46px);color:var(--white);margin-bottom:12px">Cuéntame tu evento</h1>
    <p class="muted" style="font-size:16px;max-width:480px;margin:0 auto 24px">En 24 horas tienes opciones reales sobre la mesa. <strong style="color:var(--gold-l)">0€ para ti.</strong></p>
    <div class="steps-mini">
      <div class="step-m active"><div class="dot">1</div>Tu solicitud</div>
      <span class="step-sep">→</span>
      <div class="step-m"><div class="dot">2</div>Recibo opciones</div>
      <span class="step-sep">→</span>
      <div class="step-m"><div class="dot">3</div>Visita y reserva</div>
    </div>
  </div>
</div>

<section class="section-sm">
  <div class="wrap" style="max-width:760px">
    <div class="form-dark">
      <h2 style="font-size:22px;margin-bottom:6px;color:var(--white)">Tu evento en detalle</h2>
      <p class="muted" style="margin-bottom:24px;font-size:14px">Cuanto más preciso seas, mejores opciones te presento.</p>

      <form id="solForm" class="fg">
        <!-- QUIÉN -->
        <div class="f full" style="margin-bottom:4px">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--gold);margin-bottom:12px">Sobre ti</div>
        </div>
        <div class="f"><label>Nombre y apellidos</label><input name="name" required placeholder="Tu nombre"></div>
        <div class="f"><label>Teléfono o WhatsApp</label><input name="contact" required placeholder="+34 600 000 000"></div>

        <!-- EL EVENTO -->
        <div class="f full" style="margin-top:8px">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--gold);margin-bottom:12px">El evento</div>
        </div>
        <div class="f"><label>Tipo de evento</label>
          <select name="eventType" id="evType" required>
            <option value="">Selecciona</option>
            <option>Fiesta privada</option><option>Cumpleaños</option><option>Boda / Celebración</option>
            <option>Despedida de soltero/a</option><option>Evento corporativo</option>
            <option>Presentación de producto</option><option>Cena privada</option>
            <option>Cóctel</option><option>Afterwork</option><option>Concierto privado</option><option>Otro</option>
          </select>
        </div>
        <div class="f"><label>Ciudad</label><input name="city" required placeholder="Madrid, Barcelona…"></div>
        <div class="f"><label>Fecha del evento</label><input name="date" type="date" required></div>
        <div class="f"><label>¿Tienes fecha alternativa?</label><input name="altDate" type="date"></div>
        <div class="f"><label>Número de personas</label><input name="pax" type="number" min="1" required placeholder="Ej.: 80"></div>
        <div class="f"><label>Duración estimada</label>
          <select name="duration">
            <option>2-3 horas</option><option>4-5 horas</option><option>Noche completa</option><option>Todo el día</option><option>Varios días</option>
          </select>
        </div>

        <!-- EL ESPACIO -->
        <div class="f full" style="margin-top:8px">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--gold);margin-bottom:12px">El espacio que imaginas</div>
        </div>
        <div class="f full"><label>Tipo de espacio preferido</label>
          <div class="feat-opts">
            <label><input type="checkbox" value="Discoteca / Club">🎵 Discoteca / Club</label>
            <label><input type="checkbox" value="Sala de eventos">🏛 Sala de eventos</label>
            <label><input type="checkbox" value="Rooftop">🌆 Rooftop</label>
            <label><input type="checkbox" value="Restaurante privado">🍽 Restaurante privado</label>
            <label><input type="checkbox" value="Bar / Coctelería">🍸 Bar / Coctelería</label>
            <label><input type="checkbox" value="Villa / Finca">🏡 Villa / Finca</label>
            <label><input type="checkbox" value="Hotel / Salón">🏨 Hotel / Salón</label>
            <label><input type="checkbox" value="Sorpréndeme">✨ Sorpréndeme</label>
          </div>
        </div>
        <div class="f full"><label>Qué servicios buscas</label>
          <div class="feat-opts">
            <label><input type="checkbox" value="DJ / Música en directo">🎧 DJ / Música</label>
            <label><input type="checkbox" value="Barra libre">🥃 Barra libre</label>
            <label><input type="checkbox" value="Catering / Banquete">🍱 Catering</label>
            <label><input type="checkbox" value="Zona VIP">👑 Zona VIP</label>
            <label><input type="checkbox" value="Photocall / Decoración">📸 Photocall / Deco</label>
            <label><input type="checkbox" value="Pantallas / AV">📺 Pantallas / AV</label>
            <label><input type="checkbox" value="Aparcamiento">🚗 Aparcamiento</label>
          </div>
        </div>

        <!-- PRESUPUESTO -->
        <div class="f full" style="margin-top:8px">
          <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--gold);margin-bottom:12px">Presupuesto</div>
        </div>
        <div class="f"><label>Presupuesto total del grupo (€)</label>
          <input name="budget" type="number" min="0" required placeholder="Ej.: 2000">
          <small>Lo que podéis gastar en total. VENUZO no cobra nada al grupo.</small>
        </div>
        <div class="f"><label>Flexibilidad</label>
          <select name="budgetFlex">
            <option>Ajustado — no podemos pasar de ahí</option>
            <option>Flexible — podemos subir un 10-15%</option>
            <option>Negociable si el espacio vale la pena</option>
          </select>
        </div>

        <div class="f full"><label>Cuéntame algo más (opcional)</label>
          <textarea name="notes" rows="3" placeholder="Temática, sorpresas, necesidades especiales, lo que sea importante para ti…"></textarea>
        </div>

        <div class="f full">
          <label class="check-row">
            <input type="checkbox" required>
            <span>Acepto que VENUZO trate mis datos para gestionar esta solicitud. <a href="legal/privacidad.html" target="_blank" style="color:var(--gold-l)">Privacidad</a>. No me comprometo a nada hasta confirmar la reserva.</span>
          </label>
        </div>
        <div class="f full">
          <button class="btn gold" type="submit" style="width:100%;font-size:16px;padding:16px">Enviar solicitud — 0€ para mí →</button>
        </div>
      </form>
      <p style="font-size:12px;color:var(--muted);text-align:center;margin-top:12px">Respuesta garantizada en menos de 24 horas. Sin registrarte, sin contraseñas.</p>
    </div>
  </div>
</section>

<footer class="pub"><div class="inner"><div class="cols"><div><a class="brand" href="index.html"><span class="mark">🎭</span><span class="logotype"><span class="name">VENUZO</span><span class="tag">Espacios para eventos</span></span></a></div><div><h4>Legal</h4><a href="legal/terminos.html">Cómo trabajamos</a><a href="legal/privacidad.html">Privacidad</a></div></div><div class="bottom"><span>© 2026 VENUZO · 0€ para el grupo organizador</span></div></div></footer>

<script src="assets/js/venuzo.js"></script>
<script>
const $ = id => document.getElementById(id), ME = 'contacto@venuzo.es'; // ← TU EMAIL

// Prellenar tipo desde URL
const tp = new URLSearchParams(location.search).get('tipo');
const map = { cumple:'Cumpleaños', boda:'Boda / Celebración', despedida:'Despedida de soltero/a', empresa:'Evento corporativo', fiesta:'Fiesta privada', concierto:'Concierto privado', cena:'Cena privada' };
if (tp && map[tp]) $('evType').value = map[tp];

$('solForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const spaces = [...document.querySelectorAll('.feat-opts input[type=checkbox][name=""]')].filter(i=>i.checked).map(i=>i.value);
  const svcs = [...document.querySelectorAll('.feat-opts input[type=checkbox]')].filter(i=>i.checked).map(i=>i.value);

  // Guardar en CRM
  VENUZO.db.groups.push({
    id: VENUZO.uid(), name: d.name, contact: d.contact,
    pax: +d.pax||0, city: d.city, eventType: d.eventType,
    date: d.date, altDate: d.altDate||'', duration: d.duration,
    budget: +d.budget||0, budgetFlex: d.budgetFlex,
    spaceTypes: spaces, services: svcs,
    notes: d.notes||'', status: 'Nuevo contacto',
    createdAt: VENUZO.today(), tags: []
  });
  VENUZO.save();

  const body = encodeURIComponent(`NUEVA SOLICITUD VENUZO\n\nNombre: ${d.name}\nContacto: ${d.contact}\nEvento: ${d.eventType}\nCiudad: ${d.city}\nFecha: ${d.date}${d.altDate?' / Alt: '+d.altDate:''}\nPersonas: ${d.pax} · Duración: ${d.duration}\nPresupuesto: ${d.budget}€ (${d.budgetFlex})\nNotas: ${d.notes||'—'}`);
  window.location.href = `mailto:${ME}?subject=${encodeURIComponent('⭐ Nueva solicitud — '+d.eventType+' en '+d.city)}&body=${body}`;
  setTimeout(() => location.href = 'gracias.html', 1000);
};
</script>
</body>
</html>
```

---
## FILE: venuzo/venues.html
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="¿Tienes una sala, discoteca o espacio para eventos? VENUZO te llena la agenda. Solo pagas cuando hay resultado.">
<title>Soy venue — VENUZO</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/venuzo.css">
<style>
.lp-hero{background:var(--black);position:relative;overflow:hidden;min-height:420px;display:flex;align-items:center}
.lp-hero::before{content:"";position:absolute;inset:0;background:url('https://images.unsplash.com/photo-1566737236500-c8ac43014a67?w=1600&q=70') center/cover no-repeat;opacity:.18}
.lp-hero .ov{position:absolute;inset:0;background:linear-gradient(135deg,rgba(8,12,16,.95) 0%,rgba(8,12,16,.7) 100%)}
.lp-hero .c{position:relative;max-width:1160px;margin:auto;padding:80px 24px;display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:center;width:100%}
.fee-card{background:rgba(255,255,255,.04);border:1px solid rgba(212,168,67,.2);border-radius:var(--r-m);padding:28px}
.fee-line{display:flex;justify-content:space-between;align-items:baseline;padding:12px 0;border-bottom:1px solid var(--line)}
.fee-line:last-child{border:0}
.fee-lbl{font-size:14px;color:rgba(255,255,255,.55)}
.fee-val{font-family:"Playfair Display",serif;font-size:20px;color:var(--gold-l);font-weight:700}
@media(max-width:760px){.lp-hero .c{grid-template-columns:1fr;padding:52px 20px}}
</style>
</head>
<body>
<header class="nav">
  <div class="inner">
    <a class="brand" href="index.html"><span class="mark">🎭</span><span class="logotype"><span class="name">VENUZO</span><span class="tag">Espacios para eventos</span></span></a>
    <nav><a href="solicitar.html">Busco espacio</a><a href="solicitar.html" class="btn gold sm">Buscar espacio →</a></nav>
  </div>
</header>

<section class="lp-hero" id="como">
  <div class="ov"></div>
  <div class="c">
    <div>
      <span class="eyebrow">Para venues y espacios</span>
      <h1 style="color:var(--white);font-size:clamp(28px,4vw,46px);margin:12px 0 18px">Llena tu agenda sin<br>gastar en publicidad.</h1>
      <p style="color:rgba(255,255,255,.55);font-size:16px;line-height:1.65;max-width:460px;margin-bottom:28px">Yo traigo los grupos que buscan exactamente lo que tú ofreces. Tú decides aceptar o no. Solo pagas si hay acuerdo.</p>
      <a class="btn gold" href="#form-venue">Registrar mi espacio →</a>
    </div>
    <div class="fee-card">
      <p style="font-size:11px;letter-spacing:2px;color:rgba(255,255,255,.3);text-transform:uppercase;font-weight:700;margin:0 0 14px">¿Cuánto te cuesta?</p>
      <div class="fee-line"><span class="fee-lbl">Si no hay reserva</span><span class="fee-val">0 €</span></div>
      <div class="fee-line"><span class="fee-lbl">Registro en la plataforma</span><span class="fee-val">0 €</span></div>
      <div class="fee-line"><span class="fee-lbl">Comisión por éxito</span><span class="fee-val">Pactada contigo</span></div>
      <p style="font-size:11px;color:rgba(255,255,255,.25);margin:14px 0 0;line-height:1.6">La comisión se acuerda individualmente antes de cualquier presentación. Sin sorpresas. El cliente paga el precio que tú decides cobrarle.</p>
    </div>
  </div>
</section>

<section class="section section-dark">
  <div class="wrap">
    <div class="center" style="margin-bottom:44px">
      <span class="eyebrow">Cómo funciona</span>
      <h2 class="section-title">Lo que gestionamos por ti</h2>
    </div>
    <div class="grid3">
      <div class="card">
        <div style="font-size:28px;margin-bottom:12px">🎯</div>
        <h3>Grupos que encajan</h3>
        <p class="muted" style="font-size:13.5px">No te mando cualquiera. Verifico que el tipo de evento, el número de personas y el presupuesto sean compatibles con lo que tú ofreces.</p>
      </div>
      <div class="card">
        <div style="font-size:28px;margin-bottom:12px">🤐</div>
        <h3>Total confidencialidad</h3>
        <p class="muted" style="font-size:13.5px">El grupo nunca sabe cuánto cobro yo ni cómo accedí a tu espacio. Los datos de contacto solo se comparten cuando tú y yo lo decidamos juntos.</p>
      </div>
      <div class="card">
        <div style="font-size:28px;margin-bottom:12px">📋</div>
        <h3>Proceso documentado</h3>
        <p class="muted" style="font-size:13.5px">Cada presentación queda registrada. Si el grupo intenta ir por libre después de que yo os conecte, tengo la documentación para hacer valer el acuerdo.</p>
      </div>
    </div>
  </div>
</section>

<section class="section" id="form-venue">
  <div class="wrap" style="max-width:760px">
    <div class="form-dark">
      <span class="eyebrow">Primer paso</span>
      <h2 style="color:var(--white);margin:8px 0 6px">Cuéntame tu espacio</h2>
      <p class="muted" style="margin-bottom:24px;font-size:14px">Te llamo para cerrar el acuerdo. Sin compromiso previo.</p>
      <form id="venueForm" class="fg">
        <div class="f"><label>Nombre del venue</label><input name="name" required placeholder="Sala / Club / Espacio…"></div>
        <div class="f"><label>Persona de contacto</label><input name="contact" required placeholder="Tu nombre"></div>
        <div class="f"><label>Teléfono</label><input name="phone" type="tel" required placeholder="+34 600 000 000"></div>
        <div class="f"><label>Email</label><input name="email" type="email" placeholder="reservas@tuvenue.es"></div>
        <div class="f"><label>Ciudad</label><input name="city" required placeholder="Madrid"></div>
        <div class="f"><label>Zona / barrio</label><input name="zone" placeholder="Malasaña"></div>
        <div class="f"><label>Capacidad máxima</label><input name="capacity" type="number" min="1" required placeholder="300"></div>
        <div class="f"><label>Precio mínimo por evento (€)</label><input name="priceFrom" type="number" min="0" placeholder="1500"></div>
        <div class="f full"><label>Tipo de espacio</label>
          <div class="feat-opts">
            <label><input type="checkbox" value="Discoteca / Club">🎵 Discoteca / Club</label>
            <label><input type="checkbox" value="Sala de eventos">🏛 Sala de eventos</label>
            <label><input type="checkbox" value="Rooftop">🌆 Rooftop</label>
            <label><input type="checkbox" value="Restaurante privado">🍽 Restaurante</label>
            <label><input type="checkbox" value="Bar / Coctelería">🍸 Bar / Coctelería</label>
            <label><input type="checkbox" value="Villa / Finca">🏡 Villa / Finca</label>
            <label><input type="checkbox" value="Hotel / Salón">🏨 Hotel / Salón</label>
            <label><input type="checkbox" value="Otro">⭐ Otro</label>
          </div>
        </div>
        <div class="f full"><label>¿Qué incluye tu espacio?</label>
          <div class="feat-opts">
            <label><input type="checkbox" value="DJ booth">🎧 DJ booth</label>
            <label><input type="checkbox" value="Barra negociable">🥃 Barra negociable</label>
            <label><input type="checkbox" value="Cocina / Catering">🍱 Cocina</label>
            <label><input type="checkbox" value="Zona VIP">👑 Zona VIP</label>
            <label><input type="checkbox" value="Pantallas">📺 Pantallas</label>
            <label><input type="checkbox" value="Aparcamiento">🚗 Aparcamiento</label>
            <label><input type="checkbox" value="Acceso PMR">♿ Acceso adaptado</label>
            <label><input type="checkbox" value="Terraza">🌿 Terraza</label>
          </div>
        </div>
        <div class="f full"><label>Días / horarios disponibles para eventos privados</label>
          <input name="availability" placeholder="Ej.: Lunes a jueves desde las 20h, domingos todo el día"></div>
        <div class="f full"><label>Cuéntame más (opcional)</label>
          <textarea name="notes" rows="3" placeholder="Restricciones, aforo mínimo, tipo de eventos que prefieres o evitas…"></textarea>
        </div>
        <div class="f full">
          <label class="check-row">
            <input type="checkbox" required>
            <span>Acepto que VENUZO trate mis datos para gestionar esta solicitud y me presente grupos potenciales. <a href="legal/privacidad.html" target="_blank" style="color:var(--gold-l)">Privacidad</a>.</span>
          </label>
        </div>
        <div class="f full">
          <button class="btn gold" type="submit" style="width:100%;font-size:16px;padding:16px">Enviar — te llamamos en 24h →</button>
        </div>
      </form>
      <div class="notice" style="margin-top:16px">La comisión de VENUZO se acuerda contigo por escrito antes de cualquier presentación. No hay letra pequeña.</div>
    </div>
  </div>
</section>

<footer class="pub"><div class="inner"><div class="cols"><div><a class="brand" href="index.html"><span class="mark">🎭</span><span class="logotype"><span class="name">VENUZO</span><span class="tag">Espacios para eventos</span></span></a></div><div><h4>Legal</h4><a href="legal/terminos.html">Cómo trabajamos</a><a href="legal/privacidad.html">Privacidad</a></div></div><div class="bottom"><span>© 2026 VENUZO</span></div></div></footer>

<script src="assets/js/venuzo.js"></script>
<script>
const ME = 'contacto@venuzo.es'; // ← TU EMAIL REAL
document.getElementById('venueForm').onsubmit = e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const types = [...document.querySelectorAll('#venueForm .feat-opts input:checked')].map(i=>i.value);
  VENUZO.db.venues.push({
    id: VENUZO.uid(), name: d.name, contact: d.contact, phone: d.phone, email: d.email,
    city: d.city, zone: d.zone||'', capacity: +d.capacity||0, priceFrom: +d.priceFrom||0,
    types: types, perks: [], availability: d.availability||'', notes: d.notes||'',
    active: false, photos: [], createdAt: VENUZO.today(), tags: []
  });
  VENUZO.save();
  const body = encodeURIComponent(`NUEVO VENUE — VENUZO\n\nVenue: ${d.name}\nContacto: ${d.contact}\nTeléfono: ${d.phone}\nEmail: ${d.email||'—'}\nCiudad: ${d.city}${d.zone?' · '+d.zone:''}\nCapacidad: ${d.capacity} personas\nPrecio mín.: ${d.priceFrom||'—'}€\nTipos: ${types.join(', ')}\nDisponibilidad: ${d.availability||'—'}\nNotas: ${d.notes||'—'}`);
  window.location.href = `mailto:${ME}?subject=${encodeURIComponent('🏛 Nuevo venue — '+d.name)}&body=${body}`;
  setTimeout(() => location.href = 'gracias.html', 1000);
};
</script>
</body>
</html>
```

---
## FILE: venuzo/admin/index.html (CRM privado — comisión invisible)
```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>CRM privado — VENUZO</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/css/venuzo.css">
<style>
body{background:var(--black)}
#gate{max-width:400px;margin:100px auto;padding:0 20px}
.crm-page{display:none}.crm-page.active{display:block}
.pact-row{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--line);font-size:13px;flex-wrap:wrap;gap:8px}
.pact-row:last-child{border:0}
.pact-fee{font-family:"Playfair Display",serif;font-size:20px;color:var(--gold-l);font-weight:700}
/* ⚠ PRIVADO: tu comisión NO sale en ninguna página pública */
.private-badge{background:rgba(124,92,204,.2);color:#A78BFA;font-size:10px;font-weight:700;letter-spacing:1px;padding:3px 8px;border-radius:6px;text-transform:uppercase}
</style>
</head>
<body>

<!-- VALLA -->
<div id="gate" class="hidden">
  <div class="card">
    <a class="brand" href="../index.html" style="margin-bottom:16px;display:inline-flex">
      <span class="mark">🎭</span>
      <span class="logotype"><span class="name">VENUZO</span><span class="tag">CRM Privado</span></span>
    </a>
    <p class="muted" style="font-size:13px;margin-bottom:20px">Acceso exclusivo. Tu comisión y datos son 100% privados.</p>
    <form id="gateForm" class="fg">
      <div class="f full"><label>PIN</label><input id="gatePin" type="password" inputmode="numeric" autofocus placeholder="4-8 dígitos"></div>
      <div id="gateHint" style="font-size:12px;color:var(--muted);margin:-4px 0 4px"></div>
      <div class="f full"><button class="btn gold" type="submit" style="width:100%;font-size:16px">Entrar →</button></div>
    </form>
  </div>
</div>

<!-- PANEL -->
<div id="panel" class="crm-layout hidden">
  <aside class="crm-side">
    <div class="crm-logo">VENUZO<small>CRM Privado</small></div>
    <div class="crm-nav" id="crmNav">
      <button class="active" data-page="dash">🏠 Panel</button>
      <button data-page="venues">🏛 Venues</button>
      <button data-page="groups">🎉 Grupos</button>
      <button data-page="match">⚡ Matching</button>
      <button data-page="deals">💰 Acuerdos</button>
      <button data-page="finance">📈 Finanzas</button>
      <button data-page="tasks">✅ Tareas</button>
      <button data-page="settings">⚙ Ajustes</button>
    </div>
    <div class="foot">Datos locales (este navegador)<br><a href="../index.html">Ver web →</a></div>
  </aside>
  <main>
    <div class="crm-top">
      <span style="font-size:14px">VENUZO / <b id="crumb">Panel</b></span>
      <div style="display:flex;align-items:center;gap:10px">
        <span class="private-badge">🔒 Comisión privada</span>
        <button class="btn xs danger" onclick="VENUZO.adminLogout()">Salir</button>
      </div>
    </div>
    <div class="crm-content">

      <!-- PANEL -->
      <section class="crm-page active" id="dash">
        <div class="crm-head">
          <div><h1>Panel de control</h1></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm dark" onclick="VENUZO.seedDemo();render()">＋ Demo</button>
            <button class="btn sm gold" onclick="open_new('venue')">＋ Venue</button>
            <button class="btn sm dark" onclick="open_new('group')">＋ Grupo</button>
          </div>
        </div>
        <div class="kpi-grid" id="kpis"></div>
        <div class="grid2" style="margin-top:16px">
          <div class="card"><h3>Facturación mensual</h3><div id="monthBars"></div></div>
          <div class="card"><h3>Pendientes de revisión</h3><div id="pendingList"></div></div>
        </div>
        <div class="notice" style="margin-top:16px">
          <span class="private-badge">🔒 Privado</span> &nbsp;Tu comisión (<span id="commPct"></span>) y tus honorarios nunca aparecen en ninguna página pública. Solo tú los ves aquí.
        </div>
        <div class="notice" style="margin-top:8px">Datos en este navegador. Exporta backups regularmente.</div>
      </section>

      <!-- VENUES -->
      <section class="crm-page" id="venues">
        <div class="crm-head"><div><h1>Venues</h1><p class="muted" style="font-size:13px">Los acuerdos de comisión son privados entre tú y cada venue.</p></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm dark" onclick="exportCSV('venues')">↓ CSV</button>
            <button class="btn sm gold" onclick="open_new('venue')">＋ Añadir</button>
          </div>
        </div>
        <div class="toolbar">
          <input id="qV" placeholder="Buscar nombre, ciudad…" oninput="render()">
          <select id="fV" onchange="render()"><option value="">Todos</option><option value="1">Activos</option><option value="0">Pendientes</option></select>
        </div>
        <div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Ciudad</th><th>Tipo</th><th>Cap.</th><th>Desde</th><th>Comisión</th><th>Estado</th><th></th></tr></thead><tbody id="venueRows"></tbody></table></div>
        <div class="notice" style="margin-top:14px"><span class="private-badge">🔒 Privado</span> &nbsp;La columna "Comisión" es tuya. No sale en ninguna página pública.</div>
      </section>

      <!-- GRUPOS -->
      <section class="crm-page" id="groups">
        <div class="crm-head"><div><h1>Grupos</h1><p class="muted" style="font-size:13px">Los grupos nunca ven el margen que ganas.</p></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn sm dark" onclick="exportCSV('groups')">↓ CSV</button>
            <button class="btn sm gold" onclick="open_new('group')">＋ Añadir</button>
          </div>
        </div>
        <div class="toolbar">
          <input id="qG" placeholder="Buscar nombre, evento…" oninput="render()">
          <select id="fG" onchange="render()"><option value="">Todos los estados</option></select>
        </div>
        <div class="tablewrap"><table><thead><tr><th>Grupo</th><th>Evento</th><th>Ciudad</th><th>Fecha</th><th>Pax</th><th>Presupuesto</th><th>Estado</th><th>Presentaciones</th><th></th></tr></thead><tbody id="groupRows"></tbody></table></div>
      </section>

      <!-- MATCHING -->
      <section class="crm-page" id="match">
        <div class="crm-head">
          <div><h1>Matching</h1><p class="muted" style="font-size:13px">Cruza grupos con venues. Cuando presentes uno, queda registrado (protección de intermediación).</p></div>
          <select id="mSort" onchange="renderMatches()" style="padding:9px 14px;border:1.5px solid var(--line-l);border-radius:9px;background:var(--dark-3);color:var(--white);font-size:13.5px">
            <option value="match">Mejor coincidencia</option><option value="pax">Capacidad</option><option value="price">Precio</option>
          </select>
        </div>
        <div id="matchGrid" class="grid3"></div>
      </section>

      <!-- ACUERDOS -->
      <section class="crm-page" id="deals">
        <div class="crm-head">
          <div><h1>Acuerdos cerrados</h1><p class="muted" style="font-size:13px"><span class="private-badge">🔒 Privado</span> Tu comisión en cada acuerdo — solo visible aquí.</p></div>
          <button class="btn sm gold" onclick="open_new('deal')">＋ Nuevo acuerdo</button>
        </div>
        <div class="tablewrap"><table><thead><tr><th>Grupo</th><th>Venue</th><th>Valor del evento (€)</th><th>Tu comisión</th><th>Cobrado</th><th>Estado</th><th></th></tr></thead><tbody id="dealRows"></tbody></table></div>
      </section>

      <!-- FINANZAS -->
      <section class="crm-page" id="finance">
        <div class="crm-head">
          <div><h1>Finanzas</h1><p class="muted" style="font-size:13px"><span class="private-badge">🔒 Privado</span> Tu comisión real — invisible para clientes y venues.</p></div>
        </div>
        <div class="kpi-grid" id="finKpi"></div>
        <div class="grid2" style="margin-top:16px">
          <div class="card">
            <h3 style="margin-bottom:14px">Simulador de comisión</h3>
            <div class="fg">
              <div class="f"><label>Valor del evento (€)</label><input id="simVal" type="number" value="3000" oninput="sim()"></div>
              <div class="f"><label>Comisión (%)</label><input id="simPct" type="number" oninput="sim()"></div>
            </div>
            <div style="margin-top:16px;display:grid;gap:8px">
              <div class="pact-row"><span class="muted">El cliente paga al venue</span><span style="color:var(--white);font-weight:600" id="simClient">—</span></div>
              <div class="pact-row"><span class="muted">Tu comisión (te paga el venue)</span><span class="pact-fee" id="simFee">—</span></div>
            </div>
            <div class="notice" style="margin-top:14px">El cliente solo ve el precio del venue. Tu comisión la paga el venue directamente a ti, invisible para el grupo.</div>
          </div>
          <div class="card"><h3 style="margin-bottom:14px">Cobros registrados</h3><div id="payList"></div>
            <button class="btn xs dark" onclick="exportCSV('payments')" style="margin-top:10px">↓ CSV cobros</button>
          </div>
        </div>
      </section>

      <!-- TAREAS -->
      <section class="crm-page" id="tasks">
        <div class="crm-head"><div><h1>Tareas</h1></div>
          <button class="btn sm gold" onclick="open_new('task')">＋ Tarea</button></div>
        <div class="grid2">
          <div class="card"><h3>Pendientes</h3><div id="taskOpen"></div></div>
          <div class="card"><h3>Completadas</h3><div id="taskDone"></div></div>
        </div>
      </section>

      <!-- AJUSTES -->
      <section class="crm-page" id="settings">
        <div class="crm-head"><div><h1>Ajustes</h1></div></div>
        <div class="grid2">
          <div class="card">
            <h3 style="margin-bottom:16px">Tu negocio <span class="private-badge">🔒 Privado</span></h3>
            <form id="setForm" class="fg">
              <div class="f"><label>Tu Bizum</label><input name="bizum" id="sBizum" placeholder="+34 600…"></div>
              <div class="f"><label>Email de contacto</label><input name="email" id="sEmail" type="email"></div>
              <div class="f"><label>Comisión por defecto (%)</label><input name="myCommission" id="sCom" type="number" min="0" max="100"></div>
              <div class="f"><label>Comisión fija por defecto (€)</label><input name="commissionFixed" id="sComF" type="number" min="0"></div>
              <div class="f full"><label>Tipo de comisión por defecto</label>
                <select name="commissionType" id="sComT">
                  <option value="percent">Porcentaje del valor del evento</option>
                  <option value="fixed">Importe fijo por acuerdo</option>
                </select>
              </div>
              <div class="f full"><button class="btn gold" type="submit" style="width:100%">Guardar</button></div>
            </form>
          </div>
          <div class="card">
            <h3 style="margin-bottom:16px">Respaldo</h3>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button class="btn sm dark" onclick="VENUZO.exportJSON()">↓ Exportar JSON</button>
              <label class="btn sm dark">↑ Importar<input type="file" id="importFile" accept=".json" hidden></label>
              <button class="btn sm danger" onclick="if(confirm('¿Borrar TODOS los datos?')){localStorage.removeItem('venuzo_v1');location.reload()}">Borrar todo</button>
            </div>
            <hr class="divider">
            <h3 style="margin-bottom:14px">PIN</h3>
            <form id="pinForm" class="fg">
              <div class="f full"><label>Nuevo PIN (4-8 dígitos)</label><input id="newPin" type="password" inputmode="numeric"></div>
              <div class="f full"><button class="btn dark" type="submit" style="width:100%">Actualizar PIN</button></div>
            </form>
          </div>
        </div>
      </section>

    </div>
  </main>
</div>

<!-- Modal alta -->
<div class="modal" id="modal"><div class="modal-box">
  <div class="mhead"><h2 id="mt">—</h2><button class="btn xs dark" onclick="VENUZO.$('modal').classList.remove('open')">✕</button></div>
  <form id="mform" class="fg" style="margin-top:4px"></form>
</div></div>

<!-- Modal cobro -->
<div class="modal" id="payModal"><div class="modal-box">
  <div class="mhead"><h2>Registrar cobro <span class="private-badge">🔒 Privado</span></h2><button class="btn xs dark" onclick="VENUZO.$('payModal').classList.remove('open')">✕</button></div>
  <div id="payDetail" class="notice" style="margin-bottom:14px"></div>
  <form id="payForm" class="fg">
    <div class="f"><label>Importe cobrado (€)</label><input name="amount" type="number" min="0" step="0.01" required></div>
    <div class="f"><label>Fecha</label><input name="date" type="date" required></div>
    <div class="f full"><label>Método</label><select name="method"><option>Bizum</option><option>Transferencia</option><option>Efectivo</option></select></div>
    <div class="f full"><button class="btn gold" type="submit" style="width:100%">Registrar cobro</button></div>
  </form>
  <div class="notice info" style="margin-top:12px">Este cobro solo se ve en tu CRM. Recuerda emitir factura al venue.</div>
</div></div>

<script src="../assets/js/venuzo.js"></script>
<script>
const $ = id => document.getElementById(id), esc = VENUZO.esc, euro = VENUZO.euro, db = VENUZO.db;
let cur = '';

/* ─── Valla ─── */
(async () => {
  if (VENUZO.isAdmin()) { $('gate').classList.add('hidden'); $('panel').classList.remove('hidden'); boot(); return; }
  $('gate').classList.remove('hidden');
  $('gateHint').textContent = VENUZO.pinSet() ? 'Introduce tu PIN.' : 'Primer uso: escribe un PIN (4-8 dígitos) para crearlo.';
})();
$('gateForm').onsubmit = async e => {
  e.preventDefault();
  const pin = $('gatePin').value.trim();
  if (!VENUZO.pinSet()) { if (!await VENUZO.setPin(pin)) return VENUZO.toast('PIN no válido.'); VENUZO.toast('PIN creado.'); }
  else if (!await VENUZO.adminLogin(pin)) return VENUZO.toast('PIN incorrecto.');
  $('gate').classList.add('hidden'); $('panel').classList.remove('hidden'); boot();
};

function boot() {
  const s = db.settings;
  $('sBizum').value = s.bizum||''; $('sEmail').value = s.email||'';
  $('sCom').value = s.myCommission||20; $('sComF').value = s.commissionFixed||500;
  $('sComT').value = s.commissionType||'percent';
  $('commPct').textContent = s.commissionType==='fixed' ? euro(s.commissionFixed)+' fijo' : s.myCommission+'%';
  fillSelects(); render(); sim();
}
function fillSelects() {
  const sopts = VENUZO.STAGES.map(s=>`<option>${s}</option>`).join('');
  $('fG').innerHTML = '<option value="">Todos</option>' + sopts;
}

/* ─── RENDER ─── */
function render() {
  const fin = VENUZO.finance();
  $('kpis').innerHTML = `
    <div class="kpi"><div class="lbl">Cobrado</div><div class="val" style="color:var(--green)">${euro(fin.collected)}</div></div>
    <div class="kpi"><div class="lbl">Devengado</div><div class="val">${euro(fin.accrued)}</div></div>
    <div class="kpi"><div class="lbl">Previsto</div><div class="val">${euro(fin.expected)}</div></div>
    <div class="kpi"><div class="lbl">Acuerdos cerrados</div><div class="val">${fin.closedCount}</div></div>`;
  const months = VENUZO.monthly(); const mk = Object.keys(months).sort().slice(-6);
  const mmx = Math.max(1,...mk.map(k=>months[k]));
  $('monthBars').innerHTML = mk.map(k=>`<div class="bar-row"><span>${k}</span><div class="bar"><span style="width:${months[k]/mmx*100}%"></span></div><b style="color:var(--white)">${euro(months[k])}</b></div>`).join('') || '<p class="muted" style="font-size:13px">Sin cobros aún.</p>';

  const pend = [
    ...db.venues.filter(v=>!v.active).map(v=>`🏛 Activar venue: ${esc(v.name)}`),
    ...db.groups.filter(g=>g.status==='Nuevo contacto').map(g=>`🎉 Contactar grupo: ${esc(g.name)}`),
    ...db.deals.filter(d=>/cerrado/i.test(d.status)).filter(d=>!db.payments.some(p=>p.dealId===d.id)).map(d=>`💰 Cobrar: ${esc(d.groupName)}`),
    ...db.tasks.filter(t=>!t.done).map(t=>`✅ ${esc(t.title)}`)
  ];
  $('pendingList').innerHTML = pend.map(p=>`<div style="font-size:13px;padding:6px 0;border-bottom:1px solid var(--line)">${p}</div>`).join('') || '<p class="muted" style="font-size:13px">Nada pendiente. 🎉</p>';

  // Venues
  const qv = ($('qV').value||'').toLowerCase(), fv = $('fV').value;
  $('venueRows').innerHTML = db.venues.filter(v=>(!qv||(v.name+' '+(v.city||'')).toLowerCase().includes(qv))&&(fv===''||(fv==='1'&&v.active)||(fv==='0'&&!v.active)))
    .map(v=>`<tr>
      <td><b style="color:var(--white)">${esc(v.name)}</b>${(v.tags||[]).includes('DEMO')?'<span class="pill pend" style="margin-left:6px;font-size:10px">DEMO</span>':''}</td>
      <td>${esc(v.city||'—')}</td>
      <td>${esc((v.types||[]).slice(0,1).join('')||'—')}</td>
      <td>${v.capacity||'—'} pax</td>
      <td>${euro(v.priceFrom)}</td>
      <td><b style="color:var(--gold-l)">${v.commissionType==='fixed'?euro(v.commission||db.settings.commissionFixed):((v.commission||db.settings.myCommission)+'%')}</b></td>
      <td>${v.active?'<span class="pill">Activo</span>':'<span class="pill pend">Pendiente</span>'}</td>
      <td>
        <button class="act ${v.active?'r':'g'}" onclick="toggleVenue('${v.id}')">${v.active?'Desactivar':'Activar'}</button>
        <button class="act" onclick="open_new('venue','${v.id}')">✎</button>
        <button class="act r" onclick="del('venues','${v.id}')">✕</button>
      </td></tr>`)
    .join('') || '<tr><td colspan="8" class="muted">Sin venues.</td></tr>';

  // Grupos
  const qg = ($('qG').value||'').toLowerCase(), fg = $('fG').value;
  $('groupRows').innerHTML = db.groups.filter(g=>(!qg||(g.name+' '+(g.eventType||'')+' '+(g.city||'')).toLowerCase().includes(qg))&&(!fg||g.status===fg))
    .map(g=>`<tr>
      <td><b style="color:var(--white)">${esc(g.name)}</b>${(g.tags||[]).includes('DEMO')?'<span class="pill pend" style="margin-left:6px;font-size:10px">DEMO</span>':''}</td>
      <td>${esc(g.eventType||'—')}</td><td>${esc(g.city||'—')}</td>
      <td>${VENUZO.fmt(g.date)}</td><td>${g.pax||'—'}</td>
      <td>${euro(g.budget)}</td>
      <td><span class="pill pend">${esc(g.status||'—')}</span></td>
      <td>${db.presentations.filter(p=>p.groupId===g.id).length}</td>
      <td>
        <button class="act" onclick="open_new('group','${g.id}')">✎</button>
        <button class="act r" onclick="del('groups','${g.id}')">✕</button>
      </td></tr>`)
    .join('') || '<tr><td colspan="9" class="muted">Sin grupos.</td></tr>';

  renderMatches();

  // Acuerdos — TU COMISIÓN SOLO AQUÍ
  $('dealRows').innerHTML = db.deals.map(d => {
    const myFee = VENUZO.myFee(d.venueValue);
    const paid = db.payments.filter(p=>p.dealId===d.id).reduce((a,p)=>a+(+p.amount||0),0);
    return `<tr>
      <td>${esc(d.groupName||'—')}</td>
      <td>${esc(d.venueName||'—')}</td>
      <td>${euro(d.venueValue)}</td>
      <td><b style="color:var(--gold-l)">${euro(myFee)}</b> <span class="private-badge">🔒</span></td>
      <td style="color:${paid>=myFee?'var(--green)':'inherit'}">${euro(paid)}${paid<myFee?` / ${euro(myFee)}`:' ✓'}</td>
      <td><span class="pill ${/cerrado|cobrado/i.test(d.status)?'':'pend'}">${esc(d.status||'—')}</span></td>
      <td>
        <button class="act g" onclick="openPay('${d.id}')">€ Cobrar</button>
        <button class="act r" onclick="del('deals','${d.id}')">✕</button>
      </td></tr>`;
  }).join('') || '<tr><td colspan="7" class="muted">Sin acuerdos registrados.</td></tr>';

  // Finanzas KPI
  const fin2 = VENUZO.finance();
  $('finKpi').innerHTML = `
    <div class="kpi"><div class="lbl">Previsto</div><div class="val">${euro(fin2.expected)}</div></div>
    <div class="kpi"><div class="lbl">Devengado</div><div class="val">${euro(fin2.accrued)}</div></div>
    <div class="kpi"><div class="lbl">Cobrado</div><div class="val" style="color:var(--green)">${euro(fin2.collected)}</div></div>
    <div class="kpi"><div class="lbl">Pendiente</div><div class="val" style="color:var(--gold-l)">${euro(fin2.pending)}</div></div>`;
  $('payList').innerHTML = db.payments.map(p=>`<div class="pact-row"><div><b style="color:var(--white)">${euro(p.amount)}</b> · ${esc(p.method)} · ${esc(p.date)}</div><span class="pill">Cobrado</span></div>`).join('') || '<p class="muted" style="font-size:13px">Sin cobros registrados.</p>';

  // Tareas
  const tr = t => `<div class="pact-row"><div style="font-size:13.5px"><b style="color:var(--white)">${esc(t.title)}</b><br><small class="muted">${t.entity||''} · ${VENUZO.fmt(t.due)}</small></div><button class="act ${t.done?'r':'g'}" onclick="ttask('${t.id}')">${t.done?'Reabrir':'✓'}</button></div>`;
  $('taskOpen').innerHTML = db.tasks.filter(x=>!x.done).map(tr).join('') || '<p class="muted" style="font-size:13px">Nada pendiente.</p>';
  $('taskDone').innerHTML = db.tasks.filter(x=>x.done).map(tr).join('') || '<p class="muted" style="font-size:13px">—</p>';
  sim();
}

function renderMatches() {
  const groups = db.groups.filter(g=>!/perdido/i.test(g.status||''));
  let arr = [];
  groups.forEach(g => db.venues.filter(v=>v.active).forEach(v => {
    const m = VENUZO.match(g, v);
    if (m && m.pct > 0) arr.push({g, v, m});
  }));
  const sort = $('mSort').value;
  if(sort==='pax') arr.sort((a,b)=>a.v.capacity-b.v.capacity);
  else if(sort==='price') arr.sort((a,b)=>a.v.priceFrom-b.v.priceFrom);
  else arr.sort((a,b)=>b.m.pct-a.m.pct);
  $('matchGrid').innerHTML = arr.slice(0,24).map(({g,v,m})=>`
    <div class="card">
      <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin-bottom:6px">${esc(g.name)} → ${esc(v.name)}</div>
      <div style="font-family:'Playfair Display',serif;font-size:28px;font-weight:700;color:var(--green)">${m.pct}%</div>
      <b style="font-size:14px;color:var(--white)">${esc(v.city)} · ${euro(v.priceFrom)} mín.</b>
      <div style="font-size:12px;color:var(--muted);margin:4px 0">✓ ${esc(m.met.join(', '))}</div>
      <div style="font-size:12px;color:var(--muted)">${esc(m.why.slice(0,2).join(' · '))}</div>
      ${m.unmet.length?`<div style="font-size:12px;color:var(--red)">◦ ${esc(m.unmet[0])}</div>`:''}
      <div class="notice info" style="margin:8px 0 0;padding:8px 10px;font-size:12px"><b>Siguiente:</b> ${esc(m.next)}</div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn xs gold" style="flex:1" onclick="presentar('${g.id}','${v.id}')">Presentar →</button>
        <button class="btn xs dark" onclick="open_deal('${g.id}','${v.id}')">+ Acuerdo</button>
      </div>
    </div>`).join('') || '<div class="card muted">Añade venues y grupos para ver coincidencias.</div>';
}

/* ─── Acciones ─── */
function toggleVenue(id){const v=db.venues.find(x=>x.id===id);if(v){v.active=!v.active;VENUZO.save();render();VENUZO.toast(v.active?'Venue activado y público.':'Venue desactivado.');}}
function del(c,id){if(!confirm('¿Eliminar?'))return;VENUZO.db[c]=VENUZO.db[c].filter(x=>x.id!==id);VENUZO.save();render();}
function ttask(id){const x=db.tasks.find(t=>t.id===id);if(x){x.done=!x.done;VENUZO.save();render();}}
function presentar(gid,vid){
  VENUZO.recordPresentation(vid,gid);
  const g=db.groups.find(x=>x.id===gid);if(g&&g.status==='Nuevo contacto')g.status='Presentado';
  VENUZO.save();render();VENUZO.toast('Presentación registrada. El grupo no sabe cómo accediste al venue.');
}
function open_deal(gid,vid){
  const g=db.groups.find(x=>x.id===gid),v=db.venues.find(x=>x.id===vid);
  if(!g||!v)return;
  // Usar modal en lugar de prompt nativo para evitar bloqueos
  VENUZO.$('mt').textContent='Registrar acuerdo';
  VENUZO.$('mform').innerHTML=`
    <div class="f full"><div style="font-size:13px;color:rgba(255,255,255,.65);margin-bottom:10px">
      <b style="color:var(--white)">${esc(g.name)}</b> → <b style="color:var(--white)">${esc(v.name)}</b>
    </div></div>
    <div class="f"><label>Valor del evento (€ que el venue cobra al grupo)</label><input name="venueValue" type="number" min="0" value="${v.priceFrom||0}" required></div>
    <div class="f"><label>Fecha del evento</label><input name="date" type="date" value="${g.date||VENUZO.today()}"></div>
    <div class="f full"><label>Estado inicial</label><select name="status"><option>Negociación</option><option>Acuerdo cerrado</option></select></div>
    <div class="f full" style="background:rgba(212,168,67,.08);border:1px solid rgba(212,168,67,.2);border-radius:10px;padding:12px">
      <span style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--gold)">🔒 Tu comisión (privada)</span><br>
      <span class="muted" style="font-size:12px">Calculada automáticamente al guardar. No sale en ninguna página pública.</span>
    </div>
    <div class="f full"><button class="btn gold" type="button" style="width:100%" onclick="saveDeal('${gid}','${vid}')">Registrar acuerdo</button></div>`;
  cur='_deal_direct';
  VENUZO.$('modal').classList.add('open');
}

let payDeal=null;
function openPay(id){
  payDeal=db.deals.find(d=>d.id===id);if(!payDeal)return;
  const fee=VENUZO.myFee(payDeal.venueValue);
  $('payDetail').innerHTML=`<b style="color:var(--white)">${esc(payDeal.groupName)}</b> → <b style="color:var(--white)">${esc(payDeal.venueName)}</b><br>Valor del evento: ${euro(payDeal.venueValue)} · <b style="color:var(--gold-l)">Tu comisión: ${euro(fee)}</b><br>Bizum: <b>${esc(db.settings.bizum||'configura en Ajustes')}</b>`;
  const f=$('payForm');f.reset();f.amount.value=fee.toFixed(2);f.date.value=VENUZO.today();
  VENUZO.$('payModal').classList.add('open');
}
$('payForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
  db.payments.push({id:VENUZO.uid(),dealId:payDeal&&payDeal.id,amount:+d.amount,method:d.method,date:d.date,desc:(payDeal?payDeal.groupName+' — '+payDeal.venueName:''),status:'Cobrado'});
  if(payDeal)payDeal.status='Cobrado';VENUZO.save();VENUZO.$('payModal').classList.remove('open');VENUZO.toast('Cobrado: '+euro(+d.amount));render();};

function sim(){
  const val=+$('simVal').value||0,pct=+$('simPct').value||0;
  $('simClient').textContent=euro(val);$('simFee').textContent=euro(Math.round(val*pct/100));
}

/* ─── Alta genérica ─── */
function open_new(type, editId) {
  cur=type;
  VENUZO.$('mt').textContent={venue:editId?'Editar venue':'Nuevo venue',group:editId?'Editar grupo':'Nuevo grupo',deal:'Nuevo acuerdo',task:'Nueva tarea'}[type];
  const f=(n,l,t='text',opts=[])=>`<div class="f"><label>${l}</label>${t==='select'?`<select name="${n}">${opts.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input name="${n}" type="${t}" required>`}</div>`;
  const ff=(n,l,t='text')=>`<div class="f full"><label>${l}</label><input name="${n}" type="${t}"></div>`;
  let h='';
  if(type==='venue') h=f('name','Nombre del venue')+f('contact','Contacto')+f('phone','Teléfono','tel')+f('email','Email','email')+f('city','Ciudad')+f('zone','Zona')+f('capacity','Capacidad','number')+f('priceFrom','Precio mínimo (€)','number')+f('commission','Tu comisión (% o €)','number')+f('commissionType','Tipo comisión','select',['percent','fixed'])+ff('notes','Notas privadas');
  if(type==='group') h=f('name','Nombre del grupo')+f('contact','Contacto')+f('pax','Personas','number')+f('city','Ciudad')+f('eventType','Tipo de evento','select',VENUZO.EVENT_TYPES)+f('date','Fecha','date')+f('budget','Presupuesto (€)','number')+f('status','Estado','select',VENUZO.STAGES)+ff('notes','Notas');
  if(type==='deal') h=f('groupName','Nombre del grupo')+f('venueName','Nombre del venue')+f('venueValue','Valor del evento (€)','number')+f('date','Fecha','date')+f('status','Estado','select',['Negociación','Acuerdo cerrado','Cobrado','Perdido']);
  if(type==='task') h=f('title','Tarea')+f('due','Vence','date')+ff('entity','Relacionada con');
  VENUZO.$('mform').innerHTML=h+`<div class="f full"><button class="btn gold" type="submit" style="width:100%">Guardar</button></div>`;
  if(editId&&type==='venue'){const v=db.venues.find(x=>x.id===editId);const fm=VENUZO.$('mform');['name','contact','phone','email','city','zone','capacity','priceFrom','commission','notes'].forEach(k=>{if(fm[k])fm[k].value=v[k]||'';});if(fm.commissionType)fm.commissionType.value=v.commissionType||'percent';VENUZO.$('mform').dataset.editId=editId;}
  if(editId&&type==='group'){const g=db.groups.find(x=>x.id===editId);const fm=VENUZO.$('mform');['name','contact','city','notes'].forEach(k=>{if(fm[k])fm[k].value=g[k]||'';});if(fm.pax)fm.pax.value=g.pax||'';if(fm.budget)fm.budget.value=g.budget||'';if(fm.date)fm.date.value=g.date||'';if(fm.eventType)fm.eventType.value=g.eventType||'';if(fm.status)fm.status.value=g.status||'';VENUZO.$('mform').dataset.editId=editId;}
  VENUZO.$('modal').classList.add('open');
}
function saveDeal(gid,vid){
  const d2=Object.fromEntries(new FormData(VENUZO.$('mform')));
  const g=db.groups.find(x=>x.id===gid),v=db.venues.find(x=>x.id===vid);
  db.deals.push({id:VENUZO.uid(),groupId:gid,venueId:vid,groupName:g.name,venueName:v.name,venueValue:+d2.venueValue||0,status:d2.status||'Acuerdo cerrado',date:d2.date||VENUZO.today(),commission:v.commission||null,commissionType:v.commissionType||null});
  VENUZO.save();VENUZO.$('modal').classList.remove('open');render();
  VENUZO.toast('Acuerdo registrado. Tu comisión: '+euro(VENUZO.myFee(+d2.venueValue)));
}
VENUZO.$('mform').onsubmit=e=>{  e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const eid=e.target.dataset.editId;
  if(cur==='venue'){if(eid){const v=db.venues.find(x=>x.id===eid);Object.assign(v,d,{capacity:+d.capacity||0,priceFrom:+d.priceFrom||0,commission:+d.commission||null});delete e.target.dataset.editId;}else db.venues.push({id:VENUZO.uid(),...d,capacity:+d.capacity||0,priceFrom:+d.priceFrom||0,commission:+d.commission||null,active:false,photos:[],types:[],perks:[],tags:[]});}
  if(cur==='group'){if(eid){const g=db.groups.find(x=>x.id===eid);Object.assign(g,d,{pax:+d.pax||0,budget:+d.budget||0});delete e.target.dataset.editId;}else db.groups.push({id:VENUZO.uid(),...d,pax:+d.pax||0,budget:+d.budget||0,createdAt:VENUZO.today(),tags:[]});}
  if(cur==='deal') db.deals.push({id:VENUZO.uid(),...d,venueValue:+d.venueValue||0,date:d.date||VENUZO.today()});
  if(cur==='task') db.tasks.push({id:VENUZO.uid(),...d,done:false});
  VENUZO.save();VENUZO.$('modal').classList.remove('open');render();VENUZO.toast('Guardado.');
};

/* ─── Ajustes ─── */
$('setForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));Object.assign(db.settings,{bizum:d.bizum,email:d.email,myCommission:+d.myCommission||20,commissionFixed:+d.commissionFixed||500,commissionType:d.commissionType});VENUZO.save();VENUZO.toast('Ajustes guardados.');boot();};
$('pinForm').onsubmit=async e=>{e.preventDefault();const ok=await VENUZO.setPin($('newPin').value.trim());VENUZO.toast(ok?'PIN actualizado.':'PIN no válido.');if(ok)$('newPin').value='';};
$('importFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const fr=new FileReader();fr.onload=()=>{try{const d=JSON.parse(fr.result);if(!d.venues||!d.groups)throw 0;localStorage.setItem('venuzo_v1',fr.result);VENUZO.toast('Importado. Recargando…');setTimeout(()=>location.reload(),700);}catch(err){VENUZO.toast('Archivo no válido.');}};fr.readAsText(f);};

function exportCSV(k){if(k==='venues')VENUZO.download('venues',db.venues,[['Nombre',v=>v.name],['Ciudad',v=>v.city],['Capacidad',v=>v.capacity],['Precio mín',v=>v.priceFrom],['Activo',v=>v.active?'Sí':'No']]);if(k==='groups')VENUZO.download('grupos',db.groups,[['Nombre',g=>g.name],['Evento',g=>g.eventType],['Ciudad',g=>g.city],['Fecha',g=>g.date],['Pax',g=>g.pax],['Presupuesto',g=>g.budget],['Estado',g=>g.status]]);if(k==='payments')VENUZO.download('cobros',db.payments,[['Importe',p=>p.amount],['Método',p=>p.method],['Fecha',p=>p.date]]);}

/* ─── Nav ─── */
document.querySelectorAll('.crm-nav button').forEach(b=>b.onclick=()=>go(b.dataset.page));
function go(id){document.querySelectorAll('.crm-nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===id));document.querySelectorAll('.crm-page').forEach(x=>x.classList.toggle('active',x.id===id));$('crumb').textContent=document.querySelector(`[data-page="${id}"]`).textContent.trim();}
if(VENUZO.isAdmin())go('dash');
</script>
</body>
</html>
```


---

## DATOS CLAVE DEL PROYECTO

| Métrica | Valor |
|---|---|
| Páginas públicas | 12 |
| Páginas de portal (login requerido) | 4 |
| CRM privados | 2 (uno por vertical) |
| Tecnología | HTML + CSS + JS vanilla, sin frameworks |
| Base de datos | localStorage (fase actual) — diseñado para migrar a Supabase |
| Backend | Ninguno aún — [BACKEND-PENDIENTE] marcado en el código |
| Autenticación | Hash SHA-256 con sal + PIN de admin |
| Comisión para candidatos/grupos | 0€ — nunca aparece en web pública |
| Comisión para propietarios/venues | Privada — solo visible en CRM con PIN |
| Motor de matching | 5-8 criterios objetivos, pesos editables, sin categorías protegidas |
| Protección anti-salto | Presentaciones registradas con fecha + cláusula 6 meses |
| Deploy | GitHub Pages — https://jose23andres-bit.github.io/nexo/ |

## URLS LIVE

- Entrada: https://jose23andres-bit.github.io/nexo/
- NEXO Rooms: https://jose23andres-bit.github.io/habinza/
- NEXO Events: https://jose23andres-bit.github.io/venuzo/
- CRM Rooms: https://jose23andres-bit.github.io/habinza/admin.html
- CRM Events: https://jose23andres-bit.github.io/venuzo/admin/index.html

---
*Archivo generado automáticamente para análisis con IA. Contiene el código fuente completo del proyecto NEXO.*
