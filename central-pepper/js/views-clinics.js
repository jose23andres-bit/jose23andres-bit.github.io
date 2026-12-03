/* Clínicas: listado (tarjetas, tabla, embudo), ficha con pestañas y formularios. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc, fmtDate, fmtDateTime, eur } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});

  /* ---------- Piezas comunes ---------- */
  P.scoreRing = (c) => {
    const s = P.score(c);
    const icon = C.SECTOR_ICON[c.sector] || '🏥';
    const col = C.SECTOR_COLOR[c.sector] || '#FF3333';
    return `<div class="scorering-wrap"><span class="sec-emoji" style="--sc:${esc(col)}" title="${esc(c.sector || '')}">${icon}</span><span class="scorering" style="--p:${s.score};--sc:${esc(col)}" title="Potencial ${s.score}/100 (no es una probabilidad)"><span>${s.score}</span></span></div>`;
  };
  P.loc = (c) => [c.municipality, c.province].filter(Boolean).join(', ') || 'Sin ubicación';
  P.contactBtns = (c, sm = true) => {
    const b = P.blocked(c), ph = C.phoneOf(c), em = C.emailOf(c);
    const dis = (x) => (b || !x ? 'disabled' : '');
    const t = b ? 'title="NO CONTACTAR"' : '';
    return `<button class="btn ${sm ? 'sm' : ''}" data-act="call" data-id="${esc(c.id)}" ${dis(ph)} ${t}>${icon('phone')}Llamar</button><button class="btn ${sm ? 'sm' : ''}" data-act="email" data-id="${esc(c.id)}" ${dis(em)} ${t}>${icon('mail')}Correo</button><button class="btn ${sm ? 'sm' : ''}" data-act="whatsapp" data-id="${esc(c.id)}" ${dis(ph)} ${t}>${icon('whatsapp')}WhatsApp</button>`;
  };
  const sectorClass = (s) => ({ Dental: 'sector-dental', 'Audiología': 'sector-audiologia', 'Óptica': 'sector-optica', 'Estética': 'sector-estetica', 'Optometría': 'sector-optometria' }[s] || '');

  P.clinicCard = (c) => {
    const r = P.req(c), b = P.blocked(c);
    const na = c.next_action_date ? `<span class="${c.next_action_date < P.today() ? 'late' : ''}">${icon('clock').replace('<svg', '<svg style="width:13px;height:13px;vertical-align:-2px"')} ${esc(c.next_action || 'Próxima acción')} · ${fmtDate(c.next_action_date)}</span>` : '';
    const secClass = sectorClass(c.sector);
    return `<article class="cl ${b ? 'blocked' : ''}" data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0" aria-label="Abrir ${esc(c.name)}">
      <div class="top">${P.scoreRing(c)}<div class="grow" style="min-width:0"><h3 class="ellipsis">${esc(c.name || '(sin nombre)')}</h3><div class="meta">${esc(P.loc(c))}</div></div>${U.prioPill(c.priority)}</div>
      <div class="gap">${`<span class="pill ${secClass}">${C.SECTOR_ICON[c.sector] || ''} ${esc(c.sector || '')}</span>`}${U.segPill(c.segment)}${U.stagePill(c.stage)}${U.reqPill(r)}${b ? U.pill('NO CONTACTAR', 'red') : ''}${c.verify_state !== 'Verificado' ? U.pill('NO VERIFICADO', 'warn') : ''}</div>
      ${na ? `<div class="meta">${na}</div>` : ''}
      <div class="acts">${P.contactBtns(c)}</div></article>`;
  };

  /* ---------- Listado ---------- */
  P.views.clinicas = (params) => {
    if (params.quick && P.QUICK[params.quick] && P.app._lastQuick !== params.quick) { P.app.filters = { ...P.emptyFilters(), quick: params.quick }; P.app._lastQuick = params.quick; }
    if (params.q === 'atascadas') P.app.filters = { ...P.emptyFilters(), quick: 'atascadas' };
    if (params.region && P.app._lastRegion !== params.region) { P.app.filters = { ...P.emptyFilters(), region: params.region, segment: params.segment || '', stage: params.stage || '', province: params.province || '' }; P.app._lastRegion = params.region; }
    const f = P.app.filters, all = D().clinics;
    const list = P.filterClinics(all, f);
    const view = P.app.view;
    const fav = (S().setting('favorites')?.items) || [];
    const sel = (k, opts, blank) => `<select data-f="${k}" aria-label="${esc(blank)}">${U.optionsHTML(opts, f[k], blank)}</select>`;
    let body;
    if (!all.length) body = emptyOnboarding();
    else if (!list.length) body = U.emptyState('search', 'Ninguna clínica coincide con los filtros. <button class="btn sm" data-act="clearFilters">Quitar filtros</button>');
    else if (view === 'table') body = clinicTable(list);
    else if (view === 'kanban') body = kanban(list);
    else body = `<div class="cards">${list.slice(0, 300).map(P.clinicCard).join('')}</div>${list.length > 300 ? `<p class="muted small center mt">Se muestran 300 de ${list.length}. Afina los filtros o usa la vista Tabla.</p>` : ''}`;
    return `<div class="pagehead"><div><h1>Clínicas</h1><div class="sub">${list.length} de ${all.length} · ordenadas por ${({ score: 'potencial', priority: 'prioridad', name: 'nombre', next: 'próxima acción', recent: 'última modificación', stage: 'fase' })[f.sort]}</div></div>
      <div class="gap"><div class="seg" role="tablist" aria-label="Vista">${[['cards', 'Tarjetas'], ['table', 'Tabla'], ['kanban', 'Embudo']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-act="setView" data-v="${k}">${l}</button>`).join('')}</div>
      ${S().canWrite() ? `<button class="btn primary" data-act="newClinic">${icon('plus')}Nueva</button>` : ''}<button class="btn" data-act="exportClinicsCSV">${icon('download')}CSV</button></div></div>
      <div class="chips" aria-label="Filtros rápidos">${f.quick || f.q || activeCount(f) ? `<button class="chip" data-act="clearFilters">${icon('x').replace('<svg', '<svg style="width:14px;height:14px"')}Quitar filtros</button>` : ''}${Object.entries(P.QUICK).map(([k, q]) => `<button class="chip ${f.quick === k ? 'on' : ''}" data-act="quick" data-k="${k}">${esc(q.l)}<span class="n">${all.filter(q.f).length}</span></button>`).join('')}</div>
      <div class="toolbar"><div class="sbox">${icon('search')}<input type="search" id="cq" value="${esc(f.q)}" placeholder="Nombre, CIF, municipio, contacto, teléfono…" aria-label="Buscar clínicas"></div>
        <select data-f="sort" aria-label="Ordenar">${[['score', 'Potencial'], ['priority', 'Prioridad'], ['next', 'Próxima acción'], ['recent', 'Recientes'], ['name', 'Nombre'], ['stage', 'Fase']].map(([k, l]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>Orden: ${l}</option>`).join('')}</select>
        <button class="btn" data-act="toggleFilters">${icon('funnel')}Filtros${activeCount(f) ? ` (${activeCount(f)})` : ''}</button><button class="btn" data-act="saveFavorite" title="Guardar los filtros actuales como favorito">${icon('star')}<span class="hide-m">Guardar filtro</span></button></div>
      <div class="filters ${P.app.showFilters || activeCount(f) ? '' : 'hidden'}" id="filters">
        ${sel('sector', C.SECTORS, 'Sector: todos')}${sel('segment', C.SEGMENTS, 'Segmento: todos')}${sel('stage', C.ALL_STAGES, 'Fase: todas')}${sel('priority', C.PRIORITIES, 'Prioridad: todas')}
        ${sel('region', C.REGION_NAMES, 'Comunidad: todas')}${sel('province', f.region ? C.REGIONS[f.region] : C.PROVINCES, 'Provincia: todas')}${sel('owner', P.owners(), 'Responsable: todos')}${sel('verify', ['Verificado', 'No verificado'], 'Verificación: todas')}
        ${sel('req', ['CUMPLE', 'NO CUMPLE', 'PENDIENTE DE VERIFICAR'], 'Requisito: todos')}${sel('tag', P.allTags(), 'Etiqueta: todas')}
        <button class="btn" data-act="clearFilters">Quitar filtros</button></div>
      ${fav.length ? `<div class="chips wrap"><span class="muted small" style="align-self:center">Favoritos:</span>${fav.map((x) => `<span class="chip" style="padding-right:4px"><span data-act="applyFavorite" data-id="${esc(x.id)}" role="button" tabindex="0">${icon('star').replace('<svg', '<svg style="width:13px;height:13px"')} ${esc(x.name)}</span><button class="btn ghost icon sm" data-act="delFavorite" data-id="${esc(x.id)}" aria-label="Eliminar favorito ${esc(x.name)}" style="width:24px;min-height:24px">${icon('x')}</button></span>`).join('')}</div>` : ''}
      ${body}`;
  };
  const activeCount = (f) => ['sector', 'segment', 'stage', 'priority', 'region', 'province', 'owner', 'verify', 'req', 'tag'].filter((k) => f[k]).length;
  function emptyOnboarding() {
    return `<div class="card"><h2>${icon('clinic')}Aún no hay clínicas en esta vista</h2><p class="muted">Si acabas de entrar, es posible que los datos estén cargando. Espera un momento y recarga la página.</p>
      <ol class="steps mt"><li><b>Recarga la página</b>: los ${esc(P.today ? '' : '')}${icon('refresh').replace('<svg','<svg style="width:14px;height:14px;vertical-align:-2px"')} datos pueden tardar unos segundos en sincronizarse la primera vez.</li>
      <li><b>Quita los filtros activos</b> pulsando «Quitar filtros» arriba — puede que tengas un filtro de comunidad o sector activo.</li>
      <li><b>Importa tu cartera Pepper</b> y los listados de Strongman y Phibo en <a href="#/importaciones">Importaciones</a>.</li></ol>
      <div class="gap">${S().canWrite() ? `<button class="btn primary" data-act="newClinic">${icon('plus')}Nueva clínica</button><a class="btn" href="#/importaciones">${icon('import')}Importar</a>` : ''}<button class="btn" onclick="location.reload()">${icon('refresh')}Recargar</button></div></div>`;
  }
  function clinicTable(list) {
    return `<div class="tablewrap"><table class="t"><thead><tr><th>Clínica</th><th class="num">Pot.</th><th>Sector</th><th>Segmento</th><th>Fase</th><th>Prioridad</th><th>Requisito</th><th>Ubicación</th><th>Teléfono</th><th>Próxima acción</th></tr></thead><tbody>
      ${list.map((c) => `<tr class="click" data-act="openClinic" data-id="${esc(c.id)}"><td><b>${esc(c.name)}</b>${P.blocked(c) ? ' ' + U.pill('NO CONTACTAR', 'red') : ''}</td><td class="num">${P.score(c).score}</td><td>${esc(c.sector)}</td><td>${U.segPill(c.segment)}</td><td>${U.stagePill(c.stage)}</td><td>${U.prioPill(c.priority)}</td><td>${U.reqPill(P.req(c))}</td><td>${esc(P.loc(c))}</td><td class="nowrap">${esc(C.phoneOf(c))}</td><td class="${c.next_action_date && c.next_action_date < P.today() ? 'late' : ''}">${c.next_action_date ? fmtDate(c.next_action_date) + ' · ' : ''}${esc(c.next_action || '')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function kanban(list) {
    const cols = C.STAGES.concat(['Pendiente de verificación']);
    return `<p class="muted small">Arrastra una tarjeta a otra fase (ordenador) o usa «Mover» (móvil). Cada cambio pide el motivo y queda en el historial.</p><div class="kanban" id="kanban">${cols.map((st) => { const items = list.filter((c) => c.stage === st); return `<div class="kcol" data-stage="${esc(st)}"><h4><span>${esc(st)}</span><span class="muted">${items.length}</span></h4>${items.slice(0, 80).map((c) => `<div class="kcard" draggable="${S().canWrite()}" data-id="${esc(c.id)}"><b data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0">${esc(c.name)}</b><small>${esc(c.segment)} · ${esc(c.municipality || '')}</small><div class="gap" style="margin-top:6px">${U.prioPill(c.priority)}<span class="pill">${P.score(c).score}</span>${S().canWrite() ? `<button class="btn sm ghost" data-act="stageDialog" data-id="${esc(c.id)}">Mover</button>` : ''}</div></div>`).join('')}${items.length > 80 ? `<small class="muted">+${items.length - 80} más</small>` : ''}</div>`; }).join('')}</div>`;
  }
  P.bindKanban = (root) => {
    const k = root.querySelector('#kanban'); if (!k) return;
    k.querySelectorAll('.kcard[draggable=true]').forEach((el) => el.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', el.dataset.id)));
    k.querySelectorAll('.kcol').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', (e) => { e.preventDefault(); col.classList.remove('over'); const c = S().find('clinics', e.dataTransfer.getData('text/plain')); if (c && c.stage !== col.dataset.stage) P.stageDialog(c, col.dataset.stage); });
    });
  };
  P.after.clinicas = () => {
    const q = document.getElementById('cq');
    q && q.addEventListener('input', P.debounce(() => { P.app.filters.q = q.value; const pos = q.selectionStart; P.rerender(); const n = document.getElementById('cq'); n.focus(); n.setSelectionRange(pos, pos); }, 250));
    document.querySelectorAll('[data-f]').forEach((s) => s.addEventListener('change', () => { P.app.filters[s.dataset.f] = s.value; if (s.dataset.f === 'region') P.app.filters.province = ''; P.rerender(); }));
    P.bindKanban(document);
  };
  A.setView = (el) => { P.app.view = el.dataset.v; localStorage.setItem('pp_view', el.dataset.v); P.rerender(); };
  A.quick = (el) => { P.app.filters.quick = P.app.filters.quick === el.dataset.k ? '' : el.dataset.k; P.rerender(); };
  A.clearFilters = () => { P.app.filters = { ...P.emptyFilters(), sort: P.app.filters.sort }; P.app._lastQuick = P.app._lastRegion = undefined; if (location.hash.includes('?')) location.hash = '#/clinicas'; else P.rerender(); };
  A.toggleFilters = () => { P.app.showFilters = !P.app.showFilters; document.getElementById('filters')?.classList.toggle('hidden'); };
  A.saveFavorite = async () => {
    const name = await U.ask('Guardar filtro favorito', { label: 'Nombre del filtro', required: true });
    if (!name) return;
    const cur = S().setting('favorites') || { items: [] };
    await S().saveSetting('favorites', { items: [...(cur.items || []), { id: P.uid('fv'), name, filters: { ...P.app.filters } }] });
    toast('Filtro guardado en favoritos.'); P.rerender();
  };
  A.applyFavorite = (el) => { const f = (S().setting('favorites')?.items || []).find((x) => x.id === el.dataset.id); if (f) { P.app.filters = { ...P.emptyFilters(), ...f.filters }; P.rerender(); } };
  A.delFavorite = async (el) => { const cur = S().setting('favorites') || { items: [] }; await S().saveSetting('favorites', { items: cur.items.filter((x) => x.id !== el.dataset.id) }); P.rerender(); };
  A.exportClinicsCSV = () => P.exportClinics(P.filterClinics(D().clinics, P.app.filters));

  P.views.embudo = () => {
    const all = D().clinics;
    const n = (st) => all.filter((c) => c.stage === st).length;
    const max = Math.max(1, ...C.STAGES.map(n));
    return `<div class="pagehead"><div><h1>Embudo de captación</h1><div class="sub">${all.length} clínicas · ${all.filter((c) => P.ACTIVE_STAGES.includes(c.stage)).length} con alta activa o con operaciones</div></div></div>
      <div class="card mb"><div class="funnelbar">${C.STAGES.map((st) => `<button class="fb" data-act="funnelStage" data-stage="${esc(st)}"><span>${esc(st)}</span><span class="bar"><i style="width:${(n(st) / max) * 100}%"></i></span><span class="n">${n(st)}</span></button>`).join('')}</div>
      <p class="small muted mt">Otros estados: ${C.EXTRA_STATES.map((s) => `${esc(s)} ${n(s)}`).join(' · ')}</p></div>
      ${all.length ? kanban(all.filter((c) => !['Descartada', 'No contactar'].includes(c.stage))) : emptyOnboarding()}`;
  };
  P.after.embudo = () => {
    P.bindKanban(document);
  };

  A.funnelStage = (el) => { P.app.filters = { ...P.emptyFilters(), stage: el.dataset.stage }; P.app.view = 'cards'; location.hash = '#/clinicas'; };

  /* ---------- Cambio de fase ---------- */
  P.stageDialog = (c, to) => new Promise((res) => {
    const m = U.overlay(`<h2>Cambiar fase</h2><p class="muted small">${esc(c.name)} · fase actual: <b>${esc(c.stage)}</b></p><form class="fgrid">
      <div class="fld full"><label for="sd_to">Nueva fase</label><select id="sd_to" name="to">${U.optionsHTML(C.ALL_STAGES, to || c.stage)}</select></div>
      <div class="fld full"><label for="sd_r">Motivo *</label><textarea id="sd_r" name="reason" required placeholder="Por qué cambia de fase (queda en el historial)"></textarea></div>
      <div class="fld full help">El historial registra fase anterior y nueva, fecha y hora, usuario y motivo, y no se puede borrar.</div>
      <div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Cambiar fase</button></div></form>`, { onClose: () => res(null) });
    const f = m.ov.querySelector('form');
    m.ov.querySelector('[data-x]').onclick = () => m.close();
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!f.reason.value.trim()) { f.reason.classList.add('invalid'); f.reason.focus(); return; }
      if (f.to.value === c.stage) { toast('Elige una fase distinta.', true); return; }
      try { const r = await P.changeStage(c, f.to.value, f.reason.value.trim()); toast(`Fase cambiada a «${f.to.value}».`); res(r); m.close(); P.refresh(); } catch (err) { toast(err.message, true); }
    };
  });
  A.stageDialog = (el) => P.stageDialog(S().find('clinics', el.dataset.id));

  /* ---------- Alta rápida ---------- */
  const NEW_FIELDS = [
    { k: 'name', l: 'Nombre comercial', t: 'text', req: true, full: true }, { k: 'sector', l: 'Sector', t: 'select', o: C.SECTORS }, { k: 'segment', l: 'Segmento', t: 'select', o: C.SEGMENTS },
    { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'email', l: 'Correo', t: 'email' }, { k: 'contact_name', l: 'Persona de contacto', t: 'text' }, { k: 'contact_role', l: 'Cargo', t: 'text' },
    { k: 'cp', l: 'Código postal', t: 'text' }, { k: 'municipality', l: 'Municipio', t: 'text' }, { k: 'priority', l: 'Prioridad', t: 'select', o: C.PRIORITIES }, { k: 'source', l: 'Origen del dato', t: 'text' },
  ];
  A.newClinic = () => {
    if (!S().canWrite()) return toast('Tu rol es de solo lectura.', true);
    const base = P.newClinic({ priority: 'Media' });
    const m = U.overlay(`<h2>Nueva clínica</h2><form class="fgrid" novalidate>${NEW_FIELDS.map((f) => U.fieldHTML(f, f.k === 'source' ? 'Alta manual' : base[f.k] ?? '')).join('')}
      <div class="fld full" id="dupbox"></div><div class="fld full help">Registra solo datos profesionales de la clínica. No guardes datos de pacientes.</div>
      <div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Crear y abrir ficha</button></div></form>`, { wide: true });
    const f = m.ov.querySelector('form');
    m.ov.querySelector('[data-x]').onclick = m.close;
    const dupCheck = () => {
      const v = U.readForm(f, NEW_FIELDS);
      const d = C.findDuplicates({ ...v, contacts: [] }, D().clinics);
      m.ov.querySelector('#dupbox').innerHTML = d.exact.length || d.possible.length ? `<div class="notice ${d.exact.length ? 'bad' : 'warn'}"><b>${d.exact.length ? 'Duplicado exacto' : 'Posible duplicado'}:</b> ${[...d.exact, ...d.possible].slice(0, 3).map((x) => `<a href="#" data-dup="${esc(x.id)}">${esc(x.name)}</a> (${esc(x.why.join(', '))})`).join(' · ')}</div>` : '';
      m.ov.querySelectorAll('[data-dup]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); m.close(); P.openClinic(a.dataset.dup); }));
      return d;
    };
    f.addEventListener('change', dupCheck);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = U.readForm(f, NEW_FIELDS);
      if (!v.name) { f.name.classList.add('invalid'); f.name.focus(); return; }
      if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { f.email.classList.add('invalid'); return toast('El correo no es válido.', true); }
      const d = dupCheck();
      if (d.exact.length && !(await U.confirmBox(`Ya existe «${d.exact[0].name}» con el mismo ${d.exact[0].why.join(' y ')}. ¿Crear de todos modos?`, { ok: 'Crear igualmente' }))) return;
      const c = { ...base, name: v.name, sector: v.sector, segment: v.segment, phone: v.phone, email: v.email, cp: v.cp, municipality: v.municipality, priority: v.priority, source: v.source || 'Alta manual' };
      if (v.contact_name || v.phone || v.email) c.contacts = [{ id: P.uid('ct'), name: v.contact_name, role: v.contact_role, phone: v.phone, email: v.email, primary: true }];
      await P.saveClinic(c);
      m.close(); toast('Clínica creada.'); P.refresh(); P.openClinic(c.id, 'datos');
    };
  };

  /* ---------- Ficha ---------- */
  const TABS = [['resumen', 'Resumen'], ['datos', 'Datos generales'], ['contactos', 'Contactos'], ['actividad', 'Actividad'], ['operaciones', 'Operaciones'], ['afiliacion', 'Afiliación'], ['convenios', 'Convenios'], ['documentacion', 'Documentación'], ['tareas', 'Tareas'], ['historial', 'Historial']];
  let drawer = null, dState = { id: null, tab: 'resumen', dirty: false };
  P.openClinic = (id, tab = 'resumen') => {
    const c = S().find('clinics', id);
    if (!c) return toast('La clínica ya no existe.', true);
    dState = { id, tab, dirty: false };
    if (!drawer) drawer = U.overlay('<div id="dwr"></div>', { drawer: true, onClose: () => { drawer = null; }, guard: async () => !dState.dirty || U.confirmBox('Hay cambios sin guardar en la ficha. ¿Salir sin guardar?', { ok: 'Salir sin guardar', danger: true }) });
    renderDrawer();
  };
  P.closeDrawer = (force) => { if (drawer) { if (force) drawer.close(); else drawer.tryClose(); } };
  P.refreshDrawer = () => { if (drawer && !dState.dirty) { if (!S().find('clinics', dState.id)) { drawer.close(); return; } renderDrawer(); } };
  A.openClinic = (el) => P.openClinic(el.dataset.id, el.dataset.tab || 'resumen');
  A.dtab = async (el) => { if (dState.dirty && !(await U.confirmBox('Hay cambios sin guardar. ¿Cambiar de pestaña sin guardar?', { ok: 'Descartar cambios', danger: true }))) return; dState.tab = el.dataset.tab; dState.dirty = false; renderDrawer(); };
  A.closeDrawer = () => P.closeDrawer();
  function renderDrawer() {
    const c = S().find('clinics', dState.id);
    const root = drawer.el.querySelector('#dwr') || drawer.el;
    const w = S().canWrite();
    root.innerHTML = `<div class="dhead"><div class="gap between"><div style="min-width:0" class="grow"><div class="eyebrow">${esc(c.sector || '')} · ${esc(c.segment || '')}</div><h2>${esc(c.name)}</h2><div class="muted small">${esc(P.loc(c))}${c.region ? ' · ' + esc(c.region) : ''}</div></div>${P.scoreRing(c)}<button class="btn icon" data-act="closeDrawer" aria-label="Cerrar ficha">${icon('x')}</button></div>
      <div class="gap" style="margin-top:8px">${U.stagePill(c.stage)}${U.prioPill(c.priority)}${U.reqPill(P.req(c))}${P.blocked(c) ? U.pill('NO CONTACTAR', 'red') : ''}${c.verify_state !== 'Verificado' ? U.pill('NO VERIFICADO', 'warn') : U.pill('Verificado', 'green')}</div>
      <div class="qa">${P.contactBtns(c)}${w ? `<button class="btn sm" data-act="noteDialog" data-id="${esc(c.id)}">${icon('note')}Nota</button><button class="btn sm" data-act="followup" data-id="${esc(c.id)}">${icon('clock')}Seguimiento</button><button class="btn sm" data-act="newOp" data-id="${esc(c.id)}">${icon('euro')}Registrar operación</button><button class="btn sm" data-act="stageDialog" data-id="${esc(c.id)}">${icon('funnel')}Cambiar fase</button><button class="btn sm" data-act="attachDialog" data-id="${esc(c.id)}">${icon('clip')}Adjuntar</button>` : ''}</div>
      <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button class="tab ${dState.tab === k ? 'on' : ''}" role="tab" data-act="dtab" data-tab="${k}">${l}</button>`).join('')}</div></div>
      <div class="dbody">${TAB[dState.tab](c, w)}</div>`;
    const after = AFTER_TAB[dState.tab]; after && after(c, root);
  }
  const dl = (rows) => `<dl class="dl">${rows.filter((r) => r[1] !== undefined && r[1] !== null && r[1] !== '').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const TAB = {
    resumen(c) {
      const s = P.score(c), r = P.req(c), ops = P.clinicOps(c).filter((o) => C.OP_COUNTED.includes(o.status));
      const acts = P.clinicActs(c).slice(0, 4), tasks = P.clinicTasks(c).filter((t) => !t.done);
      const agr = P.agreementFor(c);
      return `${P.blocked(c) ? `<div class="notice bad mb"><b>NO CONTACTAR</b>${c.no_contact_reason ? ': ' + esc(c.no_contact_reason) : ''}${c.no_contact_at ? ' · desde ' + fmtDateTime(c.no_contact_at) : ''}. Llamadas, correos y WhatsApp están bloqueados.</div>` : ''}
      <div class="grid g2"><div class="card"><h3>${icon('target')}Potencial ${s.score}/100</h3><p class="xs muted">Puntuación orientativa para priorizar. No es una probabilidad de alta.</p><div class="list">${s.parts.map((p) => `<div class="item"><span class="grow small">${esc(p.label)}</span><b>+${p.pts}</b></div>`).join('')}</div></div>
      <div class="card"><h3>${icon('shield')}Requisito de alta</h3>${U.reqPill(r)}<p class="small mt">${esc(r.detail)}</p><p class="xs muted">${esc(C.PROGRAM.requirement)}</p>
        <h3 class="mt">${icon('clock')}Próxima acción</h3><p>${c.next_action_date ? `<b class="${c.next_action_date < P.today() ? 'late' : ''}">${fmtDate(c.next_action_date)}</b> · ` : ''}${esc(c.next_action || 'Sin definir')}</p>
        ${agr ? `<p class="small"><b>${esc(agr.name)}</b>: ${agr.active ? (agr.conditions.some((x) => x.verified) ? 'condiciones confirmadas en Configuración' : U.pill('CONDICIONES PENDIENTES DE CONFIRMAR', 'warn')) : U.pill('Convenio desactivado', 'gray')}</p>` : ''}</div></div>
      <div class="grid g2 mt"><div class="card"><div class="cardhead"><h3>${icon('history')}Última actividad</h3><button class="btn sm" data-act="dtab" data-tab="actividad">Ver todo</button></div>${acts.length ? `<div class="list">${acts.map(actItem).join('')}</div>` : '<p class="muted small">Sin actividad registrada.</p>'}</div>
      <div class="card"><div class="cardhead"><h3>${icon('tasks')}Tareas abiertas</h3><button class="btn sm" data-act="dtab" data-tab="tareas">Ver todo</button></div>${tasks.length ? tasks.slice(0, 4).map(P.taskRow).join('') : '<p class="muted small">Sin tareas abiertas.</p>'}</div></div>
      <div class="card mt"><h3>${icon('euro')}Operaciones (cifras reales registradas)</h3>${ops.length ? `<p><b>${ops.length}</b> operaciones aprobadas o financiadas · <b>${eur(ops.reduce((a, o) => a + (+o.amount || 0), 0))}</b> · última ${fmtDate(P.lastOp(c))}</p>` : '<p class="muted small">Sin operaciones registradas.</p>'}
      ${c.pot_patients_month || c.pot_avg_ticket ? `<p class="small muted">Estimación del comercial (no son cifras reales): ${c.pot_patients_month ? esc(c.pot_patients_month) + ' pacientes financiables/mes' : ''}${c.pot_avg_ticket ? ' · ticket medio ' + eur(c.pot_avg_ticket) : ''}</p>` : ''}</div>`;
    },
    datos(c, w) {
      return `<form id="cform" class="clinicform">${DATA_SETS.map(([title, fields]) => `<fieldset class="fset"><legend>${title}</legend><div class="fgrid">${fields.map((f) => U.fieldHTML(f, fieldVal(c, f), !w, c)).join('')}</div></fieldset>`).join('')}
        <div id="cdup"></div>${w ? `<div class="mf"><button type="button" class="btn danger" data-act="deleteClinic" data-id="${esc(c.id)}">${icon('trash')}Eliminar</button><div class="grow"></div><button class="btn primary">Guardar cambios</button></div>` : ''}</form>`;
    },
    contactos(c, w) {
      const cs = c.contacts || [];
      return `<div class="cardhead"><h3>Contactos (${cs.length})</h3>${w ? `<button class="btn sm primary" data-act="editContact" data-id="${esc(c.id)}">${icon('plus')}Añadir contacto</button>` : ''}</div>
        ${cs.length ? cs.map((x) => `<div class="contactcard"><span class="ico ${x.primary ? '' : 'gray'}">${icon('user')}</span><div class="grow"><b>${esc(x.name || '(sin nombre)')}</b>${x.primary ? ' ' + U.pill('Principal', 'red') : ''}<div class="small muted">${esc(x.role || '')}</div>
          <div class="small">${[x.phone && `Tel. ${esc(x.phone)}`, x.mobile && `Móvil ${esc(x.mobile)}`, x.email && esc(x.email)].filter(Boolean).join(' · ')}</div>${x.best_time ? `<div class="xs muted">Mejor horario: ${esc(x.best_time)}</div>` : ''}${x.notes ? `<div class="xs muted">${esc(x.notes)}</div>` : ''}
          <div class="gap" style="margin-top:6px">${!P.blocked(c) && (x.phone || x.mobile) ? `<button class="btn sm" data-act="call" data-id="${esc(c.id)}" data-contact="${esc(x.id)}">${icon('phone')}Llamar</button><button class="btn sm" data-act="whatsapp" data-id="${esc(c.id)}" data-contact="${esc(x.id)}">${icon('whatsapp')}WhatsApp</button>` : ''}${!P.blocked(c) && x.email ? `<button class="btn sm" data-act="email" data-id="${esc(c.id)}" data-contact="${esc(x.id)}">${icon('mail')}Correo</button>` : ''}
          ${w ? `<button class="btn sm ghost" data-act="editContact" data-id="${esc(c.id)}" data-contact="${esc(x.id)}">${icon('edit')}Editar</button>${!x.primary ? `<button class="btn sm ghost" data-act="primaryContact" data-id="${esc(c.id)}" data-contact="${esc(x.id)}">Hacer principal</button>` : ''}<button class="btn sm ghost danger" data-act="delContact" data-id="${esc(c.id)}" data-contact="${esc(x.id)}" aria-label="Eliminar contacto">${icon('trash')}</button>` : ''}</div></div></div>`).join('') : U.emptyState('users', 'Sin contactos. Añade la persona responsable de la clínica.')}`;
    },
    actividad(c, w) {
      const acts = P.clinicActs(c);
      return `<div class="cardhead"><h3>Actividad (${acts.length})</h3>${w ? `<div class="gap"><button class="btn sm" data-act="noteDialog" data-id="${esc(c.id)}">${icon('note')}Nota</button><button class="btn sm" data-act="logActivity" data-id="${esc(c.id)}">${icon('plus')}Registrar actividad</button></div>` : ''}</div>${acts.length ? `<div class="list">${acts.map(actItem).join('')}</div>` : U.emptyState('history', 'Sin actividad registrada.')}`;
    },
    operaciones(c, w) {
      const ops = P.clinicOps(c).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const cnt = ops.filter((o) => C.OP_COUNTED.includes(o.status));
      return `<div class="cardhead"><h3>Operaciones (${ops.length})</h3>${w ? `<button class="btn sm primary" data-act="newOp" data-id="${esc(c.id)}">${icon('plus')}Registrar operación</button>` : ''}</div>
        <div class="kpis"><div class="kpi"><div class="v">${cnt.length}</div><div class="l">Aprobadas/financiadas</div></div><div class="kpi"><div class="v">${eur(cnt.reduce((a, o) => a + (+o.amount || 0), 0))}</div><div class="l">Importe</div></div><div class="kpi"><div class="v">${cnt.length ? eur(cnt.reduce((a, o) => a + (+o.amount || 0), 0) / cnt.length) : '—'}</div><div class="l">Ticket medio</div></div><div class="kpi"><div class="v">${P.lastOp(c) ? fmtDate(P.lastOp(c)) : '—'}</div><div class="l">Última operación</div></div></div>
        ${ops.length ? P.opsTable(ops, false) : U.emptyState('euro', 'Sin operaciones registradas. Solo se registran cifras reales, sin datos de pacientes.')}`;
    },
    afiliacion(c, w) {
      const af = c.affiliation || {};
      return `<form id="aform"><fieldset class="fset"><legend>Requisito de alta (basta uno)</legend><p class="small muted">${esc(C.PROGRAM.requirement)}</p><div class="fgrid">${REQ_FIELDS.map((f) => U.fieldHTML(f, c[f.k], !w)).join('')}</div>
        <div class="mt">${U.reqPill(P.req(c))} <span class="small">${esc(P.req(c).detail)}</span></div></fieldset>
        <fieldset class="fset"><legend>Proceso de alta</legend><div class="fgrid">${AFF_FIELDS.map((f) => U.fieldHTML(f, f.k === 'docs_pending' ? (af.docs_pending || []).join('\n') : af[f.k], !w)).join('')}</div>
        <p class="small mt">Formulario de alta: <a href="${esc(P.profile().link)}" target="_blank" rel="noopener">${esc(P.profile().link)}</a>. La clínica ve allí la documentación necesaria y el enlace a la afiliación online de Pepper.</p></fieldset>
        ${w ? `<div class="mf"><button class="btn primary">Guardar afiliación</button></div>` : ''}</form>`;
    },
    convenios(c, w) {
      const agr = P.agreementFor(c);
      return `<div class="card"><h3>Segmento: ${esc(c.segment)}</h3>${w ? `<div class="gap">${C.SEGMENTS.map((s) => `<button class="chip ${c.segment === s ? 'on' : ''}" data-act="setSegment" data-id="${esc(c.id)}" data-seg="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}</div>
        ${agr ? `<div class="card"><h3>${esc(agr.name)} ${agr.active ? U.pill('Activo', 'green') : U.pill('Desactivado', 'gray')}</h3>
          ${agr.conditions.filter((x) => x.verified).length ? `<div class="list">${agr.conditions.filter((x) => x.verified).map((x) => `<div class="item"><span class="grow"><b>${esc(x.label)}</b><small>${esc(x.source || '')}</small></span><span>${esc(x.value)}</span></div>`).join('')}</div>` : `<div class="notice warn"><b>CONDICIONES PENDIENTES DE CONFIRMAR.</b> No hay condiciones confirmadas para este convenio. No las comuniques a la clínica hasta tenerlas por escrito.</div>`}
          ${agr.pending.length ? `<h4 class="mt">Pendiente de confirmar</h4><ul class="small">${agr.pending.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
          <a class="btn sm mt" href="#/configuracion?tab=convenios">${icon('settings')}Configurar convenios</a></div>` : '<p class="muted small mt">Esta clínica no pertenece a ningún convenio. Si lo hace, cambia el segmento.</p>'}`;
    },
    documentacion(c, w) {
      const docs = D().documents.filter((d) => d.clinic_id === c.id);
      return `<div class="cardhead"><h3>Documentación (${docs.length})</h3>${w ? `<button class="btn sm primary" data-act="attachDialog" data-id="${esc(c.id)}">${icon('upload')}Adjuntar</button>` : ''}</div>
        <p class="small muted">${S().mode === 'cloud' ? 'Archivos en Supabase Storage (bucket privado «documentos»).' : 'MODO LOCAL: los archivos se guardan solo en este navegador (IndexedDB) y no se sincronizan.'} No adjuntes documentos con datos de pacientes.</p>
        ${docs.length ? `<div class="list">${docs.map(P.docItem).join('')}</div>` : U.emptyState('file', 'Sin documentos.')}`;
    },
    tareas(c, w) {
      const ts = P.clinicTasks(c).slice().sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9'));
      return `<div class="cardhead"><h3>Tareas (${ts.length})</h3>${w ? `<button class="btn sm primary" data-act="newTaskFor" data-id="${esc(c.id)}">${icon('plus')}Nueva tarea</button>` : ''}</div>${ts.length ? ts.map(P.taskRow).join('') : U.emptyState('tasks', 'Sin tareas.')}`;
    },
    historial(c) {
      const hs = D().history.filter((h) => h.clinic_id === c.id).sort((a, b) => (b.at || '').localeCompare(a.at || ''));
      return `<p class="small muted">Registro permanente: no se puede borrar ni editar desde la aplicación.</p>${hs.length ? `<ul class="timeline">${hs.map((h) => `<li class="k-${esc(h.kind)}"><div class="when">${fmtDateTime(h.at)} · ${esc(h.by || '')}</div><b>${esc(h.summary)}</b>${h.reason ? `<div class="small">Motivo: ${esc(h.reason)}</div>` : ''}${(h.changes || []).length ? `<div class="diffv">${h.changes.map((x) => `${esc(x.label)}: <del>${esc(String(x.from))}</del> → <ins>${esc(String(x.to))}</ins>`).join('<br>')}</div>` : ''}</li>`).join('')}</ul>` : U.emptyState('history', 'Sin historial.')}`;
    },
  };
  const AFTER_TAB = {
    datos(c, root) {
      const f = root.querySelector('#cform'); if (!f) return;
      U.bindRegionProvince(f);
      f.addEventListener('input', () => (dState.dirty = true));
      f.addEventListener('change', () => { dState.dirty = true; const v = readClinicForm(f, c); const d = C.findDuplicates(v, D().clinics, c.id); root.querySelector('#cdup').innerHTML = d.exact.length || d.possible.length ? `<div class="notice ${d.exact.length ? 'bad' : 'warn'} mb">${d.exact.length ? 'Duplicado exacto' : 'Posible duplicado'}: ${[...d.exact, ...d.possible].slice(0, 3).map((x) => `${esc(x.name)} (${esc(x.why.join(', '))})`).join(' · ')}</div>` : ''; });
      f.onsubmit = async (e) => {
        e.preventDefault();
        const v = readClinicForm(f, c);
        if (!v.name) return toast('El nombre es obligatorio.', true);
        if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return toast('El correo no es válido.', true);
        if (v.cp && !/^\d{5}$/.test(v.cp)) return toast('El código postal debe tener 5 cifras.', true);
        if ((v.lat !== null) !== (v.lon !== null) || (v.lat !== null && !C.project(v.lat, v.lon))) return toast('Coordenadas no válidas: indica latitud y longitud dentro de España.', true);
        if (v.no_contact && !v.no_contact_reason) return toast('Indica el motivo de «No contactar».', true);
        if (v.no_contact && !c.no_contact) await P.log(c.id, 'rgpd', `Marcada NO CONTACTAR: ${v.no_contact_reason}`);
        await P.saveClinic(v); dState.dirty = false; toast('Ficha guardada.'); P.refresh();
      };
    },
    afiliacion(c, root) {
      const f = root.querySelector('#aform'); if (!f) return;
      f.addEventListener('input', () => (dState.dirty = true));
      f.onsubmit = async (e) => {
        e.preventDefault();
        const v = { ...JSON.parse(JSON.stringify(c)), ...U.readForm(f, REQ_FIELDS) };
        const a = U.readForm(f, AFF_FIELDS);
        v.affiliation = { ...(c.affiliation || {}), ...a, docs_pending: String(a.docs_pending || '').split('\n').map((x) => x.trim()).filter(Boolean) };
        await P.saveClinic(v); dState.dirty = false; toast('Afiliación guardada.'); P.refresh();
      };
    },
  };
  const fieldVal = (c, f) => (f.k === 'specialties_txt' ? (c.specialties || []).join(', ') : f.k === 'tags_txt' ? (c.tags || []).join(', ') : c[f.k]);
  const DATA_SETS = [
    ['Identificación', [{ k: 'name', l: 'Nombre comercial', t: 'text', req: true }, { k: 'legal_name', l: 'Razón social', t: 'text' }, { k: 'cif', l: 'CIF', t: 'text' }, { k: 'internal_id', l: 'ID interno / Pepper', t: 'text' }, { k: 'sector', l: 'Sector', t: 'select', o: C.SECTORS }, { k: 'specialties_txt', l: 'Especialidades (separadas por comas)', t: 'text', list: 'spec_list' }, { k: 'segment', l: 'Segmento', t: 'select', o: C.SEGMENTS }, { k: 'priority', l: 'Prioridad', t: 'select', o: C.PRIORITIES }, { k: 'owner', l: 'Responsable', t: 'text' }, { k: 'tags_txt', l: 'Etiquetas (separadas por comas)', t: 'text' }]],
    ['Ubicación', [{ k: 'address', l: 'Dirección', t: 'text', full: true }, { k: 'cp', l: 'Código postal', t: 'text' }, { k: 'municipality', l: 'Municipio', t: 'text' }, { k: 'region', l: 'Comunidad autónoma', t: 'region' }, { k: 'province', l: 'Provincia', t: 'province' }, { k: 'lat', l: 'Latitud (opcional)', t: 'number', ph: 'p. ej. 40.4168' }, { k: 'lon', l: 'Longitud (opcional)', t: 'number', ph: 'p. ej. -3.7038' }]],
    ['Contacto general y web', [{ k: 'phone', l: 'Teléfono general', t: 'tel' }, { k: 'email', l: 'Correo general', t: 'email' }, { k: 'web', l: 'Web', t: 'url' }, { k: 'social', l: 'Redes sociales', t: 'text' }]],
    ['Seguimiento', [{ k: 'next_action', l: 'Próxima acción', t: 'text' }, { k: 'next_action_date', l: 'Fecha próxima acción', t: 'date' }, { k: 'notes', l: 'Notas', t: 'textarea', full: true }]],
    ['Potencial (estimación del comercial, no son cifras reales)', [{ k: 'pot_patients_month', l: 'Pacientes financiables/mes (estimado)', t: 'number', min: 0 }, { k: 'pot_avg_ticket', l: 'Ticket medio estimado (€)', t: 'number', min: 0 }, { k: 'pot_financeable_pct', l: '% de presupuestos financiables (estimado)', t: 'number', min: 0 }, { k: 'had_financing', l: '¿Ofrece ya financiación?', t: 'select', o: ['', 'Sí, con otra entidad', 'No', 'No lo sé'] }, { k: 'pot_notes', l: 'Notas sobre el potencial', t: 'textarea', full: true }]],
    ['Origen y protección de datos', [{ k: 'source', l: 'Origen del dato', t: 'text' }, { k: 'source_url', l: 'Enlace de la fuente', t: 'url' }, { k: 'legal_basis', l: 'Base legal', t: 'text', full: true }, { k: 'verify_state', l: 'Verificación de datos', t: 'select', o: ['No verificado', 'Verificado'] }, { k: 'no_contact', l: 'NO CONTACTAR (bloquea llamadas, correos y WhatsApp)', t: 'checkbox', full: true }, { k: 'no_contact_reason', l: 'Motivo de no contactar', t: 'text', full: true }]],
  ];
  const ALL_DATA_FIELDS = DATA_SETS.flatMap((x) => x[1]);
  function readClinicForm(f, c) {
    const v = { ...JSON.parse(JSON.stringify(c)), ...U.readForm(f, ALL_DATA_FIELDS) };
    v.specialties = String(v.specialties_txt || '').split(',').map((x) => x.trim()).filter(Boolean); delete v.specialties_txt;
    v.tags = String(v.tags_txt || '').split(',').map((x) => x.trim()).filter(Boolean); delete v.tags_txt;
    return v;
  }
  const REQ_FIELDS = [{ k: 'req_years_activity', l: 'Años de actividad en el sector', t: 'number', min: 0 }, { k: 'req_years_state', l: 'Evidencia', t: 'select', o: C.EVIDENCE }, { k: 'req_collegiate_years', l: 'Años colegiado (profesional responsable)', t: 'number', min: 0 }, { k: 'req_collegiate_state', l: 'Evidencia', t: 'select', o: C.EVIDENCE }, { k: 'req_collegiate_number', l: 'Nº de colegiado', t: 'text' }, { k: 'req_college', l: 'Colegio profesional', t: 'text' }, { k: 'req_notes', l: 'Notas del requisito', t: 'textarea', full: true }];
  const AFF_FIELDS = [{ k: 'form_sent_at', l: 'Formulario enviado el', t: 'date' }, { k: 'started_at', l: 'Afiliación iniciada el', t: 'date' }, { k: 'active_at', l: 'Alta activa desde', t: 'date' }, { k: 'pepper_id', l: 'Código de comercio Pepper', t: 'text' }, { k: 'docs_pending', l: 'Documentación pendiente (una por línea)', t: 'textarea', full: true }, { k: 'notes', l: 'Notas de la afiliación', t: 'textarea', full: true }];

  const ACT_IC = { Llamada: 'phone', Correo: 'mail', WhatsApp: 'whatsapp', Visita: 'map', Seguimiento: 'clock', 'Documentación': 'file', 'Reunión': 'users', Recordatorio: 'clock', Nota: 'note' };
  function actItem(a) {
    return `<div class="item"><span class="ico ${a.type === 'Nota' ? 'gray' : 'blue'}">${icon(ACT_IC[a.type] || 'note')}</span><div class="grow"><b>${esc(a.type)}${a.outcome ? ' · ' + esc(a.outcome) : ''}${a.status ? ' ' + U.pill(a.status, a.status === 'Intento' || /borrador/i.test(a.status) ? 'warn' : '') : ''}</b><small>${fmtDateTime(a.at)} · ${esc(a.by || '')}${a.contact_name ? ' · ' + esc(a.contact_name) : ''}</small>${a.notes ? `<div class="small pre">${esc(a.notes)}</div>` : ''}${a.next_action ? `<div class="small">Siguiente: ${esc(a.next_action)}${a.next_date ? ' · ' + fmtDate(a.next_date) : ''}</div>` : ''}</div></div>`;
  }
  P.actItem = actItem;

  /* ---------- Acciones de la ficha ---------- */
  A.deleteClinic = async (el) => {
    const c = S().find('clinics', el.dataset.id);
    if (!(await U.confirmBox(`¿Eliminar «${c.name}» con sus actividades, tareas, operaciones y documentos? El historial conserva constancia del borrado. Para RGPD usa mejor «Anonimizar» en Configuración › RGPD.`, { ok: 'Eliminar', danger: true }))) return;
    await P.deleteClinic(c); dState.dirty = false; P.closeDrawer(true); toast('Clínica eliminada.'); P.refresh();
  };
  A.setSegment = async (el) => { const c = S().find('clinics', el.dataset.id); await P.saveClinic({ ...JSON.parse(JSON.stringify(c)), segment: el.dataset.seg }); toast('Segmento actualizado.'); P.refresh(); };
  A.editContact = (el) => {
    const c = S().find('clinics', el.dataset.id);
    const cur = (c.contacts || []).find((x) => x.id === el.dataset.contact) || { id: P.uid('ct'), primary: !(c.contacts || []).length };
    const F = [{ k: 'name', l: 'Nombre', t: 'text', req: true }, { k: 'role', l: 'Cargo', t: 'text' }, { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'mobile', l: 'Móvil / WhatsApp', t: 'tel' }, { k: 'email', l: 'Correo', t: 'email' }, { k: 'best_time', l: 'Mejor horario', t: 'text' }, { k: 'notes', l: 'Notas', t: 'textarea', full: true }, { k: 'primary', l: 'Contacto principal', t: 'checkbox', full: true }];
    const m = U.overlay(`<h2>${el.dataset.contact ? 'Editar' : 'Nuevo'} contacto</h2><form class="fgrid">${F.map((f) => U.fieldHTML(f, cur[f.k])).join('')}<div class="fld full help">Solo datos profesionales de contacto.</div><div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = U.readForm(f, F);
      if (!v.name && !v.phone && !v.email) return toast('Indica al menos nombre, teléfono o correo.', true);
      if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return toast('El correo no es válido.', true);
      const next = JSON.parse(JSON.stringify(c));
      next.contacts = (next.contacts || []).filter((x) => x.id !== cur.id);
      if (v.primary) next.contacts.forEach((x) => (x.primary = false));
      next.contacts.push({ ...cur, ...v });
      if (!next.contacts.some((x) => x.primary)) next.contacts[0].primary = true;
      await P.saveClinic(next); await P.log(c.id, 'cambio', `Contacto ${el.dataset.contact ? 'editado' : 'añadido'}: ${v.name || v.email || v.phone}`);
      m.close(); toast('Contacto guardado.'); P.refresh();
    };
  };
  A.primaryContact = async (el) => { const c = JSON.parse(JSON.stringify(S().find('clinics', el.dataset.id))); c.contacts.forEach((x) => (x.primary = x.id === el.dataset.contact)); await P.saveClinic(c); P.refresh(); };
  A.delContact = async (el) => {
    const c = JSON.parse(JSON.stringify(S().find('clinics', el.dataset.id)));
    const x = c.contacts.find((y) => y.id === el.dataset.contact);
    if (!(await U.confirmBox(`¿Eliminar el contacto «${x.name || x.email || x.phone}»?`, { ok: 'Eliminar', danger: true }))) return;
    c.contacts = c.contacts.filter((y) => y.id !== x.id);
    if (c.contacts.length && !c.contacts.some((y) => y.primary)) c.contacts[0].primary = true;
    await P.saveClinic(c); await P.log(c.id, 'cambio', `Contacto eliminado: ${x.name || x.email || x.phone}`); P.refresh();
  };
  A.noteDialog = async (el) => {
    const note = await U.ask('Nueva nota', { label: 'Nota', textarea: true, required: true, ok: 'Guardar nota' });
    if (!note) return;
    await P.addActivity({ clinic_id: el.dataset.id, type: 'Nota', notes: note }); toast('Nota guardada.'); P.refresh();
  };
  A.logActivity = (el) => {
    const c = S().find('clinics', el.dataset.id);
    const F = [{ k: 'type', l: 'Tipo', t: 'select', o: C.ACTIVITY_TYPES }, { k: 'at', l: 'Fecha y hora', t: 'datetime-local' }, { k: 'notes', l: 'Notas', t: 'textarea', full: true }, { k: 'next_action', l: 'Siguiente acción', t: 'text' }, { k: 'next_date', l: 'Fecha siguiente acción', t: 'date' }];
    const m = U.overlay(`<h2>Registrar actividad</h2><form class="fgrid">${F.map((f) => U.fieldHTML(f, f.k === 'at' ? P.nowLocalInput() : f.k === 'type' ? 'Visita' : '')).join('')}<div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = U.readForm(f, F);
      if (['Llamada', 'Correo', 'WhatsApp', 'Visita'].includes(v.type) && P.blocked(c)) return toast('Esta clínica está marcada como NO CONTACTAR.', true);
      await P.addActivity({ clinic_id: c.id, type: v.type, at: v.at ? new Date(v.at).toISOString() : new Date().toISOString(), notes: v.notes, next_action: v.next_action, next_date: v.next_date });
      if (v.next_date) await P.setNextAction(c, v.next_action || 'Seguimiento', v.next_date, true);
      m.close(); toast('Actividad registrada.'); P.refresh();
    };
  };
  P.setNextAction = async (c, text, date, withTask) => {
    const cur = S().find('clinics', c.id);
    await P.saveClinic({ ...JSON.parse(JSON.stringify(cur)), next_action: text, next_action_date: date });
    if (withTask) await S().save('tasks', { id: P.uid('tk'), clinic_id: c.id, title: text, type: 'Seguimiento', due: date, priority: cur.priority || 'Media', done: false, created_at: new Date().toISOString(), by: S().user?.name || '' });
    P.bump();
  };
  A.followup = (el) => {
    const c = S().find('clinics', el.dataset.id);
    const d = P.addDays(P.today(), P.prefs().followup_days);
    const F = [{ k: 'title', l: 'Qué hay que hacer', t: 'text', req: true, full: true }, { k: 'type', l: 'Tipo', t: 'select', o: C.ACTIVITY_TYPES.filter((x) => x !== 'Nota') }, { k: 'due', l: 'Fecha', t: 'date' }, { k: 'time', l: 'Hora (opcional)', t: 'time' }];
    const m = U.overlay(`<h2>Programar seguimiento</h2><p class="muted small">${esc(c.name)}</p><form class="fgrid">${F.map((f) => U.fieldHTML(f, { title: 'Seguimiento', type: 'Llamada', due: d }[f.k] || '')).join('')}<div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Programar</button></div></form>`);
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => {
      e.preventDefault(); const v = U.readForm(f, F);
      if (!v.title || !v.due) return toast('Indica la acción y la fecha.', true);
      await S().save('tasks', { id: P.uid('tk'), clinic_id: c.id, title: v.title, type: v.type, due: v.due, time: v.time, priority: c.priority || 'Media', done: false, created_at: new Date().toISOString(), by: S().user?.name || '' });
      await P.saveClinic({ ...JSON.parse(JSON.stringify(c)), next_action: v.title, next_action_date: v.due });
      m.close(); toast('Seguimiento programado.'); P.refresh();
    };
  };

  /* ---------- Documentos ---------- */
  P.docItem = (d) => `<div class="item"><span class="ico gray">${icon('file')}</span><div class="grow"><b class="ellipsis">${esc(d.name)}</b><small>${esc(d.kind || 'Documento')} · ${(d.size / 1024).toFixed(0)} KB · ${fmtDateTime(d.at)} · ${esc(d.by || '')}</small></div><button class="btn sm" data-act="openDoc" data-id="${esc(d.id)}">${icon('eye')}Abrir</button>${S().canWrite() ? `<button class="btn sm ghost danger" data-act="delDoc" data-id="${esc(d.id)}" aria-label="Eliminar documento">${icon('trash')}</button>` : ''}</div>`;
  A.attachDialog = (el) => P.attachDialog({ clinic_id: el.dataset.id });
  P.attachDialog = (meta) => {
    const m = U.overlay(`<h2>Adjuntar documento</h2><form class="fgrid"><div class="fld full"><label for="at_k">Tipo</label><select id="at_k" name="kind">${U.optionsHTML(['Documentación de alta', 'Acreditación de actividad', 'Acreditación de colegiación', 'Contrato / convenio', 'Material comercial', 'Otro'], 'Documentación de alta')}</select></div>
      <div class="fld full"><label for="at_f">Archivo (máx. 15 MB)</label><input id="at_f" type="file" name="file" required></div><div class="fld full help">No adjuntes documentos con datos de pacientes.</div>
      <div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Subir</button></div></form>`);
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => {
      e.preventDefault(); const file = f.file.files[0]; if (!file) return toast('Elige un archivo.', true);
      const d = await S().uploadDoc({ ...meta, kind: f.kind.value }, file);
      if (meta.clinic_id) await P.log(meta.clinic_id, 'documento', `Documento adjuntado: ${d.name}`);
      m.close(); toast('Documento adjuntado.'); P.refresh();
    };
  };
  A.openDoc = async (el) => { const d = S().find('documents', el.dataset.id); const url = await S().docUrl(d); const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; if (d.storage === 'local') a.download = d.name; document.body.appendChild(a); a.click(); a.remove(); };
  A.delDoc = async (el) => { const d = S().find('documents', el.dataset.id); if (!(await U.confirmBox(`¿Eliminar «${d.name}»?`, { ok: 'Eliminar', danger: true }))) return; await S().removeDoc(d); if (d.clinic_id) await P.log(d.clinic_id, 'documento', `Documento eliminado: ${d.name}`); toast('Documento eliminado.'); P.refresh(); };

  /* datalist de especialidades */
  document.addEventListener('DOMContentLoaded', () => { const dlst = document.createElement('datalist'); dlst.id = 'spec_list'; dlst.innerHTML = [...new Set(Object.values(C.SPECIALTIES).flat())].map((s) => `<option value="${esc(s)}">`).join(''); document.body.appendChild(dlst); });
})();
