/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Cuenta en la cabecera y favoritos (común a todas las páginas)
   · <span data-account></span>  → «Entrar» o, con sesión, iniciales + nombre y un menú
     con el día y la hora de inicio de sesión, accesos y «Salir».
   · <a data-favs href="favoritos.html"></a> → corazón con el número de favoritos.
   · <button data-fav="UUID"></button> → guardar / quitar un anuncio de favoritos.
   No hace llamadas a la red: lee la sesión que guarda re-api.js (re-session, re-name,
   re-login-at). La comprobación real de la sesión la hace Mi cuenta.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.REAccount) return;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const HEART = '<path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3.2 4.5 6.8 4.5c2 0 3.5 1.1 5.2 3 1.7-1.9 3.2-3 5.2-3 3.6 0 5.6 3.7 4 6.9C19 15.6 12 20 12 20z"/>';
  const USER = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>';

  /* ── Sesión (solo lectura) ── */
  function me() {
    let s = null; try { s = JSON.parse(get('re-session') || 'null'); } catch (e) {}
    if (!s || !s.user || !s.refresh_token) return null;
    const email = String(s.user.email || '');
    const name = String(get('re-name') || '').slice(0, 40);
    const at = get('re-login-at') || s.user.last_sign_in_at || null;
    const av = String(get('re-avatar') || '');
    const avatar = /^https:\/\/[^/?#"'<>\s]+\/storage\/v1\/object\/public\/re-listings\/[0-9a-f-]{36}\/perfil\/[0-9]{10,16}\.jpg$/i.test(av) ? av : '';
    const admin = get('re-admin') === '1';
    return { email, name, avatar, admin, display: name || email.split('@')[0] || 'Mi cuenta', at: at && !isNaN(new Date(at)) ? new Date(at) : null };
  }
  const initials = t => (String(t).match(/\p{L}/gu) ? String(t).split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(w => w.match(/\p{L}/u)[0]).join('') : '·').toLocaleUpperCase('es');
  function when(d) {
    if (!d) return '';
    const now = new Date(), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const hm = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const diff = Math.round((day(now) - day(d)) / 864e5);
    if (diff === 0) return 'hoy a las ' + hm;
    if (diff === 1) return 'ayer a las ' + hm;
    const date = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }).replace(',', '');
    return 'el ' + date + ' a las ' + hm;
  }

  /* ── Favoritos (solo identificadores de anuncios públicos, en este navegador) ── */
  const FK = 're-favs';
  const favList = () => { try { const a = JSON.parse(get(FK) || '[]'); return Array.isArray(a) ? a.filter(x => UUID.test(x)).slice(0, 100) : []; } catch (e) { return []; } };
  const favSave = a => { try { localStorage.setItem(FK, JSON.stringify(a.slice(0, 100))); } catch (e) {} paintFavs(); dispatchEvent(new CustomEvent('re-favs')); };
  const favs = {
    list: favList,
    has: id => favList().includes(id),
    toggle(id) { if (!UUID.test(id)) return false; const a = favList(), i = a.indexOf(id); i >= 0 ? a.splice(i, 1) : a.unshift(id); favSave(a); return i < 0; },
  };

  /* ── Estilos ── */
  const css = document.createElement('style');
  css.textContent = `
.re-acc{position:relative;display:inline-flex;align-items:center;font:500 14px/1 Inter,system-ui,sans-serif;color:#16130F}
.re-acc svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
.re-acc-in{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;padding:8px 4px;color:inherit;text-decoration:none}
.re-acc-in:hover{color:#A9843F}
.re-acc-btn{display:inline-flex;align-items:center;gap:9px;max-width:230px;padding:4px 10px 4px 4px;border:1px solid #E9E1D4;border-radius:999px;background:#fff;cursor:pointer;font:inherit;color:inherit}
.re-acc-btn:hover{border-color:#C9A35A}
.re-av{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;flex:none;overflow:hidden;background:linear-gradient(180deg,#E3C381,#C9A35A 55%,#B48C45);color:#16130F;font:600 12.5px/1 Inter,system-ui,sans-serif;letter-spacing:.04em}
.re-av img{width:100%;height:100%;object-fit:cover;display:block}
.re-av.ph{box-shadow:0 0 0 2px #fff,0 0 0 3px #C9A35A}
.re-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.re-chev{width:14px!important;height:14px!important;transition:transform .2s}
.re-acc.open .re-chev{transform:rotate(180deg)}
.re-menu{position:absolute;right:0;top:calc(100% + 10px);z-index:120;width:290px;max-height:min(680px,calc(100vh - 90px));overflow-y:auto;overscroll-behavior:contain;background:#fff;border:1px solid #E9E1D4;border-radius:16px;box-shadow:0 18px 50px rgba(22,19,15,.16);padding:8px;display:none;text-align:left}
.re-acc.open .re-menu{display:block}
.re-menu .hd{display:flex;gap:12px;align-items:center;padding:12px 10px 14px;border-bottom:1px solid #E9E1D4;margin-bottom:6px}
.re-menu .hd .re-av{width:44px;height:44px;font-size:15px}
.re-menu .hd b{display:block;font:500 18px/1.2 "Playfair Display",Georgia,serif;overflow-wrap:anywhere}
.re-menu .hd small{display:block;color:#7A7268;font-size:12px;margin-top:3px;overflow-wrap:anywhere}
.re-menu .ses{display:flex;gap:8px;align-items:flex-start;margin:0 4px 8px;padding:9px 10px;border-radius:10px;background:#FBF7F0;color:#3A352E;font-size:12.5px;line-height:1.45}
.re-menu .ses svg{width:16px;height:16px;stroke:#A9843F;margin-top:1px}
.re-menu a,.re-menu button.it{display:flex;align-items:center;gap:10px;width:100%;padding:10px;border-radius:10px;color:#16130F;text-decoration:none;font:500 14px/1.2 Inter,system-ui,sans-serif;background:none;border:0;cursor:pointer;text-align:left}
.re-menu a:hover,.re-menu a:focus-visible{background:#FBF3E1;outline:none}
.re-menu svg{width:18px;height:18px;stroke:#A9843F}
.re-menu .sep{height:1px;background:#E9E1D4;margin:6px 4px}
.re-menu .adm{font-weight:600}
.re-menu .adm svg{stroke:#16130F}
.re-menu .out{color:#B03030}
.re-menu .out svg{stroke:#B03030}
.re-favs{position:relative;display:inline-flex;align-items:center;color:inherit;padding:6px}
.re-favs svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.re-favs:hover{color:#A9843F}
.re-favs i{position:absolute;top:-1px;right:-4px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#C9A35A;color:#16130F;font:600 10.5px/17px Inter,system-ui,sans-serif;font-style:normal;text-align:center}
.re-favs i:empty{display:none}
[data-fav-host]{position:relative}
.re-fav{position:absolute;top:12px;right:12px;z-index:2;display:grid;place-items:center;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.94);box-shadow:0 4px 14px rgba(22,19,15,.18);cursor:pointer;color:#16130F;transition:transform .15s}
.re-fav:hover{transform:scale(1.06)}
.re-fav svg,.re-fav-inline svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.re-fav[aria-pressed="true"],.re-fav-inline[aria-pressed="true"]{color:#B48C45}
.re-fav[aria-pressed="true"] svg,.re-fav-inline[aria-pressed="true"] svg{fill:#C9A35A;stroke:#B48C45}
.re-fav-inline{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border:1px solid #E9E1D4;border-radius:999px;background:#fff;cursor:pointer;font:600 13.5px/1 Inter,system-ui,sans-serif;color:#16130F}
.re-fav-inline:hover{border-color:#C9A35A}
.re-toast{position:fixed;left:50%;bottom:24px;z-index:130;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:#16130F;color:#fff;padding:11px 18px;border-radius:999px;font:500 13.5px/1 Inter,system-ui,sans-serif;transition:.25s}
.re-toast.show{opacity:1;transform:translate(-50%,0)}
@media(max-width:1280px){.re-acc-btn{max-width:190px}}
@media(max-width:1199px){.re-acc-btn .re-nm,.re-acc-btn .re-chev{display:none}.re-acc-btn{padding:3px;border-color:transparent}}
@media(max-width:360px){.re-acc-in span{display:none}}
@media(max-width:420px){.re-menu{position:fixed;left:10px;right:10px;top:72px;width:auto}}
@media(prefers-reduced-motion:reduce){.re-chev,.re-fav,.re-toast{transition:none}}`;
  document.head.appendChild(css);

  // Las páginas de admin/, crm/ y legal/ están un nivel por debajo
  const UP = /\/(admin|crm|legal)\/[^/]*$/.test(location.pathname) ? '../' : '';

  /* ── Pintado ── */
  function paintAccount() {
    const u = me();
    document.querySelectorAll('[data-account]').forEach((el, n) => {
      el.classList.add('re-acc'); el.classList.remove('open');
      if (!u) { el.innerHTML = `<a class="re-acc-in" href="cuenta.html">${ico(USER)}<span>Entrar</span></a>`; return; }
      const ses = u.at ? 'Sesión iniciada ' + when(u.at) : 'Sesión iniciada';
      const id = 're-menu-' + n;
      const av = cls => u.avatar ? `<span class="re-av ph ${cls || ''}" aria-hidden="true"><img src="${esc(u.avatar)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('ph');this.replaceWith(document.createTextNode('${esc(initials(u.display))}'))"></span>` : `<span class="re-av ${cls || ''}" aria-hidden="true">${esc(initials(u.display))}</span>`;
      el.innerHTML = `<button class="re-acc-btn" type="button" aria-expanded="false" aria-controls="${id}" aria-label="Tu cuenta: ${esc(u.display)}. ${esc(ses)}">
          ${av()}<span class="re-nm">${esc(u.display)}</span>${ico('<path d="m6 9 6 6 6-6"/>').replace('<svg', '<svg class="re-chev"')}</button>
        <div class="re-menu" id="${id}">
          <div class="hd">${av()}<div><b>${esc(u.display)}</b><small>${esc(u.email)}</small></div></div>
          <div class="ses">${ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<span>${esc(ses)}</span></div>
          ${u.admin ? `<a class="adm" href="${UP}admin/index.html">${ico('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>')}Panel de administración</a>
          <a class="adm" href="${UP}crm/index.html">${ico('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>')}CRM</a>
          <div class="sep"></div>` : ''}
          <a href="${UP}cuenta.html">${ico(USER)}Mi cuenta</a>
          <a href="cuenta.html#avisos">${ico('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>')}Avisos</a>
          <a href="cuenta.html#chats">${ico('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>')}Chats</a>
          <a href="favoritos.html">${ico(HEART)}Favoritos</a>
          <div class="sep"></div>
          <a href="publicar.html">${ico('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>')}Publicar una habitación</a>
          <a href="colaboraciones.html">${ico('<path d="M3 21V8l9-5 9 5v13"/><path d="M8 21v-4h8v4M8 11h.01M12 11h.01M16 11h.01M8 14h.01M12 14h.01M16 14h.01"/>')}Hoteles: colabora</a>
          <a href="publicar-espacio.html">${ico('<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/>')}Publicar un espacio</a>
          ${u.avatar ? '' : `<a href="cuenta.html#perfil">${ico('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>')}Añadir foto de perfil</a>`}
          ${u.name ? '' : `<a href="cuenta.html#nombre">${ico('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>')}Pon tu nombre</a>`}
          <div class="sep"></div>
          <a class="out" href="cuenta.html?salir=1">${ico('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>')}Salir</a>
        </div>`;
    });
  }
  function paintFavs() {
    const n = favList().length, ids = new Set(favList());
    document.querySelectorAll('[data-favs]').forEach(el => {
      el.classList.add('re-favs');
      el.setAttribute('aria-label', n ? 'Favoritos (' + n + ')' : 'Favoritos');
      el.innerHTML = ico(HEART) + '<i>' + (n || '') + '</i>';
    });
    document.querySelectorAll('[data-fav]').forEach(b => {
      const on = ids.has(b.dataset.fav);
      if (b.getAttribute('aria-pressed') === String(on) && b.firstChild) return;
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Guardar en favoritos');
      b.innerHTML = ico(HEART) + (b.classList.contains('re-fav-inline') ? '<span>' + (on ? 'Guardado' : 'Guardar') + '</span>' : '');
    });
  }
  let toastT;
  function toast(t) {
    let el = document.querySelector('.re-toast');
    if (!el) { el = document.createElement('div'); el.className = 're-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ── Eventos ── */
  const close = (except) => document.querySelectorAll('.re-acc.open').forEach(a => { if (a !== except) { a.classList.remove('open'); const b = a.querySelector('.re-acc-btn'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('click', e => {
    const fb = e.target.closest('[data-fav]');
    if (fb) { e.preventDefault(); e.stopPropagation(); const on = favs.toggle(fb.dataset.fav); toast(on ? 'Guardado en favoritos' : 'Quitado de favoritos'); return; }
    const btn = e.target.closest('.re-acc-btn');
    if (btn) { const a = btn.closest('.re-acc'), open = !a.classList.contains('open'); close(a); a.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); if (open) { const f = a.querySelector('.re-menu a'); if (f && e.detail === 0) f.focus(); } return; }
    if (!e.target.closest('.re-menu')) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.re-acc.open')) { const b = document.querySelector('.re-acc.open .re-acc-btn'); close(); if (b) b.focus(); } });
  addEventListener('storage', e => { if (!e.key || /^re-(session|name|login-at|avatar|admin)$/.test(e.key)) paintAccount(); if (!e.key || e.key === FK) paintFavs(); });
  // Las rejillas se pintan después de consultar la base de datos: sincroniza los corazones nuevos
  new MutationObserver(muts => { if (muts.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && (n.matches('[data-fav]') || n.querySelector('[data-fav]'))))) paintFavs(); })
    .observe(document.documentElement, { childList: true, subtree: true });

  window.REAccount = { me, when, favs, refresh() { paintAccount(); paintFavs(); } };
  const start = () => { paintAccount(); paintFavs(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
