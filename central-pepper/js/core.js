/* Núcleo puro (sin DOM): catálogos, reglas de negocio, puntuación, automatizaciones y duplicados.
 * Se usa en el navegador (window.P.core) y en Node (pruebas y ejecutor programado). */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else { root.P = root.P || {}; root.P.core = core; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  /* ---------- Territorio ---------- */
  const REGIONS = {
    'Andalucía': ['Almería', 'Cádiz', 'Córdoba', 'Granada', 'Huelva', 'Jaén', 'Málaga', 'Sevilla'],
    'Aragón': ['Huesca', 'Teruel', 'Zaragoza'],
    'Asturias': ['Asturias'],
    'Illes Balears': ['Illes Balears'],
    'Canarias': ['Las Palmas', 'Santa Cruz de Tenerife'],
    'Cantabria': ['Cantabria'],
    'Castilla-La Mancha': ['Albacete', 'Ciudad Real', 'Cuenca', 'Guadalajara', 'Toledo'],
    'Castilla y León': ['Ávila', 'Burgos', 'León', 'Palencia', 'Salamanca', 'Segovia', 'Soria', 'Valladolid', 'Zamora'],
    'Cataluña': ['Barcelona', 'Girona', 'Lleida', 'Tarragona'],
    'Comunitat Valenciana': ['Alicante', 'Castellón', 'Valencia'],
    'Extremadura': ['Badajoz', 'Cáceres'],
    'Galicia': ['A Coruña', 'Lugo', 'Ourense', 'Pontevedra'],
    'Comunidad de Madrid': ['Madrid'],
    'Región de Murcia': ['Murcia'],
    'Navarra': ['Navarra'],
    'País Vasco': ['Álava', 'Bizkaia', 'Gipuzkoa'],
    'La Rioja': ['La Rioja'],
    'Ceuta': ['Ceuta'],
    'Melilla': ['Melilla'],
  };
  const REGION_NAMES = Object.keys(REGIONS);
  const PROVINCES = [].concat(...Object.values(REGIONS)).sort((a, b) => a.localeCompare(b, 'es'));
  const PROV_REGION = {};
  REGION_NAMES.forEach((r) => REGIONS[r].forEach((p) => (PROV_REGION[p] = r)));
  const CP_PROV = ['', 'Álava', 'Albacete', 'Alicante', 'Almería', 'Ávila', 'Badajoz', 'Illes Balears', 'Barcelona', 'Burgos', 'Cáceres', 'Cádiz', 'Castellón', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa', 'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'La Rioja', 'Lugo', 'Madrid', 'Málaga', 'Murcia', 'Navarra', 'Ourense', 'Asturias', 'Palencia', 'Las Palmas', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife', 'Cantabria', 'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza', 'Ceuta', 'Melilla'];
  const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const PROV_ALIAS = { alava: 'Álava', araba: 'Álava', vizcaya: 'Bizkaia', guipuzcoa: 'Gipuzkoa', 'la coruna': 'A Coruña', coruna: 'A Coruña', baleares: 'Illes Balears', 'islas baleares': 'Illes Balears', gerona: 'Girona', lerida: 'Lleida', orense: 'Ourense', castello: 'Castellón', 'castellon de la plana': 'Castellón', alacant: 'Alicante', valencia: 'Valencia', 'tenerife': 'Santa Cruz de Tenerife', 'gran canaria': 'Las Palmas' };
  const REGION_ALIAS = { madrid: 'Comunidad de Madrid', murcia: 'Región de Murcia', 'comunidad valenciana': 'Comunitat Valenciana', valenciana: 'Comunitat Valenciana', baleares: 'Illes Balears', 'islas baleares': 'Illes Balears', catalunya: 'Cataluña', euskadi: 'País Vasco', 'principado de asturias': 'Asturias', 'comunidad foral de navarra': 'Navarra', 'castilla la mancha': 'Castilla-La Mancha', 'castilla leon': 'Castilla y León' };
  function provinceFromCP(cp) {
    const m = /^\s*(\d{5})\s*$/.exec(String(cp ?? '').padStart(5, '0'));
    if (!m) return '';
    return CP_PROV[+m[1].slice(0, 2)] || '';
  }
  function canonProvince(p) {
    const n = norm(p);
    if (!n) return '';
    return PROVINCES.find((x) => norm(x) === n) || PROV_ALIAS[n] || '';
  }
  function canonRegion(r) {
    const n = norm(r).replace(/-/g, ' ');
    if (!n) return '';
    return REGION_NAMES.find((x) => norm(x).replace(/-/g, ' ') === n) || REGION_ALIAS[n] || '';
  }
  /** Clasifica territorio: el código postal manda; si no, provincia; si no, comunidad indicada. */
  function classifyTerritory(c) {
    const fromCP = provinceFromCP(c.cp);
    const province = fromCP || canonProvince(c.province) || '';
    const region = province ? PROV_REGION[province] : canonRegion(c.region);
    return { province, region: region || '' };
  }
  /* Proyección usada para el mapa (misma que la geometría de spain-map.js). Canarias va desplazada al recuadro. */
  function project(lat, lon) {
    lat = +lat; lon = +lon;
    if (!isFinite(lat) || !isFinite(lon)) return null;
    const canary = lat < 30 && lon < -12;
    if (canary) { lon += 6.2; lat += 7.4; }
    const inSpain = canary || (lat > 35 && lat < 44.2 && lon > -9.6 && lon < 4.6);
    if (!inSpain) return null;
    return [164 + (lon + 9.3) * 61.33, (43.79 - lat) * 80.06];
  }

  /* ---------- Catálogos CENTRAL PEPPER 4.0 — National Business Development ---------- */

  /* Sectores ampliados (todos los negocios financiables con Pepper) */
  const SECTORS = [
    'Dental', 'Audiología', 'Óptica', 'Optometría', 'Medicina Estética', 'Estética', // salud
    'Muebles y Hogar', 'Colchones', 'Decoración', 'Equipamiento del Hogar',           // hogar
    'Telecomunicaciones', 'Tecnología', 'Electrónica',                                // tech
    'Joyería y Complementos', 'Automoción',                                           // otros
    'Otros',
  ];

  const SECTOR_ICON = {
    Dental: '🦷', Audiología: '👂', Óptica: '👓', Optometría: '🔍', 'Medicina Estética': '💉', Estética: '✨',
    'Muebles y Hogar': '🛋️', Colchones: '🛏️', Decoración: '🏠', 'Equipamiento del Hogar': '⚙️',
    Telecomunicaciones: '📡', Tecnología: '💻', Electrónica: '📱',
    'Joyería y Complementos': '💎', Automoción: '🚗', Otros: '🏪',
  };
  const SECTOR_COLOR = {
    Dental: '#4FC3F7', Audiología: '#FFD54F', Óptica: '#A5D6A7', Optometría: '#80DEEA', 'Medicina Estética': '#F48FB1', Estética: '#CE93D8',
    'Muebles y Hogar': '#FFCC80', Colchones: '#A5D6A7', Decoración: '#EF9A9A', 'Equipamiento del Hogar': '#B0BEC5',
    Telecomunicaciones: '#90CAF9', Tecnología: '#80CBC4', Electrónica: '#CE93D8',
    'Joyería y Complementos': '#FFF59D', Automoción: '#FFAB91', Otros: '#CFD8DC',
  };

  const SECTOR_GROUPS = {
    Salud: ['Dental', 'Audiología', 'Óptica', 'Optometría', 'Medicina Estética', 'Estética'],
    Hogar: ['Muebles y Hogar', 'Colchones', 'Decoración', 'Equipamiento del Hogar'],
    Tecnología: ['Telecomunicaciones', 'Tecnología', 'Electrónica'],
    Otros: ['Joyería y Complementos', 'Automoción', 'Otros'],
  };

  const SPECIALTIES = {
    Dental: ['Implantología', 'Ortodoncia', 'Ortodoncia invisible', 'Estética dental', 'Periodoncia', 'Endodoncia', 'Prótesis', 'Odontopediatría', 'Cirugía oral'],
    'Audiología': ['Audífonos', 'Implantes auditivos', 'Acúfenos', 'Audiología infantil'],
    'Óptica': ['Gafas graduadas', 'Lentes de contacto', 'Baja visión'],
    'Optometría': ['Contactología', 'Terapia visual', 'Ortoqueratología'],
    'Medicina Estética': ['Medicina estética', 'Cirugía plástica', 'Dermatología estética', 'Láser médico'],
    'Estética': ['Estética facial', 'Capilar', 'Corporal', 'Depilación láser', 'Uñas'],
    'Muebles y Hogar': ['Sofás', 'Dormitorios', 'Cocinas', 'Baños', 'Jardín'],
    'Colchones': ['Colchones viscoelásticos', 'Bases y somieres', 'Almohadas'],
    'Decoración': ['Iluminación', 'Textil hogar', 'Cuadros', 'Alfombras'],
    'Equipamiento del Hogar': ['Electrodomésticos', 'Climatización', 'Calefacción'],
    'Telecomunicaciones': ['Móviles', 'Internet', 'TV', 'Empresas'],
    'Tecnología': ['Ordenadores', 'Tablets', 'Accesorios', 'Gaming'],
    'Electrónica': ['Audio', 'Fotografía', 'Drones', 'Wearables'],
    'Joyería y Complementos': ['Joyería', 'Relojería', 'Bisutería'],
    'Automoción': ['Coches', 'Motos', 'Recambios', 'Accesorios'],
    Otros: ['Animales', 'Música', 'Deporte', 'Otro'],
  };

  /* Pipeline comercial nacional — 16 etapas */
  const STAGES = [
    'Identificado', 'Pendiente de contacto', 'Primer contacto realizado', 'Contacto efectivo',
    'Presentación realizada', 'Interesado', 'Reunión concertada', 'Propuesta comercial',
    'Negociación', 'Documentación pendiente', 'Alta en proceso', 'Colaborador registrado',
    'Colaborador activado', 'Primera operación', 'Colaborador recurrente', 'Descartado',
  ];
  const ACTIVE_PIPELINE = ['Colaborador registrado', 'Colaborador activado', 'Primera operación', 'Colaborador recurrente'];
  const EXTRA_STATES = ['Pendiente de verificación', 'No contactar'];
  const ALL_STAGES = STAGES.concat(EXTRA_STATES);
  const STAGE_GROUP = {
    captacion: ['Identificado', 'Pendiente de contacto', 'Primer contacto realizado', 'Contacto efectivo'],
    negociacion: ['Presentación realizada', 'Interesado', 'Reunión concertada', 'Propuesta comercial', 'Negociación'],
    alta: ['Documentación pendiente', 'Alta en proceso'],
    activo: ['Colaborador registrado', 'Colaborador activado', 'Primera operación', 'Colaborador recurrente'],
    descartado: ['Descartado'],
  };

  /* Compatibilidad con código previo que usa STAGES de Pepper (clínicas de salud) */
  const STAGES_HEALTH = ['Prospecto', 'Contactada', 'Interesada', 'Cumple requisitos', 'Formulario enviado', 'Documentación pendiente', 'Afiliación en curso', 'Alta activa', 'Primera operación', 'Activa recurrente'];

  const SEGMENTS = ['Nueva captación', 'Cliente Pepper', 'Convenio Strongman', 'Convenio Phibo', 'Referido', 'Reactivación'];
  const BUSINESS_TYPES = ['Independiente', 'Franquicia', 'Cadena propia', 'Grupo empresarial', 'Cooperativa'];
  const PRIORITIES = ['Estratégica', 'Alta', 'Media', 'Baja'];
  const INTEREST_LEVELS = ['Sin definir', 'Ninguno', 'Bajo', 'Medio', 'Alto', 'Muy alto'];
  const ACTIVITY_TYPES = ['Llamada', 'Correo', 'WhatsApp', 'Visita', 'Reunión', 'Presentación', 'Seguimiento', 'Documentación', 'Recordatorio', 'Nota'];
  const CALL_OUTCOMES = ['Contestó', 'No contestó', 'Teléfono incorrecto', 'Interesado', 'No interesado', 'Solicita información', 'Llamar más adelante', 'Responsable ausente', 'Solicita correo', 'Solicita visita', 'Solicita reunión'];
  const OP_STATES = ['Solicitada', 'Aprobada', 'Financiada', 'Denegada', 'Cancelada'];
  const OP_COUNTED = ['Aprobada', 'Financiada'];
  const EVIDENCE = ['Pendiente', 'Declarado', 'Acreditado'];
  const DETECTION_STATES = ['Pendiente de revisión', 'Validado', 'Convertido en empresa', 'Duplicado', 'Descartado'];
  const RGPD_REQUESTS = ['Acceso', 'Rectificación', 'Supresión', 'Oposición', 'Limitación', 'Portabilidad'];
  const PROGRAM = {
    min: 150, max: 10000,
    facts: ['Financiación de 150 € a 10.000 € por operación', 'Solo con el DNI', '100 % digital', 'Cobro inmediato para la clínica (según las condiciones aplicables)', 'Desde móvil, tablet u ordenador', 'Más de 11.000 puntos de venta'],
    requirement: 'Basta uno: más de 3 años de actividad en el sector, o profesional responsable colegiado desde hace más de 3 años.',
    source: 'https://impulsatuclinica.netlify.app',
  };
  const PROFILE_DEFAULT = { name: 'José Gómez', title: 'Comercial · Pepper', phone: '679 510 923', email: 'jose.gomez@peppergroup.es', link: 'https://impulsatuclinica.netlify.app', company: 'Pepper' };
  const PREFS_DEFAULT = { work_start: '09:00', work_end: '19:00', work_days: [1, 2, 3, 4, 5], followup_days: 3, inactivity_days: 30, notifications: true, theme: 'light', tz: 'Europe/Madrid', auto_rules_on_open: true };

  /* ---------- Requisito de alta ---------- */
  /** Devuelve { result: 'CUMPLE'|'NO CUMPLE'|'PENDIENTE DE VERIFICAR', basis, detail } */
  function requirement(c) {
    const crit = [
      { k: 'Actividad en el sector', y: num(c.req_years_activity), ev: c.req_years_state || 'Pendiente' },
      { k: 'Profesional colegiado', y: num(c.req_collegiate_years), ev: c.req_collegiate_state || 'Pendiente' },
    ];
    const ok = (x) => x.y !== null && x.y > 3;
    const acc = crit.find((x) => ok(x) && x.ev === 'Acreditado');
    if (acc) return { result: 'CUMPLE', basis: 'Acreditado', detail: `${acc.k}: ${acc.y} años (acreditado)` };
    const dec = crit.find((x) => ok(x) && x.ev === 'Declarado');
    if (dec) return { result: 'PENDIENTE DE VERIFICAR', basis: 'Declarado', detail: `${dec.k}: ${dec.y} años declarados; falta acreditarlo` };
    const known = crit.filter((x) => x.y !== null && x.ev !== 'Pendiente');
    if (known.length === 2 && known.every((x) => !ok(x))) return { result: 'NO CUMPLE', basis: known.some((x) => x.ev === 'Declarado') ? 'Declarado' : 'Acreditado', detail: 'Ninguno de los dos criterios supera los 3 años' };
    return { result: 'PENDIENTE DE VERIFICAR', basis: 'Pendiente', detail: 'Faltan datos para comprobar el requisito' };
  }
  function num(v) { if (v === null || v === undefined || v === '') return null; const n = +String(v).replace(',', '.'); return isFinite(n) ? n : null; }

  /* ---------- Fechas ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayNum = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null; };
  const daysBetween = (a, b) => { const x = dayNum(a), y = dayNum(b); return x === null || y === null ? null : y - x; };
  const toLocalDate = (s) => { if (!s) return ''; if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s; const d = new Date(s); return isNaN(d) ? '' : isoDate(d); };

  /* ---------- Actividad derivada ---------- */
  function index(state) {
    const by = (arr, k) => { const m = {}; (arr || []).forEach((x) => { (m[x[k]] = m[x[k]] || []).push(x); }); return m; };
    return { acts: by(state.activities, 'clinic_id'), ops: by(state.operations, 'clinic_id'), tasks: by(state.tasks, 'clinic_id') };
  }
  function lastActivity(c, ix) { const a = (ix.acts[c.id] || []).map((x) => x.at).sort(); return toLocalDate(a[a.length - 1] || ''); }
  function countedOps(c, ix) { return (ix.ops[c.id] || []).filter((o) => OP_COUNTED.includes(o.status)); }
  function lastOperation(c, ix) { const a = countedOps(c, ix).map((o) => o.date).sort(); return a[a.length - 1] || ''; }
  const stageSince = (c) => toLocalDate(c.stage_at || c.created_at);
  const isConvenio = (c) => /Convenio/.test(c.segment || '');
  const contactable = (c) => !c.no_contact && c.stage !== 'No contactar' && c.stage !== 'Descartada';
  const primaryContact = (c) => (c.contacts || []).find((x) => x.primary) || (c.contacts || [])[0] || null;
  const phoneOf = (c) => { const p = primaryContact(c); return (p && (p.phone || p.mobile)) || c.phone || ''; };
  const emailOf = (c) => { const p = primaryContact(c); return (p && p.email) || c.email || ''; };

  /* ---------- Cadenas / franquicias y capitales (señales de alto volumen) ---------- */
  const CADENAS = ["vitaldent","dentalclinic","imident","clidenta","dentix","sanitas dental","mapfre dental","asisa dental","ilex dental","ortogal","clínica baviera","baviera","dental company","smile","clident","aspaen","dental mas","más dental","dentalia","clínica dental bonanova","ortoweb","orthotek","konectadent","briomedical","okident","dentimel","amplifon","gaes","kind hearing","audika","audiomerk","widex","phonak","general óptica","opticalia","multiópticas","visionlab","visionlens","alain afflelou","afflelou","hawkers","sun planet","cottet","dinóptica","visión plus","eurooptics","specsavers","idealaser","cione","clínicas rm","lc group","corporación dermoestética","clínicas origen","imq","iml"];
  const isCadena = (c) => {
    if (c.tags && (c.tags.cadena || c.tags.brand)) return true;
    const n = norm(c.name || '');
    return CADENAS.some((k) => n.includes(norm(k)));
  };
  const CAPITALES = new Set(['Madrid','Barcelona','Valencia','Sevilla','Zaragoza','Málaga','Murcia','Palma','Las Palmas de Gran Canaria','Bilbao','Alicante','Córdoba','Valladolid','Vigo','Gijón','Granada','Vitoria-Gasteiz','La Coruña','Santa Cruz de Tenerife','Oviedo','Pamplona','Almería','Cartagena','Burgos','Santander','Castellón de la Plana','Albacete','Logroño','Badajoz','Salamanca','Huelva','Jaén','León','Tarragona','Lleida','Girona','Cádiz','Lugo','Ourense','Palencia','Pontevedra','Segovia','Soria','Toledo','Teruel','Ávila','Cuenca','Guadalajara','Ciudad Real','Cáceres','Mérida','Ceuta','Melilla']);

  /* ---------- Puntuación de potencial 0-100 (no es una probabilidad) ---------- */

  function score(c, ix, today) {
    if (!contactable(c)) return { score: 0, parts: [{ label: 'No contactar / descartada', pts: 0 }] };
    const parts = [];
    const add = (label, pts) => { if (pts) parts.push({ label, pts: Math.round(pts) }); };
    const req = requirement(c);
    add('Requisito: ' + (req.result === 'CUMPLE' ? 'cumple (acreditado)' : req.result === 'NO CUMPLE' ? 'no cumple' : req.basis === 'Declarado' ? 'declarado, sin acreditar' : 'pendiente'), req.result === 'CUMPLE' ? 20 : req.result === 'NO CUMPLE' ? 0 : req.basis === 'Declarado' ? 12 : 6);
    add('Segmento: ' + (c.segment || 'sin segmento'), { 'Cliente Pepper': 18, 'Convenio Strongman': 14, 'Convenio Phibo': 14, 'Nueva captación': 5 }[c.segment] || 0);
    add('Sector: ' + (c.sector || 'sin sector'), { Dental: 10, 'Audiología': 8, 'Estética': 7, 'Óptica': 6, 'Optometría': 6 }[c.sector] || 2);
    /* ── Señales de alto volumen ── */
    if (isCadena(c)) add('Cadena o franquicia nacional (alto volumen)', 18);
    if (c.web) add('Presencia web propia (negocio establecido)', 8);
    if (c.phone || phoneOf(c)) add('Teléfono disponible', 6);
    if (c.email || emailOf(c)) add('Correo disponible', 4);
    if (primaryContact(c)?.name) add('Persona de contacto identificada', 4);
    if (c.cp && c.municipality && CAPITALES.has(c.municipality)) add('Capital de provincia (mayor densidad de pacientes)', 8);
    else if (c.cp) add('Ubicación con CP verificado', 3);
    /* ── Embudo ── */
    const si = STAGES.indexOf(c.stage);
    if (si >= 0) add('Avance en el embudo (' + c.stage + ')', (si / (STAGES.length - 1)) * 12);
    const pm = num(c.pot_patients_month);
    if (pm) add('Pacientes financiables estimados/mes (' + pm + ')', Math.min(8, pm / 3));
    const la = lastActivity(c, ix);
    const d = la ? daysBetween(la, today) : null;
    if (d !== null && d <= 30) add('Actividad comercial reciente (' + d + ' días)', 5);
    if (c.verify_state === 'Verificado') add('Datos verificados', 4);
    const total = Math.max(0, Math.min(100, parts.reduce((s, p) => s + p.pts, 0)));
    return { score: total, parts };
  }

  /* ---------- Automatizaciones (reglas A-H) ---------- */
  const RULES = [
    { key: 'A', name: 'Seguimiento sin respuesta', desc: 'Clínica en «Contactada» o «Interesada» sin ninguna actividad en N días.', days: 3, prefDays: 'followup_days', type: 'Seguimiento', contact: true,
      match: (c, x) => ['Contactada', 'Interesada'].includes(c.stage) && x.sinceAct >= x.days, title: (c, x) => `Seguimiento: ${x.sinceAct} días sin actividad` },
    { key: 'B', name: 'Cumple requisitos sin formulario', desc: 'En «Cumple requisitos» durante N días sin pasar a «Formulario enviado».', days: 2, type: 'Llamada', contact: true,
      match: (c, x) => c.stage === 'Cumple requisitos' && x.inStage >= x.days, title: () => 'Enviar el enlace del formulario de alta' },
    { key: 'C', name: 'Formulario enviado sin avance', desc: 'En «Formulario enviado» durante N días.', days: 5, type: 'Seguimiento', contact: true,
      match: (c, x) => c.stage === 'Formulario enviado' && x.inStage >= x.days, title: (c, x) => `Comprobar formulario de alta (${x.inStage} días)` },
    { key: 'D', name: 'Documentación pendiente', desc: 'En «Documentación pendiente» durante N días.', days: 3, type: 'Documentación', contact: true,
      match: (c, x) => c.stage === 'Documentación pendiente' && x.inStage >= x.days, title: (c, x) => `Reclamar documentación pendiente (${x.inStage} días)` },
    { key: 'E', name: 'Afiliación atascada', desc: 'En «Afiliación en curso» durante N días.', days: 7, type: 'Seguimiento', contact: false,
      match: (c, x) => c.stage === 'Afiliación en curso' && x.inStage >= x.days, title: (c, x) => `Revisar afiliación en curso (${x.inStage} días)` },
    { key: 'F', name: 'Alta sin primera operación', desc: 'En «Alta activa» N días sin ninguna operación aprobada o financiada.', days: 15, type: 'Llamada', contact: true,
      match: (c, x) => c.stage === 'Alta activa' && x.inStage >= x.days && !x.ops, title: () => 'Impulsar la primera operación' },
    { key: 'G', name: 'Activa sin operaciones', desc: 'Clínica con operaciones previas y sin operaciones en N días.', days: 30, prefDays: 'inactivity_days', type: 'Llamada', contact: true,
      match: (c, x) => ['Primera operación', 'Activa recurrente', 'Alta activa'].includes(c.stage) && x.ops > 0 && x.sinceOp >= x.days, title: (c, x) => `Reactivar: ${x.sinceOp} días sin operaciones` },
    { key: 'H', name: 'Convenio sin contactar', desc: 'Clínica de convenio Strongman/Phibo en «Prospecto», sin actividad, N días después de entrar en el CRM.', days: 2, type: 'Llamada', contact: true,
      match: (c, x) => isConvenio(c) && c.stage === 'Prospecto' && !x.acts && x.sinceCreated >= x.days, title: (c) => `Primer contacto (${c.segment})` },
  ];
  function rulesConfig(saved, prefs) {
    const s = (saved && saved.items) || [];
    return RULES.map((r) => {
      const cur = s.find((x) => x.key === r.key) || {};
      const days = cur.days ?? (r.prefDays && prefs && prefs[r.prefDays]) ?? r.days;
      return { key: r.key, name: r.name, desc: r.desc, type: r.type, contact: r.contact, days: +days, active: cur.active !== false };
    });
  }
  /** Ejecuta las reglas sobre el estado. No envía mensajes: solo crea tareas internas. Deduplica por regla + clínica + periodo. */
  function runRules(state, { today, rules, by = 'Automatización', uid }) {
    const ix = index(state);
    const out = { tasks: [], perRule: [] };
    const existing = new Set((state.tasks || []).map((t) => t.rule_key).filter(Boolean));
    const openByRule = new Set((state.tasks || []).filter((t) => t.rule && !t.done).map((t) => t.rule + ':' + t.clinic_id));
    const dn = dayNum(today);
    for (const r of rules) {
      const def = RULES.find((x) => x.key === r.key);
      const res = { key: r.key, name: r.name, active: r.active, affected: [], created: 0, skipped: 0 };
      out.perRule.push(res);
      if (!r.active || !def) continue;
      for (const c of state.clinics || []) {
        if (def.contact && !contactable(c)) continue;
        if (c.stage === 'Descartada') continue;
        const la = lastActivity(c, ix), lo = lastOperation(c, ix);
        const x = {
          days: r.days, acts: (ix.acts[c.id] || []).length, ops: countedOps(c, ix).length,
          sinceAct: la ? daysBetween(la, today) : daysBetween(toLocalDate(c.created_at), today) ?? 0,
          inStage: daysBetween(stageSince(c), today) ?? 0,
          sinceOp: lo ? daysBetween(lo, today) : 0,
          sinceCreated: daysBetween(toLocalDate(c.created_at), today) ?? 0,
        };
        if (!def.match(c, x)) continue;
        res.affected.push(c.id);
        const period = Math.floor(dn / Math.max(1, r.days));
        const key = `${r.key}:${c.id}:${period}`;
        if (existing.has(key) || openByRule.has(r.key + ':' + c.id)) { res.skipped++; continue; }
        existing.add(key); openByRule.add(r.key + ':' + c.id);
        out.tasks.push({ id: uid ? uid('tk') : 'tk-' + key, clinic_id: c.id, title: def.title(c, x), type: def.type, due: today, priority: c.priority === 'Urgente' ? 'Urgente' : 'Alta', done: false, rule: r.key, rule_key: key, notes: `Creada por la regla ${r.key} · ${r.name}. Revisa y decide; no se ha enviado ningún mensaje.`, created_at: new Date().toISOString(), by });
        res.created++;
      }
    }
    return out;
  }

  /* ---------- Duplicados ---------- */
  const digits = (s) => String(s ?? '').replace(/\D/g, '');
  const phoneKey = (s) => { const d = digits(s).replace(/^0034|^34(?=\d{9}$)/, ''); return d.length >= 9 ? d.slice(-9) : ''; };
  const cifKey = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const emailKey = (s) => String(s ?? '').trim().toLowerCase();
  const nameKey = (s) => norm(s).replace(/\b(clinica|clinic|centro|dental|s\.?l\.?u?|s\.?a\.?|sociedad limitada)\b/g, '').replace(/[^a-z0-9]/g, '');
  function allPhones(c) { return [c.phone, ...(c.contacts || []).flatMap((x) => [x.phone, x.mobile, x.whatsapp])].map(phoneKey).filter(Boolean); }
  function allEmails(c) { return [c.email, ...(c.contacts || []).map((x) => x.email)].map(emailKey).filter(Boolean); }
  /** exact: CIF, teléfono, correo. possible: nombre + municipio, razón social, dirección. */
  function findDuplicates(rec, clinics, skipId) {
    const exact = [], possible = [];
    const ph = allPhones(rec), em = allEmails(rec), cif = cifKey(rec.cif);
    for (const c of clinics) {
      if (c.id === skipId) continue;
      const why = [];
      if (cif && cifKey(c.cif) === cif) why.push('CIF');
      if (ph.length && allPhones(c).some((p) => ph.includes(p))) why.push('teléfono');
      if (em.length && allEmails(c).some((e) => em.includes(e))) why.push('correo');
      if (why.length) { exact.push({ id: c.id, name: c.name, why }); continue; }
      const pw = [];
      if (rec.name && rec.municipality && nameKey(rec.name) && nameKey(rec.name) === nameKey(c.name) && norm(rec.municipality) === norm(c.municipality)) pw.push('nombre + municipio');
      if (rec.legal_name && norm(rec.legal_name) === norm(c.legal_name)) pw.push('razón social');
      if (rec.address && norm(rec.address).length > 6 && norm(rec.address) === norm(c.address) && (!rec.cp || rec.cp === c.cp)) pw.push('dirección');
      if (pw.length) possible.push({ id: c.id, name: c.name, why: pw });
    }
    return { exact, possible };
  }

  /* ---------- Plantillas ---------- */
  const fill = (tpl, ctx) => String(tpl || '').replace(/\{(\w+)\}/g, (m, k) => (ctx[k] !== undefined && ctx[k] !== null && ctx[k] !== '' ? ctx[k] : m));
  const CALL_SCRIPTS = {
    general: { label: 'General', text: 'Buenos días, le llama {comercial}, comercial de Pepper, la plataforma de pago aplazado que ya utilizan más de 11.000 puntos de venta. ¿Hablo con {contacto}?\n\nLe llamo porque ayudamos a clínicas como {clinica} a ofrecer financiación a sus pacientes: de 150 € a 10.000 € por operación, solo con el DNI, 100 % digital y con cobro inmediato para la clínica según las condiciones aplicables.\n\n¿Ofrecen ahora mismo financiación a sus pacientes? ¿Cuántos tratamientos al mes cree que se quedan sin hacer por el precio?\n\nPara darse de alta basta con uno de estos requisitos: más de 3 años de actividad en el sector, o un profesional responsable colegiado desde hace más de 3 años. ¿Lo cumplen?\n\nSi le parece, le envío ahora el enlace del alta ({enlace_alta}) y le acompaño en el proceso. Mi teléfono directo es {telefono}.' },
    nueva: { label: 'Nueva captación', text: 'Buenos días, le llama {comercial}, de Pepper. Trabajamos con clínicas de {sector} en toda España para que sus pacientes puedan financiar tratamientos de 150 € a 10.000 € solo con el DNI.\n\n¿Con quién podría hablar sobre los métodos de pago de la clínica?\n\n[Si es la persona adecuada] ¿Cuántos presupuestos al mes no se aceptan por el precio? Con Pepper el paciente lo tramita desde el móvil y la clínica cobra de forma inmediata según las condiciones aplicables.\n\n¿Llevan más de 3 años de actividad o hay un profesional colegiado desde hace más de 3 años? Si es así, le envío el enlace del alta: {enlace_alta}.' },
    cliente: { label: 'Cliente Pepper', text: 'Buenos días {contacto}, le llama {comercial}, su comercial de Pepper. Le llamo para ver qué tal les está funcionando la financiación en {clinica} y si puedo ayudarles a que la usen más pacientes.\n\n¿El equipo de recepción la ofrece en todos los presupuestos? ¿Tienen alguna duda o incidencia con alguna operación?\n\nSi quiere, repasamos juntos cómo presentarla al paciente. Mi teléfono directo es {telefono}.' },
    strongman: { label: 'Convenio Strongman', text: 'Buenos días {contacto}, le llama {comercial}, de Pepper. Le contacto porque {clinica} forma parte del convenio Strongman, que da acceso a la financiación Pepper de forma más sencilla.\n\n[Condiciones del convenio: solo las confirmadas en Configuración > Convenios]\n{condiciones_convenio}\n\nFinanciación de 150 € a 10.000 € por operación, solo con el DNI y 100 % digital. ¿Le envío el enlace del alta? {enlace_alta}' },
    phibo: { label: 'Convenio Phibo', text: 'Buenos días {contacto}, le llama {comercial}, de Pepper. Le contacto porque {clinica} forma parte del convenio Phibo, que da acceso a la financiación Pepper de forma más sencilla.\n\n[Condiciones del convenio: solo las confirmadas en Configuración > Convenios]\n{condiciones_convenio}\n\nFinanciación de 150 € a 10.000 € por operación, solo con el DNI y 100 % digital. ¿Le envío el enlace del alta? {enlace_alta}' },
    dental: { label: 'Dental', text: 'Buenos días, le llama {comercial}, de Pepper. En clínicas dentales, implantes, ortodoncia y estética dental son los tratamientos que más se aplazan por el precio.\n\nCon Pepper el paciente financia de 150 € a 10.000 € solo con el DNI, desde el móvil, y la clínica cobra de forma inmediata según las condiciones aplicables.\n\n¿Cuántos presupuestos de implantes u ortodoncia se les quedan pendientes al mes? Si cumplen el requisito (más de 3 años de actividad o profesional colegiado más de 3 años), le envío el alta: {enlace_alta}.' },
    audiologia: { label: 'Audiología', text: 'Buenos días, le llama {comercial}, de Pepper. Muchos pacientes retrasan la compra de audífonos por el desembolso inicial.\n\nCon Pepper pueden financiar de 150 € a 10.000 € solo con el DNI y de forma 100 % digital, y el centro cobra de forma inmediata según las condiciones aplicables.\n\n¿Ofrecen ya financiación en el centro? Si quiere, le envío el enlace del alta: {enlace_alta}.' },
    optica: { label: 'Óptica / optometría', text: 'Buenos días, le llama {comercial}, de Pepper. Para gafas progresivas, lentes de contacto o terapia visual, Pepper permite al cliente financiar de 150 € a 10.000 € solo con el DNI, desde el móvil.\n\n¿Les interesaría ofrecerlo en la óptica? Para el alta basta con más de 3 años de actividad o un profesional colegiado más de 3 años: {enlace_alta}.' },
    estetica: { label: 'Estética', text: 'Buenos días, le llama {comercial}, de Pepper. En tratamientos de medicina estética y láser, poder pagar a plazos ayuda a que el paciente se decida.\n\nCon Pepper financia de 150 € a 10.000 € solo con el DNI, 100 % digital, y la clínica cobra de forma inmediata según las condiciones aplicables. ¿Le cuento cómo funciona el alta? {enlace_alta}' },
    seguimiento: { label: 'Seguimiento', text: 'Buenos días {contacto}, soy {comercial}, de Pepper. Le llamo, como quedamos, para retomar lo de la financiación para los pacientes de {clinica}.\n\n¿Ha podido valorarlo? ¿Le surgió alguna duda? Si le viene bien, le envío de nuevo el enlace del alta: {enlace_alta}.' },
    reactivacion: { label: 'Reactivación', text: 'Buenos días {contacto}, soy {comercial}, de Pepper. Hace tiempo que no vemos operaciones en {clinica} y quería saber si ha habido algún problema o si puedo ayudarles a volver a ofrecer la financiación.\n\n¿Lo sigue ofreciendo recepción en los presupuestos? ¿Le paso material o repasamos el proceso?' },
    documentacion: { label: 'Documentación pendiente', text: 'Buenos días {contacto}, soy {comercial}, de Pepper. Le llamo porque el alta de {clinica} está casi lista y solo falta la documentación pendiente: {documentacion_pendiente}.\n\n¿Puede enviármela hoy? Si le es más cómodo, se la explico paso a paso.' },
  };
  const EMAIL_TEMPLATES = {
    presentacion: { label: 'Presentación', subject: 'Financiación para los pacientes de {clinica} · Pepper', body: 'Hola {contacto}:\n\nSoy {comercial}, comercial de Pepper. Ayudamos a clínicas a ofrecer financiación a sus pacientes:\n\n· De 150 € a 10.000 € por operación\n· Solo con el DNI, 100 % digital\n· Cobro inmediato para la clínica (según las condiciones aplicables)\n· Desde móvil, tablet u ordenador\n· Más de 11.000 puntos de venta ya trabajan con Pepper\n\nRequisito (basta uno): más de 3 años de actividad en el sector, o profesional responsable colegiado desde hace más de 3 años.\n\nAlta: {enlace_alta}\n\n¿Hablamos 10 minutos esta semana?' },
    informacion: { label: 'Información solicitada', subject: 'La información que me pidió sobre Pepper', body: 'Hola {contacto}:\n\nGracias por su tiempo. Como le comenté, con Pepper sus pacientes pueden financiar de 150 € a 10.000 € solo con el DNI y de forma 100 % digital; la clínica cobra de forma inmediata según las condiciones aplicables.\n\nPara el alta basta con uno de estos requisitos: más de 3 años de actividad en el sector o profesional colegiado desde hace más de 3 años.\n\nEnlace del alta: {enlace_alta}\n\nQuedo a su disposición para cualquier duda.' },
    seguimiento: { label: 'Seguimiento', subject: 'Seguimos en contacto · Pepper', body: 'Hola {contacto}:\n\nLe escribo para retomar nuestra conversación sobre la financiación para los pacientes de {clinica}. ¿Ha podido valorarlo?\n\nLe dejo de nuevo el enlace del alta: {enlace_alta}\n\nSi lo prefiere, le llamo cuando le venga mejor.' },
    strongman: { label: 'Convenio Strongman', subject: 'Convenio Strongman · Financiación Pepper para {clinica}', body: 'Hola {contacto}:\n\nComo clínica del convenio Strongman, {clinica} puede acceder a la financiación Pepper de forma más sencilla.\n\n{condiciones_convenio}\n\nAlta: {enlace_alta}\n\nQuedo a su disposición.' },
    phibo: { label: 'Convenio Phibo', subject: 'Convenio Phibo · Financiación Pepper para {clinica}', body: 'Hola {contacto}:\n\nComo clínica del convenio Phibo, {clinica} puede acceder a la financiación Pepper de forma más sencilla.\n\n{condiciones_convenio}\n\nAlta: {enlace_alta}\n\nQuedo a su disposición.' },
    alta: { label: 'Enlace de alta', subject: 'Enlace para dar de alta {clinica} en Pepper', body: 'Hola {contacto}:\n\nAquí tiene el enlace para dar de alta la clínica: {enlace_alta}\n\nAl enviar el formulario verá la documentación necesaria y el acceso a la afiliación online de Pepper. Si se atasca en algún paso, llámeme al {telefono}.' },
    documentacion: { label: 'Documentación pendiente', subject: 'Documentación pendiente para el alta de {clinica}', body: 'Hola {contacto}:\n\nEl alta de {clinica} está casi lista. Solo falta:\n\n{documentacion_pendiente}\n\nPuede responder a este correo con los archivos. Gracias.' },
    bienvenida: { label: 'Bienvenida', subject: 'Bienvenidos a Pepper', body: 'Hola {contacto}:\n\n¡Bienvenidos a Pepper! A partir de ahora sus pacientes pueden financiar sus tratamientos de 150 € a 10.000 € solo con el DNI.\n\nSi quiere, organizamos una breve formación para el equipo de recepción. Para cualquier cosa, estoy en el {telefono}.' },
    reactivacion: { label: 'Reactivación', subject: '¿Le ayudo a volver a ofrecer la financiación en {clinica}?', body: 'Hola {contacto}:\n\nHace un tiempo que no vemos operaciones en {clinica}. ¿Ha habido algún problema? Me encantaría ayudarles a sacarle partido a la financiación.\n\n¿Le llamo esta semana?' },
  };
  const WHATSAPP_TEMPLATES = {
    presentacion: { label: 'Presentación', text: 'Hola {contacto}, soy {comercial}, de Pepper. Ayudamos a clínicas a ofrecer financiación de 150 € a 10.000 € solo con el DNI, 100 % digital. ¿Le cuento en 2 minutos? Alta: {enlace_alta}' },
    seguimiento: { label: 'Seguimiento', text: 'Hola {contacto}, soy {comercial} (Pepper). ¿Pudo ver lo de la financiación para {clinica}? Le dejo el enlace del alta: {enlace_alta}' },
    documentacion: { label: 'Documentación pendiente', text: 'Hola {contacto}, soy {comercial} (Pepper). Para terminar el alta de {clinica} solo falta: {documentacion_pendiente}. ¡Gracias!' },
  };
  const SIGNATURE = '\n\nUn saludo,\n{comercial}\n{cargo}\nTel. {telefono} · {email}\nAlta de clínicas: {enlace_alta}';
  function pickScript(c) {
    if (c.stage === 'Documentación pendiente') return 'documentacion';
    if (c.segment === 'Convenio Strongman') return 'strongman';
    if (c.segment === 'Convenio Phibo') return 'phibo';
    if (c.segment === 'Cliente Pepper') return ['Alta activa', 'Primera operación', 'Activa recurrente'].includes(c.stage) ? 'cliente' : 'seguimiento';
    if (['Contactada', 'Interesada', 'Cumple requisitos', 'Formulario enviado'].includes(c.stage)) return 'seguimiento';
    return { Dental: 'dental', 'Audiología': 'audiologia', 'Óptica': 'optica', 'Optometría': 'optica', 'Estética': 'estetica' }[c.sector] || 'nueva';
  }

    return {
    REGIONS, REGION_NAMES, PROVINCES, PROV_REGION, provinceFromCP, canonProvince, canonRegion, classifyTerritory, project,
    SECTORS, SECTOR_ICON, SECTOR_COLOR, SECTOR_GROUPS, SPECIALTIES, SEGMENTS, BUSINESS_TYPES,
    STAGES, STAGES_HEALTH, ACTIVE_PIPELINE, EXTRA_STATES, ALL_STAGES, STAGE_GROUP,
    PRIORITIES, INTEREST_LEVELS, ACTIVITY_TYPES, CALL_OUTCOMES, OP_STATES, OP_COUNTED, EVIDENCE, DETECTION_STATES, RGPD_REQUESTS,
    PROGRAM, PROFILE_DEFAULT, PREFS_DEFAULT, CADENAS, isCadena, CAPITALES,
    requirement, score, num, norm, dayNum, daysBetween, toLocalDate, isoDate, index, lastActivity, lastOperation, countedOps, stageSince, isConvenio, contactable, primaryContact, phoneOf, emailOf,
    RULES, rulesConfig, runRules, findDuplicates, phoneKey, cifKey, emailKey,
    fill, CALL_SCRIPTS, EMAIL_TEMPLATES, WHATSAPP_TEMPLATES, SIGNATURE, pickScript,
  };

});
