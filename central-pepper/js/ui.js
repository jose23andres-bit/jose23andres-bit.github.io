/* Componentes de interfaz reutilizables: iconos, modales, formularios, avisos. */
(function () {
  const P = (window.P = window.P || {});
  const { esc, fmtDate } = P;

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    opps: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    tasks: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
    map: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.5.6 4 2.6 4 5"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    euro: '<path d="M18 7a7 7 0 1 0 0 10M4 10h10M4 14h10"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    clip: '<path d="M21.4 11.6l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    note: '<path d="M4 4h16v12l-4 4H4z"/><path d="M16 20v-4h4M8 9h8M8 13h5"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    clinic: '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M12 8v4M10 10h4"/>',
    funnel: '<path d="M3 4h18l-7 9v6l-4 2v-8z"/>',
    radar: '<circle cx="12" cy="12" r="9"/><path d="M12 12l6-6M12 3v3M21 12h-3"/><circle cx="12" cy="12" r="4"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
    whatsapp: '<path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    import: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
    chevl: '<path d="M15 18l-6-6 6-6"/>', chevr: '<path d="M9 18l6-6-6-6"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* ---------- Avisos ---------- */
  function toast(msg, err) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = document.createElement('div');
    t.className = 'toast' + (err ? ' err' : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), err ? 6000 : 3200);
  }

  /* ---------- Modales ---------- */
  function overlay(html, { drawer = false, wide = false, sheet = false, onClose, guard } = {}) {
    const ov = document.createElement('div');
    ov.className = 'overlay' + (drawer ? '' : ' center') + (sheet ? ' sheet-ov' : '');
    document.body.classList.add('modal-open');
    ov.innerHTML = drawer ? `<div class="drawer" role="dialog" aria-modal="true">${html}</div>` : `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    const close = () => { ov.remove(); if (!document.querySelector('.overlay')) document.body.classList.remove('modal-open'); onClose && onClose(); };
    const tryClose = async () => { if (guard && !(await guard())) return; close(); };
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) tryClose(); });
    ov.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); tryClose(); } });
    document.body.appendChild(ov);
    ov.tabIndex = -1; ov.focus();
    const first = ov.querySelector('input:not([type=hidden]),select,textarea'); first && !drawer && first.focus();
    return { ov, close, tryClose, el: ov.firstElementChild };
  }
  function confirmBox(message, { ok = 'Confirmar', danger = false } = {}) {
    return new Promise((res) => {
      const m = overlay(`<h2>Confirmar</h2><p>${esc(message)}</p><div class="mf"><button class="btn" data-x="no">Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" data-x="yes">${esc(ok)}</button></div>`);
      m.ov.querySelector('[data-x=no]').onclick = () => { m.close(); res(false); };
      m.ov.querySelector('[data-x=yes]').onclick = () => { m.close(); res(true); };
    });
  }

  /* ---------- Formularios ---------- */
  function optionsHTML(opts, val, blank) {
    const list = opts.slice();
    if (val && !list.includes(val)) list.unshift(val);
    return (blank ? `<option value="">${esc(blank)}</option>` : '') + list.map((o) => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('');
  }
  function fieldHTML(f, v, dis, ctx) {
    const d = dis ? 'disabled' : '';
    const id = 'f_' + f.k;
    const val = v ?? '';
    let ctl;
    switch (f.t) {
      case 'textarea': ctl = `<textarea id="${id}" name="${f.k}" ${d}>${esc(val)}</textarea>`; break;
      case 'select': ctl = `<select id="${id}" name="${f.k}" ${d}>${optionsHTML(f.o, val)}</select>`; break;
      case 'region': ctl = `<select id="${id}" name="${f.k}" ${d} data-region>${optionsHTML(P.core.REGION_NAMES, val, '— Selecciona —')}</select>`; break;
      case 'province': {
        const provs = P.core.REGIONS[ctx?.region] || [].concat(...Object.values(P.core.REGIONS));
        ctl = `<select id="${id}" name="${f.k}" ${d} data-province>${optionsHTML(provs, val, '— Selecciona —')}</select>`; break;
      }
      case 'checkbox': return `<div class="fld check ${f.full ? 'full' : ''}"><input type="checkbox" id="${id}" name="${f.k}" ${v ? 'checked' : ''} ${d}><label for="${id}">${esc(f.l)}</label></div>`;
      case 'number': ctl = `<input type="number" step="${f.step || 'any'}" ${f.min !== undefined ? `min="${f.min}"` : ''} id="${id}" name="${f.k}" value="${val === null ? '' : esc(val)}" placeholder="${esc(f.ph || '')}" ${d}>`; break;
      default: ctl = `<input type="${f.t}" id="${id}" name="${f.k}" value="${esc(val)}" ${f.list ? `list="${f.list}"` : ''} ${d} ${f.req ? 'required' : ''}>`;
    }
    return `<div class="fld ${f.full ? 'full' : ''}"><label for="${id}">${esc(f.l)}${f.req ? ' *' : ''}</label>${ctl}</div>`;
  }
  function readForm(form, fields) {
    const out = {};
    fields.forEach((f) => {
      const el = form.elements[f.k];
      if (!el) return;
      if (f.t === 'checkbox') out[f.k] = el.checked;
      else if (f.t === 'number') out[f.k] = el.value === '' ? null : parseFloat(el.value);
      else out[f.k] = el.value.trim();
    });
    return out;
  }
  /* Enlaza región -> provincias */
  function bindRegionProvince(root) {
    const r = root.querySelector('[data-region]'), p = root.querySelector('[data-province]');
    if (!r || !p) return;
    r.addEventListener('change', () => {
      const provs = P.core.REGIONS[r.value] || [].concat(...Object.values(P.core.REGIONS));
      p.innerHTML = optionsHTML(provs, provs.length === 1 ? provs[0] : '', '— Selecciona —');
    });
  }

  /* ---------- Etiquetas ---------- */
  const STAGE_COLOR = {
    Prospecto:'gray',Contactada:'blue',Interesada:'blue','Cumple requisitos':'violet','Formulario enviado':'violet','Documentación pendiente':'warn','Afiliación en curso':'warn','Alta activa':'green','Primera operación':'green','Activa recurrente':'green','Pendiente de verificación':'warn',Descartada:'gray','No contactar':'red',
    Identificado:'gray','Pendiente de contacto':'gray','Primer contacto realizado':'blue','Contacto efectivo':'blue','Presentación realizada':'blue',Interesado:'violet','Reunión concertada':'violet','Propuesta comercial':'violet',Negociación:'warn','Alta en proceso':'warn','Colaborador registrado':'green','Colaborador activado':'green','Colaborador recurrente':'green',Descartado:'gray',
  };
  const PRIO_COLOR = { Urgente: 'red', Alta: 'warn', Media: 'blue', Baja: 'gray' };
  const SEG_COLOR = { 'Cliente Pepper': 'red', 'Convenio Strongman': 'violet', 'Convenio Phibo': 'teal', 'Nueva captación': 'gray' };
  const REQ_COLOR = { CUMPLE: 'green', 'NO CUMPLE': 'red', 'PENDIENTE DE VERIFICAR': 'warn' };
  const pill = (txt, color = '', title = '') => `<span class="pill ${color}"${title ? ` title="${esc(title)}"` : ''}>${esc(txt)}</span>`;
  const stagePill = (s) => pill(s || '—', STAGE_COLOR[s]);
  const prioPill = (p) => pill(p || 'Media', PRIO_COLOR[p]);
  const segPill = (s) => pill(s || 'Sin segmento', SEG_COLOR[s]);
  const reqPill = (r) => pill(r.result + (r.basis && r.result !== 'NO CUMPLE' ? ' · ' + r.basis.toLowerCase() : ''), REQ_COLOR[r.result], r.detail);
  const statusPill = (s) => pill(s, { ACTIVA: 'green', 'PENDIENTE DE CONFIGURAR': 'warn', 'PENDIENTE DE ACTIVAR': 'warn', 'NO VERIFICADO': 'warn', 'ERROR — REQUIERE ATENCIÓN': 'red', PAUSADA: 'gray', MANUAL: 'blue' }[s] || '');
  function emptyState(ic, text) { return `<div class="empty">${icon(ic)}<div>${text}</div></div>`; }

  /* Diálogo de texto (sustituye a prompt) */
  function ask(title, { label = '', value = '', required = false, textarea = false, ok = 'Aceptar' } = {}) {
    return new Promise((res) => {
      const m = overlay(`<h2>${esc(title)}</h2><form><div class="fld"><label>${esc(label)}${required ? ' *' : ''}</label>${textarea ? `<textarea name="v">${esc(value)}</textarea>` : `<input name="v" value="${esc(value)}">`}</div><div class="mf"><button type="button" class="btn" data-x="no">Cancelar</button><button class="btn primary">${esc(ok)}</button></div></form>`, { onClose: () => res(null) });
      const f = m.ov.querySelector('form');
      m.ov.querySelector('[data-x=no]').onclick = () => m.close();
      f.onsubmit = (e) => { e.preventDefault(); const v = f.v.value.trim(); if (required && !v) { f.v.focus(); f.v.classList.add('invalid'); return; } res(v); m.close(); };
    });
  }
  const optList = (opts, val, blank) => optionsHTML(opts, val, blank);

  P.ui = { icon, toast, overlay, confirmBox, ask, fieldHTML, readForm, bindRegionProvince, optionsHTML, optList, pill, stagePill, prioPill, segPill, reqPill, statusPill, emptyState, STAGE_COLOR, ICONS };
})();
