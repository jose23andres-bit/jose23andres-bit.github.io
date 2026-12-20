/* VOLVER A TI · ORÍGENES — CRM interno · arranque, navegación, acceso y acciones.
   Solo para el equipo. Los permisos reales los aplica la base de datos (RLS); aquí solo se ocultan botones. */
(function () {
  'use strict';
  const VT = window.VT, D = VT.Data, ui = VT.ui, ENT = VT.ENT, V = VT.V;
  const { $, $$, esc, L, lab, money, T, byId, live, Modal, toast } = VT;
  const I = p => VT.ICON(p);
  const ROUTES = [
    ['General', [['panel', 'Panel', 'dashboard', I('<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>')],
      ['bandeja', 'Bandeja de la web', 'orders', I('<path d="M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6z"/>')], ['agenda', 'Agenda', 'tasks', I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')]]],
    ['Ventas', [['pedidos', 'Pedidos', 'orders', I('<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5zM3 7.5L12 12l9-4.5M12 12v9"/>')], ['clientes', 'Clientes', 'customers', I('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20c0-2.6-1.4-4.6-3.5-5.5"/>')],
      ['presupuestos', 'Presupuestos', 'quotes', I('<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/>')], ['colaboraciones', 'Colaboraciones', 'partners', I('<path d="M8 12l3 3 5-6M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z"/>')]]],
    ['Operaciones', [['catalogo', 'Catálogo', 'catalog', I('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>')], ['inventario', 'Inventario y compras', 'inventory', I('<path d="M3 9l9-5 9 5v10H3zM9 19v-6h6v6"/>')],
      ['logistica', 'Logística', 'logistics', I('<path d="M2 7h11v9H2zM13 10h4l4 4v2h-8zM6 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01"/>')], ['incidencias', 'Incidencias', 'incidents', I('<path d="M12 3l9.5 17h-19zM12 10v4M12 17v.5"/>')]]],
    ['Finanzas', [['cobros', 'Cobros', 'payments', I('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h3"/>')], ['gastos', 'Gastos', 'finance', I('<path d="M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"/>')],
      ['informes', 'Informes', 'finance', I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>')]]],
    ['Empresa', [['proveedores', 'Proveedores', 'partners', I('<path d="M3 21V8l6-4 6 4v13M15 12h6v9M7 12h4M7 16h4"/>')], ['plantillas', 'Plantillas', 'templates', I('<path d="M4 5h16v11H8l-4 4z"/>')],
      ['equipo', 'Equipo y permisos', 'team', I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>')], ['auditoria', 'Auditoría', 'audit', I('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 5-5"/>')],
      ['ajustes', 'Ajustes', 'settings', I('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>')]]]
  ];
  const FLAT = ROUTES.flatMap(g => g[1]);
  const LISTROUTES = ['pedidos', 'clientes', 'presupuestos', 'colaboraciones', 'proveedores', 'incidencias', 'gastos', 'catalogo', 'cobros', 'bandeja', 'auditoria', 'inventario', 'logistica'];
  const allowed = () => FLAT.filter(r => D.can(r[2], 'read'));
  function route() { const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/'); const ok = allowed(); const k = h[0] === 'buscar' || h[0] === 'perfil' ? h[0] : ok.some(r => r[0] === h[0]) ? h[0] : (ok[0] || ['panel'])[0]; return { k, id: h[1] || null }; }

  /* ── Navegación lateral ── */
  function counts() {
    const t = VT.todayISO(), c = {};
    if (D.loaded.orders) c.pedidos = live(T('orders')).filter(o => ['recibido', 'pendiente_confirmacion'].includes(o.status)).length;
    if (D.loaded.web_requests) c.bandeja = T('web_requests').filter(w => w.status === 'nuevo').length;
    if (D.loaded.tasks) c.agenda = T('tasks').filter(x => x.status !== 'done' && x.status !== 'cancelled' && x.due_at && x.due_at.slice(0, 10) <= t).length;
    if (D.loaded.incidents) c.incidencias = live(T('incidents')).filter(i => !['resuelta', 'cerrada'].includes(i.status)).length;
    if (D.loaded.quotes) c.presupuestos = live(T('quotes')).filter(q => q.status === 'new' || q.status === 'por_validar').length;
    return c;
  }
  function paintNav() {
    const c = counts(), cur = route().k;
    paintTabbar(c);
    $('#nav').innerHTML = ROUTES.map(([g, items]) => { const vis = items.filter(r => D.can(r[2], 'read')); return vis.length ? `<div class="grp">${esc(g)}</div>` + vis.map(([k, n, , ic]) => `<a href="#/${k}" class="${cur === k ? 'on' : ''}">${ic}${esc(n)}${c[k] ? `<span class="n${['agenda', 'bandeja', 'incidencias'].includes(k) ? ' hot' : ''}">${c[k]}</span>` : ''}</a>`).join('') : ''; }).join('');
  }
  /* ── Móvil: menú lateral con fondo y barra inferior de accesos ── */
  function sideOpen(on) {
    $('#side').classList.toggle('open', on); document.body.classList.toggle('side-on', on);
    const b = $('#burger'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  VT.sideOpen = sideOpen;
  const TABS = [['panel', 'Panel'], ['pedidos', 'Pedidos'], ['clientes', 'Clientes'], ['agenda', 'Agenda']];
  function paintTabbar(c) {
    const bar = $('#tabbar'); if (!bar) return;
    const cur = route().k, ok = allowed().map(r => r[0]), icon = k => (FLAT.find(r => r[0] === k) || [])[3] || '';
    const tabs = TABS.filter(([k]) => ok.includes(k)).slice(0, 4);
    const onMore = !tabs.some(([k]) => k === cur);
    bar.innerHTML = tabs.map(([k, n]) => `<a href="#/${k}" class="${cur === k ? 'on' : ''}"${cur === k ? ' aria-current="page"' : ''}>${icon(k)}<span>${esc(n)}</span>${c[k] ? `<i>${c[k] > 9 ? '9+' : c[k]}</i>` : ''}</a>`).join('') +
      `<button type="button" data-tab-more class="${onMore ? 'on' : ''}" aria-label="Más secciones">${I('<path d="M4 7h16M4 12h16M4 17h16"/>')}<span>Más</span></button>`;
  }
  function paintWho() {
    const a = D.access || {}, m = VT.member(a.member), me = D.me || { email: a.email || (D.user || {}).email }, A = window.VT_Avatar;
    const name = me.full_name || (m && m.full_name) || a.email || (D.user || {}).email || '';
    $('#who').innerHTML = `<div class="sync ${D.mode === 'demo' ? 'demo' : ''}">${D.mode === 'demo' ? 'Demostración · no se guarda nada' : 'Conectado · datos en Supabase'}</div>
      <a class="whome" href="#/perfil" title="Mi perfil">${A.html(Object.assign({}, me, { full_name: name }), 38)}<span><b>${esc(name)}</b><span>${esc(lab('roles', a.role))}${m ? ' · ' + (m.flags || []).map(f => VT.FLAG[f]).join('') : ''}</span></span></a>
      <div class="links"><a href="#/perfil">Mi perfil</a><a href="../index.html">Ver la web</a><button type="button" data-act="logout">${D.mode === 'demo' ? 'Salir de la demo' : 'Cerrar sesión'}</button></div>`;
    const t = $('#me'); if (t) { t.innerHTML = A.html(Object.assign({}, me, { full_name: name }), 38); t.setAttribute('aria-label', 'Mi perfil · ' + name); t.classList.toggle('on', route().k === 'perfil'); }
  }
  VT.paintWho = paintWho;
  function paintBanner() {
    let h = '';
    if (D.mode === 'demo') h = '<span><b>Demostración</b> con datos de ejemplo: nada de lo que hagas se guarda. Para usar el CRM de verdad conecta la base de datos (guía en <a href="../database/README.md" target="_blank" rel="noopener" style="text-decoration:underline">database/README.md</a>).</span><button class="btn sm" type="button" data-act="logout">Salir de la demo</button>';
    let old = null; try { old = localStorage.getItem('vt-crm'); } catch (e) { /* sin acceso */ }
    if (old) h += (h ? '</div><div id="banner2" style="padding:10px 0 0;display:flex;gap:8px;flex-wrap:wrap;width:100%">' : '') + '<span>Este navegador guarda datos del CRM anterior (transportistas, proveedores y pedidos locales). Descarga una copia antes de borrarlos.</span><button class="btn sm line" type="button" data-act="oldexport">Descargar copia</button><button class="btn sm line" type="button" data-act="olddrop">Borrarlos del navegador</button>';
    $('#banner').innerHTML = h;
  }
  /* ── Avisos inteligentes: con ✓ (o al abrirlo) el aviso se quita; si no, se quita solo a las 24 horas,
        o antes si el pedido, presupuesto, colaboración o incidencia ya se ha atendido. ── */
  const NOTIF_TTL = 24 * 3600e3, NOTIF_T = { pedidos: 'orders', presupuestos: 'quotes', colaboraciones: 'collaboration_leads', incidencias: 'incidents' };
  const notifRef = n => { const m = String(n.link || '').match(/^#\/(\w+)\/([0-9a-f-]{36})$/i); return m && NOTIF_T[m[1]] ? { table: NOTIF_T[m[1]], id: m[2] } : null; };
  function notifDone(n) {
    const ref = notifRef(n); if (!ref || !D.loaded[ref.table]) return false;
    const r = byId(ref.table, ref.id); if (!r) return false;  // si no se encuentra, el aviso se queda: mejor que perderlo
    if (r.deleted_at) return true;
    const t = n.title || '';
    if (ref.table === 'quotes') return /^Presupuesto por validar/.test(t) ? r.status !== 'por_validar' : !['new', 'por_validar'].includes(r.status);
    if (ref.table === 'orders') return ['entregado', 'cancelado', 'reembolsado'].includes(r.status) || (/^Nuevo pedido/.test(t) && r.status !== 'recibido');
    if (ref.table === 'collaboration_leads') return r.status !== 'new';
    if (ref.table === 'incidents') return ['resuelta', 'cerrada'].includes(r.status);
    return false;
  }
  function notifList() {
    const me = (D.user || {}).id, now = Date.now();
    return T('notifications').filter(n => (!n.user_id || n.user_id === me) && !n.read_at && now - new Date(n.created_at).getTime() < NOTIF_TTL && !notifDone(n))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  }
  function paintNotMenu() {
    const m = $('#notMenu'); if (!m) return;
    const list = notifList().slice(0, 20);
    m.innerHTML = (list.length ? `<div class="nt-h"><span>${list.length} aviso${list.length === 1 ? '' : 's'} pendiente${list.length === 1 ? '' : 's'}</span><button type="button" data-act="readall">Quitar todos</button></div>` +
      list.map(n => `<div class="nt unread"><a href="javascript:void 0" data-act="notif" data-id="${esc(n.id)}"><b>${esc(n.title)}</b><small>${esc(n.body || '')}</small><small>${VT.fmtDT(n.created_at)}</small></a>` +
        `<button type="button" class="nt-ok" data-act="notifok" data-id="${esc(n.id)}" aria-label="Hecho: quitar este aviso" title="Hecho: quitar este aviso">${I('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</button></div>`).join('')
      : '<p class="empty">No tienes avisos pendientes.</p>') +
      '<p class="nt-f">Con <svg class="ic-ok" viewBox="0 0 24 24" aria-label="el botón de hecho"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg> el aviso se quita. Si no, se quita solo a las 24 horas, o antes si ya está atendido. El pedido o el presupuesto siguen en su lista.</p>';
  }
  async function paintBell() {
    const bell = $('#bell'); if (!bell) return;
    try { await D.need('notifications'); } catch (e) { return; }
    const draw = () => {
      const un = notifList().length;
      bell.innerHTML = I('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>') + (un ? `<i>${un > 9 ? '9+' : un}</i>` : '');
      bell.setAttribute('aria-label', un ? un + ' avisos pendientes' : 'Avisos');
      const m = $('#notMenu'); if (m && !m.hidden) paintNotMenu();
    };
    draw();
    // para saber si ya está atendido, hace falta la lista a la que apunta cada aviso (se carga una vez)
    const miss = [...new Set(T('notifications').filter(n => !n.read_at).map(n => (notifRef(n) || {}).table).filter(t => t && !D.loaded[t]))];
    if (miss.length) { try { await D.need(...miss); } catch (e) { return; } draw(); }
  }
  function newMenu() {
    const items = [['orders', 'Pedido manual'], ['customers', 'Cliente'], ['quotes', 'Presupuesto'], ['leads', 'Colaboración'], ['incidents', 'Incidencia'], ['tasks', 'Tarea'], ['payments', 'Cobro'], ['expenses', 'Gasto'], ['purchases', 'Compra a proveedor'], ['products', 'Producto'], ['lots', 'Pack']];
    $('#newMenu').innerHTML = items.filter(([k]) => D.can(ENT[k].module, 'write')).map(([k, n]) => `<button type="button" data-new="${k}">${esc(n)}</button>`).join('') || '<p class="empty">Tu rol no puede crear registros.</p>';
  }

  /* ── Pintado ── */
  let renderN = 0;
  async function render() {
    const n = ++renderN, r = route();
    paintNav();
    const fn = V[r.k] || V.panel;
    try {
      const html = await fn();
      if (n !== renderN) return;
      $('#view').innerHTML = html;
    } catch (e) { console.error(e); $('#view').innerHTML = `<div class="panel"><h2>No se ha podido cargar</h2><p>${esc(D.friendly(e))}</p><div class="acts"><button class="btn" type="button" onclick="location.reload()">Reintentar</button></div></div>`; }
    paintNav(); paintBell();
    const me = $('#me'); if (me) me.classList.toggle('on', r.k === 'perfil');
    if (r.k === 'perfil') window.VT_Avatar.bindDrop($('#myAv'), f => ACT.avchange(null, f));
    if (r.id && !$('#modal').classList.contains('open')) { const map = { pedidos: 'orders', clientes: 'customers', presupuestos: 'quotes', colaboraciones: 'leads', incidencias: 'incidents', proveedores: 'suppliers', bandeja: 'inbox' }; if (map[r.k]) VT.openRecord(map[r.k], r.id); }
  }
  VT.render = render;
  VT.rebind = () => {};

  /* ── Acceso ── */
  function gate(html) { $('#app').hidden = true; const g = $('#gate'); g.hidden = false; g.innerHTML = '<div class="box"><div class="glogo">' + VT.SYMBOL + '<div><b>Volver a Ti</b><small>ORÍGENES · CRM</small></div></div>' + html + '</div>'; }
  const demoBtn = '<button class="btn line" type="button" data-act="demo">Ver la demostración</button>';
  async function boot() {
    Modal.close(true);
    if (!D.configured) {
      return gate(`<h1>Conecta la base de datos</h1><p>El CRM guarda los datos en Supabase, protegidos con permisos por rol. Todavía no está conectado.</p>
        <ol><li>Crea un proyecto en supabase.com (región UE).</li><li>Ejecuta en su «SQL Editor», en orden: <b>schema.sql</b>, <b>002_crm_completo.sql</b>, <b>003_catalogo_web.sql</b>, <b>004_supabase_activacion.sql</b>, <b>005_perfil_fotos.sql</b> y <b>006_carlos_quintero.sql</b>.</li>
        <li>Crea el código de activación y tu usuario (pasos 3 y 4 de la guía).</li><li>Pega la URL y la clave <b>anon</b> en <b>config.js</b> y entra aquí con tu cuenta.</li></ol>
        <div class="acts"><a class="btn" href="../database/README.md" target="_blank" rel="noopener">Ver la guía completa</a>${demoBtn}</div>`);
    }
    gate('<h1>CRM</h1><p>Conectando…</p>');
    let ok = false; try { ok = await D.init(); } catch (e) { ok = false; }
    if (!ok) return gate(`<h1>CRM</h1><p>No podemos conectar con la base de datos ahora mismo.</p><div class="acts"><button class="btn" type="button" onclick="location.reload()">Reintentar</button>${demoBtn}</div>`);
    if (!D.user) return loginGate(D.linkError ? 'El enlace del correo ha caducado o ya se usó. Pide uno nuevo.' : '');
    if (D.recovering) { D.recovering = false; return newPassGate(); }
    try { await D.loadAccess(); } catch (e) { return gate(`<h1>CRM</h1><p>${esc(D.friendly(e))}</p><p>Si acabas de instalar la base de datos, comprueba que ejecutaste <b>002_crm_completo.sql</b>.</p><div class="acts"><button class="btn line" type="button" data-act="logout">Entrar con otra cuenta</button></div>`); }
    const role = (D.access || {}).role;
    if (role === 'customer') { let free = false; try { free = (await D.rpc('vt_claim_available')) === true; } catch (e) { free = false; } if (free) return claimGate(); }
    if (!role || role === 'customer' || role === 'inactive') return gate(`<h1>Sin permiso</h1><p>Tu cuenta (${esc((D.user || {}).email || '')}) no tiene acceso al CRM. Pide a la propietaria que te asigne un rol en «Equipo y permisos».</p><div class="acts"><a class="btn line" href="../index.html">Ir a la web</a><button class="btn line" type="button" data-act="logout">Entrar con otra cuenta</button></div>`);
    if (!D.authHooked) { D.authHooked = true; D.sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { D.user = null; boot(); } }); }
    start();
  }
  function loginGate(msg) {
    gate(`<h1>Acceso del equipo</h1><p>Entra con tu correo y tu contraseña de Volver a Ti.</p>${msg ? `<div class="okbox">${esc(msg)}</div>` : ''}
      <form data-form="login" novalidate><label class="fld">Correo<input type="email" name="email" autocomplete="username" required></label><label class="fld">Contraseña<input type="password" name="password" autocomplete="current-password" required></label>
      <p class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Entrar</button><button class="btn line" type="button" data-act="forgot">He olvidado mi contraseña</button><button class="btn line" type="button" data-act="signup">Crear cuenta</button></div></form>
      <p style="margin-top:14px;font-size:12.5px">Recomendado: activa la verificación en dos pasos en tu cuenta de Supabase.</p>`);
  }
  // Primera entrada: la cuenta se hace propietaria con el código de activación (de un solo uso).
  function claimGate() {
    const team = ((window.VT_CONFIG || {}).ORDER_PHONES || []).map(m => `<option value="${esc(m.id)}">${esc(m.name)} · ${esc(m.role || '')}</option>`).join('');
    gate(`<h1>Activar el CRM</h1><p>Es la primera entrada. Con el código de activación, tu cuenta (<b>${esc((D.user || {}).email || '')}</b>) será la propietaria del CRM y podrá dar acceso al resto del equipo.</p>
      <form data-form="claim" novalidate><label class="fld">Código de activación<input name="code" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" required></label>
      <label class="fld">¿Quién eres del equipo?<select name="member" required><option value="">Elige…</option>${team}</select></label>
      <p class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Activar</button><button class="btn line" type="button" data-act="logout">Entrar con otra cuenta</button></div></form>`);
  }
  function newPassGate() {
    gate(`<h1>Nueva contraseña</h1><p>Escribe la contraseña nueva para <b>${esc((D.user || {}).email || '')}</b>.</p>
      <form data-form="newpass" novalidate><label class="fld">Contraseña nueva <i>(mínimo 8)</i><input type="password" name="password" autocomplete="new-password" minlength="8" required></label>
      <p class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Guardar y entrar</button></div></form>`);
  }
  async function start() {
    $('#gate').hidden = true; $('#app').hidden = false;
    await D.need('team_members', 'business_settings', 'role_permissions');
    paintWho(); paintBanner(); newMenu();
    if (VT.Intro) VT.Intro.maybe();
    D.need('orders', 'web_requests', 'tasks', 'incidents', 'quotes').then(paintNav).catch(() => {});
    render();
  }

  /* ── Formularios ── */
  document.addEventListener('submit', async ev => {
    const f = ev.target.closest('form[data-form]'); if (!f) return; ev.preventDefault();
    const kind = f.dataset.form, err = f.querySelector('.err'); if (err) err.textContent = '';
    const btn = f.querySelector('button[type=submit]'); if (btn) { if (btn.disabled) return; btn.disabled = true; setTimeout(() => { btn.disabled = false; }, 1200); }
    try {
      if (kind === 'login') {
        const email = f.elements.email.value.trim(), pass = f.elements.password.value;
        if (!email || !pass) { err.textContent = 'Escribe tu correo y tu contraseña.'; return; }
        try { await D.signIn(email, pass); boot(); } catch (e) { err.textContent = D.friendly(e); }
        return;
      }
      if (kind === 'signup') {
        const email = f.elements.email.value.trim(), pass = f.elements.password.value;
        if (!email || pass.length < 8) { err.textContent = 'Escribe tu correo y una contraseña de al menos 8 caracteres.'; return; }
        const r = await D.signUp(email, pass);
        if (r && r.session) { boot(); return; }
        loginGate('Cuenta creada. Abre el correo de confirmación que te hemos enviado y después entra aquí.'); return;
      }
      if (kind === 'claim') {
        const code = f.elements.code.value.trim(), member = f.elements.member.value;
        if (!code || !member) { err.textContent = 'Escribe el código y elige quién eres.'; return; }
        await D.rpc('vt_claim_owner', { p_code: code, p_member: member });
        toast('CRM activado: ya eres la cuenta propietaria'); boot(); return;
      }
      if (kind === 'newpass') {
        const pass = f.elements.password.value;
        if (pass.length < 8) { err.textContent = 'Mínimo 8 caracteres.'; return; }
        await D.setPassword(pass); toast('Contraseña guardada'); boot(); return;
      }
      if (ENT[kind]) {
        const row = await VT.saveEntity(kind, f);
        if (!row) return;
        const isNew = !f.dataset.id;
        if (isNew && ['orders', 'quotes', 'leads', 'customers', 'purchases', 'lots', 'carriers', 'suppliers'].includes(kind)) { Modal.close(true); await VT.openRecord(kind, row.id); }
        else if (Modal.stack.length) { Modal.close(); await VT.refreshRecord(); }
        else { const rec = $('#box [data-rec]'); if (rec && !isNew) VT.refreshRecord(); else Modal.close(true); }
        if (kind === 'payments' || kind === 'refunds') await D.reload('orders');
        render(); return;
      }
      if (kind === 'cmp') { ['kg', 'l', 'w', 'h', 'boxes', 'route'].forEach(k => { ui.cmp[k] = f.elements[k].value; }); render(); return; }
      if (kind === 'shipcmp') { ui.shipKg = { id: f.dataset.id, kg: Number(f.elements.kg.value) || 0, vol: Number(f.elements.vol.value) || 0 }; VT.refreshRecord(); return; }
      if (kind === 'shipment') { await D.update('shipments', f.dataset.id, { tracking_number: f.elements.tracking_number.value.trim() || null, status: f.elements.status.value, estimated_delivery: f.elements.estimated_delivery.value || null }); toast('Envío actualizado'); VT.refreshRecord(); return; }
      if (kind === 'activity') {
        const subj = f.elements.subject.value.trim(); if (!subj) { f.elements.subject.classList.add('bad-in'); return; }
        await D.insert('activities', { [f.dataset.key]: isNaN(f.dataset.id) || f.dataset.key !== 'supplier_id' ? f.dataset.id : Number(f.dataset.id), activity_type: f.elements.activity_type.value, subject: subj, body: f.elements.body.value.trim() || null, created_by: D.user.id });
        toast('Actividad añadida'); VT.refreshRecord(); return;
      }
      if (kind === 'upload') {
        const file = f.elements.file.files[0], title = f.elements.title.value.trim();
        if (!file || !title) { err.textContent = 'Pon un título y elige el archivo.'; return; }
        if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { err.textContent = 'Solo PDF, JPG, PNG o WEBP.'; return; }
        if (file.size > 10485760) { err.textContent = 'El archivo supera 10 MB.'; return; }
        const safe = file.name.normalize('NFD').replace(/[^\w.-]+/g, '-').slice(-80), path = `${f.dataset.folder}/${f.dataset.id}/${Date.now()}-${safe}`;
        await D.upload(path, file);
        await D.insert('documents', { title, storage_path: path, mime_type: file.type, size_bytes: file.size, [f.dataset.key]: f.dataset.key === 'supplier_id' ? Number(f.dataset.id) : f.dataset.id, uploaded_by: D.user.id });
        toast('Documento subido'); VT.refreshRecord(); return;
      }
      if (kind === 'move') {
        const { data, errors } = VT.readFields(f, [{ k: 'product_id', l: 'Producto', req: true }, { k: 'movement_type', l: 'Tipo', req: true }, { k: 'quantity', l: 'Cantidad', t: 'number', req: true }, { k: 'unit_cost', l: 'Coste', t: 'money' }, { k: 'reason', l: 'Motivo', req: true }]);
        if (errors.length) { err.textContent = 'Revisa: ' + errors.join(', '); return; }
        if (data.movement_type !== 'adjustment' && !(data.quantity > 0)) { err.textContent = 'La cantidad debe ser positiva (solo los ajustes pueden ser negativos).'; return; }
        await D.insert('stock_movements', Object.assign(data, { created_by: D.user.id })); await D.reload('products'); Modal.close(true); toast('Movimiento registrado'); render(); return;
      }
      if (kind === 'routing') {
        const v = Object.assign({}, D.setting('routing') || {}); v['es-ve'] = { mujer: f.elements.esve_f.value, hombre: f.elements.esve_m.value, 'sin-indicar': f.elements.esve_x.value }; v.domestic = Object.assign({}, v['es-ve']); v['ve-es'] = f.elements.vees.value;
        await D.update('business_settings', 'routing', { value: v }); D.route && true; toast('Reglas de reparto guardadas'); return;
      }
      if (kind === 'inventory') { await D.update('business_settings', 'inventory', { value: { auto_stock: f.elements.auto.checked } }); toast('Ajuste de inventario guardado'); return; }
      if (kind === 'company') { const v = Object.assign({}, D.setting('company') || {}, { name: f.elements.name.value.trim(), tagline: f.elements.tagline.value.trim(), email: f.elements.email.value.trim(), currencies: f.elements.currencies.value.split(',').map(x => x.trim().toUpperCase()).filter(Boolean) }); await D.update('business_settings', 'company', { value: v }); toast('Datos de empresa guardados'); return; }
      if (kind === 'lists') { const v = Object.assign({}, D.setting('lists') || {}); ['channels', 'payment_methods', 'expense_categories', 'customer_tags'].forEach(k => { v[k] = f.elements[k].value.split(',').map(x => x.trim()).filter(Boolean); }); await D.update('business_settings', 'lists', { value: v }); toast('Listas guardadas'); return; }
      if (kind === 'member') {
        const flags = ['es', 've'].filter(x => f.elements['flag_' + x].checked), wa = VT.digits(f.elements.whatsapp.value);
        if (wa && (wa.length < 8 || wa.length > 15)) { err.textContent = 'El WhatsApp debe tener entre 8 y 15 dígitos con prefijo de país.'; return; }
        await D.update('team_members', f.dataset.id, { full_name: f.elements.full_name.value.trim(), role_title: f.elements.role_title.value.trim(), flags, whatsapp: wa || null, profile_id: f.elements.profile_id.value || null, active: f.elements.active.checked });
        Modal.close(true); toast('Persona del equipo guardada'); render(); return;
      }
      if (kind === 'myprofile') {
        const full_name = f.elements.full_name.value.trim(), phone = f.elements.phone.value.trim();
        if (phone && !/^\+?[0-9][0-9 ().-]{5,24}$/.test(phone)) { err.textContent = 'Escribe el teléfono con prefijo, por ejemplo +34 600 000 000.'; return; }
        try { await D.saveMe({ full_name, phone }); } catch (e) { err.textContent = window.VT_Avatar.friendly(e); return; }
        toast(D.mode === 'demo' ? 'Guardado solo en esta demostración' : 'Perfil guardado'); paintWho(); render(); return;
      }
      if (kind === 'mypass') {
        const a = f.elements.password.value, b = f.elements.password2.value;
        if (a.length < 8) { err.textContent = 'Mínimo 8 caracteres.'; return; }
        if (a !== b) { err.textContent = 'Las dos contraseñas no coinciden.'; return; }
        await D.setPassword(a); f.reset(); toast('Contraseña cambiada'); return;
      }
      if (kind === 'reset') { await D.resetPassword(f.elements.email.value.trim()); loginGate('Si el correo existe, te hemos enviado un enlace para crear una contraseña nueva.'); return; }
    } catch (e) { console.error(e); if (err) err.textContent = D.friendly(e); else toast(D.friendly(e)); }
  });

  /* ── Acciones ── */
  const strip = h => String(h == null ? '' : h).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
  async function exportRows(kind, rows) {
    const e = ENT[kind]; VT.csvDownload(e.route || kind, e.cols.map(c => ({ l: c.l, csv: r => strip(c.f ? c.f(r) : r[c.k]) })), rows);
    D.rpc('vt_log_export', { p_entity: e.table, p_rows: rows.length, p_filters: ui.filters[kind] || {} }).catch(() => {});
  }
  function openNew(kind, preset = {}) {
    const e = ENT[kind]; if (!e) return;
    const p = Object.assign({}, preset);
    if (e.fields.some(f => f.k === 'assigned_member') && D.access && D.access.member && !D.scopeAll(e.module) && !p.assigned_member) p.assigned_member = D.access.member;
    const b = Modal.open(`<h2>${esc('Nuevo ' + e.one)}</h2>${VT.entityForm(kind, p)}`);
    const f = b.querySelector('form'); f.__extra = Object.fromEntries(Object.entries(p).filter(([k]) => !e.fields.some(x => x.k === k)));
  }
  VT.openNew = openNew;
  async function recalcOrder(id) {
    await D.need('order_items'); const o = byId('orders', id), its = T('order_items').filter(i => i.order_id === id);
    const sub = VT.round2(its.reduce((s, i) => s + Number(i.line_total || (i.qty * (i.unit_price || 0))), 0));
    const patch = { subtotal: sub, total: VT.round2(sub + Number(o.shipping_amount || 0) + Number(o.tax_amount || 0) - Number(o.discount_amount || 0)), kg_net: its.reduce((s, i) => s + i.qty * (i.unit_net_weight_g || 0), 0) / 1000, kg_gross: its.reduce((s, i) => s + i.qty * (i.unit_packed_weight_g || 0), 0) / 1000, items_text: its.map(i => i.qty + '× ' + (i.lot_name || i.code)).join(', ') || null };
    await D.update('orders', id, patch);
  }
  // La solicitud de la bandeja enlazada a un presupuesto sigue su estado. Si no se puede (permisos, red), no bloquea.
  VT.quoteInbox = async function (q, status) {
    if (!q || !status) return;
    try { await D.need('web_requests'); } catch (x) { return; }
    for (const w of T('web_requests').filter(x => x.related_table === 'quotes' && String(x.related_id) === String(q.id) && x.status !== status)) {
      try { await D.update('web_requests', w.id, { status, handled_by: D.user.id, handled_at: VT.nowISO() }); } catch (x) { /* la bandeja es secundaria */ }
    }
  };
  const ACT = VT.ACT = {
    demo: () => { D.startDemo(); start(); },
    avchange: async (el, file) => {
      const b = $('#myAv'); if (b) b.classList.add('busy');
      try { const p = await D.changeAvatar(file instanceof Blob ? file : null); if (p) { toast(D.mode === 'demo' ? 'Foto cambiada (solo en esta demostración)' : 'Foto de perfil actualizada'); paintWho(); render(); } }
      catch (x) { toast(window.VT_Avatar.friendly(x)); }
      finally { const c = $('#myAv'); if (c) c.classList.remove('busy'); }
    },
    introplay: () => { if (VT.Intro) VT.Intro.play((D.access || {}).member); },
    avremove: async () => {
      if (!await VT.confirmBox('¿Quitar tu foto de perfil?', 'Quitar', true)) return;
      try { await D.clearAvatar(); toast('Foto quitada'); paintWho(); render(); } catch (x) { toast(window.VT_Avatar.friendly(x)); }
    },
    logout: async () => { await D.signOut(); D.mode = 'none'; location.hash = ''; boot(); },
    forgot: () => gate(`<h1>Nueva contraseña</h1><p>Te enviaremos un enlace a tu correo.</p><form data-form="reset" novalidate><label class="fld">Correo<input type="email" name="email" required></label><p class="err"></p><div class="acts"><button class="btn" type="submit">Enviar enlace</button><button class="btn line" type="button" data-act="backlogin">Volver</button></div></form>`),
    backlogin: () => loginGate(),
    signup: () => gate(`<h1>Crear cuenta</h1><p>Para el equipo de Volver a Ti. Al entrar, la propietaria te dará acceso (o, la primera vez, activarás el CRM con el código).</p>
      <form data-form="signup" novalidate><label class="fld">Correo<input type="email" name="email" autocomplete="username" required></label><label class="fld">Contraseña <i>(mínimo 8)</i><input type="password" name="password" autocomplete="new-password" minlength="8" required></label>
      <p class="err" role="alert"></p><div class="acts"><button class="btn" type="submit">Crear cuenta</button><button class="btn line" type="button" data-act="backlogin">Volver</button></div></form>`),
    csv: el => exportRows(el.dataset.kind, VT.filtered(el.dataset.kind)),
    bulkcsv: el => { const k = el.dataset.kind, s = ui.sel[k]; exportRows(k, VT.filtered(k).filter(r => s.has(r.id))); },
    selnone: el => { ui.sel[el.dataset.kind] = new Set(); render(); },
    bulkdel: async el => { const k = el.dataset.kind, e = ENT[k], s = [...ui.sel[k]], lb = e.delLabel || (e.soft ? 'Archivar' : 'Eliminar'); if (!await VT.confirmBox(`¿${lb} ${s.length} registros?`, lb, true)) return;
      for (const id of s) { try { const was = byId(e.table, id); if (e.soft) await D.update(e.table, id, { deleted_at: VT.nowISO() }); else await D.remove(e.table, id); if (e.table === 'quotes') await VT.quoteInbox(was, 'descartado'); } catch (x) { toast(D.friendly(x)); break; } } ui.sel[k] = new Set(); render(); },
    toggleclosed: () => { ui.closed = !ui.closed; render(); },
    delete: async el => { const e = ENT[el.dataset.kind], lb = e.delLabel || (e.soft ? 'Archivar' : 'Eliminar'); if (!await VT.confirmBox(`¿${lb} este ${e.one}?`, lb, true)) return;
      try { const was = byId(e.table, el.dataset.id); if (e.soft) await D.update(e.table, el.dataset.id, { deleted_at: VT.nowISO() }); else await D.remove(e.table, e.table === 'carriers' || e.table === 'suppliers' ? Number(el.dataset.id) : el.dataset.id); if (e.table === 'quotes') await VT.quoteInbox(was, 'descartado'); Modal.close(true); toast(e.delLabel ? 'Borrado' : e.soft ? 'Archivado' : 'Eliminado'); render(); } catch (x) { toast(D.friendly(x)); } },
    // Copia en PDF de las condiciones que aceptó el cliente en la web (se rehace con los datos guardados).
    termspdf: async el => {
      if (!window.VT_COND) return toast('Falta el generador de PDF. Recarga la página.');
      const k = el.dataset.kind, r = byId(k, el.dataset.id); if (!r) return;
      const clean = x => String(x || '').replace(/ · ejemplo$/, '');
      let d;
      if (k === 'orders') {
        await D.need('order_items');
        const it = T('order_items').filter(i => i.order_id === r.id);
        d = { ref: r.number, tipo: 'Pedido de la web', fecha: r.terms_accepted_at, firma: clean(r.terms_signature || r.client_name), email: r.client_email, telefono: r.client_phone, envio: VT.lab('dirs', r.direction),
          destinatario: { nombre: r.recipient_name, telefono: r.recipient_phone, documento: r.recipient_document, direccion: r.address, ciudad: r.city, estado: r.state, referencia: r.reference },
          contenido: it.map(i => i.qty + ' × ' + (i.lot_name || i.code)), pesos: { neto: VT.kg(r.kg_net), embalado: VT.kg(r.kg_gross) },
          precio: r.price_confirmed ? VT.money(r.total, r.currency) : 'Pendiente de confirmar', version: r.terms_version };
      } else {
        const ls = String(r.notes || '').split('\n'), pick = re => (ls.find(x => re.test(x)) || '').replace(re, '').trim();
        d = { ref: r.quote_number, tipo: r.title || 'Cesta personalizada', fecha: r.terms_accepted_at, firma: clean(r.terms_signature || r.contact_name), email: r.contact_email, telefono: r.contact_phone, envio: VT.lab('dirs', r.direction),
          contenido: ls.filter(x => /^\d+ x /.test(x)), pesos: { neto: pick(/^Peso neto:\s*/), embalado: pick(/^Peso embalado:\s*/) }, precio: 'Pendiente de confirmar', version: r.terms_version };
      }
      d.logo = '../img/marca/logo-corazon-256.png';
      try { await VT_COND.descargar(d); } catch (x) { toast('No se pudo crear el PDF: ' + (x.message || x)); }
    },
    // Presupuestos de la web: validar, rechazar, borrar (archiva con deleted_at) y recuperar.
    qvalidate: async el => { const q = byId('quotes', el.dataset.id); if (!q) return;
      try { await D.update('quotes', q.id, { status: 'new' }); await VT.quoteInbox(q, 'en_curso'); toast('Presupuesto validado: pasa a «Nuevo»'); await VT.refreshRecord(); render(); } catch (x) { toast(D.friendly(x)); } },
    qreject: async el => { const q = byId('quotes', el.dataset.id); if (!q || !await VT.confirmBox(`¿Rechazar el presupuesto ${q.quote_number || ''}? Pasa a «Rechazado» y deja de contar como abierto.`, 'Rechazar', true)) return;
      try { await D.update('quotes', q.id, { status: 'rejected' }); await VT.quoteInbox(q, 'descartado'); toast('Presupuesto rechazado'); await VT.refreshRecord(); render(); } catch (x) { toast(D.friendly(x)); } },
    qdelete: async el => { const q = byId('quotes', el.dataset.id); if (!q || !await VT.confirmBox(`¿Borrar el presupuesto ${q.quote_number || ''}? Desaparece de las listas del CRM. Si te equivocas, se recupera desde la bandeja.`, 'Borrar', true)) return;
      try { await D.update('quotes', q.id, { deleted_at: VT.nowISO() }); await VT.quoteInbox(q, 'descartado'); Modal.close(true); toast('Presupuesto borrado'); render(); } catch (x) { toast(D.friendly(x)); } },
    qrestore: async el => { try { const q = await D.update('quotes', el.dataset.id, { deleted_at: null }); await VT.quoteInbox(q, q.status === 'por_validar' ? 'nuevo' : ['rejected', 'expired'].includes(q.status) ? 'descartado' : q.status === 'converted' ? 'cerrado' : 'en_curso'); toast('Presupuesto recuperado'); await VT.refreshRecord(); render(); } catch (x) { toast(D.friendly(x)); } },
    taskdone: async el => { await D.update('tasks', el.dataset.id, { status: 'done' }); toast('Tarea hecha'); render(); },
    taskundo: async el => { await D.update('tasks', el.dataset.id, { status: 'open' }); render(); },
    agendamine: el => { ui.filters.agenda = el.dataset.v; render(); },
    inboxstatus: async el => { const w = byId('web_requests', el.dataset.id), v = el.dataset.v; let more = '';
      try { await D.update('web_requests', el.dataset.id, { status: v, handled_by: D.user.id, handled_at: VT.nowISO() }); } catch (x) { toast(D.friendly(x)); return; }
      if (w && w.related_table === 'quotes' && w.related_id) { try { await D.need('quotes'); const q = byId('quotes', w.related_id);
        if (q && !q.deleted_at && v === 'descartado' && ['por_validar', 'new'].includes(q.status)) { await D.update('quotes', q.id, { status: 'rejected' }); more = ' y presupuesto rechazado'; }
        else if (q && !q.deleted_at && v === 'en_curso' && q.status === 'por_validar') { await D.update('quotes', q.id, { status: 'new' }); more = ' y presupuesto validado'; } } catch (x) { more = ' (el presupuesto no se pudo cambiar: ' + D.friendly(x) + ')'; } }
      Modal.close(true); toast('Solicitud actualizada' + more); render(); },
    waorder: el => { const o = byId('orders', el.dataset.id); VT.waComposer(VT.orderCtx(o), [['cliente', o.client_phone], ['destinatario', o.recipient_phone]], 'orders', { order_id: o.id, customer_id: o.customer_id }); },
    waquote: el => { const q = byId('quotes', el.dataset.id); VT.waComposer({ cliente: (q.contact_name || '').replace(/ · ejemplo$/, ''), referencia: q.quote_number, validez: VT.fmtD(q.valid_until), importe: money(q.total, q.currency), responsable: VT.memberName(q.assigned_member) }, [['contacto', q.contact_phone]], 'quotes', { quote_id: q.id, customer_id: q.customer_id }); },
    walead: el => { const l = byId('collaboration_leads', el.dataset.id); VT.waComposer({ cliente: (l.contact_name || '').replace(/ · ejemplo$/, ''), producto: l.products, referencia: l.reference, responsable: VT.memberName(l.assigned_member) }, [['contacto', l.phone]], 'partners', { lead_id: l.id }); },
    wacust: el => { const c = byId('customers', el.dataset.id); VT.waComposer({ cliente: (c.full_name || '').replace(/ · ejemplo$/, ''), responsable: VT.memberName(c.assigned_member) }, [['cliente', c.phone]], 'customers', { customer_id: c.id }); },
    print: el => VT.printOrder(el.dataset.id),
    newinc: el => openNew('incidents', { order_id: el.dataset.id }),
    newtask: el => openNew('tasks', { [el.dataset.ref]: el.dataset.id }),
    newpay: el => { const o = byId('orders', el.dataset.id), paid = T('payments').filter(p => p.order_id === o.id && p.status === 'completed').reduce((s, p) => s + Number(p.amount), 0); openNew('payments', { order_id: o.id, currency: o.currency, amount: o.price_confirmed ? Math.max(0, VT.round2(o.total - paid)) : null }); },
    newrefund: el => openNew('refunds', { order_id: el.dataset.id }),
    newaddr: el => { const c = byId('customers', el.dataset.id); openNew('addresses', { customer_id: c.id, country: 'Venezuela' }); },
    neworderfor: el => { const c = byId('customers', el.dataset.id); openNew('orders', { customer_id: c.id, client_name: c.full_name, client_phone: c.phone, client_email: c.email, client_sex: c.sex, assigned_member: c.assigned_member }); },
    newrate: el => openNew('rates', { carrier_id: Number(el.dataset.id) || el.dataset.id }),
    newmove: () => VT.moveForm(),
    stock: async el => { try { const n = await D.rpc(el.dataset.fn, { p_order: el.dataset.id }); await D.reload('stock_movements', 'products'); toast(n ? `${n} movimiento(s) registrados` : 'No había nada que registrar: ya estaba hecho.'); } catch (x) { toast(D.friendly(x)); } },
    addline: async el => { const v = $('#addLine').value, q = Math.max(1, parseInt($('#addQty').value, 10) || 1); if (!v) return toast('Elige un pack o producto');
      const [t, id] = v.split(':'), o = byId('orders', el.dataset.id);
      if (t === 'lot') { const l = byId('lots', id); await D.insert('order_items', { order_id: o.id, lot_id: l.id, code: l.code, lot_name: l.name, qty: q, unit_price: l.price_confirmed && l.sale_price != null ? l.sale_price : 0, unit_net_weight_g: l.target_net_weight_g || 0, unit_packed_weight_g: l.packed_weight_g || 0 }); }
      else { const p = byId('products', id); await D.insert('order_items', { order_id: o.id, product_id: p.id, code: p.code, lot_name: p.name, qty: q, unit_price: p.sale_price != null ? p.sale_price : 0, unit_net_weight_g: p.net_weight_g || 0, unit_packed_weight_g: (p.net_weight_g || 0) + (p.packaging_weight_g || 0) }); }
      await recalcOrder(o.id); toast('Artículo añadido'); VT.refreshRecord(); render(); },
    recalc: async el => { await recalcOrder(el.dataset.id); toast('Totales y pesos recalculados'); VT.refreshRecord(); render(); },
    delline: async el => { if (!await VT.confirmBox('¿Quitar esta línea?', 'Quitar', true)) { return; } const t = el.dataset.t, row = byId(t, el.dataset.id); await D.remove(t, el.dataset.id); if (t === 'order_items' && row) await recalcOrder(row.order_id); VT.refreshRecord(); render(); },
    assignship: async el => { const o = byId('orders', el.dataset.order), s = ui.shipKg && ui.shipKg.id === o.id ? ui.shipKg : { kg: o.kg_gross || o.kg_net || 1, vol: 0 };
      try { await D.rpc('vt_assign_shipment', { p_order: o.id, p_rate: el.dataset.rate, p_kg_real: s.kg, p_volume_cm3: s.vol, p_tracking: null }); await D.reload('shipments', 'orders'); toast('Transportista asignado. La tarifa queda congelada en el envío.'); VT.refreshRecord(); } catch (x) { toast(D.friendly(x)); } },
    convert: async el => { if (!await VT.confirmBox('¿Convertir este presupuesto en pedido?', 'Convertir')) return;
      try { const id = await D.rpc('vt_convert_quote', { p_quote: el.dataset.id }); await D.reload('orders', 'order_items', 'quotes', 'customers'); Modal.close(true); toast('Pedido creado desde el presupuesto'); await VT.openRecord('orders', id); render(); } catch (x) { toast(D.friendly(x)); } },
    addqline: async el => { const v = $('#addLine').value, q = Math.max(0.001, Number($('#addQty').value) || 1); if (!v) return toast('Elige qué añadir');
      const [t, id] = v.split(':'), qid = el.dataset.id, n = T('quote_items').filter(i => i.quote_id === qid).length;
      const base = { quote_id: qid, quantity: q, sort_order: (n + 1) * 10 };
      if (t === 'lot') { const l = byId('lots', id); Object.assign(base, { lot_id: l.id, description: l.name, unit_price: l.price_confirmed ? l.sale_price : null, unit_cost: D.lotCost ? D.lotCost(l.id) : null }); }
      else if (t === 'prod') { const p = byId('products', id); Object.assign(base, { product_id: p.id, description: p.name, unit_price: p.sale_price, unit_cost: p.unit_cost }); }
      else Object.assign(base, { description: 'Concepto', unit_price: null, unit_cost: null });
      await D.insert('quote_items', base); VT.refreshRecord(); },
    qtotals: async el => { const q = byId('quotes', el.dataset.id), its = T('quote_items').filter(i => i.quote_id === q.id), sub = VT.round2(its.reduce((s, i) => s + i.quantity * (i.unit_price || 0), 0));
      const cost = its.length && its.every(i => i.unit_cost != null) ? VT.round2(its.reduce((s, i) => s + i.quantity * i.unit_cost, 0)) : null;
      await D.update('quotes', q.id, { subtotal: sub, cost_total: cost, total: VT.round2(sub + Number(q.shipping_amount || 0) + Number(q.tax_amount || 0)) }); toast('Totales actualizados'); VT.refreshRecord(); },
    addlotline: async el => { const v = $('#addLine').value, q = Math.max(0.001, Number($('#addQty').value) || 1); if (!v) return toast('Elige un producto'); const n = T('lot_items').filter(i => i.lot_id === el.dataset.id).length; await D.insert('lot_items', { lot_id: el.dataset.id, product_id: v, quantity: q, sort_order: (n + 1) * 10 }); VT.refreshRecord(); },
    addpoline: async el => { const v = $('#addLine').value, q = Math.max(0.001, Number($('#addQty').value) || 1); if (!v) return toast('Elige un producto'); const p = byId('products', v); await D.insert('purchase_order_items', { purchase_order_id: el.dataset.id, product_id: v, qty_ordered: q, unit_cost: p ? p.unit_cost : null }); await D.reload('purchase_orders'); VT.refreshRecord(); },
    receive: async el => { const lines = $$('[data-recv]', $('#box')).map(i => ({ product_id: i.dataset.recv, qty: Number(i.value) || 0 })).filter(x => x.qty > 0);
      if (!lines.length) return toast('Indica cuánto recibes'); if (!await VT.confirmBox('¿Registrar la recepción y sumar el stock?', 'Registrar')) return;
      try { const st = await D.rpc('vt_receive_purchase', { p_po: el.dataset.id, p_lines: lines, p_receipt_ref: VT.uid() }); await D.reload('purchase_order_items', 'purchase_orders', 'stock_movements', 'products'); toast(st === 'recibida' ? 'Compra recibida completa' : 'Recepción parcial registrada'); VT.refreshRecord(); render(); } catch (x) { toast(D.friendly(x)); } },
    confirmrate: async el => { if (!await VT.confirmBox('¿Tienes esta tarifa confirmada por escrito (contrato o correo)?', 'Sí, confirmar')) return; await D.update('carrier_rates', el.dataset.id, { confirmed_at: VT.nowISO(), confirmed_by: D.user.id }); toast('Tarifa confirmada'); VT.refreshRecord(); },
    lead2sup: async el => { const l = byId('collaboration_leads', el.dataset.id); try { const s = await D.insert('suppliers', { name: l.company_name, contact: l.contact_name, phone: l.phone, email: l.email, products: l.products, country: l.country, is_brand: true, status: 'activo', notes: 'Desde la colaboración ' + (l.reference || '') + (l.agreement_terms ? '. Acuerdo: ' + l.agreement_terms : '') }); await D.update('collaboration_leads', l.id, { supplier_id: s.id }); toast('Proveedor creado'); VT.refreshRecord(); } catch (x) { toast(D.friendly(x)); } },
    exportcust: async el => { const id = el.dataset.id; await D.need('customer_addresses', 'orders', 'order_items', 'quotes', 'payments', 'activities');
      const c = byId('customers', id), O = T('orders').filter(o => o.customer_id === id), data = { cliente: c, destinatarios: T('customer_addresses').filter(a => a.customer_id === id), pedidos: O.map(o => Object.assign({}, o, { lineas: T('order_items').filter(i => i.order_id === o.id), cobros: T('payments').filter(p => p.order_id === o.id) })), presupuestos: T('quotes').filter(q => q.customer_id === id) };
      VT.download('datos-cliente-' + VT.todayISO() + '.json', JSON.stringify(data, null, 2), 'application/json'); D.rpc('vt_log_export', { p_entity: 'customers', p_rows: 1, p_filters: { customer_id: id, motivo: 'derecho de acceso' } }).catch(() => {}); },
    anonymize: async el => { if (!await VT.confirmBox('¿Anonimizar este cliente y sus pedidos? No se puede deshacer.', 'Anonimizar', true)) return; try { await D.rpc('vt_anonymize_customer', { p_customer: el.dataset.id }); await D.reload('customers', 'orders', 'customer_addresses', 'audit_log'); Modal.close(true); toast('Cliente anonimizado'); render(); } catch (x) { toast(D.friendly(x)); } },
    opendoc: async el => { try { window.open(await D.signedUrl(el.dataset.path), '_blank', 'noopener'); } catch (x) { toast(D.friendly(x)); } },
    deldoc: async el => { if (!await VT.confirmBox('¿Quitar este documento?', 'Quitar', true)) return; await D.update('documents', el.dataset.id, { deleted_at: VT.nowISO() }); VT.refreshRecord(); },
    addtpl: async () => { await D.insert('message_templates', { name: 'Nueva plantilla ' + (T('message_templates').length + 1), module: 'general', channel: 'whatsapp', body: 'Hola {cliente}, ', active: true, sort_order: 999 }); render(); },
    savetpl: async el => { const ta = $(`[data-tpl="${CSS.escape(el.dataset.id)}"]`); await D.update('message_templates', el.dataset.id, { body: ta.value.slice(0, 2000) }); toast('Plantilla guardada'); },
    copytpl: el => { const ta = $(`[data-tpl="${CSS.escape(el.dataset.id)}"]`); navigator.clipboard && navigator.clipboard.writeText(ta.value); toast('Copiada'); },
    deltpl: async el => { if (!await VT.confirmBox('¿Borrar esta plantilla?', 'Borrar', true)) return; await D.remove('message_templates', el.dataset.id); render(); },
    editmember: el => { const m = VT.member(el.dataset.id), staff = T('profiles').filter(p => p.role !== 'customer' || p.is_admin);
      Modal.open(`<h2>${esc(m.full_name)}</h2><form data-form="member" data-id="${esc(m.id)}" class="fg" novalidate><label class="fld">Nombre<input name="full_name" value="${esc(m.full_name)}" required></label><label class="fld">Cargo<input name="role_title" value="${esc(m.role_title)}" required></label>
        <div class="full"><span class="fld">Banderas</span><label class="chk"><input type="checkbox" name="flag_es"${(m.flags || []).includes('es') ? ' checked' : ''}><span>${VT.FLAG.es} España</span></label><label class="chk"><input type="checkbox" name="flag_ve"${(m.flags || []).includes('ve') ? ' checked' : ''}><span>${VT.FLAG.ve} Venezuela</span></label></div>
        <label class="fld">WhatsApp para pedidos <i>(con prefijo, solo números)</i><input name="whatsapp" inputmode="tel" value="${esc(m.whatsapp || '')}" placeholder="34611375030"><span class="hint">Es interno: la web no lo muestra.</span></label>
        <label class="fld">Usuario del CRM<select name="profile_id">${VT.optHtml(staff.map(p => [p.id, p.email + (p.full_name ? ' · ' + p.full_name : '')]), m.profile_id, 'Sin vincular')}</select><span class="hint">Recibe los avisos y ve lo que tiene asignado.</span></label>
        <div class="full"><label class="chk"><input type="checkbox" name="active"${m.active ? ' checked' : ''}><span>Activo (recibe pedidos)</span></label></div><p class="err full"></p><div class="acts full"><button class="btn" type="submit">Guardar</button><button class="btn line" type="button" data-close>Cancelar</button></div></form>`); },
    grant: async () => { const email = ($('#grantEmail').value || '').trim().toLowerCase(), role = $('#grantRole').value; if (!email) return toast('Escribe el correo');
      if (D.mode === 'cloud') await D.reload('profiles');
      const p = T('profiles').find(x => (x.email || '').toLowerCase() === email);
      if (!p) return toast('Ese correo no tiene cuenta todavía: créala en Supabase → Authentication → Users.');
      try { await D.update('profiles', p.id, { role, is_admin: ['owner', 'admin'].includes(role) }); toast('Acceso concedido'); render(); } catch (x) { toast(D.friendly(x)); } },
    backup: async () => { const out = {}; let n = 0; for (const t of D.ALL_TABLES) { try { await D.need(t); out[t] = T(t); n += out[t].length; } catch (e) { /* sin permiso */ } }
      VT.download('volver-a-ti-crm-copia-' + VT.todayISO() + '.json', JSON.stringify({ exportado: VT.nowISO(), modo: D.mode, tablas: out }, null, 1), 'application/json'); D.rpc('vt_log_export', { p_entity: 'copia_completa', p_rows: n }).catch(() => {}); toast('Copia descargada'); },
    csvreport: () => { const O = live(T('orders')); VT.csvDownload('pedidos-informe', [{ l: 'Pedido', k: 'number' }, { l: 'Fecha', k: 'created_at' }, { l: 'Estado', csv: r => lab('orderStatus', r.status) }, { l: 'Ruta', csv: r => lab('dirs', r.direction) }, { l: 'Responsable', csv: r => VT.memberName(r.assigned_member) }, { l: 'Canal', k: 'channel' }, { l: 'Total', k: 'total' }, { l: 'Precio confirmado', csv: r => r.price_confirmed ? 'sí' : 'no' }, { l: 'Kg embalado', k: 'kg_gross' }], O); D.rpc('vt_log_export', { p_entity: 'orders', p_rows: O.length }).catch(() => {}); },
    oldexport: () => { let v = null; try { v = localStorage.getItem('vt-crm'); } catch (e) { /* */ } if (v) VT.download('crm-anterior-' + VT.todayISO() + '.json', v, 'application/json'); },
    olddrop: async () => { if (!await VT.confirmBox('¿Borrar del navegador los datos del CRM anterior? Descarga antes la copia.', 'Borrar', true)) return; try { localStorage.removeItem('vt-crm'); } catch (e) { /* */ } paintBanner(); },
    notif: async el => { const n = T('notifications').find(x => x.id === el.dataset.id); $('#notMenu').hidden = true; if (n && !n.read_at) { try { await D.update('notifications', n.id, { read_at: VT.nowISO() }); } catch (e) { /* */ } } paintBell();
      // se va a la dirección del aviso (p. ej. #/presupuestos/<id>) y la vista abre la ficha; antes, el cambio de dirección cerraba la ficha recién abierta
      if (n && n.link) { if (location.hash === n.link) { Modal.close(true); render(); } else location.hash = n.link; } },
    notifok: async el => { const id = el.dataset.id, n = T('notifications').find(x => x.id === id), row = el.closest('.nt'); if (row) row.classList.add('gone');
      if (n && !n.read_at) { try { await D.update('notifications', n.id, { read_at: VT.nowISO() }); } catch (e) { if (row) row.classList.remove('gone'); toast(D.friendly(e)); return; } }
      paintBell(); paintNotMenu(); },
    readall: async () => { const me = (D.user || {}).id, now = VT.nowISO(), rows = T('notifications').filter(x => !x.read_at && (!x.user_id || x.user_id === me));
      if (D.mode === 'cloud' && D.sb && me) { const { error } = await D.sb.from('notifications').update({ read_at: now }).is('read_at', null).eq('user_id', me); if (error) throw error; rows.forEach(r => { r.read_at = now; }); }
      else for (const n of rows) { try { await D.update('notifications', n.id, { read_at: now }); } catch (e) { break; } }
      paintBell(); paintNotMenu(); }
  };

  /* ── Eventos ── */
  document.addEventListener('click', async ev => {
    const t = ev.target;
    if (!t.closest('.newwrap')) $('#newMenu') && ($('#newMenu').hidden = true);
    if (!t.closest('.bellw')) $('#notMenu') && ($('#notMenu').hidden = true);
    if (t.closest('[data-close]')) { Modal.close(); return; }
    if (t.closest('#burger') || t.closest('[data-tab-more]')) { sideOpen(!$('#side').classList.contains('open')); return; }
    if (t.closest('#nav a') || t.closest('#shade') || t.closest('#sidex') || t.closest('#who a')) sideOpen(false);
    if (t.closest('#newBtn')) { const m = $('#newMenu'); m.hidden = !m.hidden; $('#newBtn').setAttribute('aria-expanded', String(!m.hidden)); return; }
    if (t.closest('#bell')) { const m = $('#notMenu'); m.hidden = !m.hidden; if (!m.hidden) paintNotMenu(); return; }
    const act = t.closest('[data-act]'); if (act && act.tagName !== 'SELECT' && !(act.tagName === 'INPUT' && act.type === 'checkbox' && act.dataset.act === 'toggleclosed' && false)) { if (act.tagName === 'INPUT') return; ev.preventDefault(); const fn = ACT[act.dataset.act]; if (fn) { try { await fn(act, ev); } catch (x) { console.error(x); toast(D.friendly(x)); } } return; }
    const nw = t.closest('[data-new]'); if (nw) { $('#newMenu').hidden = true; openNew(nw.dataset.new); return; }
    const tab = t.closest('[data-tab]'); if (tab) { const [key, v] = tab.dataset.tab.split(':'); ui.tab[key] = v; if (key.startsWith('rec-')) await VT.refreshRecord(); else render(); return; }
    const so = t.closest('[data-sort]'); if (so) { const [id, k] = so.dataset.sort.split(':'); const s = ui.sort[id] || {}; ui.sort[id] = { k, dir: s.k === k && s.dir === 'asc' ? 'desc' : 'asc' }; if (so.closest('#box')) VT.refreshRecord(); else render(); return; }
    const pg = t.closest('[data-page]'); if (pg) { const [id, p] = pg.dataset.page.split(':'); ui.page[id] = Number(p); render(); return; }
    const md = t.closest('[data-mode]'); if (md) { const [k, m] = md.dataset.mode.split(':'); ui.mode[k] = m; render(); return; }
    if (t.closest('[data-stop]') || t.closest('select,input,textarea,label')) return;
    const op = t.closest('[data-open]'); if (op) { const [k, id] = op.dataset.open.split(':'); await VT.openRecord(k, id); return; }
  });
  document.addEventListener('change', async ev => {
    const t = ev.target;
    try {
      if (t.matches('[data-act="toggleclosed"]')) { ui.closed = t.checked; render(); return; }
      if (t.matches('[data-selall]')) { const k = t.dataset.selall, s = ui.sel[k] = ui.sel[k] || new Set(); const rows = k === 'inbox' ? [] : VT.filtered(k); if (t.checked) rows.forEach(r => s.add(r.id)); else s.clear(); render(); return; }
      if (t.matches('[data-sel]')) { const [k, id] = t.dataset.sel.split(':'); const s = ui.sel[k] = ui.sel[k] || new Set(); t.checked ? s.add(id) : s.delete(id); render(); return; }
      if (t.matches('[data-filter]')) { const [k, f] = t.dataset.filter.split(':'); ui.filters[k] = Object.assign({}, ui.filters[k], { [f]: t.value }); ui.page[k] = 1; render(); return; }
      if (t.matches('[data-mv]')) { const [k, id] = t.dataset.mv.split(':'), e = ENT[k]; await moveStage(k, id, t.value); return; }
      if (t.matches('[data-bulk]')) { const [k, f] = t.dataset.bulk.split(':'), e = ENT[k], v = t.value; if (!v) return; for (const id of ui.sel[k]) { try { await D.update(e.table, id, { [f]: v }); } catch (x) { toast(D.friendly(x)); break; } } ui.sel[k] = new Set(); toast('Cambios aplicados'); render(); return; }
      if (t.matches('[data-line]')) { const [tb, id, f] = t.dataset.line.split(':'); let v = t.value.trim(); v = ['description'].includes(f) ? (v || 'Concepto') : (v === '' ? null : Number(v)); if (f === 'qty' && !(v >= 1)) { toast('Cantidad mínima: 1'); return; }
        await D.update(tb, id, { [f]: f === 'qty' ? Math.round(v) : v }); if (tb === 'order_items') await recalcOrder(byId('order_items', id).order_id); if (tb === 'purchase_order_items') await D.reload('purchase_orders'); VT.refreshRecord(); return; }
      if (t.matches('[data-act-change="period"]')) { ui.period = t.value; render(); return; }
      if (t.matches('[data-act-change="setrole"]')) { const role = t.value; if (!await VT.confirmBox('¿Cambiar el rol a «' + lab('roles', role) + '»?', 'Cambiar')) { render(); return; } await D.update('profiles', t.dataset.id, { role, is_admin: ['owner', 'admin'].includes(role) }); toast('Rol actualizado'); render(); return; }
      if (t.matches('[data-perm]')) { const [role, module, f] = t.dataset.perm.split(':'); await setPerm(role, module, f, t.checked); toast('Permiso actualizado'); return; }
      if (t.matches('[data-photo-up]')) { await uploadPhoto(t); return; }
    } catch (x) { console.error(x); toast(D.friendly(x)); render(); }
  });
  /* Fotos de los packs: se reducen a JPEG (lado mayor 1400 px) y se suben a «vt-catalogo»; la dirección queda en el campo */
  async function uploadPhoto(inp) {
    const file = inp.files && inp.files[0]; inp.value = ''; if (!file) return;
    const form = inp.closest('form'), field = form && form.elements[inp.dataset.photoUp], box = inp.closest('.photo-up'); if (!field) return;
    if (!/^image\//.test(file.type)) { toast('Elige una imagen (JPG, PNG o similar).'); return; }
    if (D.mode !== 'cloud' || !D.sb) { toast('Las fotos se suben con el CRM conectado a Supabase. En la demostración puedes pegar la dirección de una imagen.'); return; }
    const code = String((form.elements.code && form.elements.code.value) || 'pack').trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'pack';
    if (box) box.classList.add('busy');
    try {
      const blob = await VT.jpegResize(file, 1400, 0.85), path = 'lotes/' + code + '-' + Date.now() + '.jpg';
      const { error } = await D.sb.storage.from('vt-catalogo').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (error) throw error;
      const url = D.sb.storage.from('vt-catalogo').getPublicUrl(path).data.publicUrl;
      field.value = url; const pv = box && box.querySelector('img'); if (pv) { pv.src = url; pv.hidden = false; }
      toast('Foto subida. Guarda el pack para que salga en la web.');
    } catch (x) { console.error(x); toast('No se pudo subir la foto: ' + D.friendly(x)); }
    finally { if (box) box.classList.remove('busy'); }
  }
  async function setPerm(role, module, f, v) {
    if (D.mode === 'demo') { let p = T('role_permissions').find(x => x.role === role && x.module === module); if (!p) { p = { role, module, can_read: false, can_write: false, can_delete: false, scope: 'all' }; D.t.role_permissions.push(p); } p[f] = v; return; }
    const ex = T('role_permissions').find(x => x.role === role && x.module === module);
    const q = ex ? D.sb.from('role_permissions').update({ [f]: v }).eq('role', role).eq('module', module).select() : D.sb.from('role_permissions').insert({ role, module, [f]: v, scope: role === 'ambassador' ? 'assigned' : 'all' }).select();
    const { data, error } = await q; if (error) throw error; if (!data || !data.length) throw new Error('NO_AUTORIZADO');
    if (ex) Object.assign(ex, data[0]); else D.t.role_permissions.push(data[0]);
  }
  async function moveStage(kind, id, v) {
    const e = ENT[kind]; if (!D.can(e.module, 'write')) { toast('Tu rol no puede cambiar el estado.'); render(); return; }
    const r = byId(e.table, id); if (!r || r[e.stages.field] === v) return;
    if (kind === 'orders' && v === 'cancelado' && !await VT.confirmBox('¿Cancelar este pedido?', 'Cancelar pedido', true)) { render(); return; }
    if (kind === 'quotes' && v === 'converted') { toast('Usa «Convertir en pedido» en la ficha del presupuesto.'); render(); return; }
    if (kind === 'quotes' && v === 'rejected' && !await VT.confirmBox(`¿Rechazar el presupuesto ${r.quote_number || ''}?`, 'Rechazar', true)) { render(); return; }
    const was = r[e.stages.field];
    try { await D.update(e.table, id, { [e.stages.field]: v }); toast(lab(e.stages.list, v)); if (kind === 'quotes') await VT.quoteInbox(r, v === 'rejected' ? 'descartado' : was === 'por_validar' ? 'en_curso' : null); } catch (x) { toast(D.friendly(x)); }
    render();
  }
  let drag = null;
  document.addEventListener('dragstart', ev => { const c = ev.target.closest && ev.target.closest('.kc'); if (!c) return; drag = { kind: c.dataset.kind, id: c.dataset.id }; ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', c.dataset.id); } catch (e) { /* */ } });
  document.addEventListener('dragover', ev => { const col = ev.target.closest && ev.target.closest('.col'); if (!col || !drag) return; ev.preventDefault(); $$('.col.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
  document.addEventListener('dragleave', ev => { const col = ev.target.closest && ev.target.closest('.col'); if (col && !col.contains(ev.relatedTarget)) col.classList.remove('over'); });
  document.addEventListener('drop', ev => { const col = ev.target.closest && ev.target.closest('.col'); $$('.col.over').forEach(x => x.classList.remove('over')); if (!col || !drag) return; ev.preventDefault(); const d = drag; drag = null; if (col.dataset.kind === d.kind) moveStage(d.kind, d.id, col.dataset.stage); });
  document.addEventListener('keydown', ev => { if (ev.key !== 'Escape') return; if ($('#modal').classList.contains('open')) Modal.close(); else if ($('#side').classList.contains('open')) sideOpen(false); });
  let qt = 0;
  document.addEventListener('input', ev => { if (ev.target.id !== 'q') return; clearTimeout(qt); qt = setTimeout(() => { ui.q = ev.target.value; Object.keys(ui.page).forEach(k => { ui.page[k] = 1; }); const r = route().k; if (ui.q && !LISTROUTES.includes(r)) { location.hash = '#/buscar'; } else render(); }, 220); });
  window.addEventListener('hashchange', () => { sideOpen(false); if (!$('#app').hidden) { Modal.close(true); render(); window.scrollTo(0, 0); } });
  $('#modal').addEventListener('click', ev => { if (ev.target.id === 'modal') Modal.close(true); });
  boot();
})();
