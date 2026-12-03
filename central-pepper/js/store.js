/* Capa de datos con la misma API en dos modos:
   - "cloud": Supabase (Postgres + Auth + Storage + Realtime) con espacio de trabajo aislado por RLS.
   - "local": este navegador (localStorage + IndexedDB para archivos). Solo para pruebas o uso en un único dispositivo. */
(function () {
  const P = (window.P = window.P || {});
  const COLLS = ['clinics', 'activities', 'tasks', 'operations', 'history', 'documents', 'detections', 'imports', 'runs', 'settings', 'requests', 'audit', 'goals', 'alerts', 'reports', 'groups'];
  const APPEND_ONLY = ['history', 'audit'];
  const LS = (c) => `pp_crm_v1_${c}`;
  const listeners = new Set();
  const emit = (why) => listeners.forEach((f) => { try { f(why); } catch (e) { console.error(e); } });

  const S = {
    mode: 'local', sb: null, user: null, role: 'admin', ws: null, wsName: '',
    data: Object.fromEntries(COLLS.map((c) => [c, []])),
    ready: false,
    onChange: (f) => { listeners.add(f); return () => listeners.delete(f); },
    canWrite: () => S.role === 'admin' || S.role === 'editor',
    isAdmin: () => S.role === 'admin',
  };
  const cfg = () => window.PEPPER_CONFIG || {};
  S.cloudConfigured = () => !!(cfg().supabaseUrl && cfg().supabaseAnonKey && window.supabase);

  S.init = async function () {
    if (S.cloudConfigured()) {
      S.mode = 'cloud';
      S.sb = window.supabase.createClient(cfg().supabaseUrl, cfg().supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      const { data } = await S.sb.auth.getSession();
      if (data?.session) await S._afterLogin(data.session.user);
      S.sb.auth.onAuthStateChange((ev) => {
        if (ev === 'SIGNED_OUT') { S.user = null; S.ready = false; emit('auth'); }
        if (ev === 'PASSWORD_RECOVERY') setTimeout(() => emit('recovery'), 300);
      });
    } else {
      S.mode = 'local';
      S.user = { id: 'local', email: 'local', name: 'Usuario local' };
      S.role = 'admin'; S.ws = 'local'; S.wsName = 'Este navegador';
      COLLS.forEach((c) => { try { S.data[c] = JSON.parse(localStorage.getItem(LS(c)) || '[]'); } catch { S.data[c] = []; } });
      S.ready = true;
    }
  };
  S._saveLocal = (c) => {
    try { localStorage.setItem(LS(c), JSON.stringify(S.data[c])); }
    catch (e) { throw new Error('El navegador no tiene espacio para guardar más datos en modo local. Exporta una copia y configura Supabase.'); }
  };

  S._afterLogin = async function (authUser) {
    S.user = { id: authUser.id, email: authUser.email, name: authUser.user_metadata?.name || authUser.email };
    const { data: m, error } = await S.sb.from('members').select('workspace_id,role,workspaces(name)').eq('user_id', authUser.id).order('created_at').limit(1);
    if (error) throw error;
    if (!m || !m.length) { S.role = null; S.ready = false; return; }
    S.role = m[0].role; S.ws = m[0].workspace_id; S.wsName = m[0].workspaces?.name || '';
    emit('auth-loading');
    await S.loadAll();
    S.subscribe();
    S.ready = true;
  };
  S.signIn = async (email, password) => { const { data, error } = await S.sb.auth.signInWithPassword({ email, password }); if (error) throw error; await S._afterLogin(data.user); };
  S.sendMagicLink = async (email) => { const { error } = await S.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.href.split('#')[0] } }); if (error) throw error; };
  S.resetPassword = async (email) => { const { error } = await S.sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }); if (error) throw error; };
  S.updatePassword = async (pw) => { const { error } = await S.sb.auth.updateUser({ password: pw }); if (error) throw error; };
  S.signOut = async () => { if (S.mode === 'cloud') await S.sb.auth.signOut(); S.user = null; S.ready = false; };
  S.createWorkspace = async (name) => {
    const { error } = await S.sb.rpc('create_workspace', { p_name: name });
    if (error) throw error;
    await S._afterLogin((await S.sb.auth.getUser()).data.user);
  };

  S.loadAll = async function () {
    const loadColl = async (c) => {
      let all = [], from = 0;
      for (;;) {
        const { data, error } = await S.sb.from('crm_' + c).select('id,data').eq('workspace_id', S.ws).order('created_at', { ascending: true }).range(from, from + 999);
        if (error) throw error;
        all = all.concat(data.map((r) => ({ ...r.data, id: r.id })));
        if (data.length < 1000) return all;
        from += 1000;
      }
    };
    const res = await Promise.all(COLLS.map(loadColl));
    COLLS.forEach((c, i) => (S.data[c] = res[i]));
    emit('load');
  };
  S.subscribe = function () {
    if (S._ch) return;
    S._ch = S.sb.channel('pepper-sync-' + S.ws);
    COLLS.forEach((c) => {
      S._ch.on('postgres_changes', { event: '*', schema: 'public', table: 'crm_' + c, filter: 'workspace_id=eq.' + S.ws }, (p) => S._applyRemote(c, p));
    });
    S._ch.subscribe((st) => { S.realtime = st; emit('realtime'); });
  };
  S._applyRemote = function (c, p) {
    const arr = S.data[c];
    if (p.eventType === 'DELETE') { const i = arr.findIndex((x) => x.id === p.old.id); if (i >= 0) arr.splice(i, 1); }
    else { const rec = { ...p.new.data, id: p.new.id }; const i = arr.findIndex((x) => x.id === rec.id); if (i >= 0) arr[i] = rec; else arr.push(rec); }
    emit('remote:' + c);
  };

  const row = (o) => ({ id: o.id, workspace_id: S.ws || 'local', data: o, updated_by: S.user?.id || 'local' });
  /* Shortcut for goals */
  S.goal = (key) => S.data.goals.find(g => g.id === key) || null;
  S.saveGoal = (key, data) => S.save('goals', { ...data, id: key, updated_at: new Date().toISOString() });

  S.find = (c, id) => S.data[c].find((x) => x.id === id);
  S.save = async function (c, obj) {
    if (!S.canWrite()) throw new Error('Tu rol es de solo lectura.');
    const arr = S.data[c];
    const i = arr.findIndex((x) => x.id === obj.id);
    if (i >= 0 && APPEND_ONLY.includes(c) && !S.isAdmin()) throw new Error('El historial no se puede modificar.');
    if (i >= 0) arr[i] = obj; else arr.push(obj);
    if (S.mode === 'local') { S._saveLocal(c); emit('local'); return obj; }
    const q = i >= 0 && APPEND_ONLY.includes(c) ? S.sb.from('crm_' + c).update({ data: obj }).eq('id', obj.id) : APPEND_ONLY.includes(c) ? S.sb.from('crm_' + c).insert(row(obj)) : S.sb.from('crm_' + c).upsert(row(obj));
    const { error } = await q;
    if (error) { await S.loadAll().catch(() => {}); throw error; }
    return obj;
  };
  S.saveMany = async function (c, objs) {
    if (!objs.length) return;
    if (!S.canWrite()) throw new Error('Tu rol es de solo lectura.');
    objs.forEach((obj) => { const i = S.data[c].findIndex((x) => x.id === obj.id); if (i >= 0) S.data[c][i] = obj; else S.data[c].push(obj); });
    if (S.mode === 'local') { S._saveLocal(c); return; }
    for (let k = 0; k < objs.length; k += 200) {
      const chunk = objs.slice(k, k + 200).map(row);
      const { error } = APPEND_ONLY.includes(c) ? await S.sb.from('crm_' + c).upsert(chunk, { ignoreDuplicates: true }) : await S.sb.from('crm_' + c).upsert(chunk);
      if (error) { await S.loadAll().catch(() => {}); throw error; }
    }
  };
  S.remove = async function (c, id) {
    if (APPEND_ONLY.includes(c)) throw new Error('El historial y el registro de auditoría no se pueden borrar.');
    if (!S.canWrite()) throw new Error('Tu rol es de solo lectura.');
    S.data[c] = S.data[c].filter((x) => x.id !== id);
    if (S.mode === 'local') { S._saveLocal(c); return; }
    const { data, error } = await S.sb.from('crm_' + c).delete().eq('id', id).select('id');
    if (error || !data || !data.length) {
      await S.loadAll().catch(() => {});
      throw error || new Error('La base de datos no ha permitido borrar este registro. Si eres editor o administrador, falta ejecutar sql/02-permisos-borrado.sql en Supabase (ver Configuración › Sistema).');
    }
  };
  S.audit = async function (action, detail) {
    try { await S.save('audit', { id: P.uid('au'), at: new Date().toISOString(), by: S.user?.name || '', action, detail }); } catch (e) { console.warn('audit', e); }
  };
  /* Configuración (documentos de crm_settings con id fijo) */
  S.setting = (key) => S.find('settings', key) || null;
  S.saveSetting = (key, data) => S.save('settings', { ...data, id: key, updated_at: new Date().toISOString() });

  /* ---------- Documentos ---------- */
  const IDB = () => new Promise((res, rej) => { const r = indexedDB.open('pp_crm_files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idb = async (mode, fn) => { const db = await IDB(); return new Promise((res, rej) => { const tx = db.transaction('f', mode); const st = tx.objectStore('f'); const rq = fn(st); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); }); };
  S.MAX_FILE = 15 * 1024 * 1024;
  S.uploadDoc = async function (meta, file) {
    if (!S.canWrite()) throw new Error('Tu rol es de solo lectura.');
    if (file.size > S.MAX_FILE) throw new Error('El archivo supera 15 MB.');
    const clean = file.name.replace(/[^\w.\-]+/g, '_');
    const path = `${S.ws}/${meta.clinic_id || meta.agreement || 'general'}/${Date.now()}_${clean}`;
    if (S.mode === 'cloud') {
      const { error } = await S.sb.storage.from('documentos').upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (error) throw error;
    } else await idb('readwrite', (st) => st.put(file, path));
    const doc = { id: P.uid('dc'), name: file.name, path, size: file.size, mime: file.type, at: new Date().toISOString(), by: S.user.name, storage: S.mode, ...meta };
    await S.save('documents', doc);
    return doc;
  };
  S.docUrl = async function (doc) {
    if (doc.storage === 'local' || S.mode === 'local') { const b = await idb('readonly', (st) => st.get(doc.path)); if (!b) throw new Error('El archivo no está en este navegador.'); return URL.createObjectURL(b); }
    const { data, error } = await S.sb.storage.from('documentos').createSignedUrl(doc.path, 300);
    if (error) throw error;
    return data.signedUrl;
  };
  S.removeDoc = async function (doc) {
    if (S.mode === 'cloud') { const { error } = await S.sb.storage.from('documentos').remove([doc.path]); if (error) throw error; }
    else await idb('readwrite', (st) => st.delete(doc.path)).catch(() => {});
    await S.remove('documents', doc.id);
  };

  /* ---------- Usuarios (solo admin, nube) ---------- */
  S.listMembers = async () => { const { data, error } = await S.sb.rpc('list_members', { p_ws: S.ws }); if (error) throw error; return data; };
  S.addMember = async (email, role) => { const { error } = await S.sb.rpc('add_member', { p_ws: S.ws, p_email: email, p_role: role }); if (error) throw error; await S.audit('usuario', `Alta/rol de ${email}: ${role}`); };
  S.setMemberRole = async (userId, role) => { const { error } = await S.sb.rpc('set_member_role', { p_ws: S.ws, p_user: userId, p_role: role }); if (error) throw error; await S.audit('usuario', `Cambio de rol: ${role}`); };
  S.removeMember = async (userId) => { const { error } = await S.sb.rpc('remove_member', { p_ws: S.ws, p_user: userId }); if (error) throw error; await S.audit('usuario', 'Usuario retirado'); };

  /* ---------- Copia de seguridad ---------- */
  const APP_ID = 'central-captacion-clinicas-pepper';
  S.exportAll = () => ({ app: APP_ID, version: 1, exported_at: new Date().toISOString(), mode: S.mode, workspace: S.wsName, data: Object.fromEntries(COLLS.map((c) => [c, S.data[c]])) });
  /** Valida una copia y devuelve el resumen para la vista previa (no escribe nada). */
  S.inspectBackup = function (payload) {
    if (!payload || payload.app !== APP_ID || typeof payload.data !== 'object') throw new Error('El archivo no es una copia de seguridad de esta aplicación.');
    const rows = COLLS.map((c) => {
      const items = payload.data[c] || [];
      if (!Array.isArray(items)) throw new Error(`La colección «${c}» no es válida.`);
      const bad = items.filter((x) => !x || typeof x !== 'object' || !x.id).length;
      const exist = items.filter((x) => x && S.data[c].some((y) => y.id === x.id)).length;
      return { c, n: items.length, bad, exist, current: S.data[c].length };
    });
    if (rows.some((r) => r.bad)) throw new Error('La copia contiene registros sin identificador. No se restaurará nada.');
    return { exported_at: payload.exported_at, rows };
  };
  S.importAll = async function (payload, { replace = false } = {}) {
    S.inspectBackup(payload);
    for (const c of COLLS) {
      const items = payload.data[c] || [];
      if (replace && !APPEND_ONLY.includes(c)) {
        const keep = new Set(items.map((x) => x.id));
        for (const x of [...S.data[c]]) if (!keep.has(x.id)) await S.remove(c, x.id);
      }
      const list = APPEND_ONLY.includes(c) ? items.filter((x) => !S.data[c].some((y) => y.id === x.id)) : items;
      await S.saveMany(c, list);
    }
    await S.audit('restauración', `Copia del ${payload.exported_at || '?'} restaurada (${replace ? 'sustituir' : 'fusionar'})`);
    emit('restore');
  };
  S.resetLocal = () => { if (S.mode !== 'local') return; COLLS.forEach((c) => localStorage.removeItem(LS(c))); try { indexedDB.deleteDatabase('pp_crm_files'); } catch {} };

  /* Datos que quedaron en este navegador en modo local (antes de activar la nube) */
  S.localLeftovers = () => {
    const out = {};
    COLLS.forEach((c) => { try { const a = JSON.parse(localStorage.getItem(LS(c)) || '[]'); if (a.length) out[c] = a; } catch {} });
    return out;
  };
  S.uploadLocal = async () => {
    const left = S.localLeftovers(); let n = 0;
    for (const [c, items] of Object.entries(left)) {
      const fresh = items.filter((x) => x && x.id && !S.data[c].some((y) => y.id === x.id));
      if (fresh.length) { await S.saveMany(c, fresh); n += fresh.length; }
    }
    COLLS.forEach((c) => localStorage.removeItem(LS(c)));
    await S.audit('migración', `Subidos ${n} registros del modo local a la nube`);
    emit('restore');
    return n;
  };

  S.COLLS = COLLS;
  P.store = S;
})();
