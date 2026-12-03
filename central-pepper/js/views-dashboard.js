/* Central Pepper 2.0 — Dashboard ejecutivo, Proyecciones, Productividad. */
(function () {
  const P = (window.P = window.P || {});
  const { esc, fmtDate, eur, eurShort } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});

  /* ── Componentes comunes ── */
  const delta = (cur, prev, isPercent) => {
    if (!prev && !cur) return '';
    const pct = prev ? Math.round(((cur - prev) / prev) * 100) : (cur ? 100 : 0);
    const color = pct >= 0 ? 'var(--ok)' : 'var(--bad)';
    const sign = pct >= 0 ? '+' : '';
    return `<span class="delta" style="color:${color}">${sign}${pct}%${isPercent ? '' : ''} vs anterior</span>`;
  };
  const kpi2 = (val, label, sub, cls='') => `<div class="kpi2 ${cls}"><div class="kv">${esc(val)}</div><div class="kl">${esc(label)}</div>${sub ? `<div class="ks">${sub}</div>` : ''}</div>`;
  const prog = (pct, color='var(--red)') => `<div class="progbar"><i style="width:${Math.min(100,pct).toFixed(1)}%;background:${color}"></i></div>`;
  const chart = (id, h=220) => `<div class="chartbox" style="height:${h}px"><canvas id="${id}" aria-label="Gráfico"></canvas></div>`;

  /* ── DASHBOARD EJECUTIVO ── */
  P.views.hoy = () => {
    const t = P.today(), m = P.dashMetrics(t), g = P.goal(), pr = P.profile();
    const pct = g.amount_month ? Math.min(100, m.month.amount / g.amount_month * 100) : 0;
    const h = new Date().getHours();
    const hi = h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
    const fmtM = t.slice(0,7);
    const prevM = P.addMonths(t, -1).slice(0,7);

    // Calls needed today
    const callsDone = m.callsToday, callsNeeded = g.calls_day || 10;
    const callPct = Math.min(100, callsDone / callsNeeded * 100);

    return `
    <div class="dash-hero">
      <div>
        <div class="eyebrow">${new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})}</div>
        <h1>${hi}, ${esc(pr.name.split(' ')[0])}</h1>
        <div class="dash-hero-sub">${eur(m.month.amount)} financiados este mes · objetivo ${esc(g.amount_month ? eur(g.amount_month) : 'sin definir')}</div>
      </div>
      <div class="dash-hero-ring">
        <svg viewBox="0 0 80 80" class="ring-svg"><circle cx="40" cy="40" r="34" stroke="rgba(255,255,255,.15)" stroke-width="6" fill="none"/><circle cx="40" cy="40" r="34" stroke="#FF3333" stroke-width="6" fill="none" stroke-dasharray="${2*Math.PI*34}" stroke-dashoffset="${2*Math.PI*34*(1-pct/100)}" stroke-linecap="round" transform="rotate(-90 40 40)" class="ring-prog"/></svg>
        <div class="ring-txt"><b>${pct.toFixed(0)}%</b><small>Objetivo</small></div>
      </div>
    </div>

    <div class="kpis k4">
      ${kpi2(eur(m.month.amount), 'Financiado este mes', delta(m.month.amount, m.prevM.amount), m.month.amount > 0 ? 'ok' : '')}
      ${kpi2(String(m.month.counted), 'Operaciones este mes', delta(m.month.counted, m.prevM.counted))}
      ${kpi2(String(m.activationsMonth), 'Altas este mes', m.activationsMonth > 0 ? U.pill('+'+m.activationsMonth,'green') : '', m.activationsMonth > 0 ? 'ok' : '')}
      ${kpi2(String(m.clinicsActive), 'Clínicas activas', U.pill(m.clinicsHighPrio+' prioritarias','red'))}
    </div>

    <div class="card mb"><div class="cardhead"><h3>${icon('target')}Objetivo mensual — ${fmtM}</h3><button class="btn sm" data-act="editGoal">${icon('edit')}Editar</button></div>
      <div class="dash-goal-row">
        <div class="grow">
          <div class="dash-goal-nums"><span class="dash-cur">${eur(m.month.amount)}</span><span class="dash-sep">/</span><span class="dash-tot">${g.amount_month ? eur(g.amount_month) : '—'}</span></div>
          ${prog(pct)}
          <div class="gap" style="margin-top:6px"><span class="small muted">${pct.toFixed(1)}% completado</span>${m.projected > 0 ? `<span class="small muted">Proyección cierre: <b>${eur(m.projected)}</b></span>` : ''}</div>
        </div>
      </div>
      <div class="kpis" style="margin-top:12px">
        ${kpi2(String(m.month.counted)+' / '+(g.ops_month||'—'), 'Operaciones', '')}
        ${kpi2(String(m.activationsMonth)+' / '+(g.activations_month||'—'), 'Altas nuevas', '')}
        ${kpi2(eur(m.month.avg||0), 'Ticket medio', '')}
        ${kpi2(eur(m.dailyAvg||0)+'/día', 'Media diaria', '')}
      </div>
    </div>

    <div class="grid g2">
      <div class="card"><div class="cardhead"><h3>${icon('phone')}Actividad de hoy</h3><a class="btn sm" href="#/actividad">Ver todo</a></div>
        <div class="dash-calls">
          <div class="dash-call-num">${callsDone} <span>/ ${callsNeeded}</span></div>
          <div class="small muted">llamadas hoy</div>
          ${prog(callPct,'var(--blue)')}
          <div class="gap mt"><span class="small">${m.contactsToday} contactos efectivos</span></div>
        </div>
        ${D().clinics.filter(P.QUICK.llamar_hoy.f).slice(0,4).map(c=>`<div class="item click" data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0"><div class="grow"><b class="ellipsis small">${esc(c.name)}</b><small>${esc(P.loc(c))}</small></div><button class="btn sm primary" data-act="call" data-id="${esc(c.id)}" ${P.core.phoneOf(c)?'':'disabled'}>${icon('phone')}</button></div>`).join('') || '<p class="muted small">Sin llamadas para hoy.</p>'}
        ${S().canWrite() ? `<a class="btn sm mt" href="#/clinicas?quick=llamar_hoy">${icon('clinic')}Ver todas (${D().clinics.filter(P.QUICK.llamar_hoy.f).length})</a>` : ''}
      </div>

      <div class="card"><div class="cardhead"><h3>${icon('bolt')}Radar de oportunidades</h3></div>
        <div class="list">
          ${[
            [P.QUICK.convenios.l, D().clinics.filter(P.QUICK.convenios.f).length, '#/clinicas?quick=convenios', 'red'],
            [P.QUICK.atascadas.l, D().clinics.filter(P.QUICK.atascadas.f).length, '#/clinicas?quick=atascadas', 'warn'],
            [P.QUICK.sin_ops_30.l, D().clinics.filter(P.QUICK.sin_ops_30.f).length, '#/clinicas?quick=sin_ops_30', 'warn'],
            [P.QUICK.requisitos.l, D().clinics.filter(P.QUICK.requisitos.f).length, '#/clinicas?quick=requisitos', ''],
            ['Sin teléfono', D().clinics.filter(c=>!P.blocked(c)&&!P.core.phoneOf(c)).length, '#/clinicas', ''],
          ].map(([l,n,to,cls])=>`<a class="item click" href="${to}"><div class="grow"><b class="small">${l}</b></div><span class="pill ${cls||'gray'}">${n}</span>${icon('chevr').replace('<svg','<svg style="width:14px;height:14px;color:var(--muted)"')}</a>`).join('')}
        </div>
      </div>
    </div>

    <div class="card mt"><div class="cardhead"><h3>${icon('chart')}Evolución mensual (12 meses)</h3><a class="btn sm" href="#/proyecciones">Proyecciones →</a></div>
      ${chart('dashChart', 200)}</div>

    <div class="grid g2 mt">
      <div class="card"><div class="cardhead"><h3>${icon('trend')}Semana actual vs anterior</h3></div>
        <div class="list">
          ${[['Importe financiado', eur(m.week.amount), eur(m.prevW.amount)],['Operaciones', m.week.counted, m.prevW.counted],].map(([l,c,p])=>`<div class="item"><span class="grow small">${l}</span><b class="small">${c}</b><span class="muted small" style="margin-left:8px">vs ${p}</span></div>`).join('')}
        </div>
      </div>
      <div class="card"><div class="cardhead"><h3>${icon('tasks')}Tareas urgentes</h3><a class="btn sm" href="#/tareas">Ver todas</a></div>
        ${D().tasks.filter(t=>!t.done&&t.due&&t.due<=P.today()).slice(0,4).map(P.taskRow).join('') || '<p class="muted small">Todo al día.</p>'}
      </div>
    </div>`;
  };

  P.after.hoy = () => {
    const cv = document.getElementById('dashChart'); if (!cv || !window.Chart) return;
    const h = P.monthlyHistory(12);
    P.charts.push(new Chart(cv, { type:'bar', data:{ labels:h.labels, datasets:[{ label:'Importe (€)', data:h.amount, backgroundColor:'#FF3333', yAxisID:'y', borderRadius:4 },{ label:'Operaciones', data:h.ops, type:'line', borderColor:'#4FC3F7', backgroundColor:'rgba(79,195,247,.15)', fill:true, yAxisID:'y1', tension:.4, pointRadius:3 }] }, options:{ responsive:true, maintainAspectRatio:false, animation:false, interaction:{mode:'index'}, plugins:{legend:{position:'bottom',labels:{boxWidth:12,font:{size:11}}}}, scales:{ y:{beginAtZero:true,position:'left',ticks:{callback:v=>v>=1000?Math.round(v/1000)+'k€':v+'€',font:{size:11}}}, y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false},ticks:{precision:0,font:{size:11}}} } } }));
  };

  A.editGoal = () => {
    const g = P.goal();
    const F = [{k:'amount_month',l:'Objetivo de importe mensual (€)',t:'number',min:0},{k:'ops_month',l:'Objetivo de operaciones al mes',t:'number',min:0},{k:'activations_month',l:'Objetivo de altas al mes',t:'number',min:0},{k:'calls_day',l:'Llamadas diarias objetivo',t:'number',min:0}];
    const m = U.overlay(`<h2>${icon('target')}Editar objetivo mensual</h2><p class="muted small">Mes ${P.today().slice(0,7)}</p><form class="fgrid">${F.map(f=>U.fieldHTML(f,g[f.k])).join('')}<div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
    const f=m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick=m.close;
    f.onsubmit=async(e)=>{e.preventDefault();const v=U.readForm(f,F);await P.saveGoal(v);m.close();toast('Objetivo guardado.');P.refresh();};
  };

  /* ── PROYECCIONES ── */
  P.views.proyecciones = () => {
    const t = P.today(), pr = P.projections(t);
    const g = P.goal();
    const diff = (v) => v - pr.monthSoFar;
    const color = (v) => v >= (g.amount_month||Infinity) ? 'var(--ok)' : v >= pr.monthSoFar * 1.1 ? 'var(--warn)' : 'var(--red)';

    return `<div class="pagehead"><div><h1>Proyecciones</h1><div class="sub">${P.today().slice(0,7)} · día ${pr.daysElapsed} de ${pr.daysElapsed+pr.daysLeft}</div></div><a class="btn" href="#/hoy">${icon('home')}Hoy</a></div>

    <div class="card mb"><h3>${icon('trend')}Escenarios de cierre del mes</h3>
      <div class="kpis k4" style="margin-bottom:0">
        ${kpi2(eur(pr.conservative),'Conservador','Media 90 días ×0.85','warn')}
        ${kpi2(eur(pr.realistic),'Realista','Media 30 días')}
        ${kpi2(eur(pr.closeMonth),'Tendencia actual','Ritmo de este mes','ok')}
        ${kpi2(eur(pr.optimistic),'Optimista','Media 7 días ×1.15','ok')}
      </div>
      ${g.amount_month ? `<div class="dash-goal-row mt"><div class="grow"><div class="gap between small"><span>Acumulado: <b>${eur(pr.monthSoFar)}</b></span><span>Objetivo: <b>${eur(g.amount_month)}</b></span></div>${prog(pr.monthSoFar/g.amount_month*100)}</div></div>` : ''}
    </div>

    <div class="grid g2">
      <div class="card"><h3>${icon('calendar')}Proyección 30 / 60 / 90 días</h3><div class="list">
        ${[['30 días',pr.p30],['60 días',pr.p60],['90 días',pr.p90]].map(([l,v])=>`<div class="item"><span class="grow">${l}</span><b style="color:${color(v)}">${eur(v)}</b></div>`).join('')}
        <div class="item"><span class="grow">Media diaria necesaria para objetivo</span><b style="color:${pr.neededDaily>pr.dailyAvg30*1.5?'var(--bad)':'var(--ok)'}">${eur(pr.neededDaily)}</b></div>
        <div class="item"><span class="grow">Clínicas activas (fuente de operaciones)</span><b>${pr.potential}</b></div>
      </div></div>

      <div class="card"><h3>${icon('bolt')}Media diaria</h3>
        <div class="list">
          ${[['7 días',pr.dailyAvg7],['30 días',pr.dailyAvg30],['90 días',pr.dailyAvg90],['Este mes',pr.dailyCurrent]].map(([l,v])=>`<div class="item"><span class="grow">${l}</span><b>${eur(v)}</b></div>`).join('')}
        </div>
      </div>
    </div>

    <div class="card mt"><h3>${icon('chart')}Simulador de escenarios</h3>
      <div class="fgrid" id="sim-form">
        <div class="fld"><label for="sim-new">Nuevas altas previstas</label><input type="number" id="sim-new" min="0" value="0" placeholder="0"></div>
        <div class="fld"><label for="sim-avg">Ticket medio por alta (€)</label><input type="number" id="sim-avg" min="0" value="${Math.round(pr.dailyAvg30*30/(Math.max(1,D().clinics.filter(c=>P.ACTIVE_STAGES.includes(c.stage)).length)))}" placeholder="${eur(pr.dailyAvg30)}"></div>
        <div class="fld"><label for="sim-ops">Ops adicionales esperadas</label><input type="number" id="sim-ops" min="0" value="0" placeholder="0"></div>
      </div>
      <div id="sim-result" class="notice mt" style="display:none"></div>
      <button class="btn primary mt" data-act="runSim">Calcular simulación</button>
      <p class="xs muted mt">La simulación no modifica los datos reales. Es solo orientativa.</p>
    </div>`;
  };

  A.runSim = () => {
    const pr = P.projections(P.today()), g = P.goal();
    const newAltas = +(document.getElementById('sim-new').value)||0;
    const avgTicket = +(document.getElementById('sim-avg').value)||0;
    const addOps = +(document.getElementById('sim-ops').value)||0;
    const addAmount = newAltas * avgTicket + addOps * avgTicket;
    const simProjection = pr.realistic + addAmount;
    const simVsGoal = g.amount_month ? (simProjection / g.amount_month * 100).toFixed(1) : null;
    const box = document.getElementById('sim-result');
    box.style.display = '';
    box.className = 'notice ' + (simProjection >= (g.amount_month||Infinity) ? 'ok' : 'warn');
    box.innerHTML = `<b>Proyección con simulación: ${eur(simProjection)}</b><br>Mejora sobre escenario realista: <b>+${eur(addAmount)}</b>${simVsGoal ? `<br>Cumplimiento objetivo: <b>${simVsGoal}%</b>` : ''}`;
  };

  /* ── PRODUCTIVIDAD ── */
  P.app.prodF = { period: 'month' };
  const prodRange = (p) => {
    const t = P.today(), y=t.slice(0,4), mo=t.slice(0,7);
    if (p==='day') return [t,t];
    if (p==='week') { const ws=P.startOfWeek(t); return [ws, P.addDays(ws,6)]; }
    if (p==='month') return [mo+'-01', mo+'-31'];
    if (p==='year') return [y+'-01-01', y+'-12-31'];
    return [t,t];
  };
  P.views.actividad = () => {
    const pf = P.app.prodF, [from, to] = prodRange(pf.period);
    const pr = P.productivity(from, to);
    const h  = P.monthlyHistory(12);
    const labels = [{k:'day',l:'Hoy'},{k:'week',l:'Semana'},{k:'month',l:'Mes'},{k:'year',l:'Año'}];
    const rows = [
      ['Llamadas realizadas', pr.calls, 'phone'],
      ['Contactos efectivos', pr.contacts, 'check'],
      ['Correos (borradores abiertos)', pr.emails, 'mail'],
      ['WhatsApp (intentos)', pr.whatsapps, 'whatsapp'],
      ['Visitas y reuniones', pr.visits, 'map'],
      ['Altas nuevas conseguidas', pr.activations, 'clinic'],
      ['Primeras operaciones', pr.firstOps, 'euro'],
      ['Operaciones totales', pr.opsCount, 'euro'],
      ['Importe financiado', eur(pr.opsAmount), 'trend'],
      ['Conversión llamada → interesado', pr.callConv.toFixed(1)+'%', 'target'],
    ];
    return `<div class="pagehead"><div><h1>Productividad</h1><div class="sub">Tu actividad comercial real</div></div>
      <button class="btn" data-act="exportProdCSV">${icon('download')}CSV</button></div>
      <div class="seg mb">${labels.map(l=>`<button class="${pf.period===l.k?'on':''}" data-act="setProdPeriod" data-p="${l.k}">${l.l}</button>`).join('')}</div>
      <div class="kpis k4">
        ${kpi2(String(pr.calls), 'Llamadas', pr.contacts+' contactos efectivos', pr.calls>0?'ok':'')}
        ${kpi2(String(pr.activations), 'Altas nuevas', '', pr.activations>0?'ok':'')}
        ${kpi2(String(pr.opsCount), 'Operaciones', eur(pr.opsAmount), pr.opsCount>0?'ok':'')}
        ${kpi2(pr.callConv.toFixed(1)+'%', 'Conversión', 'llamada → interesado')}
      </div>
      <div class="card"><h3>${icon('chart')}Desglose de actividad</h3>
        <div class="tablewrap"><table class="t"><thead><tr><th>Indicador</th><th class="num">Valor</th></tr></thead><tbody>
          ${rows.map(([l,v,ic])=>`<tr><td>${icon(ic).replace('<svg','<svg style="width:16px;height:16px;vertical-align:-3px;margin-right:6px;color:var(--red)"')}${l}</td><td class="num"><b>${v}</b></td></tr>`).join('')}
        </tbody></table></div>
      </div>
      <div class="card mt"><h3>${icon('trend')}Histórico de llamadas y altas (12 meses)</h3>${chart('prodChart',200)}</div>`;
  };
  P.after.actividad = () => {
    const cv=document.getElementById('prodChart'); if(!cv||!window.Chart) return;
    const h=P.monthlyHistory(12);
    P.charts.push(new Chart(cv,{type:'bar',data:{labels:h.labels,datasets:[{label:'Llamadas',data:h.calls,backgroundColor:'rgba(79,195,247,.7)',borderRadius:3,yAxisID:'y'},{label:'Altas',data:h.activations,backgroundColor:'rgba(255,51,51,.7)',borderRadius:3,yAxisID:'y1'}]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{position:'bottom',labels:{boxWidth:12,font:{size:11}}}},scales:{y:{beginAtZero:true,position:'left',title:{display:true,text:'Llamadas'}},y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false},title:{display:true,text:'Altas'}}}}}));
  };
  A.setProdPeriod = (el) => { P.app.prodF.period = el.dataset.p; P.rerender(); };
  A.exportProdCSV = () => {
    const [from,to] = prodRange(P.app.prodF.period);
    const pr = P.productivity(from, to);
    const rows = [['Indicador','Valor'],['Llamadas',pr.calls],['Contactos efectivos',pr.contacts],['Correos',pr.emails],['WhatsApp',pr.whatsapps],['Visitas',pr.visits],['Altas nuevas',pr.activations],['Primeras operaciones',pr.firstOps],['Operaciones',pr.opsCount],['Importe financiado',pr.opsAmount],['Conversión (%)',pr.callConv.toFixed(1)]];
    P.download(`productividad-${from}_${to}.csv`, P.toCSV(rows[0].map((l,i)=>({label:l,get:r=>r[i]})),rows.slice(1)),'text/csv');
  };
})();
