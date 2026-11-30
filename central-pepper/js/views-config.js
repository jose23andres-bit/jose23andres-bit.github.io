/* Configuración: mis datos, plantillas, convenios, preferencias, RGPD, copias, usuarios y sistema. */
(function () {
  const P = (window.P = window.P || {});
  const C = P.core;
  const { esc, fmtDate, fmtDateTime } = P;
  const U = P.ui, { icon, toast } = U;
  const S = () => P.store, D = () => P.store.data;
  const A = (P.actions = P.actions || {});
  const TABS = [['datos', 'Mis datos'], ['plantillas', 'Plantillas'], ['convenios', 'Convenios'], ['preferencias', 'Preferencias'], ['rgpd', 'RGPD'], ['copias', 'Copias de seguridad'], ['usuarios', 'Usuarios'], ['sistema', 'Sistema']];

  P.views.configuracion = (params) => {
    const tab = TABS.some(([k]) => k === params.tab) ? params.tab : 'datos';
    return `<div class="pagehead"><div><h1>Configuración</h1></div></div>
      <div class="tabs mb" role="tablist">${TABS.map(([k, l]) => `<a class="tab ${tab === k ? 'on' : ''}" role="tab" href="#/configuracion?tab=${k}">${l}</a>`).join('')}</div>${T[tab]()}`;
  };
  P.after.configuracion = (params) => { const tab = params.tab || 'datos'; AFTER[tab] && AFTER[tab](); };
  const w = () => S().canWrite();
  const adm = () => S().isAdmin();

  const PROFILE_F = [{ k: 'name', l: 'Nombre', t: 'text', req: true }, { k: 'title', l: 'Cargo', t: 'text' }, { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'email', l: 'Correo', t: 'email' }, { k: 'link', l: 'Enlace de alta de clínicas', t: 'url', full: true }];
  const PREF_F = [{ k: 'work_start', l: 'Inicio de jornada', t: 'time' }, { k: 'work_end', l: 'Fin de jornada', t: 'time' }, { k: 'followup_days', l: 'Días para seguimiento', t: 'number', min: 1 }, { k: 'inactivity_days', l: 'Días de inactividad (sin operaciones)', t: 'number', min: 1 }, { k: 'theme', l: 'Tema', t: 'select', o: ['light', 'dark'] }, { k: 'tz', l: 'Zona horaria', t: 'select', o: ['Europe/Madrid', 'Atlantic/Canary'] }, { k: 'notifications', l: 'Avisos dentro de la app (Hoy y contadores)', t: 'checkbox', full: true }, { k: 'auto_rules_on_open', l: 'Revisar automatizaciones al abrir la app (1 vez al día)', t: 'checkbox', full: true }];
  const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

  const T = {
    datos() {
      const p = P.profile();
      return `<div class="card"><h3>${icon('user')}Mis datos</h3><p class="small muted">Se usan en los guiones de llamada, los correos, WhatsApp y los informes.</p><form id="pf" class="fgrid">${PROFILE_F.map((f) => U.fieldHTML(f, p[f.k], !w())).join('')}${w() ? '<div class="mf full"><button class="btn primary">Guardar</button></div>' : ''}</form></div>
        <div class="card"><h3>${icon('shield')}Condiciones públicas del programa</h3><ul class="small">${C.PROGRAM.facts.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="small"><b>Requisito:</b> ${esc(C.PROGRAM.requirement)}</p><p class="xs muted">Fuente: <a href="${esc(C.PROGRAM.source)}" target="_blank" rel="noopener">${esc(C.PROGRAM.source)}</a>. La app no incluye TAE, intereses, comisiones ni tasas de aprobación porque no son públicas en esa fuente.</p></div>`;
    },
    plantillas() {
      const t = P.templates();
      const sec = (title, kind, obj, fields) => `<div class="card"><h3>${title}</h3><div class="list">${Object.entries(obj).map(([k, v]) => `<div class="item"><div class="grow"><b>${esc(v.label)}</b><small class="ellipsis">${esc((v.subject ? v.subject + ' — ' : '') + (v.text || v.body || '').slice(0, 110))}</small></div>${w() ? `<button class="btn sm" data-act="editTpl" data-kind="${kind}" data-k="${k}" data-fields="${fields}">${icon('edit')}Editar</button>` : ''}</div>`).join('')}</div></div>`;
      return `<div class="notice mb">Variables disponibles: <code>{clinica}</code> <code>{contacto}</code> <code>{comercial}</code> <code>{cargo}</code> <code>{telefono}</code> <code>{email}</code> <code>{enlace_alta}</code> <code>{sector}</code> <code>{municipio}</code> <code>{convenio}</code> <code>{condiciones_convenio}</code> <code>{documentacion_pendiente}</code>. Usa solo condiciones públicas o confirmadas.</div>
        ${sec(`${icon('phone')}Guiones de llamada`, 'call', t.call, 'text')}${sec(`${icon('mail')}Plantillas de correo`, 'email', t.email, 'subject,body')}${sec(`${icon('whatsapp')}Plantillas de WhatsApp`, 'whatsapp', t.whatsapp, 'text')}
        <div class="card"><h3>Firma de correo</h3><pre class="script">${esc(t.signature)}</pre>${w() ? `<button class="btn sm" data-act="editSig">${icon('edit')}Editar firma</button>` : ''}</div>`;
    },
    convenios() {
      const ags = P.agreements();
      const verifiedLabels = (a) => a.conditions.filter((x) => x.verified).map((x) => C.norm(x.label));
      const common = verifiedLabels(ags[0]).filter((l) => verifiedLabels(ags[1]).includes(l));
      return `${ags.map((a, ai) => `<div class="card"><div class="cardhead"><h3>${icon('shield')}${esc(a.name)} ${a.active ? U.pill('Activo', 'green') : U.pill('Desactivado', 'gray')}</h3>${w() ? `<button class="btn sm" data-act="agrToggle" data-k="${a.key}">${a.active ? 'Desactivar' : 'Activar'}</button>` : ''}</div>
        <p class="small muted">${D().clinics.filter((c) => c.segment === a.segment).length} clínicas en este convenio.</p>
        <h4>Condiciones</h4>${a.conditions.length ? `<div class="tablewrap"><table class="t"><thead><tr><th>Condición</th><th>Valor</th><th>Fuente / documento</th><th>Estado</th><th></th></tr></thead><tbody>${a.conditions.map((x, i) => `<tr><td>${esc(x.label)}</td><td>${esc(x.value)}</td><td class="small">${esc(x.source || '—')}</td><td>${x.verified ? U.pill('Confirmada', 'green') : U.pill('PENDIENTE DE CONFIRMAR', 'warn')}</td><td class="nowrap">${w() ? `<button class="btn sm ghost" data-act="agrCond" data-k="${a.key}" data-i="${i}" aria-label="Editar condición">${icon('edit')}</button><button class="btn sm ghost danger" data-act="agrCondDel" data-k="${a.key}" data-i="${i}" aria-label="Eliminar condición">${icon('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">Sin condiciones introducidas.</p>'}
        ${w() ? `<button class="btn sm mt" data-act="agrCond" data-k="${a.key}">${icon('plus')}Añadir condición</button>` : ''}
        <h4 class="mt">Documentos del convenio</h4>${D().documents.filter((d) => d.agreement === a.key).map(P.docItem).join('') || '<p class="small muted">Sin documentos.</p>'}${w() ? `<button class="btn sm" data-act="agrDoc" data-k="${a.key}">${icon('upload')}Adjuntar documento</button>` : ''}
        <h4 class="mt">Notas</h4><p class="small pre">${esc(a.notes || '—')}</p>${w() ? `<button class="btn sm" data-act="agrNotes" data-k="${a.key}">${icon('edit')}Editar notas</button>` : ''}</div>`).join('')}
        <div class="card"><h3>${icon('alert')}CONDICIONES PENDIENTES DE CONFIRMAR</h3>${ags.map((a) => { const items = a.pending.concat(a.conditions.filter((x) => !x.verified).map((x) => `${x.label}: ${x.value} (sin confirmar)`)); return `<h4>${esc(a.name)}</h4>${items.length ? `<ul class="small">${items.map((p, i) => `<li>${esc(p)}${w() && i < a.pending.length ? ` <button class="btn sm ghost" data-act="agrPendDel" data-k="${a.key}" data-i="${i}" aria-label="Quitar pendiente">${icon('x')}</button>` : ''}</li>`).join('')}</ul>` : '<p class="small muted">Nada pendiente.</p>'}${w() ? `<button class="btn sm" data-act="agrPend" data-k="${a.key}">${icon('plus')}Añadir pendiente</button>` : ''}`; }).join('')}</div>
        <div class="card"><h3>Comparativa</h3>${common.length ? `<table class="t"><thead><tr><th>Condición</th>${ags.map((a) => `<th>${esc(a.name)}</th>`).join('')}</tr></thead><tbody>${common.map((l) => `<tr><td>${esc(ags[0].conditions.find((x) => C.norm(x.label) === l).label)}</td>${ags.map((a) => `<td>${esc(a.conditions.find((x) => x.verified && C.norm(x.label) === l).value)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="small muted">La comparativa solo aparece cuando ambos convenios tienen la misma condición confirmada con datos oficiales.</p>'}</div>`;
    },
    preferencias() {
      const p = P.prefs();
      return `<div class="card"><h3>${icon('settings')}Preferencias</h3><form id="prf" class="fgrid">${PREF_F.map((f) => U.fieldHTML(f, p[f.k], !w())).join('')}
        <div class="fld full"><label>Días laborables</label><div class="gap">${DAYS.map((d, i) => `<label class="gap small"><input type="checkbox" name="wd" value="${i + 1}" ${p.work_days.includes(i + 1) ? 'checked' : ''} ${w() ? '' : 'disabled'}>${d}</label>`).join('')}</div></div>
        <div class="fld full help">Avisos del dispositivo: actívalos en Configuración › Sistema. Funcionan con la app abierta o en segundo plano reciente; con la app cerrada del todo no llegan.</div>${w() ? '<div class="mf full"><button class="btn primary">Guardar preferencias</button></div>' : ''}</form></div>`;
    },
    rgpd() {
      const nc = D().clinics.filter((c) => c.no_contact || c.stage === 'No contactar');
      const reqs = D().requests.slice().sort((a, b) => (b.at || '').localeCompare(a.at || ''));
      const audit = D().audit.slice().sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, 50);
      return `<div class="card"><h3>${icon('shield')}Protección de datos (RGPD y LSSI)</h3><ul class="small"><li>Se tratan solo <b>datos profesionales de contacto</b> de clínicas. <b>Nunca datos de pacientes.</b></li><li>Base legal por defecto: interés legítimo en la prospección B2B (art. 6.1.f RGPD), documentada en cada ficha junto al <b>origen</b> del dato.</li><li>Las comunicaciones comerciales por correo electrónico a personas físicas pueden requerir consentimiento previo según el art. 21 LSSI: valóralo antes de usar plantillas de correo con nuevas captaciones.</li><li>«NO CONTACTAR» bloquea llamadas, correos y WhatsApp en toda la aplicación y queda registrado con motivo y fecha.</li></ul>
        <p class="legalnote">Nota: esta configuración es una ayuda técnica y no sustituye la revisión por el delegado de protección de datos o el departamento legal de Pepper.</p></div>
        <div class="card"><div class="cardhead"><h3>Solicitudes de derechos (${reqs.length})</h3>${w() ? `<button class="btn sm primary" data-act="newRequest">${icon('plus')}Registrar solicitud</button>` : ''}</div>${reqs.length ? `<div class="tablewrap"><table class="t"><thead><tr><th>Fecha</th><th>Tipo</th><th>Clínica / solicitante</th><th>Estado</th><th>Notas</th><th></th></tr></thead><tbody>${reqs.map((r) => `<tr><td>${fmtDate(r.date)}</td><td>${esc(r.type)}</td><td>${esc(r.clinic_id ? P.clinicName(r.clinic_id) : r.who || '')}</td><td>${U.pill(r.status, r.status === 'Cerrada' ? 'green' : 'warn')}</td><td class="small">${esc(r.notes || '')}</td><td>${w() && r.status !== 'Cerrada' ? `<button class="btn sm" data-act="closeRequest" data-id="${esc(r.id)}">Cerrar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">Sin solicitudes.</p>'}</div>
        <div class="card"><h3>Acciones sobre los datos de una clínica</h3><div class="fgrid"><div class="fld full"><label for="rg_c">Clínica</label><select id="rg_c"><option value="">— Elige una clínica —</option>${D().clinics.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div></div>
          <div class="gap mt"><button class="btn" data-act="rgpdExport">${icon('download')}Exportar sus datos (acceso/portabilidad)</button><button class="btn" data-act="rgpdRectify">${icon('edit')}Rectificar (abrir ficha)</button>${w() ? `<button class="btn" data-act="rgpdNoContact">${icon('lock')}Marcar NO CONTACTAR</button>` : ''}${adm() ? `<button class="btn danger" data-act="rgpdAnonymize">${icon('trash')}Anonimizar (supresión)</button>` : ''}</div>
          <p class="xs muted mt">Anonimizar borra contactos, notas, documentos y tareas, y deja un registro mínimo de exclusión (CIF, teléfono general y marca NO CONTACTAR) para no volver a contactar ni reimportar la clínica. Solo administradores.</p></div>
        <div class="card"><h3>Clínicas en NO CONTACTAR (${nc.length})</h3>${nc.length ? `<div class="list">${nc.map((c) => `<div class="item click" data-act="openClinic" data-id="${esc(c.id)}" role="button" tabindex="0"><div class="grow"><b>${esc(c.name)}</b><small>${esc(c.no_contact_reason || 'Sin motivo')} · ${c.no_contact_at ? fmtDateTime(c.no_contact_at) : ''}</small></div></div>`).join('')}</div>` : '<p class="small muted">Ninguna.</p>'}</div>
        <div class="card"><h3>Registro de auditoría (últimos 50)</h3>${audit.length ? `<table class="t"><tbody>${audit.map((a) => `<tr><td class="nowrap small">${fmtDateTime(a.at)}</td><td class="small">${esc(a.by)}</td><td><b class="small">${esc(a.action)}</b></td><td class="small">${esc(a.detail)}</td></tr>`).join('')}</tbody></table>` : '<p class="small muted">Sin entradas.</p>'}</div>`;
    },
    copias() {
      const n = S().COLLS.map((c) => `${c}: ${D()[c].length}`).join(' · ');
      return `<div class="card"><h3>${icon('download')}Exportar</h3><p class="small muted">${esc(n)}</p><div class="gap"><button class="btn primary" data-act="backupJSON">${icon('download')}Copia completa (JSON)</button><button class="btn" data-act="backupXLSX">${icon('download')}Todo a Excel</button><button class="btn" data-act="exportAllClinicsCSV">${icon('download')}Clínicas (CSV)</button><button class="btn" data-act="exportContactsCSV">${icon('download')}Contactos (CSV)</button><button class="btn" data-act="exportTasksCSV">${icon('download')}Tareas (CSV)</button><button class="btn" data-act="exportICS">${icon('calendar')}Agenda (.ics)</button></div>
        <p class="xs muted mt">Procedimiento recomendado: descarga una copia JSON cada semana y guárdala en una carpeta privada. ${S().mode === 'cloud' ? 'Supabase hace además copias diarias según tu plan (Database › Backups).' : 'En modo local, si borras los datos del navegador se pierde todo lo que no hayas exportado.'}</p></div>
        <div class="card"><h3>${icon('upload')}Restaurar</h3>${adm() ? `<p class="small muted">Se valida el archivo y se muestra una vista previa antes de escribir nada. El historial y la auditoría nunca se sustituyen: solo se añaden entradas que falten.</p><div class="fld"><label for="rs_f">Archivo de copia (.json)</label><input type="file" id="rs_f" accept=".json,application/json"></div><div id="rs_prev"></div>` : '<p class="small muted">Solo un administrador puede restaurar copias.</p>'}</div>
        ${S().mode === 'local' && adm() ? `<div class="card"><h3>Borrar datos de este navegador</h3><p class="small muted">Elimina todos los datos guardados en modo local. Exporta antes una copia.</p><button class="btn danger" data-act="resetLocal">${icon('trash')}Borrar datos locales</button></div>` : ''}`;
    },
    usuarios() {
      if (S().mode !== 'cloud') return `<div class="card"><h3>${icon('users')}Usuarios y roles</h3>${U.statusPill('PENDIENTE DE CONFIGURAR')}<p class="small mt">En modo local solo hay un usuario (este navegador). Con Supabase configurado podrás invitar usuarios con rol <b>administrador</b>, <b>editor</b> o <b>solo lectura</b>, aislados por espacio de trabajo con RLS.</p></div>`;
      return `<div class="card"><div class="cardhead"><h3>${icon('users')}Usuarios de «${esc(S().wsName)}»</h3>${adm() ? `<button class="btn sm primary" data-act="addMember">${icon('plus')}Añadir usuario</button>` : ''}</div><div id="members">${adm() ? '<p class="muted small">Cargando…</p>' : `<p class="small">Tu rol: <b>${esc(S().role)}</b>. Solo los administradores gestionan usuarios.</p>`}</div>
        <p class="xs muted mt">Para añadir a alguien, primero invítalo en Supabase › Authentication › Users › Invite user y después añádelo aquí con su rol.</p></div>
        <div class="card"><h3>Mi cuenta</h3><p class="small">${esc(S().user.email)}</p><div class="gap"><button class="btn" data-act="changePw">${icon('lock')}Cambiar contraseña</button><button class="btn" data-act="logout">${icon('logout')}Cerrar sesión</button></div></div>`;
    },
    sistema() {
      const cloud = S().mode === 'cloud';
      const row = (l, st, d) => `<div class="item"><div class="grow"><b>${l}</b><small>${d}</small></div>${U.statusPill(st)}</div>`;
      return `<div class="card"><h3>${icon('database')}Estado del sistema</h3><div class="list">
        ${row('Base de datos', cloud ? 'ACTIVA' : 'PENDIENTE DE CONFIGURAR', cloud ? `Supabase (Postgres) · espacio «${esc(S().wsName)}» · rol ${esc(S().role)}` : 'Modo local: datos solo en este navegador. Para activar Supabase: crea el proyecto, ejecuta sql/schema.sql y rellena config.js (ver README).')}
        ${row('Inicio de sesión', cloud ? 'ACTIVA' : 'PENDIENTE DE CONFIGURAR', cloud ? 'Supabase Auth (correo y contraseña, enlace mágico)' : 'Sin acceso protegido en modo local')}
        ${row('Sincronización entre dispositivos', cloud ? (S().realtime === 'SUBSCRIBED' ? 'ACTIVA' : 'NO VERIFICADO') : 'PENDIENTE DE CONFIGURAR', cloud ? `Supabase Realtime · estado: ${esc(S().realtime || 'conectando')}` : 'Requiere Supabase')}
        ${row('Archivos', cloud ? 'ACTIVA' : 'ACTIVA', cloud ? 'Supabase Storage, bucket privado «documentos»' : 'IndexedDB de este navegador (no sincroniza)')}
        ${row('Automatizaciones en la app', P.prefs().auto_rules_on_open ? 'ACTIVA' : 'PAUSADA', 'Reglas A–H al abrir la app, 1 vez al día')}
        ${row('Ejecución programada en servidor', P.serverActive() ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', cloud ? 'Supabase pg_cron + función «automatizacion», cada día a las 07:00' : 'Requiere Supabase')}
        ${row('Uso sin conexión', 'ACTIVA', 'La app se abre sin conexión (service worker). En modo nube los cambios sin conexión NO se guardan.')}
        ${row('Avisos en este dispositivo', P.notifState() === 'granted' ? 'ACTIVA' : 'PENDIENTE DE ACTIVAR', P.notifState() === 'granted' ? 'Avisos de tareas del día y con hora mientras la app esté abierta o en segundo plano reciente' : P.notifState() === 'no-soportado' ? 'Este navegador no los admite. En iPhone: instala la app en la pantalla de inicio (iOS 16.4+) y actívalos desde ella.' : 'Pulsa «Activar avisos» y acepta el permiso')}
        ${row('Avisos con la app cerrada (push)', 'PENDIENTE DE ACTIVAR', 'Necesitan un servicio de envío push con claves VAPID; no está montado')}</div>
        ${P.notifState() !== 'granted' && P.notifSupported() ? `<button class="btn primary mt" data-act="enableNotif">${icon('alert')}Activar avisos en este dispositivo</button>` : ''}${P.notifState() === 'granted' ? `<button class="btn mt" data-act="testNotif">${icon('alert')}Probar aviso</button>` : ''}
        ${cloud ? `<p class="xs muted mt">Proyecto Supabase: <code>${esc((window.PEPPER_CONFIG || {}).supabaseUrl || '')}</code>. Si borrar algo da error de permisos, ejecuta <code>sql/02-permisos-borrado.sql</code> en Supabase › SQL Editor.</p>` : ''}</div>
        <div class="card"><h3>${icon('phone')}Instalar en el iPhone</h3><ol class="steps"><li>Abre la dirección de la app en <b>Safari</b>.</li><li>Pulsa el botón <b>Compartir</b> y elige <b>Añadir a pantalla de inicio</b>.</li><li>Ábrela desde el icono de Pepper: se verá a pantalla completa.</li></ol></div>
        <div class="card"><h3>Marca</h3><p class="small">Logotipo, favicon y colores obtenidos de pepperfinance.es. Su uso en esta herramienta interna debe contar con la autorización de Pepper (ver docs/MARCA.md). Tipografía: Factor A si está instalada; si no, Inter / Helvetica.</p></div>`;
    },
  };

  const AFTER = {
    datos() {
      const f = document.getElementById('pf'); if (!f) return;
      f.onsubmit = async (e) => { e.preventDefault(); const v = U.readForm(f, PROFILE_F); if (!v.name) return toast('El nombre es obligatorio.', true); if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return toast('Correo no válido.', true); if (v.link && !/^https:\/\//.test(v.link)) return toast('El enlace debe empezar por https://', true); await S().saveSetting('profile', v); toast('Datos guardados.'); location.reload(); };
    },
    preferencias() {
      const f = document.getElementById('prf'); if (!f) return;
      f.onsubmit = async (e) => {
        e.preventDefault(); const v = U.readForm(f, PREF_F);
        v.work_days = [...f.querySelectorAll('[name=wd]:checked')].map((x) => +x.value);
        if (!(v.followup_days >= 1) || !(v.inactivity_days >= 1)) return toast('Los días deben ser 1 o más.', true);
        await S().saveSetting('prefs', { ...P.prefs(), ...v }); localStorage.removeItem('pp_theme'); P.app.theme = '';
        toast('Preferencias guardadas.'); location.reload();
      };
    },
    copias() {
      const fi = document.getElementById('rs_f'); if (!fi) return;
      fi.onchange = async () => {
        const box = document.getElementById('rs_prev');
        try {
          const payload = JSON.parse(await fi.files[0].text());
          const info = S().inspectBackup(payload);
          P._restore = payload;
          box.innerHTML = `<div class="notice ok mt">Copia válida del ${fmtDateTime(info.exported_at)}.</div><table class="t mt"><thead><tr><th>Colección</th><th class="num">En la copia</th><th class="num">Ya existen</th><th class="num">Ahora</th></tr></thead><tbody>${info.rows.map((r) => `<tr><td>${esc(r.c)}</td><td class="num">${r.n}</td><td class="num">${r.exist}</td><td class="num">${r.current}</td></tr>`).join('')}</tbody></table>
            <div class="gap mt"><button class="btn primary" data-act="restoreMerge">Fusionar con los datos actuales</button><button class="btn danger" data-act="restoreReplace">Sustituir los datos actuales</button></div>`;
        } catch (e) { box.innerHTML = `<div class="notice bad mt">ERROR — REQUIERE ATENCIÓN: ${esc(e.message)}. No se ha restaurado nada.</div>`; }
      };
    },
    async usuarios() {
      const box = document.getElementById('members'); if (!box || !adm() || S().mode !== 'cloud') return;
      try {
        const ms = await S().listMembers();
        box.innerHTML = `<div class="list">${ms.map((m) => `<div class="item"><div class="grow"><b>${esc(m.email)}</b><small>Alta ${fmtDate(String(m.created_at).slice(0, 10))}${m.last_sign_in_at ? ' · último acceso ' + fmtDateTime(m.last_sign_in_at) : ''}</small></div><select data-role="${esc(m.user_id)}" aria-label="Rol de ${esc(m.email)}">${['admin', 'editor', 'viewer'].map((r) => `<option value="${r}" ${m.role === r ? 'selected' : ''}>${{ admin: 'Administrador', editor: 'Editor', viewer: 'Solo lectura' }[r]}</option>`).join('')}</select>${m.user_id !== S().user.id ? `<button class="btn sm ghost danger" data-act="removeMember" data-id="${esc(m.user_id)}" aria-label="Quitar acceso">${icon('trash')}</button>` : ''}</div>`).join('')}</div>`;
        box.querySelectorAll('[data-role]').forEach((s) => (s.onchange = async () => { try { await S().setMemberRole(s.dataset.role, s.value); toast('Rol actualizado.'); } catch (e) { toast(e.message, true); P.rerender(); } }));
      } catch (e) { box.innerHTML = `<div class="notice bad">${esc(e.message)}</div>`; }
    },
  };

  /* ---------- Acciones ---------- */
  A.editTpl = async (el) => {
    const kind = el.dataset.kind, k = el.dataset.k, fields = el.dataset.fields.split(',');
    const cur = P.templates()[kind][k];
    const base = { call: C.CALL_SCRIPTS, email: C.EMAIL_TEMPLATES, whatsapp: C.WHATSAPP_TEMPLATES }[kind][k];
    const m = U.overlay(`<h2>${esc(cur.label)}</h2><form class="fgrid">${fields.map((f) => `<div class="fld full"><label for="tp_${f}">${{ text: 'Texto', subject: 'Asunto', body: 'Mensaje' }[f]}</label>${f === 'subject' ? `<input id="tp_${f}" name="${f}" value="${esc(cur[f])}">` : `<textarea id="tp_${f}" name="${f}" style="min-height:260px">${esc(cur[f])}</textarea>`}</div>`).join('')}
      <div class="mf full">${base ? '<button type="button" class="btn" data-x="reset">Restaurar original</button><div class="grow"></div>' : ''}<button type="button" class="btn" data-x="no">Cancelar</button><button class="btn primary">Guardar</button></div></form>`, { wide: true });
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x=no]').onclick = m.close;
    const save = async (vals) => { const t = S().setting('templates') || {}; const kk = { ...(t[kind] || {}) }; if (vals) kk[k] = { ...(kk[k] || {}), ...vals }; else delete kk[k]; await S().saveSetting('templates', { ...t, [kind]: kk }); m.close(); toast('Plantilla guardada.'); P.rerender(); };
    const rs = m.ov.querySelector('[data-x=reset]'); if (rs) rs.onclick = () => save(null);
    f.onsubmit = (e) => { e.preventDefault(); const v = {}; fields.forEach((x) => (v[x] = f[x].value)); if (fields.some((x) => !v[x].trim())) return toast('El texto no puede estar vacío.', true); save(v); };
  };
  A.editSig = async () => { const v = await U.ask('Firma de correo', { label: 'Firma (admite variables)', value: P.templates().signature, textarea: true, required: true }); if (v === null) return; const t = S().setting('templates') || {}; await S().saveSetting('templates', { ...t, signature: '\n\n' + v.replace(/^\s+/, '') }); toast('Firma guardada.'); P.rerender(); };

  const saveAgr = async (key, fn) => { const s = S().setting('agreements') || { items: [] }; const items = P.agreements().map((a) => ({ ...a })); const a = items.find((x) => x.key === key); fn(a); await S().saveSetting('agreements', { ...s, items }); await S().audit('convenio', `${a.name} actualizado`); P.rerender(); };
  A.agrToggle = (el) => saveAgr(el.dataset.k, (a) => { a.active = !a.active; toast(`${a.name} ${a.active ? 'activado' : 'desactivado'}.`); });
  A.agrCond = (el) => {
    const a = P.agreements().find((x) => x.key === el.dataset.k), i = el.dataset.i;
    const cur = i !== undefined ? a.conditions[+i] : { verified: false };
    const F = [{ k: 'label', l: 'Condición (p. ej. «Comisión para la clínica»)', t: 'text', req: true, full: true }, { k: 'value', l: 'Valor', t: 'text', req: true, full: true }, { k: 'source', l: 'Fuente (documento, correo, fecha)', t: 'text', full: true }, { k: 'verified', l: 'Confirmada por escrito con datos oficiales', t: 'checkbox', full: true }];
    const m = U.overlay(`<h2>Condición · ${esc(a.name)}</h2><form class="fgrid">${F.map((f) => U.fieldHTML(f, cur[f.k])).join('')}<div class="fld full help">Marca «confirmada» solo si tienes la condición por escrito de Pepper o del convenio. Solo las confirmadas se usan en guiones y correos.</div><div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => { e.preventDefault(); const v = U.readForm(f, F); if (!v.label || !v.value) return toast('Indica la condición y su valor.', true); if (v.verified && !v.source) return toast('Indica la fuente para marcarla como confirmada.', true); await saveAgr(a.key, (x) => { if (i !== undefined) x.conditions[+i] = v; else x.conditions.push(v); }); m.close(); toast('Condición guardada.'); };
  };
  A.agrCondDel = async (el) => { if (!(await U.confirmBox('¿Eliminar esta condición?', { ok: 'Eliminar', danger: true }))) return; await saveAgr(el.dataset.k, (a) => a.conditions.splice(+el.dataset.i, 1)); };
  A.agrPend = async (el) => { const v = await U.ask('Añadir pendiente', { label: 'Qué falta por confirmar', required: true }); if (v) await saveAgr(el.dataset.k, (a) => a.pending.push(v)); };
  A.agrPendDel = (el) => saveAgr(el.dataset.k, (a) => a.pending.splice(+el.dataset.i, 1));
  A.agrNotes = async (el) => { const a = P.agreements().find((x) => x.key === el.dataset.k); const v = await U.ask(`Notas · ${a.name}`, { label: 'Notas', value: a.notes, textarea: true }); if (v !== null) await saveAgr(a.key, (x) => (x.notes = v)); };
  A.agrDoc = (el) => P.attachDialog({ agreement: el.dataset.k });

  A.enableNotif = async () => { await P.enableNotif(); toast('Avisos activados en este dispositivo.'); P.rerender(); };
  A.testNotif = async () => { const ok = await P.notify('Prueba de aviso', 'Así te llegarán los recordatorios de tareas.', 'prueba-' + Date.now()); toast(ok ? 'Aviso enviado.' : 'No se pudo mostrar el aviso.', !ok); };

  /* RGPD */
  const selClinic = () => { const id = document.getElementById('rg_c')?.value; const c = id && S().find('clinics', id); if (!c) throw new Error('Elige primero una clínica.'); return c; };
  P.clinicDataExport = (c) => ({ exported_at: new Date().toISOString(), purpose: 'Derecho de acceso / portabilidad', clinic: c, activities: D().activities.filter((x) => x.clinic_id === c.id), tasks: D().tasks.filter((x) => x.clinic_id === c.id), operations: D().operations.filter((x) => x.clinic_id === c.id), documents: D().documents.filter((x) => x.clinic_id === c.id).map(({ path, ...x }) => x), history: D().history.filter((x) => x.clinic_id === c.id), requests: D().requests.filter((x) => x.clinic_id === c.id) });
  A.rgpdExport = async () => { const c = selClinic(); P.download(`datos-${c.name.replace(/[^\w]+/g, '_')}-${P.today()}.json`, JSON.stringify(P.clinicDataExport(c), null, 2), 'application/json'); await S().audit('rgpd', `Exportación de datos: ${c.name}`); };
  A.rgpdRectify = () => { const c = selClinic(); P.openClinic(c.id, 'datos'); };
  A.rgpdNoContact = async () => {
    const c = selClinic();
    const r = await U.ask('Marcar NO CONTACTAR', { label: `Motivo para «${c.name}»`, required: true });
    if (!r) return;
    await P.saveClinic({ ...JSON.parse(JSON.stringify(c)), no_contact: true, no_contact_reason: r, no_contact_at: new Date().toISOString() });
    await P.log(c.id, 'rgpd', `Marcada NO CONTACTAR: ${r}`); await S().audit('rgpd', `NO CONTACTAR: ${c.name} (${r})`);
    toast('Marcada como NO CONTACTAR.'); P.rerender();
  };
  P.anonymize = async (c) => {
    const short = c.id.slice(-6);
    const pc = C.primaryContact(c);
    const rec = { ...P.newClinic(), id: c.id, created_at: c.created_at, name: `Registro de exclusión ${short}`, cif: c.cif || '', phone: c.phone || pc?.phone || '', sector: c.sector, segment: c.segment, province: c.province, region: c.region, stage: 'No contactar', no_contact: true, no_contact_reason: 'Supresión de datos (RGPD). Registro mínimo para no volver a contactar.', no_contact_at: new Date().toISOString(), source: 'Anonimizada', legal_basis: 'Obligación de respetar la oposición/supresión (registro mínimo)', anonymized_at: new Date().toISOString(), owner: '', contacts: [], affiliation: { form_sent_at: '', docs_pending: [], started_at: '', active_at: '', pepper_id: '', notes: '' } };
    await S().save('clinics', rec);
    for (const a of D().activities.filter((x) => x.clinic_id === c.id)) await S().save('activities', { id: a.id, clinic_id: c.id, type: a.type, at: a.at, status: a.status, outcome: a.outcome, notes: '', anonymized: true });
    for (const t of D().tasks.filter((x) => x.clinic_id === c.id)) await S().remove('tasks', t.id);
    for (const d of D().documents.filter((x) => x.clinic_id === c.id)) await S().removeDoc(d).catch(() => S().remove('documents', d.id));
    for (const h of D().history.filter((x) => x.clinic_id === c.id)) await S().save('history', { ...h, summary: h.kind === 'fase' ? h.summary : `[${h.kind}] contenido anonimizado`, changes: [], reason: h.reason ? '[anonimizado]' : '' });
    await P.log(c.id, 'rgpd', 'Datos anonimizados por solicitud de supresión');
    await S().audit('rgpd', `Anonimización: ${c.id}`);
    P.bump();
    return rec;
  };
  A.rgpdAnonymize = async () => {
    const c = selClinic();
    if (!(await U.confirmBox(`¿Anonimizar «${c.name}»? Se borran contactos, notas, documentos y tareas. Queda un registro mínimo de exclusión. No se puede deshacer.`, { ok: 'Anonimizar', danger: true }))) return;
    await P.anonymize(c); toast('Clínica anonimizada.'); P.rerender();
  };
  A.newRequest = () => {
    const F = [{ k: 'type', l: 'Tipo de derecho', t: 'select', o: C.RGPD_REQUESTS }, { k: 'date', l: 'Fecha de recepción', t: 'date' }, { k: 'who', l: 'Solicitante (nombre / correo)', t: 'text' }, { k: 'notes', l: 'Notas', t: 'textarea', full: true }];
    const cl = D().clinics.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const m = U.overlay(`<h2>Registrar solicitud de derechos</h2><form class="fgrid"><div class="fld full"><label for="rq_c">Clínica</label><select id="rq_c" name="clinic_id"><option value="">— Ninguna / no identificada —</option>${cl.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div>${F.map((f) => U.fieldHTML(f, f.k === 'date' ? P.today() : '')).join('')}<div class="fld full help">Plazo general de respuesta: un mes desde la recepción (art. 12.3 RGPD).</div><div class="mf full"><button type="button" class="btn" data-x>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
    const f = m.ov.querySelector('form'); m.ov.querySelector('[data-x]').onclick = m.close;
    f.onsubmit = async (e) => { e.preventDefault(); const v = U.readForm(f, F); v.clinic_id = f.clinic_id.value; await S().save('requests', { id: P.uid('rq'), ...v, status: 'Abierta', at: new Date().toISOString(), by: S().user?.name }); if (v.clinic_id) await P.log(v.clinic_id, 'rgpd', `Solicitud de ${v.type} registrada`); await S().audit('rgpd', `Solicitud de ${v.type}`); m.close(); toast('Solicitud registrada.'); P.rerender(); };
  };
  A.closeRequest = async (el) => { const r = S().find('requests', el.dataset.id); const n = await U.ask('Cerrar solicitud', { label: 'Cómo se ha atendido', textarea: true, required: true }); if (!n) return; await S().save('requests', { ...r, status: 'Cerrada', closed_at: new Date().toISOString(), notes: (r.notes ? r.notes + '\n' : '') + 'Cierre: ' + n }); toast('Solicitud cerrada.'); P.rerender(); };

  /* Copias */
  A.backupJSON = async () => { P.download(`copia-pepper-crm-${P.today()}.json`, JSON.stringify(S().exportAll(), null, 1), 'application/json'); await S().audit('copia', 'Copia JSON descargada'); };
  A.backupXLSX = () => {
    if (!window.XLSX) throw new Error('La librería de Excel no se ha cargado.');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([P.CLINIC_COLS.map((x) => x[0]), ...D().clinics.map((c) => P.CLINIC_COLS.map(([, k]) => (typeof k === 'function' ? k(c) : c[k] ?? '')))]), 'Clínicas');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Clínica', 'Nombre', 'Cargo', 'Teléfono', 'Móvil', 'Correo', 'Principal'], ...contactRows()]), 'Contactos');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fecha', 'Clínica', 'Tipo', 'Resultado', 'Estado', 'Notas', 'Por'], ...D().activities.map((a) => [a.at, P.clinicName(a.clinic_id), a.type, a.outcome || '', a.status || '', a.notes || '', a.by || ''])]), 'Actividad');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Tarea', 'Tipo', 'Fecha', 'Estado', 'Clínica'], ...D().tasks.map((t) => [t.title, t.type, t.due || '', t.done ? 'Completada' : 'Pendiente', t.clinic_id ? P.clinicName(t.clinic_id) : ''])]), 'Tareas');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fecha', 'Clínica', 'Importe', 'Estado', 'Tratamiento', 'Referencia'], ...D().operations.map((o) => [o.date, P.clinicName(o.clinic_id), +o.amount, o.status, o.category || '', o.ref || ''])]), 'Operaciones');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Fecha', 'Clínica', 'Tipo', 'Resumen', 'Por'], ...D().history.map((h) => [h.at, P.clinicName(h.clinic_id), h.kind, h.summary, h.by || ''])]), 'Historial');
    XLSX.writeFile(wb, `crm-pepper-${P.today()}.xlsx`);
  };
  const contactRows = () => D().clinics.flatMap((c) => (c.contacts || []).map((x) => [c.name, x.name || '', x.role || '', x.phone || '', x.mobile || '', x.email || '', x.primary ? 'Sí' : '']));
  A.exportAllClinicsCSV = () => P.exportClinics(D().clinics);
  A.exportContactsCSV = () => P.download(`contactos-${P.today()}.csv`, P.toCSV(['Clínica', 'Nombre', 'Cargo', 'Teléfono', 'Móvil', 'Correo', 'Principal'].map((l, i) => ({ label: l, get: (r) => r[i] })), contactRows()), 'text/csv');
  A.restoreMerge = async () => { await S().importAll(P._restore, { replace: false }); toast('Copia fusionada.'); P.refresh(); };
  A.restoreReplace = async () => { if (!(await U.confirmBox('Se borrarán los registros actuales que no estén en la copia (salvo historial y auditoría). ¿Continuar?', { ok: 'Sustituir', danger: true }))) return; await S().importAll(P._restore, { replace: true }); toast('Copia restaurada.'); P.refresh(); };
  A.resetLocal = async () => { if (!(await U.confirmBox('¿Borrar TODOS los datos de este navegador? No se puede deshacer.', { ok: 'Borrar todo', danger: true }))) return; S().resetLocal(); location.reload(); };

  /* Usuarios */
  A.addMember = async () => {
    const email = await U.ask('Añadir usuario', { label: 'Correo (ya invitado en Supabase)', required: true });
    if (!email) return;
    const m = U.overlay(`<h2>Rol de ${esc(email)}</h2><div class="sheet">${[['editor', 'Editor (crea y modifica)'], ['viewer', 'Solo lectura'], ['admin', 'Administrador']].map(([k, l]) => `<button class="btn" data-r="${k}">${l}</button>`).join('')}</div><div class="mf"><button class="btn ghost" data-x>Cancelar</button></div>`);
    m.ov.querySelector('[data-x]').onclick = m.close;
    m.ov.querySelectorAll('[data-r]').forEach((b) => (b.onclick = async () => { try { await S().addMember(email, b.dataset.r); m.close(); toast('Usuario añadido.'); P.rerender(); } catch (e) { toast(e.message, true); } }));
  };
  A.removeMember = async (el) => { if (!(await U.confirmBox('¿Quitar el acceso a este usuario?', { ok: 'Quitar', danger: true }))) return; await S().removeMember(el.dataset.id); toast('Acceso retirado.'); P.rerender(); };
})();
