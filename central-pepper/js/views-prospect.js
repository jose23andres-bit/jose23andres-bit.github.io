/* Prospección (fuentes + bandeja de detección), Automatizaciones e Importaciones. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc, fmtDate, fmtDateTime } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});

  /* ---------- Fuentes ---------- */
  const SRC_DEFAULT = [
    { key: 'regcess', name: 'REGCESS · Registro General de Centros, Servicios y Establecimientos Sanitarios (Ministerio de Sanidad)', url: 'https://regcess.sanidad.gob.es/regcessWeb/', method: 'manual', how: 'Consulta oficial por provincia y tipo de centro. No tiene API pública documentada: exporta o copia los resultados y súbelos en Importaciones › Bandeja de detección.' },
    { key: 'autonomicos', name: 'Registros autonómicos de centros sanitarios (portales de datos abiertos)', url: 'https://datos.gob.es/es/catalogo?q=centros+sanitarios', method: 'manual', how: 'Algunas comunidades publican sus registros como datos abiertos (CSV/JSON). Descarga el fichero oficial y súbelo a la bandeja. Comprueba la licencia de cada conjunto de datos.' },
    { key: 'ficheros', name: 'Mis ficheros (cartera Pepper, listados Strongman y Phibo)', url: '', method: 'import', how: 'Importación CSV/Excel con mapeo de columnas y detección de duplicados.' },
  ];
  P.sources = () => { const s = S().setting('sources') || {}; return { fixed: SRC_DEFAULT, rss: s.rss || [] }; };
  const serverRun = () => D().runs.filter((r) => r.where === 'servidor').sort((a, b) => (b.started_at || '').localeCompare(a.started_at || ''))[0];
  P.serverActive = () => { const r = serverRun(); return !!(r && (C.daysBetween(C.toLocalDate(r.started_at), P.today()) ?? 99) <= 8); };

  P.app.det = { status: 'Pendiente de revisión' };
  P.views.prospeccion = () => {
    const st = P.app.det.status;
    const dets = D().detections.filter((d) => !st || d.status === st).sort((a, b) => (b.detected_at || '').localeCompare(a.detected_at || ''));
    const src = P.sources();
    const srvOk = P.serverActive();
    return `<div class="pagehead"><div><h1>Prospección</h1><div class="sub">Solo fuentes públicas y permitidas. Sin scraping.</div></div><div class="gap">${S().canWrite() ? `<button class="btn primary" data-act="newDetection">${icon('plus')}Registrar detección</button><a class="btn" href="#/importaciones?target=detections">${icon('import')}Importar a la bandeja</a>` : ''}</div></div>
      <div class="card"><h3>${icon('radar')}Fuentes</h3><div class="list">
        ${src.fixed.map((s) => `<div class="item"><span class="ico ${s.method === 'import' ? 'ok' : 'blue'}">${icon(s.method === 'import' ? 'import' : 'globe')}</span><div class="grow"><b>${esc(s.name)}</b><small>${esc(s.how)}</small>${s.url ? `<a class="small" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>` : ''}</div>${U.statusPill(s.method === 'import' ? 'ACTIVA' : 'MANUAL')}</div>`).join('')}
        ${src.rss.map((s) => `<div class="item"><span class="ico">${icon('wifi')}</span><div class="grow"><b>${esc(s.name)}</b><small>RSS/alerta · ${esc(s.url)}${s.last_checked ? ' · última consulta ' + fmtDateTime(s.last_checked) : ' · nunca consultada'}${s.last_error ? ' · error: ' + esc(s.last_error) : ''}</small></div>${U.statusPill(s.last_error ? 'ERROR — REQUIERE ATENCIÓN' : srvOk ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR')}${S().canWrite() ? `<button class="btn sm ghost" data-act="delRSS" data-id="${esc(s.id)}" aria-label="Eliminar fuente">${icon('trash')}</button>` : ''}</div>`).join('')}</div>
        ${S().canWrite() ? `<button class="btn sm mt" data-act="addRSS">${icon('plus')}Añadir canal RSS o alerta</button>` : ''}
        <p class="xs muted mt">Los canales RSS los consulta el ejecutor programado (GitHub Actions), porque el navegador no puede leer webs de terceros por seguridad (CORS). Estado del ejecutor: ${srvOk ? U.statusPill('ACTIVA') : U.statusPill('PENDIENTE DE ACTIVAR')} — ver Automatizaciones.</p></div>
      <div class="card"><div class="cardhead"><h3>${icon('inbox')}Bandeja de detección</h3></div>
        <div class="chips">${['', ...C.DETECTION_STATES].map((s) => `<button class="chip ${st === s ? 'on' : ''}" data-act="detStatus" data-s="${esc(s)}">${esc(s || 'Todas')}<span class="n">${s ? D().detections.filter((d) => d.status === s).length : D().detections.length}</span></button>`).join('')}</div>
        ${dets.length ? `<div class="list">${dets.slice(0, 300).map(detItem).join('')}</div>` : U.emptyState('inbox', 'No hay detecciones en este estado.')}</div>`;
  };
  function detItem(d) {
    const dup = d.status === 'Pendiente de revisión' || d.status === 'Validado' ? C.findDuplicates(d, D().clinics) : { exact: [], possible: [] };
    const w = S().canWrite();
    return `<div class="item" style="align-items:flex-start"><span class="ico ${d.status === 'Convertido en clínica' ? 'ok' : 'gray'}">${icon('radar')}</span><div class="grow"><b>${esc(d.name || '(sin nombre)')}</b><small>${esc([d.sector, d.municipality, d.province].filter(Boolean).join(' · '))}</small><small>Fuente: ${esc(d.source || '—')}${d.source_url ? ` · <a href="${esc(P.safeUrl(d.source_url))}" target="_blank" rel="noopener">enlace</a>` : ''} · detectada ${fmtDate(C.toLocalDate(d.detected_at))}</small>
      ${dup.exact.length ? `<div class="notice bad small mt0">Duplicado exacto de <a href="#" data-act="openClinic" data-id="${esc(dup.exact[0].id)}">${esc(dup.exact[0].name)}</a> (${esc(dup.exact[0].why.join(', '))})</div>` : dup.possible.length ? `<div class="notice warn small">Posible duplicado de <a href="#" data-act="openClinic" data-id="${esc(dup.possible[0].id)}">${esc(dup.possible[0].name)}</a> (${esc(dup.possible[0].why.join(', '))})</div>` : ''}
      ${d.clinic_id ? `<button class="btn sm mt" data-act="openClinic" data-id="${esc(d.clinic_id)}">Abrir ficha</button>` : ''}
      ${w && !['Convertido en clínica'].includes(d.status) ? `<div class="gap" style="margin-top:6px">${d.status !== 'Validado' ? `<button class="btn sm" data-act="detSet" data-id="${esc(d.id)}" data-s="Validado">${icon('check')}Validar</button>` : ''}<button class="btn sm primary" data-act="detConvert" data-id="${esc(d.id)}">${icon('clinic')}Convertir en clínica</button><button class="btn sm" data-act="detSet" data-id="${esc(d.id)}" data-s="Duplicado">Duplicado</button><button class="btn sm ghost" data-act="detSet" data-id="${esc(d.id)}" data-s="Descartado">Descartar</button></div>` : ''}</div>${U.pill(d.status, d.status === 'Pendiente de revisión' ? 'warn' : d.status === 'Convertido en clínica' ? 'green' : '')}</div>`;
  }
  A.detStatus = (el) => { P.app.det.status = el.dataset.s; P.rerender(); };
  A.detSet = async (el) => { const d = { ...S().find('detections', el.dataset.id), status: el.dataset.s, reviewed_at: new Date().toISOString(), reviewed_by: S().user?.name }; await S().save('detections', d); toast(`Detección marcada como «${el.dataset.s}».`); P.refresh(); };
  A.detConvert = async (el) => {
    const d = S().find('detections', el.dataset.id);
    const dup = C.findDuplicates(d, D().clinics);
    if (dup.exact.length && !(await U.confirmBox(`Ya existe «${dup.exact[0].name}» (mismo ${dup.exact[0].why.join(' y ')}). ¿Crear otra ficha de todos modos?`, { ok: 'Crear igualmente' }))) return;
    if (!dup.exact.length && dup.possible.length && !(await U.confirmBox(`Posible duplicado de «${dup.possible[0].name}» (${dup.possible[0].why.join(', ')}). ¿Crear la ficha?`, { ok: 'Crear' }))) return;
    const c = P.newClinic({ name: d.name, legal_name: d.legal_name || '', cif: d.cif || '', sector: C.SECTORS.includes(d.sector) ? d.sector : guessSector(d.sector), address: d.address || '', cp: d.cp || '', municipality: d.municipality || '', province: d.province || '', region: d.region || '', phone: d.phone || '', email: d.email || '', web: d.web || '', lat: C.num(d.lat), lon: C.num(d.lon), source: d.source || 'Detección', source_url: d.source_url || '', verify_state: 'No verificado', notes: d.notes || '', segment: C.SEGMENTS.includes(d.segment) ? d.segment : 'Nueva captación', contacts: d.contact_name || d.phone || d.email ? [{ id: P.uid('ct'), name: d.contact_name || '', role: d.contact_role || '', phone: d.phone || '', email: d.email || '', primary: true }] : [] });
    await P.saveClinic(c);
    await P.log(c.id, 'alta', `Creada desde la bandeja de detección (fuente: ${d.source || '—'}, detectada ${fmtDate(C.toLocalDate(d.detected_at))})`);
    await S().save('detections', { ...d, status: 'Convertido en clínica', clinic_id: c.id, reviewed_at: new Date().toISOString(), reviewed_by: S().user?.name });
    toast('Ficha creada desde la detección.'); P.refresh(); P.openClinic(c.id);
  };
  A.newDetection = () => {
    const F = [{ k: 'name', l: 'Nombre del centro', t: 'text', req: true, full: true }, { k: 'sector', l: 'Sector', t: 'select', o: C.SECTORS }, { k: 'municipality', l: 'Municipio', t: 'text' }, { k: 'cp', l: 'Código postal', t: 'text' }, { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'email', l: 'Correo', t: 'email' }, { k: 'web', l: 'Web', t: 'url' }, { k: 'source', l: 'Fuente *', t: 'text', req: true }, { k: 'source_url', l: 'Enlace de la fuente', t: 'url' }, { k: 'notes', l: 'Notas', t: 'textarea', full: true }];
    const m = U.overlay(`<h2>Registrar detección</h2><form class="fgrid">${F.map((f) => U.fieldHTML(f, '')).join('')}<div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar en la bandeja</button></div></form>`, { wide: true });
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = U.readForm(f, F);
      if (!v.name || !v.source) return toast('Indica el nombre y la fuente.', true);
      const t = C.classifyTerritory(v);
      await S().save('detections', { id: P.uid('dt'), ...v, ...t, status: 'Pendiente de revisión', detected_at: new Date().toISOString(), by: S().user?.name });
      m.close(); toast('Detección guardada como «Pendiente de revisión».'); P.refresh();
    };
  };
  A.addRSS = async () => {
    const url = await U.ask('Añadir canal RSS o alerta', { label: 'URL del canal (RSS/Atom) de una fuente pública', required: true });
    if (!url) return;
    if (!/^https:\/\//.test(url)) return toast('La URL debe empezar por https://', true);
    const name = (await U.ask('Nombre del canal', { label: 'Nombre', value: new URL(url).hostname, required: true })) || url;
    const cur = S().setting('sources') || {};
    await S().saveSetting('sources', { ...cur, rss: [...(cur.rss || []), { id: P.uid('rs'), name, url, created_at: new Date().toISOString() }] });
    toast('Canal añadido. Lo consultará el ejecutor programado cuando esté activado.'); P.refresh();
  };
  A.delRSS = async (el) => { const cur = S().setting('sources') || {}; if (!(await U.confirmBox('¿Eliminar este canal?', { ok: 'Eliminar', danger: true }))) return; await S().saveSetting('sources', { ...cur, rss: (cur.rss || []).filter((x) => x.id !== el.dataset.id) }); P.refresh(); };

  /* ---------- Automatizaciones ---------- */
  P.views.automatizaciones = () => {
    const rules = P.rules(), lr = P.lastRun('rules'), runs = D().runs.slice().sort((a, b) => (b.started_at || '').localeCompare(a.started_at || '')).slice(0, 30);
    const w = S().canWrite(), pref = P.prefs();
    const srv = serverRun(), srvOk = P.serverActive();
    const browserState = !pref.auto_rules_on_open ? 'PAUSADA' : lr?.status === 'error' ? 'ERROR — REQUIERE ATENCIÓN' : 'ACTIVA';
    const ruleState = (r) => (!r.active ? 'PAUSADA' : lr?.status === 'error' ? 'ERROR — REQUIERE ATENCIÓN' : 'ACTIVA');
    const pr = (k) => lr?.perRule?.find((x) => x.key === k);
    const hist = (k) => runs.filter((x) => x.kind === 'rules').slice(0, 5).map((x) => { const p = x.perRule?.find((y) => y.key === k); return p ? `${fmtDate(C.toLocalDate(x.started_at))}: ${p.created}` : ''; }).filter(Boolean).join(' · ');
    return `<div class="pagehead"><div><h1>Automatizaciones</h1><div class="sub">Crean tareas internas para que decidas. Nunca envían mensajes a las clínicas.</div></div>${w ? `<button class="btn primary" data-act="runRules">${icon('refresh')}Ejecutar ahora</button>` : ''}</div>
      <div class="grid g2"><div class="card"><h3>${icon('bolt')}En la aplicación</h3><p>${U.statusPill(browserState)}</p><p class="small">Revisa las reglas al abrir la app, una vez al día, en un dispositivo con permiso de edición. Última: <b>${lr ? fmtDateTime(lr.started_at) + ' (' + esc(lr.trigger) + ')' : 'nunca'}</b>. Próxima: <b>${pref.auto_rules_on_open ? (lr && C.toLocalDate(lr.started_at) === P.today() ? 'mañana, al abrir la app' : 'al abrir la app') : 'pausada'}</b>.</p>
        ${w ? `<button class="btn sm" data-act="toggleAutoOpen">${pref.auto_rules_on_open ? 'Pausar revisión al abrir' : 'Reanudar revisión al abrir'}</button>` : ''}</div>
      <div class="card"><h3>${icon('clock')}Ejecución programada en servidor (GitHub Actions)</h3><p>${U.statusPill(srvOk ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR')}</p>
        ${srvOk ? `<p class="small">Última ejecución en servidor: <b>${fmtDateTime(srv.started_at)}</b> · ${srv.status === 'ok' ? 'correcta' : 'con errores'}.</p>` : `<p class="small">Para activarla falta: <b>1)</b> base de datos Supabase configurada${S().mode === 'cloud' ? ' ✓' : ' (PENDIENTE DE CONFIGURAR)'}; <b>2)</b> subir el código a un repositorio de GitHub; <b>3)</b> crear los secretos <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code> y <code>PEPPER_WORKSPACE_ID</code>${S().mode === 'cloud' ? ` (este espacio: <code>${esc(S().ws)}</code>)` : ''}; <b>4)</b> habilitar el flujo <code>.github/workflows/automatizacion.yml</code> (diario a las 07:00). Detalle en docs/AUTOMATIZACION.md.</p>`}</div></div>
      <div class="card"><h3>${icon('tasks')}Reglas</h3><div class="tablewrap"><table class="t"><thead><tr><th>Regla</th><th>Estado</th><th class="num">Días</th><th>Última ejecución</th><th>Próxima</th><th>Resultado</th><th>Clínicas afectadas</th><th>Errores</th><th>Historial (tareas creadas)</th><th></th></tr></thead><tbody>
        ${rules.map((r) => { const p = pr(r.key); return `<tr><td><b>${esc(r.key)} · ${esc(r.name)}</b><div class="xs muted">${esc(r.desc.replace('N días', r.days + ' días'))}</div></td><td>${U.statusPill(ruleState(r))}</td><td class="num">${r.days}</td><td class="nowrap">${lr ? fmtDateTime(lr.started_at) : '—'}</td><td class="nowrap">${r.active && pref.auto_rules_on_open ? (lr && C.toLocalDate(lr.started_at) === P.today() ? 'Mañana' : 'Al abrir') : r.active ? 'Manual' : '—'}</td><td>${p ? `${p.created} nuevas · ${p.skipped} ya existían` : '—'}</td><td class="num">${p ? p.affected : '—'}</td><td>${lr?.status === 'error' ? esc(lr.error) : '0'}</td><td class="xs">${hist(r.key) || '—'}</td>
          <td class="nowrap">${w ? `<button class="btn sm" data-act="ruleToggle" data-k="${r.key}">${r.active ? 'Pausar' : 'Activar'}</button><button class="btn sm ghost" data-act="ruleDays" data-k="${r.key}">${icon('edit')}Días</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
        <p class="xs muted mt">Deduplicación: cada regla crea como máximo una tarea por clínica y periodo, y no crea otra mientras la anterior siga abierta. Las clínicas en NO CONTACTAR quedan excluidas de las reglas de contacto.</p></div>
      <div class="card"><h3>${icon('history')}Historial de ejecuciones</h3>${runs.length ? `<div class="tablewrap"><table class="t"><thead><tr><th>Inicio</th><th>Tipo</th><th>Dónde</th><th>Origen</th><th>Estado</th><th class="num">Tareas</th><th>Detalle</th></tr></thead><tbody>${runs.map((x) => `<tr><td class="nowrap">${fmtDateTime(x.started_at)}</td><td>${x.kind === 'rules' ? 'Reglas' : 'Fuentes'}</td><td>${esc(x.where || '')}</td><td>${esc(x.trigger || '')}</td><td>${x.status === 'ok' ? U.pill('Correcta', 'green') : U.pill('ERROR — REQUIERE ATENCIÓN', 'red')}</td><td class="num">${x.created ?? '—'}</td><td class="xs">${esc(x.error || x.summary || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Sin ejecuciones todavía.</p>'}</div>`;
  };
  const saveRules = async (fn) => { const cur = S().setting('rules') || { items: [] }; const items = P.rules().map((r) => ({ key: r.key, days: r.days, active: r.active, ...(cur.items || []).find((x) => x.key === r.key) })); fn(items); await S().saveSetting('rules', { items }); P.refresh(); };
  A.ruleToggle = (el) => saveRules((items) => { const r = items.find((x) => x.key === el.dataset.k); r.active = !(r.active !== false); toast(`Regla ${r.key} ${r.active ? 'activada' : 'pausada'}.`); });
  A.ruleDays = async (el) => {
    const r = P.rules().find((x) => x.key === el.dataset.k);
    const v = await U.ask(`Regla ${r.key} · ${r.name}`, { label: 'Número de días', value: String(r.days), required: true });
    if (v === null) return;
    const n = parseInt(v, 10);
    if (!(n >= 1 && n <= 365)) return toast('Indica un número de días entre 1 y 365.', true);
    await saveRules((items) => { items.find((x) => x.key === r.key).days = n; });
    toast('Regla actualizada.');
  };
  A.toggleAutoOpen = async () => { const p = P.prefs(); await S().saveSetting('prefs', { ...p, auto_rules_on_open: !p.auto_rules_on_open }); P.refresh(); };

  /* ---------- Importaciones ---------- */
  const TARGETS = [
    ['', '— No importar —'], ['name', 'Nombre comercial'], ['legal_name', 'Razón social'], ['cif', 'CIF'], ['internal_id', 'ID interno'], ['pepper_id', 'Código de comercio Pepper'], ['sector', 'Sector'], ['specialties', 'Especialidades'], ['segment', 'Segmento'], ['stage', 'Fase'], ['priority', 'Prioridad'], ['owner', 'Responsable'],
    ['address', 'Dirección'], ['cp', 'Código postal'], ['municipality', 'Municipio'], ['province', 'Provincia'], ['region', 'Comunidad autónoma'], ['lat', 'Latitud'], ['lon', 'Longitud'], ['phone', 'Teléfono'], ['email', 'Correo'], ['web', 'Web'],
    ['contact_name', 'Contacto: nombre'], ['contact_role', 'Contacto: cargo'], ['contact_phone', 'Contacto: teléfono'], ['contact_email', 'Contacto: correo'], ['tags', 'Etiquetas'], ['notes', 'Notas'], ['req_years_activity', 'Años de actividad'], ['req_collegiate_years', 'Años colegiado'], ['source_url', 'Enlace de la fuente'],
  ];
  const GUESS = { name: /^(nombre|clinica|clínica|centro|nombre comercial|establecimiento|denominacion)/, legal_name: /raz[oó]n social|titular|sociedad/, cif: /^(cif|nif|cif\/nif)/, internal_id: /^(id|codigo|código)( interno)?$/, pepper_id: /comercio|pepper/, sector: /^sector|tipo( de)? centro|^actividad$/, specialties: /especialidad/, segment: /segmento|convenio|cartera/, stage: /fase|estado/, priority: /prioridad/, owner: /responsable|comercial/, address: /direcci[oó]n|domicilio|calle/, cp: /^(cp|c\.p\.|codigo postal|código postal|postal)/, municipality: /municipio|localidad|poblaci[oó]n|ciudad/, province: /provincia/, region: /comunidad|ccaa|autonom/, lat: /^lat/, lon: /^(lon|lng)/, phone: /tel[eé]fono|^tel|m[oó]vil|phone/, email: /correo|e-?mail/, web: /web|url|p[aá]gina/, contact_name: /contacto|persona|gerente|director/, contact_role: /cargo|puesto/, tags: /etiqueta|tags/, notes: /nota|observ|coment/, req_years_activity: /a[nñ]os.*actividad|antig/, req_collegiate_years: /colegiad/ };
  const guessCol = (h) => { const n = C.norm(h); for (const [k, re] of Object.entries(GUESS)) if (re.test(n)) return k; return ''; };
  const guessSector = (s) => { const n = C.norm(s); if (/dent|odont|ortodon|implant/.test(n)) return 'Dental'; if (/audi|auditiv|audifon/.test(n)) return 'Audiología'; if (/optometr/.test(n)) return 'Optometría'; if (/optic|optica|gafas/.test(n)) return 'Óptica'; if (/estet|laser|capilar|dermat/.test(n)) return 'Estética'; return n ? 'Otros' : ''; };
  const guessSegment = (s, dflt) => { const n = C.norm(s); if (/strongman/.test(n)) return 'Convenio Strongman'; if (/phibo/.test(n)) return 'Convenio Phibo'; if (/cliente|cartera|pepper/.test(n)) return 'Cliente Pepper'; if (/nueva|captacion/.test(n)) return 'Nueva captación'; return dflt; };
  P.guessSector = guessSector;
  P.app.imp = null;
  P.views.importaciones = (params) => {
    const st = P.app.imp;
    const logs = D().imports.slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
    if (params.target && !st) P.app.impTarget = params.target;
    const target = P.app.impTarget || 'clinics';
    return `<div class="pagehead"><div><h1>Importaciones</h1><div class="sub">CSV o Excel · vista previa · mapeo de columnas · duplicados · registro</div></div></div>
      ${!S().canWrite() ? '<div class="notice warn">Tu rol es de solo lectura: no puedes importar.</div>' : !st ? `<div class="card"><h3>${icon('upload')}1. Elige el archivo</h3><div class="fgrid">
        <div class="fld"><label for="im_t">Destino</label><select id="im_t"><option value="clinics" ${target === 'clinics' ? 'selected' : ''}>Clínicas (cartera, convenios, listados propios)</option><option value="detections" ${target === 'detections' ? 'selected' : ''}>Bandeja de detección (fuentes oficiales para revisar)</option></select></div>
        <div class="fld"><label for="im_seg">Segmento por defecto</label><select id="im_seg">${U.optionsHTML(C.SEGMENTS, 'Nueva captación')}</select></div>
        <div class="fld"><label for="im_src">Origen de los datos *</label><input id="im_src" placeholder="p. ej. Cartera Pepper nov-2026 / Listado Phibo / REGCESS Madrid"></div>
        <div class="fld"><label for="im_f">Archivo (.csv, .xlsx, .xls)</label><input id="im_f" type="file" accept=".csv,.txt,.xlsx,.xls"></div></div>
        <div class="drop mt" id="im_drop">Arrastra aquí el archivo</div><p class="xs muted mt">Importa solo datos profesionales de las clínicas, nunca de pacientes. La primera fila debe contener los nombres de las columnas.</p></div>` : mapping(st)}
      <div class="card"><h3>${icon('history')}Registro de importaciones</h3>${logs.length ? `<div class="tablewrap"><table class="t"><thead><tr><th>Fecha</th><th>Archivo</th><th>Destino</th><th>Origen</th><th class="num">Filas</th><th class="num">Creadas</th><th class="num">Actualizadas</th><th class="num">Fusionadas</th><th class="num">Ignoradas</th><th class="num">Errores</th><th>Por</th></tr></thead><tbody>${logs.map((l) => `<tr><td class="nowrap">${fmtDateTime(l.at)}</td><td>${esc(l.file)}</td><td>${l.target === 'detections' ? 'Bandeja' : 'Clínicas'}</td><td>${esc(l.source)}</td><td class="num">${l.rows}</td><td class="num">${l.created}</td><td class="num">${l.updated}</td><td class="num">${l.merged}</td><td class="num">${l.ignored}</td><td class="num">${l.errors}</td><td>${esc(l.by || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Sin importaciones.</p>'}</div>`;
  };
  function mapping(st) {
    const rows = st.analyzed;
    const cnt = (k) => rows ? rows.filter((r) => r.kind === k).length : 0;
    return `<div class="card"><div class="cardhead"><h3>${icon('import')}2. Mapea las columnas · ${esc(st.file)} (${st.raw.length} filas)</h3><button class="btn sm" data-act="impCancel">Cancelar</button></div>
      <div class="tablewrap"><table class="t"><thead><tr><th>Columna del archivo</th><th>Ejemplo</th><th>Campo del CRM</th></tr></thead><tbody>${st.headers.map((h, i) => `<tr><td><b>${esc(h)}</b></td><td class="small muted">${esc(String(st.raw.find((r) => r[h])?.[h] ?? '').slice(0, 60))}</td><td><select data-map="${i}" aria-label="Campo para ${esc(h)}">${TARGETS.map(([k, l]) => `<option value="${k}" ${st.map[h] === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>
      <div class="mf"><button class="btn primary" data-act="impAnalyze">${icon('search')}Analizar y ver vista previa</button></div></div>
      ${rows ? `<div class="card"><div class="cardhead"><h3>3. Vista previa y duplicados</h3><div class="gap"><span class="pill green">${cnt('new')} nuevas</span><span class="pill red">${cnt('exact')} duplicados exactos</span><span class="pill warn">${cnt('possible')} posibles duplicados</span><span class="pill gray">${cnt('error')} con errores</span></div></div>
        <div class="gap mb"><span class="small muted">Acción para todos los duplicados exactos:</span><button class="btn sm" data-act="impBulk" data-a="ignore">Ignorar</button><button class="btn sm" data-act="impBulk" data-a="update">Actualizar</button><button class="btn sm" data-act="impBulk" data-a="merge">Fusionar</button></div>
        <div class="tablewrap"><table class="t"><thead><tr><th>#</th><th>Clínica</th><th>Ubicación</th><th>Resultado</th><th>Acción</th><th>Cambios</th></tr></thead><tbody>${rows.slice(0, 500).map((r, i) => `<tr><td>${r.line}</td><td><b>${esc(r.rec.name || '(sin nombre)')}</b><div class="xs muted">${esc(r.rec.sector || '')} · ${esc(r.rec.segment || '')}</div></td><td class="small">${esc([r.rec.municipality, r.rec.province].filter(Boolean).join(', '))}</td>
          <td class="small">${r.kind === 'error' ? `<span class="late">${esc(r.errors.join('; '))}</span>` : r.kind === 'exact' ? `${U.pill('Duplicado exacto', 'red')} ${esc(r.match.name)} (${esc(r.match.why.join(', '))})` : r.kind === 'possible' ? `${U.pill('Posible duplicado', 'warn')} ${esc(r.match.name)} (${esc(r.match.why.join(', '))})` : U.pill('Nueva', 'green')}${r.warnings.length ? `<div class="xs" style="color:var(--warn)">${esc(r.warnings.join('; '))}</div>` : ''}</td>
          <td><select data-row="${i}" aria-label="Acción fila ${r.line}" ${r.kind === 'error' ? 'disabled' : ''}>${(r.kind === 'new' ? [['create', 'Crear'], ['ignore', 'Ignorar']] : r.kind === 'error' ? [['ignore', 'Ignorar']] : [['ignore', 'Ignorar'], ['update', 'Actualizar existente'], ['merge', 'Fusionar (solo vacíos)'], ['create', 'Crear nueva']]).map(([k, l]) => `<option value="${k}" ${r.action === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
          <td class="diffv">${(r.action === 'update' || r.action === 'merge') && r.match ? changesFor(r).map((x) => `${esc(x.label)}: <del>${esc(String(x.from || '∅'))}</del> → <ins>${esc(String(x.to))}</ins>`).join('<br>') || '<span class="muted">Sin cambios</span>' : ''}</td></tr>`).join('')}</tbody></table></div>${rows.length > 500 ? `<p class="small muted">Se muestran 500 de ${rows.length} filas; la acción elegida en bloque se aplica a todas.</p>` : ''}
        <div class="mf"><button class="btn" data-act="impCancel">Cancelar</button><button class="btn primary" data-act="impRun">${icon('check')}4. Importar</button></div></div>` : ''}`;
  }
  const FIELD_LABEL = Object.fromEntries(TARGETS);
  function buildRec(row, st) {
    const rec = { contacts: [] }, ct = {};
    st.headers.forEach((h) => { const k = st.map[h]; if (!k) return; let v = row[h]; if (v === null || v === undefined) return; v = typeof v === 'string' ? v.trim() : v; if (v === '') return; if (k.startsWith('contact_')) ct[k.slice(8)] = String(v); else rec[k] = v; });
    if (rec.cp !== undefined) rec.cp = String(rec.cp).replace(/\D/g, '').padStart(5, '0').slice(0, 5);
    if (rec.sector) rec.sector = C.SECTORS.includes(rec.sector) ? rec.sector : guessSector(rec.sector);
    rec.segment = rec.segment ? guessSegment(rec.segment, st.segment) : st.segment;
    if (rec.stage && !C.ALL_STAGES.includes(rec.stage)) rec.stage = C.ALL_STAGES.find((s) => C.norm(s) === C.norm(rec.stage)) || '';
    if (rec.priority && !C.PRIORITIES.includes(rec.priority)) rec.priority = C.PRIORITIES.find((s) => C.norm(s) === C.norm(rec.priority)) || '';
    ['lat', 'lon', 'req_years_activity', 'req_collegiate_years'].forEach((k) => { if (rec[k] !== undefined) rec[k] = P.parseNum(rec[k]); });
    ['specialties', 'tags'].forEach((k) => { if (rec[k] !== undefined) rec[k] = String(rec[k]).split(/[,;|]/).map((x) => x.trim()).filter(Boolean); });
    ['phone', 'cif', 'internal_id', 'pepper_id'].forEach((k) => { if (rec[k] !== undefined) rec[k] = String(rec[k]); });
    if (ct.name || ct.phone || ct.email) rec.contacts = [{ id: P.uid('ct'), name: ct.name || '', role: ct.role || '', phone: ct.phone || '', email: ct.email || '', primary: true }];
    const t = C.classifyTerritory(rec); if (t.province) rec.province = t.province; if (t.region) rec.region = t.region;
    return rec;
  }
  function changesFor(r) {
    const cur = S().find('clinics', r.match.id); if (!cur) return [];
    const out = [];
    Object.entries(r.rec).forEach(([k, v]) => {
      if (k === 'contacts' || k === 'pepper_id') return;
      const a = Array.isArray(cur[k]) ? cur[k].join(', ') : cur[k] ?? '', b = Array.isArray(v) ? v.join(', ') : v;
      if (String(a) === String(b) || b === '' || b === null) return;
      if (r.action === 'merge' && a !== '' && a !== null && !(Array.isArray(cur[k]) && !cur[k].length)) return;
      out.push({ field: k, label: FIELD_LABEL[k] || k, from: a, to: b });
    });
    const nc = r.rec.contacts[0];
    if (nc && !(cur.contacts || []).some((x) => (nc.email && C.emailKey(x.email) === C.emailKey(nc.email)) || (nc.phone && C.phoneKey(x.phone) === C.phoneKey(nc.phone)) || (nc.name && C.norm(x.name) === C.norm(nc.name)))) out.push({ field: 'contacts', label: 'Contacto nuevo', from: '', to: nc.name || nc.email || nc.phone });
    if (r.rec.pepper_id && r.rec.pepper_id !== cur.affiliation?.pepper_id && (r.action === 'update' || !cur.affiliation?.pepper_id)) out.push({ field: 'pepper_id', label: 'Código Pepper', from: cur.affiliation?.pepper_id || '', to: r.rec.pepper_id });
    return out;
  }
  P.importAnalyze = (st) => {
    const pool = st.target === 'detections' ? D().clinics.concat(D().detections.filter((d) => d.status !== 'Descartado')) : D().clinics;
    const seen = [];
    st.analyzed = st.raw.map((row, i) => {
      const rec = buildRec(row, st);
      const errors = [], warnings = [];
      if (!rec.name) errors.push('Falta el nombre');
      if (rec.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec.email)) warnings.push('Correo no válido (se ignorará)');
      if (rec.cp && !/^\d{5}$/.test(rec.cp)) warnings.push('CP no válido');
      if ((rec.lat !== undefined || rec.lon !== undefined) && !C.project(rec.lat, rec.lon)) { warnings.push('Coordenadas fuera de España (se ignorarán)'); delete rec.lat; delete rec.lon; }
      if (rec.phone && !C.phoneKey(rec.phone)) warnings.push('Teléfono incompleto');
      if (rec.name && !rec.region) warnings.push('Sin comunidad autónoma (falta CP o provincia)');
      if (/\b\d{8}[A-Z]\b/i.test(JSON.stringify(rec))) warnings.push('Posible DNI en los datos: revisa que no haya datos de pacientes');
      if (warnings.some((w) => w.startsWith('Correo'))) delete rec.email;
      let kind = errors.length ? 'error' : 'new', match = null;
      if (!errors.length) {
        const d = C.findDuplicates(rec, pool.concat(seen));
        if (d.exact.length) { kind = 'exact'; match = d.exact[0]; } else if (d.possible.length) { kind = 'possible'; match = d.possible[0]; }
        if (match && seen.some((x) => x.id === match.id)) { match = { ...match, name: match.name + ' (fila anterior del archivo)' }; }
      }
      const tmpId = 'imp-' + i; seen.push({ ...rec, id: tmpId });
      const inFile = match && match.id.startsWith('imp-');
      const inDet = match && !inFile && !S().find('clinics', match.id);
      return { line: i + 2, rec, errors, warnings, kind, match, action: kind === 'new' ? 'create' : 'ignore', inFile, inDet };
    });
    return st.analyzed;
  };
  P.importRun = async (st) => {
    const res = { created: 0, updated: 0, merged: 0, ignored: 0, errors: 0 }, details = [];
    const newClinics = [], newDets = [], hist = [];
    for (const r of st.analyzed) {
      if (r.kind === 'error') { res.errors++; details.push({ line: r.line, name: r.rec.name || '', action: 'error', note: r.errors.join('; ') }); continue; }
      let action = r.action;
      if ((action === 'update' || action === 'merge') && (r.inFile || r.inDet || st.target === 'detections')) action = action === 'merge' || action === 'update' ? 'ignore' : action;
      if (action === 'ignore') { res.ignored++; details.push({ line: r.line, name: r.rec.name, action }); continue; }
      if (st.target === 'detections' && action === 'create') {
        newDets.push({ id: P.uid('dt'), ...r.rec, status: 'Pendiente de revisión', source: st.source, detected_at: new Date().toISOString(), by: S().user?.name, import_file: st.file }); res.created++; details.push({ line: r.line, name: r.rec.name, action }); continue;
      }
      if (action === 'create') {
        const { pepper_id, ...rest } = r.rec;
        const c = P.newClinic({ ...rest, stage: rest.stage || (rest.segment === 'Cliente Pepper' ? 'Alta activa' : 'Prospecto'), priority: rest.priority || 'Media', source: st.source, verify_state: 'No verificado', affiliation: { form_sent_at: '', docs_pending: [], started_at: '', active_at: '', pepper_id: pepper_id || '', notes: '' } });
        if (!rest.phone && c.contacts[0]?.phone) c.phone = '';
        newClinics.push(c);
        hist.push({ id: P.uid('hi'), clinic_id: c.id, at: new Date().toISOString(), by: S().user?.name || '', kind: 'alta', summary: `Importada desde «${st.file}» (origen: ${st.source}, fila ${r.line})` });
        res.created++; details.push({ line: r.line, name: r.rec.name, action, id: c.id }); continue;
      }
      const cur = JSON.parse(JSON.stringify(S().find('clinics', r.match.id)));
      const ch = changesFor({ ...r, action });
      ch.forEach((x) => {
        if (x.field === 'contacts') { cur.contacts = cur.contacts || []; const nc = { ...r.rec.contacts[0], primary: !cur.contacts.length }; cur.contacts.push(nc); }
        else if (x.field === 'pepper_id') cur.affiliation = { ...(cur.affiliation || {}), pepper_id: r.rec.pepper_id };
        else cur[x.field] = r.rec[x.field];
      });
      if (ch.length) { await P.saveClinic(cur); await P.log(cur.id, 'importacion', `${action === 'update' ? 'Actualizada' : 'Fusionada'} desde «${st.file}» (fila ${r.line})`, { changes: ch }); }
      res[action === 'update' ? 'updated' : 'merged']++; details.push({ line: r.line, name: r.rec.name, action, id: cur.id, changes: ch.length });
    }
    if (newClinics.length) await S().saveMany('clinics', newClinics);
    if (hist.length) await S().saveMany('history', hist);
    if (newDets.length) await S().saveMany('detections', newDets);
    const log = { id: P.uid('im'), at: new Date().toISOString(), by: S().user?.name || '', file: st.file, target: st.target, source: st.source, rows: st.analyzed.length, ...res, map: st.map, details: details.slice(0, 2000) };
    await S().save('imports', log);
    await S().audit('importación', `${st.file}: ${res.created} creadas, ${res.updated} actualizadas, ${res.merged} fusionadas, ${res.ignored} ignoradas, ${res.errors} errores`);
    P.bump();
    return log;
  };
  async function readFile(file) {
    const name = file.name.toLowerCase();
    if (/\.(xlsx|xls)$/.test(name)) {
      if (!window.XLSX) throw new Error('La librería de Excel no se ha cargado.');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
    }
    let text = await file.text();
    if (text.includes('\uFFFD')) { const buf = await file.arrayBuffer(); text = new TextDecoder('windows-1252').decode(buf); }
    return P.parseCSV(text);
  }
  P.startImport = async (file, opts) => {
    if (!opts.source) throw new Error('Indica el origen de los datos (obligatorio para el registro RGPD).');
    if (file.size > 20 * 1024 * 1024) throw new Error('El archivo supera 20 MB.');
    const raw = await readFile(file);
    if (!raw.length) throw new Error('El archivo no tiene filas de datos.');
    if (raw.length > 20000) throw new Error('Máximo 20.000 filas por importación.');
    const headers = Object.keys(raw[0]);
    const used = new Set(), map = {};
    headers.forEach((h) => { const g = guessCol(h); if (g && !used.has(g)) { map[h] = g; used.add(g); } else map[h] = ''; });
    P.app.imp = { file: file.name, raw, headers, map, target: opts.target, segment: opts.segment, source: opts.source, analyzed: null };
    P.rerender();
  };
  P.after.importaciones = () => {
    const fi = document.getElementById('im_f'), drop = document.getElementById('im_drop');
    const go = (file) => P.startImport(file, { target: document.getElementById('im_t').value, segment: document.getElementById('im_seg').value, source: document.getElementById('im_src').value.trim() }).catch((e) => { toast(e.message, true); if (fi) fi.value = ''; });
    if (fi) fi.onchange = () => fi.files[0] && go(fi.files[0]);
    if (drop) { drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); e.dataTransfer.files[0] && go(e.dataTransfer.files[0]); }; }
    const tsel = document.getElementById('im_t'); if (tsel) tsel.onchange = () => (P.app.impTarget = tsel.value);
    document.querySelectorAll('[data-map]').forEach((s) => (s.onchange = () => { const st = P.app.imp; st.map[st.headers[+s.dataset.map]] = s.value; st.analyzed = null; }));
    document.querySelectorAll('[data-row]').forEach((s) => (s.onchange = () => { P.app.imp.analyzed[+s.dataset.row].action = s.value; P.rerender(); }));
  };
  A.impCancel = () => { P.app.imp = null; P.rerender(); };
  A.impAnalyze = () => {
    const st = P.app.imp;
    const vals = Object.values(st.map).filter(Boolean);
    if (!vals.includes('name')) return toast('Asigna al menos la columna «Nombre comercial».', true);
    const dupl = vals.filter((v, i) => vals.indexOf(v) !== i);
    if (dupl.length) return toast(`Hay dos columnas asignadas al mismo campo: ${FIELD_LABEL[dupl[0]]}.`, true);
    P.importAnalyze(st); P.rerender();
  };
  A.impBulk = (el) => { P.app.imp.analyzed.forEach((r) => { if (r.kind === 'exact') r.action = el.dataset.a; }); P.rerender(); };
  A.impRun = async () => {
    const st = P.app.imp;
    const n = st.analyzed.filter((r) => r.action !== 'ignore' && r.kind !== 'error').length;
    if (!(await U.confirmBox(`Se procesarán ${n} filas (${st.analyzed.length - n} se ignoran). ¿Importar?`, { ok: 'Importar' }))) return;
    const log = await P.importRun(st);
    P.app.imp = null;
    toast(`Importación completada: ${log.created} creadas, ${log.updated} actualizadas, ${log.merged} fusionadas, ${log.ignored} ignoradas, ${log.errors} con errores.`);
    P.refresh();
  };
})();
