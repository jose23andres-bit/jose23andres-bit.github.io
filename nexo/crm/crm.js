/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — CRM interno (captación manual de propietarios y buscadores)
   Solo para la cuenta de administrador. Los datos se guardan en tu cuenta (Supabase,
   08_crm.sql) y se ven igual en cualquier dispositivo. Si 08_crm.sql aún no está
   instalado, funciona como antes: solo en este navegador. Copias: Ajustes → Exportar.
   Todo lo que se pinta se escapa; las importaciones se validan.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const KEY = 're-crm-v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const todayISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const nowISO = () => new Date().toISOString();
  const fmtD = d => d ? new Date(String(d).length > 10 ? d : d + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const eur = n => (Number(n) || 0).toLocaleString('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' }) + ' €';
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(16).slice(2);

  const OWNER_STAGES = [['detectado', 'Detectado'], ['contactado', 'Contactado'], ['visita', 'Visita / verificación'], ['publicado', 'Publicado'], ['alquilado', 'Alquilado'], ['descartado', 'Descartado']];
  const SEEKER_STAGES = [['nuevo', 'Nuevo'], ['contactado', 'Contactado'], ['visitas', 'Visitas'], ['coincidencia', 'Coincidencia'], ['cerrado', 'Cerrado'], ['descartado', 'Descartado']];
  const ROOM_STATUS = [['captada', 'Captada'], ['publicada', 'Publicada'], ['alquilada', 'Alquilada'], ['pausada', 'Pausada']];
  const SOURCES = ['Llamada', 'WhatsApp', 'Instagram', 'Recomendación', 'Cartel o calle', 'Otro portal (a mano)', 'Web ROOMSEDITION', 'Otro'];
  const NIGHTS = [['1', '1 noche'], ['2', '2 noches'], ['7', '1 semana'], ['15', '15 noches'], ['30', '1 mes'], ['90', '3 meses'], ['180', '6 meses'], ['365', '1 año']];
  const NOTE_TYPES = ['Nota', 'Llamada', 'Mensaje', 'Visita', 'Correo'];
  const stageName = (list, k) => (list.find(x => x[0] === k) || [k, k])[1];

  const DEFAULT_TEMPLATES = [
    { id: 't1', name: 'Primer contacto con propietario', text: 'Hola {nombre}, soy de ROOMSEDITION. Vi que tienes una habitación en {zona}, {ciudad}. Publicar es gratis y nos encargamos de enseñarla a personas interesadas. ¿Te va bien que te llame un momento?' },
    { id: 't2', name: 'Primer contacto con buscador', text: 'Hola {nombre}, soy de ROOMSEDITION. Me dijiste que buscas habitación en {ciudad}. Cuéntame qué zona prefieres, tu presupuesto y desde cuándo la necesitas, y te enseño opciones.' },
    { id: 't3', name: 'Propuesta de habitación', text: 'Hola {nombre}, tengo una habitación en {zona}, {ciudad} por {precio}. ¿Quieres que te envíe las fotos y el recorrido en 3D?' },
    { id: 't4', name: 'Seguimiento tras visita', text: 'Hola {nombre}, ¿qué tal la visita? Si te encaja, te ayudo con los siguientes pasos. Si no, dime qué cambiarías y busco otras opciones.' },
  ];
  const fresh = () => ({ ver: 1, owners: [], seekers: [], rooms: [], tasks: [], templates: DEFAULT_TEMPLATES.map(t => Object.assign({}, t)), settings: { commissionPct: 50, lastExport: null } });
  function sane(d) {
    if (!d || d.ver !== 1) return null;
    const o = fresh();
    ['owners', 'seekers', 'rooms', 'tasks', 'templates'].forEach(k => { if (Array.isArray(d[k])) o[k] = d[k].filter(x => x && typeof x === 'object' && typeof x.id === 'string'); });
    if (!o.templates.length) o.templates = fresh().templates;
    if (d.settings && typeof d.settings === 'object') {
      const p = Number(d.settings.commissionPct); o.settings.commissionPct = p >= 0 && p <= 100 ? p : 50;
      o.settings.lastExport = typeof d.settings.lastExport === 'string' ? d.settings.lastExport : null;
    }
    [...o.owners, ...o.seekers].forEach(c => { if (!Array.isArray(c.notes)) c.notes = []; if (!c.consent || typeof c.consent !== 'object') c.consent = { ok: false, date: null, how: 'verbal' }; });
    return o;
  }
  const A = window.REApi;
  let db = fresh();
  // mode: 'cloud' (en tu cuenta) | 'local' (solo este navegador, si falta 08_crm.sql)
  const store = { mode: 'local', version: 0, timer: null, saving: false, dirty: false, savedAt: null, err: '', oldLocal: false };
  const localLoad = () => { try { return sane(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
  const localSave = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch (e) { toast('No se pudo guardar: el navegador no tiene espacio.'); return false; } };
  const save = () => {
    if (store.mode === 'cloud') { store.dirty = true; clearTimeout(store.timer); store.timer = setTimeout(push, 700); }
    else localSave();
    paintNav(); paintBanner(); paintSync();
  };
  const missing = e => e && (e.status === 404 || /PGRST202|Could not find the function|re_crm_store/.test(String(e.message || '') + (e.code || '')));
  async function pull() {
    const r = await A.rpc('re_admin_crm_get');
    const row = (Array.isArray(r) ? r[0] : r) || { data: null, version: 0 };
    return { data: row.data ? sane(row.data) : null, version: Number(row.version) || 0, at: row.updated_at || null };
  }
  async function push() {
    if (store.mode !== 'cloud' || !store.dirty) return;
    if (store.saving) { clearTimeout(store.timer); store.timer = setTimeout(push, 400); return; }
    store.saving = true; store.dirty = false; paintSync();
    try {
      store.version = Number(await A.rpc('re_admin_crm_save', { p_data: JSON.parse(JSON.stringify(db)), p_version: store.version })) || store.version + 1;
      store.savedAt = new Date(); store.err = '';
    } catch (e) {
      const raw = String((e && e.message) || '');
      if (/CRM_CONFLICTO/.test(raw)) {
        try { const r = await pull(); db = r.data || fresh(); store.version = r.version; store.err = ''; render(); toast(A.friendly(e) + ' Repite tu último cambio.'); } catch (x) { store.dirty = true; store.err = 'offline'; }
      } else if (/NO_AUTORIZADO|JWT|401/.test(raw) || (e && e.status === 401)) { store.dirty = true; store.err = 'auth'; }
      else if (/CRM_DEMASIADO_GRANDE|CRM_NO_VALIDO/.test(raw)) { store.err = 'big'; toast(A.friendly(e)); }
      else { store.dirty = true; store.err = 'offline'; clearTimeout(store.timer); store.timer = setTimeout(push, 6000); }
    }
    store.saving = false; paintSync(); paintBanner();
  }
  function paintSync() {
    const el = $('#sync'); if (!el) return;
    const hm = d => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    let t, cls = '';
    if (store.mode === 'local') { t = 'Guardado solo en este navegador'; cls = 'warn'; }
    else if (store.err === 'offline') { t = 'Sin conexión: se guardará al volver'; cls = 'warn'; }
    else if (store.err === 'auth') { t = 'La sesión ha caducado: vuelve a entrar'; cls = 'bad'; }
    else if (store.saving || store.dirty) t = 'Guardando…';
    else t = 'Guardado en tu cuenta' + (store.savedAt ? ' · ' + hm(store.savedAt) : '');
    el.className = 'sync ' + cls; el.textContent = t;
  }

  const ui = { q: '', mode: { owner: 'board', seeker: 'board' }, matchBy: 'seeker', roomFilter: '' };
  let toastT;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400); }
  const phoneDigits = p => String(p || '').replace(/[^\d]/g, '');
  function waLink(p, text) { let d = phoneDigits(p); if (d.length === 9 && /^[6-9]/.test(d)) d = '34' + d; if (d.length < 9) return ''; return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : ''); }
  const telLink = p => { const d = String(p || '').replace(/[^\d+]/g, ''); return d.length >= 6 ? 'tel:' + d : ''; };
  function copy(text) {
    const ok = () => toast('Mensaje copiado');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, () => window.prompt('Copia el mensaje:', text));
    else window.prompt('Copia el mensaje:', text);
  }

  /* ── Lógica de negocio ── */
  const monthly = r => (r.unit === 'night' ? Number(r.price) * 30 : Number(r.price)) || 0;
  const firstRental = r => r.unit === 'night' ? Number(r.price) * Math.max(1, Number(r.minStay) || 1) : Number(r.price) * Math.max(1, Math.round((Number(r.minStay) || 30) / 30));
  const commission = r => firstRental(r) * (db.settings.commissionPct / 100);
  const activeOwner = o => o.stage !== 'descartado';
  const activeSeeker = s => !['cerrado', 'descartado'].includes(s.stage);
  function score(s, r) {
    if (!['publicada', 'captada'].includes(r.status)) return 0;
    if (!norm(r.city) || norm(r.city) !== norm(s.city)) return 0;
    let p = 50; const m = monthly(r), b = Number(s.budgetMax) || 0;
    if (b) { if (m <= b) p += 25; else if (m <= b * 1.1) p += 8; else return 0; } else p += 10;
    const zs = norm(s.zones).split(/[,;]/).map(x => x.trim()).filter(Boolean);
    if (zs.length && zs.some(z => norm(r.zone).includes(z))) p += 15;
    if (r.availableFrom && s.from) { const diff = (new Date(r.availableFrom) - new Date(s.from)) / 864e5; p += diff <= 0 ? 5 : diff > 30 ? -10 : 0; }
    if (Number(r.minStay) && Number(s.nights) && Number(r.minStay) > Number(s.nights)) return 0;
    return Math.max(0, Math.min(100, Math.round(p)));
  }
  const matchesFor = (s, n = 3) => db.rooms.map(r => ({ r, p: score(s, r) })).filter(x => x.p >= 40).sort((a, b) => b.p - a.p).slice(0, n);
  const ownerOf = r => db.owners.find(o => o.id === r.ownerId);
  const contactOf = ref => ref && (ref.kind === 'owner' ? db.owners : db.seekers).find(c => c.id === ref.id);
  const fill = (t, v) => t.replace(/\{(nombre|ciudad|zona|precio)\}/g, (_, k) => v[k] || '');

  /* ── Navegación ── */
  const I = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const ROUTES = [
    ['panel', 'Panel', I('<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>')],
    ['propietarios', 'Propietarios', I('<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>')],
    ['buscadores', 'Buscadores', I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>')],
    ['habitaciones', 'Habitaciones', I('<path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18h18M6 10V6h12v4"/>')],
    ['coincidencias', 'Coincidencias', I('<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>')],
    ['agenda', 'Agenda', I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')],
    ['plantillas', 'Plantillas', I('<path d="M4 5h16v11H8l-4 4z"/>')],
    ['ajustes', 'Ajustes', I('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>')],
  ];
  const route = () => { const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0]; return ROUTES.some(r => r[0] === h) ? h : (h === 'buscar' ? 'buscar' : 'panel'); };
  function counts() {
    const t = todayISO(), due = db.tasks.filter(x => !x.done && x.due && x.due <= t).length;
    return { propietarios: db.owners.filter(activeOwner).length, buscadores: db.seekers.filter(activeSeeker).length, habitaciones: db.rooms.length, agenda: due };
  }
  function paintNav() {
    const c = counts(), cur = route();
    $('#nav').innerHTML = ROUTES.map(([k, n, ic]) => `<a href="#/${k}" class="${cur === k ? 'on' : ''}">${ic}${n}${c[k] ? `<span class="n${k === 'agenda' ? ' hot' : ''}">${c[k]}</span>` : ''}</a>`).join('');
  }
  function paintBanner() {
    const total = db.owners.length + db.seekers.length + db.rooms.length, last = db.settings.lastExport;
    const old = !last || (Date.now() - new Date(last)) > 7 * 864e5;
    let h = '';
    if (store.mode === 'cloud' && store.err === 'auth') h = '<span>Tu sesión ha caducado. Los últimos cambios aún no se han guardado.</span><button class="btn sm" type="button" data-act="relogin">Volver a entrar</button>';
    else if (store.mode === 'cloud' && store.oldLocal) h = '<span>Este navegador tiene un CRM antiguo que no está en tu cuenta.</span><button class="btn sm line" type="button" data-act="oldexport">Descargar esa copia</button><button class="btn sm line" type="button" data-act="olddrop">Borrarla del navegador</button>';
    else if (store.mode === 'local') h = `<span>Para guardar el CRM en tu cuenta y verlo en cualquier dispositivo, instala <b>08_crm.sql</b> en Supabase. Mientras tanto se guarda solo en este navegador${total && old ? (last ? ' (última copia: ' + fmtD(last) + ')' : ' y aún no tienes copia') : ''}.</span>${total ? '<button class="btn sm" type="button" data-act="export">Descargar copia</button>' : ''}`;
    $('#banner').innerHTML = h;
  }

  /* ── Vistas ── */
  const head = (t, sub, tools) => `<div class="head"><div><h1>${t}</h1>${sub ? '<p>' + sub + '</p>' : ''}</div><div class="tools">${tools || ''}</div></div>`;
  const hit = (q, ...vals) => !q || vals.some(v => norm(v).includes(q));

  function vPanel() {
    const t = todayISO(), act = db.owners.filter(activeOwner), seek = db.seekers.filter(activeSeeker);
    const pub = db.rooms.filter(r => r.status === 'publicada'), rented = db.rooms.filter(r => r.status === 'alquilada');
    const potential = seek.filter(s => matchesFor(s, 1).some(m => m.p >= 60)).length;
    const closed = rented.reduce((a, r) => a + commission(r), 0), pot = pub.reduce((a, r) => a + commission(r), 0);
    const tasks = db.tasks.filter(x => !x.done && x.due && x.due <= t).sort((a, b) => a.due.localeCompare(b.due));
    const funnel = (list, key, stages) => { const max = Math.max(1, ...stages.map(s => list.filter(x => x[key] === s[0]).length)); return stages.map(([k, n]) => { const c = list.filter(x => x[key] === k).length; return `<div class="bar"><span>${esc(n)}</span><span class="tr"><i style="width:${c / max * 100}%"></i></span><b>${c}</b></div>`; }).join(''); };
    const recent = [...db.owners.map(o => ({ k: 'owner', c: o })), ...db.seekers.map(s => ({ k: 'seeker', c: s }))].sort((a, b) => String(b.c.updated).localeCompare(String(a.c.updated))).slice(0, 6);
    return head('Panel', 'Resumen de tu captación', '') + `
      <div class="kpis">
        <div class="kpi"><small>Propietarios activos</small><b>${act.length}</b><span>${db.owners.length} en total</span></div>
        <div class="kpi"><small>Habitaciones publicadas</small><b>${pub.length}</b><span>${db.rooms.length} captadas</span></div>
        <div class="kpi"><small>Buscadores activos</small><b>${seek.length}</b><span>${potential} con coincidencia</span></div>
        <div class="kpi"><small>Tareas pendientes hoy</small><b>${tasks.length}</b><span>incluye vencidas</span></div>
        <div class="kpi gold"><small>Comisión de alquileres cerrados</small><b>${eur(closed)}</b><span>${db.settings.commissionPct} % del primer alquiler</span></div>
        <div class="kpi gold"><small>Comisión potencial (publicadas)</small><b>${eur(pot)}</b><span>si todas se alquilan</span></div>
      </div>
      <div class="grid2">
        <div class="panel"><h2>Propietarios por fase</h2>${funnel(db.owners, 'stage', OWNER_STAGES)}</div>
        <div class="panel"><h2>Buscadores por fase</h2>${funnel(db.seekers, 'stage', SEEKER_STAGES)}</div>
        <div class="panel"><h2>Para hoy</h2>${tasks.length ? '<div class="list">' + tasks.slice(0, 6).map(x => { const c = contactOf(x.ref); return `<div class="row"><div class="l"><b>${esc(x.text)}</b><small>${c ? esc(c.name) + ' · ' : ''}${x.due < t ? '<span class="pill bad">Vencida</span> ' : ''}${fmtD(x.due)}</small></div><button class="btn sm line" type="button" data-done="${esc(x.id)}">Hecha</button></div>`; }).join('') + '</div>' : '<p class="empty">Nada pendiente. ¡Bien!</p>'}</div>
        <div class="panel"><h2>Últimos movimientos</h2>${recent.length ? '<div class="list">' + recent.map(({ k, c }) => `<div class="row" data-open="${k}:${esc(c.id)}" style="cursor:pointer"><div class="l"><b>${esc(c.name || 'Sin nombre')}</b><small>${k === 'owner' ? 'Propietario' : 'Buscador'} · ${esc(stageName(k === 'owner' ? OWNER_STAGES : SEEKER_STAGES, c.stage))}</small></div><small>${fmtD(c.updated)}</small></div>`).join('') + '</div>' : '<p class="empty">Todavía no hay contactos. Pulsa «+ Nuevo».</p>'}</div>
      </div>`;
  }

  function card(kind, c) {
    const isO = kind === 'owner', stages = isO ? OWNER_STAGES : SEEKER_STAGES;
    const line = isO ? [c.city, c.zone].filter(Boolean).join(' · ') : [c.city, c.budgetMax ? 'hasta ' + eur(c.budgetMax) : ''].filter(Boolean).join(' · ');
    return `<article class="kc" draggable="true" data-kind="${kind}" data-id="${esc(c.id)}" data-open="${kind}:${esc(c.id)}"><b>${esc(c.name || 'Sin nombre')}</b><small>${esc(line) || '—'}</small><small>${esc(c.source || '')}</small>
      <select class="mv" data-mv="${kind}:${esc(c.id)}" aria-label="Cambiar fase">${stages.map(([k, n]) => `<option value="${k}"${c.stage === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></article>`;
  }
  function vContacts(kind) {
    const isO = kind === 'owner', stages = isO ? OWNER_STAGES : SEEKER_STAGES, list = isO ? db.owners : db.seekers, q = norm(ui.q);
    const rows = list.filter(c => hit(q, c.name, c.phone, c.email, c.city, c.zone, c.zones, c.source));
    const tools = `<div class="seg"><button type="button" data-mode="${kind}:board" class="${ui.mode[kind] === 'board' ? 'on' : ''}">Tablero</button><button type="button" data-mode="${kind}:list" class="${ui.mode[kind] === 'list' ? 'on' : ''}">Lista</button></div><button class="btn" type="button" data-new="${kind}">+ ${isO ? 'Propietario' : 'Buscador'}</button>`;
    let body;
    if (!list.length) body = `<div class="panel empty">Aún no has añadido ${isO ? 'propietarios' : 'buscadores'}. Pulsa «+ ${isO ? 'Propietario' : 'Buscador'}».</div>`;
    else if (ui.mode[kind] === 'board') body = `<div class="board">${stages.map(([k, n]) => { const cs = rows.filter(c => c.stage === k); return `<section class="col" data-stage="${k}" data-kind="${kind}"><h3><span>${esc(n)}</span><span>${cs.length}</span></h3>${cs.map(c => card(kind, c)).join('')}</section>`; }).join('')}</div>`;
    else body = `<div class="tablewrap"><table><thead><tr><th>Nombre</th><th>Teléfono</th><th>Ciudad</th>${isO ? '<th>Zona</th>' : '<th>Presupuesto</th>'}<th>Origen</th><th>Fase</th><th>Actualizado</th></tr></thead><tbody>${rows.map(c => `<tr data-open="${kind}:${esc(c.id)}"><td><b>${esc(c.name || 'Sin nombre')}</b></td><td>${esc(c.phone || '—')}</td><td>${esc(c.city || '—')}</td><td>${isO ? esc(c.zone || '—') : (c.budgetMax ? eur(c.budgetMax) : '—')}</td><td>${esc(c.source || '—')}</td><td><span class="pill gold">${esc(stageName(stages, c.stage))}</span></td><td>${fmtD(c.updated)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Sin resultados.</td></tr>'}</tbody></table></div>`;
    return head(isO ? 'Propietarios' : 'Buscadores', isO ? 'Personas con una habitación que captas a mano' : 'Personas que quieren una habitación', tools) + body;
  }

  function vRooms() {
    const q = norm(ui.q), rows = db.rooms.filter(r => hit(q, r.title, r.city, r.zone, (ownerOf(r) || {}).name) && (!ui.roomFilter || r.status === ui.roomFilter));
    const tools = `<select class="f" id="rf" aria-label="Estado"><option value="">Todos los estados</option>${ROOM_STATUS.map(([k, n]) => `<option value="${k}"${ui.roomFilter === k ? ' selected' : ''}>${n}</option>`).join('')}</select><button class="btn" type="button" data-new="room">+ Habitación</button>`;
    return head('Habitaciones', 'Las habitaciones que has captado', tools) + (db.rooms.length ? `<div class="tablewrap"><table><thead><tr><th>Habitación</th><th>Propietario</th><th>Ciudad / zona</th><th>Precio</th><th>Disponible</th><th>Estado</th><th>Comisión</th></tr></thead><tbody>${rows.map(r => `<tr data-open="room:${esc(r.id)}"><td><b>${esc(r.title)}</b></td><td>${esc((ownerOf(r) || {}).name || '—')}</td><td>${esc([r.city, r.zone].filter(Boolean).join(' · '))}</td><td>${eur(r.price)}${r.unit === 'night' ? ' /noche' : ' /mes'}</td><td>${fmtD(r.availableFrom)}</td><td><span class="pill ${r.status === 'alquilada' ? 'ok' : r.status === 'publicada' ? 'gold' : ''}">${esc(stageName(ROOM_STATUS, r.status))}</span></td><td>${eur(commission(r))}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Sin resultados.</td></tr>'}</tbody></table></div>` : '<div class="panel empty">Aún no hay habitaciones. Pulsa «+ Habitación».</div>');
  }

  function msgVars(s, r) { return { nombre: (s.name || '').split(' ')[0], ciudad: r.city, zona: r.zone, precio: eur(r.price) + (r.unit === 'night' ? ' por noche' : ' al mes') }; }
  function vMatches() {
    const by = ui.matchBy, tools = `<div class="seg"><button type="button" data-by="seeker" class="${by === 'seeker' ? 'on' : ''}">Por buscador</button><button type="button" data-by="room" class="${by === 'room' ? 'on' : ''}">Por habitación</button></div>`;
    const tpl = db.templates.find(t => t.id === 't3') || db.templates[0];
    let body = '';
    if (by === 'seeker') {
      const list = db.seekers.filter(activeSeeker).map(s => ({ s, m: matchesFor(s) })).filter(x => x.m.length);
      body = list.map(({ s, m }) => `<div class="match"><div class="mh"><div><b data-open="seeker:${esc(s.id)}" style="cursor:pointer">${esc(s.name || 'Sin nombre')}</b><br><small>${esc(s.city)} · ${s.budgetMax ? 'hasta ' + eur(s.budgetMax) : 'sin presupuesto'}</small></div><button class="btn sm line" type="button" data-task="seeker:${esc(s.id)}">Crear seguimiento</button></div>
        ${m.map(({ r, p }) => `<div class="row"><div class="l"><b data-open="room:${esc(r.id)}" style="cursor:pointer">${esc(r.title)}</b><small>${esc([r.zone, r.city].filter(Boolean).join(', '))} · ${eur(r.price)}${r.unit === 'night' ? ' /noche' : ' /mes'}</small></div><span class="score">${p}%</span><button class="btn sm line" type="button" data-copy-match="${esc(s.id)}|${esc(r.id)}">Copiar mensaje</button></div>`).join('')}</div>`).join('');
    } else {
      const list = db.rooms.filter(r => ['publicada', 'captada'].includes(r.status)).map(r => ({ r, m: db.seekers.filter(activeSeeker).map(s => ({ s, p: score(s, r) })).filter(x => x.p >= 40).sort((a, b) => b.p - a.p).slice(0, 3) })).filter(x => x.m.length);
      body = list.map(({ r, m }) => `<div class="match"><div class="mh"><div><b data-open="room:${esc(r.id)}" style="cursor:pointer">${esc(r.title)}</b><br><small>${esc([r.zone, r.city].filter(Boolean).join(', '))} · ${eur(r.price)}</small></div></div>
        ${m.map(({ s, p }) => `<div class="row"><div class="l"><b data-open="seeker:${esc(s.id)}" style="cursor:pointer">${esc(s.name || 'Sin nombre')}</b><small>${s.budgetMax ? 'hasta ' + eur(s.budgetMax) : 'sin presupuesto'}</small></div><span class="score">${p}%</span><button class="btn sm line" type="button" data-copy-match="${esc(s.id)}|${esc(r.id)}">Copiar mensaje</button></div>`).join('')}</div>`).join('');
    }
    return head('Coincidencias', 'Cruce automático por ciudad, presupuesto, zona, fechas y estancia (' + esc(tpl.name) + ')', tools) + (body || '<div class="panel empty">Todavía no hay coincidencias. Añade buscadores y habitaciones de la misma ciudad con un presupuesto compatible.</div>');
  }

  function vAgenda() {
    const t = todayISO(), open = db.tasks.filter(x => !x.done), od = open.filter(x => x.due && x.due < t), td = open.filter(x => x.due === t), up = open.filter(x => x.due && x.due > t), nd = open.filter(x => !x.due), dn = db.tasks.filter(x => x.done).slice(-8).reverse();
    const sorter = (a, b) => String(a.due || '9').localeCompare(String(b.due || '9'));
    const grp = (title, arr, extra) => arr.length ? `<div class="panel" style="margin-bottom:14px"><h2>${title} <span class="pill">${arr.length}</span></h2><div class="list">${arr.sort(sorter).map(x => { const c = contactOf(x.ref); return `<div class="row"><div class="l"><b>${esc(x.text)}</b><small>${c ? `<a data-open="${esc(x.ref.kind)}:${esc(c.id)}" style="cursor:pointer;text-decoration:underline">${esc(c.name)}</a> · ` : ''}${fmtD(x.due)}</small></div><div class="tools">${x.done ? `<button class="btn sm line" type="button" data-undo="${esc(x.id)}">Reabrir</button>` : `<button class="btn sm line" type="button" data-done="${esc(x.id)}">Hecha</button>`}<button class="btn sm line" type="button" data-deltask="${esc(x.id)}" aria-label="Borrar tarea">×</button></div></div>`; }).join('')}</div></div>` : '';
    return head('Agenda', 'Llamadas, visitas y seguimientos', '<button class="btn" type="button" data-new="task">+ Tarea</button>') +
      (grp('Vencidas', od) + grp('Hoy', td) + grp('Próximas', up) + grp('Sin fecha', nd) + grp('Hechas recientemente', dn) || '<div class="panel empty">No hay tareas. Pulsa «+ Tarea».</div>');
  }

  function vTemplates() {
    return head('Plantillas', 'Mensajes listos para copiar. Variables: {nombre} {ciudad} {zona} {precio}', '<button class="btn" type="button" data-act="addtpl">+ Plantilla</button>') +
      db.templates.map(t => `<div class="tpl"><h3>${esc(t.name)}</h3><textarea data-tpl="${esc(t.id)}" maxlength="800" aria-label="${esc(t.name)}">${esc(t.text)}</textarea><div class="acts"><button class="btn sm" type="button" data-savetpl="${esc(t.id)}">Guardar</button><button class="btn sm line" type="button" data-copytpl="${esc(t.id)}">Copiar</button><button class="btn sm bad" type="button" data-deltpl="${esc(t.id)}">Borrar</button></div></div>`).join('');
  }

  function vSettings() {
    return head('Ajustes', 'Comisión, copias de seguridad y datos', '') + `
      <div class="panel" style="margin-bottom:14px"><h2>Comisión</h2><label class="fld" style="max-width:240px">% sobre el primer alquiler<input id="pct" type="number" min="0" max="100" step="1" value="${db.settings.commissionPct}"></label><div class="acts"><button class="btn sm" type="button" data-act="savepct">Guardar</button></div><p class="empty" style="text-align:left;padding:10px 0 0">Se usa para estimar la comisión de cada habitación en el panel.</p></div>
      <div class="panel" style="margin-bottom:14px"><h2>Copias de seguridad</h2><p style="color:var(--muted);margin-bottom:12px">${store.mode === 'cloud' ? 'Tus datos se guardan en tu cuenta de administrador y los ves en cualquier dispositivo. Aun así, descarga una copia de vez en cuando.' : 'Ahora mismo tus datos viven solo en este navegador. Si lo borras o cambias de equipo, se pierden. Descarga una copia con frecuencia.'}</p>
        <div class="acts" style="margin-top:0"><button class="btn" type="button" data-act="export">Descargar copia (JSON)</button><button class="btn line" type="button" data-act="import">Restaurar copia</button><button class="btn line" type="button" data-act="csv-owner">Propietarios (CSV)</button><button class="btn line" type="button" data-act="csv-seeker">Buscadores (CSV)</button></div><input type="file" id="imp" accept="application/json,.json" hidden></div>
      <div class="panel" style="margin-bottom:14px"><h2>Protección de datos</h2><p style="color:var(--muted)">Guardas datos personales de terceros: usa solo contactos que te hayan dado permiso o con una base legal clara, informa de para qué los usas y bórralos si lo piden (botón «Eliminar» en cada ficha). Cada contacto registra si dio su consentimiento y cuándo. Consulta con tu gestor el aviso de privacidad que debes entregar.</p></div>
      <div class="panel"><h2>Zona de peligro</h2><p style="color:var(--muted);margin-bottom:12px">${store.mode === 'cloud' ? 'Borra todos los datos del CRM de tu cuenta, en todos tus dispositivos.' : 'Borra todos los datos del CRM de este navegador.'} No se puede deshacer.</p><button class="btn bad" type="button" data-act="reset">Borrar todo</button></div>`;
  }

  function vSearch() {
    const q = norm(ui.q); if (!q) return head('Buscar', '', '') + '<div class="panel empty">Escribe en el buscador.</div>';
    const o = db.owners.filter(c => hit(q, c.name, c.phone, c.email, c.city, c.zone, c.source)), s = db.seekers.filter(c => hit(q, c.name, c.phone, c.email, c.city, c.zones, c.source)), r = db.rooms.filter(x => hit(q, x.title, x.city, x.zone));
    const sec = (t, arr, fn) => arr.length ? `<div class="panel" style="margin-bottom:14px"><h2>${t} <span class="pill">${arr.length}</span></h2><div class="list">${arr.map(fn).join('')}</div></div>` : '';
    return head('Resultados', 'Para «' + esc(ui.q) + '»', '') +
      (sec('Propietarios', o, c => `<div class="row" data-open="owner:${esc(c.id)}" style="cursor:pointer"><div class="l"><b>${esc(c.name)}</b><small>${esc(c.city || '')}</small></div><span class="pill">${esc(stageName(OWNER_STAGES, c.stage))}</span></div>`) +
       sec('Buscadores', s, c => `<div class="row" data-open="seeker:${esc(c.id)}" style="cursor:pointer"><div class="l"><b>${esc(c.name)}</b><small>${esc(c.city || '')}</small></div><span class="pill">${esc(stageName(SEEKER_STAGES, c.stage))}</span></div>`) +
       sec('Habitaciones', r, x => `<div class="row" data-open="room:${esc(x.id)}" style="cursor:pointer"><div class="l"><b>${esc(x.title)}</b><small>${esc(x.city)}</small></div><span class="pill">${esc(stageName(ROOM_STATUS, x.status))}</span></div>`) || '<div class="panel empty">Sin resultados.</div>');
  }

  const VIEWS = { panel: vPanel, propietarios: () => vContacts('owner'), buscadores: () => vContacts('seeker'), habitaciones: vRooms, coincidencias: vMatches, agenda: vAgenda, plantillas: vTemplates, ajustes: vSettings, buscar: vSearch };
  function render() { const r = route(); paintNav(); $('#view').innerHTML = VIEWS[r](); }

  /* ── Ventanas ── */
  const modal = $('#modal'), box = $('#box');
  function openModal(html) { box.innerHTML = '<button class="x" type="button" data-close aria-label="Cerrar">×</button>' + html; modal.classList.add('open'); document.body.style.overflow = 'hidden'; const f = box.querySelector('input,select,textarea'); if (f) f.focus(); }
  function closeModal() { modal.classList.remove('open'); document.body.style.overflow = ''; }
  const fv = (f, n) => (f.elements[n] ? String(f.elements[n].value).trim() : '');
  const opt = (list, cur) => list.map(([k, n]) => `<option value="${esc(k)}"${String(cur) === String(k) ? ' selected' : ''}>${esc(n)}</option>`).join('');

  function notesHtml(c) {
    return (c.notes || []).slice().reverse().map(n => `<div class="note"><small>${esc(n.type)} · ${fmtD(n.t)}</small><br>${esc(n.text)}</div>`).join('') || '<p class="empty" style="padding:8px 0;text-align:left">Sin notas todavía.</p>';
  }
  function contactModal(kind, id) {
    const isO = kind === 'owner', col = isO ? db.owners : db.seekers, stages = isO ? OWNER_STAGES : SEEKER_STAGES;
    let c = id && col.find(x => x.id === id); const isNew = !c;
    if (!c) c = Object.assign({ id: uid(), name: '', phone: '', email: '', city: '', source: SOURCES[0], stage: stages[0][0], notes: [], consent: { ok: false, date: null, how: 'verbal' }, created: nowISO(), updated: nowISO() }, isO ? { zone: '' } : { zones: '', budgetMax: '', from: '', nights: '30', people: '1' });
    const rooms = isO ? db.rooms.filter(r => r.ownerId === c.id) : [], m = !isO && !isNew ? matchesFor(c) : [];
    const wa = waLink(c.phone), tel = telLink(c.phone);
    openModal(`<h2 id="mTitle">${isNew ? 'Nuevo ' + (isO ? 'propietario' : 'buscador') : esc(c.name || 'Sin nombre')}</h2>
      ${isNew ? '' : `<div class="quick">${tel ? `<a class="btn sm line" href="${esc(tel)}">Llamar</a>` : ''}${wa ? `<a class="btn sm line" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${c.email ? `<a class="btn sm line" href="mailto:${esc(c.email)}">Correo</a>` : ''}<button class="btn sm line" type="button" data-task="${kind}:${esc(c.id)}">+ Tarea</button></div>`}
      <form id="fC" novalidate data-kind="${kind}" data-id="${esc(c.id)}" data-isnew="${isNew ? 1 : 0}"><div class="fg">
        <label class="fld full">Nombre<input name="name" maxlength="80" value="${esc(c.name)}" required></label>
        <label class="fld">Teléfono<input name="phone" maxlength="25" inputmode="tel" value="${esc(c.phone)}"></label>
        <label class="fld">Correo<input name="email" type="email" maxlength="120" value="${esc(c.email)}"></label>
        <label class="fld">Ciudad<input name="city" maxlength="60" value="${esc(c.city)}"></label>
        ${isO ? `<label class="fld">Zona<input name="zone" maxlength="60" value="${esc(c.zone)}"></label>`
      : `<label class="fld">Zonas que le interesan<input name="zones" maxlength="100" placeholder="Chamberí, Malasaña" value="${esc(c.zones)}"></label>
        <label class="fld">Presupuesto máximo (€/mes)<input name="budgetMax" type="number" min="0" max="100000" value="${esc(c.budgetMax)}"></label>
        <label class="fld">Entrada<input name="from" type="date" value="${esc(c.from)}"></label>
        <label class="fld">Estancia prevista<select name="nights">${opt(NIGHTS, c.nights)}</select></label>
        <label class="fld">Personas<input name="people" type="number" min="1" max="10" value="${esc(c.people)}"></label>`}
        <label class="fld">Origen<select name="source">${opt(SOURCES.map(s => [s, s]), c.source)}</select></label>
        <label class="fld">Fase<select name="stage">${opt(stages, c.stage)}</select></label>
        <div class="full"><label class="chk"><input type="checkbox" name="consent"${c.consent.ok ? ' checked' : ''}><span>Me ha dado permiso para guardar y usar sus datos${c.consent.date ? ' (' + fmtD(c.consent.date) + ')' : ''}</span></label></div>
        <label class="fld full">Cómo lo dio<select name="how">${opt([['verbal', 'De palabra'], ['mensaje', 'Por mensaje'], ['formulario', 'Formulario'], ['web', 'Cuenta o formulario de la web']], c.consent.how)}</select></label>
      </div><p class="err" id="eC" role="alert"></p>
      <div class="acts"><button class="btn" type="submit">Guardar</button><button class="btn line" type="button" data-close>Cancelar</button>${isNew ? '' : '<button class="btn bad sp" type="button" data-delcontact="' + kind + ':' + esc(c.id) + '">Eliminar</button>'}</div></form>
      ${isNew ? '' : `${isO ? `<div class="sec"><h3>Habitaciones (${rooms.length})</h3>${rooms.map(r => `<div class="row" data-open="room:${esc(r.id)}" style="cursor:pointer"><div class="l"><b>${esc(r.title)}</b><small>${eur(r.price)}</small></div><span class="pill">${esc(stageName(ROOM_STATUS, r.status))}</span></div>`).join('')}<div class="acts"><button class="btn sm line" type="button" data-newroom="${esc(c.id)}">+ Habitación de este propietario</button></div></div>` : `<div class="sec"><h3>Mejores coincidencias</h3>${m.length ? m.map(({ r, p }) => `<div class="row" data-open="room:${esc(r.id)}" style="cursor:pointer"><div class="l"><b>${esc(r.title)}</b><small>${esc([r.zone, r.city].filter(Boolean).join(', '))} · ${eur(r.price)}</small></div><span class="score">${p}%</span></div>`).join('') : '<p class="empty" style="padding:6px 0;text-align:left">Aún no hay habitaciones compatibles.</p>'}</div>`}
        <div class="sec"><h3>Historial</h3><form id="fN" class="fg" data-kind="${kind}" data-id="${esc(c.id)}"><label class="fld"><select name="type" aria-label="Tipo">${opt(NOTE_TYPES.map(t => [t, t]), 'Nota')}</select></label><label class="fld"><input name="text" maxlength="500" placeholder="Qué ha pasado…" aria-label="Nota"></label><div class="full"><button class="btn sm" type="submit">Añadir al historial</button></div></form><div id="nl">${notesHtml(c)}</div></div>`}`);
  }
  function saveContact(f) {
    const kind = f.dataset.kind, isO = kind === 'owner', col = isO ? db.owners : db.seekers, isNew = f.dataset.isnew === '1', err = $('#eC');
    const name = fv(f, 'name'), phone = fv(f, 'phone'), email = fv(f, 'email');
    if (name.length < 2) { err.textContent = 'Escribe el nombre.'; return; }
    if (phone && !/^[+\d][\d\s().-]{5,24}$/.test(phone)) { err.textContent = 'El teléfono no es válido.'; return; }
    if (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) { err.textContent = 'El correo no es válido.'; return; }
    const bm = fv(f, 'budgetMax'); if (!isO && bm && !(Number(bm) >= 0)) { err.textContent = 'El presupuesto no es válido.'; return; }
    let c = col.find(x => x.id === f.dataset.id);
    if (!c) { c = { id: f.dataset.id, notes: [], created: nowISO(), consent: { ok: false, date: null, how: 'verbal' } }; col.push(c); }
    const prev = c.stage; c.name = name; c.phone = phone; c.email = email; c.city = fv(f, 'city'); c.source = fv(f, 'source'); c.stage = fv(f, 'stage');
    if (isO) c.zone = fv(f, 'zone'); else { c.zones = fv(f, 'zones'); c.budgetMax = bm; c.from = fv(f, 'from'); c.nights = fv(f, 'nights'); c.people = fv(f, 'people'); }
    const ok = f.elements.consent.checked; c.consent = { ok, date: ok ? (c.consent.ok && c.consent.date ? c.consent.date : todayISO()) : null, how: fv(f, 'how') };
    if (!isNew && prev !== c.stage) c.notes.push({ t: nowISO(), type: 'Fase', text: stageName(isO ? OWNER_STAGES : SEEKER_STAGES, prev) + ' → ' + stageName(isO ? OWNER_STAGES : SEEKER_STAGES, c.stage) });
    c.updated = nowISO(); save(); closeModal(); render(); toast('Guardado');
  }

  function roomModal(id, ownerId) {
    let r = id && db.rooms.find(x => x.id === id); const isNew = !r;
    if (!r) r = { id: uid(), ownerId: ownerId || '', title: '', city: '', zone: '', price: '', unit: 'month', minStay: '30', availableFrom: '', status: 'captada', notes: '' };
    openModal(`<h2 id="mTitle">${isNew ? 'Nueva habitación' : esc(r.title)}</h2>
      <form id="fR" novalidate data-id="${esc(r.id)}"><div class="fg">
        <label class="fld full">Propietario<select name="ownerId"><option value="">— Sin propietario —</option>${db.owners.map(o => `<option value="${esc(o.id)}"${r.ownerId === o.id ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
        <label class="fld full">Título<input name="title" maxlength="80" value="${esc(r.title)}" placeholder="Habitación exterior en Chamberí"></label>
        <label class="fld">Ciudad<input name="city" maxlength="60" value="${esc(r.city)}"></label>
        <label class="fld">Zona<input name="zone" maxlength="60" value="${esc(r.zone)}"></label>
        <label class="fld">Precio (€)<input name="price" type="number" min="1" max="1000000" value="${esc(r.price)}"></label>
        <label class="fld">Se cobra<select name="unit">${opt([['month', 'Por mes'], ['night', 'Por noche']], r.unit)}</select></label>
        <label class="fld">Estancia mínima<select name="minStay">${opt(NIGHTS, r.minStay)}</select></label>
        <label class="fld">Disponible desde<input name="availableFrom" type="date" value="${esc(r.availableFrom)}"></label>
        <label class="fld full">Estado<select name="status">${opt(ROOM_STATUS, r.status)}</select></label>
        <label class="fld full">Notas<textarea name="notes" maxlength="600">${esc(r.notes)}</textarea></label>
      </div><p class="err" id="eR" role="alert"></p>
      <div class="acts"><button class="btn" type="submit">Guardar</button><button class="btn line" type="button" data-close>Cancelar</button>${isNew ? '' : '<button class="btn bad sp" type="button" data-delroom="' + esc(r.id) + '">Eliminar</button>'}</div></form>`);
  }
  function saveRoom(f) {
    const err = $('#eR'), title = fv(f, 'title'), city = fv(f, 'city'), price = Number(fv(f, 'price'));
    if (title.length < 3) { err.textContent = 'Escribe un título.'; return; }
    if (city.length < 2) { err.textContent = 'Indica la ciudad.'; return; }
    if (!(price > 0)) { err.textContent = 'Indica el precio.'; return; }
    let r = db.rooms.find(x => x.id === f.dataset.id); if (!r) { r = { id: f.dataset.id }; db.rooms.push(r); }
    Object.assign(r, { ownerId: fv(f, 'ownerId'), title, city, zone: fv(f, 'zone'), price, unit: fv(f, 'unit'), minStay: fv(f, 'minStay'), availableFrom: fv(f, 'availableFrom'), status: fv(f, 'status'), notes: fv(f, 'notes') });
    save(); closeModal(); render(); toast('Guardado');
  }
  function taskModal(ref) {
    const [k, id] = ref ? ref.split(':') : [];
    const all = [...db.owners.map(o => ({ k: 'owner', c: o })), ...db.seekers.map(s => ({ k: 'seeker', c: s }))];
    openModal(`<h2 id="mTitle">Nueva tarea</h2><form id="fT" novalidate><div class="fg">
      <label class="fld full">Qué hay que hacer<input name="text" maxlength="140" placeholder="Llamar para confirmar visita"></label>
      <label class="fld">Fecha<input name="due" type="date" value="${todayISO()}"></label>
      <label class="fld">Contacto<select name="ref"><option value="">— Ninguno —</option>${all.map(x => `<option value="${x.k}:${esc(x.c.id)}"${(x.k === k && x.c.id === id) ? ' selected' : ''}>${esc(x.c.name || 'Sin nombre')} (${x.k === 'owner' ? 'propietario' : 'buscador'})</option>`).join('')}</select></label>
      </div><p class="err" id="eT" role="alert"></p><div class="acts"><button class="btn" type="submit">Guardar</button><button class="btn line" type="button" data-close>Cancelar</button></div></form>`);
  }

  /* ── Acciones ── */
  function moveStage(kind, id, stage) {
    const isO = kind === 'owner', c = (isO ? db.owners : db.seekers).find(x => x.id === id), stages = isO ? OWNER_STAGES : SEEKER_STAGES;
    if (!c || c.stage === stage || !stages.some(s => s[0] === stage)) return;
    c.notes.push({ t: nowISO(), type: 'Fase', text: stageName(stages, c.stage) + ' → ' + stageName(stages, stage) }); c.stage = stage; c.updated = nowISO(); save(); render();
  }
  function download(name, mime, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  const csvCell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  function exportCsv(kind) {
    const isO = kind === 'owner', list = isO ? db.owners : db.seekers, stages = isO ? OWNER_STAGES : SEEKER_STAGES;
    const cols = isO ? ['Nombre', 'Teléfono', 'Correo', 'Ciudad', 'Zona', 'Origen', 'Fase', 'Consentimiento', 'Creado'] : ['Nombre', 'Teléfono', 'Correo', 'Ciudad', 'Zonas', 'Presupuesto', 'Entrada', 'Origen', 'Fase', 'Consentimiento', 'Creado'];
    const rows = list.map(c => (isO ? [c.name, c.phone, c.email, c.city, c.zone, c.source, stageName(stages, c.stage), c.consent.ok ? 'Sí ' + (c.consent.date || '') : 'No', c.created] : [c.name, c.phone, c.email, c.city, c.zones, c.budgetMax, c.from, c.source, stageName(stages, c.stage), c.consent.ok ? 'Sí ' + (c.consent.date || '') : 'No', c.created]));
    download((isO ? 'propietarios' : 'buscadores') + '-' + todayISO() + '.csv', 'text/csv;charset=utf-8', '\ufeff' + [cols, ...rows].map(r => r.map(csvCell).join(';')).join('\r\n'));
  }
  function exportJson() { db.settings.lastExport = nowISO(); save(); download('crm-roomsedition-' + todayISO() + '.json', 'application/json', JSON.stringify(db, null, 2)); paintBanner(); toast('Copia descargada'); }
  function importJson(file) {
    if (!file || file.size > 5 * 1024 * 1024) { toast('El archivo no es válido o es demasiado grande.'); return; }
    const rd = new FileReader();
    rd.onload = () => { let d; try { d = sane(JSON.parse(String(rd.result))); } catch (e) { d = null; } if (!d) { toast('Ese archivo no es una copia válida.'); return; } if (!confirm('Esto reemplazará los datos actuales por los de la copia. ¿Continuar?')) return; db = d; save(); render(); toast('Copia restaurada'); };
    rd.readAsText(file);
  }

  /* ── Eventos ── */
  document.addEventListener('click', e => {
    const t = e.target;
    const nm = $('#newMenu'); if (!t.closest('.newwrap')) { nm.hidden = true; $('#newBtn').setAttribute('aria-expanded', 'false'); }
    if (t.closest('#newBtn')) { nm.hidden = !nm.hidden; $('#newBtn').setAttribute('aria-expanded', String(!nm.hidden)); return; }
    if (t.closest('#burger')) { $('#side').classList.toggle('open'); return; }
    if ($('#side').classList.contains('open') && !t.closest('#side')) $('#side').classList.remove('open');
    if (t.closest('[data-close]') || t === modal) { closeModal(); return; }
    let el;
    if ((el = t.closest('[data-new]'))) { nm.hidden = true; const k = el.dataset.new; k === 'room' ? roomModal() : k === 'task' ? taskModal() : contactModal(k); return; }
    if ((el = t.closest('[data-newroom]'))) { roomModal(null, el.dataset.newroom); return; }
    if ((el = t.closest('[data-task]'))) { taskModal(el.dataset.task); return; }
    if ((el = t.closest('[data-mode]'))) { const [k, m] = el.dataset.mode.split(':'); ui.mode[k] = m; render(); return; }
    if ((el = t.closest('[data-by]'))) { ui.matchBy = el.dataset.by; render(); return; }
    if ((el = t.closest('[data-done]'))) { const x = db.tasks.find(y => y.id === el.dataset.done); if (x) { x.done = true; save(); render(); } return; }
    if ((el = t.closest('[data-undo]'))) { const x = db.tasks.find(y => y.id === el.dataset.undo); if (x) { x.done = false; save(); render(); } return; }
    if ((el = t.closest('[data-deltask]'))) { db.tasks = db.tasks.filter(y => y.id !== el.dataset.deltask); save(); render(); return; }
    if ((el = t.closest('[data-copy-match]'))) { const [sid, rid] = el.dataset.copyMatch.split('|'), s = db.seekers.find(x => x.id === sid), r = db.rooms.find(x => x.id === rid); if (s && r) copy(fill((db.templates.find(x => x.id === 't3') || db.templates[0]).text, msgVars(s, r))); return; }
    if ((el = t.closest('[data-copytpl]'))) { const x = db.templates.find(y => y.id === el.dataset.copytpl); if (x) copy(x.text); return; }
    if ((el = t.closest('[data-savetpl]'))) { const x = db.templates.find(y => y.id === el.dataset.savetpl), ta = $('[data-tpl="' + el.dataset.savetpl + '"]'); if (x && ta) { x.text = ta.value.slice(0, 800); save(); toast('Plantilla guardada'); } return; }
    if ((el = t.closest('[data-deltpl]'))) { if (confirm('¿Borrar esta plantilla?')) { db.templates = db.templates.filter(y => y.id !== el.dataset.deltpl); if (!db.templates.length) db.templates = fresh().templates; save(); render(); } return; }
    if ((el = t.closest('[data-delcontact]'))) { const [k, id] = el.dataset.delcontact.split(':'); if (confirm('¿Eliminar este contacto y sus tareas' + (k === 'owner' ? ' y sus habitaciones' : '') + '? No se puede deshacer.')) { (k === 'owner' ? db.owners = db.owners.filter(x => x.id !== id) : db.seekers = db.seekers.filter(x => x.id !== id)); db.tasks = db.tasks.filter(x => !(x.ref && x.ref.id === id)); if (k === 'owner') db.rooms = db.rooms.filter(r => r.ownerId !== id); save(); closeModal(); render(); toast('Contacto eliminado'); } return; }
    if ((el = t.closest('[data-delroom]'))) { if (confirm('¿Eliminar esta habitación?')) { db.rooms = db.rooms.filter(x => x.id !== el.dataset.delroom); save(); closeModal(); render(); } return; }
    if ((el = t.closest('[data-act]'))) {
      const a = el.dataset.act;
      if (a === 'relogin') { A.signOut().then(boot); return; }
      if (a === 'oldexport') { const d = localLoad(); if (d) download('crm-antiguo-navegador-' + todayISO() + '.json', 'application/json', JSON.stringify(d, null, 2)); return; }
      if (a === 'olddrop') { if (confirm('¿Borrar del navegador el CRM antiguo? Lo que hay en tu cuenta no se toca.')) { try { localStorage.removeItem(KEY); } catch (e) {} store.oldLocal = false; paintBanner(); toast('Copia antigua borrada'); } return; }
      if (a === 'logout') { if (store.dirty || store.saving) { toast('Espera un momento: estamos guardando tus cambios.'); return; } A.signOut().then(boot); return; }
      if (a === 'export') exportJson(); else if (a === 'import') $('#imp').click(); else if (a === 'csv-owner') exportCsv('owner'); else if (a === 'csv-seeker') exportCsv('seeker');
      else if (a === 'savepct') { const v = Number($('#pct').value); if (v >= 0 && v <= 100) { db.settings.commissionPct = v; save(); toast('Guardado'); } else toast('Escribe un porcentaje entre 0 y 100.'); }
      else if (a === 'addtpl') { db.templates.push({ id: uid(), name: 'Nueva plantilla', text: 'Hola {nombre}, ' }); save(); render(); }
      else if (a === 'reset') { if (confirm(store.mode === 'cloud' ? '¿Borrar TODOS los datos del CRM de tu cuenta?' : '¿Borrar TODOS los datos del CRM de este navegador?') && confirm('Última confirmación: no se puede deshacer.')) { db = fresh(); save(); render(); toast('Datos borrados'); } }
      return;
    }
    if ((el = t.closest('[data-open]'))) { if (t.closest('select,a[href],button')) return; const [k, id] = el.dataset.open.split(':'); k === 'room' ? roomModal(id) : contactModal(k, id); }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-mv]')) { const [k, id] = t.dataset.mv.split(':'); moveStage(k, id, t.value); }
    if (t.id === 'rf') { ui.roomFilter = t.value; render(); }
    if (t.id === 'imp') { importJson(t.files[0]); t.value = ''; }
  });
  document.addEventListener('submit', e => {
    const f = e.target; e.preventDefault();
    if (f.id === 'fC') saveContact(f);
    else if (f.id === 'fR') saveRoom(f);
    else if (f.id === 'fT') {
      const text = fv(f, 'text'); if (text.length < 2) { $('#eT').textContent = 'Escribe qué hay que hacer.'; return; }
      const ref = fv(f, 'ref'); db.tasks.push({ id: uid(), text, due: fv(f, 'due'), done: false, ref: ref ? { kind: ref.split(':')[0], id: ref.split(':')[1] } : null }); save(); closeModal(); render(); toast('Tarea creada');
    } else if (f.id === 'fN') {
      const text = fv(f, 'text'); if (!text) return;
      const c = (f.dataset.kind === 'owner' ? db.owners : db.seekers).find(x => x.id === f.dataset.id);
      if (c) { c.notes.push({ t: nowISO(), type: fv(f, 'type'), text }); c.updated = nowISO(); save(); $('#nl').innerHTML = notesHtml(c); f.elements.text.value = ''; }
    }
  });
  // Arrastrar y soltar entre fases
  let dragged = null;
  document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.kc'); if (!c) return; dragged = { kind: c.dataset.kind, id: c.dataset.id }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.dataset.id); });
  document.addEventListener('dragover', e => { const col = e.target.closest && e.target.closest('.col'); if (col && dragged && col.dataset.kind === dragged.kind) { e.preventDefault(); $$('.col.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); } });
  document.addEventListener('dragleave', e => { const col = e.target.closest && e.target.closest('.col'); if (col && !col.contains(e.relatedTarget)) col.classList.remove('over'); });
  document.addEventListener('drop', e => { const col = e.target.closest && e.target.closest('.col'); $$('.col.over').forEach(x => x.classList.remove('over')); if (col && dragged && col.dataset.kind === dragged.kind) { e.preventDefault(); moveStage(dragged.kind, dragged.id, col.dataset.stage); } dragged = null; });
  document.addEventListener('dragend', () => { dragged = null; $$('.col.over').forEach(x => x.classList.remove('over')); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $('#newMenu').hidden = true; $('#side').classList.remove('open'); } });
  addEventListener('hashchange', () => { $('#side').classList.remove('open'); render(); });
  $('#q').addEventListener('input', e => {
    ui.q = e.target.value; const r = route();
    if (ui.q.trim() && !['propietarios', 'buscadores', 'habitaciones'].includes(r)) { if (r !== 'buscar') location.hash = '#/buscar'; else render(); }
    else if (!ui.q.trim() && r === 'buscar') location.hash = '#/panel';
    else render();
  });

  /* ── Entrada automática: quien se registra, publica o escribe desde la web (09_captacion.sql) ── */
  const BTYPE = { propietario: 'Propietario particular', hotel: 'Hotel', hostal: 'Hostal', apartamentos: 'Apartamentos', casa_rural: 'Casa rural', coliving: 'Coliving / residencia', eventos: 'Espacio para eventos', otro: 'Otro alojamiento' };
  const day = d => (d ? new Date(d) : new Date()).toISOString().slice(0, 10);
  const exts = c => Array.isArray(c.ext) ? c.ext : (c.ext ? [c.ext] : []);
  const addExt = (c, e) => { const a = exts(c); if (!a.includes(e)) a.push(e); c.ext = a; };
  const hasExt = e => [...db.owners, ...db.seekers, ...db.rooms].some(c => exts(c).includes(e));
  const tail9 = p => phoneDigits(p).slice(-9);
  const findContact = (col, email, phone, ext) => col.find(c => (ext && exts(c).includes(ext)) || (email && c.email && c.email.toLowerCase() === String(email).toLowerCase()) || (phone && tail9(phone).length === 9 && tail9(c.phone) === tail9(phone)));
  function newContact(kind, base) {
    const c = Object.assign({ id: uid(), name: '', phone: '', email: '', city: '', source: 'Web ROOMSEDITION', notes: [], created: nowISO(), updated: nowISO() }, base);
    if (kind === 'owner') { c.zone = c.zone || ''; db.owners.push(c); } else { Object.assign(c, { zones: '', budgetMax: '', from: '', nights: '', people: '' }, base); db.seekers.push(c); }
    return c;
  }
  const task = (text, kind, id) => db.tasks.push({ id: uid(), text: text.slice(0, 200), due: todayISO(), done: false, ref: { kind, id } });
  function absorb(row) {
    const p = row.payload || {}, at = p.at || row.created_at || nowISO(), note = (type, text) => ({ t: at, type, text: String(text).slice(0, 1000) });
    const consent = { ok: true, date: day(at), how: 'web' }, from = [p.source ? 'llegó desde ' + p.source : '', p.referred ? 'por recomendación' : ''].filter(Boolean).join(' · ');
    const nameOf = () => String(p.name || (p.email ? p.email.split('@')[0] : '') || 'Sin nombre').slice(0, 80);
    if (row.kind === 'signup') {
      const ext = 'signup:' + p.user_id; if (hasExt(ext)) return 0;
      let c = findContact(db.seekers, p.email, null, 'user:' + p.user_id);
      if (c) { addExt(c, ext); return 0; }
      c = newContact('seeker', { name: nameOf(), email: p.email || '', stage: 'nuevo', consent, created: at, notes: [note('Nota', 'Se registró en la web' + (from ? ' · ' + from : ''))] });
      addExt(c, ext); addExt(c, 'user:' + p.user_id); return 1;
    }
    if (row.kind === 'listing') {
      const ext = 'listing:' + p.listing_id; if (hasExt(ext)) return 0;
      let c = findContact(db.owners, p.email, p.phone, 'user:' + p.owner_id), isNew = !c;
      if (!c) c = newContact('owner', { name: String(p.company || nameOf()).slice(0, 80), email: p.email || '', phone: p.phone || '', city: p.city || '', zone: p.zone || '', stage: 'visita', consent, created: at });
      else if (['detectado', 'contactado'].includes(c.stage)) { c.notes.push(note('Fase', stageName(OWNER_STAGES, c.stage) + ' → ' + stageName(OWNER_STAGES, 'visita'))); c.stage = 'visita'; }
      addExt(c, 'user:' + p.owner_id); c.updated = nowISO();
      c.notes.push(note('Nota', (p.kind === 'event' ? 'Publicó el espacio «' : 'Publicó la habitación «') + (p.title || '') + '» en ' + (p.city || 'la web') + '. Pendiente de revisión.'));
      if (p.kind !== 'event') db.rooms.push({ id: uid(), ownerId: c.id, title: String(p.title || 'Habitación').slice(0, 80), city: p.city || '', zone: p.zone || '', price: Math.round((Number(p.price_cents) || 0) / 100), unit: p.price_unit === 'night' ? 'night' : 'month', minStay: p.min_stay_nights ? String(p.min_stay_nights) : '', availableFrom: p.available_from || '', status: 'captada', notes: 'Publicada desde la web', ext: [ext] });
      else addExt(c, ext);
      task('Revisar el anuncio «' + (p.title || '') + '» y llamar a ' + c.name, 'owner', c.id);
      return isNew ? 1 : 0;
    }
    if (row.kind === 'partner') {
      const ext = 'partner:' + p.lead_id; if (hasExt(ext)) return 0;
      const escapeLead = p.source === 'escapadas' || /^\[Escapadas\]/.test(String(p.message || ''));
      const type = escapeLead ? 'Escapada / experiencia' : (BTYPE[p.business_type] || 'Alojamiento'), priv = p.business_type === 'propietario';
      let c = findContact(db.owners, p.email, p.phone), isNew = !c;
      if (!c) c = newContact('owner', { name: (priv ? nameOf() : nameOf() + ' · ' + (p.business_name || '')).slice(0, 80), email: p.email || '', phone: p.phone || '', city: p.city || '', source: escapeLead ? 'Web ROOMSEDITION · Escapadas' : 'Web ROOMSEDITION', stage: 'detectado', consent, created: at });
      addExt(c, ext); c.updated = nowISO();
      c.notes.push(note('Nota', (priv ? 'Pidió ayuda para publicar' : 'Solicitud de colaboración: ' + type + ' «' + (p.business_name || '') + '»') + (p.rooms ? ' · ' + p.rooms + (escapeLead ? ' unidades' : ' habitaciones') : '') + (p.website ? ' · ' + p.website : '') + (from ? ' · ' + from : '')));
      if (p.message) c.notes.push(note('Mensaje', p.message));
      task('Escribir por WhatsApp a ' + c.name + (priv ? '' : ' (' + type.toLowerCase() + ')'), 'owner', c.id);
      return isNew ? 1 : 0;
    }
    return 0;
  }
  let importing = false;
  async function importInbox() {
    if (store.mode !== 'cloud' || importing || store.dirty || store.saving) return;
    importing = true;
    try {
      let rows; try { rows = await A.rpc('re_admin_crm_inbox'); } catch (e) { return; }   // sin 09_captacion.sql
      if (!Array.isArray(rows) || !rows.length) return;
      let added = 0; rows.forEach(r => { added += absorb(r); });
      store.dirty = true; await push();
      if (store.dirty || store.err) return;                    // no se guardó: se reintenta la próxima vez
      try { await A.rpc('re_admin_crm_inbox_done', { p_ids: rows.map(r => r.id) }); } catch (e) {}
      render(); paintBanner();
      toast(added ? (added === 1 ? '1 contacto nuevo ha entrado solo al CRM' : added + ' contactos nuevos han entrado solos al CRM') : 'CRM actualizado con la actividad de la web');
    } finally { importing = false; }
  }
  setInterval(() => { if (!document.hidden) importInbox(); }, 120000);

  /* ── Acceso: solo la cuenta de administrador ── */
  function gate(html) { $('#app').hidden = true; const g = $('#gate'); g.hidden = false; g.innerHTML = '<div class="box">' + html + '</div>'; if (window.RELogo) window.RELogo.render(g); }
  async function boot() {
    clearTimeout(store.timer); store.mode = 'local'; store.dirty = false; store.err = ''; store.oldLocal = false; db = fresh();
    if (!A || !A.configured) return gate('<h1>CRM</h1><p>Falta configurar la conexión con la plataforma.</p>');
    if (!(await A.whenReady)) return gate('<h1>CRM</h1><p>No podemos conectar con la plataforma ahora mismo.</p><div class="acts"><button class="btn" type="button" onclick="location.reload()">Reintentar</button></div>');
    if (!A.user()) {
      gate('<span class="glogo" data-logo="horizontal"></span><h1>CRM</h1><p>Solo para la cuenta de administrador. Entra con tu correo y tu contraseña.</p><div class="acts"><button class="btn" type="button" id="gIn">Entrar</button></div>');
      $('#gIn').onclick = () => A.ensureLogin({ reason: 'Entra con tu cuenta de administrador.' }).then(boot).catch(() => {});
      return;
    }
    if (!(await A.checkAdmin())) {
      gate('<h1>Sin permiso</h1><p>El CRM solo está disponible para la cuenta de administrador.</p><div class="acts"><a class="btn line" href="../cuenta.html">Ir a Mi cuenta</a><button class="btn line" type="button" id="gOut">Entrar con otra cuenta</button></div>');
      $('#gOut').onclick = () => A.signOut().then(boot);
      return;
    }
    gate('<h1>CRM</h1><p>Cargando tus datos…</p>');
    const local = localLoad(), hasLocal = !!(local && (local.owners.length || local.seekers.length || local.rooms.length || local.tasks.length));
    try {
      const r = await pull();
      store.mode = 'cloud'; store.version = r.version; store.savedAt = r.at ? new Date(r.at) : null;
      if (!r.version && hasLocal) {
        // Primera vez: pasa a tu cuenta lo que había en este navegador
        db = local; store.dirty = true; await push();
        if (!store.dirty && !store.err) { try { localStorage.removeItem(KEY); } catch (e) {} setTimeout(() => toast('Hemos pasado a tu cuenta el CRM que tenías en este navegador.'), 300); }
      } else {
        db = r.data || fresh();
        store.oldLocal = hasLocal && r.version > 0;
      }
    } catch (e) {
      if (!missing(e)) return gate('<h1>CRM</h1><p>' + esc(A.friendly(e)) + '</p><div class="acts"><button class="btn" type="button" onclick="location.reload()">Reintentar</button></div>');
      store.mode = 'local'; db = local || fresh();
    }
    const u = A.user();
    $('#who').innerHTML = `<span class="sync" id="sync"></span><b>${esc(A.displayName() || u.email || '')}</b><span>${esc(u.email || '')}</span><span class="links"><a href="../admin/index.html">Panel de administración</a><a href="../cuenta.html">Mi cuenta</a><button type="button" data-act="logout">Salir</button></span>`;
    $('#gate').hidden = true; $('#app').hidden = false;
    paintBanner(); paintSync(); render();
    importInbox();
  }
  // Al volver a la pestaña, trae los cambios hechos desde otro dispositivo
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || store.mode !== 'cloud' || store.dirty || store.saving) return;
    try { const r = await pull(); if (r.version > store.version) { db = r.data || fresh(); store.version = r.version; store.savedAt = r.at ? new Date(r.at) : store.savedAt; render(); paintBanner(); paintSync(); toast('Actualizado con los cambios de otro dispositivo'); } } catch (e) {}
    importInbox();
  });
  addEventListener('beforeunload', e => { if (store.mode === 'cloud' && (store.dirty || store.saving)) { push(); e.preventDefault(); e.returnValue = ''; } });
  addEventListener('online', () => { if (store.err === 'offline') { store.err = ''; push(); } });

  if (window.RELogo) window.RELogo.render();
  boot();
  window.__crm = { get db() { return db; }, get store() { return store; }, score, moveStage };   // para pruebas
})();
