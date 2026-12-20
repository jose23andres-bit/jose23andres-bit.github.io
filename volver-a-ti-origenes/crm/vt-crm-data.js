/* VOLVER A TI · ORÍGENES — CRM · capa de datos.
   Modo «cloud»: Supabase (Auth + PostgreSQL + RLS) es la única fuente de verdad. Solo se usa URL + anon key.
   Modo «demo»: datos de ejemplo en memoria, claramente marcados. No se guardan en ningún sitio. */
(function () {
  'use strict';
  const VT = window.VT, C = window.VT_CONFIG || {};
  const D = VT.Data = { mode: 'none', configured: !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY), sb: null, user: null, access: null, t: {}, loaded: {} };
  const ORDER = { orders: 'created_at', customers: 'created_at', quotes: 'created_at', collaboration_leads: 'created_at', payments: 'created_at', refunds: 'created_at',
    expenses: 'expense_date', incidents: 'created_at', tasks: 'created_at', activities: 'created_at', notifications: 'created_at', web_requests: 'created_at',
    stock_movements: 'created_at', purchase_orders: 'created_at', audit_log: 'changed_at', documents: 'created_at', shipments: 'created_at' };
  const KEY = { business_settings: 'key', role_permissions: null, order_item_costs: 'order_item_id' };
  const ALL_TABLES = ['team_members', 'role_permissions', 'business_settings', 'profiles', 'customers', 'customer_addresses', 'categories', 'products', 'collections', 'lots', 'lot_items',
    'orders', 'order_items', 'order_item_costs', 'carriers', 'carrier_rates', 'shipments', 'suppliers', 'supplier_offers', 'purchase_orders', 'purchase_order_items', 'stock_movements',
    'quotes', 'quote_items', 'collaboration_leads', 'payments', 'refunds', 'expenses', 'incidents', 'tasks', 'activities', 'notifications', 'documents', 'message_templates',
    'web_requests', 'audit_log'];
  D.ALL_TABLES = ALL_TABLES;

  /* ── Mensajes de error comprensibles ── */
  D.friendly = function (e) {
    const m = String((e && (e.message || e.error_description || e.msg)) || e || '');
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/User already registered/i.test(m)) return 'Ese correo ya tiene cuenta. Entra con él o recupera la contraseña.';
    if (/Password should be|weak password/i.test(m)) return 'La contraseña es demasiado corta o sencilla (mínimo 8 caracteres).';
    if (/rate limit|too many requests|429/i.test(m)) return 'Demasiados intentos seguidos. Espera unos minutos.';
    if (/same.*password|different from the old/i.test(m)) return 'La contraseña nueva debe ser distinta de la anterior.';
    if (/Email not confirmed/i.test(m)) return 'Confirma tu correo antes de entrar (revisa tu bandeja).';
    if (/JWT|401|expired/i.test(m)) return 'Tu sesión ha caducado. Vuelve a entrar.';
    if (/row-level security|NO_AUTORIZADO|permission denied|multiple \(or no\) rows|0 rows/i.test(m)) return 'No tienes permiso para hacer esto con tu rol.';
    if (/duplicate key/i.test(m)) return 'Ya existe un registro con ese código o número.';
    if (/violates foreign key/i.test(m)) return 'Este registro está vinculado a otros y no se puede borrar. Archívalo en su lugar.';
    if (/violates check constraint/i.test(m)) return 'Algún valor no es válido. Revisa el formulario.';
    if (/violates not-null/i.test(m)) return 'Falta un dato obligatorio.';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sin conexión con la base de datos. Revisa tu internet y vuelve a intentarlo.';
    const k = m.match(/^([A-Z_]{4,}):\s*(.+)$/); if (k) return k[2].charAt(0).toUpperCase() + k[2].slice(1);
    return m || 'Ha ocurrido un error.';
  };

  /* ════════════════════════ Modo cloud (Supabase) ════════════════════════ */
  D.init = async function () {
    if (!D.configured) return false;
    if (!window.supabase || !window.supabase.createClient) return false;
    // Enlaces de correo: se leen antes de que Supabase limpie la dirección.
    D.recovering = /(^|[#&])type=recovery(&|$)/.test(location.hash);
    D.linkError = /(^|[#&])error_code=/.test(location.hash);
    D.sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await D.sb.auth.getSession();
    D.user = data && data.session ? data.session.user : null;
    D.mode = 'cloud';
    return true;
  };
  D.signIn = async (email, password) => { const { data, error } = await D.sb.auth.signInWithPassword({ email, password }); if (error) throw error; D.user = data.user; return data.user; };
  D.signUp = async (email, password) => {
    const { data, error } = await D.sb.auth.signUp({ email, password, options: { emailRedirectTo: location.href.split('#')[0] } });
    if (error) throw error; if (data.session) D.user = data.user; return data;
  };
  D.setPassword = async password => { const { error } = await D.sb.auth.updateUser({ password }); if (error) throw error; };
  D.signOut = async () => { if (D.mode === 'cloud' && D.sb) await D.sb.auth.signOut(); D.user = null; D.access = null; D.me = null; D.t = {}; D.loaded = {}; };
  D.resetPassword = async email => { const { error } = await D.sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }); if (error) throw error; };
  D.loadAccess = async () => { D.access = await D.rpc('vt_my_access'); await D.loadMe(); return D.access; };

  /* ── Mi perfil (nombre, teléfono y foto) ── */
  D.loadMe = async function () {
    if (D.mode === 'demo') return D.me;
    const { data } = await D.sb.from('profiles').select('*').eq('id', D.user.id).maybeSingle();
    D.me = Object.assign({ id: D.user.id, email: D.user.email }, data || {});
    return D.me;
  };
  function mePut(p) {
    D.me = Object.assign({}, D.me || {}, p || {});
    if (D.loaded.profiles) { const i = D.t.profiles.findIndex(x => x.id === D.me.id); if (i >= 0) D.t.profiles[i] = Object.assign({}, D.t.profiles[i], p); }
    if (D.access && p && 'full_name' in p) D.access.name = p.full_name;
    return D.me;
  }
  D.saveMe = async function (patch) {
    if (D.mode === 'demo') { const p = {}; ['full_name', 'phone', 'avatar_url'].forEach(k => { if (patch[k] != null) p[k] = patch[k] === '' ? null : patch[k]; }); return mePut(p); }
    return mePut(await window.VT_Avatar.save(D.sb, patch));
  };
  D.changeAvatar = async function (file) {
    const A = window.VT_Avatar;
    if (D.mode === 'demo') { const f = file || await A.pick(); if (!f) return null; const b = await A.edit(f); if (!b) return null; return mePut({ avatar_url: URL.createObjectURL(b) }); }
    const p = await A.change(D.sb, D.user.id, file); return p ? mePut(p) : null;
  };
  D.clearAvatar = async function () {
    if (D.mode === 'demo') return mePut({ avatar_url: null });
    return mePut(Object.assign({ avatar_url: null }, await window.VT_Avatar.clear(D.sb, D.user.id)));
  };

  async function fetchAll(table) {
    const out = []; const step = 1000; let from = 0;
    for (;;) {
      let q = D.sb.from(table).select('*').range(from, from + step - 1);
      if (ORDER[table]) q = q.order(ORDER[table], { ascending: false });
      const { data, error } = await q;
      if (error) { if (/permission denied|does not exist/i.test(error.message)) return []; throw error; }
      out.push(...(data || [])); if (!data || data.length < step) break; from += step;
      if (from > 20000) break;
    }
    return out;
  }
  D.need = async function (...tables) {
    const miss = tables.flat().filter(t => !D.loaded[t]);
    if (!miss.length) return;
    if (D.mode === 'demo') { miss.forEach(t => { D.t[t] = D.t[t] || []; D.loaded[t] = true; }); return; }
    const res = await Promise.all(miss.map(t => fetchAll(t).catch(e => { console.warn(t, e); return []; })));
    miss.forEach((t, i) => { D.t[t] = res[i]; D.loaded[t] = true; });
  };
  D.reload = async (...tables) => { tables.flat().forEach(t => { D.loaded[t] = false; }); await D.need(...tables); };
  const keyOf = t => KEY[t] === undefined ? 'id' : KEY[t];
  function cachePut(table, row) {
    if (!D.loaded[table] || !row) return;
    const k = keyOf(table); const arr = D.t[table];
    const i = k ? arr.findIndex(x => String(x[k]) === String(row[k])) : -1;
    if (i >= 0) arr[i] = row; else arr.unshift(row);
  }
  D.insert = async function (table, row) {
    if (D.mode === 'demo') return Demo.insert(table, row);
    const { data, error } = await D.sb.from(table).insert(row).select().single();
    if (error) throw error; cachePut(table, data); D.afterWrite(table); return data;
  };
  D.update = async function (table, id, patch) {
    if (D.mode === 'demo') return Demo.update(table, id, patch);
    const { data, error } = await D.sb.from(table).update(patch).eq(keyOf(table), id).select().single();
    if (error) throw error; cachePut(table, data); D.afterWrite(table); return data;
  };
  D.remove = async function (table, id) {
    if (D.mode === 'demo') return Demo.remove(table, id);
    const { error, count } = await D.sb.from(table).delete({ count: 'exact' }).eq(keyOf(table), id);
    if (error) throw error; if (count === 0) throw new Error('NO_AUTORIZADO');
    if (D.loaded[table]) D.t[table] = D.t[table].filter(x => String(x[keyOf(table)]) !== String(id)); D.afterWrite(table);
  };
  D.rpc = async function (name, args) {
    if (D.mode === 'demo') return Demo.rpc(name, args || {});
    const { data, error } = await D.sb.rpc(name, args || {});
    if (error) throw error; return data;
  };
  // Tablas que los disparadores de la base de datos cambian por su cuenta: se vuelven a leer tras escribir.
  const SIDE = { orders: ['activities', 'notifications'], payments: ['orders'], refunds: ['orders'], stock_movements: ['products'], purchase_order_items: ['purchase_orders'],
    order_items: ['order_item_costs'], quotes: [], incidents: ['notifications'] };
  D.afterWrite = function (table) { if (D.mode !== 'cloud') return; (SIDE[table] || []).forEach(t => { if (D.loaded[t]) D.loaded[t] = false; }); };
  D.view = async function (name) {
    if (D.mode === 'demo') return Demo.view(name);
    const { data, error } = await D.sb.from(name).select('*'); if (error) throw error; return data || [];
  };
  D.upload = async function (path, file) {
    if (D.mode === 'demo') throw new Error('En modo demostración no se suben archivos.');
    const { error } = await D.sb.storage.from('vt-documentos').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error; return path;
  };
  D.signedUrl = async function (path) {
    const { data, error } = await D.sb.storage.from('vt-documentos').createSignedUrl(path, 300); if (error) throw error; return data.signedUrl;
  };
  D.can = function (module, action = 'read') { const m = D.access && D.access.modules && D.access.modules[module]; return !!(m && m[action]); };
  D.scopeAll = module => { const m = D.access && D.access.modules && D.access.modules[module]; return !!(m && m.scope === 'all'); };
  D.setting = key => { const r = (D.t.business_settings || []).find(x => x.key === key); return r ? r.value : null; };

  /* ════════════════════════ Modo demostración ════════════════════════ */
  const PERMS = 'owner:dashboard,orders,customers,catalog,inventory,purchasing,logistics,quotes,partners,payments,finance,tasks,incidents,templates,team,settings=rwd;audit=r|' +
    'admin:dashboard,orders,customers,catalog,inventory,purchasing,logistics,quotes,partners,payments,finance,tasks,incidents,templates=rwd;team,settings=rw;audit=r|' +
    'ambassador:dashboard=r@;orders,customers,logistics,quotes,partners,payments,tasks,incidents=rw@;catalog,inventory,templates,team=r|' +
    'operations:dashboard,partners,payments,team=r;orders,customers,catalog,inventory,purchasing,logistics,quotes,incidents,templates=rw;tasks=rwd|' +
    'logistics:dashboard,customers,catalog,templates,team=r;orders,inventory,purchasing,tasks,incidents=rw;logistics=rwd|' +
    'sales:dashboard,catalog,inventory,logistics,payments,incidents,team=r;orders,customers,tasks,templates=rw;quotes,partners=rwd|' +
    'finance:dashboard,orders,customers,catalog,inventory,logistics,quotes,partners,templates,team,audit=r;purchasing,tasks=rw;payments,finance=rwd';
  function permRows() {
    const out = [];
    PERMS.split('|').forEach(block => { const [role, rest] = block.split(':'); rest.split(';').forEach(part => { const [mods, p] = part.split('='); const scope = p.endsWith('@') ? 'assigned' : 'all'; mods.split(',').forEach(m => out.push({ role, module: m, can_read: p.includes('r'), can_write: p.includes('w'), can_delete: p.includes('d'), scope })); }); });
    return out;
  }
  D.permRows = permRows;
  const Demo = D.Demo = {};
  let counters = {};
  const nextNum = p => { const y = new Date().getFullYear(); counters[p] = (counters[p] || 0) + 1; return p + '-' + y + '-' + String(counters[p]).padStart(4, '0'); };
  const ago = (d, h = 10) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 0, 0, 0); return x.toISOString(); };
  const dayAgo = d => ago(d).slice(0, 10);
  const route = (dir, sex) => { const r = D.setting('routing') || {}; if (dir === 've-es') return r['ve-es'] || 'miguel'; const g = r[dir] || r['es-ve'] || {}; return g[sex === 'f' ? 'mujer' : sex === 'm' ? 'hombre' : 'sin-indicar'] || (sex === 'm' ? 'jose' : 'dayana'); };
  D.route = route;
  function audit(table, id, action, o, n) { D.t.audit_log.unshift({ id: D.t.audit_log.length + 1, table_name: table, record_id: String(id), action, actor_id: D.user.id, old_data: o || null, new_data: n || null, changed_at: VT.nowISO() }); }
  function activity(o) { D.t.activities.unshift(Object.assign({ id: VT.uid(), created_at: VT.nowISO(), created_by: D.user.id }, o)); }
  function recomputePayment(orderId) {
    const o = D.t.orders.find(x => x.id === orderId); if (!o) return;
    const paid = D.t.payments.filter(p => p.order_id === orderId && ['completed', 'partially_refunded', 'refunded'].includes(p.status)).reduce((a, p) => a + Number(p.amount || 0), 0);
    const ref = D.t.refunds.filter(p => p.order_id === orderId && p.status === 'completado').reduce((a, p) => a + Number(p.amount || 0), 0);
    o.payment_status = paid > 0 && ref >= paid ? 'refunded' : (o.total > 0 && paid - ref >= o.total) ? 'paid' : paid - ref > 0 ? 'partial' : 'pending';
  }
  const TS = { aceptado: 'confirmed_at', pagado: 'paid_at', enviado: 'shipped_at', entregado: 'delivered_at', cancelado: 'cancelled_at' };
  Demo.insert = function (table, row) {
    const r = Object.assign({}, row), now = VT.nowISO();
    if (keyOf(table) === 'id' && !r.id) r.id = ['carriers', 'suppliers', 'audit_log'].includes(table) ? Math.max(0, ...D.t[table].map(x => Number(x.id) || 0)) + 1 : VT.uid();
    if (!('created_at' in r)) r.created_at = now; r.updated_at = now;
    if (table === 'orders') {
      r.number = r.number || ('VT-' + now.slice(2, 10).replace(/-/g, '') + '-' + VT.uid().replace(/-/g, '').slice(0, 6).toUpperCase());
      r.direction = r.direction || 'es-ve'; r.assigned_member = r.assigned_member || route(r.direction, r.client_sex);
      r.status = r.status || 'recibido'; r.payment_status = r.payment_status || 'pending'; r.country = r.country || (r.direction === 've-es' ? 'España' : 'Venezuela');
      ['kg_net', 'kg_gross', 'subtotal', 'shipping_amount', 'tax_amount', 'discount_amount', 'total'].forEach(k => { if (r[k] == null) r[k] = 0; });
      r.currency = r.currency || 'EUR'; r.channel = r.channel || 'whatsapp'; r.priority = r.priority || 'normal';
    }
    if (table === 'quotes') { r.quote_number = r.quote_number || nextNum('PR'); r.assigned_member = r.assigned_member || route(r.direction || 'es-ve', r.client_sex); r.status = r.status || 'new'; r.currency = r.currency || 'EUR'; r.direction = r.direction || 'es-ve'; }
    if (table === 'collaboration_leads') { r.reference = r.reference || nextNum('CO'); r.assigned_member = r.assigned_member || route(r.country === 'Venezuela' ? 've-es' : 'es-ve', r.contact_sex); r.status = r.status || 'new'; }
    if (table === 'incidents') { r.number = r.number || nextNum('IN'); const o = D.t.orders.find(x => x.id === r.order_id); if (o && !r.assigned_member) { r.assigned_member = o.assigned_member; r.customer_id = r.customer_id || o.customer_id; } r.status = r.status || 'abierta'; r.opened_at = r.opened_at || now; }
    if (table === 'purchase_orders') { r.number = r.number || nextNum('OC'); r.status = r.status || 'borrador'; r.subtotal = r.subtotal || 0; r.tax_amount = r.tax_amount || 0; r.total = r.total || 0; }
    if (table === 'purchase_order_items') { r.qty_received = r.qty_received || 0; r.line_total = VT.round2((r.qty_ordered || 0) * (r.unit_cost || 0)); }
    if (table === 'stock_movements') { const p = D.t.products.find(x => x.id === r.product_id); const s = { initial: 1, purchase: 1, return: 1, adjustment: 1, sale: -1, waste: -1 }[r.movement_type] || 0; if (p && s) p.stock_quantity = Number(p.stock_quantity || 0) + s * Number(r.quantity); r.created_by = D.user.id; }
    if (table === 'order_items') { r.line_total = VT.round2((r.unit_price || 0) * (r.qty || 1)); }
    if (table === 'activities') r.created_by = r.created_by || D.user.id;
    D.t[table].unshift(r);
    if (table === 'order_items') { const p = D.t.products.find(x => x.id === r.product_id); const lot = D.t.lots.find(x => x.id === r.lot_id); D.t.order_item_costs.push({ order_item_id: r.id, unit_cost: p ? p.unit_cost : lot ? lotCost(lot.id) : null, source: 'catalogo' }); }
    if (table === 'purchase_order_items') poTotals(r.purchase_order_id);
    if (table === 'orders') activity({ order_id: r.id, customer_id: r.customer_id, activity_type: 'system', subject: 'Pedido creado (' + r.channel + ')' });
    if (table === 'payments' || table === 'refunds') recomputePayment(r.order_id);
    audit(table, r[keyOf(table)] || r.id, 'insert', null, r);
    return Object.assign({}, r);
  };
  Demo.update = function (table, id, patch) {
    const k = keyOf(table), r = D.t[table].find(x => String(x[k]) === String(id)); if (!r) throw new Error('NO_AUTORIZADO');
    const old = {}, nw = {};
    Object.keys(patch).forEach(f => { if (JSON.stringify(r[f]) !== JSON.stringify(patch[f])) { old[f] = r[f]; nw[f] = patch[f]; } });
    if (table === 'orders' && 'status' in nw) { activity({ order_id: r.id, customer_id: r.customer_id, activity_type: 'status_change', subject: 'Estado: ' + r.status + ' → ' + patch.status }); if (TS[patch.status] && !r[TS[patch.status]]) patch[TS[patch.status]] = VT.nowISO(); }
    if (table === 'stock_movements') throw new Error('MOVIMIENTO_INMUTABLE: corrige con un ajuste de stock en lugar de editar movimientos.');
    Object.assign(r, patch, { updated_at: VT.nowISO() });
    if (table === 'order_items') r.line_total = VT.round2((r.unit_price || 0) * (r.qty || 1));
    if (table === 'purchase_order_items') { r.line_total = VT.round2((r.qty_ordered || 0) * (r.unit_cost || 0)); poTotals(r.purchase_order_id); }
    if (table === 'payments' || table === 'refunds' || (table === 'orders' && 'total' in nw)) recomputePayment(table === 'orders' ? r.id : r.order_id);
    if (Object.keys(nw).length) audit(table, id, 'update', old, nw);
    return Object.assign({}, r);
  };
  Demo.remove = function (table, id) {
    if (table === 'stock_movements' || table === 'audit_log') throw new Error('No se puede borrar: el historial es inmutable.');
    const k = keyOf(table), r = D.t[table].find(x => String(x[k]) === String(id)); if (!r) return;
    D.t[table] = D.t[table].filter(x => String(x[k]) !== String(id));
    if (table === 'purchase_order_items') poTotals(r.purchase_order_id);
    if (table === 'payments' || table === 'refunds') recomputePayment(r.order_id);
    audit(table, id, 'delete', r, null);
  };
  function poTotals(po) { const p = D.t.purchase_orders.find(x => x.id === po); if (!p) return; p.subtotal = VT.round2(D.t.purchase_order_items.filter(i => i.purchase_order_id === po).reduce((a, i) => a + (i.line_total || 0), 0)); p.total = VT.round2(p.subtotal + Number(p.tax_amount || 0)); }
  function lotCost(lotId) { const it = D.t.lot_items.filter(i => i.lot_id === lotId); if (!it.length) return null; let s = 0; for (const i of it) { const p = D.t.products.find(x => x.id === i.product_id); if (!p || p.unit_cost == null) return null; s += i.quantity * p.unit_cost; } return VT.round2(s); }
  D.lotCost = lotCost;
  // Mismo cálculo que vt_rate_cost() en la base de datos.
  function rateCost(r, kgReal, volCm3) {
    if (r.first_kg == null || r.first_kg === '') return null;
    const first = Number(r.first_kg), extra = r.extra_kg == null || r.extra_kg === '' ? first : Number(r.extra_kg), div = Number(r.vol_div) || 6000;
    const eff = Math.max(Number(kgReal) || 0, (Number(volCm3) || 0) / div), maxb = Number(r.max_box_kg) || 0;
    const boxes = maxb > 0 ? Math.max(1, Math.ceil(eff / maxb)) : 1, per = eff / boxes, bill = Math.max(1, Math.ceil(per - 1e-9));
    let tot = Math.max(Number(r.min_charge) || 0, (first + (bill - 1) * extra) * boxes) + (Number(r.per_box) || 0) * boxes + (Number(r.pickup_fee) || 0);
    tot *= 1 + (Number(r.fuel_pct) || 0) / 100;
    return { boxes, kg_billable: bill * boxes, cost: VT.round2(tot) };
  }
  D.rateCost = rateCost;
  function needs(orderId) {
    const m = {};
    D.t.order_items.filter(i => i.order_id === orderId).forEach(i => {
      if (i.product_id) m[i.product_id] = (m[i.product_id] || 0) + Number(i.qty);
      else if (i.lot_id) D.t.lot_items.filter(li => li.lot_id === i.lot_id).forEach(li => { m[li.product_id] = (m[li.product_id] || 0) + Number(li.quantity) * Number(i.qty); });
    });
    return m;
  }
  Demo.rpc = function (name, a) {
    const today = VT.todayISO();
    switch (name) {
      case 'vt_my_access': return D.access;
      case 'vt_log_export': audit(a.p_entity, null, 'export', null, { rows: a.p_rows }); return null;
      case 'vt_shipping_quote': return D.t.carrier_rates.filter(r => r.route === (a.p_route || 'es-ve') && r.rate_status !== 'vencida' && (!r.valid_from || r.valid_from <= today) && (!r.valid_until || r.valid_until >= today))
        .map(r => { const c = D.t.carriers.find(x => x.id === r.carrier_id); const q = rateCost(r, a.p_kg_real, a.p_volume_cm3); return c && c.enabled && q ? Object.assign({ rate_id: r.id, carrier_id: c.id, carrier: c.name, service: r.service, rate_status: r.rate_status, confirmed: ['publica', 'b2b'].includes(r.rate_status) && !!r.confirmed_at, currency: r.currency, transit_days: r.transit_days }, q) : null; })
        .filter(Boolean).sort((x, y) => x.cost - y.cost);
      case 'vt_assign_shipment': {
        const r = D.t.carrier_rates.find(x => x.id === a.p_rate), c = D.t.carriers.find(x => x.id === r.carrier_id), q = rateCost(r, a.p_kg_real, a.p_volume_cm3);
        if (!q) throw new Error('TARIFA_INCOMPLETA: la tarifa no tiene precio del primer kilo.');
        const all = Demo.rpc('vt_shipping_quote', { p_kg_real: a.p_kg_real, p_volume_cm3: a.p_volume_cm3, p_route: r.route }); const worst = Math.max(q.cost, ...all.map(x => x.cost));
        let s = D.t.shipments.find(x => x.order_id === a.p_order);
        const data = { order_id: a.p_order, carrier_id: c.id, rate_id: r.id, rate_snapshot: Object.assign({}, r, { carrier_name: c.name, calculated_at: VT.nowISO() }), route: r.route, cost: q.cost, currency: r.currency, boxes: q.boxes, kg_real: a.p_kg_real, kg_volumetric: VT.round2((a.p_volume_cm3 || 0) / r.vol_div), kg_billable: q.kg_billable, savings: VT.round2(worst - q.cost), tracking_number: a.p_tracking || (s && s.tracking_number) || null, status: 'assigned' };
        if (s) Demo.update('shipments', s.id, data); else s = Demo.insert('shipments', data);
        const o = D.t.orders.find(x => x.id === a.p_order); Object.assign(o, { carrier_name: c.name, tracking: a.p_tracking || o.tracking, kg_billable: q.kg_billable });
        return (D.t.shipments.find(x => x.order_id === a.p_order) || {}).id;
      }
      case 'vt_convert_quote': {
        const q = D.t.quotes.find(x => x.id === a.p_quote); if (!q) throw new Error('NO_ENCONTRADO: presupuesto inexistente.');
        if (q.converted_order_id) return q.converted_order_id;
        if (q.status !== 'accepted') throw new Error('PRESUPUESTO_NO_ACEPTADO: marca el presupuesto como aceptado antes de convertirlo.');
        let cust = q.customer_id || ((D.t.customers.find(c => q.contact_phone && VT.digits(c.phone) === VT.digits(q.contact_phone)) || {}).id);
        if (!cust) cust = Demo.insert('customers', { full_name: q.contact_name || 'Cliente sin nombre', phone: q.contact_phone, email: q.contact_email, customer_type: { wedding: 'wedding', event: 'event', corporate: 'business' }[q.request_type] || 'individual', source: 'presupuesto', sex: q.client_sex, assigned_member: q.assigned_member, tags: [] }).id;
        const o = Demo.insert('orders', { source: 'quote', channel: 'presupuesto', direction: q.direction, customer_id: cust, client_name: q.contact_name, client_phone: q.contact_phone, client_email: q.contact_email, client_sex: q.client_sex, recipient_name: q.contact_name || 'Pendiente de indicar', recipient_phone: q.contact_phone, country: q.delivery_country, city: q.delivery_city, subtotal: q.subtotal || 0, shipping_amount: q.shipping_amount || 0, tax_amount: q.tax_amount || 0, total: q.total || 0, status: 'aceptado', assigned_member: q.assigned_member, quote_id: q.id, price_confirmed: q.total != null, internal_notes: 'Creado desde el presupuesto ' + q.quote_number });
        D.t.quote_items.filter(i => i.quote_id === q.id).forEach(i => { const p = D.t.products.find(x => x.id === i.product_id), l = D.t.lots.find(x => x.id === i.lot_id); const it = Demo.insert('order_items', { order_id: o.id, product_id: i.product_id, lot_id: i.lot_id, code: (p || l || {}).code, lot_name: i.description, qty: Math.max(1, Math.ceil(i.quantity)), unit_price: i.unit_price || 0, unit_net_weight_g: p ? p.net_weight_g : l ? l.target_net_weight_g : 0, unit_packed_weight_g: p ? p.net_weight_g + (p.packaging_weight_g || 0) : l ? l.packed_weight_g : 0 }); if (i.unit_cost != null) { const c = D.t.order_item_costs.find(x => x.order_item_id === it.id); if (c) { c.unit_cost = i.unit_cost; c.source = 'presupuesto'; } } });
        const oo = D.t.orders.find(x => x.id === o.id), its = D.t.order_items.filter(i => i.order_id === o.id);
        oo.items_text = its.map(i => i.qty + '× ' + (i.lot_name || i.code)).join(', '); oo.kg_net = its.reduce((s, i) => s + i.qty * (i.unit_net_weight_g || 0), 0) / 1000; oo.kg_gross = its.reduce((s, i) => s + i.qty * (i.unit_packed_weight_g || 0), 0) / 1000;
        Object.assign(q, { status: 'converted', converted_order_id: o.id, customer_id: cust }); return o.id;
      }
      case 'vt_stock_reserve': case 'vt_stock_consume': case 'vt_stock_release': {
        const id = a.p_order, m = needs(id); let n = 0;
        const has = (pid, t) => D.t.stock_movements.some(x => x.order_id === id && x.product_id === pid && x.movement_type === t);
        if (name === 'vt_stock_reserve') Object.keys(m).forEach(pid => { if (!has(pid, 'reservation') && m[pid] > 0) { Demo.insert('stock_movements', { product_id: pid, movement_type: 'reservation', quantity: m[pid], order_id: id, reason: 'Reserva del pedido' }); n++; } });
        if (name === 'vt_stock_consume') Object.keys(m).forEach(pid => { if (!has(pid, 'sale') && m[pid] > 0) { Demo.insert('stock_movements', { product_id: pid, movement_type: 'sale', quantity: m[pid], order_id: id, reason: 'Salida por envío' }); n++; } });
        if (name !== 'vt_stock_reserve') D.t.stock_movements.filter(x => x.order_id === id && x.movement_type === 'reservation').forEach(r => { if (!has(r.product_id, 'release')) { Demo.insert('stock_movements', { product_id: r.product_id, movement_type: 'release', quantity: r.quantity, order_id: id, reason: 'Liberación de reserva' }); if (name === 'vt_stock_release') n++; } });
        return n;
      }
      case 'vt_receive_purchase': {
        const po = D.t.purchase_orders.find(x => x.id === a.p_po); if (!po || po.status === 'cancelada') throw new Error('NO_ENCONTRADO: compra inexistente o cancelada.');
        (a.p_lines || []).forEach(l => { const it = D.t.purchase_order_items.find(i => i.purchase_order_id === po.id && i.product_id === l.product_id); if (!it || !(l.qty > 0)) return;
          if (D.t.stock_movements.some(x => x.purchase_order_id === po.id && x.product_id === l.product_id && x.reference === a.p_receipt_ref)) return;
          Demo.insert('stock_movements', { product_id: l.product_id, movement_type: 'purchase', quantity: l.qty, unit_cost: it.unit_cost, purchase_order_id: po.id, reference: a.p_receipt_ref, reason: 'Recepción de compra' }); it.qty_received = Number(it.qty_received) + Number(l.qty); });
        const pend = D.t.purchase_order_items.filter(i => i.purchase_order_id === po.id).reduce((s, i) => s + Math.max(0, i.qty_ordered - i.qty_received), 0);
        po.status = pend === 0 ? 'recibida' : 'parcial'; if (!pend) po.received_at = VT.nowISO(); return po.status;
      }
      case 'vt_anonymize_customer': {
        const c = D.t.customers.find(x => x.id === a.p_customer); if (!c) return null;
        Object.assign(c, { full_name: 'Cliente anonimizado', email: null, phone: null, notes: null, tags: [], data_deletion_requested_at: VT.nowISO() });
        D.t.customer_addresses = D.t.customer_addresses.filter(x => x.customer_id !== c.id);
        D.t.orders.filter(o => o.customer_id === c.id).forEach(o => Object.assign(o, { client_name: 'Anonimizado', client_phone: null, client_email: null, recipient_name: 'Anonimizado', recipient_phone: null, recipient_document: null, address: null, reference: null, customer_message: null }));
        audit('customers', c.id, 'anonymize', null, { motivo: 'supresión RGPD' }); return null;
      }
      default: throw new Error('Función no disponible en modo demostración: ' + name);
    }
  };
  Demo.view = function (name) {
    if (name === 'vt_stock') return D.t.products.map(p => { const res = D.t.stock_movements.filter(m => m.product_id === p.id && (m.movement_type === 'reservation' || m.movement_type === 'release')).reduce((s, m) => s + (m.movement_type === 'reservation' ? 1 : -1) * Number(m.quantity), 0); const on = Number(p.stock_quantity || 0); return { product_id: p.id, code: p.code, name: p.name, category_id: p.category_id, on_hand: on, reserved: res, available: on - res, min_stock: Number(p.min_stock || 0), below_min: on - res < Number(p.min_stock || 0) }; });
    if (name === 'vt_order_finance') return D.t.orders.filter(o => !o.deleted_at).map(o => {
      const paid = D.t.payments.filter(p => p.order_id === o.id && ['completed', 'partially_refunded', 'refunded'].includes(p.status)).reduce((s, p) => s + Number(p.amount), 0);
      const ref = D.t.refunds.filter(p => p.order_id === o.id && p.status === 'completado').reduce((s, p) => s + Number(p.amount), 0);
      const its = D.t.order_items.filter(i => i.order_id === o.id); const costs = its.map(i => { const c = D.t.order_item_costs.find(x => x.order_item_id === i.id); return c && c.unit_cost != null ? c.unit_cost * i.qty : null; });
      const complete = its.length > 0 && costs.every(x => x !== null), pc = costs.reduce((s, x) => s + (x || 0), 0);
      const sh = D.t.shipments.find(s => s.order_id === o.id), ex = D.t.expenses.filter(e => e.order_id === o.id && e.status !== 'rejected').reduce((s, e) => s + Number(e.amount), 0);
      return { order_id: o.id, number: o.number, created_at: o.created_at, status: o.status, direction: o.direction, assigned_member: o.assigned_member, currency: o.currency, total: o.total, price_confirmed: o.price_confirmed, collected: paid - ref, product_cost: its.length ? pc : null, cost_complete: complete, shipping_cost: sh ? sh.cost : null, other_expenses: ex, margin: o.total - pc - (sh ? sh.cost || 0 : 0) - ex, margin_confirmed: !!(o.price_confirmed && complete && sh && sh.cost != null) };
    });
    return [];
  };

  D.startDemo = function () {
    D.mode = 'demo'; counters = {}; D.t = {}; D.loaded = {};
    ALL_TABLES.forEach(t => { D.t[t] = []; D.loaded[t] = true; });
    const T = D.t, now = VT.nowISO();
    D.user = { id: 'demo-ceo', email: 'demo@volveratiorigenes.local' };
    T.profiles = [{ id: 'demo-ceo', email: 'demo@volveratiorigenes.local', full_name: 'Usuario de demostración', phone: null, avatar_url: null, role: 'owner', is_admin: true, active: true, created_at: now }];
    D.me = Object.assign({}, T.profiles[0]);
    T.team_members = [
      { id: 'dayana', full_name: 'Dayana Quintero', role_title: 'CEO · Embajadora en España y Venezuela', flags: ['es', 've'], whatsapp: null, profile_id: 'demo-ceo', active: true, sort_order: 10 },
      { id: 'jose', full_name: 'José Andrés Gómez', role_title: 'Embajador en España', flags: ['es'], whatsapp: null, profile_id: null, active: true, sort_order: 20 },
      { id: 'miguel', full_name: 'Carlos Quintero', role_title: 'Embajador en Venezuela', flags: ['ve'], whatsapp: null, profile_id: null, active: true, sort_order: 30 }];
    T.role_permissions = permRows();
    T.business_settings = [
      { key: 'company', value: { name: 'Volver a Ti · Orígenes', tagline: 'Un pedacito de aquí para los tuyos', email: 'próximamente', default_currency: 'EUR', currencies: ['EUR', 'USD'], timezone: 'Europe/Madrid' } },
      { key: 'routing', value: { 'es-ve': { mujer: 'dayana', hombre: 'jose', 'sin-indicar': 'dayana' }, 've-es': 'miguel', domestic: { mujer: 'dayana', hombre: 'jose', 'sin-indicar': 'dayana' } } },
      { key: 'inventory', value: { auto_stock: false } },
      { key: 'lists', value: { channels: ['web', 'whatsapp', 'telefono', 'email', 'presencial', 'presupuesto'], customer_tags: ['nuevo', 'recurrente', 'empresa', 'boda/evento', 'VIP', 'incidencia'], expense_categories: ['producto', 'embalaje', 'transporte', 'aduanas', 'publicidad', 'herramientas', 'comisiones', 'otros'], payment_methods: ['transferencia', 'bizum', 'efectivo', 'tarjeta', 'zelle', 'pago móvil', 'otro'], incident_categories: ['retraso', 'perdida', 'dano', 'documentacion', 'direccion', 'aduana', 'pago', 'otro'] } }];
    D.access = { user_id: 'demo-ceo', email: D.user.email, name: 'Usuario de demostración', role: 'owner', member: 'dayana', member_name: 'Dayana Quintero', modules: {} };
    T.role_permissions.filter(r => r.role === 'owner').forEach(r => { D.access.modules[r.module] = { read: r.can_read, write: r.can_write, delete: r.can_delete, scope: r.scope }; });
    // Catálogo real de la web (sin precios ni costes)
    const K = window.VT_DEMO_CATALOG || { collections: [], categories: [], products: [], lots: [] };
    K.collections.forEach((c, i) => T.collections.push({ id: VT.uid(), name: c.name, slug: c.slug, description: c.desc, active: true, sort_order: (i + 1) * 10, created_at: now }));
    K.categories.forEach(([n, s], i) => T.categories.push({ id: VT.uid(), name: n, slug: s, active: true, sort_order: (i + 1) * 10, created_at: now }));
    K.products.forEach(p => T.products.push({ id: VT.uid(), code: p.code, name: p.name, description: p.desc, category_id: (T.categories.find(c => c.name === p.group) || {}).id, group_name: p.group, unit: 'unidad', net_weight_g: p.net, packaging_weight_g: 0, volume_cm3: p.vol, unit_cost: null, sale_price: null, currency: 'EUR', stock_quantity: 0, min_stock: 0, active: true, publication: p.draft ? 'draft' : 'published', data_status: 'estimado', image_url: p.img, created_at: now }));
    K.lots.forEach((l, i) => { const lot = { id: VT.uid(), code: l.code, name: l.name, collection_id: (T.collections.find(c => c.slug === l.col) || {}).id, target_net_weight_g: l.net, packed_weight_g: l.gross, sale_price: null, currency: 'EUR', status: 'published', availability: 'to_confirm', image_url: l.img, data_status: 'estimado', price_confirmed: false, featured: false, sort_order: (i + 1) * 10, market: 'es', created_at: now }; T.lots.push(lot); l.items.forEach(([code, q], k) => { const p = T.products.find(x => x.code === code); if (p) T.lot_items.push({ id: VT.uid(), lot_id: lot.id, product_id: p.id, quantity: q, is_optional: false, sort_order: (k + 1) * 10 }); }); });
    T.lots.push({ id: VT.uid(), code: 'VE-01', name: 'Cesta Sabores de Venezuela · ejemplo', collection_id: null, description: 'Ejemplo de pack para quien vive en Venezuela: Carlos o Dayana lo completan, le ponen foto y lo publican.', target_net_weight_g: 5000, packed_weight_g: 5600, sale_price: null, currency: 'EUR', status: 'draft', availability: 'to_confirm', image_url: null, data_status: 'pendiente', price_confirmed: false, featured: false, sort_order: 900, market: 've', created_at: now });
    // Transportistas investigados (tarifas públicas sin confirmar)
    [['Envíos Tricolor', 'https://enviostricolor.com/servicios/envios-aereos', '5-7 días hábiles', [12, 12, 0, 0, 0]], ['Liberty Express', 'https://libertyexpress.com/tarifa/tarifa-envio-aereo-desde-espana-peninsula-e-baleares-a-venezuela/', 'a confirmar', [27.49, 14.99, 0, 1, 15]],
      ['Alas Latinas', 'https://alaslatinas.co/paqueteria-latinoamerica-venezuela-express.html', '6-10 días hábiles', null], ['South Cargo', 'https://southcargo.es/nuevas-regulaciones/', 'a confirmar', null], ['Tealca España', 'https://www.tealca.es/tarifas/', 'a confirmar', null]]
      .forEach(([n, url, days, r], i) => { T.carriers.push({ id: i + 1, name: n, enabled: true, negotiated: false, days, website: url, source: 'Web pública', notes: 'Pedir tarifa B2B por escrito.', routes: ['es-ve'], updated_at: now });
        if (r) T.carrier_rates.push({ id: VT.uid(), carrier_id: i + 1, route: 'es-ve', service: 'Aéreo', rate_status: 'publica', first_kg: r[0], extra_kg: r[1], min_charge: r[2], per_box: r[3], max_box_kg: r[4], vol_div: 6000, fuel_pct: 0, insurance_pct: 0, pickup_fee: 0, currency: 'EUR', transit_days: days, valid_from: dayAgo(10), valid_until: null, source_url: url, confirmed_at: null, notes: 'Tarifa pública consultada en su web: confirmar por escrito.', created_at: now }); });
    [['Pedido recibido', 'orders', 'Hola {cliente}, hemos recibido tu pedido {pedido}. Te confirmamos disponibilidad, transporte y precio final antes de cobrar nada. Te atiende {responsable}.'],
      ['Propuesta y precio final', 'orders', 'Hola {cliente}, tu pedido {pedido} queda así: {detalle}. Precio final: {importe}. Si te parece bien, te indicamos cómo hacer el pago.'],
      ['Pago recibido', 'orders', 'Hola {cliente}, hemos recibido tu pago del pedido {pedido}. Empezamos a prepararlo.'],
      ['Foto y peso antes del envío', 'orders', 'Hola {cliente}, tu pedido {pedido} ya está preparado. Te enviamos la foto de la cesta y su peso en báscula: {peso}. Si todo está bien, la entregamos al transportista y te mandamos el número de envío.'],
      ['Número de envío y peso', 'orders', 'Hola {cliente}, tu pedido {pedido} ya está en manos de {transportista}. Número de envío: {seguimiento}. Peso declarado en el resguardo: {peso}. Puedes seguirlo en la web con el número de pedido.'],
      ['Pedido enviado', 'orders', 'Hola {cliente}, tu pedido {pedido} ya va de camino con {transportista}. Número de seguimiento: {seguimiento}.'],
      ['Pedido entregado', 'orders', 'Hola {cliente}, tu pedido {pedido} ha llegado a {destinatario}. Gracias por confiar en Volver a Ti · Orígenes.'],
      ['Presupuesto enviado', 'quotes', 'Hola {cliente}, te enviamos el presupuesto {referencia}. Es válido hasta el {validez}. Cualquier cambio, nos dices.'],
      ['Seguimiento de presupuesto', 'quotes', 'Hola {cliente}, ¿pudiste revisar el presupuesto {referencia}? Si quieres ajustamos cantidades o productos.'],
      ['Respuesta a colaboración', 'partners', 'Hola {cliente}, gracias por proponer {producto} para nuestras cestas. Lo estamos valorando y te escribimos con los siguientes pasos.'],
      ['Incidencia en tu envío', 'incidents', 'Hola {cliente}, hay una incidencia con tu pedido {pedido}: {detalle}. Ya estamos trabajando en ello y te mantenemos al tanto.']]
      .forEach(([n, m, b], i) => T.message_templates.push({ id: VT.uid(), name: n, module: m, channel: 'whatsapp', body: b, active: true, sort_order: (i + 1) * 10, created_at: now }));
    // Operaciones de ejemplo (claramente marcadas)
    const lot = c => T.lots.find(l => l.code === c), E = ' · ejemplo';
    const cu = (n, ph, sex, type, mem, tags, extra) => Demo.insert('customers', Object.assign({ full_name: n + E, phone: ph, email: null, sex, customer_type: type, assigned_member: mem, tags: tags || [], source: 'demo', preferred_contact: 'whatsapp', marketing_consent: false, privacy_consent_at: ago(20), consent_source: 'demostración' }, extra || {}));
    const c1 = cu('Carlos Medina', '+34 600 000 001', 'm', 'individual', 'jose', ['recurrente']), c2 = cu('Laura Pérez', '+34 600 000 002', 'f', 'individual', 'dayana', ['nuevo'], { email: 'laura.ejemplo@example.com', marketing_consent: true, marketing_consent_at: ago(20), consent_source: 'cesta web' }),
      c3 = cu('Rosa Linares', '+58 414 000 0003', 'f', 'individual', 'miguel', []), c4 = cu('Eventos Aurora SL', '+34 600 000 004', 'f', 'business', 'dayana', ['empresa']);
    T.customer_addresses.push({ id: VT.uid(), customer_id: c1.id, label: 'Madre', recipient_name: 'Carmen Medina' + E, phone: '+58 412 000 0011', country: 'Venezuela', state: 'Anzoátegui', city: 'Lechería', address_line: 'Dirección de ejemplo', reference: 'Frente a la plaza', relationship: 'madre', created_at: now });
    const ord = (c, dir, sex, st, items, d, extra) => {
      const o = Demo.insert('orders', Object.assign({ customer_id: c.id, client_name: c.full_name, client_phone: c.phone, client_sex: sex, direction: dir, channel: 'web', status: st, recipient_name: 'Destinatario' + E, recipient_phone: dir === 've-es' ? '+34 600 000 099' : '+58 412 000 0099', city: dir === 've-es' ? 'Madrid' : 'Caracas', address: 'Dirección de ejemplo', price_confirmed: true, created_at: ago(d) }, extra || {}));
      let net = 0, gross = 0, sub = 0;
      items.forEach(([code, q, price]) => { const l = lot(code); Demo.insert('order_items', { order_id: o.id, lot_id: l.id, code: l.code, lot_name: l.name, qty: q, unit_price: price, unit_net_weight_g: l.target_net_weight_g, unit_packed_weight_g: l.packed_weight_g }); net += l.target_net_weight_g * q / 1000; gross += l.packed_weight_g * q / 1000; sub += price * q; });
      const r = T.orders.find(x => x.id === o.id); Object.assign(r, { kg_net: net, kg_gross: gross, subtotal: sub, total: sub, items_text: items.map(([c, q]) => q + '× ' + lot(c).name).join(', ') });
      return r;
    };
    const o1 = ord(c1, 'es-ve', 'm', 'recibido', [['NAV-05', 1, 90]], 0), o2 = ord(c2, 'es-ve', 'f', 'pendiente_confirmacion', [['DUL-03', 2, 40]], 1),
      o3 = ord(c3, 've-es', 'f', 'pagado', [['ALI-05', 1, 70]], 3), o4 = ord(c1, 'es-ve', 'm', 'preparando', [['HIG-05', 1, 60], ['DUL-05', 1, 55]], 6),
      o5 = ord(c2, 'es-ve', 'f', 'enviado', [['FAM-15', 1, 160]], 9), o6 = ord(c4, 'es-ve', 'f', 'entregado', [['NAV-10', 3, 130]], 25),
      o7 = ord(c3, 've-es', 'f', 'incidencia', [['CON-07', 1, 85]], 14), o8 = ord(c1, 'es-ve', 'm', 'cancelado', [['CUM-03', 1, 45]], 30);
    [[o3, 70, 2], [o4, 115, 5], [o5, 160, 8], [o6, 390, 24], [o7, 85, 13], [o2, 30, 1]].forEach(([o, amt, d]) => Demo.insert('payments', { order_id: o.id, amount: amt, currency: 'EUR', method: 'transferencia', status: 'completed', paid_at: ago(d), reference: 'Ejemplo', created_at: ago(d) }));
    const tri = T.carrier_rates[0];
    [o5, o6, o7].forEach((o, i) => { const q = rateCost(tri, o.kg_gross, 0); const s = Demo.insert('shipments', { order_id: o.id, carrier_id: tri.carrier_id, rate_id: tri.id, rate_snapshot: Object.assign({ carrier_name: 'Envíos Tricolor' }, tri), route: o.direction === 've-es' ? 've-es' : 'es-ve', cost: q.cost, currency: 'EUR', boxes: q.boxes, kg_real: o.kg_gross, kg_billable: q.kg_billable, tracking_number: 'TRK-EJEMPLO-' + (i + 1), status: ['in_transit', 'delivered', 'incident'][i], savings: 0 }); Object.assign(o, { carrier_name: 'Envíos Tricolor', tracking: s.tracking_number }); });
    [o3, o4, o5, o6, o7, o2].forEach(o => recomputePayment(o.id));
    Demo.insert('incidents', { order_id: o7.id, title: 'Retraso en aduana', category: 'aduana', priority: 'alta', status: 'en_curso', description: 'Ejemplo: el envío lleva 5 días retenido en aduana.' });
    const q1 = Demo.insert('quotes', { request_type: 'wedding', title: 'Boda', contact_name: 'María Torres' + E, contact_phone: '+34 600 000 005', client_sex: 'f', direction: 'es-ve', event_date_text: 'junio', delivery_country: 'España', delivery_city: 'Valencia', quantity: 60, budget_text: 'a definir', source: 'web', status: 'new' });
    const q2 = Demo.insert('quotes', { request_type: 'corporate', title: 'Empresa', contact_name: 'Pedro Ríos' + E, contact_phone: '+58 414 000 0006', client_sex: 'm', direction: 've-es', delivery_country: 'Venezuela', quantity: 25, source: 'web', status: 'sent', subtotal: 1250, total: 1250, valid_until: dayAgo(-10) });
    Demo.insert('quote_items', { quote_id: q2.id, lot_id: lot('NAV-05').id, description: lot('NAV-05').name, quantity: 25, unit_price: 50, unit_cost: null, sort_order: 10 });
    Demo.insert('quotes', { request_type: 'custom_basket', title: 'Cesta personalizada', contact_name: 'Andrés Gil' + E, contact_phone: '+34 600 000 007', client_sex: 'm', direction: 'es-ve', quantity: 1, source: 'web', status: 'contacted', notes: '5 kg de dulces y café.' });
    // Llegados desde la web y todavía sin comprobar: uno con buena pinta y otro escrito al azar.
    const qv1 = Demo.insert('quotes', { request_type: 'custom_basket', title: 'Cesta personalizada de 5 kg', contact_name: 'Lucía Fernández' + E, client_sex: 'f', direction: 'es-ve', quantity: 1, source: 'web', status: 'por_validar', notes: '*Pack personalizado (5 kg)*\n2 x Turrón blando (400 g)\n1 x Café molido (250 g)\nPeso neto: 0,65 kg', payload: { items: [{ code: 'TUR-B', qty: 2 }, { code: 'CAF-M', qty: 1 }] }, created_at: ago(0, 11) });
    const qv2 = Demo.insert('quotes', { request_type: 'custom_basket', title: 'Cesta personalizada de 3 kg', contact_name: 'asdkjh' + E, client_sex: 'm', direction: 'es-ve', quantity: 1, source: 'web', status: 'por_validar', notes: '*Pack personalizado (3 kg)*\n1 x Arroz grano largo (1000 g)', payload: { items: [{ code: 'ARR-L', qty: 1 }] }, created_at: ago(0, 12) });
    // Condiciones aceptadas en la web (firma), como llegan desde 008.
    Object.assign(o1, { source: 'web', client_email: 'cliente1@example.com', terms_version: 'C1-2026-12', terms_accepted_at: o1.created_at, terms_signature: o1.client_name });
    Object.assign(T.quotes.find(x => x.id === qv1.id), { contact_email: 'lucia@example.com', terms_version: 'C1-2026-12', terms_accepted_at: qv1.created_at, terms_signature: qv1.contact_name });
    [qv1, qv2].forEach(q => T.web_requests.push({ id: VT.uid(), reference: q.quote_number, kind: 'cesta', name: q.contact_name, direction: 'es-ve', client_sex: q.client_sex, assigned_member: q.assigned_member, payload: q.payload, status: 'nuevo', related_table: 'quotes', related_id: q.id, created_at: q.created_at }));
    Demo.insert('collaboration_leads', { company_name: 'Turrones de ejemplo SL', contact_name: 'Jorge Sanz' + E, contact_sex: 'm', phone: '+34 600 000 008', products: 'Turrón blando y duro, 200 g', target_collection: 'Navidad', country: 'España', collaboration_type: 'Descuento sobre tarifa', status: 'negotiating', source: 'web' });
    Demo.insert('collaboration_leads', { company_name: 'Café de ejemplo', contact_name: 'Ana Prieto' + E, contact_sex: 'f', phone: '+34 600 000 009', products: 'Café molido 250 g', target_collection: 'Desayunos', country: 'España', collaboration_type: 'Producto sin coste a cambio de visibilidad', status: 'new', source: 'web' });
    Demo.insert('suppliers', { name: 'Distribuidora de ejemplo', contact: 'Comercial' + E, products: 'Despensa y conservas', status: 'negociando', is_brand: false, country: 'España' });
    Demo.insert('tasks', { title: 'Confirmar precio final con Laura', related_order_id: o2.id, assigned_member: 'dayana', due_at: ago(0, 18), priority: 'high', status: 'open', created_by: D.user.id });
    Demo.insert('tasks', { title: 'Pedir tarifa B2B a Envíos Tricolor', assigned_member: 'jose', due_at: ago(-2, 12), priority: 'normal', status: 'open', created_by: D.user.id });
    Demo.insert('tasks', { title: 'Llamar a la aduana por el envío retenido', related_order_id: o7.id, assigned_member: 'miguel', due_at: ago(1, 12), priority: 'urgent', status: 'open', created_by: D.user.id });
    T.web_requests.push({ id: VT.uid(), reference: o1.number, kind: 'pedido', name: o1.client_name, direction: 'es-ve', client_sex: 'm', assigned_member: 'jose', payload: {}, status: 'en_curso', related_table: 'orders', related_id: o1.id, created_at: o1.created_at });
    T.web_requests.push({ id: VT.uid(), reference: nextNum('WR'), kind: 'contacto', name: 'Visitante' + E, phone: '+34 600 000 010', direction: 'es-ve', client_sex: 'f', assigned_member: 'dayana', payload: { msg: '¿Hacéis envíos a Maracaibo?' }, status: 'nuevo', created_at: ago(0, 9) });
    T.notifications.push({ id: VT.uid(), user_id: 'demo-ceo', kind: 'web', title: 'Nueva solicitud de contacto', body: 'Visitante · ¿Hacéis envíos a Maracaibo?', link: '#/bandeja', read_at: null, created_at: ago(0, 9) });
    T.audit_log = T.audit_log.slice(0, 40);
  };
})();
