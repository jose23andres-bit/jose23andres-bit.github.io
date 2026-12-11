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
