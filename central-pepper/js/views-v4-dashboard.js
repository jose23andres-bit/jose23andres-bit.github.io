/* CENTRAL PEPPER 4.0 — Dashboard ejecutivo national business development. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc, fmtDate, eur } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});

  /* Métricas del pipeline comercial */
  P.pipelineMetrics = (from, to) => {
    const all = D().clinics;
    const inRange = (c) => {
      const d = C.toLocalDate(c.created_at);
      return (!from || d >= from) && (!to || d <= (to || '9999'));
    };
    const hist = D().history.filter(h => !from || (h.at >= from && h.at <= (to || '9999') + 'T23:59'));
    return {
      identified:  all.length,
      pending:     all.filter(c => ['Identificado','Pendiente de contacto'].includes(c.stage)).length,
      contacted:   all.filter(c => ['Primer contacto realizado','Contacto efectivo','Contactada'].includes(c.stage)).length,
      interested:  all.filter(c => ['Interesado','Presentación realizada','Reunión concertada','Propuesta comercial','Negociación','Interesada','Cumple requisitos'].includes(c.stage)).length,
      inProcess:   all.filter(c => ['Documentación pendiente','Alta en proceso','Formulario enviado','Afiliación en curso'].includes(c.stage)).length,
      registered:  all.filter(c => ['Colaborador registrado','Alta activa'].includes(c.stage)).length,
      activated:   all.filter(c => ['Colaborador activado','Activa recurrente'].includes(c.stage)).length,
      firstOp:     all.filter(c => c.stage === 'Primera operación').length,
      recurring:   all.filter(c => c.stage === 'Colaborador recurrente').length,
      discarded:   all.filter(c => c.stage === 'Descartado' || c.stage === 'Descartada').length,
      total: all.length,
      /* Actividad real de comunicación */
      calls:       D().activities.filter(a => a.type === 'Llamada' && (!from || C.toLocalDate(a.at) >= from)).length,
      contacts:    D().activities.filter(a => a.type === 'Llamada' && a.outcome && !['No contestó','Teléfono incorrecto'].includes(a.outcome) && (!from || C.toLocalDate(a.at) >= from)).length,
      meetings:    D().activities.filter(a => a.type === 'Reunión' && (!from || C.toLocalDate(a.at) >= from)).length,
      conversions: hist.filter(h => h.kind === 'fase' && ['Colaborador activado','Alta activa','Activa recurrente'].includes(h.to)).length,
      conversion_rate: all.length > 0 ? (all.filter(c => P.ACTIVE_STAGES.includes(c.stage)).length / all.length * 100) : 0,
    };
  };

  /* Distribución por sector */
  P.sectorDist = () => {
    const m = {}; D().clinics.forEach(c => { const s = c.sector || 'Otros'; m[s] = (m[s]||0)+1; });
    return Object.entries(m).sort((a,b) => b[1]-a[1]);
  };

  /* Distribución geográfica */
  P.geoDist = (by = 'region') => {
    const m = {}; D().clinics.forEach(c => { const k = c[by] || 'Sin clasificar'; m[k] = (m[k]||0)+1; });
    return Object.entries(m).sort((a,b) => b[1]-a[1]);
  };

  /* ── HOY v4 — Dashboard ejecutivo ── */
  P.views.hoy = () => {
    const t = P.today(), pr = P.profile();
    const m = P.pipelineMetrics();
    const h = new Date().getHours();
    const hi = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
    const callToday = D().clinics.filter(P.QUICK.llamar_hoy.f).length;
    const overdue   = D().tasks.filter(t => !t.done && t.due && t.due < P.today()).length;
    const noContact = D().clinics.filter(P.QUICK.sin_contactar ? P.QUICK.sin_contactar.f : c=>c.stage==='Identificado').length;

    return `<div class="dash-hero">
      <div>
        <div class="eyebrow">${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</div>
        <h1>${hi}, ${esc(pr.name.split(' ')[0])}</h1>
        <div class="dash-hero-sub">Central Pepper · National Business Development</div>
      </div>
      <div class="dash-hero-ring">
        <svg viewBox="0 0 80 80" class="ring-svg"><circle cx="40" cy="40" r="34" stroke="rgba(255,255,255,.15)" stroke-width="6" fill="none"/><circle cx="40" cy="40" r="34" stroke="#FF3333" stroke-width="6" fill="none" stroke-dasharray="${2*Math.PI*34}" stroke-dashoffset="${2*Math.PI*34*(1-Math.min(100,m.conversion_rate)/100)}" stroke-linecap="round" transform="rotate(-90 40 40)" class="ring-prog"/></svg>
        <div class="ring-txt"><b>${m.conversion_rate.toFixed(0)}%</b><small>Conversión</small></div>
      </div>
    </div>

    <!-- KPIs principales -->
    <div class="kpis k4" style="margin-bottom:14px">
      ${kpi4(m.identified, 'Empresas identificadas', '#/clinicas', '')}
      ${kpi4(m.pending + m.contacted, 'Contactos abiertos', '#/clinicas?quick=sin_contactar', '')}
      ${kpi4(m.interested, 'En negociación', '#/embudo', 'warn')}
      ${kpi4(m.activated + m.recurring + m.firstOp, 'Colaboradores activos', '#/embudo', 'ok')}
    </div>

    <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
      ${kpiSm('Pendientes de contactar', m.pending)}
      ${kpiSm('Interesados', m.interested)}
      ${kpiSm('Altas en proceso', m.inProcess)}
      ${kpiSm('Descartados', m.discarded)}
    </div>
    <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px">
      ${kpiSm('Llamadas realizadas', m.calls)}
      ${kpiSm('Contactos efectivos', m.contacts)}
      ${kpiSm('Reuniones', m.meetings)}
      ${kpiSm('Altas conseguidas', m.registered + m.activated + m.firstOp + m.recurring)}
    </div>

    <div class="grid g2">
      <div class="card"><div class="cardhead"><h3>${icon('phone')}Llamar hoy</h3><a class="btn sm" href="#/clinicas?quick=llamar_hoy">Ver todas (${callToday})</a></div>
        ${D().clinics.filter(P.QUICK.llamar_hoy.f).slice(0,5).map(c=>`<div class="item"><div class="grow click" data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0"><b class="ellipsis small">${esc(c.name)}</b><small>${esc(c.sector||'')} · ${esc(c.municipality||c.province||'')} · ${esc(c.stage)}</small></div><button class="btn sm primary" data-act="call" data-id="${esc(c.id)}" ${C.phoneOf(c)?'':'disabled'}>${icon('phone')}</button></div>`).join('') || '<p class="muted small">Sin llamadas para hoy.</p>'}
      </div>
      <div class="card"><div class="cardhead"><h3>${icon('bolt')}Radar de oportunidades</h3></div>
        <div class="list">
          ${[[`Sin contactar (${noContact})`, '#/clinicas?quick=sin_contactar', 'red'],
             [`En negociación (${m.interested})`, '#/embudo', 'warn'],
             [`Alta atascada 7+ días (${D().clinics.filter(P.QUICK.atascadas.f).length})`, '#/clinicas?quick=atascadas', 'warn'],
             [`Tareas atrasadas (${overdue})`, '#/tareas', overdue?'red':''],
             [`Empresas nuevas (${D().clinics.filter(P.QUICK.nuevas.f).length})`, '#/clinicas?quick=nuevas', ''],
          ].map(([l,to,cls])=>`<a class="item click" href="${to}"><span class="grow small">${l}</span>${icon('chevr').replace('<svg','<svg style="width:14px;height:14px;color:var(--muted)"')}</a>`).join('')}
        </div>
      </div>
    </div>

    <div class="grid g2 mt">
      <div class="card"><div class="cardhead"><h3>${icon('chart')}Por sector</h3><a class="btn sm" href="#/mapa">Mapa →</a></div>
        <div class="funnelbar">${P.sectorDist().slice(0,8).map(([s,n])=>{const max=Math.max(1,...P.sectorDist().map(x=>x[1]));return `<button class="fb" data-act="filterBySector" data-s="${esc(s)}"><span class="small">${C.SECTOR_ICON[s]||''} ${esc(s)}</span><span class="bar"><i style="width:${(n/max)*100}%;background:${C.SECTOR_COLOR[s]||'var(--red)'}"></i></span><span class="n">${n}</span></button>`}).join('')}</div>
      </div>
      <div class="card"><div class="cardhead"><h3>${icon('map')}Por comunidad (top 5)</h3><a class="btn sm" href="#/mapa">Ver mapa →</a></div>
        <div class="list">${P.geoDist('region').slice(0,5).map(([r,n])=>`<div class="item"><span class="grow small">${esc(r||'Sin clasificar')}</span><b>${n}</b></div>`).join('')}</div>
      </div>
    </div>

    <div class="card mt"><div class="cardhead"><h3>${icon('funnel')}Pipeline comercial</h3><a class="btn sm" href="#/embudo">Kanban →</a></div>
      ${miniPipeline(m)}</div>`;
  };

  P.after.hoy = () => {
    document.querySelectorAll('.fb[data-s]').forEach(b => (b.onclick = () => { P.app.filters = { ...P.emptyFilters(), sector: b.dataset.s }; location.hash = '#/clinicas'; }));
  };
  A.filterBySector = (el) => { P.app.filters = { ...P.emptyFilters(), sector: el.dataset.s }; location.hash = '#/clinicas'; };

  function kpi4(val, label, to, cls) {
    return `<a class="kpi2 ${cls}" href="${to}" style="text-decoration:none"><div class="kv">${val}</div><div class="kl">${label}</div></a>`;
  }
  function kpiSm(label, val) {
    return `<div class="kpi" style="padding:10px 12px"><div class="v" style="font-size:22px">${val}</div><div class="l">${label}</div></div>`;
  }
  function miniPipeline(m) {
    const stages = [
      ['Identificados', m.identified, 'var(--muted)'],
      ['Contactados', m.contacted, 'var(--blue)'],
      ['Interesados', m.interested, '#FFD54F'],
      ['En proceso de alta', m.inProcess, '#FF9800'],
      ['Colaboradores activos', m.activated+m.firstOp+m.recurring, 'var(--ok)'],
    ];
    const max = Math.max(1, ...stages.map(s => s[1]));
    return `<div class="funnelbar">${stages.map(([l,n,c])=>`<div class="fb"><span class="small">${l}</span><span class="bar"><i style="width:${(n/max)*100}%;background:${c}"></i></span><span class="n">${n}</span></div>`).join('')}</div>`;
  }

  /* ── EMBUDO v4 — Kanban 16 etapas ── */
  P.views.embudo = () => {
    const all = D().clinics;
    const groups = Object.entries(C.STAGE_GROUP);
    return `<div class="pagehead"><div><h1>Pipeline comercial</h1><div class="sub">${all.length} empresas · ${all.filter(c=>P.ACTIVE_STAGES.includes(c.stage)).length} colaboradores activos</div></div>
      <div class="gap">${S().canWrite()?`<button class="btn primary" data-act="newClinic">${icon('plus')}Añadir empresa</button>`:''}
        <div class="seg">${[['kanban','Kanban'],['funnel','Embudo'],['table','Tabla']].map(([k,l])=>`<button class="${(P.app._embView||'kanban')===k?'on':''}" data-act="setEmbView" data-v="${k}">${l}</button>`).join('')}</div></div></div>
      ${(P.app._embView||'kanban') === 'funnel' ? funnelView(all, groups) : (P.app._embView === 'table' ? tableView(all) : kanbanView(all, groups))}`;
  };

  function kanbanView(all, groups) {
    return `<p class="muted small mb">Arrastra para mover. En móvil usa el botón «Mover» en la tarjeta.</p>
    ${groups.map(([gk, stages]) => `
      <div class="kboard-group">
        <div class="kboard-glabel">${{captacion:'🎯 Captación',negociacion:'💬 Negociación',alta:'📋 Alta',activo:'✅ Activo',descartado:'❌ Descartado'}[gk]}</div>
        <div class="kanban" id="kboard-${gk}">
          ${stages.map(st => { const items = all.filter(c => c.stage === st); return `<div class="kcol" data-stage="${esc(st)}" style="min-width:200px"><h4><span class="small">${esc(st)}</span><span class="pill gray">${items.length}</span></h4>${items.slice(0,30).map(c => kCard(c)).join('')}${items.length>30?`<small class="muted">+${items.length-30} más</small>`:''}</div>`}).join('')}
        </div>
      </div>`).join('')}`;
  }

  function funnelView(all, groups) {
    const max = Math.max(1, all.length);
    return `<div class="card"><div class="funnelbar">${C.STAGES.map(st=>{const n=all.filter(c=>c.stage===st).length;return `<button class="fb" data-act="filterByStage" data-st="${esc(st)}"><span>${esc(st)}</span><span class="bar"><i style="width:${(n/max)*100}%"></i></span><span class="n">${n}</span></button>`}).join('')}</div></div>`;
  }

  function tableView(all) {
    const list = P.filterClinics(all, P.app.filters || P.emptyFilters()).slice(0,500);
    return `<div class="tablewrap"><table class="t"><thead><tr><th>Empresa</th><th>Sector</th><th>Fase</th><th>Ubicación</th><th>Teléfono</th><th>Responsable</th><th>Próxima acción</th></tr></thead><tbody>${list.map(c=>`<tr class="click" data-act="openClinic" data-id="${esc(c.id)}"><td><b>${esc(c.name)}</b></td><td>${C.SECTOR_ICON[c.sector]||''} ${esc(c.sector)}</td><td>${U.stagePill(c.stage)}</td><td>${esc(c.municipality||'')} ${esc(c.province?'· '+c.province:'')}</td><td>${esc(C.phoneOf(c))}</td><td>${esc(c.owner||'')}</td><td class="${c.next_action_date&&c.next_action_date<P.today()?'late':''}">${c.next_action_date?fmtDate(c.next_action_date)+' · ':''} ${esc(c.next_action||'')}</td></tr>`).join('')}</tbody></table></div>`;
  }

  function kCard(c) {
    const sc = P.score(c);
    return `<div class="kcard" draggable="${S().canWrite()}" data-id="${esc(c.id)}"><div data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0" style="cursor:pointer"><b class="ellipsis small">${esc(c.name)}</b><div class="small muted">${C.SECTOR_ICON[c.sector]||''} ${esc(c.sector||'')} · ${esc(c.municipality||c.province||'')}</div></div><div class="gap" style="margin-top:5px">${U.prioPill(c.priority)}<span class="pill gray">${sc.score}</span>${S().canWrite()?`<button class="btn sm ghost" data-act="stageDialog" data-id="${esc(c.id)}">Mover</button>`:''}</div></div>`;
  }

  P.after.embudo = () => {
    document.querySelectorAll('[data-act=setEmbView]').forEach(b => { b.onclick = () => { P.app._embView = b.dataset.v; P.rerender(); }; });
    document.querySelectorAll('[data-act=filterByStage]').forEach(b => { b.onclick = () => { P.app.filters = { ...P.emptyFilters(), stage: b.dataset.st }; location.hash = '#/clinicas'; }; });
    P.bindKanban && P.bindKanban(document);
  };
  A.setEmbView = (el) => { P.app._embView = el.dataset.v; P.rerender(); };
  A.filterByStage = (el) => { P.app.filters = { ...P.emptyFilters(), stage: el.dataset.st }; location.hash = '#/clinicas'; };

  /* ── GRUPOS EMPRESARIALES ── */
  P.views.grupos = () => {
    const groups = D().groups.slice().sort((a,b) => (a.name||'').localeCompare(b.name||'','es'));
    return `<div class="pagehead"><div><h1>Grupos empresariales</h1><div class="sub">${groups.length} grupos · ${D().clinics.filter(c=>c.group_id).length} establecimientos asociados</div></div>
      ${S().canWrite()?`<button class="btn primary" data-act="newGroup">${icon('plus')}Nuevo grupo</button>`:''}
    </div>
    ${groups.length ? groups.map(groupCard).join('') : emptyGroups()}`;
  };

  function groupCard(g) {
    const members = D().clinics.filter(c => c.group_id === g.id);
    const active = members.filter(c => P.ACTIVE_STAGES.includes(c.stage)).length;
    return `<div class="card mb">
      <div class="cardhead">
        <div><h3>${esc(g.name)}</h3><div class="small muted">${esc(g.type||'')}${g.sector?' · '+esc(g.sector):''}${g.website?' · <a href="'+esc(g.website)+'" target="_blank" rel="noopener">Web</a>':''}</div></div>
        <div class="gap">${S().canWrite()?`<button class="btn sm" data-act="editGroup" data-id="${esc(g.id)}">${icon('edit')}</button>`:''}
          <button class="btn sm" data-act="openGroup" data-id="${esc(g.id)}">${icon('eye')}Abrir</button></div>
      </div>
      <div class="kpis" style="grid-template-columns:repeat(4,1fr);margin:10px 0">
        ${[['Establecimientos',members.length],['Activos',active],['En proceso',members.filter(c=>c.stage==='Alta en proceso'||c.stage==='Documentación pendiente').length],['Sin contactar',members.filter(c=>c.stage==='Identificado'||c.stage==='Pendiente de contacto').length]].map(([l,v])=>`<div class="kpi" style="padding:8px 10px"><div class="v" style="font-size:20px">${v}</div><div class="l">${l}</div></div>`).join('')}
      </div>
      ${g.notes?`<p class="small muted">${esc(g.notes)}</p>`:''}
      ${members.slice(0,3).map(c=>`<div class="item click" data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0"><span class="ico ${P.ACTIVE_STAGES.includes(c.stage)?'ok':'gray'}">${icon('clinic')}</span><div class="grow"><b class="small">${esc(c.name)}</b><small>${esc(c.municipality||'')} · ${U.stagePill(c.stage)}</small></div></div>`).join('')}
      ${members.length > 3?`<a class="btn sm mt" href="#/clinicas?group=${esc(g.id)}">Ver todos los ${members.length} establecimientos →</a>`:''}
    </div>`;
  }

  function emptyGroups() {
    return `<div class="card"><h3>Sin grupos empresariales</h3><p class="muted small">Los grupos te permiten gestionar cadenas, franquicias y grandes cuentas como una sola oportunidad. Cada establecimiento se vincula al grupo y aparece en la cartera individual.</p>${S().canWrite()?`<button class="btn primary" data-act="newGroup">${icon('plus')}Crear primer grupo</button>`:''}</div>`;
  }

  P.after.grupos = () => {};

  A.newGroup = () => {
    const F = [{k:'name',l:'Nombre del grupo',t:'text',req:true,full:true},{k:'legal_name',l:'Razón social',t:'text'},{k:'cif',l:'CIF',t:'text'},{k:'type',l:'Tipo',t:'select',o:C.BUSINESS_TYPES},{k:'sector',l:'Sector principal',t:'select',o:[''].concat(C.SECTORS)},{k:'website',l:'Web corporativa',t:'url'},{k:'phone',l:'Teléfono',t:'tel'},{k:'email',l:'Correo',t:'email'},{k:'decision_maker',l:'Decisor / CEO',t:'text'},{k:'decision_role',l:'Cargo',t:'text'},{k:'headquarters',l:'Sede central',t:'text'},{k:'num_locations',l:'Número de establecimientos',t:'number',min:0},{k:'notes',l:'Notas',t:'textarea',full:true}];
    const m = U.overlay(`<h2>Nuevo grupo empresarial</h2><form class="fgrid">${F.map(f=>U.fieldHTML(f,'')).join('')}<div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Crear grupo</button></div></form>`,{wide:true});
    const f=m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick=m.close;
    f.onsubmit=async(e)=>{e.preventDefault();const v=U.readForm(f,F.map(x=>({...x}))); if(!v.name) return toast('El nombre es obligatorio.',true); const g={id:P.uid('gr'),...v,created_at:new Date().toISOString(),updated_at:new Date().toISOString()}; await S().save('groups',g); m.close(); toast('Grupo creado.'); P.refresh(); P.openGroup(g.id);};
  };
  A.editGroup = (el) => {
    const g = S().find('groups', el.dataset.id); if (!g) return;
    const F = [{k:'name',l:'Nombre del grupo',t:'text',req:true,full:true},{k:'legal_name',l:'Razón social',t:'text'},{k:'cif',l:'CIF',t:'text'},{k:'type',l:'Tipo',t:'select',o:C.BUSINESS_TYPES},{k:'sector',l:'Sector principal',t:'select',o:[''].concat(C.SECTORS)},{k:'website',l:'Web corporativa',t:'url'},{k:'phone',l:'Teléfono',t:'tel'},{k:'email',l:'Correo',t:'email'},{k:'decision_maker',l:'Decisor / CEO',t:'text'},{k:'decision_role',l:'Cargo',t:'text'},{k:'headquarters',l:'Sede central',t:'text'},{k:'num_locations',l:'Número de establecimientos totales',t:'number',min:0},{k:'notes',l:'Notas',t:'textarea',full:true}];
    const m=U.overlay(`<h2>Editar grupo · ${esc(g.name)}</h2><form class="fgrid">${F.map(f=>U.fieldHTML(f,g[f.k])).join('')}<div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`,{wide:true});
    const f=m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick=m.close;
    f.onsubmit=async(e)=>{e.preventDefault();const v=U.readForm(f,F.map(x=>({...x}))); await S().save('groups',{...g,...v,updated_at:new Date().toISOString()}); m.close(); toast('Grupo actualizado.'); P.refresh();};
  };
  A.openGroup = (el) => { const id = typeof el==='string'?el:el.dataset.id; P.app.filters={...P.emptyFilters(),group_id:id}; location.hash='#/clinicas'; };
  P.openGroup = (id) => { P.app.filters={...P.emptyFilters(),group_id:id}; location.hash='#/clinicas'; };
  A.filterByStageLink = (el) => { P.app.filters = { ...P.emptyFilters(), stage: el.dataset.st }; location.hash = '#/clinicas'; };
})();
