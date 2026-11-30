/* Mapa de España: 17 comunidades + Ceuta y Melilla, con desglose por provincia y municipio, y vista de puntos. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc } = P;
  const U = P.ui, { icon } = U;
  const D = () => P.store.data;
  const A = (P.actions = P.actions || {});
  P.app.map = { sel: '', segment: '', stage: '', mode: 'regions', prov: '' };
  const STAGE_GROUPS = { prospect: ['Prospecto', 'Contactada', 'Interesada', 'Pendiente de verificación'], process: ['Cumple requisitos', 'Formulario enviado', 'Documentación pendiente', 'Afiliación en curso'], active: ['Alta activa', 'Primera operación', 'Activa recurrente'] };
  const filtered = () => { const m = P.app.map; return D().clinics.filter((c) => (!m.segment || c.segment === m.segment) && (!m.stage || (STAGE_GROUPS[m.stage] || [m.stage]).includes(c.stage))); };

  P.mapSVG = (stats, { selected = '', points = null } = {}) => {
    const M = P.SPAIN_MAP;
    if (!M) return '<div class="empty">Mapa no disponible</div>';
    const max = Math.max(1, ...Object.values(stats).map((s) => s.n || 0));
    const level = (n) => (!n ? 0 : Math.min(5, 1 + Math.floor((n / max) * 4.999)));
    const [bx1, by1, bx2, by2] = M.canaryBox;
    const pad = 14;
    const vb = `${Math.min(0, bx1) - pad} ${-pad} ${M.w + pad * 2 - Math.min(0, bx1)} ${Math.max(M.h, by2) + pad * 2}`;
    const regs = Object.keys(M.paths).filter((r) => r !== 'Ceuta' && r !== 'Melilla');
    const label = (r) => { const s = stats[r] || {}; return `${r}: ${s.n || 0} clínica${s.n === 1 ? '' : 's'}${s.active ? ' · ' + s.active + ' activas' : ''}`; };
    const pathEl = (r) => `<path class="rg lv${points ? 0 : level(stats[r]?.n)} ${selected === r ? 'sel' : ''}" d="${M.paths[r]}" data-region="${esc(r)}" tabindex="0" role="button" aria-label="${esc(label(r))}"><title>${esc(label(r))}</title></path>`;
    const dot = (r) => { const [x, y] = M.centroids[r]; const s = stats[r] || {}; return `<g class="rg-dot ${s.n ? 'has' : ''}" data-region="${esc(r)}" tabindex="0" role="button" aria-label="${esc(label(r))}"><title>${esc(label(r))}</title><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 28}">${esc(r)}</text></g>`; };
    const badges = points ? '' : regs.map((r) => { const s = stats[r]; if (!s || !s.n) return ''; const [x, y] = M.centroids[r]; return `<g class="cnt" pointer-events="none"><circle cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y + 5}">${s.n}</text></g>`; }).join('');
    const pts = points ? points.map((p) => `<circle class="pt s-${p.cls}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" data-act="openClinic" data-id="${esc(p.id)}" role="button" tabindex="0" aria-label="${esc(p.name)}"><title>${esc(p.name)} · ${esc(p.stage)}</title></circle>`).join('') : '';
    return `<svg class="spain" viewBox="${vb}" role="img" aria-label="Mapa de clínicas por comunidad autónoma"><rect class="canbox" x="${bx1}" y="${by1}" width="${bx2 - bx1}" height="${by2 - by1}" rx="10"/>${regs.map(pathEl).join('')}${dot('Ceuta')}${dot('Melilla')}${badges}${pts}</svg>`;
  };
  P.regionStats = (list) => {
    const out = {};
    C.REGION_NAMES.forEach((r) => (out[r] = { n: 0, active: 0, seg: {}, stage: {} }));
    list.forEach((c) => { const s = out[c.region]; if (!s) return; s.n++; if (P.ACTIVE_STAGES.includes(c.stage)) s.active++; s.seg[c.segment] = (s.seg[c.segment] || 0) + 1; s.stage[c.stage] = (s.stage[c.stage] || 0) + 1; });
    return out;
  };

  P.views.mapa = () => {
    const m = P.app.map, list = filtered(), stats = P.regionStats(list);
    const noRegion = list.filter((c) => !c.region).length;
    let points = null, ptInfo = '';
    if (m.mode === 'points') {
      points = list.map((c) => { const xy = C.project(c.lat, c.lon); return xy ? { x: xy[0], y: xy[1], id: c.id, name: c.name, stage: c.stage, cls: P.ACTIVE_STAGES.includes(c.stage) ? 'ok' : STAGE_GROUPS.process.includes(c.stage) ? 'blue' : P.blocked(c) ? 'gray' : 'red' } : null; }).filter(Boolean);
      ptInfo = `<p class="small muted">${points.length} de ${list.length} clínicas tienen coordenadas válidas. Solo se dibujan esas; el resto se cuenta en la vista por comunidades.</p>`;
    }
    const seg = (k, opts, blank, map) => `<select data-mf="${k}" aria-label="${esc(blank)}"><option value="">${esc(blank)}</option>${opts.map((o) => `<option value="${esc(o)}" ${m[k] === o ? 'selected' : ''}>${esc(map ? map[o] : o)}</option>`).join('')}</select>`;
    const rs = m.sel ? stats[m.sel] : null;
    return `<div class="pagehead"><div><h1>Mapa</h1><div class="sub">${list.length} clínicas${noRegion ? ` · ${noRegion} sin comunidad asignada` : ''}</div></div><div class="seg">${[['regions', 'Comunidades'], ['points', 'Puntos']].map(([k, l]) => `<button class="${m.mode === k ? 'on' : ''}" data-act="mapMode" data-m="${k}">${l}</button>`).join('')}</div></div>
      <div class="toolbar">${seg('segment', C.SEGMENTS, 'Todos los segmentos')}${seg('stage', ['prospect', 'process', 'active', ...C.ALL_STAGES], 'Todas las fases', { prospect: 'Grupo: captación', process: 'Grupo: alta en proceso', active: 'Grupo: activas', ...Object.fromEntries(C.ALL_STAGES.map((s) => [s, s])) })}</div>
      <div class="mapgrid"><div class="card" id="mapbox">${P.mapSVG(stats, { selected: m.sel, points })}${ptInfo}
        <div class="legend mt">${m.mode === 'points' ? '<span><i style="background:var(--red)"></i>Captación</span><span><i style="background:var(--blue)"></i>Alta en proceso</span><span><i style="background:var(--ok)"></i>Activa</span><span><i style="background:#8D8787"></i>No contactar / descartada</span>' : '<span>Menos</span><span><i style="background:#FFD3D3"></i></span><span><i style="background:#FF7F7F"></i></span><span><i style="background:#E02424"></i></span><span>Más clínicas</span>'}</div></div>
      <div class="card">${rs ? regionPanel(m.sel, rs, list) : `<h3>${icon('map')}Comunidades</h3><p class="small muted">Pulsa una comunidad para ver el desglose por segmento, fase, provincia y municipio.</p><div class="list">${C.REGION_NAMES.map((r) => `<button class="item click gsi" data-act="mapPick" data-r="${esc(r)}"><span class="grow">${esc(r)}</span><b>${stats[r].n}</b>${stats[r].active ? U.pill(stats[r].active + ' activas', 'green') : ''}</button>`).join('')}</div>`}</div></div>`;
  };
  function regionPanel(r, s, list) {
    const m = P.app.map;
    const inR = list.filter((c) => c.region === r);
    const provs = C.REGIONS[r].map((p) => ({ p, n: inR.filter((c) => c.province === p).length }));
    const munis = {}; inR.filter((c) => !m.prov || c.province === m.prov).forEach((c) => { const k = c.municipality || '(sin municipio)'; munis[k] = (munis[k] || 0) + 1; });
    const row = (l, n, cls = '') => `<div class="item"><span class="grow small">${l}</span><b class="${cls}">${n}</b></div>`;
    return `<div class="cardhead"><h3>${icon('map')}${esc(r)}</h3><button class="btn sm ghost" data-act="mapPick" data-r="" aria-label="Cerrar panel">${icon('x')}</button></div>
      <div class="kpis"><div class="kpi"><div class="v">${s.n}</div><div class="l">Clínicas</div></div><div class="kpi ok"><div class="v">${s.active}</div><div class="l">Activas</div></div></div>
      <h4>Por segmento</h4><div class="list">${C.SEGMENTS.map((x) => row(U.segPill(x), s.seg[x] || 0)).join('')}</div>
      <h4 class="mt">Por fase</h4><div class="list">${C.ALL_STAGES.filter((x) => s.stage[x]).map((x) => row(esc(x), s.stage[x])).join('') || '<p class="small muted">Sin clínicas.</p>'}</div>
      <h4 class="mt">Por provincia</h4><div class="list">${provs.map(({ p, n }) => `<button class="item click gsi ${m.prov === p ? 'focus' : ''}" data-act="mapProv" data-p="${esc(p)}"><span class="grow small">${esc(p)}</span><b>${n}</b></button>`).join('')}</div>
      <h4 class="mt">Municipios${m.prov ? ' de ' + esc(m.prov) : ''}</h4><div class="list">${Object.entries(munis).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, n]) => row(esc(k), n)).join('') || '<p class="small muted">Sin clínicas.</p>'}</div>
      <div class="gap mt"><button class="btn primary" data-act="mapToList" data-r="${esc(r)}">${icon('clinic')}Ver clínicas${m.prov ? ' de ' + esc(m.prov) : ''}</button></div>`;
  }
  P.after.mapa = () => {
    document.querySelectorAll('#mapbox [data-region]').forEach((el) => {
      const pick = () => { P.app.map.sel = el.dataset.region; P.app.map.prov = ''; P.rerender(); };
      el.addEventListener('click', pick);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
    document.querySelectorAll('[data-mf]').forEach((s) => (s.onchange = () => { P.app.map[s.dataset.mf] = s.value; P.rerender(); }));
  };
  A.mapMode = (el) => { P.app.map.mode = el.dataset.m; P.rerender(); };
  A.mapPick = (el) => { P.app.map.sel = el.dataset.r; P.app.map.prov = ''; P.rerender(); };
  A.mapProv = (el) => { P.app.map.prov = P.app.map.prov === el.dataset.p ? '' : el.dataset.p; P.rerender(); };
  A.mapToList = (el) => {
    const m = P.app.map;
    P.app.filters = { ...P.emptyFilters(), region: el.dataset.r, province: m.prov, segment: m.segment, stage: STAGE_GROUPS[m.stage] ? '' : m.stage };
    P.app._lastRegion = undefined; location.hash = '#/clinicas';
  };
})();
