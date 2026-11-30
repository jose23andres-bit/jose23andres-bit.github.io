/* Llamadas (guion + registro de resultado), correo (mailto) y WhatsApp (wa.me). Nunca se envía nada automáticamente. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store;
  const A = (P.actions = P.actions || {});

  const guard = (c) => {
    if (!c) throw new Error('La clínica ya no existe.');
    if (P.blocked(c)) throw new Error(`«${c.name}» está marcada como NO CONTACTAR${c.no_contact_reason ? ' (' + c.no_contact_reason + ')' : ''}.`);
    if (!S().canWrite()) throw new Error('Tu rol es de solo lectura: no puedes registrar contactos.');
  };
  const contactsWith = (c, key) => (c.contacts || []).filter((x) => (key === 'phone' ? x.phone || x.mobile : x.email));
  const contactSel = (c, list, cur) => (list.length > 1 ? `<div class="fld"><label for="cx_ct">Contacto</label><select id="cx_ct" name="ct">${list.map((x) => `<option value="${esc(x.id)}" ${x.id === cur?.id ? 'selected' : ''}>${esc(x.name || x.email || x.phone)}${x.role ? ' · ' + esc(x.role) : ''}${x.primary ? ' (principal)' : ''}</option>`).join('')}</select></div>` : '');
  const pick = (c, el, key) => { const list = contactsWith(c, key); return list.find((x) => x.id === el?.dataset?.contact) || list.find((x) => x.primary) || list[0] || null; };
  const telOf = (c, ct) => (ct && (ct.phone || ct.mobile)) || c.phone || '';
  const mailOf = (c, ct) => (ct && ct.email) || c.email || '';
  P.waNumber = (p) => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 9) d = '34' + d; return d; };

  /* ---------- Llamada ---------- */
  A.call = (el) => {
    const c = S().find('clinics', el.dataset.id); guard(c);
    let ct = pick(c, el, 'phone');
    const T = P.templates().call;
    let key = C.pickScript(c);
    const m = U.overlay(`<h2>${icon('phone').replace('<svg', '<svg style="width:20px;height:20px;color:var(--red);vertical-align:-3px"')} Llamar</h2>
      <dl class="dl"><dt>Clínica</dt><dd><b>${esc(c.name)}</b></dd><dt>Contacto</dt><dd id="cx_cn"></dd><dt>Teléfono</dt><dd id="cx_ph"></dd><dt>Segmento</dt><dd>${U.segPill(c.segment)}</dd><dt>Sector</dt><dd>${esc(c.sector || '—')}</dd><dt>Fase</dt><dd>${U.stagePill(c.stage)}</dd></dl>
      <div class="fgrid mt">${contactSel(c, contactsWith(c, 'phone'), ct)}<div class="fld"><label for="cx_s">Guion</label><select id="cx_s">${Object.entries(T).map(([k, v]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></div></div>
      <div class="script mt" id="cx_txt"></div>
      <p class="xs muted mt">Usa solo las condiciones públicas del programa y las de convenio confirmadas. La app no detecta cuándo termina la llamada: al colgar, registra el resultado.</p>
      <div class="mf"><button class="btn" data-x="cancel">Cancelar</button><button class="btn" data-x="copy">${icon('copy')}Copiar guion</button><a class="btn primary" id="cx_call" href="#">${icon('phone')}Llamar</a></div>`, { wide: true });
    const paint = () => {
      const ph = telOf(c, ct);
      m.ov.querySelector('#cx_cn').textContent = ct?.name ? `${ct.name}${ct.role ? ' · ' + ct.role : ''}` : '—';
      m.ov.querySelector('#cx_ph').innerHTML = ph ? `<b>${esc(ph)}</b>` : '<span class="late">Sin teléfono</span>';
      m.ov.querySelector('#cx_txt').textContent = C.fill(T[key].text, P.tplCtx(c, ct));
      const a = m.ov.querySelector('#cx_call'); a.href = ph ? P.telHref(ph) : '#'; a.classList.toggle('disabled', !ph);
    };
    paint();
    m.ov.querySelector('#cx_s').onchange = (e) => { key = e.target.value; paint(); };
    const sct = m.ov.querySelector('#cx_ct'); if (sct) sct.onchange = () => { ct = c.contacts.find((x) => x.id === sct.value); paint(); };
    m.ov.querySelector('[data-x=cancel]').onclick = m.close;
    m.ov.querySelector('[data-x=copy]').onclick = () => P.copy(m.ov.querySelector('#cx_txt').textContent, 'Guion copiado.');
    m.ov.querySelector('#cx_call').addEventListener('click', async (e) => {
      const ph = telOf(c, ct);
      if (!ph) { e.preventDefault(); return toast('No hay teléfono para este contacto.', true); }
      const act = await P.addActivity({ clinic_id: c.id, type: 'Llamada', contact_id: ct?.id || '', contact_name: ct?.name || '', phone: ph, script: key, status: 'Intento', outcome: '' });
      m.close();
      setTimeout(() => P.callOutcome(c.id, act.id), 400);
    });
  };
  const SUGGEST = { 'Contestó': 'Contactada', 'Solicita información': 'Contactada', 'Solicita correo': 'Contactada', 'Solicita visita': 'Interesada', 'Llamar más adelante': 'Contactada', 'Interesado': 'Interesada', 'Responsable ausente': 'Contactada' };
  P.callOutcome = (clinicId, actId) => {
    const c = S().find('clinics', clinicId);
    const act = S().find('activities', actId);
    const def = P.addDays(P.today(), P.prefs().followup_days);
    const m = U.overlay(`<h2>Resultado de la llamada</h2><p class="muted small">${esc(c.name)}${act.contact_name ? ' · ' + esc(act.contact_name) : ''} · ${esc(act.phone || '')}</p>
      <form class="fgrid"><div class="fld full"><label>Resultado *</label><div class="chips wrap" id="oc">${C.CALL_OUTCOMES.map((o) => `<button type="button" class="chip" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>
      <div class="fld full"><label for="oc_n">Notas</label><textarea id="oc_n" name="notes" placeholder="Qué se ha hablado (sin datos de pacientes)"></textarea></div>
      <div class="fld"><label for="oc_na">Siguiente acción</label><input id="oc_na" name="next_action" placeholder="p. ej. Enviar enlace de alta"></div><div class="fld"><label for="oc_nd">Fecha</label><input id="oc_nd" type="date" name="next_date" value="${def}"></div>
      <div class="fld check full" id="oc_stw"></div>
      <div class="mf full"><button type="button" class="btn" data-x>Más tarde</button><button class="btn primary">Guardar resultado</button></div></form>`, { onClose: () => P.refresh() });
    const f = m.ov.querySelector('form'); let outcome = '';
    m.ov.querySelectorAll('#oc [data-o]').forEach((b) => (b.onclick = () => {
      outcome = b.dataset.o; m.ov.querySelectorAll('#oc .chip').forEach((x) => x.classList.toggle('on', x === b));
      const sug = SUGGEST[outcome];
      const curIdx = C.STAGES.indexOf(c.stage);
      const show = sug && (curIdx < 0 ? false : C.STAGES.indexOf(sug) > curIdx);
      m.ov.querySelector('#oc_stw').innerHTML = show ? `<input type="checkbox" id="oc_st" name="stage" checked><label for="oc_st">Cambiar fase de «${esc(c.stage)}» a «${esc(sug)}»</label>` : outcome === 'Teléfono incorrecto' ? `<input type="checkbox" id="oc_st" name="badphone" checked><label for="oc_st">Marcar los datos de la clínica como «No verificado»</label>` : '';
      if (outcome === 'Solicita correo' && !f.next_action.value) f.next_action.value = 'Enviar correo con información';
      if (outcome === 'Llamar más adelante' && !f.next_action.value) f.next_action.value = 'Volver a llamar';
      if (outcome === 'No contestó' && !f.next_action.value) f.next_action.value = 'Reintentar llamada';
    }));
    m.ov.querySelector('[data-x]').onclick = () => { toast('La llamada queda registrada como «Intento» sin resultado.'); m.close(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!outcome) return toast('Elige el resultado de la llamada.', true);
      const rec = { ...act, outcome, status: 'Registrada', notes: f.notes.value.trim(), next_action: f.next_action.value.trim(), next_date: f.next_date.value };
      await S().save('activities', rec); P.bump();
      const cur = JSON.parse(JSON.stringify(S().find('clinics', c.id)));
      cur.last_contact_at = new Date().toISOString();
      if (rec.next_date) { cur.next_action = rec.next_action || 'Seguimiento'; cur.next_action_date = rec.next_date; }
      if (f.badphone?.checked) cur.verify_state = 'No verificado';
      if (f.stage?.checked) { cur.stage = SUGGEST[outcome]; await P.saveClinic(cur, { reason: `Resultado de llamada: ${outcome}` }); } else await P.saveClinic(cur);
      if (rec.next_date) await S().save('tasks', { id: P.uid('tk'), clinic_id: c.id, title: rec.next_action || 'Seguimiento', type: /correo/i.test(rec.next_action) ? 'Correo' : 'Llamada', due: rec.next_date, priority: cur.priority || 'Media', done: false, created_at: new Date().toISOString(), by: S().user?.name || '', from_activity: rec.id });
      m.close(); toast('Resultado registrado.');
      if (outcome === 'Solicita correo' && C.emailOf(cur)) setTimeout(() => A.email({ dataset: { id: c.id, tpl: 'informacion' } }), 300);
    };
  };

  /* ---------- Correo ---------- */
  A.email = (el) => {
    const c = S().find('clinics', el.dataset.id); guard(c);
    let ct = pick(c, el, 'email');
    const T = P.templates();
    let key = el.dataset.tpl || ({ 'Convenio Strongman': 'strongman', 'Convenio Phibo': 'phibo' }[c.segment]) || (c.stage === 'Documentación pendiente' ? 'documentacion' : c.stage === 'Cumple requisitos' ? 'alta' : c.stage === 'Prospecto' ? 'presentacion' : 'seguimiento');
    const m = U.overlay(`<h2>${icon('mail').replace('<svg', '<svg style="width:20px;height:20px;color:var(--red);vertical-align:-3px"')} Correo a ${esc(c.name)}</h2>
      <form class="fgrid">${contactSel(c, contactsWith(c, 'email'), ct)}<div class="fld"><label for="em_t">Plantilla</label><select id="em_t">${Object.entries(T.email).map(([k, v]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></div>
      <div class="fld full"><label for="em_to">Para</label><input id="em_to" name="to" type="email"></div><div class="fld full"><label for="em_s">Asunto</label><input id="em_s" name="subject"></div><div class="fld full"><label for="em_b">Mensaje</label><textarea id="em_b" name="body" style="min-height:240px"></textarea></div>
      <div class="fld full help">Se abrirá tu aplicación de correo con el borrador. La app no envía ni confirma el envío: lo registra como «Borrador abierto en el correo».</div>
      <div class="mf full"><button type="button" class="btn" data-x="cancel">Cancelar</button><button type="button" class="btn" data-x="copy">${icon('copy')}Copiar</button><button class="btn primary">${icon('mail')}Abrir en mi correo</button></div></form>`, { wide: true });
    const f = m.ov.querySelector('form');
    const paint = () => { const ctx = P.tplCtx(c, ct); f.to.value = mailOf(c, ct); f.subject.value = C.fill(T.email[key].subject, ctx); f.body.value = C.fill(T.email[key].body + T.signature, ctx); };
    paint();
    m.ov.querySelector('#em_t').onchange = (e) => { key = e.target.value; paint(); };
    const sct = m.ov.querySelector('#cx_ct'); if (sct) sct.onchange = () => { ct = c.contacts.find((x) => x.id === sct.value); paint(); };
    m.ov.querySelector('[data-x=cancel]').onclick = m.close;
    m.ov.querySelector('[data-x=copy]').onclick = () => P.copy(`${f.subject.value}\n\n${f.body.value}`, 'Correo copiado.');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const to = f.to.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return toast('El correo del destinatario no es válido.', true);
      if ((P.store.data.clinics.find((x) => C.emailKey(x.email) === C.emailKey(to) || (x.contacts || []).some((y) => C.emailKey(y.email) === C.emailKey(to))) || {}).no_contact) return toast('Ese correo pertenece a una clínica marcada NO CONTACTAR.', true);
      const href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(f.subject.value)}&body=${encodeURIComponent(f.body.value)}`;
      await P.addActivity({ clinic_id: c.id, type: 'Correo', contact_id: ct?.id || '', contact_name: ct?.name || '', template: key, status: 'Borrador abierto en el correo', notes: `Asunto: ${f.subject.value}\nPara: ${to}` });
      P.openExternal(href);
      m.close(); toast('Borrador abierto en tu correo. Registrado como «borrador abierto», no como enviado.'); P.refresh();
    };
  };

  /* ---------- WhatsApp ---------- */
  A.whatsapp = (el) => {
    const c = S().find('clinics', el.dataset.id); guard(c);
    let ct = pick(c, el, 'phone');
    const T = P.templates().whatsapp;
    let key = c.stage === 'Documentación pendiente' ? 'documentacion' : c.stage === 'Prospecto' ? 'presentacion' : 'seguimiento';
    const m = U.overlay(`<h2>${icon('whatsapp').replace('<svg', '<svg style="width:20px;height:20px;color:var(--red);vertical-align:-3px"')} WhatsApp a ${esc(c.name)}</h2>
      <form class="fgrid">${contactSel(c, contactsWith(c, 'phone'), ct)}<div class="fld"><label for="wa_t">Plantilla</label><select id="wa_t">${Object.entries(T).map(([k, v]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></div>
      <div class="fld full"><label for="wa_p">Número</label><input id="wa_p" name="phone" type="tel"></div><div class="fld full"><label for="wa_b">Mensaje</label><textarea id="wa_b" name="body" style="min-height:160px"></textarea></div>
      <div class="fld full help">Se abrirá WhatsApp con el mensaje preparado. Se registra como «Intento»: la app no sabe si lo envías ni si llega. Usa WhatsApp solo si la clínica lo ha aceptado como canal.</div>
      <div class="mf full"><button type="button" class="btn" data-x="cancel">Cancelar</button><button class="btn primary">${icon('whatsapp')}Abrir WhatsApp</button></div></form>`, { wide: true });
    const f = m.ov.querySelector('form');
    const paint = () => { f.phone.value = (ct && (ct.mobile || ct.phone)) || c.phone || ''; f.body.value = C.fill(T[key].text, P.tplCtx(c, ct)); };
    paint();
    m.ov.querySelector('#wa_t').onchange = (e) => { key = e.target.value; paint(); };
    const sct = m.ov.querySelector('#cx_ct'); if (sct) sct.onchange = () => { ct = c.contacts.find((x) => x.id === sct.value); paint(); };
    m.ov.querySelector('[data-x=cancel]').onclick = m.close;
    f.onsubmit = async (e) => {
      e.preventDefault();
      const n = P.waNumber(f.phone.value);
      if (n.length < 11) return toast('El número no es válido.', true);
      await P.addActivity({ clinic_id: c.id, type: 'WhatsApp', contact_id: ct?.id || '', contact_name: ct?.name || '', template: key, status: 'Intento', notes: f.body.value.slice(0, 500) });
      P.openExternal(`https://wa.me/${n}?text=${encodeURIComponent(f.body.value)}`);
      m.close(); toast('WhatsApp abierto. Registrado como intento.'); P.refresh();
    };
  };

  P.openExternal = (href) => { const a = document.createElement('a'); a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } document.body.appendChild(a); a.click(); a.remove(); P.lastExternal = href; };
  P.copy = async (text, msg) => {
    try { await navigator.clipboard.writeText(text); toast(msg || 'Copiado.'); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast(msg || 'Copiado.'); } catch { toast('No se pudo copiar. Selecciona el texto y cópialo a mano.', true); } t.remove(); }
  };
})();
