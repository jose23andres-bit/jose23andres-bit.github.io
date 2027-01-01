/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Cliente de Supabase (sin librerías, solo fetch)
   Se activa solo cuando RE_CONFIG tiene url y key Y el SQL del proyecto está
   instalado (se comprueba con re_is_admin()). Si no, REApi.ready es false y las
   páginas siguen en modo demostración.
   La seguridad no depende de este archivo: la dan las políticas RLS del SQL.
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const C = root.RE_CONFIG || {};
  const base = String(C.url || '').replace(/\/+$/, '');
  const key = String(C.key || '');
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$|^https?:\/\/(localhost|[a-z0-9.-]+\.test)(:\d+)?$/i.test(base) && key.length > 20;
  const SK = 're-session';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const API = { configured, ready: false, isUuid: s => UUID.test(String(s || '')) };

  // Recomendaciones y origen: ?ref=CODIGO (60 días) y ?utm_source=… (esta visita)
  try {
    const q = new URLSearchParams(location.search), rc = String(q.get('ref') || '').trim().toUpperCase();
    if (/^[A-Z0-9]{6,10}$/.test(rc)) localStorage.setItem('re-ref', JSON.stringify({ c: rc, t: Date.now() }));
    const us = [q.get('utm_source'), q.get('utm_campaign')].filter(Boolean).join('/').replace(/[^A-Za-z0-9 _./-]/g, '').slice(0, 80);
    if (us) sessionStorage.setItem('re-src', us);
  } catch (e) {}
  API.referral = () => { try { const r = JSON.parse(localStorage.getItem('re-ref') || 'null'); return r && /^[A-Z0-9]{6,10}$/.test(r.c) && Date.now() - r.t < 60 * 864e5 ? r.c : ''; } catch (e) { return ''; } };
  API.source = () => { try { return sessionStorage.getItem('re-src') || ''; } catch (e) { return ''; } };

  let session = null;
  try { session = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) { session = null; }
  // Nombre elegido por el usuario: «jose andres» → «Jose Andres». Solo letras, espacios y . ' -
  const PARTICLES = ['de', 'del', 'la', 'las', 'los', 'y', 'da', 'di', 'van', 'von'];
  const cleanName = v => {
    const t = String(v || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!t || !/^[\p{L}][\p{L} .'’-]*$/u.test(t)) return '';
    return t.split(' ').map((w, i) => i && PARTICLES.includes(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toLocaleUpperCase('es') + w.slice(1)).join(' ');
  };
  const nameOf = u => cleanName(u && u.user_metadata && u.user_metadata.display_name);
  const AVATAR = /^https:\/\/[^/?#]+\/storage\/v1\/object\/public\/re-listings\/[0-9a-f-]{36}\/perfil\/[0-9]{10,16}\.jpg$/i;
  const avatarOf = u => { const a = String((u && u.user_metadata && u.user_metadata.avatar_url) || ''); return AVATAR.test(a) && a.indexOf(base + '/') === 0 ? a : ''; };
  const saveSession = s => {
    session = s;
    try {
      s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK);
      const n = s ? nameOf(s.user) : '';
      n ? localStorage.setItem('re-name', n) : localStorage.removeItem('re-name');   // lo lee la intro de la portada
      const av = s ? avatarOf(s.user) : '';
      av ? localStorage.setItem('re-avatar', av) : localStorage.removeItem('re-avatar');   // cabecera e intro
      if (!s) { localStorage.removeItem('re-login-at'); localStorage.removeItem('re-admin'); }
    } catch (e) {}
    if (root.REAccount) root.REAccount.refresh();   // cabecera: nombre y hora de inicio de sesión
  };
  const markLogin = () => { try { localStorage.setItem('re-login-at', new Date().toISOString()); } catch (e) {} if (root.REAccount) root.REAccount.refresh(); };
  API.cleanName = cleanName;
  const toSession = d => d && d.access_token ? { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (Number(d.expires_in) || 3600) * 1000 - 30000, user: d.user } : null;

  class ApiError extends Error { constructor(msg, status, code) { super(msg); this.status = status; this.code = code; } }
  const MSG = {
    CONTACTO_BLOQUEADO: 'No se pueden incluir datos de contacto (teléfonos, correos, enlaces ni apps de mensajería).',
    REGISTRO_OBLIGATORIO: 'Las estancias de menos de 30 noches requieren número de registro.',
    ESTANCIA_NO_VALIDA: 'La estancia máxima no puede ser menor que la mínima.',
    LOGIN_REQUERIDO: 'Inicia sesión para continuar.', ANUNCIO_NO_DISPONIBLE: 'Este anuncio ya no está disponible.',
    ANUNCIO_PROPIO: 'No puedes solicitar tu propio anuncio.', FECHAS_NO_VALIDAS: 'Revisa las fechas.',
    ESTANCIA_MINIMA: 'La estancia es menor que la mínima del anuncio.', FECHAS_OCUPADAS: 'Esas fechas ya están ocupadas.',
    SOLICITUD_BLOQUEADA_PRO: 'Esta solicitud solo se ve con ROOMSDELUXE Pro.', LIMITE_DE_CONTACTOS: 'Has llegado al límite de contactos de este anuncio.',
    ENLACE_DE_PAGO_NO_CONFIGURADO: 'Falta configurar el enlace de pago.', NO_AUTORIZADO: 'No tienes permiso para hacer esto.',
    AFORO_SUPERADO: 'Sois más personas que el aforo de este espacio.', AFORO_OBLIGATORIO: 'Indica el aforo máximo del espacio.',
    TIPO_DE_EVENTO_OBLIGATORIO: 'Marca al menos un tipo de evento.', PRECIO_POR_EVENTO: 'El precio de un espacio es por evento.',
    CRM_CONFLICTO: 'El CRM se ha cambiado desde otra pestaña o dispositivo. Hemos cargado la versión más reciente.', CRM_NO_VALIDO: 'Los datos del CRM no son válidos.',
    CRM_DEMASIADO_GRANDE: 'El CRM ocupa demasiado. Exporta una copia y borra contactos antiguos.',
    FOTO_NO_VALIDA: 'Esa imagen no se puede usar. Elige una foto JPG, PNG o WebP.', FOTO_DEMASIADO_GRANDE: 'La foto es demasiado grande (máximo 15 MB).',
    FOTO_DEMASIADO_PEQUENA: 'La foto es demasiado pequeña. Usa una de al menos 64 × 64 píxeles.',
    NOMBRE_NO_VALIDO: 'El nombre solo puede tener letras y espacios (máximo 40).',
    DEMASIADOS_AVISOS: 'Hemos recibido muchos avisos hoy. Inténtalo de nuevo mañana.',
    PAGOS_VENCIDOS: 'Tienes pagos vencidos con ROOMSEDITION. Págalos para poder confirmar más alquileres.',
    EMPRESA_NO_ACTIVA: 'La cuenta de empresa no está activa.', EMPRESA_YA_REGISTRADA: 'Esta cuenta ya está registrada como empresa.',
    HONORARIOS_NO_VALIDOS: 'Indica un importe de honorarios válido.', CONFIRMACION_DE_EMPRESA: 'Este anuncio es de empresa: confirma indicando tus honorarios.',
    CONDICIONES_NO_ACEPTADAS: 'Acepta las condiciones vigentes para continuar.', PRO_NO_NECESARIO: 'Los anuncios de empresa no necesitan Pro.',
    PLAN_NO_VALIDO: 'El plan elegido no es válido.', DATOS_NO_VALIDOS: 'Revisa los datos obligatorios.', CORREO_NO_VALIDO: 'Escribe un correo válido.',
    TELEFONO_NO_VALIDO: 'Escribe un teléfono válido con prefijo.', WEB_NO_VALIDA: 'La web debe empezar por https://', WEB_NECESARIA_PARA_IMPORTAR: 'Indica la web que autorizas a consultar.',
    AUTORIZACION_OBLIGATORIA: 'Confirma que existe autorización verificable.', ANUNCIO_NO_PUBLICADO: 'El anuncio debe estar aprobado antes de activar Partner.',
    PLAN_YA_ACTIVO: 'Este espacio ya tiene Partner activo.', PAGO_NO_DISPONIBLE: 'El pago Partner todavía no está configurado.',
    'Stripe está confirmando': 'Stripe está confirmando el pago. Actualiza Mi cuenta en unos segundos.',
    'Esta suscripción debe gestionarse': 'Gestiona esta suscripción desde el botón Partner de Mi cuenta.',
    re_agencies_tax_id_check: 'Revisa el CIF/NIF.', re_agencies_billing_email_check: 'Revisa el correo de facturación.',
    re_agencies_phone_check: 'Revisa el teléfono.', re_agencies_website_check: 'La web debe empezar por https://',
    re_agencies_address_check: 'Revisa la dirección fiscal.', re_agencies_legal_name_check: 'Revisa la razón social.',
    re_agencies_contact_name_check: 'Revisa la persona de contacto.', re_agencies_trade_name_check: 'Revisa el nombre comercial.',
  };
  function friendly(e) {
    const raw = String((e && e.message) || e || '');
    for (const k of Object.keys(MSG)) if (raw.indexOf(k) !== -1) return MSG[k];
    if (/Invalid login credentials/i.test(raw)) return 'Correo o contraseña incorrectos.';
    if (/already registered|already been registered/i.test(raw)) return 'Ese correo ya tiene cuenta. Inicia sesión.';
    if (/Email not confirmed/i.test(raw)) return 'Confirma tu correo (te hemos enviado un enlace) y vuelve a entrar.';
    if (/Password should be|weak/i.test(raw)) return 'La contraseña es demasiado débil (mínimo 8 caracteres).';
    if (/rate limit|too many/i.test(raw)) return 'Demasiados intentos. Espera unos minutos.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(raw)) return 'No hay conexión con el servidor.';
    return 'No se pudo completar la acción. Inténtalo de nuevo.';
  }
  API.friendly = friendly;

  async function raw(path, o) {
    o = o || {};
    const headers = Object.assign({ apikey: key, 'Content-Type': 'application/json' }, o.headers || {});
    if (o.anon || !session) { if (key.indexOf('sb_') !== 0) headers.Authorization = 'Bearer ' + key; }   // las claves sb_publishable_… no son JWT
    else headers.Authorization = 'Bearer ' + session.access_token;
    const res = await fetch(base + path, { method: o.method || 'GET', headers, body: o.body == null ? undefined : (o.rawBody ? o.body : JSON.stringify(o.body)) });
    let data = null; const txt = await res.text(); try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!res.ok) throw new ApiError((data && (data.message || data.msg || data.error_description || data.error)) || ('HTTP ' + res.status), res.status, data && data.code);
    return data;
  }
  async function req(path, o) {
    if (session && !(o && o.anon) && Date.now() > session.expires_at && session.refresh_token) await refresh();
    try { return await raw(path, o); }
    catch (e) { if (e.status === 401 && session && session.refresh_token && !(o && o._retry)) { await refresh(); return raw(path, Object.assign({}, o, { _retry: true })); } throw e; }
  }
  async function refresh() {
    try { const d = await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', anon: true, body: { refresh_token: session.refresh_token } }); saveSession(toSession(d)); }
    catch (e) { saveSession(null); }
  }

  /* ── Sesión ── */
  API.user = () => session && session.user ? session.user : null;
  API.signIn = async (email, password) => { const d = await raw('/auth/v1/token?grant_type=password', { method: 'POST', anon: true, body: { email, password } }); saveSession(toSession(d)); markLogin(); return API.user(); };
  API.signUp = async (email, password, name) => {
    const accepted = new Date().toISOString(), display_name = cleanName(name) || undefined;
    const d = await raw('/auth/v1/signup', { method: 'POST', anon: true, body: { email, password,
      data: { display_name, ref: API.referral() || undefined, src: API.source() || undefined, accepted_terms_version: '2026-01', accepted_privacy_version: '2026-01', accepted_at: accepted } } });
    const s = toSession(d); if (s) { saveSession(s); markLogin(); return { user: s.user, needsConfirm: false }; }
    return { user: null, needsConfirm: true };
  };
  API.recover = email => raw('/auth/v1/recover?redirect_to=' + encodeURIComponent(new URL('cuenta.html', location.href).href), {
    method: 'POST', anon: true, body: { email } });
  const recoveryHash = new URLSearchParams(location.hash.replace(/^#/, ''));
  API.recovery = recoveryHash.get('type') === 'recovery' && !!recoveryHash.get('access_token');
  API.consumeRecovery = async () => {
    if (!API.recovery) return null;
    const access_token = recoveryHash.get('access_token'), refresh_token = recoveryHash.get('refresh_token');
    const u = await raw('/auth/v1/user', { headers: { Authorization: 'Bearer ' + access_token } });
    saveSession({ access_token, refresh_token, expires_at: Date.now() + (Number(recoveryHash.get('expires_in')) || 3600) * 1000 - 30000, user: u });
    API.recovery = false; markLogin(); history.replaceState(null, '', location.pathname + location.search); return u;
  };
  API.updatePassword = password => req('/auth/v1/user', { method: 'PUT', body: { password } });
  API.displayName = () => nameOf(API.user());
  // ¿Esta cuenta es de administrador? Solo sirve para mostrar accesos (Panel, CRM);
  // lo que protege los datos son las políticas de la base de datos.
  API.checkAdmin = async () => {
    if (!session) return false;
    let ok = false;
    try { ok = (await req('/rest/v1/rpc/re_is_admin', { method: 'POST', body: {} })) === true; } catch (e) { ok = false; }
    try { ok ? localStorage.setItem('re-admin', '1') : localStorage.removeItem('re-admin'); } catch (e) {}
    if (root.REAccount) root.REAccount.refresh();
    return ok;
  };
  API.avatar = () => avatarOf(API.user());
  // Recorta en cuadrado y reduce a 400 px en el propio dispositivo. Al redibujar se pierden los
  // metadatos de la foto (ubicación GPS, modelo de cámara…).
  async function squareJpeg(file) {
    if (!file || !/^image\//.test(file.type || 'image/')) throw new Error('FOTO_NO_VALIDA');
    if (file.size > 15 * 1024 * 1024) throw new Error('FOTO_DEMASIADO_GRANDE');
    let img;
    try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      img = await new Promise((ok, ko) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); ko(new Error('FOTO_NO_VALIDA')); }; i.src = u; });
    }
    const w = img.width, h = img.height, side = Math.min(w, h);
    if (side < 64) throw new Error('FOTO_DEMASIADO_PEQUENA');
    const out = Math.min(400, side), c = document.createElement('canvas'); c.width = c.height = out;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, out, out);
    if (img.close) img.close();
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .88));
    if (!blob) throw new Error('FOTO_NO_VALIDA');
    return blob;
  }
  const objPath = url => url && url.indexOf(base + '/storage/v1/object/public/re-listings/') === 0 ? url.slice((base + '/storage/v1/object/public/re-listings/').length) : '';
  const dropObject = async url => { const p = objPath(url); if (p) { try { await req('/storage/v1/object/re-listings/' + p, { method: 'DELETE' }); } catch (e) {} } };
  async function setMeta(data) {
    const u = await req('/auth/v1/user', { method: 'PUT', body: { data } });
    saveSession(Object.assign({}, session, { user: u && u.id ? u : Object.assign({}, session.user, { user_metadata: Object.assign({}, session.user.user_metadata, data) }) }));
  }
  API.setAvatar = async file => {
    if (!API.user()) throw new Error('LOGIN_REQUERIDO');
    const old = API.avatar(), blob = await squareJpeg(file);
    const url = await API.upload('re-listings', API.user().id + '/perfil/' + Date.now() + '.jpg', blob);
    await setMeta({ avatar_url: url });
    if (old && old !== url) dropObject(old);
    return url;
  };
  API.removeAvatar = async () => { const old = API.avatar(); await setMeta({ avatar_url: null }); if (old) dropObject(old); };
  API.loginAt = () => { let t = null; try { t = localStorage.getItem('re-login-at'); } catch (e) {} t = t || (API.user() && API.user().last_sign_in_at); return t && !isNaN(new Date(t)) ? new Date(t) : null; };
  // Trae del servidor el nombre y los datos actuales (por si se cambiaron en otro dispositivo)
  API.syncUser = async () => { if (!session) return null; try { const u = await req('/auth/v1/user'); if (u && u.id) saveSession(Object.assign({}, session, { user: u })); } catch (e) {} return API.user(); };
  API.setDisplayName = async name => {
    const display_name = cleanName(name);
    if (!display_name) throw new Error('NOMBRE_NO_VALIDO');
    const u = await req('/auth/v1/user', { method: 'PUT', body: { data: { display_name } } });
    saveSession(Object.assign({}, session, { user: u && u.id ? u : Object.assign({}, session.user, { user_metadata: Object.assign({}, session.user.user_metadata, { display_name }) }) }));
    try { await API.update('re_profiles', 'id=eq.' + encodeURIComponent(API.user().id), { full_name: display_name }); } catch (e) {}   // para el panel del admin
    return display_name;
  };
  API.signOut = async () => { try { if (session) await raw('/auth/v1/logout', { method: 'POST' }); } catch (e) {} saveSession(null); };

  /* ── Datos ── */
  API.rpc = (fn, args, o) => req('/rest/v1/rpc/' + fn, Object.assign({ method: 'POST', body: args || {} }, o || {}));
  API.select = (table, query) => req('/rest/v1/' + table + (query ? '?' + query : ''));
  API.insert = (table, row) => req('/rest/v1/' + table, { method: 'POST', headers: { Prefer: 'return=representation' }, body: row });
  API.update = (table, query, patch) => req('/rest/v1/' + table + '?' + query, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch });
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  API.upload = async (bucket, path, file) => {
    if (!EXT[file.type]) throw new Error('Formato de imagen no válido');
    await req('/storage/v1/object/' + bucket + '/' + path, { method: 'POST', headers: { 'Content-Type': file.type, 'x-upsert': 'false' }, body: file, rawBody: true });
    return API.publicUrl(bucket, path);
  };
  API.publicUrl = (bucket, path) => base + '/storage/v1/object/public/' + bucket + '/' + path;
  // Solo se muestran imágenes que están en nuestro almacenamiento (evita rastreadores externos)
  API.safeImg = u => typeof u === 'string' && u.indexOf(base + '/storage/v1/object/public/re-listings/') === 0 ? u : '';

  /* ── Ventana de acceso (correo y contraseña) ── */
  function ensureLogin(opts) {
    opts = opts || {};
    if (API.user()) return Promise.resolve(API.user());
    return new Promise((resolve, reject) => {
      const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const wrap = document.createElement('div');
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'reLoginH');
      wrap.style.cssText = 'position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:16px;background:rgba(22,19,15,.6);font:15px/1.5 Inter,system-ui,sans-serif';
      const previous = document.activeElement;
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true; wrap.remove();
        setTimeout(() => {
          if (previous && previous !== document.body && previous !== document.documentElement && previous.isConnected && !previous.disabled) previous.focus();
          else { const dialog = document.querySelector('.modal.open'); const first = dialog && dialog.querySelector('input,select,textarea,button'); if (first) first.focus(); }
        }, 0);
        callback(value);
      };
      const cancel = () => finish(reject, new Error('CANCELADO'));
      const focusables = () => [...wrap.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])')].filter(el => !el.hidden && el.getClientRects().length);
      let mode = opts.mode || 'in';
      const paint = () => {
        wrap.innerHTML = `<div style="background:#fff;border-radius:16px;max-width:400px;width:100%;padding:26px;position:relative;color:#16130F">
          <button type="button" data-c aria-label="Cerrar" style="position:absolute;right:10px;top:10px;width:36px;height:36px;border:0;background:none;font-size:22px;cursor:pointer">×</button>
          <h2 id="reLoginH" style="font:500 24px Georgia,serif;margin:0 0 4px">${mode === 'in' ? 'Entrar' : 'Crear cuenta'}</h2>
          <p style="margin:0 0 14px;color:#7A7268;font-size:13.5px">${esc(opts.reason || 'Necesitas una cuenta para continuar.')}</p>
          <form novalidate>
            ${mode === 'up' ? `<label style="display:block;font-size:12px;font-weight:600;color:#3A352E">Tu nombre <span style="font-weight:400;color:#7A7268">(así te saludaremos; no lo ven los anunciantes)</span><input name="name" autocomplete="given-name" maxlength="40" placeholder="Por ejemplo: José Andrés" style="display:block;width:100%;margin:5px 0 12px;padding:11px 13px;border:1px solid #E9E1D4;border-radius:10px;font:inherit"></label>` : ''}
            <label style="display:block;font-size:12px;font-weight:600;color:#3A352E">Correo<input name="email" type="email" autocomplete="email" style="display:block;width:100%;margin:5px 0 12px;padding:11px 13px;border:1px solid #E9E1D4;border-radius:10px;font:inherit"></label>
            <label style="display:block;font-size:12px;font-weight:600;color:#3A352E">Contraseña${mode === 'up' ? ' (mínimo 8 caracteres)' : ''}<input name="password" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" style="display:block;width:100%;margin:5px 0 8px;padding:11px 13px;border:1px solid #E9E1D4;border-radius:10px;font:inherit"></label>
            ${mode === 'up' ? `<label style="display:flex;gap:8px;align-items:flex-start;margin:2px 0 10px;font-size:12px;color:#3A352E"><input name="terms" type="checkbox" style="margin-top:3px"> <span>Acepto los <a href="legal/terminos.html" target="_blank" rel="noopener" style="color:inherit">términos</a> y la <a href="legal/privacidad.html" target="_blank" rel="noopener" style="color:inherit">privacidad</a>.</span></label>` : `<div style="text-align:right;margin:-2px 0 8px"><button type="button" data-r style="border:0;background:none;text-decoration:underline;cursor:pointer;font:12px inherit;color:#3A352E">He olvidado mi contraseña</button></div>`}
            <p data-e role="alert" style="color:#B03030;font-size:13px;min-height:18px;margin:0 0 6px"></p>
            <button type="submit" style="width:100%;height:48px;border:0;border-radius:10px;background:linear-gradient(180deg,#E3C381,#C9A35A 55%,#B48C45);font:600 15px inherit;color:#16130F;cursor:pointer">${mode === 'in' ? 'Entrar' : 'Crear cuenta'}</button>
          </form>
          <p style="text-align:center;margin:14px 0 0;font-size:13.5px"><button type="button" data-m style="border:0;background:none;text-decoration:underline;cursor:pointer;font:inherit;color:#16130F">${mode === 'in' ? '¿No tienes cuenta? Crear una' : '¿Ya tienes cuenta? Entrar'}</button></p></div>`;
        const f = wrap.querySelector('form'), err = wrap.querySelector('[data-e]');
        wrap.querySelector('[data-c]').onclick = cancel;
        wrap.querySelector('[data-m]').onclick = () => { mode = mode === 'in' ? 'up' : 'in'; paint(); };
        const recover = wrap.querySelector('[data-r]');
        if (recover) recover.onclick = async () => {
          const email = f.elements.email.value.trim(); err.style.color = '#B03030';
          if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) { err.textContent = 'Escribe primero tu correo.'; return; }
          recover.disabled = true;
          try { await API.recover(email); err.style.color = '#2F7A4F'; err.textContent = 'Te hemos enviado un enlace para crear otra contraseña.'; }
          catch (x) { err.textContent = friendly(x); recover.disabled = false; }
        };
        f.addEventListener('submit', async e => {
          e.preventDefault(); err.textContent = '';
          const email = f.elements.email.value.trim(), pw = f.elements.password.value;
          if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) { err.textContent = 'Escribe un correo válido.'; return; }
          if (pw.length < 8) { err.textContent = 'La contraseña debe tener al menos 8 caracteres.'; return; }
          if (mode === 'up' && f.elements.name.value.trim() && !cleanName(f.elements.name.value)) { err.textContent = 'El nombre solo puede tener letras y espacios.'; return; }
          if (mode === 'up' && !f.elements.terms.checked) { err.textContent = 'Acepta los términos y la política de privacidad.'; return; }
          const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
          try {
            if (mode === 'in') { const u = await API.signIn(email, pw); finish(resolve, u); }
            else { const r = await API.signUp(email, pw, f.elements.name.value); if (r.needsConfirm) { err.style.color = '#2F7A4F'; err.textContent = 'Te hemos enviado un correo. Confírmalo y vuelve a entrar.'; btn.disabled = false; mode = 'in'; setTimeout(paint, 3500); } else { finish(resolve, r.user); } }
          } catch (x) { err.textContent = friendly(x); btn.disabled = false; }
        });
      };
      wrap.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); return; }
        if (e.key !== 'Tab') return;
        const list = focusables(); if (!list.length) { e.preventDefault(); return; }
        const first = list[0], last = list[list.length - 1];
        if (!wrap.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        e.stopPropagation();
      });
      paint(); document.body.appendChild(wrap);
      const i = wrap.querySelector('input'); if (i) i.focus();
    });
  }
  API.ensureLogin = ensureLogin;

  /* ── Acciones de la web ── */
  API.publish = async (p, photos, panos) => {
    const u = await ensureLogin({ reason: 'Crea tu cuenta para publicar. Es gratis.', mode: 'up' });
    await API.rpc('re_ensure_profile'); await API.rpc('re_become_owner');
    const id = (crypto.randomUUID ? crypto.randomUUID() : null); if (!id) throw new Error('Navegador no compatible');
    const folder = u.id + '/' + id, put = (f, n) => API.upload('re-listings', folder + '/' + n + '.' + EXT[f.type], f);
    const photoUrls = [], panoUrls = [];
    for (let i = 0; i < photos.length; i++) photoUrls.push(await put(photos[i], 'p' + i));
    for (let i = 0; i < panos.length; i++) panoUrls.push(await put(panos[i], 't' + i));
    const row = Object.assign({}, p); const address = row.address_private; delete row.address_private;
    await API.insert('re_listings', Object.assign(row, { id, owner_id: u.id, status: 'pending', photos: photoUrls, panoramas: panoUrls }));
    await API.insert('re_listing_private', { listing_id: id, address });
    return id;
  };
  API.createRequest = async (listingId, from, to, guests, note) => {
    await ensureLogin({ reason: 'Inicia sesión o crea tu cuenta para enviar la solicitud.', mode: 'up' });
    return API.rpc('re_create_request', { p_listing: listingId, p_in: from, p_out: to, p_guests: guests, p_note: note || null });
  };
  API.report = (listingId, reason, details) => API.rpc('re_report_listing', { p_listing: listingId, p_reason: reason, p_details: details || null });
  API.eventPartnerCheckout = async listingId => {
    if (!API.isUuid(listingId)) throw new Error('ANUNCIO_NO_DISPONIBLE');
    await ensureLogin({ reason: 'Entra con la cuenta propietaria del espacio.' });
    const data = await req('/functions/v1/partner-checkout', { method: 'POST', body: { listing_id: listingId } });
    if (!data || !/^https:\/\/checkout\.stripe\.com\//.test(String(data.checkout_url || ''))) throw new Error('PAGO_NO_DISPONIBLE');
    return data.checkout_url;
  };
  API.eventPartnerPortal = async listingId => {
    if (!API.isUuid(listingId)) throw new Error('ANUNCIO_NO_DISPONIBLE');
    await ensureLogin({ reason: 'Entra con la cuenta propietaria del espacio.' });
    const data = await req('/functions/v1/partner-portal', { method: 'POST', body: { listing_id: listingId } });
    if (!data || !/^https:\/\/billing\.stripe\.com\//.test(String(data.portal_url || ''))) throw new Error('PAGO_NO_DISPONIBLE');
    return data.portal_url;
  };

  /* ── Detección: solo "listo" si el SQL está instalado ── */
  API.whenReady = configured
    ? raw('/rest/v1/rpc/re_is_admin', { method: 'POST', anon: true, body: {} }).then(() => { API.ready = true; return true; }, () => false)
    : Promise.resolve(false);
  root.REApi = API;
})(window);
