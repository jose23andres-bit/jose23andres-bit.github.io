/* Lógica de aplicación sobre los datos del store (navegador). */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const S = () => P.store;
  const D = () => P.store.data;
  P.app = P.app || {}; P.views = P.views || {}; P.after = P.after || {}; P.actions = P.actions || {};

  P.profile = () => ({ ...C.PROFILE_DEFAULT, ...(S().setting('profile') || {}) });
  P.prefs = () => ({ ...C.PREFS_DEFAULT, ...(S().setting('prefs') || {}) });
  P.templates = () => {
    const t = S().setting('templates') || {};
    const merge = (base, over) => Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { ...v, ...((over || {})[k] || {}) }]).concat(Object.entries(over || {}).filter(([k]) => !base[k])));
    return { call: merge(C.CALL_SCRIPTS, t.call), email: merge(C.EMAIL_TEMPLATES, t.email), whatsapp: merge(C.WHATSAPP_TEMPLATES, t.whatsapp), signature: t.signature ?? C.SIGNATURE };
  };
  const AGR_DEFAULT = [
    { key: 'strongman', segment: 'Convenio Strongman', name: 'Convenio Strongman', active: true, conditions: [], pending: ['Condiciones concretas del convenio (pendientes de confirmar con Pepper / Strongman)'], notes: '' },
    { key: 'phibo', segment: 'Convenio Phibo', name: 'Convenio Phibo', active: true, conditions: [], pending: ['Condiciones concretas del convenio (pendientes de confirmar con Pepper / Phibo)'], notes: '' },
  ];
  P.agreements = () => { const s = S().setting('agreements'); return AGR_DEFAULT.map((d) => ({ ...d, ...((s?.items || []).find((x) => x.key === d.key) || {}) })); };
  P.agreementFor = (c) => P.agreements().find((a) => a.segment === c.segment) || null;
  P.rules = () => C.rulesConfig(S().setting('rules'), P.prefs());

  /* Índice derivado, recalculado bajo demanda */
  let _ix = null, _ixKey = '';
  P.ix = () => {
    const k = [D().activities.length, D().operations.length, D().tasks.length, P._ver || 0].join(':');
    if (!_ix || k !== _ixKey) { _ix = C.index(D()); _ixKey = k; }
    return _ix;
  };
  P.bump = () => { P._ver = (P._ver || 0) + 1; };
  P.req = (c) => C.requirement(c);
  P.score = (c) => C.score(c, P.ix(), P.today());
  P.lastAct = (c) => C.lastActivity(c, P.ix());
  P.lastOp = (c) => C.lastOperation(c, P.ix());
  P.clinicOps = (c) => P.ix().ops[c.id] || [];
  P.clinicActs = (c) => (P.ix().acts[c.id] || []).slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  P.clinicTasks = (c) => P.ix().tasks[c.id] || [];
  P.inStage = (c) => C.daysBetween(C.stageSince(c), P.today()) ?? 0;
  P.blocked = (c) => !C.contactable(c);
  P.clinicName = (id) => S().find('clinics', id)?.name || '(clínica eliminada)';

  /* Contexto para plantillas */
  P.tplCtx = (c, contact) => {
    const pr = P.profile();
    const ct = contact || C.primaryContact(c) || {};
    const agr = P.agreementFor(c);
    const conds = agr && agr.active && agr.conditions.filter((x) => x.verified).length ? agr.conditions.filter((x) => x.verified).map((x) => `· ${x.label}: ${x.value}`).join('\n') : (agr ? '[CONDICIONES PENDIENTES DE CONFIRMAR: no las menciones hasta tenerlas por escrito]' : '');
    const docs = (c.affiliation?.docs_pending || []).filter(Boolean);
    return { clinica: c.name || '', contacto: ct.name || 'equipo de ' + (c.name || 'la clínica'), comercial: pr.name, cargo: pr.title, telefono: pr.phone, email: pr.email, enlace_alta: pr.link, sector: (c.sector || 'salud').toLowerCase(), convenio: agr?.name || '', condiciones_convenio: conds, documentacion_pendiente: docs.length ? docs.join(', ') : '[indica la documentación pendiente en la pestaña Afiliación]', municipio: c.municipality || '' };
  };

  /* ---------- Filtros ---------- */
  P.emptyFilters = () => ({ q: '', quick: '', sector: '', segment: '', stage: '', priority: '', region: '', province: '', owner: '', verify: '', req: '', tag: '', sort: 'score' });
  const ACTIVE = C.ACTIVE_PIPELINE || ['Colaborador activado', 'Primera operación', 'Colaborador recurrente', 'Alta activa', 'Activa recurrente'];
  const STUCK = ['Documentación pendiente', 'Alta en proceso', 'Formulario enviado', 'Afiliación en curso'];
  P.ACTIVE_STAGES = ACTIVE;
  P.STAGE_GROUP = C.STAGE_GROUP;
  const sinceOp = (c) => { const lo = P.lastOp(c); return lo ? C.daysBetween(lo, P.today()) : Infinity; };
  const openTasks = (c) => P.clinicTasks(c).filter((t) => !t.done);
  P.QUICK = {
    llamar_hoy: { l: 'Llamar hoy', f: (c) => !P.blocked(c) && (openTasks(c).some((t) => t.due && t.due <= P.today() && ['Llamada', 'Seguimiento', 'Documentación'].includes(t.type)) || (c.next_action_date && c.next_action_date <= P.today())) },
    atrasadas: { l: 'Atrasadas', f: (c) => openTasks(c).some((t) => t.due && t.due < P.today()) || (c.next_action_date && c.next_action_date < P.today()) },
    atascadas: { l: 'Empresas atascadas', f: (c) => (c.stage === 'Documentación pendiente' || c.stage === 'Alta en proceso') && P.inStage(c) >= 7 },
    convenios: { l: 'Convenios sin contactar', f: (c) => C.isConvenio(c) && !P.blocked(c) && !(P.ix().acts[c.id] || []).length },
    sin_contactar: { l: 'Sin contactar', f: (c) => c.stage === 'Identificado' || c.stage === 'Pendiente de contacto' },
    nuevas: { l: 'Clínicas nuevas', f: (c) => (C.daysBetween(C.toLocalDate(c.created_at), P.today()) ?? 99) <= 7 },
    sin_responsable: { l: 'Sin responsable', f: (c) => !c.owner },
    requisitos: { l: 'Requisitos pendientes', f: (c) => P.req(c).result === 'PENDIENTE DE VERIFICAR' },
    sin_ops_30: { l: 'Activas sin operaciones 30 días', f: (c) => P.ACTIVE_STAGES.includes(c.stage) && sinceOp(c) >= 30 },
    sin_ops_60: { l: 'Activas sin operaciones 60 días', f: (c) => P.ACTIVE_STAGES.includes(c.stage) && sinceOp(c) >= 60 },
    sin_verificar: { l: 'Datos sin verificar', f: (c) => c.verify_state !== 'Verificado' },
    no_contactar: { l: 'No contactar', f: (c) => !!c.no_contact || c.stage === 'No contactar' },
  };
  const hay = (c) => C.norm([c.name, c.legal_name, c.cif, c.internal_id, c.municipality, c.province, c.region, c.address, c.cp, c.sector, (c.specialties || []).join(' '), (c.tags || []).join(' '), c.phone, c.email, c.web, c.notes, ...(c.contacts || []).flatMap((x) => [x.name, x.role, x.phone, x.mobile, x.email])].join(' '));
  P.filterClinics = (list, f) => {
    const n = C.norm(f.q);
    const terms = n ? n.split(' ') : [];
    const out = list.filter((c) => {
      if (f.quick && P.QUICK[f.quick] && !P.QUICK[f.quick].f(c)) return false;
      if (f.quick !== 'no_contactar' && !f.stage && (c.stage === 'Descartada') && !n) return false;
      if (f.group_id && c.group_id !== f.group_id) return false;
      if (f.sector && c.sector !== f.sector) return false;
      if (f.segment && c.segment !== f.segment) return false;
      if (f.stage && c.stage !== f.stage) return false;
      if (f.priority && c.priority !== f.priority) return false;
      if (f.region && c.region !== f.region) return false;
      if (f.province && c.province !== f.province) return false;
      if (f.owner && (c.owner || '') !== f.owner) return false;
      if (f.verify && (c.verify_state || 'No verificado') !== f.verify) return false;
      if (f.req && P.req(c).result !== f.req) return false;
      if (f.tag && !(c.tags || []).includes(f.tag)) return false;
      if (terms.length) { const h = hay(c); if (!terms.every((t) => h.includes(t))) return false; }
      return true;
    });
    const PR = { Urgente: 0, Alta: 1, Media: 2, Baja: 3 };
    const sorters = {
      score: (a, b) => P.score(b).score - P.score(a).score,
      priority: (a, b) => (PR[a.priority] ?? 2) - (PR[b.priority] ?? 2) || P.score(b).score - P.score(a).score,
      name: (a, b) => (a.name || '').localeCompare(b.name || '', 'es'),
      next: (a, b) => (a.next_action_date || '9999').localeCompare(b.next_action_date || '9999'),
      recent: (a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''),
      stage: (a, b) => C.ALL_STAGES.indexOf(a.stage) - C.ALL_STAGES.indexOf(b.stage),
    };
    return out.sort(sorters[f.sort] || sorters.score);
  };
  P.owners = () => [...new Set(D().clinics.map((c) => c.owner).filter(Boolean))].sort();
  P.allTags = () => [...new Set(D().clinics.flatMap((c) => c.tags || []))].sort();

  /* ---------- Clínica ---------- */
  P.newClinic = (over = {}) => ({
    id: P.uid('cl'), name: '', legal_name: '', cif: '', internal_id: '', sector: 'Dental', specialties: [], address: '', cp: '', municipality: '', province: '', region: '', lat: null, lon: null,
    phone: '', email: '', web: '', social: '', tags: [], contacts: [], segment: 'Nueva captación', stage: 'Identificado', stage_at: new Date().toISOString(), priority: 'Media', owner: P.profile().name,
    source: 'Alta manual', source_url: '', legal_basis: 'Interés legítimo (prospección B2B de datos profesionales)', verify_state: 'No verificado', no_contact: false, no_contact_reason: '', no_contact_at: '',
    req_years_activity: null, req_years_state: 'Pendiente', req_collegiate_years: null, req_collegiate_state: 'Pendiente', req_collegiate_number: '', req_college: '', req_notes: '',
    pot_patients_month: null, pot_avg_ticket: null, pot_financeable_pct: null, pot_notes: '', had_financing: '',
    next_action: '', next_action_date: '', affiliation: { form_sent_at: '', docs_pending: [], started_at: '', active_at: '', pepper_id: '', notes: '' }, notes: '',
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...over,
  });
  P.TRACKED = [['name', 'Nombre'], ['legal_name', 'Razón social'], ['cif', 'CIF'], ['sector', 'Sector'], ['segment', 'Segmento'], ['stage', 'Fase'], ['priority', 'Prioridad'], ['owner', 'Responsable'], ['address', 'Dirección'], ['cp', 'CP'], ['municipality', 'Municipio'], ['province', 'Provincia'], ['region', 'Comunidad'], ['phone', 'Teléfono'], ['email', 'Correo'], ['web', 'Web'], ['verify_state', 'Verificación'], ['no_contact', 'No contactar'], ['req_years_activity', 'Años de actividad'], ['req_years_state', 'Evidencia actividad'], ['req_collegiate_years', 'Años colegiado'], ['req_collegiate_state', 'Evidencia colegiación'], ['pot_patients_month', 'Pacientes/mes estimados'], ['pot_avg_ticket', 'Ticket medio estimado'], ['next_action', 'Próxima acción'], ['next_action_date', 'Fecha próxima acción']];
  P.diff = (a, b) => P.TRACKED.filter(([k]) => String(a?.[k] ?? '') !== String(b?.[k] ?? '')).map(([k, l]) => ({ field: k, label: l, from: a?.[k] ?? '', to: b?.[k] ?? '' }));
  P.log = (clinic_id, kind, summary, extra = {}) => S().save('history', { id: P.uid('hi'), clinic_id, at: new Date().toISOString(), by: S().user?.name || '', kind, summary, ...extra });

  P.saveClinic = async (c, { reason } = {}) => {
    const prev = S().find('clinics', c.id);
    const t = C.classifyTerritory(c);
    if (t.province) c.province = t.province;
    if (t.region) c.region = t.region;
    if (c.no_contact && !c.no_contact_at) c.no_contact_at = new Date().toISOString();
    if (!c.no_contact) { c.no_contact_at = ''; }
    c.updated_at = new Date().toISOString(); c.updated_by = S().user?.name || '';
    if (prev && prev.stage !== c.stage) c.stage_at = new Date().toISOString();
    const copy = JSON.parse(JSON.stringify(c));
    await S().save('clinics', copy);
    if (!prev) await P.log(c.id, 'alta', `Clínica creada (${c.source || 'alta manual'})`);
    else {
      const ch = P.diff(prev, c).filter((x) => x.field !== 'stage');
      if (prev.stage !== c.stage) await P.log(c.id, 'fase', `Fase: ${prev.stage} → ${c.stage}`, { from: prev.stage, to: c.stage, reason: reason || '' });
      if (ch.length) await P.log(c.id, 'cambio', `Datos modificados (${ch.length})`, { changes: ch });
    }
    P.bump();
    return copy;
  };
  P.changeStage = async (c, to, reason) => {
    if (c.stage === to) return c;
    const next = { ...JSON.parse(JSON.stringify(c)), stage: to };
    if (to === 'No contactar') { next.no_contact = true; next.no_contact_reason = next.no_contact_reason || reason; }
    if (to === 'Formulario enviado' && !next.affiliation.form_sent_at) next.affiliation.form_sent_at = P.today();
    if (to === 'Afiliación en curso' && !next.affiliation.started_at) next.affiliation.started_at = P.today();
    if (to === 'Alta activa' && !next.affiliation.active_at) next.affiliation.active_at = P.today();
    return P.saveClinic(next, { reason });
  };
  P.deleteClinic = async (c) => {
    for (const k of ['activities', 'tasks', 'operations']) for (const x of D()[k].filter((y) => y.clinic_id === c.id)) await S().remove(k, x.id);
    for (const d of D().documents.filter((y) => y.clinic_id === c.id)) await S().removeDoc(d).catch(() => S().remove('documents', d.id));
    await S().remove('clinics', c.id);
    await P.log(c.id, 'borrado', `Clínica eliminada: ${c.name}`);
    await S().audit('borrado', `Clínica eliminada: ${c.name} (${c.id})`);
    P.bump();
  };
  P.addActivity = async (a) => {
    const rec = { id: P.uid('ac'), at: new Date().toISOString(), by: S().user?.name || '', ...a };
    await S().save('activities', rec);
    P.bump();
    return rec;
  };

  /* ---------- Notificaciones internas (calculadas) ---------- */
  P.notifications = () => {
    const out = [];
    const t = P.today();
    const overdue = D().tasks.filter((x) => !x.done && x.due && x.due < t);
    if (overdue.length) out.push({ lvl: 'bad', text: `${overdue.length} tarea${overdue.length > 1 ? 's' : ''} atrasada${overdue.length > 1 ? 's' : ''}`, to: '#/tareas' });
    const todayT = D().tasks.filter((x) => !x.done && x.due === t);
    if (todayT.length) out.push({ lvl: 'warn', text: `${todayT.length} tarea${todayT.length > 1 ? 's' : ''} para hoy`, to: '#/agenda' });
    const det = D().detections.filter((x) => x.status === 'Pendiente de revisión').length;
    if (det) out.push({ lvl: 'info', text: `${det} detección${det > 1 ? 'es' : ''} pendiente${det > 1 ? 's' : ''} de revisión`, to: '#/prospeccion' });
    const stuck = D().clinics.filter(P.QUICK.atascadas.f).length;
    if (stuck) out.push({ lvl: 'warn', text: `${stuck} alta${stuck > 1 ? 's' : ''} atascada${stuck > 1 ? 's' : ''} 7+ días`, to: '#/clinicas?q=atascadas' });
    const errs = D().runs.filter((r) => r.status === 'error' && (C.daysBetween(C.toLocalDate(r.started_at), t) ?? 99) <= 7).length;
    if (errs) out.push({ lvl: 'bad', text: `Automatización: ${errs} ejecución con errores`, to: '#/automatizaciones' });
    return out;
  };

  /* ---------- Avisos del dispositivo (Notification API) ---------- */
  P.notifSupported = () => 'Notification' in window;
  P.notifState = () => (!P.notifSupported() ? 'no-soportado' : Notification.permission);
  P.enableNotif = async () => {
    if (!P.notifSupported()) throw new Error('Este navegador no permite avisos. En iPhone: instala la app en la pantalla de inicio (iOS 16.4 o superior) y actívalos desde ella.');
    const r = await Notification.requestPermission();
    if (r !== 'granted') throw new Error('Has denegado los avisos. Puedes activarlos en Ajustes del sistema › Notificaciones.');
    P.notify('Avisos activados', 'Te avisaré de las tareas del día y de las que tengan hora.');
    return r;
  };
  P.notify = async (title, body, tag) => {
    if (P.notifState() !== 'granted') return false;
    const opts = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png' };
    try { const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()); if (reg) { await reg.showNotification(title, opts); return true; } } catch {}
    try { new Notification(title, opts); return true; } catch { return false; }
  };
  P.checkReminders = async () => {
    if (!P.prefs().notifications || P.notifState() !== 'granted' || !S().ready) return 0;
    const t = P.today(), now = new Date(), hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const sent = JSON.parse(localStorage.getItem('pp_notified') || '{}');
    let n = 0;
    const key = 'resumen-' + t;
    const due = D().tasks.filter((x) => !x.done && x.due && x.due <= t);
    if (!sent[key] && due.length && hm >= P.prefs().work_start) { await P.notify('Tareas de hoy', `${due.length} tarea${due.length > 1 ? 's' : ''} pendiente${due.length > 1 ? 's' : ''} para hoy o atrasada${due.length > 1 ? 's' : ''}.`, key); sent[key] = 1; n++; }
    for (const x of D().tasks.filter((y) => !y.done && y.due === t && y.time && y.time <= hm)) {
      const k = 'tk-' + x.id + '-' + t; if (sent[k]) continue;
      await P.notify(x.title, `${x.time} · ${x.clinic_id ? P.clinicName(x.clinic_id) : x.type || 'Tarea'}`, k); sent[k] = 1; n++;
    }
    Object.keys(sent).forEach((k) => { if (!k.includes(t)) delete sent[k]; });
    localStorage.setItem('pp_notified', JSON.stringify(sent));
    return n;
  };
  P.startNotifier = () => { if (P._notifTimer) return; P.checkReminders(); P._notifTimer = setInterval(P.checkReminders, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) P.checkReminders(); }); };

  /* ---------- Reglas ---------- */
  P.runRulesNow = async (trigger = 'manual') => {
    const started = new Date().toISOString();
    const rules = P.rules();
    let res, status = 'ok', error = '';
    try {
      res = C.runRules(D(), { today: P.today(), rules, uid: P.uid, by: 'Automatización' });
      if (res.tasks.length) await S().saveMany('tasks', res.tasks);
      for (const tk of res.tasks) await P.log(tk.clinic_id, 'automatizacion', `Regla ${tk.rule}: tarea creada «${tk.title}»`);
    } catch (e) { status = 'error'; error = e.message || String(e); res = res || { tasks: [], perRule: [] }; }
    const run = { id: P.uid('rn'), kind: 'rules', trigger, started_at: started, finished_at: new Date().toISOString(), status, error, created: res.tasks.length, perRule: res.perRule.map((r) => ({ key: r.key, name: r.name, active: r.active, affected: r.affected.length, created: r.created, skipped: r.skipped })), where: 'navegador' };
    await S().save('runs', run);
    P.bump();
    if (status === 'error') throw new Error('Error en las automatizaciones: ' + error);
    return run;
  };
  P.lastRun = (kind = 'rules') => D().runs.filter((r) => r.kind === kind).sort((a, b) => (b.started_at || '').localeCompare(a.started_at || ''))[0] || null;
  P.maybeAutoRun = async () => {
    if (!S().canWrite() || !P.prefs().auto_rules_on_open) return null;
    const lr = P.lastRun('rules');
    if (lr && C.toLocalDate(lr.started_at) === P.today()) return null;
    return P.runRulesNow('apertura');
  };
})();
