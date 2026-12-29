/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ROOMSEDITION® — Panel de administración (solo role = 'admin' en re_profiles).
   La seguridad real la dan las políticas RLS y las funciones re_admin_* del SQL:
   aunque alguien abra esta página, sin ser administrador no ve ni cambia nada. */
(function () {
  'use strict';
  const A = window.REApi;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = c => ((Number(c) || 0) / 100).toLocaleString('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
  const fmt = d => d ? new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtD = d => d ? new Date(String(d).length > 10 ? d : d + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2400); };
  const ROUTES = [['resumen', 'Resumen'], ['anuncios', 'Anuncios'], ['eventos', 'Eventos'], ['cobros', 'Cobros y Pro'], ['empresas', 'Empresas'], ['colabora', 'Colaboraciones'], ['captacion', 'Captación'], ['producto', 'Motor de producto'], ['novedades', 'Novedades'], ['chats', 'Chats'], ['avisos', 'Avisos'], ['ajustes', 'Ajustes']];
  const LST = [['pending', 'Pendientes'], ['approved', 'Aprobados'], ['rejected', 'Rechazados'], ['paused', 'Pausados']];
  const ui = { status: 'pending', cache: {} };
  const route = () => { const h = (location.hash || '').replace(/^#\/?/, ''); return ROUTES.some(r => r[0] === h) ? h : 'resumen'; };
  const view = $('#view');
  const err = e => { view.innerHTML = '<div class="panel empty">' + esc(A.friendly(e)) + '</div>'; };

  /* ── Puerta de entrada ── */
  function gate(html) { $('#app').hidden = true; const g = $('#gate'); g.hidden = false; g.innerHTML = '<div class="box">' + html + '</div>'; }
  function loginForm() {
    gate(`<h1>Administración</h1><p>Entra con tu cuenta de administrador.</p>
      <form id="fL" novalidate><label class="fld">Correo<input name="email" type="email" autocomplete="email"></label>
      <label class="fld" style="margin-top:12px">Contraseña<input name="password" type="password" autocomplete="current-password"></label>
      <p class="err" id="eL" role="alert"></p><div class="acts"><button class="btn" type="submit">Entrar</button></div></form>`);
    $('#fL').addEventListener('submit', async e => {
      e.preventDefault(); const f = e.target, er = $('#eL'); er.textContent = '';
      try { await A.signIn(f.elements.email.value.trim(), f.elements.password.value); await start(); } catch (x) { er.textContent = A.friendly(x); }
    });
  }
  async function start() {
    if (!A || !A.configured) return gate('<h1>Sin conexión</h1><p>Falta la URL y la clave pública de Supabase en <code>nexo/re-config.js</code>.</p>');
    if (!(await A.whenReady)) return gate('<h1>Base de datos no preparada</h1><p>No se puede conectar o el SQL aún no está instalado. Ejecuta los 3 archivos SQL en tu Supabase y recarga.</p>');
    if (!A.user()) return loginForm();
    let me; try { me = await A.select('re_profiles', 'id=eq.' + encodeURIComponent(A.user().id) + '&select=role,alias'); } catch (e) { await A.signOut(); return loginForm(); }
    if (!me || !me[0] || me[0].role !== 'admin') {
      gate('<h1>Sin permiso</h1><p>Esta cuenta no es de administrador.</p><div class="acts"><button class="btn line" id="so" type="button">Salir</button></div>');
      $('#so').onclick = async () => { await A.signOut(); loginForm(); }; return;
    }
    A.checkAdmin().catch(() => {});
    $('#gate').hidden = true; $('#app').hidden = false; $('#who').textContent = A.user().email || ''; render();
  }

  /* ── Ventana ── */
  const modal = $('#modal'), box = $('#box');
  const openModal = html => { box.innerHTML = '<button class="x" type="button" data-close aria-label="Cerrar">×</button>' + html; modal.classList.add('open'); document.body.style.overflow = 'hidden'; };
  const closeModal = () => { modal.classList.remove('open'); document.body.style.overflow = ''; };

  /* ── Vistas ── */
  const head = (t, sub, tools) => `<div class="head"><div><h1>${t}</h1>${sub ? '<p>' + sub + '</p>' : ''}</div><div class="tools">${tools || ''}</div></div>`;
  const pill = (s, cls) => `<span class="pill ${cls || ''}">${esc(s)}</span>`;
  const stPill = s => pill({ pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado', paused: 'Pausado', suspended: 'Suspendida', review: 'Por revisar', due: 'Por cobrar', paid: 'Cobrada', waived: 'Sin comisión', active: 'Activo', accepted: 'Aceptada', confirmed: 'Confirmada', declined: 'Rechazada', cancelled: 'Cancelada', open: 'Abierto', reviewed: 'Revisado', removed: 'Retirado', dismissed: 'Descartado' }[s] || s, ['approved', 'paid', 'active', 'confirmed'].includes(s) ? 'ok' : ['rejected', 'declined', 'removed', 'suspended'].includes(s) ? 'bad' : ['pending', 'due', 'open', 'review'].includes(s) ? 'gold' : '');

  /* ── Resumen: lo pendiente de un vistazo ── */
  async function stats() {
    const since = d => new Date(Date.now() - d * 864e5).toISOString();
    const get = (t, q, q2) => A.select(t, q).catch(() => q2 ? A.select(t, q2).catch(() => []) : []);
    const [ls, com, pro, rep, ags, reqs, blk] = await Promise.all([
      get('re_listings', 'select=status&limit=5000'),
      get('re_commissions', 'select=status,amount_cents,vat_cents,due_at,paid_at,reported_at&limit=5000', 'select=status,amount_cents,paid_at,reported_at&limit=5000'),
      get('re_pro', 'select=status,price_cents,activated_at&limit=5000'),
      get('re_reports', 'select=status&limit=5000'),
      get('re_agencies', 'select=status&limit=5000'),
      get('re_requests', 'select=status,created_at&created_at=gte.' + since(30) + '&limit=5000'),
      get('re_blocked', 'select=id&created_at=gte.' + since(7) + '&limit=5000')]);
    const leads = await get('re_partner_leads', 'select=status&limit=5000');
    const evReview = await get('re_requests', 'status=eq.review&select=id&limit=5000');
    const evDeals = await get('re_event_deals', 'select=status,amount_cents,updated_at&limit=5000');
    const inbox = await get('re_crm_inbox', 'select=id&imported_at=is.null&limit=5000');
    const candidates = await get('re_catalog_candidates', 'select=status&limit=5000');
    const partnerPlans = await get('re_event_partner_subscriptions', 'select=status&limit=5000');
    let crmDue = 0;
    try { const c = await A.rpc('re_admin_crm_get'); const d = (Array.isArray(c) ? c[0] : c) || {}; const t = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
      crmDue = ((d.data && d.data.tasks) || []).filter(x => x && !x.done && x.due && x.due <= t).length; } catch (e) {}
    const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth(), 1);
    const tot = c => (c.amount_cents || 0) + (c.vat_cents || 0);
    const due = com.filter(c => c.status === 'due'), paid = com.filter(c => c.status === 'paid');
    const proPaid = pro.filter(p => p.status === 'active');
    return {
      listings: ls.filter(x => x.status === 'pending').length, live: ls.filter(x => x.status === 'approved').length,
      agencies: ags.filter(x => x.status === 'pending').length, agenciesOn: ags.filter(x => x.status === 'approved').length,
      pro: pro.filter(x => x.status === 'pending').length, reports: rep.filter(x => x.status === 'open').length,
      reported: due.filter(c => c.reported_at).length, late: due.filter(c => c.due_at && new Date(c.due_at) < now).length,
      dueSum: due.reduce((a, c) => a + tot(c), 0),
      monthSum: paid.filter(c => c.paid_at && new Date(c.paid_at) >= m0).reduce((a, c) => a + tot(c), 0) + proPaid.filter(p => p.activated_at && new Date(p.activated_at) >= m0).reduce((a, p) => a + p.price_cents, 0),
      allSum: paid.reduce((a, c) => a + tot(c), 0) + proPaid.reduce((a, p) => a + p.price_cents, 0),
      reqs: reqs.length, confirmed: reqs.filter(r => r.status === 'confirmed').length, blocked: blk.length,
      crmDue, inbox: inbox.length, evReview: evReview.length,
      evDue: evDeals.filter(d => d.status === 'pending' && d.amount_cents > 0).reduce((a, d) => a + d.amount_cents, 0),
      evMonth: evDeals.filter(d => d.status === 'paid' && new Date(d.updated_at) >= m0).reduce((a, d) => a + (d.amount_cents || 0), 0),
      evAll: evDeals.filter(d => d.status === 'paid').reduce((a, d) => a + (d.amount_cents || 0), 0), leads: leads.filter(l => l.status === 'new').length, leadsOpen: leads.filter(l => ['new', 'contacted', 'in_progress'].includes(l.status)).length,
      candidates: candidates.filter(c => c.status === 'new').length,
      partnerPlans: partnerPlans.filter(p => ['requested', 'pending_payment'].includes(p.status)).length,
    };
  }
  async function vSummary() {
    const s = ui.stats = await stats(); paintNav();
    const card = (href, label, n, hot) => `<a class="kpi${hot && n ? ' gold' : ''}" href="#/${href}" style="display:block"><small>${label}</small><b>${n}</b></a>`;
    const todo = [
      [s.evReview, 'eventos', s.evReview === 1 ? 'solicitud de evento por revisar' : 'solicitudes de evento por revisar'],
      [s.listings, 'anuncios', s.listings === 1 ? 'anuncio por revisar' : 'anuncios por revisar'],
      [s.agencies, 'empresas', s.agencies === 1 ? 'empresa por aprobar' : 'empresas por aprobar'],
      [s.reported, 'cobros', s.reported === 1 ? 'pago avisado por comprobar' : 'pagos avisados por comprobar'],
      [s.late, 'cobros', s.late === 1 ? 'pago vencido de empresa' : 'pagos vencidos de empresas'],
      [s.pro, 'cobros', s.pro === 1 ? 'Pro por activar' : 'Pro por activar'],
      [s.partnerPlans, 'producto', s.partnerPlans === 1 ? 'plan Partner por comprobar' : 'planes Partner por comprobar'],
      [s.candidates, 'producto', s.candidates === 1 ? 'candidato nuevo del agente' : 'candidatos nuevos del agente'],
      [s.leads, 'colabora', s.leads === 1 ? 'colaboración nueva (hotel, hostal…)' : 'colaboraciones nuevas (hoteles, hostales…)'],
      [s.inbox, '../crm/index.html', s.inbox === 1 ? 'contacto nuevo espera en el CRM (se añade al abrirlo)' : 'contactos nuevos esperan en el CRM (se añaden al abrirlo)'],
      [s.crmDue, '../crm/index.html#/agenda', s.crmDue === 1 ? 'tarea del CRM para hoy' : 'tareas del CRM para hoy'],
      [s.reports, 'avisos', s.reports === 1 ? 'aviso abierto' : 'avisos abiertos']].filter(t => t[0]);
    return head('Resumen', 'Lo que tienes pendiente hoy', '') + `
      <div class="panel" style="margin-bottom:16px"><h2>Por hacer</h2><div class="list">${todo.map(([n, h, t]) => `<div class="row"><div class="l"><b>${n} ${esc(t)}</b></div><div class="tools"><a class="btn sm" href="${h.startsWith('../') ? h : '#/' + h}">Ir</a></div></div>`).join('') || '<p class="empty">Nada pendiente.</p>'}</div></div>
      <div class="kpis" style="margin-bottom:14px">${card('cobros', 'Pendiente de cobrar', eur(s.dueSum + s.evDue))}${card('cobros', 'Cobrado este mes', eur(s.monthSum + s.evMonth))}${card('cobros', 'Cobrado en total', eur(s.allSum + s.evAll))}${card('cobros', 'Pagos vencidos', s.late, true)}</div>
      <div class="kpis">${card('anuncios', 'Anuncios publicados', s.live)}${card('empresas', 'Empresas activas', s.agenciesOn)}${card('chats', 'Solicitudes (30 días)', s.reqs)}${card('chats', 'Alquileres confirmados (30 días)', s.confirmed)}</div>
      <div class="kpis" style="margin-top:14px">${card('colabora', 'Colaboraciones en curso', s.leadsOpen)}</div>
      <p style="color:var(--muted);font-size:13px;margin-top:14px">Intentos bloqueados de compartir contacto en los últimos 7 días: <b>${s.blocked}</b>. <a href="#/chats" style="text-decoration:underline">Ver</a></p>`;
  }
  function paintNav() {
    const s = ui.stats || {}, r = route();
    const n = { eventos: s.evReview, anuncios: s.listings, cobros: (s.reported || 0) + (s.late || 0) + (s.pro || 0), empresas: s.agencies, colabora: s.leads, producto: (s.candidates || 0) + (s.partnerPlans || 0), avisos: s.reports };
    $('#nav').innerHTML = ROUTES.map(([k, t]) => `<a href="#/${k}" class="${r === k ? 'on' : ''}">${t}${n[k] ? `<span class="n hot">${n[k]}</span>` : ''}</a>`).join('')
      + `<a href="../crm/index.html" class="ext">CRM${s.crmDue ? `<span class="n hot">${s.crmDue}</span>` : ' <span aria-hidden="true">↗</span>'}</a>`;
  }

  async function vListings() {
    const rows = await A.select('re_listings', 'select=id,title,city,zone,kind,status,price_cents,price_unit,owner_id,created_at&order=created_at.desc&limit=300');
    ui.cache.listings = rows;
    const list = rows.filter(r => r.status === ui.status);
    const counts = Object.fromEntries(LST.map(([k]) => [k, rows.filter(r => r.status === k).length]));
    const tools = '<div class="seg">' + LST.map(([k, n]) => `<button type="button" data-st="${k}" class="${ui.status === k ? 'on' : ''}">${n} (${counts[k]})</button>`).join('') + '</div>';
    return head('Anuncios', 'Revisa cada anuncio antes de que se publique', tools) +
      `<div class="tablewrap"><table><thead><tr><th>Anuncio</th><th>Tipo</th><th>Ciudad</th><th>Precio</th><th>Estado</th><th>Creado</th></tr></thead><tbody>${list.map(r => `<tr data-listing="${esc(r.id)}"><td><b>${esc(r.title)}</b></td><td>${r.kind === 'room' ? 'Habitación' : 'Espacio'}</td><td>${esc([r.city, r.zone].filter(Boolean).join(' · '))}</td><td>${eur(r.price_cents)}${r.price_unit === 'night' ? ' /noche' : r.price_unit === 'month' ? ' /mes' : ''}</td><td>${stPill(r.status)}</td><td>${fmtD(r.created_at)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No hay anuncios en este estado.</td></tr>'}</tbody></table></div>`;
  }
  async function listingModal(id) {
    if (!A.isUuid(id)) return;
    const [r] = await A.select('re_listings', 'id=eq.' + id + '&select=*');
    if (!r) return;
    const imgs = (r.photos || []).concat(r.panoramas || []).map(A.safeImg).filter(Boolean);
    openModal(`<h2 id="mTitle">${esc(r.title)}</h2><div>${stPill(r.status)}</div>
      <dl class="kv"><dt>Ubicación</dt><dd>${esc([r.zone, r.city].filter(Boolean).join(', '))}</dd><dt>Precio</dt><dd>${eur(r.price_cents)} ${r.price_unit === 'night' ? 'por noche' : r.price_unit === 'month' ? 'al mes' : 'por evento'}</dd>
      ${r.kind === 'event' ? `<dt>Aforo</dt><dd>${esc(r.capacity || '—')} personas</dd><dt>Tipo</dt><dd>${esc(r.venue_type || '—')}</dd><dt>Eventos</dt><dd>${esc((r.event_types || []).join(', ') || '—')}</dd><dt>Ofrece</dt><dd>${esc((r.event_features || []).join(', ') || '—')}</dd>` : `<dt>Estancia mínima</dt><dd>${esc(r.min_stay_nights || '—')} noches</dd>`}<dt>Registro</dt><dd>${esc(r.registration_number || '—')}</dd>
      <dt>Anunciante</dt><dd>${esc(r.advertiser_type || '—')}${r.trader_name ? ' · ' + esc(r.trader_name) + ' · ' + esc(r.trader_id) : ''}</dd><dt>Servicios</dt><dd>${esc((r.amenities || []).join(', ') || '—')}</dd></dl>
      <p style="white-space:pre-line;font-size:13.5px">${esc(r.description)}</p>
      ${imgs.length ? '<div class="imgs">' + imgs.map(u => `<img src="${esc(u)}" alt="" loading="lazy">`).join('') + '</div>' : '<p class="empty" style="padding:6px 0;text-align:left">Sin fotos válidas.</p>'}
      <div class="acts"><button class="btn" type="button" data-set="${esc(r.id)}:approved">Aprobar</button><button class="btn line" type="button" data-set="${esc(r.id)}:rejected">Rechazar</button><button class="btn line" type="button" data-set="${esc(r.id)}:paused">Pausar</button></div>`);
  }

  async function vMoney() {
    const CQ = 'order=created_at.desc&limit=500&select=id,owner_id,pct,amount_cents,status,reference,reported_at,paid_at,created_at,re_requests(total_cents,check_in,check_out,re_listings(title))';
    const [com, pro, ags] = await Promise.all([
      A.select('re_commissions', CQ + ',kind,fee_declared_cents,base_cents,vat_pct,vat_cents,due_at,invoice_number,adjusted_note').catch(() => A.select('re_commissions', CQ)),
      A.select('re_pro', 'select=id,status,price_cents,reference,reported_at,created_at,re_listings(title)&order=created_at.desc&limit=200'),
      A.select('re_agencies', 'select=id,legal_name,tax_id').catch(() => [])]);
    const agName = Object.fromEntries(ags.map(a => [a.id, a.legal_name + ' · ' + a.tax_id]));
    ui.cache.com = com; ui.cache.agName = agName;
    const tot = c => c.amount_cents + (c.vat_cents || 0), late = c => c.status === 'due' && c.due_at && new Date(c.due_at) < new Date();
    const title = x => esc(((x.re_requests || {}).re_listings || {}).title || (x.re_listings || {}).title || '—');
    const due = com.filter(c => c.status === 'due').reduce((a, c) => a + tot(c), 0), got = com.filter(c => c.status === 'paid').reduce((a, c) => a + tot(c), 0);
    const lateN = com.filter(late).length;
    const info = c => c.kind === 'agency'
      ? `Empresa: ${esc(agName[c.owner_id] || '—')} · ${c.pct}% de honorarios ${eur(c.base_cents)}${c.fee_declared_cents !== c.base_cents ? ' (declaró ' + eur(c.fee_declared_cents) + ')' : ''} = ${eur(c.amount_cents)} + IVA ${eur(c.vat_cents)} · vence ${fmtD(c.due_at)}${c.invoice_number ? ' · factura ' + esc(c.invoice_number) : ''}${c.adjusted_note ? ' · ' + esc(c.adjusted_note) : ''}`
      : `Propietario · ${c.pct}% · ${eur(c.amount_cents)}`;
    return head('Cobros y Pro', 'Marca como cobrado lo que veas en Revolut o en el banco', '<button class="btn sm line" type="button" data-csv>Descargar CSV</button>') + `
      <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:16px"><div class="kpi gold"><small>Pendiente de cobrar</small><b>${eur(due)}</b></div><div class="kpi gold"><small>Cobrado</small><b>${eur(got)}</b></div><div class="kpi"><small>Pagos vencidos</small><b>${lateN}</b></div><div class="kpi"><small>Pro pendientes de activar</small><b>${pro.filter(p => p.status === 'pending').length}</b></div></div>
      <div class="panel" style="margin-bottom:14px"><h2>Comisiones</h2><div class="list">${com.map(c => `<div class="row"><div class="l"><b>${title(c)} · ${eur(tot(c))}</b><small>${info(c)} · ${c.reference ? 'ref. ' + esc(c.reference) : 'sin referencia'}${c.reported_at ? ' · avisó ' + fmt(c.reported_at) : ''}</small></div><div class="tools">${late(c) ? pill('Vencida', 'bad') : stPill(c.status)}${c.kind === 'agency' && c.status !== 'waived' ? `<button class="btn sm line" type="button" data-adj="${esc(c.id)}">Corregir honorarios</button><button class="btn sm line" type="button" data-inv="${esc(c.id)}">Nº factura</button>` : ''}${c.status === 'due' ? `<button class="btn sm" type="button" data-paid="${esc(c.id)}">Marcar cobrada</button>` : ''}</div></div>`).join('') || '<p class="empty">Aún no hay comisiones.</p>'}</div></div>
      <div class="panel"><h2>Membresías ROOMSDELUXE Pro</h2><div class="list">${pro.map(p => `<div class="row"><div class="l"><b>${title(p)}</b><small>${eur(p.price_cents)} · ${p.reference ? 'ref. ' + esc(p.reference) : 'sin referencia'}${p.reported_at ? ' · avisó ' + fmt(p.reported_at) : ''}</small></div><div class="tools">${stPill(p.status)}${p.status === 'pending' ? `<button class="btn sm" type="button" data-pro="${esc(p.id)}">Activar</button>` : ''}</div></div>`).join('') || '<p class="empty">Aún no hay peticiones de Pro.</p>'}</div></div>`;
  }

  async function vAgencies() {
    let rows;
    try { rows = await A.select('re_agencies', 'select=*&order=created_at.desc&limit=300'); }
    catch (e) { return head('Empresas', '', '') + '<div class="panel empty">Falta instalar <b>04_empresas.sql</b> en Supabase.</div>'; }
    const com = await A.select('re_commissions', 'kind=eq.agency&select=owner_id,status,amount_cents,vat_cents,due_at&limit=1000').catch(() => []);
    const owed = id => com.filter(c => c.owner_id === id && c.status === 'due');
    const lateOf = id => owed(id).filter(c => c.due_at && new Date(c.due_at) < new Date()).length;
    return head('Empresas', 'Agencias que intermedian a través de ROOMSEDITION. Pagan su % de honorarios por operación + IVA.', '') +
      `<div class="panel"><div class="list">${rows.map(a => `<div class="row"><div class="l"><b>${esc(a.legal_name)}${a.trade_name ? ' (' + esc(a.trade_name) + ')' : ''}</b><small>${esc(a.tax_id)} · ${esc(a.address)} · ${esc(a.billing_email)} · ${esc(a.contact_name)}${a.phone ? ' · ' + esc(a.phone) : ''}${a.license ? ' · registro ' + esc(a.license) : ''}${a.website ? ' · ' + esc(a.website) : ''}<br>Su parte: ${esc(a.fee_share_pct)} % · condiciones ${esc(a.terms_version)} aceptadas ${fmt(a.terms_accepted_at)} · debe ${eur(owed(a.id).reduce((s, c) => s + c.amount_cents + (c.vat_cents || 0), 0))}${lateOf(a.id) ? ' · <b style="color:var(--bad)">' + lateOf(a.id) + ' vencido(s)</b>' : ''}</small></div>
        <div class="tools">${stPill(a.status)}${a.status !== 'approved' ? `<button class="btn sm" type="button" data-ag="${esc(a.id)}:approved">Aprobar</button>` : ''}${a.status === 'approved' ? `<button class="btn sm line" type="button" data-ag="${esc(a.id)}:suspended">Suspender</button>` : ''}${a.status === 'pending' ? `<button class="btn sm line" type="button" data-ag="${esc(a.id)}:rejected">Rechazar</button>` : ''}<button class="btn sm line" type="button" data-agpct="${esc(a.id)}:${esc(a.status)}">Cambiar %</button></div></div>`).join('') || '<p class="empty">Aún no hay empresas. Comparte el enlace nexo/empresas.html con las agencias.</p>'}</div></div>`;
  }

  /* ── Eventos: las solicitudes pasan primero por ti y tu cobro es privado ── */
  const DEAL = { pending: 'Por cobrar', paid: 'Cobrado', none: 'Sin cobro' };
  const dealPill = d => !d ? pill('Sin fijar', '') : pill(DEAL[d.status] || d.status, d.status === 'paid' ? 'ok' : d.status === 'none' ? '' : 'gold');
  async function vEvents() {
    let rows, deals;
    try {
      [rows, deals] = await Promise.all([
        A.select('re_requests', 'select=id,status,check_in,guests,note,total_cents,guest_alias,owner_id,created_at,listing_id,re_listings!inner(title,city,zone,kind,capacity,price_cents)&re_listings.kind=eq.event&order=created_at.desc&limit=300'),
        A.select('re_event_deals', 'select=*&limit=1000')]);
    } catch (e) { return head('Eventos', '', '') + '<div class="panel empty">Falta instalar <b>11_eventos_cobro.sql</b> (o <b>pendiente.sql</b>) en Supabase.</div>'; }
    const byReq = Object.fromEntries(deals.map(d => [d.request_id, d]));
    ui.cache.evs = rows; ui.cache.deals = byReq; ui.evSt = ui.evSt || 'review';
    const F = [['review', 'Por revisar', r => r.status === 'review'], ['open', 'Con el espacio', r => ['pending', 'accepted'].includes(r.status)], ['confirmed', 'Confirmados', r => r.status === 'confirmed'], ['closed', 'Rechazados', r => ['declined', 'cancelled'].includes(r.status)], ['all', 'Todos', () => true]];
    const cur = F.find(x => x[0] === ui.evSt) || F[0], list = rows.filter(cur[2]);
    const due = deals.filter(d => d.status === 'pending' && d.amount_cents > 0).reduce((a, d) => a + d.amount_cents, 0);
    const got = deals.filter(d => d.status === 'paid').reduce((a, d) => a + (d.amount_cents || 0), 0);
    const tools = '<div class="seg">' + F.map(([k, n, fn]) => `<button type="button" data-evst="${k}" class="${ui.evSt === k ? 'on' : ''}">${n} (${rows.filter(fn).length})</button>`).join('') + '</div>';
    return head('Eventos', 'Cada solicitud de un espacio te llega primero a ti. Tu cobro de cada evento es privado: no lo ve nadie más.', tools) +
      `<div class="kpis" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px"><div class="kpi gold"><small>Por revisar</small><b>${rows.filter(r => r.status === 'review').length}</b></div><div class="kpi gold"><small>Tu cobro pendiente</small><b>${eur(due)}</b></div><div class="kpi"><small>Cobrado en eventos</small><b>${eur(got)}</b></div></div>
      <div class="tablewrap"><table><thead><tr><th>Espacio</th><th>Fecha</th><th>Personas</th><th>Precio orientativo</th><th>Estado</th><th>Tu cobro</th><th>Recibida</th></tr></thead><tbody>${list.map(r => { const l = r.re_listings || {}, d = byReq[r.id]; return `<tr data-ev="${esc(r.id)}"><td><b>${esc(l.title || '—')}</b><br><small style="color:var(--muted)">${esc([l.zone, l.city].filter(Boolean).join(', '))}</small></td><td>${fmtD(r.check_in)}</td><td>${r.guests}${l.capacity ? ' / ' + l.capacity : ''}</td><td>${eur(r.total_cents)}</td><td>${stPill(r.status)}</td><td>${dealPill(d)}${d && d.amount_cents != null ? '<br><small>' + eur(d.amount_cents) + '</small>' : ''}</td><td>${fmtD(r.created_at)}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">No hay solicitudes de eventos en este estado.</td></tr>'}</tbody></table></div>`;
  }
  function eventModal(id) {
    const r = (ui.cache.evs || []).find(x => x.id === id); if (!r) return;
    const l = r.re_listings || {}, d = (ui.cache.deals || {})[r.id] || {};
    const inp = 'display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px';
    openModal(`<h2 id="mTitle">${esc(l.title || 'Solicitud de evento')}</h2><div>${stPill(r.status)}</div>
      <dl class="kv"><dt>Espacio</dt><dd>${esc([l.zone, l.city].filter(Boolean).join(', '))}</dd><dt>Fecha</dt><dd>${fmtD(r.check_in)}</dd>
      <dt>Personas</dt><dd>${r.guests}${l.capacity ? ' (aforo ' + l.capacity + ')' : ''}</dd><dt>Precio orientativo</dt><dd>${eur(r.total_cents)}</dd>
      <dt>Solicitante</dt><dd>${esc(r.guest_alias)}</dd><dt>Recibida</dt><dd>${fmt(r.created_at)}</dd></dl>
      ${r.note ? `<p style="white-space:pre-line;font-size:13.5px;background:var(--soft,#F6F1E8);padding:10px 12px;border-radius:10px">${esc(r.note)}</p>` : '<p style="color:var(--muted);font-size:13.5px">Sin mensaje del solicitante.</p>'}
      <form data-evform="${esc(r.id)}" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)">
        <p style="font-weight:600;margin-bottom:4px">Tu cobro de este evento <span style="font-weight:400;color:var(--muted)">(privado, solo lo ves tú)</span></p>
        <div class="fg"><label class="fld">Importe (€)<input name="amt" type="number" min="0" step="0.01" inputmode="decimal" value="${d.amount_cents != null ? (d.amount_cents / 100) : ''}" placeholder="Lo que acuerdes" style="${inp}"></label>
        <label class="fld">Estado del cobro<select name="dst" style="${inp}">${Object.entries(DEAL).map(([k, v]) => `<option value="${k}"${k === (d.status || 'pending') ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <label class="fld" style="margin-top:10px">Nota (condiciones acordadas, contacto…)<textarea name="note" maxlength="1000" style="${inp};min-height:80px">${esc(d.note || '')}</textarea></label>
        <p class="err" id="eEv" style="color:#B03030;font-size:13px;min-height:18px;margin-top:6px"></p>
        <div class="acts">${r.status === 'review' ? '<button class="btn sm" type="submit" data-evact="forward">Pasar al espacio</button><button class="btn sm line" type="submit" data-evact="decline">Rechazar</button>' : ''}<button class="btn sm line" type="submit" data-evact="save">Guardar cobro</button></div>
        ${r.status === 'review' ? '<p style="color:var(--muted);font-size:12.5px;margin-top:8px">Al pasarla, el anunciante del espacio recibe la solicitud y puede aceptarla y hablar por el chat. No ve tu cobro.</p>' : ''}
      </form>`);
  }

  /* ── Colaboraciones: hoteles, hostales… que escriben desde colaboraciones.html ── */
  const LEAD = { new: 'Nueva', contacted: 'Contactada', in_progress: 'En curso', won: 'Cerrada', lost: 'Descartada' };
  const BTYPE = { propietario: 'Propietario particular', hotel: 'Hotel', hostal: 'Hostal', apartamentos: 'Apartamentos', casa_rural: 'Casa rural', coliving: 'Coliving / residencia', eventos: 'Espacio para eventos', otro: 'Otro' };
  const isEscapeLead = r => r.source === 'escapadas' || /^\[Escapadas\]/.test(String(r.message || ''));
  const leadType = r => isEscapeLead(r) ? 'Escapada / experiencia' : (BTYPE[r.business_type] || r.business_type);
  const leadPill = st => pill(LEAD[st] || st, st === 'new' ? 'gold' : st === 'won' ? 'ok' : st === 'lost' ? 'bad' : '');
  const waTo = (phone, text) => { let d = String(phone || '').replace(/\D/g, ''); if (d.length === 9) d = '34' + d; return d.length >= 8 ? 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '') : ''; };
  async function vLeads() {
    let rows;
    try { rows = await A.select('re_partner_leads', 'select=*&order=created_at.desc&limit=500'); }
    catch (e) { return head('Colaboraciones', '', '') + '<div class="panel empty">Falta instalar <b>07_colaboraciones_novedades.sql</b> en Supabase.</div>'; }
    ui.cache.leads = rows; ui.leadSt = ui.leadSt || 'open';
    const F = [['open', 'Por gestionar', r => ['new', 'contacted', 'in_progress'].includes(r.status)], ['won', 'Cerradas', r => r.status === 'won'], ['lost', 'Descartadas', r => r.status === 'lost'], ['all', 'Todas', () => true]];
    const cur = F.find(x => x[0] === ui.leadSt) || F[0], list = rows.filter(cur[2]);
    const tools = '<div class="seg">' + F.map(([k, n, fn]) => `<button type="button" data-leadst="${k}" class="${ui.leadSt === k ? 'on' : ''}">${n} (${rows.filter(fn).length})</button>`).join('') + '</div>';
    return head('Colaboraciones', 'Hoteles, alojamientos y anfitriones de escapadas que quieren publicar contigo. Pulsa una fila para ver la ficha.', tools) +
      `<div class="tablewrap"><table><thead><tr><th>Establecimiento</th><th>Tipo</th><th>Ciudad</th><th>Unid.</th><th>Contacto</th><th>Estado</th><th>Recibida</th></tr></thead><tbody>${list.map(r => `<tr data-lead="${r.id}"><td><b>${esc(r.business_name)}</b></td><td>${esc(leadType(r))}</td><td>${esc(r.city)}</td><td>${r.rooms || '—'}</td><td>${esc(r.contact_name)}</td><td>${leadPill(r.status)}</td><td>${fmtD(r.created_at)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No hay colaboraciones en este estado. Comparte la página de colaboración con alojamientos y anfitriones.</td></tr>'}</tbody></table></div>`;
  }
  function leadModal(id) {
    const r = (ui.cache.leads || []).find(x => String(x.id) === String(id)); if (!r) return;
    const wa = waTo(r.phone, 'Hola ' + r.contact_name.split(' ')[0] + ', soy de ROOMSEDITION. Gracias por tu interés en colaborar con ' + r.business_name + '.');
    openModal(`<h2 id="mTitle">${esc(r.business_name)}</h2><div>${leadPill(r.status)}</div>
      <dl class="kv"><dt>Tipo</dt><dd>${esc(leadType(r))}</dd><dt>Ciudad</dt><dd>${esc(r.city)}</dd><dt>${isEscapeLead(r) ? 'Unidades' : 'Habitaciones'}</dt><dd>${r.rooms || '—'}</dd>
      <dt>Contacto</dt><dd>${esc(r.contact_name)}</dd><dt>Teléfono</dt><dd>${esc(r.phone)}</dd><dt>Correo</dt><dd>${esc(r.email)}</dd>
      ${r.source ? `<dt>Llegó desde</dt><dd>${esc(r.source)}</dd>` : ''}${r.growth_plan ? `<dt>Plan</dt><dd>${r.growth_plan === 'partner' ? 'Partner' : 'Esencial gratuito'}</dd>` : ''}${r.import_authorized ? `<dt>Importación</dt><dd>Autorizada ${r.import_authorized_at ? fmtD(r.import_authorized_at) : ''}</dd>` : ''}${r.ref_code ? `<dt>Recomendado</dt><dd>Sí (código ${esc(r.ref_code)})</dd>` : ''}<dt>Web</dt><dd>${r.website && /^https?:\/\//.test(r.website) ? `<a href="${esc(r.website)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">${esc(r.website)}</a>` : '—'}</dd><dt>Recibida</dt><dd>${fmt(r.created_at)}</dd></dl>
      ${r.message ? `<p style="white-space:pre-line;font-size:13.5px;background:var(--soft,#F6F1E8);padding:10px 12px;border-radius:10px">${esc(r.message)}</p>` : ''}
      <div class="acts" style="margin-top:12px">${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>` : ''}<a class="btn line" href="mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent('ROOMSEDITION · Colaboración con ' + r.business_name)}">Enviar correo</a></div>
      <form data-leadform="${r.id}" style="margin-top:16px"><label class="fld">Estado<select name="st" style="display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px">${Object.entries(LEAD).map(([k, n]) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld" style="margin-top:10px">Notas internas<textarea name="note" maxlength="1000" style="display:block;width:100%;min-height:80px;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px">${esc(r.admin_note || '')}</textarea></label>
      <div class="acts" style="margin-top:10px"><button class="btn sm" type="submit">Guardar</button></div></form>`);
  }

  /* ── Captación: enlaces para anuncios, textos, resultados y recomendaciones ── */
  const SRC = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['google', 'Google'], ['milanuncios', 'Milanuncios'], ['whatsapp', 'WhatsApp'], ['cartel', 'Cartel o QR'], ['otro', 'Otro']];
  const landing = (src, camp) => { const u = new URL('../propietarios.html', location.href); if (src) u.searchParams.set('utm_source', src); if (camp) u.searchParams.set('utm_campaign', camp); return u.href; };
  const camp0 = () => 'propietarios-' + new Date().toISOString().slice(0, 7);
  const TEXTS = [
    ['milanuncios', 'Milanuncios', 'Anuncio en la categoría de servicios inmobiliarios. Publica solo donde la categoría lo permita.',
      'Publica tu habitación gratis · ROOMSEDITION\n\n¿Tienes una habitación para alquilar por días, semanas o meses? Publícala gratis en ROOMSEDITION y recibe solicitudes de personas que buscan habitación en tu ciudad.\n\n· Tú decides el precio, las normas y a quién alquilas.\n· Habláis por un chat seguro, sin dar tu teléfono.\n· Puedes añadir un recorrido 3D de la habitación.\n· Publicar es gratis: solo pagas una comisión si alquilas a través de la plataforma, y por el primer alquiler.\n\nPublícala aquí: {enlace}'],
    ['facebook', 'Grupos de Facebook', 'Solo en grupos cuyas normas permitan publicaciones de servicios. Lee las normas antes.',
      '¿Alquilas una habitación? 🏠\nEn ROOMSEDITION puedes publicarla gratis, recibir solicitudes y elegir a quién alquilas, hablando por un chat seguro sin dar tu teléfono.\nSi quieres, te ayudamos a publicarla: {enlace}'],
    ['instagram', 'Instagram: publicación', 'Texto para acompañar una foto bonita de una habitación.',
      'Tu habitación merece verse así ✨\nPublícala gratis en ROOMSEDITION y llega a quien busca habitación en tu ciudad. Tú decides el precio y a quién alquilas.\n\nEnlace en la bio · #alquilerhabitacion #habitacionenalquiler #roomsedition'],
    ['instagram', 'Instagram: historia', 'Para una historia con el sticker de enlace.',
      'TIENES UNA HABITACIÓN LIBRE?\nPublícala GRATIS en ROOMSEDITION\nTú eliges a quién alquilas 👇'],
    ['facebook', 'Anuncio de Meta (Facebook e Instagram)', 'Segmenta por ciudad y por intereses como alquiler o inversión inmobiliaria.',
      'TÍTULOS (elige uno)\n· Publica tu habitación gratis\n· Alquila tu habitación sin dar tu teléfono\n· Tú eliges a quién alquilas\n\nTEXTO PRINCIPAL\n¿Tienes una habitación libre? Publícala gratis en ROOMSEDITION y recibe solicitudes de personas que buscan habitación en tu ciudad. Tú decides el precio y las normas, y hablas con cada interesado por un chat seguro.\n\nDESCRIPCIÓN\nPublicar es gratis. Comisión solo si alquilas.\n\nENLACE\n{enlace}'],
    ['google', 'Perfil de empresa en Google', 'Descripción para tu ficha de Google Business.',
      'ROOMSEDITION es una plataforma de habitaciones y espacios para eventos en España. Los propietarios publican gratis, reciben solicitudes y eligen a quién alquilan, hablando por un chat seguro dentro de la plataforma. Quien busca encuentra habitaciones revisadas antes de publicarse, con fotos y recorridos 3D.'],
    ['whatsapp', 'Mensaje para conocidos', 'Para enviar a personas que conoces, nunca a listas de desconocidos.',
      'Hola, estoy con ROOMSEDITION, una web para alquilar habitaciones. Si tú o alguien que conozcas tiene una habitación libre, se publica gratis y eliges a quién alquilas: {enlace}'],
  ];
  async function vCapture() {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [leads, inbox, refs, sets] = await Promise.all([
      A.select('re_partner_leads', 'select=source,business_type,created_at&created_at=gte.' + since + '&limit=5000').catch(() => A.select('re_partner_leads', 'select=business_type,created_at&created_at=gte.' + since + '&limit=5000').catch(() => null)),
      A.select('re_crm_inbox', 'select=kind,payload,imported_at&created_at=gte.' + since + '&limit=5000').catch(() => null),
      A.rpc('re_admin_referrals').catch(() => null),
      A.select('re_settings', 'select=key,value&key=in.(referral_reward,whatsapp_number)').catch(() => [])]);
    const ready = inbox !== null && refs !== null;
    const setv = k => ((sets || []).find(x => x.key === k) || {}).value || '';
    ui.capSrc = ui.capSrc || 'instagram'; ui.capCamp = ui.capCamp || camp0();
    const link = landing(ui.capSrc, ui.capCamp);
    // Resultados por origen (30 días)
    const tally = {}, add = (src, k) => { const key = String(src || 'directo').split('/')[0] || 'directo'; tally[key] = tally[key] || { signup: 0, listing: 0, partner: 0 }; tally[key][k]++; };
    (inbox || []).forEach(i => add((i.payload || {}).source, i.kind));
    if (inbox === null) (leads || []).forEach(l => add(l.source, 'partner'));
    const rows = Object.entries(tally).sort((a, b) => (b[1].signup + b[1].listing + b[1].partner) - (a[1].signup + a[1].listing + a[1].partner));
    const srcName = k => (SRC.find(x => x[0] === k) || [k, k === 'directo' ? 'Directo o sin origen' : k])[1];
    let h = head('Captación', 'Consigue propietarios y hoteles que vengan a ti, de forma legal y medible', `<a class="btn sm line" href="../propietarios.html" target="_blank" rel="noopener">Ver página para propietarios</a>`);
    if (!ready) h += '<div class="panel" style="margin-bottom:14px;border-color:var(--gold)"><p>Para que lleguen solos los contactos al CRM y funcionen las recomendaciones, instala <b>pendiente.sql</b> (o <b>09_captacion.sql</b>) en Supabase.</p></div>';
    h += `<div class="panel" style="margin-bottom:14px"><h2>Tu enlace para anuncios</h2><p style="color:var(--muted);font-size:13.5px">Usa un enlace distinto en cada sitio: así sabrás de dónde llega cada propietario.</p>
      <div class="fg" style="margin-top:12px;align-items:end"><label class="fld">Dónde lo vas a poner<select id="capSrc" style="display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px">${SRC.map(([k, n]) => `<option value="${k}"${k === ui.capSrc ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">Nombre de la campaña<input id="capCamp" maxlength="40" value="${esc(ui.capCamp)}" style="display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px"></label></div>
      <div style="display:flex;gap:8px;margin-top:12px"><input id="capLink" readonly value="${esc(link)}" style="flex:1;min-width:0;padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--cream,#FBF7F0);font-size:13px"><button class="btn sm" type="button" data-copy="#capLink">Copiar</button></div></div>`;
    h += `<div class="panel" style="margin-bottom:14px"><h2>Resultados de los últimos 30 días</h2>${rows.length ? `<div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>Origen</th><th>Registros</th><th>Anuncios publicados</th><th>Piden ayuda o colaborar</th></tr></thead><tbody>${rows.map(([k, v]) => `<tr><td><b>${esc(srcName(k))}</b></td><td>${v.signup}</td><td>${v.listing}</td><td>${v.partner}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Todavía no hay datos. Cuando publiques tus enlaces, verás aquí de dónde llega la gente.</p>'}</div>`;
    h += `<div class="panel" style="margin-bottom:14px"><h2>Textos listos para publicar</h2><p style="color:var(--muted);font-size:13.5px">Ya llevan tu enlace del sitio correspondiente. Idealista y Fotocasa son portales de inmuebles: revisa sus normas antes de publicar, porque en general no admiten anuncios de servicios.</p>
      <div class="list" style="margin-top:10px">${TEXTS.map(([src, name, where, txt], i) => { const t = txt.replace('{enlace}', landing(src, ui.capCamp)); return `<div class="row" style="align-items:flex-start"><div class="l" style="flex:1"><b>${esc(name)}</b><small>${esc(where)}</small><textarea id="tx${i}" readonly style="display:block;width:100%;margin-top:8px;min-height:${Math.min(300, 60 + t.split('\n').length * 18)}px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;font:13px/1.5 inherit;background:var(--cream,#FBF7F0)">${esc(t)}</textarea></div><div class="tools"><button class="btn sm" type="button" data-copy="#tx${i}">Copiar</button></div></div>`; }).join('')}</div></div>`;
    const reward = setv('referral_reward');
    h += `<div class="panel"><h2>Recomienda y gana</h2><p style="color:var(--muted);font-size:13.5px">Cada usuario tiene su enlace en Mi cuenta. Cuenta como conseguida cuando alguien se registra con él y publica un anuncio aprobado.</p>
      <form class="fg" data-set-key="referral_reward" style="margin:12px 0;align-items:end"><label class="fld">Recompensa que ven los usuarios (vacío = sin recompensa)<input name="v" maxlength="120" value="${esc(reward)}" placeholder="Por ejemplo: 1 mes de ROOMSDELUXE Pro gratis" style="display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px"></label><div><button class="btn sm" type="submit">Guardar</button></div></form>
      ${refs === null ? '' : refs.length ? `<div class="tablewrap"><table><thead><tr><th>Usuario</th><th>Código</th><th>Registrados</th><th>Han publicado</th><th>Recompensas entregadas</th><th></th></tr></thead><tbody>${refs.map(r => { const pend = Math.max(0, (r.qualified || 0) - (r.rewarded || 0)); return `<tr><td><b>${esc(r.name || '—')}</b><br><small style="color:var(--muted)">${esc(r.email || '')}</small></td><td>${esc(r.code || '')}</td><td>${r.invited || 0}</td><td>${r.qualified || 0}</td><td>${r.rewarded || 0}</td><td>${pend ? `<button class="btn sm" type="button" data-reward="${esc(r.user_id)}">Marcar 1 entregada</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">Aún nadie se ha registrado con un enlace de recomendación.</p>'}</div>`;
    return h;
  }

  /* ── Motor de producto: descubrimiento, permisos y Partner de eventos ── */
  const CANDIDATE = { new: 'Nuevo', reviewing: 'Revisando', authorized: 'Autorizado', rejected: 'Descartado', imported: 'Importado' };
  const PLAN = { requested: 'Solicitado', pending_payment: 'Pago pendiente', active: 'Activo', paused: 'Pausado', cancelled: 'Cancelado' };
  async function vProduct() {
    let candidates, searches, sources, runs, plans;
    try {
      [candidates, searches, sources, runs, plans] = await Promise.all([
        A.select('re_catalog_candidates', 'select=*&order=first_seen_at.desc&limit=500'),
        A.select('re_catalog_searches', 'select=*&order=active.desc,city,query&limit=100'),
        A.select('re_catalog_sources', 'select=*&order=active.desc,created_at.desc&limit=200'),
        A.select('re_catalog_runs', 'select=*&order=started_at.desc&limit=20'),
        A.select('re_event_partner_subscriptions', 'select=id,listing_id,status,price_cents,checkout_reference,provider_subscription_id,current_period_end,created_at,re_listings(title,city,zone)&order=created_at.desc&limit=200')]);
    } catch (e) {
      return head('Motor de producto', 'Descubrimiento legal y planes de visibilidad', '<a class="btn sm line" href="../partner-eventos.html" target="_blank" rel="noopener">Ver página Partner</a>') + '<div class="panel empty">Falta instalar <b>12_growth_engine.sql</b> en Supabase.</div>';
    }
    ui.cache.candidates = candidates; ui.cache.searches = searches; ui.cache.sources = sources; ui.cache.partnerPlans = plans;
    const fresh = candidates.filter(c => c.status === 'new').length, authorized = candidates.filter(c => c.status === 'authorized').length;
    const active = plans.filter(p => p.status === 'active' && p.current_period_end && new Date(p.current_period_end) > new Date()).length, pending = plans.filter(p => ['requested', 'pending_payment'].includes(p.status)).length;
    const last = runs[0];
    const cp = c => pill(CANDIDATE[c.status] || c.status, c.status === 'authorized' || c.status === 'imported' ? 'ok' : c.status === 'rejected' ? 'bad' : c.status === 'new' ? 'gold' : '');
    const pp = p => { const expired = p.status === 'active' && (!p.current_period_end || new Date(p.current_period_end) <= new Date()); return pill(expired ? 'Caducado' : (PLAN[p.status] || p.status), !expired && p.status === 'active' ? 'ok' : p.status === 'cancelled' || expired ? 'bad' : ['requested', 'pending_payment'].includes(p.status) ? 'gold' : ''); };
    return head('Motor de producto', 'Encuentra webs independientes, registra permisos y monetiza visibilidad sin copiar portales', '<a class="btn sm line" href="../partner-eventos.html" target="_blank" rel="noopener">Ver página Partner</a>') + `
      <div class="kpis" style="margin-bottom:14px"><div class="kpi gold"><small>Candidatos nuevos</small><b>${fresh}</b></div><div class="kpi"><small>Con autorización</small><b>${authorized}</b></div><div class="kpi gold"><small>Partner pendientes</small><b>${pending}</b></div><div class="kpi"><small>Partner activos</small><b>${active}</b></div></div>
      <div class="panel" style="margin-bottom:14px;border-color:var(--gold)"><h2>Estado del agente</h2>${last ? `<p style="color:var(--muted);font-size:13.5px">Última ejecución: <b>${fmt(last.started_at)}</b> · ${esc(last.status)} · ${last.searches} búsquedas · ${last.discovered} resultados guardados · ${last.skipped} bloqueados${last.error_summary ? '<br><span style="color:var(--bad)">' + esc(last.error_summary) + '</span>' : ''}</p>` : '<p style="color:var(--muted);font-size:13.5px">Todavía no hay ejecuciones. Despliega la función y configura los secretos descritos en <b>supabase/AGENTE_PRODUCTO.md</b>.</p>'}<p style="color:var(--muted);font-size:12.5px;margin-top:8px">El agente solo crea candidatos internos. No extrae contactos, no envía mensajes y no publica sin permiso.</p></div>
      <div class="panel" style="margin-bottom:14px"><div class="row" style="border:0;padding-top:0"><div class="l"><h2>Búsquedas automáticas</h2><small>Mercados que consulta la tarea programada.</small></div><button class="btn sm" type="button" data-cat-search="new">Nueva búsqueda</button></div><div class="list">${searches.map(s => `<div class="row"><div class="l"><b>${esc(s.query)}</b><small>${esc(s.city)} · ${s.active ? 'Activa' : 'Pausada'}</small></div><button class="btn sm line" type="button" data-cat-search="${s.id}">Editar</button></div>`).join('') || '<p class="empty">No hay búsquedas configuradas.</p>'}</div></div>
      <div class="panel" style="margin-bottom:14px"><div class="row" style="border:0;padding-top:0"><div class="l"><h2>Fuentes autorizadas</h2><small>Una fuente solo puede tener feed cuando existe permiso verificable.</small></div><button class="btn sm" type="button" data-cat-source="new">Nueva fuente</button></div><div class="list">${sources.map(s => `<div class="row"><div class="l"><b>${esc(s.name)}</b><small>${esc(s.website_url)}${s.feed_url ? ' · feed configurado' : ''} · ${s.authorized_at ? 'autorizada ' + fmtD(s.authorized_at) : 'sin autorización'} · ${s.active ? 'activa' : 'pausada'}</small></div><button class="btn sm line" type="button" data-cat-source="${s.id}">Editar</button></div>`).join('') || '<p class="empty">No hay fuentes autorizadas todavía.</p>'}</div></div>
      <div class="panel" style="margin-bottom:14px"><h2>Candidatos descubiertos</h2><div class="tablewrap" style="margin-top:8px"><table><thead><tr><th>Web</th><th>Ciudad</th><th>Origen</th><th>Estado</th><th>Visto</th></tr></thead><tbody>${candidates.map(c => `<tr data-cat-candidate="${c.id}"><td><b>${esc(c.title)}</b><br><small style="color:var(--muted)">${esc(c.domain)}</small></td><td>${esc(c.city || '—')}</td><td>${esc(c.source_query || '—')}</td><td>${cp(c)}</td><td>${fmtD(c.last_seen_at)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">El agente aún no ha guardado candidatos.</td></tr>'}</tbody></table></div></div>
      <div class="panel"><h2>Planes Partner para eventos</h2><p style="color:var(--muted);font-size:13px;margin-bottom:8px">Estado sincronizado desde Stripe. Las cancelaciones y cobros se gestionan en Stripe o desde el portal del propietario.</p><div class="list">${plans.map(p => { const l = p.re_listings || {}; return `<div class="row"><div class="l"><b>${esc(l.title || p.listing_id)}</b><small>${esc([l.zone,l.city].filter(Boolean).join(', '))} · ${eur(p.price_cents)} · ref. ${esc(p.checkout_reference || '—')}${p.provider_subscription_id ? ' · Stripe ' + esc(p.provider_subscription_id) : ''}${p.current_period_end ? ' · hasta ' + fmtD(p.current_period_end) : ''}</small></div><div class="tools">${pp(p)}</div></div>`; }).join('') || '<p class="empty">Todavía no hay solicitudes Partner vinculadas a anuncios.</p>'}</div></div>`;
  }
  function catalogCandidateModal(id) {
    const c = (ui.cache.candidates || []).find(x => String(x.id) === String(id)); if (!c) return;
    const inp = 'display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px';
    openModal(`<h2 id="mTitle">${esc(c.title)}</h2><p style="color:var(--muted);font-size:13px;overflow-wrap:anywhere"><a href="${esc(c.source_url)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline">${esc(c.source_url)}</a></p>${c.summary ? `<p style="margin-top:12px;font-size:13.5px">${esc(c.summary)}</p>` : ''}
      <form data-cat-candidate-form="${c.id}" style="margin-top:16px"><label class="fld">Estado<select name="st" style="${inp}">${Object.entries(CANDIDATE).map(([k,v]) => `<option value="${k}"${c.status===k?' selected':''}>${v}</option>`).join('')}</select></label><label class="fld" style="margin-top:10px">Nota interna<textarea name="note" maxlength="1000" style="${inp};min-height:80px">${esc(c.admin_note || '')}</textarea></label><label class="fld" style="margin-top:10px">Prueba de autorización (ID del formulario, contrato o URL de condiciones)<input name="evidence" maxlength="500" value="${esc(c.authorization_evidence || '')}" placeholder="Ej.: lead 184 · contrato 2026-03-12" style="${inp}"></label><label class="fld" style="margin-top:10px">ID del anuncio importado (solo al marcar Importado)<input name="listing" value="${esc(c.imported_listing_id || '')}" placeholder="UUID" style="${inp}"></label><label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px"><input name="permission" type="checkbox"${c.authorized_at ? ' checked' : ''}> Confirmo que ROOMSEDITION conserva una autorización verificable del titular para preparar o importar este producto.</label><p class="err" id="eCat" style="color:var(--bad);min-height:18px;margin-top:6px"></p><div class="acts"><button class="btn sm" type="submit">Guardar</button></div></form>`);
  }
  function catalogSearchModal(id) {
    const s = id === 'new' ? { active:true } : (ui.cache.searches || []).find(x => String(x.id) === String(id)); if (!s) return;
    const inp = 'display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px';
    openModal(`<h2 id="mTitle">${id === 'new' ? 'Nueva búsqueda' : 'Editar búsqueda'}</h2><form data-cat-search-form="${id === 'new' ? '' : s.id}"><label class="fld">Qué negocio buscar<input name="q" maxlength="120" value="${esc(s.query || '')}" placeholder="finca para eventos independiente" style="${inp}"></label><label class="fld" style="margin-top:10px">Ciudad<input name="city" maxlength="60" value="${esc(s.city || '')}" style="${inp}"></label><label style="display:flex;gap:8px;margin-top:12px;font-size:13px"><input name="active" type="checkbox"${s.active ? ' checked' : ''}> Búsqueda activa</label><p class="err" id="eCat" style="color:var(--bad);min-height:18px;margin-top:6px"></p><div class="acts"><button class="btn sm" type="submit">Guardar</button></div></form>`);
  }
  function catalogSourceModal(id) {
    const s = id === 'new' ? { active:true } : (ui.cache.sources || []).find(x => String(x.id) === String(id)); if (!s) return;
    const inp = 'display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px';
    openModal(`<h2 id="mTitle">${id === 'new' ? 'Nueva fuente' : 'Editar fuente'}</h2><form data-cat-source-form="${id === 'new' ? '' : s.id}"><label class="fld">Nombre<input name="name" maxlength="120" value="${esc(s.name || '')}" style="${inp}"></label><label class="fld" style="margin-top:10px">Web oficial<input name="web" type="url" maxlength="500" value="${esc(s.website_url || '')}" placeholder="https://" style="${inp}"></label><label class="fld" style="margin-top:10px">Feed autorizado (opcional)<input name="feed" type="url" maxlength="500" value="${esc(s.feed_url || '')}" placeholder="https://…/catalogo.json" style="${inp}"></label><label class="fld" style="margin-top:10px">Base del permiso<select name="kind" style="${inp}"><option value="owner_form"${s.authorization_kind==='owner_form'?' selected':''}>Formulario del titular</option><option value="contract"${s.authorization_kind==='contract'?' selected':''}>Contrato</option><option value="api_terms"${s.authorization_kind==='api_terms'?' selected':''}>Condiciones de API/feed</option></select></label><label class="fld" style="margin-top:10px">Prueba o referencia del permiso<input name="evidence" maxlength="500" value="${esc(s.authorization_evidence || '')}" placeholder="ID del formulario, contrato o URL de condiciones" style="${inp}"></label><label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px"><input name="permission" type="checkbox"${s.authorized_at ? ' checked' : ''}> Confirmo que existe autorización verificable para esta fuente.</label><label style="display:flex;gap:8px;margin-top:8px;font-size:13px"><input name="active" type="checkbox"${s.active ? ' checked' : ''}> Fuente activa</label><p class="err" id="eCat" style="color:var(--bad);min-height:18px;margin-top:6px"></p><div class="acts"><button class="btn sm" type="submit">Guardar</button></div></form>`);
  }
  /* ── Novedades que ven los usuarios en Mi cuenta → Inicio ── */
  const AUD = { all: 'Todos', guests: 'Quien busca', owners: 'Anunciantes' };
  async function vNews() {
    let rows;
    try { rows = await A.select('re_news', 'select=*&order=pinned.desc,created_at.desc&limit=200'); }
    catch (e) { return head('Novedades', '', '') + '<div class="panel empty">Falta instalar <b>07_colaboraciones_novedades.sql</b> en Supabase.</div>'; }
    ui.cache.news = rows;
    return head('Novedades', 'Noticias, mejoras o promociones que tus usuarios ven al entrar en Mi cuenta', '<button class="btn sm" type="button" data-news="new">Nueva novedad</button>') +
      `<div class="panel"><div class="list">${rows.map(n => `<div class="row"><div class="l"><b>${n.pinned ? '★ ' : ''}${esc(n.title)}</b><small>${esc(AUD[n.audience] || n.audience)} · ${n.published ? 'Publicada' : 'Borrador'} · ${fmtD(n.created_at)}${n.body ? ' · ' + esc(n.body.slice(0, 90)) + (n.body.length > 90 ? '…' : '') : ''}</small></div><div class="tools"><button class="btn sm line" type="button" data-news="${n.id}">Editar</button><button class="btn sm line" type="button" data-newsdel="${n.id}">Borrar</button></div></div>`).join('') || '<p class="empty">Aún no has publicado novedades. Por ejemplo: «Ya puedes guardar favoritos» o «Nuevas habitaciones en Madrid».</p>'}</div></div>`;
  }
  function newsModal(id) {
    const n = id === 'new' ? { audience: 'all', published: true, pinned: false } : (ui.cache.news || []).find(x => String(x.id) === String(id));
    if (!n) return;
    const inp = 'display:block;width:100%;margin-top:5px;padding:9px 10px;border:1px solid var(--line);border-radius:8px';
    openModal(`<h2 id="mTitle">${id === 'new' ? 'Nueva novedad' : 'Editar novedad'}</h2>
      <form data-newsform="${id === 'new' ? '' : n.id}">
        <label class="fld">Título<input name="title" maxlength="90" required value="${esc(n.title || '')}" style="${inp}"></label>
        <label class="fld" style="margin-top:10px">Texto<textarea name="body" maxlength="600" style="${inp};min-height:90px">${esc(n.body || '')}</textarea></label>
        <div class="fg" style="margin-top:10px"><label class="fld">Enlace (página de la web, opcional)<input name="link" maxlength="120" placeholder="habitaciones.html" value="${esc(n.link || '')}" style="${inp}"></label>
        <label class="fld">Texto del botón<input name="label" maxlength="30" placeholder="Ver habitaciones" value="${esc(n.link_label || '')}" style="${inp}"></label></div>
        <label class="fld" style="margin-top:10px">Para<select name="aud" style="${inp}">${Object.entries(AUD).map(([k, v]) => `<option value="${k}"${k === n.audience ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13.5px"><input type="checkbox" name="pub"${n.published ? ' checked' : ''}> Publicada</label>
        <label style="display:flex;gap:8px;align-items:center;margin-top:6px;font-size:13.5px"><input type="checkbox" name="pin"${n.pinned ? ' checked' : ''}> Destacada (arriba del todo)</label>
        <p class="err" id="eNews" style="color:#B03030;font-size:13px;min-height:18px;margin-top:6px"></p>
        <div class="acts"><button class="btn sm" type="submit">Guardar</button></div>
      </form>`);
  }

  async function vChats() {
    const [reqs, blocked] = await Promise.all([
      A.select('re_requests', 'select=id,status,check_in,check_out,total_cents,guest_alias,owner_id,created_at,re_listings(title)&order=created_at.desc&limit=300'),
      A.select('re_blocked', 'select=id,request_id,body,rule,created_at&order=created_at.desc&limit=50')]);
    ui.cache.reqs = reqs;
    return head('Chats', 'Todas las conversaciones. Los usuarios saben que se pueden revisar.', '') +
      `<div class="tablewrap" style="margin-bottom:16px"><table><thead><tr><th>Anuncio</th><th>Huésped</th><th>Fechas</th><th>Importe</th><th>Estado</th><th>Creada</th></tr></thead><tbody>${reqs.map(r => `<tr data-req="${esc(r.id)}"><td><b>${esc((r.re_listings || {}).title || '—')}</b></td><td>${esc(r.guest_alias)}</td><td>${fmtD(r.check_in)} – ${fmtD(r.check_out)}</td><td>${eur(r.total_cents)}</td><td>${stPill(r.status)}</td><td>${fmtD(r.created_at)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Aún no hay solicitudes.</td></tr>'}</tbody></table></div>
      <div class="panel"><h2>Intentos bloqueados de compartir contacto <span class="pill">${blocked.length}</span></h2><div class="list">${blocked.map(b => `<div class="row"><div class="l"><b>${esc(b.body)}</b><small>${esc(b.rule)} · ${fmt(b.created_at)}</small></div></div>`).join('') || '<p class="empty">Ninguno.</p>'}</div></div>`;
  }
  async function reqModal(id) {
    if (!A.isUuid(id)) return;
    const r = (ui.cache.reqs || []).find(x => x.id === id); if (!r) return;
    const msgs = await A.select('re_messages', 'request_id=eq.' + id + '&select=id,sender_id,body,created_at&order=created_at.asc&limit=500');
    openModal(`<h2 id="mTitle">${esc((r.re_listings || {}).title || 'Conversación')}</h2><p style="color:var(--muted);margin-bottom:10px">${esc(r.guest_alias)} · ${stPill(r.status)}</p>
      <div class="msgs">${msgs.map(m => { const own = m.sender_id === r.owner_id; return `<div class="bub ${own ? 'own' : ''}"><small>${own ? 'Propietario' : esc(r.guest_alias)} · ${fmt(m.created_at)}</small>${esc(m.body)}</div>`; }).join('') || '<p class="empty">Sin mensajes todavía.</p>'}</div>`);
  }

  async function vReports() {
    const rows = await A.select('re_reports', 'select=id,listing_id,reason,details,status,created_at,re_listings(title,status)&order=created_at.desc&limit=200');
    return head('Avisos', 'Anuncios denunciados por usuarios', '') + `<div class="panel"><div class="list">${rows.map(r => `<div class="row"><div class="l"><b>${esc((r.re_listings || {}).title || '—')}</b><small>${esc(r.reason)}${r.details ? ' · ' + esc(r.details) : ''} · ${fmt(r.created_at)}</small></div><div class="tools">${stPill(r.status)}${r.status === 'open' ? `<button class="btn sm line" type="button" data-rep="${r.id}:dismissed:0">Descartar</button><button class="btn sm" type="button" data-rep="${r.id}:removed:1">Retirar anuncio</button>` : ''}</div></div>`).join('') || '<p class="empty">No hay avisos.</p>'}</div></div>`;
  }

  async function vSettings() {
    const rows = await A.select('re_settings', 'select=key,value&order=key');
    const NAMES = { commission_first_pct: 'Habitaciones: comisión del primer alquiler (%)', commission_next_pct: 'Habitaciones: comisión a partir del segundo (%)', payment_link: 'Enlace de pago de la comisión', pro_payment_link: 'Enlace de pago de Pro', pro_price_cents: 'Precio de Pro (céntimos)', pro_contacts: 'Contactos con Pro', free_contacts: 'Contactos sin Pro', free_visible_requests: 'Solicitudes visibles sin Pro', require_registration_short_stay: 'Exigir registro en estancias cortas (true/false)', agency_fee_share_pct: 'Empresas: % de sus honorarios para nuevas altas', agency_min_fee_pct: 'Empresas: honorarios mínimos (% del alquiler, 0 = sin mínimo)', agency_vat_pct: 'Empresas: IVA (%)', agency_pay_days: 'Empresas: días para pagar', agency_payment_link: 'Empresas: enlace de pago (vacío = el de la comisión)', agency_bank_details: 'Empresas: datos para transferencia (IBAN y titular)', whatsapp_number: 'Tu WhatsApp para colaboraciones (con prefijo, p. ej. 34600111222)', referral_reward: 'Recompensa por recomendar (la ven los usuarios; vacío = sin recompensa)', event_partner_price_cents: 'Eventos Partner: precio mensual de referencia (céntimos)', commercial_ready: 'Cobros comerciales habilitados tras revisión legal (true/false)' };
    return head('Ajustes', 'Cambios que afectan a toda la web', '') + `<div class="panel">${rows.filter(r => NAMES[r.key]).map(r => `<form class="fg" data-set-key="${esc(r.key)}" style="margin-bottom:12px;align-items:end"><label class="fld">${esc(NAMES[r.key])}<input name="v" maxlength="300" value="${esc(r.value)}"></label><div><button class="btn sm" type="submit">Guardar</button></div></form>`).join('')}</div>`;
  }

  const VIEWS = { resumen: vSummary, anuncios: vListings, eventos: vEvents, cobros: vMoney, empresas: vAgencies, colabora: vLeads, captacion: vCapture, producto: vProduct, novedades: vNews, chats: vChats, avisos: vReports, ajustes: vSettings };
  async function render() {
    const r = route();
    paintNav();
    if (r !== 'resumen') stats().then(x => { ui.stats = x; paintNav(); }).catch(() => {});
    view.innerHTML = '<div class="panel empty">Cargando…</div>';
    try { view.innerHTML = await VIEWS[r](); } catch (e) { err(e); }
  }
  function csv() {
    const com = ui.cache.com || [], ag = ui.cache.agName || {};
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', e2 = c => ((Number(c) || 0) / 100).toFixed(2).replace('.', ',');
    const rows = [['Fecha', 'Tipo', 'Cliente', 'Anuncio', 'Alquiler', 'Honorarios declarados', 'Honorarios computados', '%', 'Base comisión', 'IVA', 'Total', 'Estado', 'Vence', 'Cobrada', 'Referencia', 'Factura']]
      .concat(com.map(c => [fmtD(c.created_at), c.kind === 'agency' ? 'Empresa' : 'Propietario', c.kind === 'agency' ? ag[c.owner_id] || c.owner_id : c.owner_id, ((c.re_requests || {}).re_listings || {}).title || '', e2((c.re_requests || {}).total_cents), c.kind === 'agency' ? e2(c.fee_declared_cents) : '', c.kind === 'agency' ? e2(c.base_cents) : '', c.pct, e2(c.amount_cents), e2(c.vat_cents), e2(c.amount_cents + (c.vat_cents || 0)), c.status, c.due_at ? fmtD(c.due_at) : '', c.paid_at ? fmtD(c.paid_at) : '', c.reference || '', c.invoice_number || '']));
    const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'roomsedition-cobros-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function act(fn, ok) { try { await fn(); toast(ok); closeModal(); render(); } catch (e) { toast(A.friendly(e)); } }

  /* ── Eventos ── */
  document.addEventListener('click', e => {
    const t = e.target; let el;
    if (t.closest('[data-close]') || t === modal) return closeModal();
    if (t.closest('#burger')) return $('#side').classList.toggle('open');
    if (t.closest('#out')) return A.signOut().then(() => { location.hash = ''; start(); });
    if ((el = t.closest('[data-st]'))) { ui.status = el.dataset.st; return render(); }
    if ((el = t.closest('[data-listing]'))) return listingModal(el.dataset.listing).catch(x => toast(A.friendly(x)));
    if ((el = t.closest('[data-req]'))) return reqModal(el.dataset.req).catch(x => toast(A.friendly(x)));
    if ((el = t.closest('[data-set]'))) { const [id, st] = el.dataset.set.split(':'); return act(() => A.rpc('re_admin_set_listing_status', { p_listing: id, p_status: st }), 'Anuncio actualizado'); }
    if ((el = t.closest('[data-paid]'))) { const ref = window.prompt('Referencia del pago en Revolut (opcional):', '') || null; return act(() => A.rpc('re_admin_mark_commission_paid', { p_commission: el.dataset.paid, p_ref: ref }), 'Comisión cobrada'); }
    if ((el = t.closest('[data-ag]'))) { const [id, st] = el.dataset.ag.split(':'); if (st !== 'approved' && !window.confirm(st === 'suspended' ? '¿Suspender esta empresa? Se pausarán todos sus anuncios.' : '¿Rechazar esta empresa?')) return; return act(() => A.rpc('re_admin_set_agency_status', { p_agency: id, p_status: st, p_fee_pct: null, p_note: null }), 'Empresa actualizada'); }
    if ((el = t.closest('[data-agpct]'))) { const v = window.prompt('Nuevo % de sus honorarios para ROOMSEDITION (se aplica a las próximas operaciones):', '25'); if (v == null) return; const n = Number(String(v).replace(',', '.')); if (!(n >= 0 && n <= 100)) return toast('Porcentaje no válido'); const [aid, st] = el.dataset.agpct.split(':'); return act(() => A.rpc('re_admin_set_agency_status', { p_agency: aid, p_status: st, p_fee_pct: n, p_note: null }), 'Porcentaje actualizado'); }
    if ((el = t.closest('[data-adj]'))) { const v = window.prompt('Honorarios reales comprobados de esta operación (€, sin IVA):', ''); if (v == null) return; const c = Math.round(Number(String(v).replace(',', '.')) * 100); if (!(c >= 0)) return toast('Importe no válido'); const note = window.prompt('Nota (opcional):', 'Ajustado tras revisión') || null; return act(() => A.rpc('re_admin_adjust_commission', { p_commission: el.dataset.adj, p_fee_cents: c, p_note: note }), 'Comisión recalculada'); }
    if ((el = t.closest('[data-inv]'))) { const v = window.prompt('Número de factura emitida:', ''); if (v == null) return; return act(() => A.rpc('re_admin_set_invoice', { p_commission: el.dataset.inv, p_number: v }), 'Factura anotada'); }
    if (t.closest('[data-csv]')) return csv();
    if ((el = t.closest('[data-copy]'))) { const i = $(el.dataset.copy); if (!i) return; const done = () => toast('Copiado'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(i.value).then(done, () => { i.select(); document.execCommand('copy'); done(); }); else { i.select(); document.execCommand('copy'); done(); } return; }
    if ((el = t.closest('[data-reward]'))) { if (!window.confirm('¿Has entregado una recompensa a este usuario?')) return; return act(() => A.rpc('re_admin_reward', { p_user: el.dataset.reward }), 'Recompensa anotada'); }
    if ((el = t.closest('[data-evst]'))) { ui.evSt = el.dataset.evst; return render(); }
    if ((el = t.closest('[data-ev]'))) return eventModal(el.dataset.ev);
    if ((el = t.closest('[data-leadst]'))) { ui.leadSt = el.dataset.leadst; return render(); }
    if ((el = t.closest('[data-lead]'))) return leadModal(el.dataset.lead);
    if ((el = t.closest('[data-cat-candidate]'))) return catalogCandidateModal(el.dataset.catCandidate);
    if ((el = t.closest('[data-cat-search]'))) return catalogSearchModal(el.dataset.catSearch);
    if ((el = t.closest('[data-cat-source]'))) return catalogSourceModal(el.dataset.catSource);
    if ((el = t.closest('[data-newsdel]'))) { if (!window.confirm('¿Borrar esta novedad?')) return; return act(() => A.rpc('re_admin_delete_news', { p_id: Number(el.dataset.newsdel) }), 'Novedad borrada'); }
    if ((el = t.closest('[data-news]'))) return newsModal(el.dataset.news);
    if ((el = t.closest('[data-pro]'))) return act(() => A.rpc('re_admin_activate_pro', { p_pro: el.dataset.pro }), 'Pro activado');
    if ((el = t.closest('[data-rep]'))) { const [id, st, pause] = el.dataset.rep.split(':'); return act(() => A.rpc('re_admin_resolve_report', { p_report: Number(id), p_status: st, p_pause: pause === '1' }), 'Aviso resuelto'); }
  });
  document.addEventListener('submit', e => {
    const ef = e.target.closest('[data-evform]');
    if (ef) {
      e.preventDefault();
      const action = (e.submitter && e.submitter.dataset.evact) || 'save', raw = String(ef.elements.amt.value || '').replace(',', '.').trim();
      const cents = raw === '' ? null : Math.round(Number(raw) * 100);
      if (raw !== '' && !(cents >= 0)) { ef.querySelector('#eEv').textContent = 'Escribe un importe válido.'; return; }
      if (action === 'decline' && !window.confirm('¿Rechazar esta solicitud? El solicitante verá «No aceptada».')) return;
      return act(() => A.rpc('re_admin_event_request', { p_request: ef.dataset.evform, p_action: action, p_amount_cents: cents, p_note: ef.elements.note.value.trim() || null, p_deal_status: ef.elements.dst.value }),
        action === 'forward' ? 'Solicitud enviada al espacio' : action === 'decline' ? 'Solicitud rechazada' : 'Cobro guardado');
    }
    const cf = e.target.closest('[data-cat-candidate-form]');
    if (cf) {
      e.preventDefault(); const st = cf.elements.st.value, listing = cf.elements.listing.value.trim(), evidence = cf.elements.evidence.value.trim(), er = cf.querySelector('#eCat');
      if (['authorized','imported'].includes(st) && !cf.elements.permission.checked) { er.textContent = 'Confirma la autorización antes de usar este estado.'; return; }
      if (['authorized','imported'].includes(st) && evidence.length < 5) { er.textContent = 'Anota dónde se conserva la prueba de autorización.'; return; }
      if (st === 'imported' && !A.isUuid(listing)) { er.textContent = 'Indica el UUID del anuncio importado.'; return; }
      return act(() => A.rpc('re_admin_catalog_candidate_set', { p_id: Number(cf.dataset.catCandidateForm), p_status: st, p_note: cf.elements.note.value.trim() || null, p_permission_confirmed: cf.elements.permission.checked, p_evidence: evidence || null, p_listing: st === 'imported' ? listing : null }), 'Candidato actualizado');
    }
    const csf = e.target.closest('[data-cat-search-form]');
    if (csf) {
      e.preventDefault(); const q = csf.elements.q.value.trim(), city = csf.elements.city.value.trim(), er = csf.querySelector('#eCat');
      if (q.length < 3 || city.length < 2) { er.textContent = 'Completa la búsqueda y la ciudad.'; return; }
      return act(() => A.rpc('re_admin_catalog_search_save', { p_id: csf.dataset.catSearchForm ? Number(csf.dataset.catSearchForm) : null, p_query: q, p_city: city, p_active: csf.elements.active.checked }), 'Búsqueda guardada');
    }
    const csrc = e.target.closest('[data-cat-source-form]');
    if (csrc) {
      e.preventDefault(); const web = csrc.elements.web.value.trim(), feed = csrc.elements.feed.value.trim(), evidence = csrc.elements.evidence.value.trim(), er = csrc.querySelector('#eCat');
      if (csrc.elements.name.value.trim().length < 2 || !/^https:\/\//.test(web) || (feed && !/^https:\/\//.test(feed))) { er.textContent = 'Revisa el nombre y las direcciones HTTPS.'; return; }
      if (csrc.elements.permission.checked && evidence.length < 5) { er.textContent = 'Anota dónde se conserva la prueba de autorización.'; return; }
      if (feed && !csrc.elements.permission.checked) { er.textContent = 'Un feed solo se guarda cuando confirmas su autorización.'; return; }
      return act(() => A.rpc('re_admin_catalog_source_save', { p_id: csrc.dataset.catSourceForm ? Number(csrc.dataset.catSourceForm) : null, p_name: csrc.elements.name.value.trim(), p_website_url: web, p_feed_url: feed || null, p_authorization_kind: csrc.elements.kind.value, p_evidence: evidence || null, p_permission_confirmed: csrc.elements.permission.checked, p_active: csrc.elements.active.checked }), 'Fuente guardada');
    }
    const lf = e.target.closest('[data-leadform]');
    if (lf) { e.preventDefault(); return act(() => A.rpc('re_admin_set_lead', { p_lead: Number(lf.dataset.leadform), p_status: lf.elements.st.value, p_note: lf.elements.note.value.trim() || null }), 'Colaboración actualizada'); }
    const nf = e.target.closest('[data-newsform]');
    if (nf) {
      e.preventDefault(); const g = n => nf.elements[n].value.trim(), er = nf.querySelector('#eNews');
      if (g('title').length < 3) { er.textContent = 'El título debe tener al menos 3 caracteres.'; return; }
      if (g('link') && !/^[a-z0-9_.-]+\.html([?#][A-Za-z0-9_=&#.%-]*)?$/.test(g('link'))) { er.textContent = 'El enlace debe ser una página de la web, por ejemplo habitaciones.html'; return; }
      return act(() => A.rpc('re_admin_save_news', { p_id: nf.dataset.newsform ? Number(nf.dataset.newsform) : null, p_title: g('title'), p_body: g('body') || null, p_link: g('link') || null, p_link_label: g('label') || null, p_audience: nf.elements.aud.value, p_published: nf.elements.pub.checked, p_pinned: nf.elements.pin.checked }), 'Novedad guardada');
    }
    const f = e.target.closest('[data-set-key]'); if (!f) return; e.preventDefault();
    act(() => A.rpc('re_admin_set_setting', { p_key: f.dataset.setKey, p_value: f.elements.v.value.trim() }), 'Ajuste guardado');
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'capCamp' && e.target.id !== 'capSrc') return;
    ui.capSrc = $('#capSrc').value; ui.capCamp = $('#capCamp').value.trim().replace(/[^A-Za-z0-9_.-]/g, '-').slice(0, 40);
    $('#capLink').value = landing(ui.capSrc, ui.capCamp);
    TEXTS.forEach(([src, , , txt], i) => { const ta = $('#tx' + i); if (ta) ta.value = txt.replace('{enlace}', landing(src, ui.capCamp)); });
  });
  document.addEventListener('change', e => { if (e.target.id === 'capSrc') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  addEventListener('hashchange', () => { $('#side').classList.remove('open'); if (!$('#app').hidden) render(); });
  if (window.RELogo) window.RELogo.render();
  start();
})();
