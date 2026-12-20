/* VOLVER A TI · ORÍGENES — CRM · utilidades, listas de estados y piezas de interfaz.
   Todo lo que se pinta pasa por esc(). Sin dependencias. */
(function () {
  'use strict';
  const VT = window.VT = window.VT || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const digits = s => String(s || '').replace(/\D/g, '');
  const hit = (q, ...v) => !q || v.some(x => norm(x).includes(q) || (digits(q).length >= 4 && digits(x).includes(digits(q))));
  const pad = n => String(n).padStart(2, '0');
  const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const nowISO = () => new Date().toISOString();
  const toDate = d => d ? new Date(String(d).length <= 10 ? d + 'T12:00:00' : d) : null;
  const fmtD = d => { const x = toDate(d); return x && !isNaN(x) ? x.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; };
  const fmtDT = d => { const x = toDate(d); return x && !isNaN(x) ? x.toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'; };
  const money = (n, cur) => (n === null || n === undefined || n === '' || isNaN(Number(n))) ? '—' :
    Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (cur === 'USD' ? 'US$' : '€');
  const num = (n, d = 0) => (n === null || n === undefined || n === '' || isNaN(Number(n))) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const kg = n => (n === null || n === undefined || n === '') ? '—' : num(n, 2) + ' kg';
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(16).slice(2);
  const round2 = n => Math.round((Number(n) || 0) * 100) / 100;

  /* ── Listas (clave interna → texto) ── */
  const L = {
    orderStatus: [['recibido', 'Recibido'], ['pendiente_confirmacion', 'Pendiente de confirmar'], ['presupuestado', 'Presupuestado'], ['aceptado', 'Aceptado'],
      ['pagado', 'Pagado'], ['preparando', 'Preparando'], ['listo_recogida', 'Listo para recogida'], ['enviado', 'Enviado'], ['en_transito', 'En tránsito'],
      ['incidencia', 'Incidencia'], ['entregado', 'Entregado'], ['cancelado', 'Cancelado'], ['reembolsado', 'Reembolsado']],
    payStatus: [['pending', 'Pendiente'], ['partial', 'Parcial'], ['paid', 'Pagado'], ['refunded', 'Reembolsado'], ['failed', 'Fallido']],
    dirs: [['es-ve', 'España → Venezuela'], ['ve-es', 'Venezuela → España'], ['domestic', 'Nacional']],
    sex: [['f', 'Señora'], ['m', 'Señor']],
    priority: [['baja', 'Baja'], ['normal', 'Normal'], ['alta', 'Alta'], ['urgente', 'Urgente']],
    taskPriority: [['low', 'Baja'], ['normal', 'Normal'], ['high', 'Alta'], ['urgent', 'Urgente']],
    taskStatus: [['open', 'Pendiente'], ['in_progress', 'En curso'], ['done', 'Hecha'], ['cancelled', 'Cancelada']],
    quoteStatus: [['por_validar', 'Por validar'], ['new', 'Nuevo'], ['contacted', 'Contactado'], ['preparing', 'Preparando'], ['sent', 'Enviado'], ['accepted', 'Aceptado'],
      ['rejected', 'Rechazado'], ['expired', 'Caducado'], ['converted', 'Convertido en pedido']],
    quoteType: [['custom_basket', 'Cesta personalizada'], ['wedding', 'Boda'], ['event', 'Evento'], ['corporate', 'Empresa'], ['other', 'Otra ocasión']],
    collabStatus: [['new', 'Por contactar'], ['reviewing', 'En revisión'], ['sample_requested', 'Muestra solicitada'], ['negotiating', 'Negociando'],
      ['approved', 'Aprobada'], ['active', 'Activa'], ['rejected', 'Descartada']],
    collabType: [['Descuento sobre tarifa', 'Descuento sobre tarifa'], ['Producto sin coste a cambio de visibilidad', 'Producto sin coste a cambio de visibilidad'], ['Otra propuesta', 'Otra propuesta']],
    supplierStatus: [['por contactar', 'Por contactar'], ['presupuesto solicitado', 'Presupuesto solicitado'], ['recibido', 'Presupuesto recibido'], ['negociando', 'Negociando'],
      ['aprobado', 'Aprobado'], ['activo', 'Activo'], ['descartado', 'Descartado']],
    incStatus: [['abierta', 'Abierta'], ['en_curso', 'En curso'], ['esperando', 'Esperando respuesta'], ['resuelta', 'Resuelta'], ['cerrada', 'Cerrada']],
    incCat: [['retraso', 'Retraso'], ['perdida', 'Pérdida'], ['dano', 'Daño'], ['documentacion', 'Documentación'], ['direccion', 'Dirección incorrecta'], ['aduana', 'Aduana'], ['pago', 'Pago'], ['otro', 'Otro']],
    payment: [['pending', 'Pendiente'], ['completed', 'Cobrado'], ['failed', 'Fallido'], ['refunded', 'Devuelto'], ['partially_refunded', 'Devuelto en parte']],
    refund: [['pendiente', 'Pendiente'], ['completado', 'Completado'], ['rechazado', 'Rechazado']],
    expense: [['pending', 'Pendiente'], ['approved', 'Aprobado'], ['paid', 'Pagado'], ['rejected', 'Rechazado']],
    po: [['borrador', 'Borrador'], ['enviada', 'Enviada'], ['parcial', 'Recibida en parte'], ['recibida', 'Recibida'], ['cancelada', 'Cancelada']],
    ship: [['pending', 'Pendiente'], ['assigned', 'Asignado'], ['picked_up', 'Recogido'], ['in_transit', 'En tránsito'], ['customs', 'En aduana'],
      ['out_for_delivery', 'En reparto'], ['delivered', 'Entregado'], ['incident', 'Incidencia'], ['returned', 'Devuelto'], ['cancelled', 'Cancelado']],
    rate: [['publica', 'Pública'], ['b2b', 'B2B negociada'], ['pendiente', 'Pendiente'], ['vencida', 'Vencida']],
    lotStatus: [['draft', 'Borrador'], ['published', 'Publicado'], ['paused', 'Pausado'], ['archived', 'Archivado']],
    avail: [['to_confirm', 'A confirmar'], ['available', 'Disponible'], ['limited', 'Limitada'], ['unavailable', 'No disponible']],
    markets: [['es', 'España'], ['ve', 'Venezuela'], ['ambos', 'España y Venezuela']],
    yesno: [['true', 'Sí'], ['false', 'No']],
    dataStatus: [['estimado', 'Estimado'], ['pendiente', 'Pendiente de validar'], ['confirmado', 'Confirmado']],
    stockMove: [['initial', 'Inventario inicial'], ['purchase', 'Compra'], ['sale', 'Salida por envío'], ['adjustment', 'Ajuste'], ['return', 'Devolución'],
      ['waste', 'Merma'], ['reservation', 'Reserva'], ['release', 'Liberación']],
    custType: [['individual', 'Particular'], ['business', 'Empresa'], ['wedding', 'Boda'], ['event', 'Evento']],
    contact: [['whatsapp', 'WhatsApp'], ['phone', 'Teléfono'], ['email', 'Correo']],
    activity: [['note', 'Nota'], ['call', 'Llamada'], ['whatsapp', 'WhatsApp'], ['email', 'Correo'], ['meeting', 'Reunión'], ['status_change', 'Cambio de estado'], ['system', 'Sistema']],
    webKind: [['pedido', 'Pedido'], ['cesta', 'Cesta personalizada'], ['presupuesto', 'Presupuesto'], ['colaboracion', 'Colaboración'], ['contacto', 'Contacto'], ['seguimiento', 'Seguimiento']],
    webStatus: [['nuevo', 'Nuevo'], ['en_curso', 'En curso'], ['cerrado', 'Cerrado'], ['descartado', 'Descartado']],
    roles: [['owner', 'Propietaria/o'], ['admin', 'Administración'], ['ambassador', 'Embajador/a'], ['operations', 'Operaciones'], ['logistics', 'Logística'],
      ['sales', 'Comercial'], ['finance', 'Finanzas'], ['customer', 'Cliente (sin acceso al CRM)']],
    modules: [['dashboard', 'Panel'], ['orders', 'Pedidos y bandeja'], ['customers', 'Clientes'], ['catalog', 'Catálogo'], ['inventory', 'Inventario'],
      ['purchasing', 'Compras'], ['logistics', 'Logística'], ['quotes', 'Presupuestos'], ['partners', 'Proveedores y colaboraciones'], ['payments', 'Cobros'],
      ['finance', 'Gastos e informes'], ['tasks', 'Agenda'], ['incidents', 'Incidencias'], ['templates', 'Plantillas'], ['team', 'Equipo'], ['settings', 'Ajustes'], ['audit', 'Auditoría']],
    templateModule: [['general', 'General'], ['orders', 'Pedidos'], ['quotes', 'Presupuestos'], ['partners', 'Colaboraciones'], ['incidents', 'Incidencias'], ['customers', 'Clientes']]
  };
  const lab = (list, k) => { const f = (L[list] || []).find(x => x[0] === k); return f ? f[1] : (k == null || k === '' ? '—' : k); };
  const TONE = {
    recibido: 'gold', pendiente_confirmacion: 'warn', presupuestado: 'blue', aceptado: 'blue', pagado: 'ok', preparando: 'blue', listo_recogida: 'blue',
    enviado: 'blue', en_transito: 'blue', incidencia: 'bad', entregado: 'ok', cancelado: '', reembolsado: '',
    pending: 'warn', partial: 'warn', paid: 'ok', refunded: '', failed: 'bad', completed: 'ok', partially_refunded: '',
    por_validar: 'warn', new: 'gold', contacted: 'blue', preparing: 'blue', sent: 'blue', accepted: 'ok', rejected: '', expired: '', converted: 'ok',
    reviewing: 'blue', sample_requested: 'blue', negotiating: 'warn', approved: 'ok', active: 'ok',
    abierta: 'bad', en_curso: 'warn', esperando: 'warn', resuelta: 'ok', cerrada: '',
    publica: 'warn', b2b: 'ok', pendiente: 'warn', vencida: 'bad', draft: '', published: 'ok', paused: 'warn', archived: '',
    estimado: 'warn', confirmado: 'ok', nuevo: 'gold', cerrado: '', descartado: '', open: 'gold', in_progress: 'blue', done: 'ok', cancelled: '',
    borrador: '', enviada: 'blue', parcial: 'warn', recibida: 'ok', cancelada: '', urgente: 'bad', alta: 'warn', urgent: 'bad', high: 'warn'
  };
  const pill = (list, k) => `<span class="pill ${TONE[k] || ''}">${esc(lab(list, k))}</span>`;

  /* Banderas (mismo dibujo que la web) */
  const FLAG = {
    es: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#C60B1E"/><rect y="5" width="30" height="10" fill="#FFC400"/></svg>',
    ve: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#CF142B"/><rect width="30" height="13.34" fill="#00247D"/><rect width="30" height="6.67" fill="#FFCC00"/><g fill="#fff"><circle cx="9.5" cy="12.4" r=".7"/><circle cx="10.9" cy="10.8" r=".7"/><circle cx="12.9" cy="9.7" r=".7"/><circle cx="15" cy="9.3" r=".7"/><circle cx="17.1" cy="9.7" r=".7"/><circle cx="19.1" cy="10.8" r=".7"/><circle cx="20.5" cy="12.4" r=".7"/></g></svg>'
  };
  const SYMBOL = '<picture><source type="image/webp" srcset="../img/marca/logo-corazon-128.webp 128w, ../img/marca/logo-corazon-256.webp 256w" sizes="64px"><img src="../img/marca/logo-corazon-256.png" width="256" height="256" alt="" decoding="async"></picture>';

  /* ── Avisos ── */
  let tt = 0;
  function toast(t) { const e = $('#toast'); if (!e) return; e.textContent = t; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 2800); }

  /* ── Ventanas ── */
  const Modal = {
    stack: [],
    open(html, opts = {}) {
      const m = $('#modal'), b = $('#box');
      if (m.classList.contains('open') && !opts.replace) this.stack.push({ html: b.innerHTML, wide: b.classList.contains('wide') });
      b.className = 'box' + (opts.wide ? ' wide' : '');
      b.innerHTML = '<button class="x" type="button" data-close aria-label="Cerrar">×</button>' + html;
      m.classList.add('open'); document.body.style.overflow = 'hidden';
      const f = b.querySelector('[autofocus],input:not([type=hidden]):not([readonly]),select,textarea'); if (f && !opts.nofocus) setTimeout(() => f.focus(), 30);
      if (opts.onOpen) opts.onOpen(b);
      return b;
    },
    close(all) {
      const m = $('#modal'), b = $('#box');
      if (!all && this.stack.length) { const p = this.stack.pop(); b.className = 'box' + (p.wide ? ' wide' : ''); b.innerHTML = p.html; if (VT.rebind) VT.rebind(b); return; }
      this.stack = []; m.classList.remove('open'); document.body.style.overflow = '';
    }
  };
  function confirmBox(msg, okText = 'Confirmar', danger = false) {
    return new Promise(res => {
      const b = Modal.open(`<h2>${esc(msg)}</h2><div class="acts"><button class="btn ${danger ? 'bad' : ''}" type="button" id="cfOk">${esc(okText)}</button><button class="btn line" type="button" id="cfNo">Cancelar</button></div>`, { nofocus: true });
      $('#cfOk', b).onclick = () => { Modal.close(); res(true); };
      $('#cfNo', b).onclick = () => { Modal.close(); res(false); };
    });
  }

  /* ── Formularios declarativos ──
     campo: {k, l, t: text|email|tel|number|money|date|datetime|textarea|select|check|tags|member|ref|photo, req, opts, full, ro, hint, min, max, step, ph, max_len} */
  function optHtml(list, cur, blank) {
    return (blank !== undefined ? `<option value="">${esc(blank)}</option>` : '') +
      (list || []).map(([k, n]) => `<option value="${esc(k)}"${String(cur) === String(k) ? ' selected' : ''}>${esc(n)}</option>`).join('');
  }
  function fieldHtml(f, rec) {
    let v = rec ? rec[f.k] : undefined; if (v === undefined || v === null) v = f.def !== undefined ? f.def : '';
    const req = f.req ? ' required' : '', ro = f.ro ? ' readonly' : '', ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '', id = 'f_' + f.k;
    const label = `${esc(f.l)}${f.req ? ' *' : ''}${f.opt ? ' <i>(opcional)</i>' : ''}`;
    const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
    const cls = 'fld' + (f.full || f.t === 'textarea' ? ' full' : '');
    if (f.t === 'check') return `<div class="${f.full ? 'full' : ''}"><label class="chk"><input type="checkbox" name="${esc(f.k)}" id="${id}"${v === true || v === 'true' ? ' checked' : ''}${f.ro ? ' disabled' : ''}><span>${esc(f.l)}</span></label>${hint}</div>`;
    if (f.t === 'textarea') return `<label class="${cls}">${label}<textarea name="${esc(f.k)}" id="${id}" maxlength="${f.max_len || 2000}"${req}${ro}${ph}>${esc(v)}</textarea>${hint}</label>`;
    if (f.t === 'select' || f.t === 'member' || f.t === 'ref') {
      const list = typeof f.opts === 'function' ? f.opts(rec) : f.opts;
      const blank = f.t === 'ref' ? (f.blank || (f.req ? 'Elige…' : '—')) : (f.req && f.t !== 'member' ? undefined : (f.blank || '—'));
      return `<label class="${cls}">${label}<select name="${esc(f.k)}" id="${id}"${req}${f.ro ? ' disabled' : ''}>${optHtml(list, v, blank)}</select>${hint}</label>`;
    }
    if (f.t === 'photo') {  // ruta o dirección de la foto + botón para subirla (crm.js → uploadPhoto)
      const sv = String(v || ''), src = /^https:\/\//.test(sv) ? sv : /^img\//.test(sv) ? '../' + sv : '';
      return `<div class="fld full photo-up"><label for="${id}">${label}</label><div class="pu-row"><img alt=""${src ? ` src="${esc(src)}"` : ' hidden'}><div class="pu-in"><input type="text" name="${esc(f.k)}" id="${id}" value="${esc(sv)}" maxlength="500"${ro} placeholder="${esc(f.ph || 'Sube una foto o pega su dirección')}">` +
        (f.ro ? '' : `<label class="btn line sm pu-b">Subir foto<input type="file" accept="image/*" data-photo-up="${esc(f.k)}" hidden></label>`) + `</div></div>${hint}</div>`;
    }
    if (f.t === 'tags') return `<label class="${cls}">${label}<input name="${esc(f.k)}" id="${id}" value="${esc(Array.isArray(v) ? v.join(', ') : v)}"${ro} placeholder="${esc(f.ph || 'separadas por comas')}">${hint}</label>`;
    const type = f.t === 'money' || f.t === 'number' ? 'number' : f.t === 'datetime' ? 'datetime-local' : (f.t || 'text');
    if (f.t === 'datetime' && v) { const d = new Date(v); if (!isNaN(d)) v = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    if (f.t === 'date' && v) v = String(v).slice(0, 10);
    const extra = (f.min !== undefined ? ` min="${f.min}"` : '') + (f.max !== undefined ? ` max="${f.max}"` : '') +
      (type === 'number' ? ` step="${f.step || (f.t === 'money' ? '0.01' : 'any')}" inputmode="decimal"` : '') + (f.t === 'tel' ? ' inputmode="tel"' : '');
    return `<label class="${cls}">${label}<input type="${type}" name="${esc(f.k)}" id="${id}" value="${esc(v)}" maxlength="${f.max_len || 200}"${extra}${req}${ro}${ph}>${hint}</label>`;
  }
  const fieldsHtml = (fields, rec, cls = '') => `<div class="fg ${cls}">${fields.filter(f => !f.hide || !f.hide(rec)).map(f => fieldHtml(f, rec)).join('')}</div>`;
  function readFields(form, fields) {
    const out = {}, errors = [];
    fields.forEach(f => {
      if (f.ro || f.virtual) return;
      const el = form.elements[f.k]; if (!el) return;
      el.classList && el.classList.remove('bad-in');
      let v;
      if (f.t === 'check') v = !!el.checked;
      else {
        v = String(el.value == null ? '' : el.value).trim();
        if (f.t === 'number' || f.t === 'money') v = v === '' ? null : Number(v);
        else if (f.t === 'tags') v = v ? v.split(',').map(x => x.trim()).filter(Boolean) : [];
        else if (f.t === 'datetime') v = v ? new Date(v).toISOString() : null;
        else if (v === '') v = null;
        if (f.req && (v === null || v === '' || (Array.isArray(v) && !v.length))) { errors.push(f.l); el.classList.add('bad-in'); }
        if ((f.t === 'number' || f.t === 'money') && v !== null && (isNaN(v) || (f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max))) { errors.push(f.l); el.classList.add('bad-in'); }
        if (f.t === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { errors.push(f.l); el.classList.add('bad-in'); }
      }
      out[f.k] = v;
    });
    return { data: out, errors };
  }

  /* Foto reducida a JPEG (lado mayor ≤ max px) para subirla al almacenamiento */
  async function jpegResize(file, max, q) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('No se pudo leer la imagen')); i.src = url; });
      const k = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)), w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
      let b = await new Promise(r => cv.toBlob(r, 'image/jpeg', q || 0.85)); if (b && b.size > 2.9e6) b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.7));
      if (!b) throw new Error('No se pudo preparar la foto'); return b;
    } finally { URL.revokeObjectURL(url); }
  }

  /* ── Tablas con orden, selección y páginas ── */
  const PAGE = 50;
  function tableHtml(o) {
    // o: {id, cols:[{k,l,f(row),num,sort(row)}], rows, sort:{k,dir}, page, selectable, sel:Set, open:(row)=>'kind:id', empty}
    const rows = o.rows.slice(), s = o.sort || {};
    const col = o.cols.find(c => c.k === s.k);
    if (col) {
      const g = col.sort || (r => r[col.k]);
      rows.sort((a, b) => { let x = g(a), y = g(b); if (x == null) x = ''; if (y == null) y = ''; const n = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true }); return s.dir === 'desc' ? -n : n; });
    }
    const pages = Math.max(1, Math.ceil(rows.length / PAGE)), page = Math.min(o.page || 1, pages), slice = rows.slice((page - 1) * PAGE, page * PAGE);
    const head = (o.selectable ? `<th class="ck"><input type="checkbox" data-selall="${esc(o.id)}" aria-label="Seleccionar todo"></th>` : '') +
      o.cols.map(c => `<th${c.num ? ' class="num' + (s.k === c.k ? ' ' + s.dir : '') + '"' : (s.k === c.k ? ` class="${s.dir}"` : '')} data-sort="${esc(o.id)}:${esc(c.k)}">${esc(c.l)}</th>`).join('');
    const body = slice.map(r => `<tr${o.open ? ` data-open="${esc(o.open(r))}"` : ''}${o.sel && o.sel.has(r.id) ? ' class="sel"' : ''}>` +
      (o.selectable ? `<td class="ck" data-stop><input type="checkbox" data-sel="${esc(o.id)}:${esc(r.id)}"${o.sel && o.sel.has(r.id) ? ' checked' : ''} aria-label="Seleccionar"></td>` : '') +
      o.cols.map(c => `<td class="${c.num ? 'num' : ''}${c.wrap ? ' wrap' : ''}">${c.f ? c.f(r) : esc(r[c.k] == null ? '—' : r[c.k])}</td>`).join('') + '</tr>').join('') ||
      `<tr><td colspan="${o.cols.length + (o.selectable ? 1 : 0)}" class="empty">${esc(o.empty || 'Sin resultados.')}</td></tr>`;
    const pager = pages > 1 ? `<div class="pager"><span>${(page - 1) * PAGE + 1}–${Math.min(page * PAGE, rows.length)} de ${rows.length}</span><button class="btn sm line" type="button" data-page="${esc(o.id)}:${page - 1}"${page <= 1 ? ' disabled' : ''}>‹</button><button class="btn sm line" type="button" data-page="${esc(o.id)}:${page + 1}"${page >= pages ? ' disabled' : ''}>›</button></div>` : (rows.length ? `<div class="pager"><span>${rows.length} ${rows.length === 1 ? 'registro' : 'registros'}</span></div>` : '');
    return `<div class="tablewrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${pager}`;
  }

  /* ── Tableros (arrastrar en escritorio, desplegable en móvil) ── */
  // Estados que ofrece el desplegable de cada tarjeta: o.moves (si existe) más el estado actual.
  const moveOpts = (o, v) => !o.moves ? o.stages : o.moves.some(m => m[0] === v) ? o.moves : o.moves.concat(o.stages.filter(st => st[0] === v));
  function boardHtml(o) {
    // o: {kind, stages:[[k,n]], rows, field, card(row), moves?:[[k,n]]}
    return `<div class="board">${o.stages.map(([k, n]) => { const cs = o.rows.filter(r => r[o.field] === k); return `<section class="col" data-stage="${esc(k)}" data-kind="${esc(o.kind)}"><h3><span>${esc(n)}</span><span>${cs.length}</span></h3>${cs.map(r => `<article class="kc" draggable="true" data-kind="${esc(o.kind)}" data-id="${esc(r.id)}" data-open="${esc(o.kind)}:${esc(r.id)}">${o.card(r)}<select class="mv" data-mv="${esc(o.kind)}:${esc(r.id)}" aria-label="Cambiar estado" data-stop>${optHtml(moveOpts(o, r[o.field]), r[o.field])}</select></article>`).join('')}</section>`; }).join('')}</div>`;
  }

  /* ── CSV ── */
  function csvDownload(name, cols, rows) {
    const q = v => { const s = v == null ? '' : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const txt = '\ufeff' + [cols.map(c => q(c.l)).join(';')].concat(rows.map(r => cols.map(c => q(c.csv ? c.csv(r) : r[c.k])).join(';'))).join('\n');
    download(name + '-' + todayISO() + '.csv', txt, 'text/csv;charset=utf-8');
  }
  function download(name, txt, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  const waLink = (phone, text) => { const d = digits(phone); return d.length >= 8 ? 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '') : ''; };
  const telLink = phone => { const d = digits(phone); return d.length >= 6 ? 'tel:+' + d : ''; };
  const ICON = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

  Object.assign(VT, { jpegResize, $, $$, esc, norm, digits, hit, todayISO, nowISO, toDate, fmtD, fmtDT, money, num, kg, uid, round2, L, lab, pill, TONE, FLAG, SYMBOL,
    toast, Modal, confirmBox, optHtml, fieldHtml, fieldsHtml, readFields, tableHtml, boardHtml, csvDownload, download, waLink, telLink, ICON, PAGE });
})();
