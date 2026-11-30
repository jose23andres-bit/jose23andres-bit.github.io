/* Operaciones (cifras reales, sin datos de pacientes) e Informes (PDF, Excel, CSV). */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc, fmtDate, eur } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});
  const sum = (a) => a.reduce((s, o) => s + (+o.amount || 0), 0);
  const inRange = (d, f, t) => d && (!f || d >= f) && (!t || d <= t);

  /* ---------- Registro de operación ---------- */
  A.newOp = (el) => P.openOpModal({ clinic_id: el.dataset.id });
  A.editOp = (el) => P.openOpModal(S().find('operations', el.dataset.id));
  P.openOpModal = (o = {}) => {
    if (!S().canWrite()) return toast('Tu rol es de solo lectura.', true);
    const isNew = !o.id;
    const clinics = D().clinics.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!clinics.length) return toast('Primero crea o importa una clínica.', true);
    const c0 = S().find('clinics', o.clinic_id);
    const cats = [...new Set([...(C.SPECIALTIES[c0?.sector] || []), ...Object.values(C.SPECIALTIES).flat(), 'Otro'])];
    const F = [{ k: 'date', l: 'Fecha', t: 'date', req: true }, { k: 'amount', l: 'Importe financiado (€)', t: 'number', min: 0, req: true }, { k: 'status', l: 'Estado', t: 'select', o: C.OP_STATES }, { k: 'category', l: 'Tipo de tratamiento', t: 'select', o: cats }, { k: 'ref', l: 'Referencia de la operación (Pepper)', t: 'text' }, { k: 'notes', l: 'Notas internas', t: 'textarea', full: true }];
    const m = U.overlay(`<h2>${isNew ? 'Registrar operación' : 'Operación'}</h2><form class="fgrid">
      <div class="fld full"><label for="op_c">Clínica *</label><select id="op_c" name="clinic_id">${clinics.map((c) => `<option value="${esc(c.id)}" ${c.id === o.clinic_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      ${F.map((f) => U.fieldHTML(f, o[f.k] ?? { date: P.today(), status: 'Financiada' }[f.k] ?? '')).join('')}
      <div class="fld full notice warn">No registres datos de pacientes (nombre, DNI, teléfono, diagnóstico). Solo cifras reales de la operación. Rango público del programa: ${eur(C.PROGRAM.min)} – ${eur(C.PROGRAM.max)}.</div>
      <div class="mf full">${!isNew ? `<button type="button" class="btn danger" data-x="del">${icon('trash')}Eliminar</button><div class="grow"></div>` : ''}<button type="button" class="btn" data-x="no">Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
    const f = m.ov.querySelector('form');
    m.ov.querySelector('[data-x=no]').onclick = m.close;
    const del = m.ov.querySelector('[data-x=del]');
    if (del) del.onclick = async () => { if (!(await U.confirmBox('¿Eliminar esta operación?', { ok: 'Eliminar', danger: true }))) return; await S().remove('operations', o.id); await P.log(o.clinic_id, 'operacion', `Operación eliminada (${eur(o.amount)})`); P.bump(); m.close(); toast('Operación eliminada.'); P.refresh(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = U.readForm(f, F); v.clinic_id = f.clinic_id.value;
      if (!v.date) return toast('Indica la fecha.', true);
      if (!(v.amount > 0)) return toast('Indica un importe mayor que 0.', true);
      if ((v.amount < C.PROGRAM.min || v.amount > C.PROGRAM.max) && !(await U.confirmBox(`El importe (${eur(v.amount)}) está fuera del rango público del programa (${eur(C.PROGRAM.min)}–${eur(C.PROGRAM.max)}). ¿Guardarlo igualmente?`, { ok: 'Guardar' }))) return;
      if (/\b\d{8}[A-Z]\b|\b[XYZ]\d{7}[A-Z]\b/i.test(v.notes + ' ' + v.ref)) return toast('Parece que has escrito un DNI/NIE. No guardes datos de pacientes.', true);
      const rec = { ...o, ...v, id: o.id || P.uid('op'), created_at: o.created_at || new Date().toISOString(), by: o.by || S().user?.name || '' };
      await S().save('operations', rec); P.bump();
      await P.log(rec.clinic_id, 'operacion', `${isNew ? 'Operación registrada' : 'Operación modificada'}: ${eur(rec.amount)} · ${rec.status}`);
      const c = S().find('clinics', rec.clinic_id);
      if (isNew && C.OP_COUNTED.includes(rec.status) && c && ['Alta activa', 'Afiliación en curso', 'Documentación pendiente', 'Formulario enviado', 'Cumple requisitos'].includes(c.stage)) {
        if (await U.confirmBox(`Es la primera operación de «${c.name}». ¿Mover la clínica a «Primera operación»?`, { ok: 'Mover' })) await P.changeStage(c, 'Primera operación', 'Primera operación registrada');
      } else if (isNew && C.OP_COUNTED.includes(rec.status) && c?.stage === 'Primera operación' && P.clinicOps(c).filter((x) => C.OP_COUNTED.includes(x.status)).length >= 3) {
        if (await U.confirmBox(`«${c.name}» ya tiene 3 o más operaciones. ¿Pasarla a «Activa recurrente»?`, { ok: 'Mover' })) await P.changeStage(c, 'Activa recurrente', '3 o más operaciones registradas');
      }
      m.close(); toast('Operación guardada.'); P.refresh();
    };
  };
  P.opsTable = (ops, withClinic = true) => `<div class="tablewrap"><table class="t"><thead><tr><th>Fecha</th>${withClinic ? '<th>Clínica</th>' : ''}<th class="num">Importe</th><th>Estado</th><th>Tratamiento</th><th>Referencia</th></tr></thead><tbody>${ops.map((o) => `<tr class="click" data-act="editOp" data-id="${esc(o.id)}"><td>${fmtDate(o.date)}</td>${withClinic ? `<td>${esc(P.clinicName(o.clinic_id))}</td>` : ''}<td class="num">${eur(o.amount)}</td><td>${U.pill(o.status, C.OP_COUNTED.includes(o.status) ? 'green' : o.status === 'Solicitada' ? 'blue' : 'gray')}</td><td>${esc(o.category || '')}</td><td>${esc(o.ref || '')}</td></tr>`).join('')}</tbody></table></div>`;

  /* ---------- Operaciones ---------- */
  P.app.ops = { from: '', to: '', status: 'counted' };
  P.views.operaciones = () => {
    const f = P.app.ops;
    const all = D().operations.filter((o) => inRange(o.date, f.from, f.to));
    const ops = f.status === 'counted' ? all.filter((o) => C.OP_COUNTED.includes(o.status)) : f.status ? all.filter((o) => o.status === f.status) : all;
    const clinicsWith = new Set(ops.map((o) => o.clinic_id));
    const last = ops.map((o) => o.date).sort().pop();
    const brk = (keyFn) => { const m = {}; ops.forEach((o) => { const c = S().find('clinics', o.clinic_id) || {}; const k = keyFn(c, o) || '(sin dato)'; m[k] = m[k] || { n: 0, amt: 0 }; m[k].n++; m[k].amt += +o.amount || 0; }); return Object.entries(m).sort((a, b) => b[1].amt - a[1].amt); };
    const tbl = (title, rows) => `<div class="card"><h3>${title}</h3>${rows.length ? `<table class="t"><thead><tr><th></th><th class="num">Nº</th><th class="num">Importe</th></tr></thead><tbody>${rows.slice(0, 12).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${v.n}</td><td class="num">${eur(v.amt)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted small">Sin datos.</p>'}</div>`;
    return `<div class="pagehead"><div><h1>Operaciones</h1><div class="sub">Solo cifras reales registradas por ti. Sin datos de pacientes.</div></div><div class="gap">${S().canWrite() ? `<button class="btn primary" data-act="newOpGlobal">${icon('plus')}Registrar operación</button>` : ''}<button class="btn" data-act="exportOpsCSV">${icon('download')}CSV</button></div></div>
      <div class="toolbar"><div class="fld"><label for="of">Desde</label><input type="date" id="of" value="${esc(f.from)}"></div><div class="fld"><label for="ot">Hasta</label><input type="date" id="ot" value="${esc(f.to)}"></div><div class="fld"><label for="os">Estado</label><select id="os"><option value="counted" ${f.status === 'counted' ? 'selected' : ''}>Aprobadas + financiadas</option><option value="" ${f.status === '' ? 'selected' : ''}>Todas</option>${C.OP_STATES.map((s) => `<option ${f.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div>
      <div class="kpis k6"><div class="kpi"><div class="v">${ops.length}</div><div class="l">Operaciones</div></div><div class="kpi red"><div class="v">${eur(sum(ops))}</div><div class="l">Importe total</div></div><div class="kpi"><div class="v">${ops.length ? eur(sum(ops) / ops.length) : '—'}</div><div class="l">Ticket medio</div></div><div class="kpi"><div class="v">${clinicsWith.size}</div><div class="l">Clínicas con operaciones</div></div><div class="kpi"><div class="v">${last ? fmtDate(last) : '—'}</div><div class="l">Última operación</div></div><div class="kpi"><div class="v">${D().clinics.filter(P.QUICK.sin_ops_30.f).length}</div><div class="l">Activas sin ops. 30 días</div></div></div>
      ${D().operations.length ? `<div class="card mb"><h3>${icon('chart')}Evolución mensual (últimos 12 meses)</h3><div class="chartbox"><canvas id="opsChart" aria-label="Gráfico de operaciones por mes"></canvas></div></div>
      <div class="grid g3">${tbl('Por sector', brk((c) => c.sector))}${tbl('Por segmento', brk((c) => c.segment))}${tbl('Por comunidad', brk((c) => c.region))}</div>
      <div class="grid g2 mt">${tbl('Por clínica', brk((c) => c.name))}${tbl('Por tipo de tratamiento', brk((c, o) => o.category))}</div>
      <div class="card mt"><h3>Detalle</h3>${ops.length ? P.opsTable(ops.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 300)) : '<p class="muted small">Sin operaciones en el filtro.</p>'}</div>` : U.emptyState('euro', 'Aún no hay operaciones registradas. Regístralas desde la ficha de cada clínica o con «Registrar operación».')}`;
  };
  P.monthly = (ops, months = 12) => {
    const t = P.parseISO(P.today()), labels = [], keys = [];
    for (let i = months - 1; i >= 0; i--) { const d = new Date(t.getFullYear(), t.getMonth() - i, 1); keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); labels.push(d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })); }
    return { labels, keys, n: keys.map((k) => ops.filter((o) => (o.date || '').startsWith(k)).length), amt: keys.map((k) => sum(ops.filter((o) => (o.date || '').startsWith(k)))) };
  };
  P.after.operaciones = () => {
    const f = P.app.ops;
    [['of', 'from'], ['ot', 'to'], ['os', 'status']].forEach(([id, k]) => { const el = document.getElementById(id); el && (el.onchange = () => { f[k] = el.value; P.rerender(); }); });
    const cv = document.getElementById('opsChart');
    if (cv && window.Chart) {
      const ops = D().operations.filter((o) => C.OP_COUNTED.includes(o.status));
      const m = P.monthly(ops);
      P.charts.push(new Chart(cv, { type: 'bar', data: { labels: m.labels, datasets: [{ label: 'Importe (€)', data: m.amt, backgroundColor: '#FF3333', yAxisID: 'y' }, { label: 'Nº operaciones', data: m.n, type: 'line', borderColor: '#1863DC', backgroundColor: '#1863DC', yAxisID: 'y1' }] }, options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { y: { beginAtZero: true, position: 'left' }, y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { precision: 0 } } } } }));
    }
  };
  A.newOpGlobal = () => P.openOpModal({});
  A.exportOpsCSV = () => P.download(`operaciones-${P.today()}.csv`, P.toCSV([{ label: 'Fecha', get: (o) => o.date }, { label: 'Clínica', get: (o) => P.clinicName(o.clinic_id) }, { label: 'Importe', get: (o) => String(o.amount).replace('.', ',') }, { label: 'Estado', get: (o) => o.status }, { label: 'Tratamiento', get: (o) => o.category }, { label: 'Referencia', get: (o) => o.ref }], D().operations), 'text/csv');

  /* ---------- Exportar clínicas ---------- */
  P.CLINIC_COLS = [['Nombre', 'name'], ['Razón social', 'legal_name'], ['CIF', 'cif'], ['ID interno', 'internal_id'], ['Sector', 'sector'], ['Especialidades', (c) => (c.specialties || []).join(', ')], ['Segmento', 'segment'], ['Fase', 'stage'], ['Prioridad', 'priority'], ['Potencial', (c) => P.score(c).score], ['Requisito', (c) => P.req(c).result], ['Dirección', 'address'], ['CP', 'cp'], ['Municipio', 'municipality'], ['Provincia', 'province'], ['Comunidad', 'region'], ['Latitud', 'lat'], ['Longitud', 'lon'], ['Teléfono', (c) => C.phoneOf(c)], ['Correo', (c) => C.emailOf(c)], ['Contacto principal', (c) => C.primaryContact(c)?.name || ''], ['Web', 'web'], ['Etiquetas', (c) => (c.tags || []).join(', ')], ['Responsable', 'owner'], ['Próxima acción', 'next_action'], ['Fecha próxima acción', 'next_action_date'], ['Origen', 'source'], ['Verificación', 'verify_state'], ['No contactar', (c) => (c.no_contact ? 'Sí' : '')], ['Años actividad', 'req_years_activity'], ['Años colegiado', 'req_collegiate_years'], ['Creada', (c) => (c.created_at || '').slice(0, 10)]];
  P.exportClinics = (list) => P.download(`clinicas-${P.today()}.csv`, P.toCSV(P.CLINIC_COLS.map(([l, k]) => ({ label: l, get: typeof k === 'function' ? k : (c) => c[k] })), list), 'text/csv');

  /* ---------- Informes ---------- */
  P.app.rep = { period: 'month', from: '', to: '' };
  const periodRange = (r) => {
    const t = P.parseISO(P.today()); const y = t.getFullYear(), mo = t.getMonth();
    const iso = P.isoDate;
    if (r.period === 'custom') return [r.from || '2000-01-01', r.to || P.today()];
    if (r.period === 'lastmonth') return [iso(new Date(y, mo - 1, 1)), iso(new Date(y, mo, 0))];
    if (r.period === 'quarter') { const q = Math.floor(mo / 3) * 3; return [iso(new Date(y, q, 1)), iso(new Date(y, q + 3, 0))]; }
    if (r.period === 'year') return [iso(new Date(y, 0, 1)), iso(new Date(y, 11, 31))];
    if (r.period === '30') return [P.addDays(P.today(), -29), P.today()];
    return [iso(new Date(y, mo, 1)), iso(new Date(y, mo + 1, 0))];
  };
  const prevRange = ([f, t]) => { const len = C.daysBetween(f, t) + 1; return [P.addDays(f, -len), P.addDays(f, -1)]; };
  P.reportData = (from, to) => {
    const d = (s) => C.toLocalDate(s);
    const acts = D().activities.filter((a) => inRange(d(a.at), from, to));
    const hist = D().history.filter((h) => h.kind === 'fase' && inRange(d(h.at), from, to));
    const ops = D().operations.filter((o) => C.OP_COUNTED.includes(o.status) && inRange(o.date, from, to));
    return {
      'Clínicas nuevas en el CRM': D().clinics.filter((c) => inRange(d(c.created_at), from, to)).length,
      'Llamadas': acts.filter((a) => a.type === 'Llamada').length,
      'Llamadas con resultado': acts.filter((a) => a.type === 'Llamada' && a.outcome).length,
      'Correos (borradores abiertos)': acts.filter((a) => a.type === 'Correo').length,
      'WhatsApp (intentos)': acts.filter((a) => a.type === 'WhatsApp').length,
      'Visitas y reuniones': acts.filter((a) => a.type === 'Visita' || a.type === 'Reunión').length,
      'Cambios de fase': hist.length,
      'Formularios enviados': hist.filter((h) => h.to === 'Formulario enviado').length,
      'Altas activas conseguidas': hist.filter((h) => h.to === 'Alta activa').length,
      'Operaciones (aprobadas + financiadas)': ops.length,
      'Importe de operaciones (€)': Math.round(sum(ops) * 100) / 100,
      'Ticket medio (€)': ops.length ? Math.round((sum(ops) / ops.length) * 100) / 100 : 0,
    };
  };
  P.reportTables = () => {
    const all = D().clinics;
    const byRegion = C.REGION_NAMES.map((r) => { const l = all.filter((c) => c.region === r); return [r, l.length, l.filter((c) => P.ACTIVE_STAGES.includes(c.stage)).length, l.filter((c) => c.segment === 'Cliente Pepper').length, l.filter((c) => C.isConvenio(c)).length]; }).filter((x) => x[1]);
    const funnel = C.ALL_STAGES.map((s) => [s, all.filter((c) => c.stage === s).length]);
    const seg = C.SEGMENTS.map((s) => { const l = all.filter((c) => c.segment === s); return [s, l.length, l.filter((c) => P.ACTIVE_STAGES.includes(c.stage)).length, l.filter((c) => !(P.ix().acts[c.id] || []).length && !P.blocked(c)).length]; });
    const active = all.filter((c) => P.ACTIVE_STAGES.includes(c.stage));
    const inact = active.filter(P.QUICK.sin_ops_30.f);
    return { byRegion, funnel, seg, activeN: active.length, inactive: inact.map((c) => [c.name, c.stage, P.lastOp(c) ? fmtDate(P.lastOp(c)) : 'Nunca', c.municipality || '']) };
  };
  P.views.informes = () => {
    const r = P.app.rep, [f, t] = periodRange(r), [pf, pt] = prevRange([f, t]);
    const cur = P.reportData(f, t), prev = P.reportData(pf, pt), T = P.reportTables();
    const delta = (a, b) => { if (!b && !a) return '<span class="muted">=</span>'; if (!b) return '<span style="color:var(--ok)">nuevo</span>'; const p = Math.round(((a - b) / b) * 100); return `<span style="color:${p >= 0 ? 'var(--ok)' : 'var(--bad)'}">${p >= 0 ? '+' : ''}${p}%</span>`; };
    const fmtV = (k, v) => (/€/.test(k) ? eur(v) : v);
    return `<div class="pagehead"><div><h1>Informes</h1><div class="sub">Del ${fmtDate(f)} al ${fmtDate(t)} · comparado con ${fmtDate(pf)}–${fmtDate(pt)}</div></div><div class="gap"><button class="btn primary" data-act="repPDF">${icon('file')}PDF</button><button class="btn" data-act="repXLSX">${icon('download')}Excel</button><button class="btn" data-act="repCSV">${icon('download')}CSV</button></div></div>
      <div class="toolbar"><div class="seg">${[['month', 'Este mes'], ['lastmonth', 'Mes anterior'], ['30', '30 días'], ['quarter', 'Trimestre'], ['year', 'Año'], ['custom', 'Personalizado']].map(([k, l]) => `<button class="${r.period === k ? 'on' : ''}" data-act="repPeriod" data-p="${k}">${l}</button>`).join('')}</div>
        ${r.period === 'custom' ? `<input type="date" id="rf" value="${esc(r.from)}" aria-label="Desde"><input type="date" id="rt" value="${esc(r.to)}" aria-label="Hasta">` : ''}</div>
      <div class="card"><h3>${icon('chart')}Actividad y resultados del periodo</h3><div class="tablewrap"><table class="t"><thead><tr><th>Indicador</th><th class="num">Periodo</th><th class="num">Anterior</th><th class="num">Variación</th></tr></thead><tbody>${Object.keys(cur).map((k) => `<tr><td>${esc(k)}</td><td class="num"><b>${fmtV(k, cur[k])}</b></td><td class="num">${fmtV(k, prev[k])}</td><td class="num">${delta(cur[k], prev[k])}</td></tr>`).join('')}</tbody></table></div><p class="xs muted mt">Los correos y WhatsApp cuentan borradores abiertos e intentos: la app no puede confirmar envíos.</p></div>
      <div class="grid g2 mt"><div class="card"><h3>Cartera por comunidad</h3>${T.byRegion.length ? `<table class="t"><thead><tr><th>Comunidad</th><th class="num">Clínicas</th><th class="num">Activas</th><th class="num">Clientes</th><th class="num">Convenio</th></tr></thead><tbody>${T.byRegion.map((x) => `<tr><td>${esc(x[0])}</td>${x.slice(1).map((v) => `<td class="num">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="muted small">Sin datos.</p>'}</div>
        <div class="card"><h3>Embudo actual</h3><table class="t"><tbody>${T.funnel.map((x) => `<tr><td>${esc(x[0])}</td><td class="num">${x[1]}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="grid g2 mt"><div class="card"><h3>Segmentos y convenios</h3><table class="t"><thead><tr><th>Segmento</th><th class="num">Clínicas</th><th class="num">Activas</th><th class="num">Sin contactar</th></tr></thead><tbody>${T.seg.map((x) => `<tr><td>${esc(x[0])}</td>${x.slice(1).map((v) => `<td class="num">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="card"><h3>Activas sin operaciones en 30 días (${T.inactive.length} de ${T.activeN})</h3>${T.inactive.length ? `<table class="t"><tbody>${T.inactive.slice(0, 20).map((x) => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td><td>${esc(x[2])}</td></tr>`).join('')}</tbody></table>` : '<p class="muted small">Ninguna.</p>'}</div></div>`;
  };
  P.after.informes = () => { ['rf', 'rt'].forEach((id) => { const el = document.getElementById(id); if (el) el.onchange = () => { P.app.rep[id === 'rf' ? 'from' : 'to'] = el.value; P.rerender(); }; }); };
  A.repPeriod = (el) => { P.app.rep.period = el.dataset.p; P.rerender(); };
  const repAll = () => { const [f, t] = periodRange(P.app.rep), [pf, pt] = prevRange([f, t]); return { f, t, cur: P.reportData(f, t), prev: P.reportData(pf, pt), T: P.reportTables() }; };
  A.repCSV = () => { const r = repAll(); P.download(`informe-${r.f}_${r.t}.csv`, P.toCSV([{ label: 'Indicador', get: (k) => k }, { label: `${r.f} a ${r.t}`, get: (k) => r.cur[k] }, { label: 'Periodo anterior', get: (k) => r.prev[k] }], Object.keys(r.cur)), 'text/csv'); };
  A.repXLSX = () => {
    if (!window.XLSX) throw new Error('La librería de Excel no se ha cargado.');
    const r = repAll(), wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Indicador', `${r.f} a ${r.t}`, 'Periodo anterior'], ...Object.keys(r.cur).map((k) => [k, r.cur[k], r.prev[k]])]), 'Resumen');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Comunidad', 'Clínicas', 'Activas', 'Clientes Pepper', 'Convenio'], ...r.T.byRegion]), 'Por comunidad');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fase', 'Clínicas'], ...r.T.funnel]), 'Embudo');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Segmento', 'Clínicas', 'Activas', 'Sin contactar'], ...r.T.seg]), 'Segmentos');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Clínica', 'Fase', 'Última operación', 'Municipio'], ...r.T.inactive]), 'Activas sin ops');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([P.CLINIC_COLS.map((x) => x[0]), ...D().clinics.map((c) => P.CLINIC_COLS.map(([, k]) => (typeof k === 'function' ? k(c) : c[k] ?? '')))]), 'Clínicas');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fecha', 'Clínica', 'Importe', 'Estado', 'Tratamiento', 'Referencia'], ...D().operations.map((o) => [o.date, P.clinicName(o.clinic_id), +o.amount, o.status, o.category || '', o.ref || ''])]), 'Operaciones');
    XLSX.writeFile(wb, `informe-pepper-${r.f}_${r.t}.xlsx`);
  };
  A.repPDF = () => {
    if (!window.jspdf) throw new Error('La librería de PDF no se ha cargado.');
    const r = repAll(), pr = P.profile();
    const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    doc.setFillColor(255, 51, 51); doc.rect(0, 0, W, 64, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text('pepper', 40, 40);
    doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.text('Central de Captación de Clínicas', W - 40, 30, { align: 'right' }); doc.text(`${pr.name} · ${pr.email}`, W - 40, 45, { align: 'right' });
    doc.setTextColor(33, 33, 33); doc.setFontSize(15); doc.setFont('helvetica', 'bold'); doc.text(`Informe del ${fmtDate(r.f)} al ${fmtDate(r.t)}`, 40, 95);
    const head = { fillColor: [33, 33, 33], textColor: 255 };
    const fmtV = (k, v) => (/€/.test(k) ? eur(v) : String(v));
    doc.autoTable({ startY: 110, head: [['Indicador', 'Periodo', 'Anterior']], body: Object.keys(r.cur).map((k) => [k, fmtV(k, r.cur[k]), fmtV(k, r.prev[k])]), headStyles: head, styles: { fontSize: 9 } });
    doc.autoTable({ startY: doc.lastAutoTable.finalY + 20, head: [['Comunidad', 'Clínicas', 'Activas', 'Clientes', 'Convenio']], body: r.T.byRegion.length ? r.T.byRegion : [['Sin datos', '', '', '', '']], headStyles: head, styles: { fontSize: 9 } });
    doc.autoTable({ startY: doc.lastAutoTable.finalY + 20, head: [['Fase del embudo', 'Clínicas']], body: r.T.funnel, headStyles: head, styles: { fontSize: 9 } });
    doc.autoTable({ startY: doc.lastAutoTable.finalY + 20, head: [['Segmento', 'Clínicas', 'Activas', 'Sin contactar']], body: r.T.seg, headStyles: head, styles: { fontSize: 9 } });
    if (r.T.inactive.length) doc.autoTable({ startY: doc.lastAutoTable.finalY + 20, head: [['Activas sin operaciones 30 días', 'Fase', 'Última op.', 'Municipio']], body: r.T.inactive, headStyles: head, styles: { fontSize: 9 } });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text(`Generado el ${P.fmtDateTime(new Date().toISOString())} · Datos internos del CRM · Correos/WhatsApp = borradores e intentos, no envíos confirmados · Página ${i}/${n}`, 40, doc.internal.pageSize.getHeight() - 20); }
    doc.save(`informe-pepper-${r.f}_${r.t}.pdf`);
  };
})();
