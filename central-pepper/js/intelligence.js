/* PEPPER INTELLIGENCE — Motor de alertas, asistente comercial, informes automáticos.
 * Consulta datos REALES del store. No inventa respuestas. No usa servicios externos de IA.
 * El "asistente" es un motor de reglas determinista sobre los datos de Supabase/localStorage. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const S = () => P.store, D = () => P.store.data;

  /* ═══════════════════════════════════════════════════
   * 1. MOTOR DE ALERTAS
   * ═══════════════════════════════════════════════════ */
  const ALERT_TYPES = {
    INACTIVITY:   { level: 'warn',  label: 'Inactividad',         ic: 'clock' },
    OBJ_RISK:     { level: 'bad',   label: 'Objetivo en riesgo',  ic: 'alert' },
    OBJ_EXCEED:   { level: 'ok',    label: 'Objetivo alcanzable', ic: 'star' },
    GROWTH:       { level: 'ok',    label: 'Potencial de crecimiento', ic: 'trend' },
    PENDING_OPS:  { level: 'warn',  label: 'Operación sin seguimiento', ic: 'euro' },
    STUCK:        { level: 'warn',  label: 'Alta atascada',       ic: 'funnel' },
    REACTIVATION: { level: 'warn',  label: 'Clínica inactiva',    ic: 'refresh' },
    NEW_OPPORT:   { level: 'info',  label: 'Nueva oportunidad',   ic: 'radar' },
  };

  /** Genera todas las alertas actuales (síncrono, solo datos locales). */
  P.generateAlerts = (today) => {
    today = today || P.today();
    const g = P.goal();
    const ix = P.ix();
    const alerts = [];
    const uid = (t) => `al-${t}-${Date.now().toString(36)}`;
    const add = (type, msg, clinicId, priority) => alerts.push({ id: uid(type), type, msg, clinic_id: clinicId || null, priority: priority || 'Media', created_at: new Date().toISOString(), read: false, auto: true });

    /* Inactividad > 7 días (configurable en settings) */
    const inactivityDays = P.prefs().inactivity_days || 30;
    const inactDays = 7; // alerta temprana antes del umbral de seguimiento
    D().clinics.filter(c => !P.blocked(c) && !['Descartada','No contactar'].includes(c.stage)).forEach(c => {
      const la = P.lastAct(c);
      const d = la ? C.daysBetween(la, today) : C.daysBetween(C.toLocalDate(c.created_at), today) ?? 0;
      if (d >= inactDays && d < inactivityDays) add('INACTIVITY', `${esc(c.name)}: ${d} días sin actividad`, c.id, d >= 14 ? 'Alta' : 'Media');
      if (d >= inactivityDays && P.ACTIVE_STAGES.includes(c.stage)) add('REACTIVATION', `${esc(c.name)}: activa pero ${d} días sin operaciones`, c.id, 'Alta');
    });

    /* Objetivo en riesgo: proyección < 80% del objetivo */
    const pr = P.projections(today);
    if (g.amount_month && pr.realistic < g.amount_month * 0.8 && pr.daysLeft < 15) {
      add('OBJ_RISK', `Proyección realista (${P.eur(pr.realistic)}) por debajo del 80% del objetivo (${P.eur(g.amount_month)}).`, null, 'Urgente');
    }
    /* Objetivo alcanzable: proyección optimista > objetivo */
    if (g.amount_month && pr.optimistic >= g.amount_month && pr.monthSoFar < g.amount_month) {
      add('OBJ_EXCEED', `Escenario optimista (${P.eur(pr.optimistic)}) supera el objetivo. ¡Mantén el ritmo!`, null, 'Alta');
    }

    /* Clínicas con potencial alto sin contactar esta semana */
    const weekStart = P.startOfWeek(today);
    D().clinics.filter(c => P.score(c).score >= 60 && !P.blocked(c) && c.stage === 'Prospecto').forEach(c => {
      const la = P.lastAct(c);
      const d = la ? C.daysBetween(la, today) : 99;
      if (d >= 7) add('GROWTH', `${esc(c.name)} (potencial ${P.score(c).score}/100): sin contacto ${d} días`, c.id, 'Alta');
    });

    /* Operaciones en "Solicitada" > 5 días sin cambio */
    D().operations.filter(o => o.status === 'Solicitada').forEach(o => {
      const d = C.daysBetween(C.toLocalDate(o.created_at || o.date), today) ?? 0;
      if (d >= 5) add('PENDING_OPS', `Operación de ${esc(P.clinicName(o.clinic_id))}: ${P.eur(o.amount)} solicitada hace ${d} días sin respuesta`, o.clinic_id, 'Alta');
    });

    return alerts;
  };

  /** Guarda las alertas nuevas (evita duplicados por tipo+clínica del mismo día). */
  P.runAlerts = async (today) => {
    today = today || P.today();
    const existing = D().alerts.filter(a => a.created_at >= today);
    const existKey = new Set(existing.map(a => `${a.type}:${a.clinic_id||''}`));
    const news = P.generateAlerts(today).filter(a => !existKey.has(`${a.type}:${a.clinic_id||''}`));
    if (news.length) await S().saveMany('alerts', news);
    P.bump();
    return news;
  };

  /* ═══════════════════════════════════════════════════
   * 2. ASISTENTE COMERCIAL (motor de reglas determinista)
   * ═══════════════════════════════════════════════════ */
  const esc = P.esc || (s => String(s || '').replace(/[&<>"']/g, c => ({...{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}})[c] || c));

  P.assistant = {
    /** Responde preguntas en lenguaje natural usando SOLO datos reales. */
    ask(question) {
      const q = (question || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const today = P.today(), m = P.dashMetrics(today), pr = P.projections(today), g = P.goal();
      const ix = P.ix();

      // «¿Cuánto llevo financiado este mes?»
      if (/llevo|financiado|mes|acumulado|total mes/.test(q)) {
        const pct = g.amount_month ? (m.month.amount / g.amount_month * 100).toFixed(1) : null;
        return { answer: `Llevas **${P.eur(m.month.amount)}** financiados este mes (${m.month.counted} operaciones).${pct ? ` Es el **${pct}%** del objetivo mensual de ${P.eur(g.amount_month)}.` : ''}`, data: { amount: m.month.amount, ops: m.month.counted, pct } };
      }
      // «¿Cuánto necesito generar cada día para llegar al objetivo?»
      if (/necesito|dia|diario|objetivo|llegar|falta/.test(q)) {
        if (!g.amount_month) return { answer: 'No tienes ningún objetivo mensual configurado. Ve a Hoy → icono objetivo para definirlo.', data: {} };
        return { answer: `Para llegar a tu objetivo de **${P.eur(g.amount_month)}** necesitas generar **${P.eur(pr.neededDaily)}/día** los ${pr.daysLeft} días que quedan de mes. Llevas ${P.eur(pr.monthSoFar)} acumulados.`, data: { needed: pr.neededDaily, daysLeft: pr.daysLeft, monthSoFar: pr.monthSoFar } };
      }
      // «¿Qué clínicas llevan más tiempo sin financiar?»
      if (/mas tiempo|sin financiar|inactiva|inactivas|sin operacion/.test(q)) {
        const actives = D().clinics.filter(c => P.ACTIVE_STAGES.includes(c.stage)).map(c => ({ c, d: P.lastOp(c) ? C.daysBetween(P.lastOp(c), today) : 999 })).sort((a, b) => b.d - a.d).slice(0, 5);
        const list = actives.map(({ c, d }) => `**${c.name}** (${d === 999 ? 'sin operaciones' : d + ' días'})`).join(', ');
        return { answer: `Las clínicas activas con más tiempo sin operaciones son: ${list}.`, data: { clinics: actives.map(x => ({ id: x.c.id, name: x.c.name, days: x.d })) } };
      }
      // «¿Cuáles son mis cinco mejores oportunidades?»
      if (/cinco|mejores|oportunidades|top/.test(q)) {
        const top = P.filterClinics(D().clinics, { ...P.emptyFilters(), sort: 'score' }).filter(c => !P.blocked(c) && !P.ACTIVE_STAGES.includes(c.stage)).slice(0, 5);
        const list = top.map((c, i) => `**${i+1}. ${c.name}** (potencial ${P.score(c).score}/100, ${esc(c.municipality || c.province || '')})`).join('\n');
        return { answer: `Tus cinco mejores oportunidades ahora mismo:\n${list}`, data: { clinics: top.map(c => ({ id: c.id, name: c.name, score: P.score(c).score })) } };
      }
      // «¿A quién debería llamar mañana?»
      if (/llamar|manana|mañana|prioridad|hoy/.test(q)) {
        const tomorrow = P.addDays(today, 1);
        const tasks = D().tasks.filter(t => !t.done && t.due && t.due <= tomorrow && ['Llamada','Seguimiento','Documentación'].includes(t.type)).slice(0, 7);
        const withClinic = tasks.filter(t => t.clinic_id).map(t => { const c = S().find('clinics', t.clinic_id); return c ? `**${c.name}** — ${t.title} (${P.fmtDate(t.due)})` : null; }).filter(Boolean);
        if (!withClinic.length) return { answer: 'No tienes tareas de llamada programadas para mañana. Revisa el embudo para clínicas que llevan tiempo sin contacto.', data: {} };
        return { answer: `Tienes ${withClinic.length} llamadas programadas para mañana:\n${withClinic.join('\n')}`, data: { tasks } };
      }
      // «¿Qué volumen puedo conseguir antes de finalizar el mes?»
      if (/volumen|conseguir|finalizar|cierre|proyeccion|proyección/.test(q)) {
        return { answer: `Proyecciones de cierre del mes:\n• Conservador: **${P.eur(pr.conservative)}**\n• Realista: **${P.eur(pr.realistic)}**\n• Optimista: **${P.eur(pr.optimistic)}**\n\nLlevas **${P.eur(pr.monthSoFar)}** acumulados con ${pr.daysElapsed} días transcurridos. Quedan ${pr.daysLeft} días.`, data: { pr } };
      }
      // «¿Cuántas clínicas activas tengo?»
      if (/clinicas activas|activas|alta activa/.test(q)) {
        const n = D().clinics.filter(c => P.ACTIVE_STAGES.includes(c.stage)).length;
        return { answer: `Tienes **${n} clínicas activas** (con alta activa, primera operación o activas recurrentes).`, data: { n } };
      }
      // «¿Qué alertas tengo?»
      if (/alerta|alertas|urgente/.test(q)) {
        const unread = D().alerts.filter(a => !a.read);
        if (!unread.length) return { answer: 'No tienes alertas sin leer en este momento.', data: {} };
        const list = unread.slice(0, 5).map(a => `• ${a.msg}`).join('\n');
        return { answer: `Tienes **${unread.length} alertas** sin leer:\n${list}`, data: { alerts: unread } };
      }
      // Respuesta por defecto
      return {
        answer: `No reconozco esa pregunta exactamente, pero puedo ayudarte con:\n• ¿Cuánto llevo financiado este mes?\n• ¿Cuánto necesito generar al día para mi objetivo?\n• ¿Qué clínicas llevan más tiempo sin financiar?\n• ¿Cuáles son mis cinco mejores oportunidades?\n• ¿A quién debería llamar mañana?\n• ¿Qué volumen puedo conseguir antes de finalizar el mes?\n• ¿Cuántas clínicas activas tengo?\n• ¿Qué alertas tengo?`,
        data: { suggestions: true }
      };
    }
  };

  /* ═══════════════════════════════════════════════════
   * 3. INFORME DIARIO AUTOMÁTICO
   * ═══════════════════════════════════════════════════ */
  P.buildDailyReport = (date) => {
    date = date || P.today();
    const m   = P.dashMetrics(date);
    const pr  = P.projections(date);
    const g   = P.goal();
    const ix  = P.ix();

    // Top 5 clínicas por potencial sin contactar hoy
    const priorities = P.filterClinics(D().clinics, { ...P.emptyFilters(), sort: 'score' })
      .filter(c => !P.blocked(c) && !P.ACTIVE_STAGES.includes(c.stage))
      .slice(0, 5)
      .map(c => ({ id: c.id, name: c.name, score: P.score(c).score, next: c.next_action, municipality: c.municipality }));

    // Altas del día
    const activations = D().history.filter(h => h.kind === 'fase' && h.to === 'Alta activa' && h.at >= date && h.at <= date + 'T23:59').length;

    // Operaciones del día
    const dayOps = P.opMetrics(P.opsInRange(date, date));

    // Alertas activas
    const alerts = D().alerts.filter(a => !a.read && a.level !== 'info').slice(0, 5);

    return {
      id: `rep-${date}`, date, generated_at: new Date().toISOString(),
      day: { ops: dayOps.counted, amount: dayOps.amount, calls: m.callsToday, contacts: m.contactsToday },
      month: { ops: m.month.counted, amount: m.month.amount, activations: m.activationsMonth },
      goal: { amount: g.amount_month, pct: g.amount_month ? m.month.amount / g.amount_month * 100 : 0, needed_daily: pr.neededDaily },
      projections: { conservative: pr.conservative, realistic: pr.realistic, optimistic: pr.optimistic },
      priorities, alerts: alerts.length,
      tasks_overdue: D().tasks.filter(t => !t.done && t.due && t.due < date).length,
      tasks_today: D().tasks.filter(t => !t.done && t.due === date).length,
    };
  };

  P.saveDailyReport = async (date) => {
    const report = P.buildDailyReport(date);
    await S().save('reports', report);
    await S().audit('informe', `Informe diario generado: ${date}`);
    P.bump();
    return report;
  };

  /* ═══════════════════════════════════════════════════
   * 4. AUTOMATIZACIÓN DE TAREAS desde alertas
   * ═══════════════════════════════════════════════════ */
  P.alertToTask = async (alert) => {
    if (!S().canWrite()) throw new Error('Tu rol es de solo lectura.');
    const c = alert.clinic_id ? S().find('clinics', alert.clinic_id) : null;
    const task = {
      id: P.uid('tk'), clinic_id: alert.clinic_id || '', title: alert.msg.replace(/\*\*/g, '').slice(0, 100),
      type: alert.type === 'PENDING_OPS' ? 'Seguimiento' : alert.type === 'INACTIVITY' || alert.type === 'REACTIVATION' ? 'Llamada' : 'Seguimiento',
      due: P.addDays(P.today(), 1), priority: alert.priority || 'Media', done: false,
      notes: `Creada automáticamente por PEPPER INTELLIGENCE. Alerta: ${alert.type}`,
      created_at: new Date().toISOString(), by: S().user?.name || '', from_alert: alert.id,
    };
    await S().save('tasks', task);
    if (alert.clinic_id) await P.log(alert.clinic_id, 'automatizacion', `Tarea creada por alerta: ${alert.msg.slice(0, 80)}`);
    // Marcar alerta como procesada
    const updated = { ...alert, read: true, task_id: task.id };
    await S().save('alerts', updated);
    P.bump();
    return task;
  };

  /* Auto-run al abrir: generar alertas una vez al día */
  P.maybeRunAlerts = async () => {
    if (!S().canWrite() || !S().ready) return;
    const today = P.today();
    const lastRun = D().alerts.filter(a => a.auto && C.toLocalDate(a.created_at) === today);
    if (lastRun.length) return;
    const news = await P.runAlerts(today);
    if (news.length) P.notifications && P.notify('Pepper Intelligence', `${news.length} alerta${news.length>1?'s':''} nueva${news.length>1?'s':''} hoy.`);
    return news;
  };

  P.ALERT_TYPES = ALERT_TYPES;
})();
