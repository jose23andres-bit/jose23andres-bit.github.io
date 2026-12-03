/* Central Pepper 2.0 — Motor de objetivos, proyecciones y productividad. */
(function () {
  const P = (window.P = window.P || {});
  const S = () => P.store, D = () => P.store.data;

  /* ── Objetivo mensual activo ── */
  const GOAL_DEFAULTS = { amount_month: 50000, ops_month: 20, activations_month: 5, calls_day: 10 };
  P.goal = () => ({ ...GOAL_DEFAULTS, ...(S().goal('goal-' + P.today().slice(0, 7)) || {}), ...(S().goal('goal-current') || {}) });
  P.saveGoal = async (data) => {
    const key = 'goal-current';
    await S().saveGoal(key, data);
    await S().saveGoal('goal-' + P.today().slice(0, 7), data);
    P.bump();
  };

  /* ── Métricas de operaciones en un rango de fechas ── */
  P.opsInRange = (from, to) => D().operations.filter(o => o.date >= from && o.date <= (to || '9999'));
  P.opMetrics = (ops) => {
    const counted   = ops.filter(o => ['Aprobada', 'Financiada'].includes(o.status));
    const pending   = ops.filter(o => o.status === 'Solicitada');
    const rejected  = ops.filter(o => o.status === 'Denegada');
    const cancelled = ops.filter(o => o.status === 'Cancelada');
    const sum = arr => arr.reduce((a, o) => a + (+o.amount || 0), 0);
    return {
      total: ops.length, counted: counted.length,
      amount: sum(counted), pending: sum(pending), rejected: sum(rejected),
      avg: counted.length ? sum(counted) / counted.length : 0,
      conversion: ops.length ? (counted.length / ops.length * 100) : 0,
      pendingOps: pending.length, rejectedOps: rejected.length, cancelledOps: cancelled.length,
    };
  };

  /* ── Dashboard ejecutivo ── */
  P.dashMetrics = (today) => {
    const t = today || P.today();
    const wd = t.slice(0, 7); // YYYY-MM
    const ws = P.startOfWeek(t);
    const wy = t.slice(0, 4);
    const prevMonth = P.addMonths(wd + '-01', -1).slice(0, 7);
    const prevWeek  = P.addDays(ws, -7);
    const prevYear  = String(+wy - 1);

    const rangeMonth  = P.opsInRange(wd + '-01',  wd + '-31');
    const rangePrev   = P.opsInRange(prevMonth + '-01', prevMonth + '-31');
    const rangeWeek   = P.opsInRange(ws, P.addDays(ws, 6));
    const rangePrevW  = P.opsInRange(prevWeek, P.addDays(prevWeek, 6));
    const rangeDay    = P.opsInRange(t, t);
    const rangeYear   = P.opsInRange(wy + '-01-01', wy + '-12-31');
    const rangePrevY  = P.opsInRange(prevYear + '-01-01', prevYear + '-12-31');

    const g = P.goal();
    const dayOfMonth  = +t.slice(8);
    const daysInMonth = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate();
    const workDaysLeft = Math.max(0, daysInMonth - dayOfMonth);
    const monthPct    = dayOfMonth / daysInMonth;

    const m = P.opMetrics(rangeMonth);
    const goalPct = g.amount_month ? (m.amount / g.amount_month * 100) : 0;
    const dailyAvg = dayOfMonth > 0 ? m.amount / dayOfMonth : 0;
    const projected = dailyAvg * daysInMonth;

    // Altas este mes
    const activationsMonth = D().history.filter(h => h.kind === 'fase' && h.to === 'Alta activa' && h.at >= wd + '-01' && h.at <= wd + '-31T23:59').length;

    // Actividad de hoy
    const actsToday = D().activities.filter(a => P.core.toLocalDate(a.at) === t);
    const callsToday = actsToday.filter(a => a.type === 'Llamada').length;
    const contactsToday = actsToday.filter(a => a.type === 'Llamada' && a.outcome && a.outcome !== 'No contestó' && a.outcome !== 'Teléfono incorrecto').length;

    return {
      day:   P.opMetrics(rangeDay),
      week:  P.opMetrics(rangeWeek),
      prevW: P.opMetrics(rangePrevW),
      month: m,
      prevM: P.opMetrics(rangePrev),
      year:  P.opMetrics(rangeYear),
      prevY: P.opMetrics(rangePrevY),
      goal: g, goalPct, projected, dailyAvg, workDaysLeft,
      activationsMonth,
      callsToday, contactsToday,
      clinicsTotal: D().clinics.length,
      clinicsActive: D().clinics.filter(c => P.ACTIVE_STAGES.includes(c.stage)).length,
      clinicsHighPrio: D().clinics.filter(c => ['Urgente','Alta'].includes(c.priority) && !c.no_contact).length,
    };
  };

  /* ── Proyecciones ── */
  P.projections = (today) => {
    const t = today || P.today();
    const wd = t.slice(0, 7);
    const dayOfMonth = +t.slice(8);
    const daysInMonth = new Date(+t.slice(0, 4), +t.slice(5, 7), 0).getDate();
    const daysLeft = Math.max(0, daysInMonth - dayOfMonth);

    // Últimos 90 días para calcular la tendencia
    const d90start = P.addDays(t, -89);
    const ops90 = P.opsInRange(d90start, t).filter(o => ['Aprobada','Financiada'].includes(o.status));
    const amount90 = ops90.reduce((a, o) => a + (+o.amount || 0), 0);
    const dailyAvg90 = amount90 / 90;

    // Últimos 30 días
    const d30start = P.addDays(t, -29);
    const ops30 = P.opsInRange(d30start, t).filter(o => ['Aprobada','Financiada'].includes(o.status));
    const amount30 = ops30.reduce((a, o) => a + (+o.amount || 0), 0);
    const dailyAvg30 = amount30 / 30;

    // Este mes hasta hoy
    const monthSoFar = P.opsInRange(wd + '-01', t).filter(o => ['Aprobada','Financiada'].includes(o.status)).reduce((a, o) => a + (+o.amount || 0), 0);

    const dailyCurrent = dayOfMonth > 0 ? monthSoFar / dayOfMonth : dailyAvg30;

    // Clínicas activas que pueden generar operaciones
    const potential = D().clinics.filter(c => P.ACTIVE_STAGES.includes(c.stage)).length;
    // Escenarios: conservador=media 90d, realista=media 30d, optimista=media 7d*1.2
    const ops7 = P.opsInRange(P.addDays(t, -6), t).filter(o => ['Aprobada','Financiada'].includes(o.status)).reduce((a, o) => a + (+o.amount || 0), 0);
    const dailyAvg7 = ops7 / 7;

    const proj = (daily, days) => Math.max(0, monthSoFar + daily * days);

    const g = P.goal();
    const neededDaily = daysLeft > 0 && g.amount_month ? Math.max(0, (g.amount_month - monthSoFar) / daysLeft) : 0;

    return {
      monthSoFar, daysLeft, daysElapsed: dayOfMonth,
      dailyAvg90, dailyAvg30, dailyAvg7, dailyCurrent,
      closeMonth: proj(dailyCurrent, daysLeft),
      conservative: proj(dailyAvg90 * 0.85, daysLeft),
      realistic: proj(dailyAvg30, daysLeft),
      optimistic: proj(Math.max(dailyAvg7, dailyAvg30) * 1.15, daysLeft),
      p30: dailyAvg30 * 30,
      p60: monthSoFar + dailyAvg30 * Math.max(0, 60 - dayOfMonth),
      p90: monthSoFar + dailyAvg30 * Math.max(0, 90 - dayOfMonth),
      neededDaily, potential, goalAmount: g.amount_month,
    };
  };

  /* ── Productividad ── */
  P.productivity = (from, to) => {
    const acts = D().activities.filter(a => { const d = P.core.toLocalDate(a.at); return d >= from && d <= (to || '9999'); });
    const hist = D().history.filter(h => h.at >= from && h.at <= (to || '9999') + 'T23:59');
    const ops  = P.opsInRange(from, to).filter(o => ['Aprobada','Financiada'].includes(o.status));
    return {
      calls:        acts.filter(a => a.type === 'Llamada').length,
      contacts:     acts.filter(a => a.type === 'Llamada' && a.outcome && !['No contestó','Teléfono incorrecto'].includes(a.outcome)).length,
      emails:       acts.filter(a => a.type === 'Correo').length,
      whatsapps:    acts.filter(a => a.type === 'WhatsApp').length,
      visits:       acts.filter(a => a.type === 'Visita').length,
      activations:  hist.filter(h => h.kind === 'fase' && ['Alta activa','Colaborador activado'].includes(h.to)).length,
      firstOps:     hist.filter(h => h.kind === 'fase' && h.to === 'Primera operación').length,
      opsCount:     ops.length,
      opsAmount:    ops.reduce((a, o) => a + (+o.amount || 0), 0),
      callConv:     acts.filter(a => a.type === 'Llamada').length > 0
        ? acts.filter(a => a.type === 'Llamada' && a.outcome === 'Interesado').length / acts.filter(a => a.type === 'Llamada').length * 100
        : 0,
    };
  };

  /* ── Histórico mensual (12 meses) ── */
  P.monthlyHistory = (months = 12) => {
    const labels = [], keys = [], opsArr = [], amountArr = [], callsArr = [], activArr = [];
    const t = new Date();
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(t.getFullYear(), t.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      keys.push(key);
      labels.push(d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }));
      const ops = P.opsInRange(key+'-01', key+'-31').filter(o => ['Aprobada','Financiada'].includes(o.status));
      opsArr.push(ops.length);
      amountArr.push(ops.reduce((a, o) => a + (+o.amount || 0), 0));
      const p = P.productivity(key+'-01', key+'-31');
      callsArr.push(p.calls);
      activArr.push(p.activations);
    }
    return { labels, keys, ops: opsArr, amount: amountArr, calls: callsArr, activations: activArr };
  };

  /* ── Helpers de fecha ── */
  P.startOfWeek = (iso) => {
    const d = P.parseISO(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return P.isoDate(d);
  };
  P.addMonths = (iso, n) => {
    const d = P.parseISO(iso || P.today()); d.setMonth(d.getMonth() + n);
    return P.isoDate(d);
  };

  P.v2 = { dashMetrics: P.dashMetrics, projections: P.projections, productivity: P.productivity, monthlyHistory: P.monthlyHistory };
})();
