/* Hoy, Agenda (Mes/Semana/Día/Lista) y Tareas. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc, fmtDate, eur } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});

  /* ---------- HOY ---------- */
  P.views.hoy = () => {
    const all = D().clinics, t = P.today(), pr = P.profile();
    const callToday = all.filter(P.QUICK.llamar_hoy.f).sort((a, b) => P.score(b).score - P.score(a).score);
    const overdue = D().tasks.filter((x) => !x.done && x.due && x.due < t);
    const todayT = D().tasks.filter((x) => !x.done && x.due === t).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const stuck = all.filter(P.QUICK.atascadas.f);
    const conv = all.filter(P.QUICK.convenios.f);
    const month = t.slice(0, 7);
    const opsM = D().operations.filter((o) => (o.date || '').startsWith(month) && C.OP_COUNTED.includes(o.status));
    const active = all.filter((c) => P.ACTIVE_STAGES.includes(c.stage)).length;
    const notes = P.notifications();
    const lr = P.lastRun('rules');
    const h = new Date().getHours();
    const hi = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
    const kpi = (v, l, to, cls = '') => `<button class="kpi ${cls}" data-act="go" data-to="${to}"><div class="v">${v}</div><div class="l">${l}</div></button>`;
    return `<div class="hero"><div class="eyebrow" style="color:#FF8A8A">${new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</div><h1>${hi}, ${esc(pr.name.split(' ')[0])}</h1>
      <div class="muted">${callToday.length ? `${callToday.length} clínica${callToday.length > 1 ? 's' : ''} para llamar hoy` : 'Nada pendiente de llamar hoy'} · ${todayT.length} tarea${todayT.length === 1 ? '' : 's'} hoy${overdue.length ? ` · <b style="color:#FF8A8A">${overdue.length} atrasada${overdue.length > 1 ? 's' : ''}</b>` : ''}</div></div>
      ${!all.length ? onboarding() : ''}
      <div class="kpis">${kpi(callToday.length, 'Llamar hoy', '#/clinicas?quick=llamar_hoy', 'red')}${kpi(overdue.length, 'Tareas atrasadas', '#/tareas', overdue.length ? 'red' : '')}${kpi(stuck.length, 'Altas atascadas (7+ días)', '#/clinicas?quick=atascadas', stuck.length ? 'warn' : '')}${kpi(conv.length, 'Convenios sin contactar', '#/clinicas?quick=convenios')}
        ${kpi(active, 'Clínicas con alta activa', '#/embudo', 'ok')}${kpi(opsM.length, 'Operaciones este mes', '#/operaciones')}${kpi(eur(opsM.reduce((a, o) => a + (+o.amount || 0), 0)), 'Importe este mes (real)', '#/operaciones')}${kpi(D().detections.filter((d) => d.status === 'Pendiente de revisión').length, 'Detecciones por revisar', '#/prospeccion')}</div>
      ${notes.length ? `<div class="card mb"><h3>${icon('alert')}Avisos</h3><div class="list">${notes.map((n) => `<a class="item click" href="${n.to}"><span class="dot ${n.lvl === 'bad' ? 'bad' : n.lvl === 'warn' ? 'warn' : ''}"></span><span class="grow">${esc(n.text)}</span>${icon('chevr').replace('<svg', '<svg style="width:16px;height:16px"')}</a>`).join('')}</div></div>` : ''}
      <div class="grid g2"><div class="card"><div class="cardhead"><h3>${icon('phone')}Llamar hoy</h3><a class="btn sm" href="#/clinicas?quick=llamar_hoy">Ver todas</a></div>
        ${callToday.length ? `<div class="list">${callToday.slice(0, 8).map((c) => `<div class="item"><div class="grow click" data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0"><b>${esc(c.name)}</b><small>${esc(c.next_action || P.clinicTasks(c).find((x) => !x.done)?.title || '')} · ${esc(c.segment)} · ${esc(c.municipality || '')}</small></div><button class="btn sm primary" data-act="call" data-id="${esc(c.id)}" ${C.phoneOf(c) ? '' : 'disabled'}>${icon('phone')}Llamar</button></div>`).join('')}</div>` : '<p class="muted small">Sin llamadas programadas para hoy.</p>'}</div>
        <div class="card"><div class="cardhead"><h3>${icon('tasks')}Tareas de hoy y atrasadas</h3><a class="btn sm" href="#/tareas">Ver tareas</a></div>
        ${overdue.length + todayT.length ? overdue.concat(todayT).slice(0, 10).map(P.taskRow).join('') : '<p class="muted small">Todo al día.</p>'}${S().canWrite() ? `<button class="btn sm mt" data-act="newTask">${icon('plus')}Nueva tarea</button>` : ''}</div></div>
      <div class="grid g2 mt"><div class="card"><div class="cardhead"><h3>${icon('funnel')}Embudo</h3><a class="btn sm" href="#/embudo">Abrir</a></div>${miniFunnel(all)}</div>
        <div class="card"><div class="cardhead"><h3>${icon('bolt')}Automatizaciones</h3><a class="btn sm" href="#/automatizaciones">Panel</a></div>
        <p class="small">${lr ? `Última revisión de reglas: <b>${P.fmtDateTime(lr.started_at)}</b> (${esc(lr.trigger)}) · ${lr.created} tarea${lr.created === 1 ? '' : 's'} creada${lr.created === 1 ? '' : 's'} · ${lr.status === 'ok' ? U.statusPill('ACTIVA') : U.statusPill('ERROR — REQUIERE ATENCIÓN')}` : 'Todavía no se han ejecutado las reglas.'}</p>
        <p class="xs muted">Las reglas se revisan al abrir la app una vez al día${S().canWrite() ? '' : ' (solo con rol de edición)'}. Ejecución diaria en servidor: ${U.statusPill(P.serverActive() ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR')}.</p>
        ${S().canWrite() ? `<button class="btn sm" data-act="runRules">${icon('refresh')}Revisar ahora</button>` : ''}</div></div>`;
  };
  function miniFunnel(all) {
    const max = Math.max(1, ...C.STAGES.map((s) => all.filter((c) => c.stage === s).length));
    return `<div class="funnelbar">${C.STAGES.map((s) => { const n = all.filter((c) => c.stage === s).length; return `<button class="fb" data-act="funnelStage" data-stage="${esc(s)}"><span class="small">${esc(s)}</span><span class="bar"><i style="width:${(n / max) * 100}%"></i></span><span class="n">${n}</span></button>`; }).join('')}</div>`;
  }
  function onboarding() {
    const pr = S().setting('profile');
    return `<div class="card mb"><h2>${icon('star')}Primeros pasos</h2><p class="muted small">El CRM empieza vacío a propósito: no contiene clínicas, contactos ni cifras inventadas.</p>
      <ol class="steps mt"><li><b>Revisa tus datos</b> (nombre, teléfono, correo, enlace de alta) en <a href="#/configuracion">Configuración › Mis datos</a>. ${pr ? U.pill('Hecho', 'green') : ''}</li>
      <li><b>Importa tu cartera Pepper</b> y los listados de los convenios Strongman y Phibo en <a href="#/importaciones">Importaciones</a> (CSV o Excel).</li>
      <li><b>Introduce las condiciones confirmadas</b> de cada convenio en <a href="#/configuracion?tab=convenios">Configuración › Convenios</a>.</li>
      <li><b>Activa la base de datos en la nube</b> (Supabase) para usarlo en el iPhone y el ordenador a la vez: ver <a href="#/configuracion?tab=sistema">Configuración › Sistema</a>.</li></ol>
      ${S().canWrite() ? `<div class="gap"><a class="btn primary" href="#/importaciones">${icon('import')}Importar clínicas</a><button class="btn" data-act="newClinic">${icon('plus')}Crear una a mano</button></div>` : ''}</div>`;
  }
  A.runRules = async () => { const r = await P.runRulesNow('manual'); toast(`Reglas revisadas: ${r.created} tarea${r.created === 1 ? '' : 's'} nueva${r.created === 1 ? '' : 's'}.`); P.refresh(); };

  /* ---------- Tareas ---------- */
  P.taskRow = (t) => {
    const late = !t.done && t.due && t.due < P.today();
    const cl = t.clinic_id ? S().find('clinics', t.clinic_id) : null;
    return `<div class="task ${t.done ? 'done' : ''}"><button class="chk ${t.done ? 'on' : ''}" data-act="toggleTask" data-id="${esc(t.id)}" aria-label="${t.done ? 'Reabrir' : 'Completar'} tarea ${esc(t.title)}" ${S().canWrite() ? '' : 'disabled'}>${t.done ? icon('check') : ''}</button>
      <div class="grow" data-act="editTask" data-id="${esc(t.id)}" role="button" tabindex="0"><b>${esc(t.title)}</b><small><span class="${late ? 'late' : ''}">${t.due ? fmtDate(t.due) + (t.time ? ' ' + esc(t.time) : '') : 'Sin fecha'}</span> · ${esc(t.type || 'Tarea')}${cl ? ' · ' + esc(cl.name) : ''}${t.rule ? ' · regla ' + esc(t.rule) : ''}</small></div>
      ${cl && !t.done && ['Llamada', 'Seguimiento', 'Documentación'].includes(t.type) && !P.blocked(cl) && C.phoneOf(cl) ? `<button class="btn sm icon" data-act="call" data-id="${esc(cl.id)}" aria-label="Llamar a ${esc(cl.name)}">${icon('phone')}</button>` : ''}${t.priority === 'Urgente' || t.priority === 'Alta' ? U.prioPill(t.priority) : ''}</div>`;
  };
  const GROUPS = [['late', 'Atrasadas'], ['today', 'Hoy'], ['tomorrow', 'Mañana'], ['week', 'Próximos 7 días'], ['later', 'Más adelante'], ['nodate', 'Sin fecha'], ['done', 'Completadas']];
  const groupOf = (t) => { if (t.done) return 'done'; if (!t.due) return 'nodate'; const d = C.daysBetween(P.today(), t.due); return d < 0 ? 'late' : d === 0 ? 'today' : d === 1 ? 'tomorrow' : d <= 7 ? 'week' : 'later'; };
  P.app.taskF = { q: '', type: '', showDone: false };
  P.views.tareas = () => {
    const f = P.app.taskF, n = C.norm(f.q);
    const list = D().tasks.filter((t) => (!f.type || t.type === f.type) && (!n || C.norm(t.title + ' ' + (t.notes || '') + ' ' + (t.clinic_id ? P.clinicName(t.clinic_id) : '')).includes(n)));
    const by = {}; list.forEach((t) => (by[groupOf(t)] = by[groupOf(t)] || []).push(t));
    return `<div class="pagehead"><div><h1>Tareas</h1><div class="sub">${list.filter((t) => !t.done).length} pendientes · ${(by.late || []).length} atrasadas</div></div><div class="gap">${S().canWrite() ? `<button class="btn primary" data-act="newTask">${icon('plus')}Nueva tarea</button>` : ''}<button class="btn" data-act="exportTasksCSV">${icon('download')}CSV</button></div></div>
      <div class="toolbar"><div class="sbox">${icon('search')}<input type="search" id="tq" value="${esc(f.q)}" placeholder="Buscar tareas" aria-label="Buscar tareas"></div><select id="tt" aria-label="Tipo">${U.optionsHTML(C.ACTIVITY_TYPES, f.type, 'Todos los tipos')}</select><button class="chip ${f.showDone ? 'on' : ''}" data-act="toggleDone">Mostrar completadas</button></div>
      ${list.length ? GROUPS.filter(([k]) => by[k] && (k !== 'done' || f.showDone)).map(([k, l]) => `<div class="card"><h3 class="${k === 'late' ? 'late' : ''}">${l} <span class="muted small">${by[k].length}</span></h3>${by[k].sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.time || '').localeCompare(b.time || '')).slice(0, 200).map(P.taskRow).join('')}</div>`).join('') : U.emptyState('tasks', 'No hay tareas.')}`;
  };
  P.after.tareas = () => {
    const q = document.getElementById('tq');
    q.addEventListener('input', P.debounce(() => { P.app.taskF.q = q.value; P.rerender(); const n = document.getElementById('tq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250));
    document.getElementById('tt').onchange = (e) => { P.app.taskF.type = e.target.value; P.rerender(); };
  };
  A.toggleDone = () => { P.app.taskF.showDone = !P.app.taskF.showDone; P.rerender(); };
  A.toggleTask = async (el) => {
    const t = { ...S().find('tasks', el.dataset.id) };
    t.done = !t.done; t.done_at = t.done ? new Date().toISOString() : '';
    await S().save('tasks', t); P.bump();
    if (t.done && t.clinic_id) await P.log(t.clinic_id, 'tarea', `Tarea completada: ${t.title}`);
    toast(t.done ? 'Tarea completada.' : 'Tarea reabierta.'); P.refresh();
  };
  A.newTask = () => P.openTaskModal({ due: P.today() });
  A.newTaskFor = (el) => P.openTaskModal({ clinic_id: el.dataset.id, due: P.today() });
  A.editTask = (el) => P.openTaskModal(S().find('tasks', el.dataset.id));
  P.openTaskModal = (t = {}) => {
    const isNew = !t.id;
    const w = S().canWrite();
    const F = [{ k: 'title', l: 'Tarea', t: 'text', req: true, full: true }, { k: 'type', l: 'Tipo', t: 'select', o: C.ACTIVITY_TYPES }, { k: 'priority', l: 'Prioridad', t: 'select', o: C.PRIORITIES }, { k: 'due', l: 'Fecha', t: 'date' }, { k: 'time', l: 'Hora', t: 'time' }, { k: 'notes', l: 'Notas', t: 'textarea', full: true }];
    const clinics = D().clinics.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const m = U.overlay(`<h2>${isNew ? 'Nueva tarea' : 'Tarea'}</h2><form class="fgrid">${F.map((f) => U.fieldHTML(f, t[f.k] ?? ({ type: 'Llamada', priority: 'Media' }[f.k] || ''), !w)).join('')}
      <div class="fld full"><label for="tk_c">Clínica</label><select id="tk_c" name="clinic_id" ${w ? '' : 'disabled'}><option value="">— Sin clínica —</option>${clinics.map((c) => `<option value="${esc(c.id)}" ${c.id === t.clinic_id ? 'selected' : ''}>${esc(c.name)}${c.municipality ? ' · ' + esc(c.municipality) : ''}</option>`).join('')}</select></div>
      ${t.rule ? `<div class="fld full help">Creada automáticamente por la regla ${esc(t.rule)}.</div>` : ''}
      <div class="mf full">${!isNew && w ? `<button type="button" class="btn danger" data-x="del">${icon('trash')}Eliminar</button><div class="grow"></div>` : ''}<button type="button" class="btn" data-x="no">Cerrar</button>${w ? `<button class="btn primary">Guardar</button>` : ''}</div></form>`);
    const f = m.ov.querySelector('form');
    m.ov.querySelector('[data-x=no]').onclick = m.close;
    const del = m.ov.querySelector('[data-x=del]');
    if (del) del.onclick = async () => { if (!(await U.confirmBox('¿Eliminar esta tarea?', { ok: 'Eliminar', danger: true }))) return; await S().remove('tasks', t.id); P.bump(); m.close(); toast('Tarea eliminada.'); P.refresh(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const v = U.readForm(f, F); v.clinic_id = f.clinic_id.value;
      if (!v.title) { f.title.classList.add('invalid'); return; }
      const rec = { ...t, ...v, id: t.id || P.uid('tk'), done: !!t.done, created_at: t.created_at || new Date().toISOString(), by: t.by || S().user?.name || '' };
      await S().save('tasks', rec); P.bump();
      m.close(); toast('Tarea guardada.'); P.refresh();
    };
  };
  A.exportTasksCSV = () => P.download(`tareas-${P.today()}.csv`, P.toCSV([{ label: 'Tarea', get: (t) => t.title }, { label: 'Tipo', get: (t) => t.type }, { label: 'Fecha', get: (t) => t.due }, { label: 'Hora', get: (t) => t.time }, { label: 'Prioridad', get: (t) => t.priority }, { label: 'Estado', get: (t) => (t.done ? 'Completada' : 'Pendiente') }, { label: 'Clínica', get: (t) => (t.clinic_id ? P.clinicName(t.clinic_id) : '') }, { label: 'Regla', get: (t) => t.rule || '' }, { label: 'Notas', get: (t) => t.notes }], D().tasks), 'text/csv');

  /* ---------- Agenda ---------- */
  const now = new Date();
  P.app.cal = { mode: window.innerWidth < 760 ? 'list' : 'month', y: now.getFullYear(), m: now.getMonth(), sel: P.today(), acts: true };
  const events = () => {
    const ev = D().tasks.filter((t) => t.due).map((t) => ({ date: t.due, time: t.time || '', title: t.title, kind: 'task', done: t.done, id: t.id, clinic: t.clinic_id, type: t.type }));
    if (P.app.cal.acts) D().activities.forEach((a) => { if (a.at && a.type !== 'Nota') ev.push({ date: C.toLocalDate(a.at), time: new Date(a.at).toTimeString().slice(0, 5), title: `${a.type}${a.outcome ? ' · ' + a.outcome : ''}`, kind: 'act', id: a.id, clinic: a.clinic_id, type: a.type }); });
    return ev.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  };
  const evHTML = (e) => `<span class="ev ${e.kind === 'act' ? 'act' : ''} ${e.done ? 'done' : ''}">${e.time ? esc(e.time) + ' ' : ''}${esc(e.title)}</span>`;
  const evRow = (e) => e.kind === 'task' ? P.taskRow(S().find('tasks', e.id)) : `<div class="item"><span class="ico blue">${icon('history')}</span><div class="grow click" data-act="openClinic" data-id="${esc(e.clinic)}" data-tab="actividad" role="button" tabindex="0"><b>${esc(e.title)}</b><small>${esc(e.time)} · ${esc(P.clinicName(e.clinic))} · realizada</small></div></div>`;
  P.views.agenda = () => {
    const cal = P.app.cal, ev = events();
    const byDay = {}; ev.forEach((e) => (byDay[e.date] = byDay[e.date] || []).push(e));
    const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const sel = cal.sel;
    let body = '', title = '';
    if (cal.mode === 'month') {
      title = `${MES[cal.m]} ${cal.y}`;
      const first = new Date(cal.y, cal.m, 1), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
      const cells = [];
      for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); cells.push(d); }
      body = `<div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => `<div class="dh">${d}</div>`).join('')}${cells.map((d) => { const iso = P.isoDate(d); const es = byDay[iso] || []; return `<div class="day ${d.getMonth() !== cal.m ? 'out' : ''} ${iso === P.today() ? 'today' : ''} ${iso === sel ? 'sel' : ''}" data-act="calDay" data-d="${iso}" role="button" tabindex="0" aria-label="${fmtDate(iso)}: ${es.length} elementos"><div class="dn">${d.getDate()}</div>${es.slice(0, 3).map(evHTML).join('')}${es.length > 3 ? `<span class="xs muted">+${es.length - 3}</span>` : ''}</div>`; }).join('')}</div>
        <div class="card mt"><h3>${fmtDate(sel)}</h3>${(byDay[sel] || []).map(evRow).join('') || '<p class="muted small">Nada este día.</p>'}${S().canWrite() ? `<button class="btn sm mt" data-act="newTaskOn" data-d="${sel}">${icon('plus')}Tarea este día</button>` : ''}</div>`;
    } else if (cal.mode === 'week') {
      const d0 = P.parseISO(sel); d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
      const days = [...Array(7)].map((_, i) => { const d = new Date(d0); d.setDate(d0.getDate() + i); return P.isoDate(d); });
      title = `Semana del ${fmtDate(days[0])}`;
      body = `<div class="week">${days.map((iso) => `<div class="wd ${iso === P.today() ? 'today' : ''}"><b class="small">${new Date(iso + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' })}</b>${(byDay[iso] || []).map((e) => `<div class="small" style="margin-top:6px" ${e.kind === 'task' ? `data-act="editTask" data-id="${esc(e.id)}" role="button" tabindex="0"` : ''}>${evHTML(e)}<div class="xs muted ellipsis">${esc(P.clinicName(e.clinic) === '(clínica eliminada)' ? '' : P.clinicName(e.clinic))}</div></div>`).join('')}</div>`).join('')}</div>`;
    } else if (cal.mode === 'day') {
      title = new Date(sel + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      body = `<div class="card">${(byDay[sel] || []).map(evRow).join('') || '<p class="muted small">Nada este día.</p>'}${S().canWrite() ? `<button class="btn sm mt" data-act="newTaskOn" data-d="${sel}">${icon('plus')}Tarea este día</button>` : ''}</div>`;
    } else {
      title = 'Próximos 30 días y atrasadas';
      const t = P.today(), end = P.addDays(t, 30);
      const late = D().tasks.filter((x) => !x.done && x.due && x.due < t);
      const days = Object.keys(byDay).filter((d) => d >= t && d <= end).sort();
      body = (late.length ? `<div class="card"><h3 class="late">Atrasadas (${late.length})</h3>${late.map(P.taskRow).join('')}</div>` : '') + (days.length ? days.map((d) => `<div class="card"><h3>${d === t ? 'Hoy · ' : ''}${new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>${byDay[d].map(evRow).join('')}</div>`).join('') : U.emptyState('calendar', 'Sin tareas en los próximos 30 días.'));
    }
    return `<div class="pagehead"><div><h1>Agenda</h1><div class="sub" style="text-transform:capitalize">${esc(title)}</div></div><div class="gap">${S().canWrite() ? `<button class="btn primary" data-act="newTask">${icon('plus')}Tarea</button>` : ''}<button class="btn" data-act="exportICS">${icon('calendar')}Exportar .ics</button></div></div>
      <div class="toolbar"><div class="seg">${[['month', 'Mes'], ['week', 'Semana'], ['day', 'Día'], ['list', 'Lista']].map(([k, l]) => `<button class="${cal.mode === k ? 'on' : ''}" data-act="calMode" data-m="${k}">${l}</button>`).join('')}</div>
        ${cal.mode !== 'list' ? `<button class="btn icon" data-act="calNav" data-n="-1" aria-label="Anterior">${icon('chevl')}</button><button class="btn" data-act="calToday">Hoy</button><button class="btn icon" data-act="calNav" data-n="1" aria-label="Siguiente">${icon('chevr')}</button>` : ''}
        <button class="chip ${cal.acts ? 'on' : ''}" data-act="calActs">Mostrar actividad realizada</button></div>${body}`;
  };
  A.calMode = (el) => { P.app.cal.mode = el.dataset.m; P.rerender(); };
  A.calActs = () => { P.app.cal.acts = !P.app.cal.acts; P.rerender(); };
  A.calDay = (el) => { P.app.cal.sel = el.dataset.d; P.rerender(); };
  A.calToday = () => { const n = new Date(); Object.assign(P.app.cal, { y: n.getFullYear(), m: n.getMonth(), sel: P.today() }); P.rerender(); };
  A.calNav = (el) => {
    const c = P.app.cal, n = +el.dataset.n;
    if (c.mode === 'month') { c.m += n; if (c.m < 0) { c.m = 11; c.y--; } if (c.m > 11) { c.m = 0; c.y++; } c.sel = P.isoDate(new Date(c.y, c.m, 1)); }
    else { c.sel = P.addDays(c.sel, n * (c.mode === 'week' ? 7 : 1)); const d = P.parseISO(c.sel); c.y = d.getFullYear(); c.m = d.getMonth(); }
    P.rerender();
  };
  A.newTaskOn = (el) => P.openTaskModal({ due: el.dataset.d });
  P.buildICS = (tasks) => {
    const escI = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pepper//Central de Captacion de Clinicas//ES', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Captación Pepper'];
    tasks.forEach((t) => {
      const d = t.due.replace(/-/g, '');
      lines.push('BEGIN:VEVENT', `UID:${t.id}@central-pepper`, `DTSTAMP:${stamp}`);
      if (t.time) { const s = d + 'T' + t.time.replace(':', '') + '00'; const e = new Date(t.due + 'T' + t.time); e.setMinutes(e.getMinutes() + 30); lines.push(`DTSTART;TZID=Europe/Madrid:${s}`, `DTEND;TZID=Europe/Madrid:${P.isoDate(e).replace(/-/g, '')}T${String(e.getHours()).padStart(2, '0')}${String(e.getMinutes()).padStart(2, '0')}00`); }
      else { lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${P.addDays(t.due, 1).replace(/-/g, '')}`); }
      lines.push(`SUMMARY:${escI(t.title + (t.clinic_id ? ' · ' + P.clinicName(t.clinic_id) : ''))}`, `DESCRIPTION:${escI(`${t.type || ''}${t.notes ? '\n' + t.notes : ''}`)}`, 'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  };
  A.exportICS = () => {
    const ts = D().tasks.filter((t) => !t.done && t.due);
    if (!ts.length) return toast('No hay tareas pendientes con fecha para exportar.', true);
    P.download(`agenda-pepper-${P.today()}.ics`, P.buildICS(ts), 'text/calendar');
    toast(`${ts.length} tareas exportadas a .ics.`);
  };
})();
