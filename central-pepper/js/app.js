/* Arranque, enrutado, acceso, buscador global y estructura general. */
(function () {
  const P = (window.P = window.P || {});
  const { esc } = P;
  const { icon, toast } = P.ui;
  const S = () => P.store;
  const A = (P.actions = P.actions || {});
  P.views = P.views || {}; P.after = P.after || {};

  const ROUTES = {
    hoy: { label: 'Hoy', ic: 'home', g: 'Trabajo diario' },
    grupos: { label: 'Grupos empresariales', ic: 'users', g: 'Trabajo diario' },
    proyecciones: { label: 'Proyecciones', ic: 'trend', g: 'Resultados' },
    actividad: { label: 'Productividad', ic: 'star', g: 'Resultados' },
    inteligencia: { label: 'Pepper Intelligence', ic: 'bolt', g: 'Resultados' },
    control: { label: 'Centro de control', ic: 'settings', g: 'Sistema' },
    clinicas: { label: 'Clínicas', ic: 'clinic', g: 'Trabajo diario' },
    embudo: { label: 'Embudo', ic: 'funnel', g: 'Trabajo diario' },
    agenda: { label: 'Agenda', ic: 'calendar', g: 'Trabajo diario' },
    tareas: { label: 'Tareas', ic: 'tasks', g: 'Trabajo diario' },
    mapa: { label: 'Mapa', ic: 'map', g: 'Mercado' },
    prospeccion: { label: 'Prospección', ic: 'radar', g: 'Mercado' },
    operaciones: { label: 'Operaciones', ic: 'euro', g: 'Resultados' },
    informes: { label: 'Informes', ic: 'chart', g: 'Resultados' },
    automatizaciones: { label: 'Automatizaciones', ic: 'bolt', g: 'Sistema' },
    importaciones: { label: 'Importaciones', ic: 'import', g: 'Sistema' },
    configuracion: { label: 'Configuración', ic: 'settings', g: 'Sistema' },
  };
  P.ROUTES = ROUTES;
  Object.assign(P.app, { theme: localStorage.getItem('pp_theme') || '', filters: P.emptyFilters(), view: localStorage.getItem('pp_view') || 'cards' });
  const theme = () => P.app.theme || P.prefs().theme || 'light';
  const applyTheme = () => { const t = theme(); document.documentElement.setAttribute('data-theme', t); document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#161515' : '#F4F4F4'); };
  P.route = () => {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const [k, qs] = h.split('?');
    return { key: ROUTES[k] ? k : 'hoy', params: Object.fromEntries(new URLSearchParams(qs || '')) };
  };

  const TABBAR = ['hoy', 'clinicas', 'embudo', 'inteligencia'];
  function shell() {
    const cloud = S().mode === 'cloud';
    const groups = [...new Set(Object.values(ROUTES).map((r) => r.g))];
    const pr = P.profile();
    document.getElementById('root').innerHTML = `<div class="shell">
      <aside class="side" id="side"><div class="brand"><img src="icons/logo-white.svg" alt="Pepper"><div><b>BASE DE CONTROL<br>DE ALTAS</b><span>JOSÉ ANDRÉS GÓMEZ</span></div></div>
        <nav class="nav" aria-label="Principal">${groups.map((g) => `<div class="ngroup">${g}</div>` + Object.entries(ROUTES).filter(([, r]) => r.g === g).map(([k, r]) => `<a href="#/${k}" data-route="${k}">${icon(r.ic)}<span>${r.label}</span><span class="badge hidden" data-badge="${k}"></span></a>`).join('')).join('')}</nav>
        <div class="sidefoot"><span class="syncpill"><span class="dot ${cloud ? '' : 'warn'}" id="syncdot"></span><span id="synctxt">${cloud ? 'Supabase · ' + esc(S().wsName) : 'Modo local (este navegador)'}</span></span><b>${esc(pr.name)}</b>${esc(pr.title)}${cloud ? ` · ${esc(S().role)}` : ''}</div></aside>
      <div class="main"><header class="topbar">
        <div class="mbrand show-m"><img src="icons/logo-red.svg" alt="Pepper"><b id="mtitle"></b></div>
        <div class="gsearch hide-m">${icon('search')}<input type="search" id="gsearch" placeholder="Buscar clínicas, contactos, teléfonos, tareas…" aria-label="Búsqueda global" autocomplete="off"><kbd>Ctrl K</kbd><div class="gsdrop hidden" id="gsdrop" role="listbox"></div></div>
        <div class="grow"></div>
        <span class="netpill" id="netpill" title="Estado de la conexión"><span class="dot"></span><span class="hide-m">En línea</span></span>
        <button class="btn icon show-m" data-act="openSearch" aria-label="Buscar">${icon('search')}</button>
        <button class="btn icon" data-act="theme" aria-label="Cambiar tema" title="Cambiar tema">${icon(theme() === 'dark' ? 'sun' : 'moon')}</button>
        ${cloud ? `<button class="btn icon hide-m" data-act="logout" aria-label="Cerrar sesión" title="Cerrar sesión (${esc(S().user.email)})">${icon('logout')}</button>` : ''}
        ${S().canWrite() ? `<button class="btn primary hide-m" data-act="newClinic">${icon('plus')}Nueva clínica</button>` : ''}</header>
        ${S().mode === 'local' ? `<div class="notice warn" style="border-radius:0;font-size:12.5px;padding:7px 14px"><b>MODO LOCAL:</b> datos solo en este navegador<span class="dk-inline">, sin sincronizar</span>. Nube: <a href="#/configuracion?tab=sistema">PENDIENTE DE CONFIGURAR</a>.</div>` : ''}
        <main id="view" tabindex="-1"></main></div>
      <nav class="tabbar" aria-label="Navegación">${TABBAR.map((k) => `<a href="#/${k}" data-route="${k}">${icon(ROUTES[k].ic)}<span>${ROUTES[k].label}</span><i class="badge hidden" data-badge="${k}"></i></a>`).join('')}<button data-act="toggleNav" aria-label="Más secciones">${icon('menu')}<span>Más</span></button></nav>
      ${S().canWrite() ? `<button class="fab" data-act="fab" aria-label="Crear">${icon('plus')}</button>` : ''}</div>`;
    const gs = document.getElementById('gsearch'), drop = document.getElementById('gsdrop');
    gs.addEventListener('input', () => renderSearch(gs.value, drop));
    gs.addEventListener('focus', () => gs.value && renderSearch(gs.value, drop));
    gs.addEventListener('blur', () => setTimeout(() => drop.classList.add('hidden'), 180));
    drop.addEventListener('click', (e) => { if (e.target.closest('[data-act]')) { drop.classList.add('hidden'); gs.value = ''; gs.blur(); } });
    gs.addEventListener('keydown', (e) => {
      if (searchKeys(e, drop)) return;
      if (e.key === 'Escape') { gs.value = ''; drop.classList.add('hidden'); gs.blur(); }
      if (e.key !== 'Enter') return;
      P.app.filters = { ...P.emptyFilters(), q: gs.value }; drop.classList.add('hidden');
      if (P.route().key === 'clinicas') P.rerender(); else location.hash = '#/clinicas';
      gs.blur();
    });
    net();
  }
  function net() {
    const el = document.getElementById('netpill'); if (!el) return;
    const on = navigator.onLine;
    el.innerHTML = `<span class="dot ${on ? '' : 'bad'}"></span><span class="hide-m">${on ? 'En línea' : 'Sin conexión'}</span>`;
    el.title = on ? 'Conectado' : 'Sin conexión: puedes consultar la app; los cambios en modo nube no se guardarán hasta recuperar la conexión.';
  }
  window.addEventListener('online', () => { net(); toast('Conexión recuperada'); if (S().mode === 'cloud' && S().ready) S().loadAll().catch(() => {}); });
  window.addEventListener('offline', () => { net(); toast('Sin conexión. En modo nube no se guardarán cambios hasta recuperarla.', true); });

  /* ---------- Buscador global ---------- */
  function searchAll(q) {
    const n = P.core.norm(q);
    if (n.length < 2) return null;
    const D = S().data;
    const clinics = P.filterClinics(D.clinics, { ...P.emptyFilters(), q }).slice(0, 7);
    const contacts = [];
    D.clinics.forEach((c) => (c.contacts || []).forEach((x) => { if (P.core.norm([x.name, x.role, x.phone, x.mobile, x.email].join(' ')).includes(n)) contacts.push({ c, x }); }));
    const tasks = D.tasks.filter((t) => !t.done && P.core.norm(t.title + ' ' + (t.notes || '')).includes(n)).slice(0, 4);
    return { clinics, contacts: contacts.slice(0, 5), tasks, total: P.filterClinics(D.clinics, { ...P.emptyFilters(), q }).length };
  }
  function renderSearch(q, box) {
    const r = searchAll(q);
    if (!r) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    const sec = (t, items) => (items ? `<div class="gsh">${t}</div>${items}` : '');
    box.innerHTML = r.clinics.length + r.contacts.length + r.tasks.length === 0 ? `<div class="gse">Sin resultados para «${esc(q)}»</div>` :
      sec('Clínicas', r.clinics.map((c) => `<button class="gsi" data-act="openClinic" data-id="${esc(c.id)}">${icon('clinic')}<span class="grow"><b>${esc(c.name)}</b><small>${esc([c.municipality, c.province].filter(Boolean).join(', '))} · ${esc(c.stage)} · ${esc(c.segment)}</small></span></button>`).join('')) +
      sec('Contactos', r.contacts.map(({ c, x }) => `<button class="gsi" data-act="openClinic" data-id="${esc(c.id)}" data-tab="contactos">${icon('user')}<span class="grow"><b>${esc(x.name || x.email || x.phone)}</b><small>${esc(x.role || '')} · ${esc(c.name)}${x.phone ? ' · ' + esc(x.phone) : ''}</small></span></button>`).join('')) +
      sec('Tareas', r.tasks.map((t) => `<button class="gsi" data-act="editTask" data-id="${esc(t.id)}">${icon('tasks')}<span class="grow"><b>${esc(t.title)}</b><small>${t.due ? P.fmtDate(t.due) : 'Sin fecha'} · ${esc(P.clinicName(t.clinic_id))}</small></span></button>`).join('')) +
      `<button class="gsi" data-act="searchAll" data-q="${esc(q)}">${icon('search')}<span class="grow"><b>Ver las ${r.total} clínicas con «${esc(q)}»</b></span></button>`;
    box.classList.remove('hidden');
  }
  function searchKeys(e, box) {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key) && !(e.key === 'Enter' && box.querySelector('.gsi.focus'))) return false;
    const items = [...box.querySelectorAll('button.gsi')];
    let i = items.findIndex((x) => x.classList.contains('focus'));
    if (e.key === 'Enter') { e.preventDefault(); items[i].click(); return true; }
    e.preventDefault(); items.forEach((x) => x.classList.remove('focus'));
    i = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
    items[i]?.classList.add('focus'); items[i]?.scrollIntoView({ block: 'nearest' });
    return true;
  }
  A.openSearch = () => {
    const m = P.ui.overlay(`<div class="psearch"><div class="sbox">${icon('search')}<input type="search" id="psq" placeholder="Buscar en todo el CRM…" autocomplete="off" enterkeyhint="search" aria-label="Buscar"></div><button class="btn ghost" data-x>Cerrar</button></div><div class="gsdrop static" id="psr"></div><p class="muted small center" id="psh">Busca por clínica, CIF, municipio, contacto, teléfono, correo o tarea.</p>`, { wide: true });
    m.el.classList.add('palette');
    const inp = m.ov.querySelector('#psq'), box = m.ov.querySelector('#psr');
    m.ov.querySelector('[data-x]').onclick = m.close;
    inp.addEventListener('input', () => { renderSearch(inp.value, box); box.classList.remove('hidden'); m.ov.querySelector('#psh').classList.toggle('hidden', inp.value.length >= 2); });
    inp.addEventListener('keydown', (e) => { if (searchKeys(e, box)) return; if (e.key === 'Enter') { m.close(); P.app.filters = { ...P.emptyFilters(), q: inp.value }; if (P.route().key === 'clinicas') P.rerender(); else location.hash = '#/clinicas'; } });
    box.addEventListener('click', (e) => { if (e.target.closest('[data-act]')) setTimeout(() => m.close(), 0); });
    setTimeout(() => inp.focus(), 30);
  };
  A.searchAll = (el) => { P.app.filters = { ...P.emptyFilters(), q: el.dataset.q }; if (P.route().key === 'clinicas') P.rerender(); else location.hash = '#/clinicas'; };
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); const g = document.getElementById('gsearch'); if (g && g.offsetParent) g.focus(); else A.openSearch(); }
  });
  A.fab = () => {
    const m = P.ui.overlay(`<h2>Crear</h2><div class="sheet">
      <button class="btn" data-x="clinic">${icon('clinic')}Nueva clínica</button><button class="btn" data-x="task">${icon('tasks')}Nueva tarea o seguimiento</button>
      <button class="btn" data-x="op">${icon('euro')}Registrar operación</button><button class="btn" data-x="det">${icon('radar')}Registrar detección</button><button class="btn" data-x="search">${icon('search')}Buscar</button></div>
      <div class="mf"><button class="btn ghost" data-x="no">Cancelar</button></div>`, { sheet: true });
    m.ov.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { m.close(); ({ clinic: () => A.newClinic(), task: () => P.openTaskModal({ due: P.today() }), op: () => P.openOpModal({}), det: () => A.newDetection(), search: () => A.openSearch(), no: () => {} })[b.dataset.x](); }));
  };

  function badges() {
    const D = S().data, t = P.today();
    const n = { tareas: D.tasks.filter((x) => !x.done && x.due && x.due < t).length, agenda: D.tasks.filter((x) => !x.done && x.due === t).length, prospeccion: D.detections.filter((d) => d.status === 'Pendiente de revisión').length, automatizaciones: D.runs.filter((r) => r.status === 'error' && (P.core.daysBetween(P.core.toLocalDate(r.started_at), t) ?? 99) <= 7).length, hoy: D.clinics.filter(P.QUICK.llamar_hoy.f).length };
    document.querySelectorAll('[data-badge]').forEach((b) => { const v = n[b.dataset.badge] || 0; b.textContent = v > 99 ? '99+' : v; b.classList.toggle('hidden', !v); b.classList.toggle('red', ['tareas', 'automatizaciones', 'hoy'].includes(b.dataset.badge)); });
  }

  P.charts = [];
  P.killCharts = () => { P.charts.forEach((c) => { try { c.destroy(); } catch {} }); P.charts = []; };
  P.rerender = function () {
    const { key, params } = P.route();
    const view = document.getElementById('view');
    if (!view) return;
    const y = window.scrollY;
    P.killCharts();
    try {
      view.innerHTML = P.views[key](params);
      P.after[key] && P.after[key](params);
    } catch (e) { console.error(e); view.innerHTML = `<div class="notice bad">ERROR — REQUIERE ATENCIÓN: no se pudo mostrar la sección (${esc(e.message)}).</div>`; }
    document.querySelectorAll('.nav a, .tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.route === key));
    const mt = document.getElementById('mtitle'); if (mt) mt.textContent = ROUTES[key].label;
    document.title = `${ROUTES[key].label} · Base de control de altas · Pepper`;
    badges();
    window.scrollTo(0, y);
  };
  let rt;
  P.refresh = function () { clearTimeout(rt); rt = setTimeout(() => { P.bump(); P.rerender(); P.refreshDrawer && P.refreshDrawer(); }, 20); };

  A.go = (el) => { location.hash = el.dataset.to; };
  A.toggleNav = () => document.body.classList.toggle('navopen');
  A.theme = () => { P.app.theme = theme() === 'dark' ? 'light' : 'dark'; localStorage.setItem('pp_theme', P.app.theme); applyTheme(); shell(); P.rerender(); };
  A.logout = async () => { await S().signOut(); location.hash = ''; location.reload(); };

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('.nav a')) document.body.classList.remove('navopen');
    if (document.body.classList.contains('navopen') && !t.closest('.side') && !t.closest('[data-act=toggleNav]')) document.body.classList.remove('navopen');
    const el = t.closest('[data-act]');
    if (!el || el.disabled) return;
    const inner = t.closest('a[href]:not([data-act]),button:not([data-act]),input,select,label');
    if (inner && el.contains(inner) && inner !== el) return;
    const fn = A[el.dataset.act];
    if (!fn) { console.warn('Acción sin manejador:', el.dataset.act); return; }
    if (el.tagName === 'A' && !el.dataset.native) e.preventDefault();
    const fail = (err) => { (err instanceof TypeError || err instanceof ReferenceError || err instanceof SyntaxError ? console.error : console.warn)(err); toast(err.message || String(err), true); };
    try { Promise.resolve(fn(el, e)).catch(fail); } catch (err) { fail(err); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
  });
  window.addEventListener('hashchange', () => { P.closeDrawer && P.closeDrawer(true); document.querySelectorAll('.overlay').forEach((o) => o.remove()); document.body.classList.remove('modal-open', 'navopen'); document.getElementById('gsdrop')?.classList.add('hidden'); if (S().ready) P.rerender(); window.scrollTo(0, 0); });

  /* ---------- Acceso (nube) ---------- */
  function loginScreen(msg) {
    document.getElementById('root').innerHTML = `<div class="login"><div class="box"><img class="logo" src="icons/logo-red.svg" alt="Pepper">
      <div class="eyebrow">José Andrés Gómez · Pepper</div><h1 style="margin-top:6px">Base de control de altas</h1><p class="muted small">Alta de clínicas y negocios para financiar con Pepper. Acceso privado.</p>
      <form id="lf" style="display:grid;gap:12px;margin-top:20px"><div class="fld"><label for="le">Correo electrónico</label><input id="le" type="email" name="email" required autocomplete="username"></div>
        <div class="fld"><label for="lp">Contraseña</label><input id="lp" type="password" name="pw" autocomplete="current-password"></div>
        <div id="lmsg" class="small" style="color:var(--bad)">${esc(msg || '')}</div>
        <button class="btn primary block">Entrar</button>
        <div class="gap small between"><a href="#" id="forgot">He olvidado mi contraseña</a><a href="#" id="magic">Enviarme un enlace de acceso</a></div></form>
      <p class="xs muted" style="margin-top:18px">Plataforma privada. El acceso lo concede un administrador del espacio de trabajo.</p></div></div>`;
    const f = document.getElementById('lf'), m = document.getElementById('lmsg');
    f.onsubmit = async (e) => {
      e.preventDefault(); m.style.color = 'var(--muted)'; m.textContent = 'Comprobando…';
      try { await S().signIn(f.email.value.trim(), f.pw.value); start(); }
      catch (err) { m.style.color = 'var(--bad)'; m.textContent = /invalid/i.test(err.message) ? 'Correo o contraseña incorrectos.' : err.message; }
    };
    const oneShot = (id, fn, ok) => (document.getElementById(id).onclick = async (e) => {
      e.preventDefault();
      if (!f.email.value.trim()) { m.style.color = 'var(--bad)'; m.textContent = 'Escribe primero tu correo.'; return; }
      try { await fn(f.email.value.trim()); m.style.color = 'var(--ok)'; m.textContent = ok; } catch (err) { m.style.color = 'var(--bad)'; m.textContent = err.message; }
    });
    oneShot('forgot', S().resetPassword, 'Si el correo existe, recibirás un enlace para restablecer la contraseña.');
    oneShot('magic', S().sendMagicLink, 'Si el correo tiene acceso, recibirás un enlace de entrada.');
  }
  function pendingScreen() {
    document.getElementById('root').innerHTML = `<div class="login"><div class="box"><img class="logo" src="icons/logo-red.svg" alt="Pepper"><h1>Acceso pendiente</h1>
      <p class="muted">Has iniciado sesión como <b>${esc(S().user.email)}</b>, pero no perteneces a ningún espacio de trabajo. Pide a un administrador que te añada.</p>
      <div class="notice mt"><b>¿Eres quien lo configura?</b> Crea tu espacio de trabajo y serás su administrador. Los datos de cada espacio están aislados por RLS.</div>
      <div class="fld mt"><label for="wsn">Nombre del espacio</label><input id="wsn" value="Captación Pepper · ${esc(P.profile().name)}"></div>
      <div class="gap mt"><button class="btn primary" id="claim">Crear espacio de trabajo</button><button class="btn" id="out">Cerrar sesión</button></div><div id="pm" class="small mt" style="color:var(--bad)"></div></div></div>`;
    document.getElementById('out').onclick = async () => { await S().signOut(); location.reload(); };
    document.getElementById('claim').onclick = async () => { try { await S().createWorkspace(document.getElementById('wsn').value.trim() || 'Captación Pepper'); start(); } catch (e) { document.getElementById('pm').textContent = e.message; } };
  }
  A.changePw = async () => {
    const pw = await P.ui.ask('Nueva contraseña', { label: 'Escribe la nueva contraseña (mínimo 8 caracteres)', required: true });
    if (!pw) return;
    if (pw.length < 8) return toast('La contraseña debe tener al menos 8 caracteres.', true);
    await S().updatePassword(pw); toast('Contraseña actualizada.');
  };

  let subscribed = false;
  async function start() {
    applyTheme();
    if (S().mode === 'cloud' && !S().user) return loginScreen();
    if (S().mode === 'cloud' && !S().ready) return S().role === null ? pendingScreen() : loginScreen();
    applyTheme();
    shell();
    if (!location.hash) location.hash = '#/hoy'; else P.rerender();
    if (!subscribed) { subscribed = true; S().onChange((why) => {
      if (why === 'auth-loading') { const v = document.getElementById('view'); if (v) v.innerHTML = '<div class="empty" style="padding:60px"><svg viewBox="0 0 24 24" width="40" height="40" stroke="var(--red)" fill="none" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v3M12 21v-3M3 12h3M21 12h-3"/><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur=".8s" repeatCount="indefinite"/></svg><div>Cargando tus clínicas…</div></div>'; }
      if (/^remote|load|restore|realtime/.test(why)) { P.refresh(); if (why === 'realtime') syncState(); }
      if (why === 'auth') location.reload();
    }); }
    if (S().mode === 'cloud' && S().canWrite()) {
      const left = S().localLeftovers();
      const nc = (left.clinics || []).length, tot = Object.values(left).reduce((a, x) => a + x.length, 0);
      if (tot && await P.ui.confirmBox(`En este dispositivo hay datos guardados en modo local (${nc} clínicas, ${tot} registros en total). ¿Subirlos a la nube para verlos en todos tus dispositivos?`, { ok: 'Subir a la nube' })) {
        try { const n = await S().uploadLocal(); toast(`${n} registros subidos a la nube.`); P.refresh(); } catch (e) { toast(e.message, true); }
      }
    }
    P.startNotifier();
    try { await P.maybeRunAlerts().catch(()=>{}); const run = await P.maybeAutoRun(); if (run && run.created) { toast(`Automatizaciones: ${run.created} tarea${run.created > 1 ? 's' : ''} nueva${run.created > 1 ? 's' : ''} para revisar.`); P.refresh(); } } catch (e) { toast(e.message, true); }
  }
  function syncState() {
    const d = document.getElementById('syncdot'), t = document.getElementById('synctxt'); if (!d) return;
    const ok = S().realtime === 'SUBSCRIBED';
    d.className = 'dot ' + (ok ? '' : 'warn');
    t.textContent = 'Supabase · ' + S().wsName + (ok ? ' · tiempo real' : ' · tiempo real no conectado');
  }

  window.addEventListener('DOMContentLoaded', async () => {
    applyTheme();
    try {
      await S().init();
      S().onChange((why) => { if (why === 'recovery') A.changePw(); });
      await start();
    } catch (e) {
      console.error(e);
      document.getElementById('root').innerHTML = `<div class="login"><div class="box"><h1>No se pudo iniciar</h1><p class="notice bad">ERROR — REQUIERE ATENCIÓN: ${esc(e.message || e)}</p><p class="small muted">Comprueba <code>config.js</code> y que <code>sql/schema.sql</code> se ha ejecutado en Supabase.</p><a class="btn" href="">Reintentar</a></div></div>`;
    }
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
