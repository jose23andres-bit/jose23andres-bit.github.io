/* VOLVER A TI · ORÍGENES — CRM · vistas (panel, fichas con pestañas y pantallas especiales). */
(function () {
  'use strict';
  const VT = window.VT, D = VT.Data, ui = VT.ui, ENT = VT.ENT;
  const { esc, L, lab, pill, money, fmtD, fmtDT, kg, num, T, byId, live, memHtml, memOpts, head, round2 } = VT;
  const V = VT.V = {};
  const can = (m, a) => D.can(m, a);
  const tabBar = (key, tabs) => { const cur = ui.tab[key] && tabs.some(t => t[0] === ui.tab[key]) ? ui.tab[key] : tabs[0][0]; ui.tab[key] = cur; return { cur, html: `<div class="tabs" role="tablist">${tabs.map(([k, n]) => `<button type="button" role="tab" data-tab="${esc(key)}:${esc(k)}" class="${cur === k ? 'on' : ''}" aria-selected="${cur === k}">${esc(n)}</button>`).join('')}</div>` }; };
  const sum = (rows, f) => rows.reduce((s, r) => s + (Number(typeof f === 'function' ? f(r) : r[f]) || 0), 0);
  const bars = (items, fmt) => { const max = Math.max(1, ...items.map(i => i[1])); return items.map(([n, v, extra]) => `<div class="bar"><span>${n}</span><span class="tr"><i style="width:${v / max * 100}%"></i></span><b>${fmt ? fmt(v) : num(v)}</b></div>`).join('') || '<p class="empty">Sin datos todavía.</p>'; };
  const isOpen = o => !['entregado', 'cancelado', 'reembolsado'].includes(o.status);
  VT.memberName = id => (VT.member(id) || {}).full_name || '—';

  /* ════════════ Periodos ════════════ */
  ui.period = ui.period || 'month';
  function range(p) {
    const n = new Date(), s = new Date(n), e = new Date(n); s.setHours(0, 0, 0, 0); e.setHours(23, 59, 59, 999);
    if (p === 'today') { /* hoy */ } else if (p === '7d') s.setDate(s.getDate() - 6);
    else if (p === 'month') s.setDate(1);
    else if (p === 'prev') { s.setMonth(s.getMonth() - 1, 1); e.setDate(0); }
    else if (p === 'quarter') { s.setMonth(Math.floor(s.getMonth() / 3) * 3, 1); }
    else if (p === 'year') { s.setMonth(0, 1); }
    const len = e - s; return { s, e, ps: new Date(s - len - 1), pe: new Date(s - 1) };
  }
  const inR = (d, a, b) => { const x = VT.toDate(d); return x && x >= a && x <= b; };
  const periodSel = () => `<select class="f" data-act-change="period" aria-label="Periodo">${VT.optHtml([['today', 'Hoy'], ['7d', 'Últimos 7 días'], ['month', 'Este mes'], ['prev', 'Mes anterior'], ['quarter', 'Este trimestre'], ['year', 'Este año']], ui.period)}</select>`;
  const delta = (a, b) => b ? `<span class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${num(Math.abs((a - b) / b * 100))} %</span> vs. periodo anterior` : 'sin periodo anterior';

  /* ════════════ Panel ════════════ */
  V.panel = async function () {
    const need = ['orders', 'tasks', 'incidents', 'quotes', 'web_requests', 'team_members'];
    if (can('payments', 'read')) need.push('payments');
    if (can('inventory', 'read')) need.push('products');
    if (can('logistics', 'read')) need.push('carriers', 'carrier_rates', 'shipments');
    await D.need(need);
    const { s, e, ps, pe } = range(ui.period), O = live(T('orders')), inP = O.filter(o => inR(o.created_at, s, e)), prevP = O.filter(o => inR(o.created_at, ps, pe));
    const valid = o => o.status !== 'cancelado' && o.status !== 'reembolsado';
    const confirmed = inP.filter(o => valid(o) && o.price_confirmed), salesC = sum(confirmed, 'total'), salesPrev = sum(prevP.filter(o => valid(o) && o.price_confirmed), 'total');
    const forecast = sum(inP.filter(o => valid(o) && !o.price_confirmed), 'total');
    const pend = O.filter(o => ['recibido', 'pendiente_confirmacion', 'presupuestado'].includes(o.status)).length;
    const going = O.filter(o => ['aceptado', 'pagado', 'preparando', 'listo_recogida', 'enviado', 'en_transito'].includes(o.status)).length;
    const incOpen = live(T('incidents')).filter(i => !['resuelta', 'cerrada'].includes(i.status));
    const t = VT.todayISO(), tasks = T('tasks').filter(x => x.status !== 'done' && x.status !== 'cancelled' && x.due_at && x.due_at.slice(0, 10) <= t).sort((a, b) => a.due_at.localeCompare(b.due_at));
    let fin = '';
    if (can('payments', 'read')) {
      const P = T('payments').filter(p => p.status === 'completed' && inR(p.paid_at || p.created_at, s, e)), coll = sum(P, 'amount');
      const owed = sum(O.filter(o => valid(o) && o.price_confirmed && o.payment_status !== 'paid' && o.payment_status !== 'refunded'), o => (Number(o.total) || 0) - sum(T('payments').filter(p => p.order_id === o.id && p.status === 'completed'), 'amount'));
      fin = `<div class="kpi gold"><small>Ventas confirmadas</small><b>${money(salesC)}</b><span>${delta(salesC, salesPrev)}</span></div>
        <div class="kpi gold"><small>Cobrado en el periodo</small><b>${money(coll)}</b><span>${P.length} cobros</span></div>
        <div class="kpi gold"><small>Pendiente de cobro</small><b>${money(Math.max(0, owed))}</b><span>pedidos con precio confirmado</span></div>
        <div class="kpi gold"><small>Previsión sin confirmar</small><b>${money(forecast)}</b><span>no cuenta como venta</span></div>`;
    }
    const alerts = [];
    if (can('inventory', 'read')) { const low = T('products').filter(p => p.active && Number(p.min_stock) > 0 && Number(p.stock_quantity) < Number(p.min_stock)); if (low.length) alerts.push(['bad', `${low.length} producto(s) por debajo del stock mínimo`, '#/inventario']); }
    if (can('logistics', 'read')) {
      const noRate = T('carriers').filter(c => c.enabled && !T('carrier_rates').some(r => r.carrier_id === c.id && r.first_kg != null && r.rate_status !== 'vencida')); if (noRate.length) alerts.push(['warn', `${noRate.length} transportista(s) sin tarifa cargada: pide presupuesto`, '#/logistica']);
      const unconf = T('carrier_rates').filter(r => !r.confirmed_at && r.rate_status !== 'vencida'); if (unconf.length) alerts.push(['warn', `${unconf.length} tarifa(s) sin confirmar por escrito`, '#/logistica']);
      const exp = T('carrier_rates').filter(r => r.valid_until && r.valid_until < t && r.rate_status !== 'vencida'); if (exp.length) alerts.push(['bad', `${exp.length} tarifa(s) caducadas`, '#/logistica']);
    }
    const noTrack = O.filter(o => ['enviado', 'en_transito'].includes(o.status) && !o.tracking); if (noTrack.length) alerts.push(['bad', `${noTrack.length} pedido(s) enviados sin número de seguimiento`, '#/pedidos']);
    const noMem = O.filter(o => isOpen(o) && !o.assigned_member); if (noMem.length) alerts.push(['bad', `${noMem.length} pedido(s) sin responsable`, '#/pedidos']);
    const stale = incOpen.filter(i => (Date.now() - new Date(i.updated_at || i.created_at)) > 3 * 864e5); if (stale.length) alerts.push(['warn', `${stale.length} incidencia(s) sin actualizar en 3 días`, '#/incidencias']);
    const qOld = live(T('quotes')).filter(q => q.valid_until && q.valid_until < t && ['new', 'contacted', 'preparing', 'sent'].includes(q.status)); if (qOld.length) alerts.push(['warn', `${qOld.length} presupuesto(s) caducados sin cerrar`, '#/presupuestos']);
    const qVal = live(T('quotes')).filter(x => x.status === 'por_validar'); if (qVal.length) alerts.push(['gold', `${qVal.length} presupuesto(s) de la web por validar`, '#/presupuestos']);
    const inbox = T('web_requests').filter(w => w.status === 'nuevo'); if (inbox.length) alerts.push(['gold', `${inbox.length} solicitud(es) nuevas en la bandeja`, '#/bandeja']);
    if (tasks.length) alerts.push(['warn', `${tasks.length} tarea(s) para hoy o vencidas`, '#/agenda']);
    const byStatus = L.orderStatus.filter(([k]) => !['cancelado', 'reembolsado'].includes(k)).map(([k, n]) => [esc(n), O.filter(o => o.status === k).length]);
    const byMem = T('team_members').filter(m => m.active).map(m => [memHtml(m.id), inP.filter(o => o.assigned_member === m.id).length]);
    const byDir = L.dirs.map(([k, n]) => [esc(n), inP.filter(o => o.direction === k).length]);
    const q = live(T('quotes')), qIn = q.filter(x => x.status !== 'por_validar' && inR(x.created_at, s, e)), qWon = qIn.filter(x => ['accepted', 'converted'].includes(x.status)).length;
    const recent = O.slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 6);
    const who = D.access && D.access.member && !D.scopeAll('orders') ? 'Tus pedidos y solicitudes asignados' : 'Resumen de la empresa';
    return head('Panel', who, periodSel()) + `
      <div class="kpis">
        <div class="kpi"><small>Pedidos en el periodo</small><b>${inP.length}</b><span>${delta(inP.length, prevP.length)}</span></div>
        <div class="kpi"><small>Pendientes de confirmar</small><b>${pend}</b><span>recibidos sin precio cerrado</span></div>
        <div class="kpi"><small>En curso</small><b>${going}</b><span>aceptados, preparando o en camino</span></div>
        <div class="kpi"><small>Incidencias abiertas</small><b>${incOpen.length}</b><span>${incOpen.filter(i => i.priority === 'urgente' || i.priority === 'alta').length} prioritarias</span></div>
        ${fin}
      </div>
      <div class="grid3">
        <div class="panel"><h2>Alertas</h2>${alerts.length ? '<div class="list">' + alerts.map(([tone, txt, href]) => `<a class="row" href="${href}"><span class="l"><b style="white-space:normal;font-weight:500">${esc(txt)}</b></span><span class="pill ${tone}">Ver</span></a>`).join('') + '</div>' : '<p class="empty">Todo en orden.</p>'}</div>
        <div class="panel"><h2>Para hoy</h2>${tasks.length ? '<div class="list">' + tasks.slice(0, 6).map(x => `<div class="row"><div class="l"><b>${esc(x.title)}</b><small>${x.due_at.slice(0, 10) < t ? '<span class="pill bad">Vencida</span> ' : ''}${fmtDT(x.due_at)} · ${memHtml(x.assigned_member)}</small></div><button class="btn sm line" type="button" data-act="taskdone" data-id="${esc(x.id)}">Hecha</button></div>`).join('') + '</div>' : '<p class="empty">Nada pendiente para hoy.</p>'}</div>
        <div class="panel"><h2>Últimos pedidos</h2>${recent.length ? '<div class="list">' + recent.map(o => `<div class="row" data-open="orders:${esc(o.id)}"><div class="l"><b>${esc(o.number)} · ${esc(o.client_name || '—')}</b><small>${memHtml(o.assigned_member)} · ${fmtD(o.created_at)}</small></div>${pill('orderStatus', o.status)}</div>`).join('') + '</div>' : '<p class="empty">Todavía no hay pedidos.</p>'}</div>
      </div>
      <div class="grid3">
        <div class="panel"><h2>Pedidos por estado</h2>${bars(byStatus)}</div>
        <div class="panel"><h2>Por responsable <small style="font:500 12px var(--sans);color:var(--muted)">en el periodo</small></h2>${bars(byMem)}<h2 style="margin-top:16px">Por ruta</h2>${bars(byDir)}</div>
        <div class="panel"><h2>Presupuestos</h2><div class="kv" style="grid-template-columns:1fr 1fr"><div><small>Recibidos en el periodo</small><b>${qIn.length}</b></div><div><small>Conversión</small><b>${qIn.length ? num(qWon / qIn.length * 100) + ' %' : '—'}</b></div>
          <div><small>Abiertos</small><b>${q.filter(x => ['new', 'contacted', 'preparing', 'sent'].includes(x.status)).length}</b></div><div><small>Aceptados</small><b>${q.filter(x => x.status === 'accepted').length}</b></div>
          <div><small>Por validar</small><b>${q.filter(x => x.status === 'por_validar').length}</b></div></div>
          <p class="empty" style="text-align:left;padding:10px 0 0">Los presupuestos de la web cuentan cuando se validan. Ventas confirmadas = pedidos con el precio final cerrado con el cliente. Lo demás es previsión.</p></div>
      </div>`;
  };

  /* ════════════ Listas por módulo ════════════ */
  V.pedidos = async () => { await D.need(VT.NEEDS.orders); return VT.listView('orders', 'Del checkout de la web, WhatsApp, teléfono o presupuestos. Arrastra una tarjeta para cambiar su estado.'); };
  V.clientes = async () => { await D.need(VT.NEEDS.customers); return VT.listView('customers', 'Ficha 360° de quien compra. Los destinatarios se guardan dentro de cada cliente.'); };
  V.presupuestos = async () => { await D.need(VT.NEEDS.quotes); return VT.listView('quotes', 'Bodas, eventos, empresas y cestas personalizadas. Un presupuesto aceptado se convierte en pedido sin duplicar nada.'); };
  V.colaboraciones = async () => { await D.need(VT.NEEDS.leads); return VT.listView('leads', 'Marcas y empresas que quieren entrar en las cestas. Un formulario recibido no es un acuerdo: ciérralo por escrito.'); };
  V.proveedores = async () => { await D.need(VT.NEEDS.suppliers); return VT.listView('suppliers', 'Fabricantes, distribuidores y marcas con las que trabajas.'); };
  V.incidencias = async () => { await D.need(VT.NEEDS.incidents); return VT.listView('incidents', 'Retrasos, daños, pérdidas, aduanas y cualquier problema con un pedido.'); };
  V.gastos = async () => { await D.need(VT.NEEDS.expenses); return VT.listView('expenses', 'Producto, embalaje, transporte, aduanas, publicidad y otros costes.'); };
  V.catalogo = async function () {
    await D.need('lots', 'lot_items', 'products', 'collections', 'categories', 'suppliers', 'team_members');
    const { cur, html } = tabBar('catalogo', [['lots', 'Packs'], ['products', 'Productos'], ['collections', 'Colecciones'], ['categories', 'Categorías']]);
    const warn = '<div class="infobox">Los pesos importados de la web están marcados como <b>Estimado</b> y los precios como <b>Pendiente</b>. Cámbialos solo cuando el proveedor los confirme.</div>';
    return VT.head('Catálogo', 'Lo que se vende: packs por peso, productos sueltos y colecciones', '') + html + warn + VT.listView(cur, '').replace(/^<div class="head">[\s\S]*?<\/div><div class="tools">/, '<div class="head"><div></div><div class="tools">');
  };
  V.cobros = async function () {
    await D.need('payments', 'refunds', 'orders');
    const { cur, html } = tabBar('cobros', [['payments', 'Cobros'], ['refunds', 'Devoluciones']]);
    if (cur === 'payments') return VT.head('Cobros', 'Pagos parciales y completos. El estado de cobro de cada pedido se calcula solo.', '') + html + VT.listView('payments', '').replace(/^<div class="head">[\s\S]*?<\/div><div class="tools">/, '<div class="head"><div></div><div class="tools">');
    const rows = T('refunds');
    return VT.head('Cobros', '', can('payments', 'write') ? '<button class="btn" type="button" data-new="refunds">+ Devolución</button>' : '') + html +
      VT.tableHtml({ id: 'refunds', rows, sort: ui.sort.refunds || { k: 'created_at', dir: 'desc' }, page: ui.page.refunds, open: r => 'refunds:' + r.id, cols: [{ k: 'created_at', l: 'Fecha', f: r => fmtD(r.refunded_at || r.created_at) }, { k: 'order_id', l: 'Pedido', f: r => esc((byId('orders', r.order_id) || {}).number || '—') }, { k: 'amount', l: 'Importe', num: true, f: r => money(r.amount, r.currency) }, { k: 'reason', l: 'Motivo', wrap: true }, { k: 'status', l: 'Estado', f: r => pill('refund', r.status) }], empty: 'No hay devoluciones.' });
  };

  /* ════════════ Bandeja de la web ════════════ */
  V.bandeja = async function () {
    await D.need('web_requests', 'team_members', 'orders', 'quotes', 'collaboration_leads');
    const q = VT.norm(ui.q), f = ui.filters.inbox || {};
    const rows = T('web_requests').filter(w => VT.hit(q, w.reference, w.name, w.phone, w.kind) && (!f.status || w.status === f.status) && (!f.kind || w.kind === f.kind));
    const tools = `<select class="f" data-filter="inbox:kind"><option value="">Tipo: todos</option>${VT.optHtml(L.webKind, f.kind)}</select><select class="f" data-filter="inbox:status"><option value="">Estado: todos</option>${VT.optHtml(L.webStatus, f.status)}</select>`;
    return head('Bandeja de entrada', 'Todo lo que llega desde la web queda aquí con su referencia, ya asignado a la persona que corresponde.', tools) +
      VT.tableHtml({ id: 'inbox', rows, sort: ui.sort.inbox || { k: 'created_at', dir: 'desc' }, page: ui.page.inbox, open: r => 'inbox:' + r.id, empty: 'La bandeja está vacía.',
        cols: [{ k: 'created_at', l: 'Recibida', f: r => fmtDT(r.created_at) }, { k: 'reference', l: 'Referencia', f: r => `<b>${esc(r.reference)}</b>` }, { k: 'kind', l: 'Tipo', f: r => esc(lab('webKind', r.kind)) },
          { k: 'name', l: 'Nombre', f: r => esc(r.name || '—') + (r.client_sex ? ' <small>(' + (r.client_sex === 'f' ? 'Sra.' : 'Sr.') + ')</small>' : '') }, { k: 'direction', l: 'Envío', f: r => esc(lab('dirs', r.direction)) },
          { k: 'assigned_member', l: 'Responsable', f: r => memHtml(r.assigned_member) }, { k: 'status', l: 'Estado', f: r => pill('webStatus', r.status) }] });
  };
  VT.openInbox = function (id) {
    const w = byId('web_requests', id); if (!w) return;
    const rel = w.related_table && w.related_id ? `<button class="btn sm" type="button" data-open="${w.related_table === 'orders' ? 'orders' : w.related_table === 'quotes' ? 'quotes' : 'leads'}:${esc(w.related_id)}">Abrir ${w.related_table === 'orders' ? 'pedido' : w.related_table === 'quotes' ? 'presupuesto' : 'colaboración'}</button>` : '';
    const wa = VT.waLink(w.phone, 'Hola ' + (w.name || '') + ', te escribimos de Volver a Ti · Orígenes por tu solicitud ' + w.reference + '.');
    VT.Modal.open(`<h2>${esc(w.reference)} · ${esc(lab('webKind', w.kind))}</h2><div class="sub">${pill('webStatus', w.status)} ${memHtml(w.assigned_member)} · ${fmtDT(w.created_at)}</div>
      <div class="kv"><div><small>Nombre</small><b>${esc(w.name || '—')}</b></div><div><small>Teléfono</small><b>${esc(w.phone || '—')}</b></div><div><small>Correo</small><b>${esc(w.email || '—')}</b></div><div><small>Envío</small><b>${esc(lab('dirs', w.direction))}</b></div></div>
      <div class="sec"><h3>Lo que envió</h3><div class="diff">${esc(Object.entries(w.payload || {}).map(([k, v]) => k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)).join('\n') || '—')}</div></div>
      ${w.related_table === 'quotes' ? '<div class="infobox">El presupuesto se valida, se rechaza o se borra desde su ficha. Si aquí lo marcas como descartado, el presupuesto también se rechaza.</div>' : ''}
      <div class="acts">${rel}${wa ? `<a class="btn sm line" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${can('orders', 'write') ? L.webStatus.filter(s => s[0] !== w.status).map(([k, n]) => `<button class="btn sm line" type="button" data-act="inboxstatus" data-id="${esc(w.id)}" data-v="${k}">Marcar ${esc(n.toLowerCase())}</button>`).join('') : ''}</div>`);
  };

  /* ════════════ Agenda ════════════ */
  V.agenda = async function () {
    await D.need(VT.NEEDS.tasks);
    const t = VT.todayISO(), mine = ui.filters.agenda === 'mine', me = D.access && D.access.member;
    const all = T('tasks').filter(x => !mine || x.assigned_member === me || x.assigned_to === (D.user || {}).id), open = all.filter(x => x.status !== 'done' && x.status !== 'cancelled');
    const day = x => x.due_at ? x.due_at.slice(0, 10) : null;
    const grp = (title, arr) => arr.length ? `<div class="panel" style="margin-bottom:14px"><h2>${title} <span class="pill">${arr.length}</span></h2><div class="list">${arr.sort((a, b) => String(a.due_at || '9').localeCompare(String(b.due_at || '9'))).map(x => { const o = byId('orders', x.related_order_id), c = byId('customers', x.related_customer_id), q = byId('quotes', x.related_quote_id);
      const ref = o ? `<a data-open="orders:${esc(o.id)}" style="text-decoration:underline">${esc(o.number)}</a> · ` : c ? `<a data-open="customers:${esc(c.id)}" style="text-decoration:underline">${esc(c.full_name)}</a> · ` : q ? `<a data-open="quotes:${esc(q.id)}" style="text-decoration:underline">${esc(q.quote_number)}</a> · ` : '';
      return `<div class="row"><div class="l"><b style="white-space:normal">${esc(x.title)}</b><small>${ref}${x.due_at ? fmtDT(x.due_at) : 'Sin fecha'} · ${memHtml(x.assigned_member)} · ${pill('taskPriority', x.priority)}</small></div><div class="tools">${x.status === 'done' ? `<button class="btn sm line" type="button" data-act="taskundo" data-id="${esc(x.id)}">Reabrir</button>` : `<button class="btn sm line" type="button" data-act="taskdone" data-id="${esc(x.id)}">Hecha</button>`}<button class="btn sm line" type="button" data-open="tasks:${esc(x.id)}">Editar</button></div></div>`; }).join('')}</div></div>` : '';
    const tools = `<div class="seg"><button type="button" data-act="agendamine" data-v="all" class="${mine ? '' : 'on'}">Todo el equipo</button><button type="button" data-act="agendamine" data-v="mine" class="${mine ? 'on' : ''}">Lo mío</button></div>${can('tasks', 'write') ? '<button class="btn" type="button" data-new="tasks">+ Tarea</button>' : ''}`;
    return head('Agenda', 'Llamadas, confirmaciones, seguimientos y vencimientos', tools) +
      (grp('Vencidas', open.filter(x => day(x) && day(x) < t)) + grp('Hoy', open.filter(x => day(x) === t)) + grp('Próximas', open.filter(x => day(x) && day(x) > t)) + grp('Sin fecha', open.filter(x => !day(x))) + grp('Hechas recientemente', all.filter(x => x.status === 'done').slice(0, 8)) || '<div class="panel empty">No hay tareas. Pulsa «+ Tarea».</div>');
  };

  /* ════════════ Logística ════════════ */
  ui.cmp = ui.cmp || { kg: 5, l: '', w: '', h: '', boxes: 1, route: 'es-ve' };
  async function quoteRows(kgReal, vol, routeK) { try { return await D.rpc('vt_shipping_quote', { p_kg_real: Number(kgReal) || 0, p_volume_cm3: Number(vol) || 0, p_route: routeK || 'es-ve' }) || []; } catch (e) { VT.toast(D.friendly(e)); return []; } }
  VT.quoteTable = function (rows, assignFor) {
    if (!rows.length) return '<div class="warnbox">Ningún transportista tiene una tarifa vigente para esta ruta. Pide presupuesto y cárgalo en «Transportistas y tarifas».</div>';
    const best = rows[0].cost;
    return `<div class="tablewrap"><table><thead><tr><th>Transportista</th><th>Tarifa</th><th class="num">Coste</th><th class="num">Cajas</th><th class="num">Kg a cobrar</th><th>Plazo comunicado</th><th class="num">vs. más barato</th>${assignFor ? '<th></th>' : ''}</tr></thead><tbody>` +
      rows.map((r, i) => `<tr class="${i === 0 ? 'best' : ''}"><td><b>${esc(r.carrier)}</b> <small>${esc(r.service || '')}</small></td><td>${pill('rate', r.rate_status)} ${r.confirmed ? '<span class="pill ok">Confirmada</span>' : '<span class="pill warn">Sin confirmar</span>'}</td><td class="num"><b>${money(r.cost, r.currency)}</b></td><td class="num">${r.boxes}</td><td class="num">${num(r.kg_billable)}</td><td>${esc(r.transit_days || '—')}</td><td class="num">${i === 0 ? '—' : '+' + money(r.cost - best, r.currency)}</td>${assignFor ? `<td><button class="btn sm${i === 0 ? '' : ' line'}" type="button" data-act="assignship" data-order="${esc(assignFor)}" data-rate="${esc(r.rate_id)}">Asignar</button></td>` : ''}</tr>`).join('') +
      '</tbody></table></div><p class="empty" style="text-align:left;padding:8px 2px">Las tarifas sin confirmar por escrito son orientativas y el plazo nunca es una garantía. Al asignar, la tarifa queda congelada en el envío.</p>';
  };
  V.logistica = async function () {
    await D.need('carriers', 'carrier_rates', 'shipments', 'orders');
    const { cur, html } = tabBar('logistica', [['cmp', 'Comparador'], ['ship', 'Envíos'], ['carriers', 'Transportistas y tarifas']]);
    if (cur === 'cmp') {
      const c = ui.cmp, vol = (Number(c.l) * Number(c.w) * Number(c.h) * (Number(c.boxes) || 1)) || 0, rows = await quoteRows(c.kg, vol, c.route);
      return head('Logística', 'Elige el transporte más barato para cada envío', '') + html + `<div class="panel" style="margin-bottom:14px"><form data-form="cmp" class="fg three" novalidate>
        <label class="fld">Peso real total (kg)<input type="number" name="kg" min="0" step="0.1" value="${esc(c.kg)}"></label>
        <label class="fld">Ruta<select name="route">${VT.optHtml(L.dirs, c.route)}</select></label>
        <label class="fld">Número de cajas<input type="number" name="boxes" min="1" step="1" value="${esc(c.boxes)}"></label>
        <label class="fld">Largo por caja (cm)<input type="number" name="l" min="0" value="${esc(c.l)}"></label><label class="fld">Ancho (cm)<input type="number" name="w" min="0" value="${esc(c.w)}"></label><label class="fld">Alto (cm)<input type="number" name="h" min="0" value="${esc(c.h)}"></label>
        <div class="full"><button class="btn" type="submit">Comparar</button> <small style="color:var(--muted)">${vol ? 'Volumen total: ' + num(vol) + ' cm³. Cada transportista aplica su divisor volumétrico.' : 'Añade medidas si la caja abulta mucho: se cobra el mayor entre peso real y volumétrico.'}</small></div></form></div>` + VT.quoteTable(rows);
    }
    if (cur === 'ship') {
      const rows = T('shipments');
      return head('Logística', '', '') + html + VT.tableHtml({ id: 'ship', rows, sort: ui.sort.ship || { k: 'created_at', dir: 'desc' }, page: ui.page.ship, open: r => 'orders:' + r.order_id, empty: 'Todavía no hay envíos asignados.',
        cols: [{ k: 'order', l: 'Pedido', f: r => `<b>${esc((byId('orders', r.order_id) || {}).number || '—')}</b>`, sort: r => (byId('orders', r.order_id) || {}).number }, { k: 'carrier', l: 'Transportista', f: r => esc((byId('carriers', r.carrier_id) || {}).name || (r.rate_snapshot || {}).carrier_name || '—') },
          { k: 'kg_billable', l: 'Kg a cobrar', num: true, f: r => num(r.kg_billable, 2) }, { k: 'cost', l: 'Coste', num: true, f: r => money(r.cost, r.currency) }, { k: 'savings', l: 'Ahorro', num: true, f: r => money(r.savings, r.currency) },
          { k: 'tracking_number', l: 'Seguimiento', f: r => esc(r.tracking_number || '—') }, { k: 'status', l: 'Estado', f: r => pill('ship', r.status) }] });
    }
    return head('Logística', '', '') + html + `<div class="warnbox">Las tarifas «Públicas» se consultaron en la web de cada empresa. Sustitúyelas por tu tarifa B2B negociada y pulsa «Confirmar por escrito» solo cuando la tengas firmada o por correo.</div>` +
      VT.listView('carriers', '').replace(/^<div class="head">[\s\S]*?<\/div><div class="tools">/, '<div class="head"><div></div><div class="tools">');
  };

  /* ════════════ Inventario ════════════ */
  V.inventario = async function () {
    await D.need('products', 'stock_movements', 'purchase_orders', 'suppliers', 'orders', 'categories');
    const { cur, html } = tabBar('inventario', [['stock', 'Stock'], ['moves', 'Movimientos'], ['po', 'Compras']]);
    if (cur === 'po') return head('Inventario', '', '') + html + VT.listView('purchases', '').replace(/^<div class="head">[\s\S]*?<\/div><div class="tools">/, '<div class="head"><div></div><div class="tools">');
    if (cur === 'moves') {
      return head('Inventario', 'Historial inmutable: para corregir, registra un ajuste', can('inventory', 'write') ? '<button class="btn" type="button" data-act="newmove">+ Movimiento</button>' : '') + html +
        VT.tableHtml({ id: 'moves', rows: T('stock_movements'), sort: ui.sort.moves || { k: 'created_at', dir: 'desc' }, page: ui.page.moves, empty: 'Sin movimientos todavía.',
          cols: [{ k: 'created_at', l: 'Fecha', f: r => fmtDT(r.created_at) }, { k: 'movement_type', l: 'Tipo', f: r => esc(lab('stockMove', r.movement_type)) }, { k: 'product', l: 'Producto', f: r => esc((byId('products', r.product_id) || {}).name || '—'), sort: r => (byId('products', r.product_id) || {}).name },
            { k: 'quantity', l: 'Cantidad', num: true, f: r => num(r.quantity, 2) }, { k: 'unit_cost', l: 'Coste', num: true, f: r => money(r.unit_cost) }, { k: 'ref', l: 'Origen', f: r => esc((byId('orders', r.order_id) || {}).number || (byId('purchase_orders', r.purchase_order_id) || {}).number || '—') }, { k: 'reason', l: 'Motivo', wrap: true }] });
    }
    const st = await D.view('vt_stock'), q = VT.norm(ui.q), rows = st.filter(s => VT.hit(q, s.code, s.name)).map(s => Object.assign({ id: s.product_id }, s));
    const low = rows.filter(r => r.min_stock > 0 && r.below_min).length;
    return head('Inventario', 'Stock real, reservado por pedidos y disponible', can('inventory', 'write') ? '<button class="btn" type="button" data-act="newmove">+ Movimiento</button>' : '') + html +
      (low ? `<div class="warnbox">${low} producto(s) por debajo del mínimo. Crea una compra en la pestaña «Compras».</div>` : '') +
      `<div class="infobox">Para que el stock se mueva solo (reservar al preparar, descontar al enviar, liberar al cancelar) actívalo en Ajustes → Inventario.</div>` +
      VT.tableHtml({ id: 'stock', rows, sort: ui.sort.stock || { k: 'name', dir: 'asc' }, page: ui.page.stock, open: r => 'products:' + r.product_id, empty: 'Sin productos.',
        cols: [{ k: 'code', l: 'Código', f: r => `<b>${esc(r.code)}</b>` }, { k: 'name', l: 'Producto' }, { k: 'on_hand', l: 'En almacén', num: true, f: r => num(r.on_hand, 2) }, { k: 'reserved', l: 'Reservado', num: true, f: r => num(r.reserved, 2) },
          { k: 'available', l: 'Disponible', num: true, f: r => `<b>${num(r.available, 2)}</b>` }, { k: 'min_stock', l: 'Mínimo', num: true, f: r => num(r.min_stock, 2) }, { k: 'below_min', l: 'Estado', f: r => r.min_stock > 0 && r.below_min ? '<span class="pill bad">Reponer</span>' : '<span class="pill ok">OK</span>', sort: r => r.below_min ? 0 : 1 }] });
  };
  VT.moveForm = function (preset) {
    const prods = live(T('products')).map(p => [p.id, p.code + ' · ' + p.name]);
    VT.Modal.open(`<h2>Nuevo movimiento de stock</h2><form data-form="move" novalidate>${VT.fieldsHtml([
      { k: 'product_id', l: 'Producto', t: 'select', opts: prods, req: true }, { k: 'movement_type', l: 'Tipo', t: 'select', opts: L.stockMove.filter(x => ['initial', 'adjustment', 'return', 'waste'].includes(x[0])), req: true },
      { k: 'quantity', l: 'Cantidad', t: 'number', req: true, hint: 'En un ajuste usa negativo para restar' }, { k: 'unit_cost', l: 'Coste unitario', t: 'money', min: 0 }, { k: 'reason', l: 'Motivo', full: true, req: true }], preset || { movement_type: 'initial' })}<p class="err"></p><div class="acts"><button class="btn" type="submit">Registrar</button><button class="btn line" type="button" data-close>Cancelar</button></div></form>`);
  };

  /* ════════════ Informes ════════════ */
  V.informes = async function () {
    await D.need('orders', 'order_items', 'lots', 'collections', 'quotes', 'customers', 'team_members');
    if (can('finance', 'read')) await D.need('expenses', 'shipments');
    const { s, e } = range(ui.period), O = live(T('orders')).filter(o => inR(o.created_at, s, e) && o.status !== 'cancelado' && o.status !== 'reembolsado');
    let fin = []; try { if (can('finance', 'read')) fin = (await D.view('vt_order_finance')).filter(f => inR(f.created_at, s, e) && f.status !== 'cancelado' && f.status !== 'reembolsado'); } catch (x) { fin = []; }
    const salesC = sum(O.filter(o => o.price_confirmed), 'total');
    const byCol = {}; O.forEach(o => T('order_items').filter(i => i.order_id === o.id).forEach(i => { const l = byId('lots', i.lot_id); const c = l ? (byId('collections', l.collection_id) || {}).name || 'Sin colección' : 'Productos sueltos'; byCol[c] = (byCol[c] || 0) + Number(i.qty || 0); }));
    const byCh = {}; O.forEach(o => { byCh[o.channel || 'web'] = (byCh[o.channel || 'web'] || 0) + 1; });
    const custIds = [...new Set(O.map(o => o.customer_id).filter(Boolean))], newC = custIds.filter(id => !live(T('orders')).some(o => o.customer_id === id && VT.toDate(o.created_at) < s)).length;
    let finHtml = '<div class="panel"><h2>Rentabilidad</h2><p class="empty">Solo visible para finanzas y dirección.</p></div>';
    if (can('finance', 'read')) {
      const conf = fin.filter(f => f.margin_confirmed), est = fin.filter(f => !f.margin_confirmed);
      const exp = sum(T('expenses').filter(x => x.status !== 'rejected' && !x.order_id && inR(x.expense_date, s, e)), 'amount');
      finHtml = `<div class="panel"><h2>Rentabilidad</h2><div class="kv" style="grid-template-columns:1fr 1fr">
        <div><small>Margen confirmado (${conf.length} pedidos)</small><b>${money(sum(conf, 'margin'))}</b></div><div><small>Margen estimado (${est.length} pedidos)</small><b>${money(sum(est, 'margin'))}</b></div>
        <div><small>Coste de producto</small><b>${money(sum(fin, 'product_cost'))}</b></div><div><small>Coste de transporte</small><b>${money(sum(fin, 'shipping_cost'))}</b></div>
        <div><small>Gastos ligados a pedidos</small><b>${money(sum(fin, 'other_expenses'))}</b></div><div><small>Gastos generales</small><b>${money(exp)}</b></div></div>
        <p class="empty" style="text-align:left;padding:10px 0 0">Un margen es «confirmado» cuando el precio está cerrado, todos los costes de producto son reales y el transporte está asignado. Los impuestos se configuran con tu asesoría.</p></div>`;
    }
    return head('Informes', 'Ventas, rutas, colecciones y rentabilidad del periodo', periodSel() + `<button class="btn line sm" type="button" data-act="csvreport">Exportar CSV</button>`) + `
      <div class="kpis"><div class="kpi"><small>Pedidos</small><b>${O.length}</b><span>sin cancelados</span></div><div class="kpi"><small>Ventas confirmadas</small><b>${money(salesC)}</b><span>${O.filter(o => o.price_confirmed).length} con precio cerrado</span></div>
        <div class="kpi"><small>Clientes nuevos</small><b>${newC}</b><span>${custIds.length - newC} recurrentes</span></div><div class="kpi"><small>Kilos enviados</small><b>${num(sum(O, 'kg_gross'))}</b><span>peso embalado</span></div></div>
      <div class="grid2"><div class="panel"><h2>Ventas confirmadas por ruta</h2>${bars(L.dirs.map(([k, n]) => [esc(n), sum(O.filter(o => o.direction === k && o.price_confirmed), 'total')]), money)}</div>
        <div class="panel"><h2>Por responsable</h2>${bars(T('team_members').map(m => [memHtml(m.id), O.filter(o => o.assigned_member === m.id).length]))}</div>
        <div class="panel"><h2>Unidades por colección</h2>${bars(Object.entries(byCol).sort((a, b) => b[1] - a[1]).map(([k, v]) => [esc(k), v]))}</div>
        <div class="panel"><h2>Pedidos por canal</h2>${bars(Object.entries(byCh).map(([k, v]) => [esc(k), v]))}</div></div><div class="grid2">${finHtml}
        <div class="panel"><h2>Presupuestos del periodo</h2>${bars(L.quoteStatus.map(([k, n]) => [esc(n), live(T('quotes')).filter(q => q.status === k && inR(q.created_at, s, e)).length]))}</div></div>`;
  };

  /* ════════════ Plantillas ════════════ */
  V.plantillas = async function () {
    await D.need('message_templates');
    const vars = '{cliente} {pedido} {estado} {destinatario} {responsable} {transportista} {seguimiento} {importe} {detalle} {referencia} {validez} {producto}';
    return head('Plantillas', 'Mensajes listos para WhatsApp. Variables: ' + esc(vars), can('templates', 'write') ? '<button class="btn" type="button" data-act="addtpl">+ Plantilla</button>' : '') +
      T('message_templates').slice().sort((a, b) => a.sort_order - b.sort_order).map(t => `<div class="tpl"><h3><span>${esc(t.name)} <small style="color:var(--muted);font-weight:500">· ${esc(lab('templateModule', t.module))}</small></span>${t.active ? '' : '<span class="pill">Inactiva</span>'}</h3>
        <textarea data-tpl="${esc(t.id)}" maxlength="2000" aria-label="${esc(t.name)}"${can('templates', 'write') ? '' : ' readonly'}>${esc(t.body)}</textarea>
        <div class="acts">${can('templates', 'write') ? `<button class="btn sm" type="button" data-act="savetpl" data-id="${esc(t.id)}">Guardar</button>` : ''}<button class="btn sm line" type="button" data-act="copytpl" data-id="${esc(t.id)}">Copiar</button>${can('templates', 'delete') ? `<button class="btn sm bad" type="button" data-act="deltpl" data-id="${esc(t.id)}">Borrar</button>` : ''}</div></div>`).join('');
  };
  VT.fillTpl = (body, ctx) => String(body || '').replace(/\{(\w+)\}/g, (m, k) => ctx[k] != null && ctx[k] !== '' ? ctx[k] : m);
  VT.orderCtx = o => ({ cliente: (o.client_name || '').replace(/ · ejemplo$/, ''), pedido: o.number, estado: lab('orderStatus', o.status).toLowerCase(), destinatario: o.recipient_name, responsable: VT.memberName(o.assigned_member),
    transportista: o.carrier_name || '', seguimiento: o.tracking || '', importe: o.price_confirmed ? money(o.total, o.currency) : '', detalle: o.items_text || '', peso: kg(o.kg_gross), correo: o.client_email || '' });
  VT.waComposer = function (ctx, phones, module, logTo) {
    const tpls = T('message_templates').filter(t => t.active && (t.module === module || t.module === 'general'));
    const first = tpls[0] ? VT.fillTpl(tpls[0].body, ctx) : '';
    const b = VT.Modal.open(`<h2>Mensaje por WhatsApp</h2><div class="fg"><label class="fld full">Plantilla<select id="waTpl">${VT.optHtml(tpls.map(t => [t.id, t.name]))}</select></label>
      <label class="fld full">Mensaje<textarea id="waTxt" maxlength="2000" style="min-height:130px">${esc(first)}</textarea><span class="hint">Revisa el texto: las variables que falten aparecen entre llaves.</span></label></div>
      <div class="acts">${phones.filter(p => VT.digits(p[1]).length >= 8).map(([n, ph]) => `<button class="btn" type="button" data-wa="${esc(ph)}">WhatsApp a ${esc(n)}</button>`).join('') || '<span class="pill warn">No hay teléfono guardado</span>'}<button class="btn line" type="button" id="waCopy">Copiar</button></div>`);
    VT.$('#waTpl', b).onchange = e => { const t = tpls.find(x => x.id === e.target.value); VT.$('#waTxt', b).value = t ? VT.fillTpl(t.body, ctx) : ''; };
    VT.$('#waCopy', b).onclick = () => { navigator.clipboard && navigator.clipboard.writeText(VT.$('#waTxt', b).value); VT.toast('Mensaje copiado'); };
    VT.$$('[data-wa]', b).forEach(x => x.onclick = () => { const txt = VT.$('#waTxt', b).value; window.open(VT.waLink(x.dataset.wa, txt), '_blank', 'noopener'); if (logTo) D.insert('activities', Object.assign({ activity_type: 'whatsapp', subject: 'WhatsApp enviado', body: txt.slice(0, 1000), created_by: D.user.id }, logTo)).catch(() => {}); });
  };

  /* ════════════ Equipo y permisos ════════════ */
  V.equipo = async function () {
    await D.need('team_members', 'role_permissions', 'profiles');
    const admin = ['owner', 'admin'].includes((D.access || {}).role), owner = (D.access || {}).role === 'owner';
    const team = T('team_members').slice().sort((a, b) => a.sort_order - b.sort_order).map(m => { const p = byId('profiles', m.profile_id);
      return `<div class="panel"><h2><span class="tmh">${window.VT_Avatar.html(p ? Object.assign({}, p, { full_name: m.full_name }) : { full_name: m.full_name }, 44)}<span>${(m.flags || []).map(f => VT.FLAG[f]).join(' ')} ${esc(m.full_name)}</span></span>${m.active ? '<span class="pill ok">Activo</span>' : '<span class="pill">Inactivo</span>'}</h2><p style="color:var(--muted)">${esc(m.role_title)}</p>
        <div class="kv" style="grid-template-columns:1fr"><div><small>Usuario del CRM</small><b>${esc(p ? p.email : 'Sin vincular')}</b></div><div><small>WhatsApp de pedidos</small><b>${m.whatsapp ? '+' + esc(m.whatsapp) : '—'}</b></div></div>
        ${can('team', 'write') ? `<div class="acts"><button class="btn sm line" type="button" data-act="editmember" data-id="${esc(m.id)}">Editar</button></div>` : ''}</div>`; }).join('');
    const users = admin ? `<div class="panel" style="margin-top:16px"><h2>Usuarios con acceso</h2><p style="color:var(--muted);margin-bottom:10px">Cada persona entra con su propio correo. Para dar acceso: créala en Supabase (Authentication → Users) y asígnale aquí un rol.</p>${VT.tableHtml({ id: 'users', rows: T('profiles').filter(p => p.role !== 'customer' || p.is_admin), sort: { k: 'email', dir: 'asc' },
      cols: [{ k: 'email', l: 'Correo', f: r => `<span class="uav">${window.VT_Avatar.html(r, 28)}<b>${esc(r.email || '—')}</b></span>` }, { k: 'full_name', l: 'Nombre' }, { k: 'role', l: 'Rol', f: r => (owner || r.role !== 'owner') && r.id !== (D.user || {}).id ? `<select class="f" data-act-change="setrole" data-id="${esc(r.id)}">${VT.optHtml(L.roles.filter(x => owner || x[0] !== 'owner'), r.role)}</select>` : esc(lab('roles', r.role)) },
        { k: 'member', l: 'Persona del equipo', f: r => { const m = T('team_members').find(x => x.profile_id === r.id); return m ? memHtml(m.id) : '—'; } }, { k: 'active', l: 'Activo', f: r => r.active ? 'Sí' : 'No' }], empty: 'Solo estás tú.' })}
      <div class="acts"><label class="fld" style="min-width:260px">Dar acceso a un usuario ya creado (correo)<input id="grantEmail" type="email" placeholder="correo@empresa.com"></label><label class="fld">Rol<select id="grantRole">${VT.optHtml(L.roles.filter(x => x[0] !== 'customer' && (owner || x[0] !== 'owner')), 'ambassador')}</select></label><button class="btn" type="button" data-act="grant" style="align-self:end">Dar acceso</button></div></div>` : '';
    const mods = L.modules, roles = L.roles.filter(r => r[0] !== 'customer');
    const perm = (role, mod) => T('role_permissions').find(p => p.role === role && p.module === mod) || {};
    const matrix = `<div class="panel" style="margin-top:16px"><h2>Permisos por rol</h2><p style="color:var(--muted);margin-bottom:10px">L = leer · E = crear y editar · B = borrar · «Asignado» = solo lo que tiene asignado su persona del equipo. ${owner ? 'Como propietaria puedes cambiarlos.' : 'Solo la propietaria puede cambiarlos.'} La base de datos aplica estos permisos aunque alguien manipule la página.</p>
      <div class="tablewrap"><table class="matrix"><thead><tr><th>Módulo</th>${roles.map(r => `<th>${esc(r[1])}</th>`).join('')}</tr></thead><tbody>${mods.map(([m, n]) => `<tr><td>${esc(n)}</td>${roles.map(([r]) => { const p = perm(r, m); return `<td style="white-space:nowrap">${['can_read', 'can_write', 'can_delete'].map((a, i) => `<label title="${['Leer', 'Editar', 'Borrar'][i]}"><input type="checkbox" data-perm="${r}:${m}:${a}"${p[a] ? ' checked' : ''}${owner && r !== 'owner' ? '' : ' disabled'}>${'LEB'[i]}</label>`).join(' ')}${p.scope === 'assigned' ? '<br><small class="pill">Asignado</small>' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    return head('Equipo y permisos', 'Quién atiende cada pedido y qué puede hacer cada rol', '') + `<div class="grid3" style="margin-top:0">${team}</div>` + users + matrix;
  };

  /* ════════════ Mi perfil ════════════ */
  V.perfil = async function () {
    await D.need('team_members');
    const A = window.VT_Avatar, me = D.me || { email: (D.user || {}).email }, a = D.access || {}, m = VT.member(a.member), demo = D.mode === 'demo';
    const cam = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
    const since = me.created_at ? 'Desde ' + fmtD(me.created_at) : '';
    return head('Mi perfil', 'Tu foto, tus datos y tu contraseña', '<a class="btn line" href="../index.html">Ver la web</a>') + `
      <div class="pfgrid">
        <div class="panel pfcard">
          <button class="pfav" type="button" id="myAv" data-act="avchange" aria-label="Cambiar la foto de perfil" title="Cambiar la foto. También puedes soltar una imagen aquí.">${A.html(me, 132)}<span class="cam">${cam}</span></button>
          <h2>${esc(me.full_name || 'Sin nombre')}</h2>
          <p class="pfmail">${esc(me.email || '')}</p>
          <div class="pfpills">${pill('roles', a.role)}${m ? `<span class="pill">${(m.flags || []).map(f => VT.FLAG[f]).join('')} ${esc(m.full_name)}</span>` : ''}</div>
          <div class="acts"><button class="btn sm" type="button" data-act="avchange">${me.avatar_url ? 'Cambiar foto' : 'Añadir foto'}</button>${me.avatar_url ? '<button class="btn sm line" type="button" data-act="avremove">Quitar foto</button>' : ''}</div>
          <p class="pfhint">JPG, PNG o WEBP. Puedes encuadrarla antes de guardar. ${demo ? '<b>Demostración:</b> la foto no se guarda.' : 'Se ve en el CRM y en tu cuenta de la web.'}</p>
          ${since ? `<p class="pfhint">${esc(since)}</p>` : ''}
        </div>
        <div class="pfcol">
          <div class="panel"><h2>Datos personales</h2>
            <form data-form="myprofile" novalidate><div class="fg">
              <label class="fld">Nombre y apellidos<input name="full_name" maxlength="120" autocomplete="name" value="${esc(me.full_name || '')}"></label>
              <label class="fld">Teléfono <i>(con prefijo)</i><input name="phone" type="tel" maxlength="25" autocomplete="tel" placeholder="+34 600 000 000" value="${esc(me.phone || '')}"></label>
              <label class="fld full">Correo <i>(es tu usuario; no se cambia aquí)</i><input value="${esc(me.email || '')}" readonly></label>
            </div><p class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Guardar cambios</button></div></form></div>
          ${m ? `<div class="panel" style="margin-top:16px"><h2>Tu ficha en el equipo</h2><div class="kv" style="grid-template-columns:1fr 1fr"><div><small>Cargo</small><b>${esc(m.role_title || '—')}</b></div><div><small>WhatsApp de pedidos</small><b>${m.whatsapp ? '+' + esc(m.whatsapp) : '—'}</b></div></div>
            <p class="pfhint" style="text-align:left">${can('team', 'write') ? 'El cargo y el WhatsApp se cambian en <a href="#/equipo" style="text-decoration:underline">Equipo y permisos</a>.' : 'El cargo y el WhatsApp los cambia la propietaria en «Equipo y permisos».'}</p></div>` : ''}
          <div class="panel" style="margin-top:16px"><h2>Tu intro de bienvenida</h2><p class="pfhint" style="text-align:left;margin:0 0 12px">Al entrar al CRM te recibe una intro hecha para ti, con fotos reales de ${a.member === 'jose' ? 'España' : a.member === 'miguel' ? 'Venezuela' : 'España y Venezuela'}. Se ve una vez por sesión.</p>
            <div class="acts" style="align-items:center"><button class="btn sm" type="button" data-act="introplay">Ver mi intro</button><label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" id="introOn"${VT.Intro && VT.Intro.isOn() ? ' checked' : ''}> Mostrarla al entrar</label></div></div>
          ${demo ? '' : `<div class="panel" style="margin-top:16px"><h2>Contraseña</h2>
            <form data-form="mypass" novalidate><div class="fg">
              <label class="fld">Contraseña nueva <i>(mínimo 8)</i><input type="password" name="password" autocomplete="new-password" minlength="8"></label>
              <label class="fld">Repítela<input type="password" name="password2" autocomplete="new-password" minlength="8"></label>
            </div><p class="err" role="alert"></p><div class="acts"><button class="btn line" type="submit">Cambiar contraseña</button></div></form></div>`}
        </div>
      </div>`;
  };

  /* ════════════ Auditoría ════════════ */
  V.auditoria = async function () {
    await D.need('audit_log', 'profiles');
    const f = ui.filters.audit || {}, tables = [...new Set(T('audit_log').map(a => a.table_name))].sort();
    const rows = T('audit_log').filter(a => (!f.table || a.table_name === f.table) && (!f.action || a.action === f.action) && VT.hit(VT.norm(ui.q), a.record_id, a.table_name));
    const who = id => { const p = byId('profiles', id); return p ? p.email : id ? 'usuario ' + String(id).slice(0, 8) : 'sistema'; };
    const tools = `<select class="f" data-filter="audit:table"><option value="">Tabla: todas</option>${VT.optHtml(tables.map(t => [t, t]), f.table)}</select><select class="f" data-filter="audit:action"><option value="">Acción: todas</option>${VT.optHtml([['insert', 'Alta'], ['update', 'Cambio'], ['delete', 'Borrado'], ['export', 'Exportación'], ['anonymize', 'Anonimización']], f.action)}</select>`;
    return head('Auditoría', 'Registro inmutable de altas, cambios, borrados y exportaciones', tools) + VT.tableHtml({ id: 'audit', rows: rows.map((a, i) => Object.assign({ id: a.id || i }, a)), sort: ui.sort.audit || { k: 'changed_at', dir: 'desc' }, page: ui.page.audit, open: r => 'audit:' + r.id, empty: 'Sin registros.',
      cols: [{ k: 'changed_at', l: 'Fecha', f: r => fmtDT(r.changed_at) }, { k: 'actor_id', l: 'Quién', f: r => esc(who(r.actor_id)) }, { k: 'action', l: 'Acción', f: r => esc({ insert: 'Alta', update: 'Cambio', delete: 'Borrado', export: 'Exportación', anonymize: 'Anonimización' }[r.action] || r.action) },
        { k: 'table_name', l: 'Tabla' }, { k: 'record_id', l: 'Registro', f: r => esc(String(r.record_id || '—').slice(0, 13)) }, { k: 'fields', l: 'Campos', f: r => esc(Object.keys(r.new_data || r.old_data || {}).slice(0, 6).join(', ')), wrap: true }] });
  };
  VT.openAudit = id => { const a = T('audit_log').find(x => String(x.id) === String(id)); if (!a) return; VT.Modal.open(`<h2>${esc(a.table_name)} · ${esc(a.action)}</h2><div class="sub">${fmtDT(a.changed_at)} · ${esc(String(a.record_id || ''))}</div><div class="grid2" style="margin-top:0"><div><h3>Antes</h3><div class="diff">${esc(JSON.stringify(a.old_data, null, 2) || '—')}</div></div><div><h3>Después</h3><div class="diff">${esc(JSON.stringify(a.new_data, null, 2) || '—')}</div></div></div>`, { wide: true }); };

  /* ════════════ Ajustes ════════════ */
  V.ajustes = async function () {
    await D.need('business_settings', 'team_members');
    const w = can('settings', 'write'), r = D.setting('routing') || {}, inv = D.setting('inventory') || {}, co = D.setting('company') || {}, li = D.setting('lists') || {};
    const ms = VT.optHtml(memOpts().map(([k, n]) => [k, n.split(' · ')[0]]));
    const sel = (name, val) => `<select name="${name}"${w ? '' : ' disabled'}>${VT.optHtml(memOpts().map(([k, n]) => [k, n.split(' · ')[0]]), val)}</select>`;
    const host = (window.VT_CONFIG || {}).SUPABASE_URL ? String(window.VT_CONFIG.SUPABASE_URL).replace(/^https?:\/\//, '') : '';
    return head('Ajustes', 'Empresa, reglas de reparto, inventario, listas y copias de seguridad', '') + `<div class="grid2" style="margin-top:0">
      <div class="panel"><h2>Reparto automático</h2><p style="color:var(--muted);margin-bottom:12px">Se aplica a pedidos y solicitudes de la web y del CRM. Cambiarlo no reasigna lo que ya existe.</p><form data-form="routing" class="fg" novalidate>
        <label class="fld">España → Venezuela · si pide una mujer${sel('esve_f', (r['es-ve'] || {}).mujer)}</label><label class="fld">España → Venezuela · si pide un hombre${sel('esve_m', (r['es-ve'] || {}).hombre)}</label>
        <label class="fld">Si no se sabe el tratamiento${sel('esve_x', (r['es-ve'] || {})['sin-indicar'])}</label><label class="fld">Venezuela → España · todo${sel('vees', r['ve-es'])}</label>
        ${w ? '<div class="full"><button class="btn" type="submit">Guardar reglas</button></div>' : ''}</form></div>
      <div class="panel"><h2>Inventario</h2><form data-form="inventory" novalidate><label class="chk"><input type="checkbox" name="auto"${inv.auto_stock ? ' checked' : ''}${w ? '' : ' disabled'}><span>Mover el stock solo: reservar al pasar a «Preparando», descontar al «Enviado» y liberar al cancelar</span></label>
        ${w ? '<div class="acts"><button class="btn sm" type="submit">Guardar</button></div>' : ''}</form><p class="empty" style="text-align:left;padding:10px 0 0">Déjalo desactivado hasta tener el stock inicial cargado: si no, verás cantidades negativas.</p></div>
      <div class="panel"><h2>Empresa</h2><form data-form="company" class="fg" novalidate><label class="fld">Nombre<input name="name" value="${esc(co.name || '')}"${w ? '' : ' readonly'}></label><label class="fld">Lema<input name="tagline" value="${esc(co.tagline || '')}"${w ? '' : ' readonly'}></label>
        <label class="fld">Correo corporativo<input name="email" value="${esc(co.email || '')}"${w ? '' : ' readonly'}></label><label class="fld">Monedas<input name="currencies" value="${esc((co.currencies || []).join(', '))}"${w ? '' : ' readonly'}></label>
        ${w ? '<div class="full"><button class="btn sm" type="submit">Guardar</button></div>' : ''}</form></div>
      <div class="panel"><h2>Listas</h2><form data-form="lists" class="fg" novalidate>${['channels', 'payment_methods', 'expense_categories', 'customer_tags'].map(k => `<label class="fld full">${esc({ channels: 'Canales', payment_methods: 'Formas de pago', expense_categories: 'Categorías de gasto', customer_tags: 'Etiquetas de cliente' }[k])}<input name="${k}" value="${esc((li[k] || []).join(', '))}"${w ? '' : ' readonly'}></label>`).join('')}
        ${w ? '<div class="full"><button class="btn sm" type="submit">Guardar</button></div>' : ''}</form></div>
      <div class="panel"><h2>Copias de seguridad</h2><p style="color:var(--muted);margin-bottom:12px">${D.mode === 'cloud' ? 'Los datos viven en Supabase (' + esc(host) + '). Activa allí las copias automáticas y descarga de vez en cuando una copia propia.' : 'Modo demostración: nada se guarda.'}</p>
        <div class="acts" style="margin-top:0"><button class="btn" type="button" data-act="backup">Descargar copia (JSON)</button></div><p class="empty" style="text-align:left;padding:10px 0 0">La copia incluye solo lo que tu rol puede ver y queda registrada en Auditoría.</p></div>
      <div class="panel"><h2>Protección de datos</h2><p style="color:var(--muted)">Guardas datos personales de clientes y destinatarios. Usa solo los necesarios, registra el consentimiento en cada ficha y, si alguien pide borrar sus datos, usa «Anonimizar» en su ficha: se conservan los importes para la contabilidad y se borran los datos personales, también del historial. Revisa con tu asesoría el aviso de privacidad y los plazos de conservación.</p></div>
    </div>`;
  };

  /* ════════════ Búsqueda global ════════════ */
  V.buscar = async function () {
    const q = VT.norm(ui.q); if (!q) return head('Buscar', '', '') + '<div class="panel empty">Escribe en el buscador de arriba.</div>';
    const kinds = ['orders', 'customers', 'quotes', 'leads', 'suppliers', 'lots', 'products', 'incidents'].filter(k => can(ENT[k].module, 'read'));
    await D.need(kinds.map(k => ENT[k].table));
    const groups = kinds.map(k => { const e = ENT[k], rows = live(T(e.table)).filter(r => VT.hit(q, ...(e.search ? e.search(r) : [e.label(r)]))).slice(0, 8); return rows.length ? `<div class="panel" style="margin-bottom:12px"><h2>${esc(e.title)} <span class="pill">${rows.length}</span></h2><div class="list">${rows.map(r => `<div class="row" data-open="${k}:${esc(r.id)}"><div class="l"><b>${esc(e.label(r))}</b></div><span class="pill">Abrir</span></div>`).join('')}</div></div>` : ''; }).join('');
    return head('Resultados', 'Buscando «' + esc(ui.q) + '»', '') + (groups || '<div class="panel empty">Sin resultados.</div>');
  };

  /* ════════════ Fichas con pestañas ════════════ */
  const TABS = {
    orders: [['ficha', 'Resumen'], ['lineas', 'Artículos'], ['envio', 'Envío'], ['cobros', 'Cobros'], ['actividad', 'Actividad'], ['docs', 'Documentos'], ['hist', 'Historial']],
    customers: [['ficha', 'Ficha'], ['dest', 'Destinatarios'], ['pedidos', 'Pedidos'], ['actividad', 'Actividad'], ['docs', 'Documentos'], ['priv', 'Privacidad'], ['hist', 'Historial']],
    quotes: [['ficha', 'Ficha'], ['lineas', 'Líneas y margen'], ['actividad', 'Actividad'], ['docs', 'Documentos'], ['hist', 'Historial']],
    leads: [['ficha', 'Ficha'], ['actividad', 'Actividad'], ['docs', 'Documentos'], ['hist', 'Historial']],
    suppliers: [['ficha', 'Ficha'], ['actividad', 'Actividad'], ['docs', 'Documentos'], ['hist', 'Historial']],
    lots: [['ficha', 'Ficha'], ['comp', 'Composición'], ['hist', 'Historial']],
    purchases: [['ficha', 'Ficha'], ['lineas', 'Líneas y recepción'], ['docs', 'Documentos'], ['hist', 'Historial']],
    carriers: [['ficha', 'Ficha'], ['tarifas', 'Tarifas'], ['hist', 'Historial']],
    incidents: [['ficha', 'Ficha'], ['docs', 'Documentos'], ['hist', 'Historial']],
    expenses: [['ficha', 'Ficha'], ['docs', 'Documentos'], ['hist', 'Historial']]
  };
  const DOCKEY = { orders: ['order_id', 'pedidos'], customers: ['customer_id', 'clientes'], quotes: ['quote_id', 'presupuestos'], leads: ['lead_id', 'colaboraciones'], suppliers: ['supplier_id', 'proveedores'], purchases: ['purchase_order_id', 'compras'], incidents: ['incident_id', 'incidencias'], expenses: ['expense_id', 'gastos'] };
  const ACTKEY = { orders: 'order_id', customers: 'customer_id', quotes: 'quote_id', leads: 'lead_id', suppliers: 'supplier_id' };

  VT.openRecord = async function (kind, id, keepTab, replace) {
    if (kind === 'inbox') return VT.openInbox(id);
    if (kind === 'audit') return VT.openAudit(id);
    const e = ENT[kind]; if (!e) return;
    await D.need(VT.NEEDS[kind] || [e.table]);
    const r = byId(e.table, id); if (!r) { VT.toast('No se encuentra el registro o no tienes acceso.'); return; }
    if (!keepTab) ui.tab['rec-' + kind] = null;
    const tabs = TABS[kind] || [['ficha', 'Ficha'], ['hist', 'Historial']];
    const { cur, html } = tabBar('rec-' + kind, tabs);
    let body = '';
    try { body = await section(kind, r, cur); } catch (x) { body = `<div class="warnbox">${esc(D.friendly(x))}</div>`; }
    const sub = kind === 'orders' ? `${pill('orderStatus', r.status)} ${pill('payStatus', r.payment_status)} ${memHtml(r.assigned_member)} · ${esc(lab('dirs', r.direction))} · ${fmtDT(r.created_at)}`
      : kind === 'quotes' ? `${pill('quoteStatus', r.status)} ${memHtml(r.assigned_member)} · ${esc(lab('quoteType', r.request_type))}`
      : kind === 'leads' ? `${pill('collabStatus', r.status)} ${memHtml(r.assigned_member)} · ${esc(r.reference || '')}`
      : kind === 'customers' ? `${memHtml(r.assigned_member)} · ${esc(lab('custType', r.customer_type))} · ${(r.tags || []).map(t => '<span class="pill">' + esc(t) + '</span>').join(' ')}` : '';
    const b = VT.Modal.open(`<h2>${esc(e.label(r))}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}${tabs.length > 1 ? html : ''}<div data-rec="${kind}:${esc(r.id)}">${body}</div>`, { wide: tabs.length > 2, nofocus: true, replace });
    if (VT.afterRecord) VT.afterRecord(kind, r, cur, b);
  };
  VT.refreshRecord = () => { const el = VT.$('#box [data-rec]'); if (!el) return Promise.resolve(); const [k, id] = el.dataset.rec.split(':'); return VT.openRecord(k, id, true, true); };

  async function section(kind, r, cur) {
    const e = ENT[kind];
    if (cur === 'hist') {
      if (!can('audit', 'read') && !['owner', 'admin'].includes((D.access || {}).role)) return '<p class="empty">El historial completo lo ve dirección y finanzas.</p>';
      await D.need('audit_log', 'profiles');
      const rows = T('audit_log').filter(a => a.table_name === e.table && String(a.record_id) === String(r.id));
      return rows.length ? `<div class="tl">${rows.map(a => `<div class="ev"><b>${esc({ insert: 'Alta', update: 'Cambio', delete: 'Borrado', anonymize: 'Anonimizado' }[a.action] || a.action)}</b> · ${esc(Object.keys(a.new_data || {}).filter(k => k !== 'updated_at').slice(0, 8).join(', '))}<small>${fmtDT(a.changed_at)} · ${esc((byId('profiles', a.actor_id) || {}).email || 'sistema')}</small></div>`).join('')}</div>` : '<p class="empty">Sin cambios registrados.</p>';
    }
    if (cur === 'actividad') {
      await D.need('activities', 'profiles');
      const key = ACTKEY[kind], rows = T('activities').filter(a => String(a[key]) === String(r.id));
      return (can(e.module, 'write') || true ? `<form data-form="activity" data-key="${key}" data-id="${esc(r.id)}" class="fg" novalidate><label class="fld">Tipo<select name="activity_type">${VT.optHtml(L.activity.filter(x => !['status_change', 'system'].includes(x[0])), 'note')}</select></label><label class="fld">Asunto<input name="subject" maxlength="140" required></label><label class="fld full">Detalle<textarea name="body" maxlength="2000"></textarea></label><div class="full"><button class="btn sm" type="submit">Añadir</button></div></form>` : '') +
        `<div class="sec"><div class="tl">${rows.map(a => `<div class="ev"><b>${esc(lab('activity', a.activity_type))}</b> · ${esc(a.subject || '')}${a.body ? '<br>' + esc(a.body) : ''}<small>${fmtDT(a.created_at)} · ${esc((byId('profiles', a.created_by) || {}).email || (a.created_by === (D.user || {}).id ? 'tú' : 'sistema'))}</small></div>`).join('') || '<p class="empty">Sin actividad todavía.</p>'}</div></div>`;
    }
    if (cur === 'docs') {
      await D.need('documents');
      const [key, folder] = DOCKEY[kind], rows = T('documents').filter(d => String(d[key]) === String(r.id) && !d.deleted_at);
      return (D.mode === 'cloud' ? `<form data-form="upload" data-kind="${kind}" data-key="${key}" data-folder="${folder}" data-id="${esc(r.id)}" class="fg" novalidate><label class="fld">Título<input name="title" maxlength="120" required placeholder="Factura, albarán, prueba de entrega…"></label><label class="fld">Archivo (PDF o imagen, máx. 10 MB)<input type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" required></label><div class="full"><button class="btn sm" type="submit">Subir</button></div></form>` : '<div class="infobox">En modo demostración no se suben archivos. Con Supabase conectado se guardan en un almacenamiento privado.</div>') +
        `<div class="sec"><div class="list">${rows.map(d => `<div class="row"><div class="l"><b>${esc(d.title)}</b><small>${fmtDT(d.created_at)} · ${num(d.size_bytes / 1024)} KB</small></div><div class="tools"><button class="btn sm line" type="button" data-act="opendoc" data-path="${esc(d.storage_path)}">Abrir</button>${(d.uploaded_by === (D.user || {}).id || ['owner', 'admin'].includes((D.access || {}).role)) ? `<button class="btn sm line" type="button" data-act="deldoc" data-id="${esc(d.id)}">Quitar</button>` : ''}</div></div>`).join('') || '<p class="empty">Sin documentos.</p>'}</div></div>`;
    }
    if (kind === 'orders') return orderSection(r, cur);
    if (kind === 'customers') return customerSection(r, cur);
    if (kind === 'quotes' && cur === 'lineas') return quoteLines(r);
    if (kind === 'lots' && cur === 'comp') return lotComp(r);
    if (kind === 'purchases' && cur === 'lineas') return poLines(r);
    if (kind === 'carriers' && cur === 'tarifas') return carrierRates(r);
    let extra = '';
    if (kind === 'quotes') {
      const id = esc(r.id), w = can('quotes', 'write'), d = can('quotes', 'delete'), pend = r.status === 'por_validar';
      const conv = r.converted_order_id ? `<button class="btn sm" type="button" data-open="orders:${esc(r.converted_order_id)}">Abrir el pedido creado</button>` : pend ? '' : (r.status === 'accepted' && can('orders', 'write') ? '<button class="btn sm" type="button" data-act="convert" data-id="' + id + '">Convertir en pedido</button>' : '<small style="color:var(--muted)">Para convertirlo en pedido, márcalo como «Aceptado».</small>');
      const rej = w && !pend && !r.deleted_at && !['rejected', 'converted'].includes(r.status) ? `<button class="btn sm line" type="button" data-act="qreject" data-id="${id}">Rechazar</button>` : '';
      const del = d && !pend && !r.deleted_at && r.status !== 'converted' ? `<button class="btn sm bad" type="button" data-act="qdelete" data-id="${id}">Borrar</button>` : '';
      extra = (r.deleted_at ? `<div class="warnbox"><b>Presupuesto borrado</b> el ${fmtDT(r.deleted_at)}. No aparece en las listas.${d ? ` <button class="btn sm line" type="button" data-act="qrestore" data-id="${id}">Recuperar</button>` : ''}</div>` : '') +
        (pend && !r.deleted_at ? VT.quoteReviewHtml(r) : '') + VT.termsHtml('quotes', r) +
        `<div class="quick">${conv}<button class="btn sm line" type="button" data-act="waquote" data-id="${id}">WhatsApp</button><button class="btn sm line" type="button" data-act="newtask" data-ref="related_quote_id" data-id="${id}">+ Tarea</button>${rej}${del}</div>`;
    }
    if (kind === 'leads') extra = `<div class="quick"><button class="btn sm line" type="button" data-act="walead" data-id="${esc(r.id)}">WhatsApp</button>${['approved', 'active'].includes(r.status) && !r.supplier_id && can('partners', 'write') ? `<button class="btn sm" type="button" data-act="lead2sup" data-id="${esc(r.id)}">Crear proveedor con estos datos</button>` : ''}${r.supplier_id ? `<button class="btn sm line" type="button" data-open="suppliers:${esc(r.supplier_id)}">Ver proveedor</button>` : ''}</div>` +
      (r.status === 'approved' || r.status === 'active' ? '' : '<div class="infobox">Recibir el formulario no es un acuerdo. Marca «Aprobada» cuando las condiciones estén aceptadas por escrito.</div>');
    if (kind === 'lots' && !r.price_confirmed) extra = '<div class="warnbox">Precio pendiente: la web no lo muestra hasta que lo confirmes.</div>';
    if (kind === 'rates' || kind === 'carriers') extra = '';
    return extra + VT.entityForm(kind, r);
  }

  /* ── Pedido ── */
  async function orderSection(o, cur) {
    await D.need('order_items', 'lots', 'products', 'customers');
    if (cur === 'ficha') {
      const dup = live(T('orders')).filter(x => x.id !== o.id && o.recipient_phone && VT.digits(x.recipient_phone) === VT.digits(o.recipient_phone) && Math.abs(new Date(x.created_at) - new Date(o.created_at)) < 3 * 864e5);
      const quick = `<div class="quick"><button class="btn sm" type="button" data-act="waorder" data-id="${esc(o.id)}">WhatsApp</button><button class="btn sm line" type="button" data-act="print" data-id="${esc(o.id)}">Albarán / imprimir</button>
        ${can('incidents', 'write') ? `<button class="btn sm line" type="button" data-act="newinc" data-id="${esc(o.id)}">+ Incidencia</button>` : ''}${can('tasks', 'write') ? `<button class="btn sm line" type="button" data-act="newtask" data-ref="related_order_id" data-id="${esc(o.id)}">+ Tarea</button>` : ''}
        ${can('inventory', 'write') ? `<button class="btn sm line" type="button" data-act="stock" data-fn="vt_stock_reserve" data-id="${esc(o.id)}">Reservar stock</button><button class="btn sm line" type="button" data-act="stock" data-fn="vt_stock_consume" data-id="${esc(o.id)}">Registrar salida</button><button class="btn sm line" type="button" data-act="stock" data-fn="vt_stock_release" data-id="${esc(o.id)}">Liberar reserva</button>` : ''}</div>`;
      const kv = `<div class="kv"><div><small>Peso neto / embalado</small><b>${kg(o.kg_net)} / ${kg(o.kg_gross)}</b></div><div><small>Kg a cobrar</small><b>${kg(o.kg_billable)}</b></div><div><small>Transportista</small><b>${esc(o.carrier_name || '—')}</b></div><div><small>Total</small><b>${o.price_confirmed ? money(o.total, o.currency) : 'Pendiente'}</b></div></div>`;
      return (dup.length ? `<div class="warnbox">Posible duplicado: ${dup.map(x => `<a data-open="orders:${esc(x.id)}" style="text-decoration:underline">${esc(x.number)}</a>`).join(', ')} tiene el mismo teléfono de destinatario en días cercanos.</div>` : '') +
        (o.customer_message ? `<div class="infobox"><b>Tarjeta:</b> ${esc(o.customer_message)}</div>` : '') + VT.termsHtml('orders', o) + quick + kv + VT.entityForm('orders', o);
    }
    if (cur === 'lineas') {
      const items = T('order_items').filter(i => i.order_id === o.id), w = can('orders', 'write');
      const opts = [['', 'Añadir pack o producto…']].concat(live(T('lots')).filter(l => l.status !== 'archived').map(l => ['lot:' + l.id, 'Pack · ' + l.code + ' · ' + l.name]), live(T('products')).filter(p => p.active).map(p => ['prod:' + p.id, 'Producto · ' + p.code + ' · ' + p.name]));
      const net = sum(items, i => i.qty * (i.unit_net_weight_g || 0)) / 1000, gross = sum(items, i => i.qty * (i.unit_packed_weight_g || 0)) / 1000, sub = sum(items, 'line_total');
      return `<div class="tablewrap"><table class="lines"><thead><tr><th>Artículo</th><th class="num">Cantidad</th><th class="num">Precio unidad</th><th class="num">Total</th><th class="num">Peso neto</th><th></th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.lot_name || i.code)}<br><small style="color:var(--muted)">${esc(i.code || '')}</small></td>
        <td class="num qty">${w ? `<input type="number" min="1" step="1" value="${esc(i.qty)}" data-line="order_items:${esc(i.id)}:qty">` : esc(i.qty)}</td><td class="num">${w ? `<input type="number" min="0" step="0.01" value="${esc(i.unit_price)}" data-line="order_items:${esc(i.id)}:unit_price">` : money(i.unit_price)}</td>
        <td class="num">${money(i.line_total, o.currency)}</td><td class="num">${kg(i.qty * (i.unit_net_weight_g || 0) / 1000)}</td><td>${w ? `<button class="btn sm line" type="button" data-act="delline" data-t="order_items" data-id="${esc(i.id)}" aria-label="Quitar">×</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sin artículos.</td></tr>'}</tbody></table></div>
        ${w ? `<div class="acts"><select class="f" id="addLine" style="max-width:420px">${VT.optHtml(opts)}</select><input class="f" id="addQty" type="number" min="1" value="1" style="width:80px" aria-label="Cantidad"><button class="btn sm" type="button" data-act="addline" data-id="${esc(o.id)}">Añadir</button>
          <button class="btn sm line sp" type="button" data-act="recalc" data-id="${esc(o.id)}">Recalcular totales y pesos</button></div>` : ''}
        <div class="kv"><div><small>Peso neto</small><b>${kg(net)}</b></div><div><small>Peso embalado</small><b>${kg(gross)}</b></div><div><small>Suma de líneas</small><b>${money(sub, o.currency)}</b></div><div><small>Total del pedido</small><b>${money(o.total, o.currency)}</b></div></div>
        <p class="empty" style="text-align:left;padding:6px 0">Los precios en 0 significan «pendiente». Marca «Precio final confirmado» en el resumen cuando el cliente lo acepte.</p>`;
    }
    if (cur === 'envio') {
      await D.need('shipments', 'carriers', 'carrier_rates');
      const s = T('shipments').find(x => x.order_id === o.id), canL = can('logistics', 'write');
      const kgReal = ui.shipKg && ui.shipKg.id === o.id ? ui.shipKg.kg : (o.kg_gross || o.kg_net || 1), vol = ui.shipKg && ui.shipKg.id === o.id ? ui.shipKg.vol : 0;
      const rows = can('logistics', 'read') ? await quoteRows(kgReal, vol, o.direction === 've-es' ? 've-es' : o.direction === 'domestic' ? 'domestic' : 'es-ve') : [];
      const cur2 = s ? `<div class="panel" style="margin-bottom:14px"><h2>Envío asignado ${pill('ship', s.status)}</h2><div class="kv"><div><small>Transportista</small><b>${esc((byId('carriers', s.carrier_id) || {}).name || (s.rate_snapshot || {}).carrier_name || '—')}</b></div><div><small>Coste congelado</small><b>${money(s.cost, s.currency)}</b></div><div><small>Kg a cobrar / cajas</small><b>${num(s.kg_billable, 2)} / ${s.boxes}</b></div><div><small>Ahorro vs. más caro</small><b>${money(s.savings, s.currency)}</b></div></div>
        <p class="empty" style="text-align:left;padding:4px 0 10px">Tarifa aplicada el ${fmtDT((s.rate_snapshot || {}).calculated_at || s.created_at)} · ${s.rate_snapshot ? pill('rate', s.rate_snapshot.rate_status) : ''} Si la tarifa cambia después, este coste no cambia.</p>
        ${canL ? `<form data-form="shipment" data-id="${esc(s.id)}" class="fg three" novalidate><label class="fld">Nº de seguimiento<input name="tracking_number" value="${esc(s.tracking_number || '')}"></label><label class="fld">Estado del envío<select name="status">${VT.optHtml(L.ship, s.status)}</select></label><label class="fld">Entrega estimada<input type="date" name="estimated_delivery" value="${esc((s.estimated_delivery || '').slice(0, 10))}"></label><div class="full"><button class="btn sm" type="submit">Guardar envío</button></div></form>` : ''}</div>` : '<div class="infobox">Este pedido aún no tiene transporte asignado.</div>';
      return cur2 + (can('logistics', 'read') ? `<div class="panel"><h2>Comparar transportistas</h2><form data-form="shipcmp" data-id="${esc(o.id)}" class="fg three" novalidate><label class="fld">Peso real (kg)<input type="number" name="kg" min="0" step="0.1" value="${esc(kgReal)}"></label><label class="fld">Volumen total (cm³)<input type="number" name="vol" min="0" step="1" value="${esc(vol)}"></label><div style="align-self:end"><button class="btn sm" type="submit">Recalcular</button></div></form><div style="margin-top:12px">${VT.quoteTable(rows, canL ? o.id : null)}</div></div>` : '');
    }
    if (cur === 'cobros') {
      if (!can('payments', 'read')) return '<p class="empty">Tu rol no tiene acceso a los cobros.</p>';
      await D.need('payments', 'refunds');
      const P = T('payments').filter(p => p.order_id === o.id), R = T('refunds').filter(p => p.order_id === o.id), paid = sum(P.filter(p => p.status === 'completed'), 'amount'), ref = sum(R.filter(p => p.status === 'completado'), 'amount');
      return `<div class="kv"><div><small>Total</small><b>${o.price_confirmed ? money(o.total, o.currency) : 'Pendiente'}</b></div><div><small>Cobrado</small><b>${money(paid, o.currency)}</b></div><div><small>Devuelto</small><b>${money(ref, o.currency)}</b></div><div><small>Pendiente</small><b>${o.price_confirmed ? money(Math.max(0, o.total - paid + ref), o.currency) : '—'}</b></div></div>
        ${can('payments', 'write') ? `<div class="acts"><button class="btn sm" type="button" data-act="newpay" data-id="${esc(o.id)}">+ Registrar cobro</button><button class="btn sm line" type="button" data-act="newrefund" data-id="${esc(o.id)}">+ Devolución</button></div>` : ''}
        <div class="sec"><h3>Cobros</h3>${VT.tableHtml({ id: 'opay', rows: P, sort: { k: 'paid_at', dir: 'desc' }, open: r => 'payments:' + r.id, cols: ENT.payments.cols.filter(c => c.k !== 'order_id'), empty: 'Sin cobros.' })}</div>
        ${R.length ? `<div class="sec"><h3>Devoluciones</h3>${VT.tableHtml({ id: 'oref', rows: R, sort: { k: 'created_at', dir: 'desc' }, open: r => 'refunds:' + r.id, cols: [{ k: 'created_at', l: 'Fecha', f: r => fmtD(r.refunded_at || r.created_at) }, { k: 'amount', l: 'Importe', num: true, f: r => money(r.amount, r.currency) }, { k: 'reason', l: 'Motivo', wrap: true }, { k: 'status', l: 'Estado', f: r => pill('refund', r.status) }] })}</div>` : ''}`;
    }
    return '';
  }

  /* ── Cliente ── */
  async function customerSection(c, cur) {
    if (cur === 'ficha') { const st = VT.custStats(c); return `<div class="quick">${VT.waLink(c.phone) ? `<button class="btn sm" type="button" data-act="wacust" data-id="${esc(c.id)}">WhatsApp</button>` : ''}${VT.telLink(c.phone) ? `<a class="btn sm line" href="${esc(VT.telLink(c.phone))}">Llamar</a>` : ''}${c.email ? `<a class="btn sm line" href="mailto:${esc(c.email)}">Correo</a>` : ''}${can('orders', 'write') ? `<button class="btn sm line" type="button" data-act="neworderfor" data-id="${esc(c.id)}">+ Pedido</button>` : ''}${can('tasks', 'write') ? `<button class="btn sm line" type="button" data-act="newtask" data-ref="related_customer_id" data-id="${esc(c.id)}">+ Tarea</button>` : ''}</div>
      <div class="kv"><div><small>Pedidos</small><b>${st.n}</b></div><div><small>Gastado</small><b>${money(st.spent)}</b></div><div><small>Último pedido</small><b>${fmtD(st.last)}</b></div><div><small>Frecuencia</small><b>${st.n > 1 ? 'Recurrente' : st.n === 1 ? 'Primer pedido' : 'Sin pedidos'}</b></div></div>` + VT.entityForm('customers', c); }
    if (cur === 'dest') { await D.need('customer_addresses'); const A = live(T('customer_addresses')).filter(a => a.customer_id === c.id);
      return (can('customers', 'write') ? `<div class="acts" style="margin-top:0"><button class="btn sm" type="button" data-act="newaddr" data-id="${esc(c.id)}">+ Destinatario</button></div>` : '') + `<div class="list">${A.map(a => `<div class="row" data-open="addresses:${esc(a.id)}"><div class="l"><b>${esc(a.recipient_name || a.label || '—')}${a.relationship ? ' · ' + esc(a.relationship) : ''}${a.is_default ? ' <span class="pill gold">Principal</span>' : ''}</b><small>${esc([a.address_line, a.city, a.state, a.country].filter(Boolean).join(', '))} · ${esc(a.phone || '')}</small></div><span class="pill">Editar</span></div>`).join('') || '<p class="empty">Sin destinatarios guardados.</p>'}</div>`; }
    if (cur === 'pedidos') { await D.need('quotes'); const O = live(T('orders')).filter(o => o.customer_id === c.id), Q = live(T('quotes')).filter(q => q.customer_id === c.id);
      return `<h3 style="margin-bottom:8px">Pedidos</h3>` + VT.tableHtml({ id: 'cord', rows: O, sort: { k: 'created_at', dir: 'desc' }, open: r => 'orders:' + r.id, cols: ENT.orders.cols.filter(x => !['client_name', 'items_text'].includes(x.k)), empty: 'Sin pedidos.' }) +
        `<h3 style="margin:16px 0 8px">Presupuestos</h3>` + VT.tableHtml({ id: 'cquo', rows: Q, sort: { k: 'created_at', dir: 'desc' }, open: r => 'quotes:' + r.id, cols: ENT.quotes.cols.filter(x => x.k !== 'contact_name'), empty: 'Sin presupuestos.' }); }
    if (cur === 'priv') { const admin = ['owner', 'admin'].includes((D.access || {}).role);
      return `<div class="kv" style="grid-template-columns:1fr 1fr 1fr"><div><small>Privacidad aceptada</small><b>${c.privacy_consent_at ? fmtDT(c.privacy_consent_at) : 'Sin registrar'}</b></div><div><small>Cómo</small><b>${esc(c.consent_source || '—')}</b></div><div><small>Comunicaciones comerciales</small><b>${c.marketing_consent ? 'Sí' : 'No'}</b></div></div>
        <div class="acts"><button class="btn sm line" type="button" data-act="exportcust" data-id="${esc(c.id)}">Descargar sus datos (derecho de acceso)</button>${admin ? `<button class="btn sm bad" type="button" data-act="anonymize" data-id="${esc(c.id)}">Anonimizar (supresión)</button>` : ''}</div>
        <p class="empty" style="text-align:left;padding:10px 0">Anonimizar borra nombre, teléfonos, direcciones y mensajes de este cliente y de sus pedidos, también del historial de auditoría. Los importes se conservan para la contabilidad. No se puede deshacer.</p>`; }
    return '';
  }

  /* ── Condiciones del pedido aceptadas en la web (firma) ── */
  VT.termsHtml = function (kind, r) {
    const mail = kind === 'orders' ? r.client_email : r.contact_email, who = r.terms_signature || (kind === 'orders' ? r.client_name : r.contact_name);
    if (r.terms_accepted_at) return `<div class="infobox vt-terms"><b>Condiciones aceptadas</b> · versión ${esc(r.terms_version || '—')} · ${fmtDT(r.terms_accepted_at)} · firma: ${esc(plain(who) || '—')}${mail ? ' · ' + esc(mail) : ''}
      <button class="btn sm line" type="button" data-act="termspdf" data-kind="${kind}" data-id="${esc(r.id)}">PDF firmado</button></div>`;
    return r.source === 'web' && (kind === 'orders' || r.request_type === 'custom_basket') ? '<div class="infobox">Sin condiciones aceptadas: llegó antes de que la web las pidiera.</div>' : '';
  };
  /* ── Presupuesto de la web «Por validar»: señales para comprobar que es auténtico ── */
  const plain = x => String(x || '').replace(/ · ejemplo$/, '').trim();
  const fold = x => VT.norm(plain(x));
  function nameSignal(n) {
    const x = fold(n), letters = x.replace(/[^a-zñ]/g, '');
    if (!letters.length) return ['bad', 'Sin nombre'];
    const shown = `«${esc(plain(n))}»`;
    if (/\d/.test(x) || letters.length < 2 || !/[aeiouy]/.test(letters) || /(.)\1{3,}/.test(letters) || /[bcdfghjklmnñpqrstvwxz]{5,}/.test(letters) ||
      ['qwer', 'wert', 'asdf', 'sdfg', 'dfgh', 'fghj', 'ghjk', 'hjkl', 'zxcv', 'xcvb', 'cvbn', 'vbnm', 'qwerty'].some(k => letters.includes(k))) return ['bad', `El nombre ${shown} parece escrito al azar`];
    if (/\b(prueba|test|testing|demo|asd|xxx)\b/.test(x)) return ['warn', `El nombre ${shown} parece una prueba`];
    return ['ok', `Nombre: ${shown}`];
  }
  function phoneSignal(p) {
    const dg = String(p || '').replace(/\D/g, '');
    if (!dg) return ['warn', 'Sin teléfono: solo podrás comprobarlo con el WhatsApp que te envíe'];
    if (dg.length < 8) return ['bad', `El teléfono ${esc(p)} está incompleto`];
    if (/(\d)\1{6,}/.test(dg) || /(0123456|1234567|2345678|3456789|9876543)/.test(dg)) return ['bad', `El teléfono ${esc(p)} parece inventado`];
    return ['ok', `Teléfono: ${esc(p)}`];
  }
  VT.quoteSignals = function (q) {
    const out = [['info', `Comprueba que te ha llegado su WhatsApp con el enlace a esta ficha (o con la referencia <b>${esc(q.quote_number || '')}</b>). Es la mejor prueba de que es real.`]];
    out.push(nameSignal(q.contact_name), phoneSignal(q.contact_phone));
    if (q.request_type === 'custom_basket') {
      const it = Array.isArray(q.payload && q.payload.items) ? q.payload.items : [], u = it.reduce((a, i) => a + (Number(i.qty) || 0), 0);
      out.push(it.length ? ['ok', `Contenido: ${it.length} producto${it.length === 1 ? '' : 's'} (${u} unidad${u === 1 ? '' : 'es'})`] : ['warn', 'La cesta no trae productos']);
    } else {
      const det = [q.quantity > 1 ? q.quantity + ' cestas' : '', q.event_date_text, q.delivery_city].filter(Boolean);
      out.push(det.length ? ['ok', 'Datos del evento: ' + esc(det.join(' · '))] : ['warn', 'No indica número de cestas, fecha ni lugar']);
    }
    const t0 = new Date(q.created_at).getTime(), nm = fold(q.contact_name), dg = String(q.contact_phone || '').replace(/\D/g, '');
    const twins = live(T('quotes')).filter(x => x.id !== q.id && Math.abs(new Date(x.created_at).getTime() - t0) < 864e5 &&
      ((nm && fold(x.contact_name) === nm) || (dg.length >= 6 && String(x.contact_phone || '').replace(/\D/g, '') === dg)));
    if (twins.length) out.push(['warn', `Hay ${twins.length} solicitud${twins.length === 1 ? '' : 'es'} parecida${twins.length === 1 ? '' : 's'} en 24 horas: ${twins.map(x => esc(x.quote_number)).join(', ')}`]);
    const tm = q.created_by && T('team_members').find(m => m.profile_id && m.profile_id === q.created_by);
    if (tm) out.push(['warn', `Se envió con la sesión de ${esc(tm.full_name)} abierta en la web: puede ser una prueba del equipo`]);
    return out;
  };
  VT.quoteReviewHtml = function (q) {
    const id = esc(q.id), w = can('quotes', 'write'), d = can('quotes', 'delete');
    return `<div class="vq"><div class="vq-h"><b>Por validar</b><span>Llegó desde la web el ${fmtDT(q.created_at)}. Antes de darlo por bueno, comprueba que es auténtico.</span></div>
      <ul class="vq-l">${VT.quoteSignals(q).map(([t, x]) => `<li class="${t}">${x}</li>`).join('')}</ul>
      ${w || d ? `<div class="acts">${w ? `<button class="btn sm" type="button" data-act="qvalidate" data-id="${id}">Es auténtico: validar</button><button class="btn sm line" type="button" data-act="qreject" data-id="${id}">Rechazar</button>` : ''}${d ? `<button class="btn sm bad" type="button" data-act="qdelete" data-id="${id}">Borrar</button>` : ''}</div>` : ''}
      <p class="vq-p"><b>Validar</b> lo pasa a «Nuevo» y sigue el proceso normal. <b>Rechazar</b> lo cierra, por ejemplo si es real pero no se puede atender. <b>Borrar</b> lo quita de las listas: úsalo para pruebas y solicitudes falsas.</p></div>`;
  };

  /* ── Presupuesto: líneas, coste y margen ── */
  async function quoteLines(q) {
    await D.need('quote_items', 'lots', 'products', 'lot_items');
    const items = T('quote_items').filter(i => i.quote_id === q.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)), w = can('quotes', 'write');
    const sub = sum(items, i => i.quantity * (i.unit_price || 0)), cost = items.every(i => i.unit_cost != null) && items.length ? sum(items, i => i.quantity * i.unit_cost) : null;
    const opts = [['', 'Añadir pack, producto o concepto libre…'], ['free:', 'Concepto libre (personalización, embalaje…)']].concat(live(T('lots')).map(l => ['lot:' + l.id, 'Pack · ' + l.code + ' · ' + l.name]), live(T('products')).filter(p => p.active).map(p => ['prod:' + p.id, 'Producto · ' + p.code + ' · ' + p.name]));
    return `<div class="tablewrap"><table class="lines"><thead><tr><th>Concepto</th><th class="num">Cantidad</th><th class="num">Precio unidad</th><th class="num">Coste unidad</th><th class="num">Total</th><th></th></tr></thead><tbody>${items.map(i => `<tr>
      <td>${w ? `<input value="${esc(i.description)}" data-line="quote_items:${esc(i.id)}:description" maxlength="200">` : esc(i.description)}</td><td class="num qty">${w ? `<input type="number" min="0.001" step="any" value="${esc(i.quantity)}" data-line="quote_items:${esc(i.id)}:quantity">` : num(i.quantity, 3)}</td>
      <td class="num">${w ? `<input type="number" min="0" step="0.01" value="${esc(i.unit_price == null ? '' : i.unit_price)}" data-line="quote_items:${esc(i.id)}:unit_price" placeholder="—">` : money(i.unit_price)}</td>
      <td class="num">${w ? `<input type="number" min="0" step="0.01" value="${esc(i.unit_cost == null ? '' : i.unit_cost)}" data-line="quote_items:${esc(i.id)}:unit_cost" placeholder="—">` : money(i.unit_cost)}</td>
      <td class="num">${money(i.quantity * (i.unit_price || 0), q.currency)}</td><td>${w ? `<button class="btn sm line" type="button" data-act="delline" data-t="quote_items" data-id="${esc(i.id)}" aria-label="Quitar">×</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sin líneas.</td></tr>'}</tbody></table></div>
      ${w ? `<div class="acts"><select class="f" id="addLine" style="max-width:420px">${VT.optHtml(opts)}</select><input class="f" id="addQty" type="number" min="1" value="${esc(q.quantity || 1)}" style="width:90px" aria-label="Cantidad"><button class="btn sm" type="button" data-act="addqline" data-id="${esc(q.id)}">Añadir</button><button class="btn sm line sp" type="button" data-act="qtotals" data-id="${esc(q.id)}">Pasar totales al presupuesto</button></div>` : ''}
      <div class="kv"><div><small>Productos</small><b>${money(sub, q.currency)}</b></div><div><small>Coste</small><b>${cost == null ? 'Incompleto' : money(cost, q.currency)}</b></div><div><small>Margen</small><b>${cost == null ? '—' : money(sub - cost, q.currency) + (sub ? ' · ' + num((sub - cost) / sub * 100) + ' %' : '')}</b></div><div><small>Total del presupuesto</small><b>${money(q.total, q.currency)}</b></div></div>
      <p class="empty" style="text-align:left;padding:6px 0">El coste de un pack se calcula con los costes de sus productos; si falta alguno, el margen queda «Incompleto». Transporte e impuestos se añaden en la ficha.</p>`;
  }

  /* ── Pack: composición y peso objetivo ── */
  async function lotComp(l) {
    await D.need('lot_items', 'products');
    const items = T('lot_items').filter(i => i.lot_id === l.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)), w = can('catalog', 'write');
    const net = VT.lotWeight(l.id), tgt = Number(l.target_net_weight_g) || 0, cost = D.lotCost ? D.lotCost(l.id) : null;
    const pct = tgt ? Math.min(100, net / tgt * 100) : 0, over = tgt && net > tgt;
    return `<div class="kv"><div><small>Peso objetivo</small><b>${kg(tgt / 1000)}</b></div><div><small>Peso real de la composición</small><b>${kg(net / 1000)}</b></div><div><small>${over ? 'Exceso' : 'Margen disponible'}</small><b>${kg(Math.abs(tgt - net) / 1000)}</b></div><div><small>Coste estimado</small><b>${cost == null ? 'Faltan costes' : money(cost)}</b></div></div>
      <div class="meter${over ? ' over' : ''}"><i style="width:${pct}%"></i></div>
      <div class="tablewrap"><table class="lines"><thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Peso unidad</th><th class="num">Peso total</th><th class="num">Coste unidad</th><th></th></tr></thead><tbody>${items.map(i => { const p = byId('products', i.product_id) || {}; return `<tr><td>${esc(p.name || '—')}<br><small style="color:var(--muted)">${esc(p.code || '')} · ${pill('dataStatus', p.data_status)}</small></td>
        <td class="num qty">${w ? `<input type="number" min="0.001" step="any" value="${esc(i.quantity)}" data-line="lot_items:${esc(i.id)}:quantity">` : num(i.quantity, 3)}</td><td class="num">${num(p.net_weight_g)} g</td><td class="num">${kg((p.net_weight_g || 0) * i.quantity / 1000)}</td><td class="num">${money(p.unit_cost)}</td>
        <td>${w ? `<button class="btn sm line" type="button" data-act="delline" data-t="lot_items" data-id="${esc(i.id)}" aria-label="Quitar">×</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">Sin productos.</td></tr>'}</tbody></table></div>
      ${w ? `<div class="acts"><select class="f" id="addLine" style="max-width:420px">${VT.optHtml([['', 'Añadir producto…']].concat(live(T('products')).filter(p => p.active && !items.some(i => i.product_id === p.id)).map(p => [p.id, p.code + ' · ' + p.name + ' (' + num(p.net_weight_g) + ' g)'])))}</select><input class="f" id="addQty" type="number" min="1" value="1" style="width:80px" aria-label="Cantidad"><button class="btn sm" type="button" data-act="addlotline" data-id="${esc(l.id)}">Añadir</button></div>` : ''}`;
  }

  /* ── Compra: líneas y recepción ── */
  async function poLines(po) {
    await D.need('purchase_order_items', 'products');
    const items = T('purchase_order_items').filter(i => i.purchase_order_id === po.id), w = can('purchasing', 'write'), open = !['recibida', 'cancelada'].includes(po.status);
    return `<div class="tablewrap"><table class="lines"><thead><tr><th>Producto</th><th class="num">Pedido</th><th class="num">Recibido</th><th class="num">Coste unidad</th><th class="num">Total</th>${w && open ? '<th class="num">Recibir ahora</th><th></th>' : ''}</tr></thead><tbody>${items.map(i => { const p = byId('products', i.product_id) || {}; return `<tr><td>${esc(p.code || '')} · ${esc(p.name || '—')}</td>
      <td class="num qty">${w && open && !Number(i.qty_received) ? `<input type="number" min="0.001" step="any" value="${esc(i.qty_ordered)}" data-line="purchase_order_items:${esc(i.id)}:qty_ordered">` : num(i.qty_ordered, 3)}</td><td class="num">${num(i.qty_received, 3)}</td>
      <td class="num">${w && open ? `<input type="number" min="0" step="0.01" value="${esc(i.unit_cost == null ? '' : i.unit_cost)}" data-line="purchase_order_items:${esc(i.id)}:unit_cost">` : money(i.unit_cost)}</td><td class="num">${money(i.line_total, po.currency)}</td>
      ${w && open ? `<td class="num qty"><input type="number" min="0" step="any" value="${esc(Math.max(0, i.qty_ordered - i.qty_received))}" data-recv="${esc(i.product_id)}"></td><td>${!Number(i.qty_received) ? `<button class="btn sm line" type="button" data-act="delline" data-t="purchase_order_items" data-id="${esc(i.id)}" aria-label="Quitar">×</button>` : ''}</td>` : ''}</tr>`; }).join('') || '<tr><td colspan="7" class="empty">Sin líneas.</td></tr>'}</tbody></table></div>
      ${w && open ? `<div class="acts"><select class="f" id="addLine" style="max-width:380px">${VT.optHtml([['', 'Añadir producto…']].concat(live(T('products')).filter(p => !items.some(i => i.product_id === p.id)).map(p => [p.id, p.code + ' · ' + p.name])))}</select><input class="f" id="addQty" type="number" min="1" value="1" style="width:80px" aria-label="Cantidad"><button class="btn sm line" type="button" data-act="addpoline" data-id="${esc(po.id)}">Añadir</button>
        ${items.length ? `<button class="btn sm sp" type="button" data-act="receive" data-id="${esc(po.id)}">Registrar recepción</button>` : ''}</div>` : ''}
      <div class="kv"><div><small>Subtotal</small><b>${money(po.subtotal, po.currency)}</b></div><div><small>Impuestos</small><b>${money(po.tax_amount, po.currency)}</b></div><div><small>Total</small><b>${money(po.total, po.currency)}</b></div><div><small>Estado</small><b>${esc(lab('po', po.status))}</b></div></div>
      <p class="empty" style="text-align:left;padding:6px 0">Cada recepción suma stock una sola vez, aunque pulses dos veces. Para conciliar con la factura, súbela en «Documentos» y anota su número en la ficha.</p>`;
  }

  /* ── Transportista: tarifas con histórico ── */
  async function carrierRates(c) {
    await D.need('carrier_rates');
    const rows = T('carrier_rates').filter(r => r.carrier_id === c.id), w = can('logistics', 'write');
    return (w ? `<div class="acts" style="margin-top:0"><button class="btn sm" type="button" data-act="newrate" data-id="${esc(c.id)}">+ Tarifa</button></div>` : '') + VT.tableHtml({ id: 'crates', rows, sort: { k: 'valid_from', dir: 'desc' }, open: r => 'rates:' + r.id, empty: 'Sin tarifas: pide presupuesto y cárgalo aquí.',
      cols: [{ k: 'route', l: 'Ruta', f: r => esc(lab('dirs', r.route)) }, { k: 'service', l: 'Servicio' }, { k: 'rate_status', l: 'Tipo', f: r => pill('rate', r.rate_status) + (r.confirmed_at ? ' <span class="pill ok">Confirmada ' + fmtD(r.confirmed_at) + '</span>' : ' <span class="pill warn">Sin confirmar</span>') },
        { k: 'first_kg', l: '1.er kg', num: true, f: r => money(r.first_kg, r.currency) }, { k: 'extra_kg', l: 'Kg extra', num: true, f: r => money(r.extra_kg == null ? r.first_kg : r.extra_kg, r.currency) }, { k: 'valid_from', l: 'Vigencia', f: r => fmtD(r.valid_from) + ' – ' + (r.valid_until ? fmtD(r.valid_until) : 'sin fin') },
        { k: 'act', l: '', f: r => w && !r.confirmed_at && ['publica', 'b2b'].includes(r.rate_status) ? `<button class="btn sm line" type="button" data-act="confirmrate" data-id="${esc(r.id)}" data-stop>Confirmar por escrito</button>` : '' }] }) +
      '<p class="empty" style="text-align:left;padding:8px 2px">Para cambiar una tarifa, crea una nueva con su fecha de inicio y pon fecha de fin a la anterior: los envíos ya asignados conservan su coste.</p>';
  }

  /* ── Albarán imprimible ── */
  VT.printOrder = async function (id) {
    await D.need('order_items');
    const o = byId('orders', id), items = T('order_items').filter(i => i.order_id === id), co = D.setting('company') || {};
    let p = VT.$('#print'); if (!p) { p = document.createElement('div'); p.id = 'print'; p.className = 'print'; document.body.appendChild(p); }
    p.innerHTML = `<h1>${esc(co.name || 'Volver a Ti · Orígenes')} — Albarán ${esc(o.number)}</h1><div>${fmtDT(o.created_at)} · ${esc(lab('dirs', o.direction))} · ${esc(o.carrier_name || 'Transportista por asignar')}${o.tracking ? ' · Seguimiento ' + esc(o.tracking) : ''}</div>
      <div class="pg"><div class="bx"><b>Remite</b><br>${esc(co.name || 'Volver a Ti · Orígenes')}<br>Cliente: ${esc(o.client_name || '—')}</div><div class="bx"><b>Destinatario</b><br>${esc(o.recipient_name || '')}<br>${esc(o.address || '')}<br>${esc([o.city, o.state, o.country].filter(Boolean).join(', '))}<br>Tel.: ${esc(o.recipient_phone || '—')}${o.recipient_document ? '<br>Doc.: ' + esc(o.recipient_document) : ''}${o.reference ? '<br>Ref.: ' + esc(o.reference) : ''}</div></div>
      <table><thead><tr><th>Artículo</th><th>Código</th><th>Cant.</th><th>Peso neto</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.lot_name || '')}</td><td>${esc(i.code || '')}</td><td>${esc(i.qty)}</td><td>${kg(i.qty * (i.unit_net_weight_g || 0) / 1000)}</td></tr>`).join('')}</tbody></table>
      <div>Peso neto total: ${kg(o.kg_net)} · Peso embalado: ${kg(o.kg_gross)}${o.kg_billable ? ' · Kg a cobrar: ' + kg(o.kg_billable) : ''}</div>${o.customer_message ? `<p style="margin-top:8px"><b>Mensaje de la tarjeta:</b> ${esc(o.customer_message)}</p>` : ''}
      <p style="margin-top:8px">Solo productos envasados y no perecederos.</p><div class="sign"><div>Entregado por</div><div>Recibido por (nombre, fecha y firma)</div></div>`;
    setTimeout(() => window.print(), 60);
  };
})();
