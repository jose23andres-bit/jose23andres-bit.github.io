/* PEPPER INTELLIGENCE — Vistas: Centro de control, Asistente, Alertas, Informe diario. */
(function () {
  const P = (window.P = window.P || {});
  const { esc, fmtDate, fmtDateTime, eur } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});

  /* ── RUTA: inteligencia ─────────────────────────── */
  P.views.inteligencia = () => {
    const today = P.today();
    const unread = D().alerts.filter(a => !a.read);
    const reports = D().reports.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 10);
    const lastReport = reports[0];
    const m = P.dashMetrics(today);
    const pr = P.projections(today);
    const g = P.goal();

    return `<div class="pagehead">
      <div><h1>${icon('bolt')}Pepper Intelligence</h1><div class="sub">Alertas · Asistente · Informes · Automatizaciones</div></div>
      <div class="gap">${S().canWrite() ? `<button class="btn primary" data-act="runIntelligence">${icon('refresh')}Analizar ahora</button>` : ''}</div>
    </div>

    <!-- Asistente -->
    <div class="card mb intel-assist-card">
      <h3>${icon('search')}Asistente comercial</h3>
      <p class="small muted">Pregúntame sobre tus datos reales. No uso IA externa: solo tus datos de Pepper.</p>
      <div class="intel-ask-row">
        <input type="text" id="intel-q" placeholder="¿Cuánto llevo este mes? ¿A quién llamo mañana? ¿Cuánto necesito al día?" autocomplete="off" enterkeyhint="send">
        <button class="btn primary" data-act="askAssistant">${icon('search')}Preguntar</button>
      </div>
      <div class="intel-chips">
        ${['¿Cuánto llevo financiado este mes?','¿Cuánto necesito al día para mi objetivo?','¿Qué clínicas llevan más tiempo sin financiar?','¿Cuáles son mis cinco mejores oportunidades?','¿A quién debería llamar mañana?','¿Qué volumen puedo conseguir antes de finalizar el mes?'].map(q => `<button class="chip" data-act="quickAsk" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
      </div>
      <div id="intel-answer" class="intel-answer hidden"></div>
    </div>

    <!-- Alertas -->
    <div class="card mb">
      <div class="cardhead"><h3>${icon('alert')}Alertas activas (${unread.length})</h3>
        ${unread.length ? `<button class="btn sm" data-act="markAllAlertsRead">Marcar todas leídas</button>` : ''}</div>
      ${unread.length ? `<div class="list">${unread.slice(0, 10).map(alertRow).join('')}</div>${unread.length > 10 ? `<p class="small muted mt">${unread.length - 10} alertas más. Pulsa «Analizar» para regenerar.</p>` : ''}` : `<div class="notice ok">Sin alertas pendientes. ¡Todo bajo control!</div>`}
      <h4 class="mt">Leídas / archivadas</h4>
      <div class="list">${D().alerts.filter(a => a.read).slice(0, 5).map(a => `<div class="item" style="opacity:.55"><span class="ico gray">${icon(P.ALERT_TYPES[a.type]?.ic||'alert')}</span><div class="grow small"><b>${esc(a.msg.replace(/\*\*/g,'').slice(0,80))}</b><small>${fmtDateTime(a.created_at)}</small></div></div>`).join('') || '<p class="small muted">Sin historial.</p>'}
      </div>
    </div>

    <!-- Proyecciones inteligentes -->
    <div class="card mb">
      <div class="cardhead"><h3>${icon('trend')}Proyección inteligente</h3><a class="btn sm" href="#/proyecciones">Ver detalle →</a></div>
      <div class="kpis">
        <div class="kpi"><div class="v">${eur(pr.realistic)}</div><div class="l">Cierre realista</div></div>
        <div class="kpi ok"><div class="v">${eur(pr.optimistic)}</div><div class="l">Escenario optimista</div></div>
        <div class="kpi warn"><div class="v">${eur(pr.conservative)}</div><div class="l">Escenario conservador</div></div>
        <div class="kpi ${pr.neededDaily > pr.dailyAvg30 * 1.3 ? 'red' : ''}"><div class="v">${eur(pr.neededDaily)}/día</div><div class="l">Necesario para objetivo</div></div>
      </div>
      <p class="small muted mt">Basado en tus últimos 30 y 90 días de operaciones reales registradas en la plataforma.</p>
    </div>

    <!-- Informe diario -->
    <div class="card mb">
      <div class="cardhead"><h3>${icon('file')}Informe diario</h3>
        ${S().canWrite() ? `<button class="btn sm primary" data-act="generateReport">${icon('refresh')}Generar hoy</button>` : ''}</div>
      ${lastReport ? reportPreview(lastReport) : '<p class="small muted">No hay informes generados todavía. Pulsa «Generar hoy» para crear el primero.</p>'}
      ${reports.length > 1 ? `<div class="cardhead mt"><h4>Histórico de informes</h4></div><div class="list">${reports.slice(1).map(r => `<div class="item click" data-act="showReport" data-id="${esc(r.id)}" role="button" tabindex="0"><span class="ico gray">${icon('file')}</span><div class="grow"><b>${esc(r.date)}</b><small>Generado ${fmtDateTime(r.generated_at)} · ${eur(r.month?.amount||0)} · ${r.month?.ops||0} ops</small></div></div>`).join('')}</div>` : ''}
    </div>

    <!-- Centro de Automatizaciones -->
    <div class="card">
      <div class="cardhead"><h3>${icon('bolt')}Estado de automatizaciones</h3><a class="btn sm" href="#/automatizaciones">Panel completo →</a></div>
      ${autoStatus()}
    </div>`;
  };

  function alertRow(a) {
    const t = P.ALERT_TYPES[a.type] || { ic: 'alert', label: 'Alerta' };
    const lvlColor = { warn: 'warn', bad: 'red', ok: 'ok', info: 'blue' }[t.level] || '';
    return `<div class="item"><span class="ico ${lvlColor}">${icon(t.ic)}</span>
      <div class="grow"><b class="small">${esc(a.msg.replace(/\*\*/g,'').slice(0,100))}</b>
        <small>${fmtDateTime(a.created_at)} · ${U.pill(t.label, lvlColor)} ${a.priority ? U.prioPill(a.priority) : ''}</small></div>
      <div class="gap">${a.clinic_id ? `<button class="btn sm" data-act="openClinic" data-id="${esc(a.clinic_id)}">${icon('clinic')}</button>` : ''}
        ${S().canWrite() ? `<button class="btn sm primary" data-act="alertToTask" data-id="${esc(a.id)}">${icon('plus')}Tarea</button><button class="btn sm ghost" data-act="dismissAlert" data-id="${esc(a.id)}">${icon('x')}</button>` : ''}</div>
    </div>`;
  }

  function reportPreview(r) {
    const pct = r.goal?.amount ? (r.month?.amount / r.goal.amount * 100).toFixed(1) : null;
    return `<div class="report-preview">
      <div class="report-date">${esc(r.date)} <span class="small muted">· Generado ${fmtDateTime(r.generated_at)}</span></div>
      <div class="kpis" style="margin:10px 0">
        <div class="kpi"><div class="v">${eur(r.day?.amount||0)}</div><div class="l">Hoy</div></div>
        <div class="kpi ok"><div class="v">${eur(r.month?.amount||0)}</div><div class="l">Mes</div></div>
        ${pct ? `<div class="kpi ${+pct>=100?'ok':+pct>=80?'':'warn'}"><div class="v">${pct}%</div><div class="l">Objetivo</div></div>` : ''}
        <div class="kpi"><div class="v">${eur(r.projections?.realistic||0)}</div><div class="l">Proyección</div></div>
      </div>
      <div class="list">
        <div class="item"><span class="small grow">Llamadas hoy</span><b>${r.day?.calls||0}</b></div>
        <div class="item"><span class="small grow">Altas este mes</span><b>${r.month?.activations||0}</b></div>
        <div class="item"><span class="small grow">Tareas atrasadas</span><b class="${(r.tasks_overdue||0)>0?'late':''}">${r.tasks_overdue||0}</b></div>
        <div class="item"><span class="small grow">Alertas activas</span><b>${r.alerts||0}</b></div>
      </div>
      ${(r.priorities||[]).length ? `<h4 class="mt">Prioridades del día siguiente</h4><div class="list">${r.priorities.slice(0,5).map(p=>`<div class="item click" data-act="openClinic" data-id="${esc(p.id)}" role="button" tabindex="0"><div class="grow"><b class="small ellipsis">${esc(p.name)}</b><small>${esc(p.municipality||'')} · potencial ${p.score}/100</small></div></div>`).join('')}</div>` : ''}
      <div class="gap mt"><button class="btn sm" data-act="showReport" data-id="${esc(r.id)}">${icon('eye')}Ver completo</button><button class="btn sm" data-act="exportReportPDF" data-id="${esc(r.id)}">${icon('file')}PDF</button></div>
    </div>`;
  }

  function autoStatus() {
    const lr = P.lastRun('rules');
    const ld = D().runs.filter(r => r.kind === 'directory').sort((a,b)=>(b.started_at||'').localeCompare(a.started_at||''))[0];
    const alertRun = D().alerts.filter(a => a.auto && C.toLocalDate(a.created_at) === P.today()).length;
    const rows = [
      ['Reglas A-H (tareas internas)', lr ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', lr ? `Última: ${fmtDateTime(lr.started_at)} · ${lr.created||0} tareas` : 'Sin ejecución registrada'],
      ['Alertas de inteligencia', alertRun > 0 ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', alertRun > 0 ? `${alertRun} generadas hoy` : 'Pulsa «Analizar ahora»'],
      ['Directorio de clínicas (OSM)', ld ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', ld ? `Última: ${fmtDateTime(ld.started_at)} · ${ld.created||0} negocios` : 'Sin ejecución'],
      ['Informe diario automático', 'PENDIENTE DE ACTIVAR', 'Requiere configurar el disparador en pg_cron (ver docs)'],
      ['Resumen diario por correo', 'PENDIENTE DE ACTIVAR', 'Requiere integración con un servicio de envío (Resend, SendGrid, etc.)'],
      ['Notificaciones push', 'PENDIENTE DE ACTIVAR', 'Requiere registro VAPID; disponibles notificaciones en pantalla'],
    ];
    return `<div class="list">${rows.map(([l, st, d]) => `<div class="item"><span class="ico ${st==='ACTIVA'?'ok':''}">${icon('bolt')}</span><div class="grow"><b class="small">${l}</b><small class="muted">${d}</small></div>${U.statusPill(st)}</div>`).join('')}</div>`;
  }

  P.after.inteligencia = () => {
    const inp = document.getElementById('intel-q');
    if (inp) {
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') A.askAssistant(); });
    }
  };

  /* ── Acciones ── */
  A.runIntelligence = async () => {
    const btn = document.querySelector('[data-act=runIntelligence]'); if (btn) btn.disabled = true;
    try {
      const news = await P.runAlerts(); const rep = await P.saveDailyReport();
      toast(`Análisis completado: ${news.length} alerta${news.length!==1?'s':''} nueva${news.length!==1?'s':''}. Informe guardado.`);
      P.refresh();
    } catch (e) { toast(e.message, true); } finally { if (btn) btn.disabled = false; }
  };

  A.askAssistant = () => {
    const q = document.getElementById('intel-q')?.value?.trim();
    if (!q) return;
    const box = document.getElementById('intel-answer');
    if (!box) return;
    const r = P.assistant.ask(q);
    box.classList.remove('hidden');
    box.innerHTML = `<div class="intel-ans-text">${r.answer.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</div>${r.data?.clinics ? `<div class="gap" style="margin-top:8px">${r.data.clinics.slice(0,3).map(c=>`<button class="btn sm" data-act="openClinic" data-id="${esc(c.id)}">${icon('clinic')}${esc(c.name||c)}</button>`).join('')}</div>` : ''}`;
  };

  A.quickAsk = (el) => {
    const inp = document.getElementById('intel-q'); if (inp) inp.value = el.dataset.q;
    A.askAssistant();
  };

  A.alertToTask = async (el) => {
    const a = S().find('alerts', el.dataset.id);
    if (!a) return toast('Alerta no encontrada.', true);
    const task = await P.alertToTask(a);
    toast(`Tarea creada: «${task.title.slice(0,50)}». Visible en Tareas.`);
    P.refresh();
  };

  A.dismissAlert = async (el) => {
    const a = S().find('alerts', el.dataset.id);
    if (!a) return;
    await S().save('alerts', { ...a, read: true });
    P.refresh();
  };

  A.markAllAlertsRead = async () => {
    const unread = D().alerts.filter(a => !a.read);
    for (const a of unread) await S().save('alerts', { ...a, read: true });
    toast(`${unread.length} alertas marcadas como leídas.`); P.refresh();
  };

  A.generateReport = async () => {
    const r = await P.saveDailyReport();
    toast(`Informe del ${r.date} generado.`); P.refresh();
  };

  A.showReport = (el) => {
    const r = S().find('reports', el.dataset.id); if (!r) return;
    const m = U.overlay(`<h2>${icon('file')}Informe del ${esc(r.date)}</h2>${reportPreview(r)}<div class="mf"><button class="btn" data-x>Cerrar</button><button class="btn primary" data-act="exportReportPDF" data-id="${esc(r.id)}">${icon('download')}Exportar PDF</button></div>`, { wide: true });
    m.ov.querySelector('[data-x]').onclick = m.close;
  };

  A.exportReportPDF = (el) => {
    const r = el.dataset.id ? S().find('reports', el.dataset.id) : P.buildDailyReport();
    if (!window.jspdf) throw new Error('La librería de PDF no se ha cargado.');
    const doc = new window.jspdf.jsPDF({ unit:'pt', format:'a4' });
    const W = doc.internal.pageSize.getWidth();
    doc.setFillColor(255,51,51); doc.rect(0,0,W,56,'F');
    doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(18); doc.text('pepper',36,34);
    doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.text('Informe Comercial Diario',W-36,24,{align:'right'}); doc.text(r.date,W-36,38,{align:'right'});
    doc.setTextColor(33,33,33);
    const rows = [['Indicador','Hoy','Este mes'],['Operaciones',r.day?.ops||0,r.month?.ops||0],['Importe financiado',P.eur(r.day?.amount||0),P.eur(r.month?.amount||0)],['Llamadas',r.day?.calls||0,'—'],['Contactos efectivos',r.day?.contacts||0,'—'],['Altas nuevas','—',r.month?.activations||0],['Objetivo mensual','—',r.goal?.amount?P.eur(r.goal.amount):'Sin definir'],['Cumplimiento objetivo','—',r.goal?.pct?r.goal.pct.toFixed(1)+'%':'—'],['Proyección realista','—',P.eur(r.projections?.realistic||0)],['Proyección optimista','—',P.eur(r.projections?.optimistic||0)],['Tareas atrasadas',r.tasks_overdue||0,'—'],['Alertas activas',r.alerts||0,'—']];
    doc.autoTable({ startY:70, head:[rows[0]], body:rows.slice(1), headStyles:{fillColor:[33,33,33],textColor:255}, styles:{fontSize:10} });
    if (r.priorities?.length) { doc.autoTable({ startY:doc.lastAutoTable.finalY+16, head:[['Prioridades del día siguiente','Localización','Potencial']], body:r.priorities.map(p=>[p.name,p.municipality||'—',p.score+'/100']), headStyles:{fillColor:[255,51,51],textColor:255}, styles:{fontSize:9} }); }
    const pg = doc.getNumberOfPages();
    for(let i=1;i<=pg;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(140);doc.text(`Pepper · Central de Captación · ${r.date} · Página ${i}/${pg}`,36,doc.internal.pageSize.getHeight()-16);}
    doc.save(`informe-pepper-${r.date}.pdf`);
  };

  /* ── CENTRO DE CONTROL ── */
  P.views.control = () => {
    const g = P.goal(), pref = P.prefs();
    const alertCfg = S().setting('alert_config') || {};
    const F_GOAL = [{k:'amount_month',l:'Objetivo de importe mensual (€)',t:'number',min:0},{k:'ops_month',l:'Objetivo de operaciones',t:'number',min:0},{k:'activations_month',l:'Objetivo de altas nuevas',t:'number',min:0},{k:'calls_day',l:'Llamadas diarias objetivo',t:'number',min:0}];
    const F_ALERT = [{k:'inactivity_warn',l:'Alertar sin actividad (días)',t:'number',min:1},{k:'ops_pending_days',l:'Alertar operación pendiente (días)',t:'number',min:1},{k:'inactivity_reactivation',l:'Alerta reactivación (días)',t:'number',min:1},{k:'score_threshold',l:'Potencial mínimo para alerta de oportunidad',t:'number',min:0}];
    return `<div class="pagehead"><div><h1>${icon('settings')}Centro de control</h1><div class="sub">Objetivos · Alertas · Automatizaciones · Integraciones</div></div></div>
    <div class="tabs mb" role="tablist">${[['goal','Objetivos'],['alerts','Alertas'],['auto','Automatizaciones'],['integ','Integraciones']].map(([k,l])=>`<a class="tab ${P.app._ctrlTab===k?'on':''}" role="tab" data-act="ctrlTab" data-t="${k}">${l}</a>`).join('')}</div>
    ${(P.app._ctrlTab||'goal') === 'goal' ? `<div class="card"><h3>${icon('target')}Objetivos — ${P.today().slice(0,7)}</h3><form id="goal-form" class="fgrid">${F_GOAL.map(f=>U.fieldHTML(f,g[f.k]??'')).join('')}<div class="mf full"><button class="btn primary">Guardar objetivo</button></div></form></div>` : ''}
    ${P.app._ctrlTab === 'alerts' ? `<div class="card"><h3>${icon('alert')}Umbrales de alertas</h3><form id="alert-cfg-form" class="fgrid">${F_ALERT.map(f=>U.fieldHTML(f,alertCfg[f.k]??{inactivity_warn:7,ops_pending_days:5,inactivity_reactivation:30,score_threshold:60}[f.k]??'')).join('')}<div class="mf full"><button class="btn primary">Guardar umbrales</button></div></form></div>` : ''}
    ${P.app._ctrlTab === 'auto' ? `<div class="card"><h3>${icon('bolt')}Automatizaciones programadas</h3>${autoStatus()}<p class="small muted mt">Para activar la ejecución en servidor del informe diario, consulta <code>docs/AUTOMATIZACION.md</code>.</p></div>` : ''}
    ${P.app._ctrlTab === 'integ' ? `<div class="card"><h3>${icon('wifi')}Integraciones</h3><div class="list">${[['API Pepper (operaciones reales)','PENDIENTE DE AUTORIZACIÓN EXTERNA','Requiere credenciales de la API de Pepper para importar operaciones reales automáticamente.'],['Resend / SendGrid (correo automático)','PENDIENTE DE CONFIGURAR','Añade la clave API del servicio de correo en Supabase Edge Functions para enviar el informe diario.'],['Webhooks salientes','PENDIENTE DE CONFIGURAR','Configura una URL de destino para enviar eventos cuando una clínica cambia de fase.'],].map(([l,st,d])=>`<div class="item"><div class="grow"><b class="small">${l}</b><small class="muted">${d}</small></div>${U.statusPill(st)}</div>`).join('')}</div></div>` : ''}`;
  };

  function autoStatus() {
    const lr = P.lastRun('rules');
    const alertRun = D().alerts.filter(a => a.auto && C.toLocalDate(a.created_at) === P.today()).length;
    const ld = D().runs.filter(r => r.kind === 'directory').sort((a,b)=>(b.started_at||'').localeCompare(a.started_at||''))[0];
    const rows = [['Reglas A-H (tareas internas)', lr ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', lr ? `Última: ${fmtDateTime(lr.started_at)}` : 'Sin ejecución'],['Alertas de inteligencia', alertRun > 0 ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', alertRun > 0 ? `${alertRun} generadas hoy` : 'Pulsa «Analizar ahora»'],['Directorio OSM', ld ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', ld ? `Última: ${fmtDateTime(ld.started_at)}` : 'Sin ejecución'],['Informe diario automático','PENDIENTE DE ACTIVAR','Requiere pg_cron'],['Resumen por correo','PENDIENTE DE ACTIVAR','Requiere Resend/SendGrid'],];
    return `<div class="list">${rows.map(([l,st,d])=>`<div class="item"><div class="grow"><b class="small">${l}</b><small class="muted">${d}</small></div>${U.statusPill(st)}</div>`).join('')}</div>`;
  }

  P.after.control = () => {
    const gf = document.getElementById('goal-form');
    if (gf) gf.onsubmit = async (e) => { e.preventDefault(); const F=[{k:'amount_month',t:'number'},{k:'ops_month',t:'number'},{k:'activations_month',t:'number'},{k:'calls_day',t:'number'}]; const v=U.readForm(gf,F.map(f=>({...f,l:f.k}))); await P.saveGoal(v); toast('Objetivo guardado.'); };
    const af = document.getElementById('alert-cfg-form');
    if (af) af.onsubmit = async (e) => { e.preventDefault(); const F=[{k:'inactivity_warn',t:'number'},{k:'ops_pending_days',t:'number'},{k:'inactivity_reactivation',t:'number'},{k:'score_threshold',t:'number'}]; const v=U.readForm(af,F.map(f=>({...f,l:f.k}))); await S().saveSetting('alert_config',v); toast('Umbrales guardados.'); };
  };
  A.ctrlTab = (el) => { P.app._ctrlTab = el.dataset.t; P.rerender(); };
})();
