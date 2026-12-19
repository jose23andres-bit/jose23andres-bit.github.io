/* VOLVER A TI · ORÍGENES — foto de perfil, compartida por la web y el CRM.
   La imagen se recorta en el navegador (cuadrada, 512 px, JPEG) y se sube a Supabase Storage,
   al bucket público «vt-avatares», dentro de la carpeta del propio usuario (database/005_perfil_fotos.sql).
   Nada se sube sin que la persona pulse «Guardar foto». */
(function () {
  'use strict';
  const BUCKET = 'vt-avatares', OUT = 512, STAGE = 560, MAX_IN = 20 * 1024 * 1024;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const safeUrl = u => /^(https:\/\/|blob:)/.test(String(u || '')) ? String(u) : '';

  /* ── Estilos propios (la web y el CRM tienen hojas distintas) ── */
  const CSS = `.vt-av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;flex:none;background:linear-gradient(135deg,#0B1E3D,#23385c);color:#D4AF37;
  font-family:"Playfair Display",Georgia,serif;font-weight:600;line-height:1;border:1.5px solid #D4AF37;box-sizing:border-box;user-select:none}
.vt-av img{width:100%;height:100%;object-fit:cover;display:block}
.vt-av.flag{position:relative;background:#0B1E3D}
.vt-av.flag svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.vt-av.flag .vt-in{position:relative;font-weight:700;font-style:normal;color:#fff;letter-spacing:.02em;text-shadow:0 1px 3px rgba(11,30,61,.9)}
.vt-crop{position:fixed;inset:0;z-index:1000;background:rgba(5,13,28,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Montserrat,system-ui,sans-serif}
.vt-crop-box{background:#fff;color:#0B1E3D;border-radius:20px;width:100%;max-width:400px;padding:22px 22px 18px;box-shadow:0 30px 80px rgba(0,0,0,.45);text-align:center}
.vt-crop-box h3{font:600 22px/1.2 "Playfair Display",Georgia,serif;margin:0 0 4px}
.vt-crop-box p{font-size:12.5px;color:#66708a;margin:0 0 14px}
.vt-crop-stage{width:280px;height:280px;max-width:100%;aspect-ratio:1;margin:0 auto;border-radius:14px;overflow:hidden;background:#0B1E3D;touch-action:none;cursor:grab}
.vt-crop-stage:active{cursor:grabbing}
.vt-crop-stage canvas{width:100%;height:100%;display:block}
.vt-crop-stage:focus-visible{outline:2px solid #D4AF37;outline-offset:3px}
.vt-crop-zoom{display:flex;align-items:center;gap:10px;margin:14px 4px 4px;font-size:12px;font-weight:600;color:#23385c;text-transform:none;letter-spacing:0}
.vt-crop-zoom input{flex:1;accent-color:#D4AF37;width:auto;height:auto;padding:0;border:0;background:none}
.vt-crop-acts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.vt-crop-acts button{height:42px;padding:0 16px;border-radius:999px;border:1px solid #E4DCCB;background:#fff;color:#0B1E3D;font:600 13px Montserrat,system-ui,sans-serif;cursor:pointer}
.vt-crop-acts button.gold{border:0;background:linear-gradient(180deg,#F0D064,#D4AF37 55%,#B8921F);color:#0B1E3D}
.vt-crop-acts button:disabled{opacity:.55;cursor:wait}
.vt-crop-err{color:#B4232F;font-size:12.5px;min-height:16px;margin-top:8px}
@media(prefers-reduced-motion:no-preference){.vt-crop-box{animation:vtcIn .18s ease-out}@keyframes vtcIn{from{opacity:0;transform:translateY(8px) scale(.98)}}}`;
  function css() { if (document.getElementById('vt-av-css')) return; const s = document.createElement('style'); s.id = 'vt-av-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  /* ── Avatar: foto o iniciales ── */
  function initials(name, email) {
    const w = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (w.length) return (w[0].charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase();
    return String(email || '?').charAt(0).toUpperCase();
  }
  /* Fondo con las dos banderas: España a la izquierda, Venezuela a la derecha, separadas por una línea dorada */
  let fid = 0;
  function flags(person) {
    const i = 'vtf' + (++fid);
    const stars = [[23.2, 22.6], [24.6, 20.4], [26.6, 19], [29, 18.5], [31.4, 19], [33.4, 20.4], [34.8, 22.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".75" fill="#fff"/>`).join('');
    const fig = person ? `<g fill="#fff" stroke="#0B1E3D" stroke-width="1.3" stroke-opacity=".55"><circle cx="20" cy="15.5" r="6"/><path d="M8.5 34c1.2-6.6 5.8-10 11.5-10s10.3 3.4 11.5 10z"/></g>`
      : '<rect width="40" height="40" fill="#0B1E3D" opacity=".5"/>';
    return `<svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><defs><clipPath id="${i}"><circle cx="20" cy="20" r="20"/></clipPath></defs><g clip-path="url(#${i})">
      <rect width="20" height="40" fill="#C60B1E"/><rect y="10" width="20" height="20" fill="#FFC400"/>
      <rect x="20" width="20" height="13.34" fill="#FFCC00"/><rect x="20" y="13.33" width="20" height="13.34" fill="#00247D"/><rect x="20" y="26.66" width="20" height="13.34" fill="#CF142B"/>${stars}
      <path d="M20 0v40" stroke="#D4AF37" stroke-width="1.2"/>${fig}</g></svg>`;
  }
  // Icono de cuenta (sin sesión): figura blanca sobre las dos banderas
  function icon(size) {
    const s = size || 40, i = 'vti' + (++fid);
    const stars = [[8.6, 20.4], [11.2, 17.6], [14.6, 15.8], [18.3, 15], [21.7, 15], [25.4, 15.8], [28.8, 17.6], [31.4, 20.4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff"/>`).join('');
    return `<span class="vt-av flag" style="width:${s}px;height:${s}px"><svg viewBox="0 0 40 40" aria-hidden="true" focusable="false"><defs><clipPath id="${i}"><circle cx="20" cy="20" r="20"/></clipPath></defs><g clip-path="url(#${i})">
      <rect width="40" height="13.4" fill="#FFCC00"/><rect y="13.3" width="40" height="13.4" fill="#00247D"/><rect y="26.6" width="40" height="13.4" fill="#CF142B"/>${stars}
      <g fill="#fff" stroke="#0B1E3D" stroke-width="1" stroke-opacity=".45"><circle cx="20" cy="24.2" r="4.8"/><path d="M10.2 41c.9-6.6 4.8-10.4 9.8-10.4s8.9 3.8 9.8 10.4z"/></g></g></svg></span>`;
  }
  function html(p, size, cls) {
    p = p || {}; const s = size || 40, u = safeUrl(p.avatar_url);
    const st = `width:${s}px;height:${s}px;font-size:${Math.round(s * 0.4)}px`;
    return u ? `<span class="vt-av ${esc(cls || '')}" style="${st}"><img src="${esc(u)}" alt="" decoding="async" referrerpolicy="no-referrer"></span>`
      : `<span class="vt-av flag ${esc(cls || '')}" style="${st}" aria-hidden="true">${flags(false)}<span class="vt-in">${esc(initials(p.full_name, p.email))}</span></span>`;
  }

  /* ── Elegir archivo ── */
  function pick() {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/jpeg,image/png,image/webp,image/heic,image/heif,image/*';
      i.style.display = 'none'; document.body.appendChild(i);
      i.addEventListener('change', () => { const f = i.files && i.files[0]; i.remove(); res(f || null); });
      i.addEventListener('cancel', () => { i.remove(); res(null); });
      i.click();
    });
  }
  function load(file) {
    if (!file) return Promise.reject(new Error('FOTO: no has elegido ninguna imagen.'));
    if (file.size > MAX_IN) return Promise.reject(new Error('FOTO: la imagen pesa más de 20 MB.'));
    if (file.type && !/^image\//.test(file.type)) return Promise.reject(new Error('FOTO: el archivo no es una imagen.'));
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('FOTO: no se puede leer esta imagen. Usa JPG, PNG o WEBP.')); };
      img.src = url;
    });
  }

  /* ── Editor: encuadre con arrastre, zoom (rueda, control o pellizco) y giro ── */
  function edit(file) {
    return load(file).then(img => new Promise(resolve => {
      const ov = document.createElement('div'); ov.className = 'vt-crop'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'vtcT');
      ov.innerHTML = `<div class="vt-crop-box"><h3 id="vtcT">Ajusta tu foto</h3><p>Arrastra para encuadrar. Acerca con el control, la rueda o pellizcando.</p>
        <div class="vt-crop-stage" tabindex="0" aria-label="Encuadre de la foto. Usa las flechas para moverla y + o − para acercar."><canvas width="${STAGE}" height="${STAGE}"></canvas></div>
        <label class="vt-crop-zoom">Zoom <input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label>
        <div class="vt-crop-acts"><button type="button" data-c="rot">Girar</button><button type="button" data-c="no">Cancelar</button><button type="button" class="gold" data-c="ok">Guardar foto</button></div></div>`;
      document.body.appendChild(ov);
      const cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), stage = ov.querySelector('.vt-crop-stage'), zr = ov.querySelector('input[type=range]');
      const prevFocus = document.activeElement;
      let zoom = 1, rot = 0, ox = 0, oy = 0;
      const dims = () => rot % 2 ? [img.naturalHeight, img.naturalWidth] : [img.naturalWidth, img.naturalHeight];
      const scale = () => { const [w, h] = dims(); return STAGE / Math.min(w, h) * zoom; };
      function clamp() { const [w, h] = dims(), s = scale(), mx = Math.max(0, (w * s - STAGE) / 2), my = Math.max(0, (h * s - STAGE) / 2); ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy)); }
      function paint(ctx, size, mask) {
        const k = size / STAGE, s = scale() * k;
        ctx.save(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size, size);
        ctx.translate(size / 2 + ox * k, size / 2 + oy * k); ctx.rotate(rot * Math.PI / 2);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, -img.naturalWidth * s / 2, -img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s);
        ctx.restore();
        if (mask) {
          ctx.save(); ctx.fillStyle = 'rgba(11,30,61,.55)'; ctx.beginPath(); ctx.rect(0, 0, size, size); ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2, true); ctx.fill('evenodd');
          ctx.strokeStyle = '#D4AF37'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      }
      const draw = () => { clamp(); paint(cx, STAGE, true); };
      function setZoom(z, fx, fy) { const old = zoom; zoom = Math.min(4, Math.max(1, z)); const r = zoom / old; if (fx != null) { ox = fx + (ox - fx) * r; oy = fy + (oy - fy) * r; } else { ox *= r; oy *= r; } zr.value = zoom; draw(); }
      draw();

      // Arrastre y pellizco
      const pts = new Map(); let pinch = 0;
      const ratio = () => STAGE / stage.getBoundingClientRect().width;
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
      stage.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), r = ratio();
        if (pts.size === 1) { ox += (e.clientX - p[0]) * r; oy += (e.clientY - p[1]) * r; pts.set(e.pointerId, [e.clientX, e.clientY]); draw(); return; }
        pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) setZoom(zoom * d / pinch); pinch = d;
      });
      const up = e => { pts.delete(e.pointerId); pinch = 0; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('wheel', e => { e.preventDefault(); const b = stage.getBoundingClientRect(), r = ratio(); setZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08), (e.clientX - b.left) * r - STAGE / 2, (e.clientY - b.top) * r - STAGE / 2); }, { passive: false });
      stage.addEventListener('keydown', e => {
        const m = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
        if (m) { e.preventDefault(); ox += m[0]; oy += m[1]; draw(); } else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.1); else if (e.key === '-') setZoom(zoom / 1.1);
      });
      zr.addEventListener('input', () => setZoom(Number(zr.value)));

      function close(v) { document.removeEventListener('keydown', onKey, true); ov.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); resolve(v); }
      function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(null); } }
      document.addEventListener('keydown', onKey, true);
      ov.addEventListener('click', e => {
        if (e.target === ov) return close(null);
        const c = e.target.closest('[data-c]'); if (!c) return;
        if (c.dataset.c === 'no') return close(null);
        if (c.dataset.c === 'rot') { rot = (rot + 1) % 4; ox = oy = 0; draw(); return; }
        if (c.dataset.c === 'ok') {
          c.disabled = true; const out = document.createElement('canvas'); out.width = out.height = OUT; paint(out.getContext('2d'), OUT, false);
          out.toBlob(b => close(b), 'image/jpeg', 0.86);
        }
      });
      setTimeout(() => stage.focus(), 30);
    }));
  }

  /* ── Supabase ── */
  const pathOf = (url, uid) => { const m = String(url || '').split('?')[0].match(new RegExp('/' + BUCKET + '/(' + uid + '/[^/]+)$')); return m ? m[1] : null; };
  async function upload(sb, uid, blob) {
    const path = uid + '/avatar-' + Date.now() + '.jpg';
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
    if (error) throw error;
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }
  // Borra las fotos antiguas del usuario (solo puede ver y borrar su carpeta).
  async function cleanup(sb, uid, keepUrl) {
    try {
      const keep = pathOf(keepUrl, uid), { data } = await sb.storage.from(BUCKET).list(uid, { limit: 100 });
      const del = (data || []).map(o => uid + '/' + o.name).filter(p => p !== keep);
      if (del.length) await sb.storage.from(BUCKET).remove(del);
    } catch (e) { /* no es grave: quedan archivos sin usar */ }
  }
  // Guarda nombre, teléfono y foto del usuario conectado. null = no cambiar; '' = quitar.
  async function save(sb, patch) {
    const { data, error } = await sb.rpc('vt_update_my_profile', { p_full_name: patch.full_name == null ? null : patch.full_name, p_phone: patch.phone == null ? null : patch.phone, p_avatar_url: patch.avatar_url == null ? null : patch.avatar_url });
    if (error) throw error; return data;
  }
  // Flujo completo: elegir (o recibir) archivo → encuadrar → subir → guardar → limpiar.
  async function change(sb, uid, file) {
    const f = file || await pick(); if (!f) return null;
    const blob = await edit(f); if (!blob) return null;
    const url = await upload(sb, uid, blob);
    const prof = await save(sb, { avatar_url: url });
    cleanup(sb, uid, url);
    return prof;
  }
  async function clear(sb, uid) { const prof = await save(sb, { avatar_url: '' }); cleanup(sb, uid, null); return prof; }
  // Soltar una imagen encima de un elemento
  function bindDrop(el, fn) {
    if (!el) return;
    el.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); el.classList.add('drop'); } });
    el.addEventListener('dragleave', () => el.classList.remove('drop'));
    el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('drop'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) fn(f); });
  }
  function friendly(e) {
    const m = String((e && (e.message || e.error_description || e.error)) || e || '');
    if (/vt_update_my_profile|Bucket not found|PGRST202|Could not find the function|does not exist/i.test(m)) return 'Las fotos de perfil aún no están activadas en la base de datos (falta 005_perfil_fotos.sql).';
    if (/mime|content type|invalid_mime/i.test(m)) return 'Formato no admitido. Usa JPG, PNG o WEBP.';
    if (/maximum allowed size|too large|413/i.test(m)) return 'La foto es demasiado grande.';
    if (/row-level security|NO_AUTORIZADO|permission|Unauthorized|403/i.test(m)) return 'No tienes permiso para cambiar esta foto. Vuelve a iniciar sesión.';
    if (/JWT|expired|401/i.test(m)) return 'Tu sesión ha caducado. Vuelve a entrar.';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sin conexión. Revisa tu internet y vuelve a intentarlo.';
    const k = m.match(/^([A-Z_]{4,}):\s*(.+)$/); if (k) return k[2].charAt(0).toUpperCase() + k[2].slice(1);
    return m || 'No se ha podido guardar.';
  }

  window.VT_Avatar = { BUCKET, html, icon, initials, pick, edit, upload, cleanup, save, change, clear, bindDrop, friendly, safeUrl };
})();
