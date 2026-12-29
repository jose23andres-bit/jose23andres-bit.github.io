const STORAGE = {
  assets: 'stockedition.customAssets',
  leads: 'stockedition.leads',
}

const defaultAssets = [
  {
    id: 'ford-transit-custom', reference: 'SE-2401', title: 'Ford Transit Custom 320',
    subtitle: 'Furgón profesional · L2H1 · diésel', category: 'Vehículos', availability: 'available',
    price: 18900, location: 'Madrid', year: 2021, metricValue: '68.400 km',
    description: 'Unidad profesional seleccionada para entrega con documentación revisada. Precio cerrado antes de transporte al destino final.',
    highlights: ['Historial documental revisado', 'Dos llaves', 'Entrega coordinada', 'Inspección previa disponible'],
    image: './public/assets/transit.svg', auctionEstimate: 13200, commissionRate: 12, fixedCosts: 1750, pipelineStatus: 'Publicado', createdAt: '2026-05-12',
  },
  {
    id: 'haas-vf2', reference: 'SE-2402', title: 'Centro de mecanizado Haas VF-2',
    subtitle: 'CNC vertical · 3 ejes · cono CT40', category: 'Maquinaria', availability: 'on-demand',
    price: 34500, location: 'País Vasco', year: 2018, metricValue: '7.860 h',
    description: 'Oportunidad bajo pedido. Validamos demanda antes de adquirirla y confirmamos precio final después de la inspección técnica.',
    highlights: ['Vídeo de funcionamiento solicitado', 'Carga cotizada', 'Inspección técnica opcional', 'Precio objetivo, sujeto a adjudicación'],
    image: './public/assets/cnc.svg', sourceUrl: 'https://example.com/fuente-privada', auctionEstimate: 23500, commissionRate: 15, fixedCosts: 4650, pipelineStatus: 'Demanda validada', deadline: '2026-06-18', createdAt: '2026-05-18',
  },
  {
    id: 'oficina-nord', reference: 'SE-2403', title: 'Proyecto de oficina Nord — 18 puestos',
    subtitle: 'Mesas, sillas ergonómicas y almacenaje', category: 'Equipamiento', availability: 'available',
    price: 4750, location: 'Barcelona', metricValue: '42 piezas',
    description: 'Conjunto listo para una oficina de hasta 18 personas. Se entrega inventariado y con opción de montaje.',
    highlights: ['Inventario comprobado', 'Venta del conjunto completo', 'Montaje opcional', 'Disponible para visita'],
    image: './public/assets/office.svg', auctionEstimate: 2100, commissionRate: 10, fixedCosts: 950, pipelineStatus: 'Publicado', createdAt: '2026-05-20',
  },
  {
    id: 'jcb-3cx', reference: 'SE-2404', title: 'Retroexcavadora JCB 3CX',
    subtitle: '4x4 · Powershift · cuchara multipropósito', category: 'Maquinaria', availability: 'on-demand',
    price: 47900, location: 'Valencia', year: 2019, metricValue: '4.210 h',
    description: 'Activo localizado y pendiente de validación. La solicitud no obliga a comprar y permite priorizar la inspección.',
    highlights: ['Número de serie documentado', 'Informe visual disponible', 'Transporte nacional cotizado', 'Compra sujeta a adjudicación'],
    image: './public/assets/excavator.svg', auctionEstimate: 34500, commissionRate: 12, fixedCosts: 5100, pipelineStatus: 'En estudio', deadline: '2026-06-23', createdAt: '2026-05-23',
  },
  {
    id: 'solar-industrial', reference: 'SE-2405', title: 'Suelo industrial consolidado',
    subtitle: 'Parcela urbana · acceso para vehículos pesados', category: 'Inmobiliario', availability: 'on-demand',
    price: 128000, location: 'Guadalajara', metricValue: '2.480 m²',
    description: 'Oportunidad en análisis documental. Precio objetivo sujeto a revisión registral, urbanística y adjudicación.',
    highlights: ['Nota simple solicitada', 'Acceso rodado', 'Uso industrial', 'Sin cobro hasta validación'],
    image: './public/assets/land.svg', auctionEstimate: 92000, commissionRate: 8, fixedCosts: 9600, pipelineStatus: 'Detectado', deadline: '2026-07-02', createdAt: '2026-05-24',
  },
  {
    id: 'still-rx70', reference: 'SE-2406', title: 'Carretilla elevadora Still RX70-30',
    subtitle: 'Diésel · 3.000 kg · mástil tríplex', category: 'Equipamiento', availability: 'available',
    price: 13750, location: 'Zaragoza', year: 2020, metricValue: '3.640 h',
    description: 'Equipo disponible, revisado y preparado para entrega. Transporte calculado según código postal.',
    highlights: ['Revisión funcional realizada', 'Mástil tríplex', 'Desplazador lateral', 'Entrega coordinada'],
    image: './public/assets/forklift.svg', auctionEstimate: 8200, commissionRate: 14, fixedCosts: 2100, pipelineStatus: 'Publicado', createdAt: '2026-05-25',
  },
]

const categoryImages = {
  Vehículos: './public/assets/transit.svg', Maquinaria: './public/assets/cnc.svg',
  Equipamiento: './public/assets/forklift.svg', Inmobiliario: './public/assets/land.svg',
}

const stageClasses = {
  Detectado: 'stage stage--slate', 'En estudio': 'stage stage--blue',
  'Demanda validada': 'stage stage--purple', Adjudicado: 'stage stage--orange', Publicado: 'stage stage--green',
}

const icons = {
  arrow: '<path d="M5 12h14"/><path d="m14 7 5 5-5 5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  map: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12"/><path d="m18 6-12 12"/>',
  menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8v4H8zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  external: '<path d="M14 3h7v7"/><path d="m10 14 11-11"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-5"/>',
  truck: '<path d="M3 6h11v11H3z"/><path d="M14 10h4l3 3v4h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
  document: '<path d="M6 2h9l4 4v16H6z"/><path d="M14 2v5h5M9 13h6M9 17h6M9 9h2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
}

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || ''}</svg>`
}

function esc(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char])
}

function safeUrl(value) {
  try {
    const url = new URL(String(value))
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback } catch { return fallback }
}

function save(key, value) { localStorage.setItem(key, JSON.stringify(value)) }
function money(value) { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Number(value) || 0) }
function date(value) { return value ? new Date(`${value}`.slice(0, 10) + 'T12:00:00').toLocaleDateString('es-ES') : '—' }
function brand(inverse = false) { return `<span class="brand ${inverse ? 'brand--inverse' : ''}"><span class="brand__mark"><i></i><i></i><i></i></span><span>Stock<span>Edition</span></span></span>` }

let assets = [...load(STORAGE.assets, []), ...defaultAssets]
let leads = load(STORAGE.leads, [])
let currentView = location.hash === '#admin' ? 'admin' : 'store'
let adminTab = 'Resumen'
let filters = { category: 'Todos', availability: 'all', query: '' }
let calculator = { resalePrice: 34500, hammerPrice: 23500, commissionRate: 15, transport: 2800, repairs: 900, paperwork: 350, contingency: 600, targetMargin: 20 }

const root = document.querySelector('#root')
const modalRoot = document.querySelector('#modal-root')

function heroTemplate() {
  return `<section class="hero" id="top">
    <div class="hero__copy">
      <div class="eyebrow"><span></span> Activos profesionales, sin la complejidad</div>
      <h1>Las oportunidades<br>no llegan <em>listas.</em><br>Nosotros sí.</h1>
      <p>Seleccionamos activos con potencial, verificamos sus costes y los convertimos en compras claras, a precio cerrado.</p>
      <div class="hero__actions"><a class="button button--acid" href="#catalogo">Explorar selección ${icon('arrow')}</a><a class="text-link" href="#metodo">Entender el proceso <span>↘</span></a></div>
    </div>
    <div class="hero__visual" aria-label="Ficha de selección StockEdition">
      <div class="visual-orbit visual-orbit--one"></div><div class="visual-orbit visual-orbit--two"></div>
      <div class="selection-card selection-card--back"><span>SE / 2408</span><strong>Analizado</strong></div>
      <div class="selection-card"><div class="selection-card__head"><span>MEMO DE SELECCIÓN</span><span>SE–2402</span></div><div class="selection-card__shape"><span>VF</span><i>2</i></div><div class="selection-card__title">Haas VF-2</div><div class="selection-card__meta"><span>Precio objetivo</span><strong>34.500 €</strong></div><div class="selection-card__score"><span>Índice de oportunidad</span><div><i></i><i></i><i></i><i></i><i class="muted"></i></div></div><div class="selection-card__stamp">SELECCIÓN<br>CONDICIONADA</div></div>
      <div class="hero-note"><span>01</span><p>Coste total<br><strong>calculado</strong></p></div><div class="hero-note hero-note--right"><span>02</span><p>Demanda<br><strong>validada</strong></p></div>
    </div>
    <div class="hero__footer"><span>Selección independiente</span><span>Documentación revisada</span><span>Logística coordinada</span></div>
  </section>`
}

function assetCard(asset) {
  const demand = asset.availability === 'on-demand'
  return `<article class="asset-card">
    <button class="asset-card__image" data-action="detail" data-id="${esc(asset.id)}" aria-label="Ver ${esc(asset.title)}"><img src="${esc(asset.image)}" alt=""><span class="status-pill ${demand ? 'status-pill--request' : ''}"><i></i>${demand ? 'Bajo pedido' : 'Disponible'}</span><span class="asset-card__reference">${esc(asset.reference)}</span><span class="asset-card__open">${icon('arrow')}</span></button>
    <div class="asset-card__body"><div class="asset-card__category">${esc(asset.category)}</div><h3><button data-action="detail" data-id="${esc(asset.id)}">${esc(asset.title)}</button></h3><p>${esc(asset.subtitle)}</p><div class="asset-card__facts"><span>${icon('map', 16)} ${esc(asset.location)}</span>${asset.year ? `<span>${esc(asset.year)}</span>` : ''}<span>${esc(asset.metricValue)}</span></div><div class="asset-card__bottom"><div><small>${demand ? 'Precio objetivo desde' : 'Precio cerrado'}</small><strong>${money(asset.price)}</strong><small>Impuestos no incluidos</small></div><button class="circle-action" data-action="inquiry" data-id="${esc(asset.id)}" aria-label="Solicitar información">${icon('arrow')}</button></div></div>
  </article>`
}

function catalogSection() {
  return `<section class="catalog section" id="catalogo">
    <div class="section-heading"><div><span class="section-number">01</span><div class="eyebrow"><span></span> Selección actual</div></div><div><h2>Activos con<br><em>sentido económico.</em></h2><p>Cada oportunidad pasa por un cálculo completo de adquisición, puesta a punto y entrega antes de publicarse.</p></div></div>
    <div class="catalog-toolbar"><div class="category-tabs" role="tablist" aria-label="Categorías">${['Todos','Vehículos','Maquinaria','Equipamiento','Inmobiliario'].map(item => `<button data-action="category" data-value="${item}" class="${filters.category === item ? 'active' : ''}">${item}</button>`).join('')}</div><div class="catalog-controls"><label class="search-box">${icon('search',18)}<input id="catalog-search" value="${esc(filters.query)}" placeholder="Buscar" aria-label="Buscar activos"></label><select id="availability-filter" aria-label="Filtrar disponibilidad"><option value="all">Todos los estados</option><option value="available">Disponible</option><option value="on-demand">Bajo pedido</option></select></div></div>
    <div id="catalog-results"></div>
  </section>`
}

function drawCatalog() {
  const target = document.querySelector('#catalog-results')
  if (!target) return
  document.querySelectorAll('[data-action="category"]').forEach(button => button.classList.toggle('active', button.dataset.value === filters.category))
  const select = document.querySelector('#availability-filter'); if (select) select.value = filters.availability
  const filtered = assets.filter(asset => {
    const text = `${asset.title} ${asset.subtitle} ${asset.location} ${asset.category}`.toLowerCase()
    return (filters.category === 'Todos' || asset.category === filters.category) && (filters.availability === 'all' || asset.availability === filters.availability) && text.includes(filters.query.toLowerCase())
  })
  target.innerHTML = `<div class="catalog-count"><strong>${String(filtered.length).padStart(2,'0')}</strong> oportunidades seleccionadas</div>${filtered.length ? `<div class="asset-grid">${filtered.map(assetCard).join('')}</div>` : `<div class="empty-state">${icon('search',30)}<h3>No hay coincidencias</h3><p>Prueba otra categoría o elimina el término de búsqueda.</p></div>`}`
}

function methodTemplate() {
  const steps = [
    ['01','Localizamos','Analizamos canales profesionales y oportunidades de liquidación sin trasladarte el ruido del mercado.'],
    ['02','Calculamos','Sumamos adquisición, comisiones, transporte, revisión y contingencias. Lo que ves es un precio viable.'],
    ['03','Validamos','Medimos interés antes de comprometer capital en activos todavía sujetos a adjudicación.'],
    ['04','Entregamos','Cuando el activo está asegurado, coordinamos documentación, preparación y logística hasta destino.'],
  ]
  return `<section class="method section" id="metodo"><div class="method__intro"><span class="section-number">02</span><div class="eyebrow eyebrow--light"><span></span> El método</div><h2>De oportunidad<br>a activo <em>comprable.</em></h2><p>No vendemos el entusiasmo de una puja. Vendemos claridad sobre el coste, el estado y el siguiente paso.</p></div><div class="method__steps">${steps.map(([n,t,b]) => `<article><span>${n}</span><div class="step-icon"><i></i><i></i><i></i></div><h3>${t}</h3><p>${b}</p></article>`).join('')}</div></section>`
}

function criteriaTemplate() {
  return `<section class="criteria section" id="criterio"><div class="criteria__visual"><div class="criteria__rings"><i></i><i></i><i></i><span>SE</span></div><div class="criteria__label">CRITERIO<br>ANTES QUE<br>CATÁLOGO</div></div><div class="criteria__copy"><span class="section-number">03</span><div class="eyebrow"><span></span> Por qué StockEdition</div><h2>Menos activos.<br>Más <em>convicción.</em></h2><p class="criteria__lead">Una plataforma de reventa solo funciona si el cliente recibe algo mejor que el anuncio original.</p><ul><li>${icon('shield')}<div><strong>Riesgo identificado</strong><span>Separamos hechos comprobados, estimaciones y condiciones pendientes.</span></div></li><li>${icon('calculator')}<div><strong>Precio con contexto</strong><span>El coste interno y el margen se calculan antes de comprometer la operación.</span></div></li><li>${icon('truck')}<div><strong>Operación completa</strong><span>La logística y la documentación forman parte de la decisión, no aparecen al final.</span></div></li></ul></div></section>`
}

function renderStore() {
  root.innerHTML = `<div class="storefront"><div class="demo-bar"><span>MVP operativo</span> Catálogo demostrativo · precios y activos ficticios</div><header class="site-header"><a href="#top" class="header-brand">${brand()}</a><nav class="main-nav" aria-label="Navegación principal"><a href="#catalogo">Selección</a><a href="#metodo">Cómo funciona</a><a href="#criterio">Nuestro criterio</a><button class="nav-admin" data-action="go-admin">Panel demo ${icon('arrow',16)}</button></nav><div class="header-actions"><a class="button button--dark button--small" href="#catalogo">Ver activos ${icon('arrow',17)}</a><button class="menu-button" data-action="menu" aria-label="Abrir menú">${icon('menu')}</button></div></header>
  <main>${heroTemplate()}${catalogSection()}${methodTemplate()}${criteriaTemplate()}<section class="callout section"><span class="callout__index">SE—00</span><div><div class="eyebrow eyebrow--light"><span></span> Búsqueda por encargo</div><h2>¿Buscas algo<br>que aún no está aquí?</h2></div><div><p>Cuéntanos qué activo necesitas, dónde debe entregarse y cuál es tu presupuesto. Nosotros hacemos el trabajo previo.</p><button class="button button--acid" data-action="custom-inquiry">Iniciar una búsqueda ${icon('arrow')}</button></div></section></main>
  <footer class="footer"><div class="footer__top">${brand(true)}<p>Activos profesionales<br>seleccionados con criterio.</p><button class="text-link text-link--light" data-action="go-admin">Acceso al panel ${icon('arrow',17)}</button></div><div class="footer__bottom"><span>© 2026 StockEdition · MVP demostrativo</span><span>Madrid · España</span><span>No constituye una oferta comercial real</span></div></footer></div>`
  drawCatalog()
}

function openModal(content, wide = false) {
  document.body.style.overflow = 'hidden'
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="backdrop"><section class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true"><button class="icon-button modal__close" data-action="close-modal" aria-label="Cerrar">${icon('close')}</button>${content}</section></div>`
}

function closeModal() { modalRoot.innerHTML = ''; document.body.style.overflow = '' }

function showDetail(id) {
  const asset = assets.find(item => item.id === id); if (!asset) return
  const demand = asset.availability === 'on-demand'
  openModal(`<div class="detail"><div class="detail__image"><img src="${esc(asset.image)}" alt=""><span class="status-pill ${demand ? 'status-pill--request' : ''}"><i></i>${demand ? 'Bajo pedido' : 'Disponible'}</span></div><div class="detail__content"><span class="detail__reference">${esc(asset.reference)} · ${esc(asset.category)}</span><h2>${esc(asset.title)}</h2><p class="detail__subtitle">${esc(asset.subtitle)}</p><div class="detail__price"><small>${demand ? 'Precio objetivo desde' : 'Precio cerrado'}</small><strong>${money(asset.price)}</strong><span>Impuestos y entrega no incluidos</span></div><div class="detail__facts"><span>${icon('map')} ${esc(asset.location)}</span>${asset.year ? `<span>${icon('clock')} ${asset.year}</span>` : ''}<span>${icon('trend')} ${esc(asset.metricValue)}</span></div><p class="detail__description">${esc(asset.description)}</p><ul class="detail__highlights">${asset.highlights.map(item => `<li>${icon('check',18)} ${esc(item)}</li>`).join('')}</ul>${demand ? `<div class="conditional-note">${icon('document')}<p><strong>Operación condicionada.</strong> Esta oportunidad todavía no forma parte del inventario. La solicitud no obliga a comprar ni garantiza la adjudicación.</p></div>` : ''}<button class="button button--dark button--full" data-action="detail-inquiry" data-id="${esc(asset.id)}">${demand ? 'Solicitar disponibilidad' : 'Concertar visita'} ${icon('arrow')}</button></div></div>`, true)
}

function showInquiry(id = '') {
  const asset = assets.find(item => item.id === id)
  const title = asset ? asset.title : 'Búsqueda personalizada'
  openModal(`<form class="inquiry-form" id="inquiry-form" data-asset="${asset ? esc(asset.id) : ''}"><div class="eyebrow"><span></span> Solicitud sin compromiso</div><h2>${asset ? 'Hablemos de este activo.' : 'Cuéntanos qué necesitas.'}</h2><div class="inquiry-form__asset"><small>Interés</small><strong>${esc(title)}</strong>${asset ? `<span>${esc(asset.reference)} · ${money(asset.price)}</span>` : ''}</div><div class="form-grid"><label>Nombre y apellidos<input name="name" required></label><label>Empresa<input name="company"></label><label>Correo electrónico<input name="email" type="email" required></label><label>Teléfono<input name="phone" type="tel" required></label><label class="form-grid__wide">¿Qué necesitas saber?<textarea name="message" rows="3" placeholder="Entrega, inspección, documentación..."></textarea></label></div><label class="consent"><input required type="checkbox"><span>Acepto que StockEdition use estos datos para responder a mi solicitud. Este formulario pertenece a un MVP demostrativo.</span></label><button class="button button--acid button--full" type="submit">Enviar solicitud ${icon('arrow')}</button></form>`)
}

function showSuccess() {
  openModal(`<div class="success-state"><span>${icon('check',30)}</span><div class="eyebrow"><span></span> Solicitud registrada</div><h2>Ya tenemos el<br><em>punto de partida.</em></h2><p>La solicitud se ha guardado en el panel del MVP. En producción se enviaría al equipo comercial y al correo del cliente.</p><button class="button button--dark" data-action="close-modal">Cerrar ${icon('arrow')}</button></div>`)
}

function metricCard(iconName, label, value, detail, tone) {
  return `<article class="metric-card metric-card--${tone}"><div class="metric-card__top"><span>${icon(iconName)}</span><small>${label}</small></div><strong>${value}</strong><p>${detail}</p></article>`
}

function marginFor(asset) {
  const cost = (Number(asset.auctionEstimate) || 0) * (1 + (Number(asset.commissionRate) || 0) / 100) + (Number(asset.fixedCosts) || 0)
  return { cost, margin: asset.price ? (asset.price - cost) / asset.price * 100 : 0 }
}

function overviewTemplate() {
  const value = assets.reduce((sum, asset) => sum + Number(asset.price || 0), 0)
  const avg = assets.reduce((sum, asset) => sum + marginFor(asset).margin, 0) / Math.max(assets.length, 1)
  return `<div class="admin-heading"><div><span class="admin-kicker">Vista general</span><h1>Buenos días.<br><em>Hay decisiones pendientes.</em></h1></div><p>Datos guardados localmente en este navegador. El catálogo inicial es demostrativo.</p></div><div class="metric-grid">${metricCard('grid','Valor publicado',money(value),`${assets.length} oportunidades activas`,'acid')}${metricCard('trend','Margen bruto estimado',`${avg.toFixed(1)}%`,'Antes de estructura e impuestos','ink')}${metricCard('users','Solicitudes',String(leads.length).padStart(2,'0'),`${leads.filter(x => x.status === 'Nuevo').length} pendientes de respuesta`,'cream')}</div><div class="admin-grid-two"><section class="admin-panel"><div class="panel-title"><div><span>Pipeline</span><h2>Oportunidades recientes</h2></div><button data-action="admin-tab" data-tab="Oportunidades">Ver todas ${icon('arrow',17)}</button></div><div class="pipeline-list">${assets.slice(0,5).map(asset => `<div class="pipeline-row"><img src="${esc(asset.image)}" alt=""><div><strong>${esc(asset.title)}</strong><span>${esc(asset.reference)} · ${esc(asset.location)}</span></div><span class="${stageClasses[asset.pipelineStatus] || stageClasses.Detectado}">${esc(asset.pipelineStatus || 'Detectado')}</span><strong>${money(asset.price)}</strong></div>`).join('')}</div></section><section class="admin-panel admin-panel--activity"><div class="panel-title"><div><span>Demanda</span><h2>Últimas solicitudes</h2></div><button data-action="admin-tab" data-tab="Solicitudes">Abrir ${icon('arrow',17)}</button></div>${leads.length ? `<div class="lead-mini-list">${leads.slice(0,4).map(lead => `<div><span>${esc(lead.name.slice(0,1).toUpperCase())}</span><div><strong>${esc(lead.name)}</strong><small>${esc(lead.assetTitle)}</small></div><time>${new Date(lead.createdAt).toLocaleDateString('es-ES',{day:'2-digit',month:'short'})}</time></div>`).join('')}</div>` : `<div class="panel-empty">${icon('mail')}<strong>Aún no hay solicitudes</strong><p>Prueba el formulario del catálogo público y aparecerán aquí.</p></div>`}</section></div>`
}

function opportunitiesTemplate() {
  return `<div class="admin-heading admin-heading--row"><div><span class="admin-kicker">Inventario y captación</span><h1>Oportunidades</h1></div><button class="button button--acid" data-action="new-opportunity">${icon('plus')} Nueva oportunidad</button></div><section class="admin-panel opportunity-panel"><div class="opportunity-table-wrap"><table class="opportunity-table"><thead><tr><th>Activo</th><th>Estado</th><th>Coste estimado</th><th>Precio público</th><th>Margen estimado</th><th>Plazo</th><th>Origen privado</th></tr></thead><tbody>${assets.map(asset => { const result = marginFor(asset); const source = safeUrl(asset.sourceUrl); return `<tr><td><div class="table-asset"><img src="${esc(asset.image)}" alt=""><div><strong>${esc(asset.title)}</strong><span>${esc(asset.reference)} · ${esc(asset.category)}</span></div></div></td><td><span class="${stageClasses[asset.pipelineStatus] || stageClasses.Detectado}">${esc(asset.pipelineStatus || 'Detectado')}</span></td><td>${money(result.cost)}</td><td><strong>${money(asset.price)}</strong></td><td><span class="${result.margin > 20 ? 'margin-positive' : 'margin-warning'}">${result.margin.toFixed(1)}%</span></td><td>${date(asset.deadline)}</td><td>${source ? `<a class="source-link" href="${esc(source)}" target="_blank" rel="noreferrer">Abrir ${icon('external', 13)}</a>` : '<span class="source-empty">Sin URL</span>'}</td></tr>` }).join('')}</tbody></table></div></section>`
}

function numberField(key, label, suffix = '€', hint = '') {
  return `<label class="number-field"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><div><input type="number" min="0" step="any" data-calc="${key}" value="${calculator[key]}"><b>${suffix}</b></div></label>`
}

function calculatorResults() {
  const c = calculator
  const commission = c.hammerPrice * c.commissionRate / 100
  const fixed = c.transport + c.repairs + c.paperwork + c.contingency
  const total = c.hammerPrice + commission + fixed
  const profit = c.resalePrice - total
  const margin = c.resalePrice ? profit / c.resalePrice * 100 : 0
  const markup = total ? profit / total * 100 : 0
  const maxBid = Math.max(0, (c.resalePrice * (1 - c.targetMargin / 100) - fixed) / (1 + c.commissionRate / 100))
  const healthy = margin >= c.targetMargin
  return `<aside class="calculation-result ${healthy ? 'calculation-result--healthy' : 'calculation-result--risk'}"><div class="result-head"><span>${healthy ? 'Operación dentro del objetivo' : 'Margen por debajo del objetivo'}</span><i></i></div><div class="result-main"><small>Puja máxima recomendada</small><strong>${money(maxBid)}</strong><p>Para conservar un margen bruto del ${c.targetMargin}% con estos costes.</p></div><dl><div><dt>Comisión</dt><dd>${money(commission)}</dd></div><div><dt>Costes adicionales</dt><dd>${money(fixed)}</dd></div><div><dt>Coste total</dt><dd>${money(total)}</dd></div><div class="result-profit"><dt>Beneficio bruto</dt><dd>${money(profit)}</dd></div></dl><div class="result-ratios"><div><small>Margen sobre venta</small><strong>${margin.toFixed(1)}%</strong></div><div><small>Recargo sobre coste</small><strong>${markup.toFixed(1)}%</strong></div></div><p class="result-disclaimer">No incluye estructura, financiación, fiscalidad ni posibles devoluciones. El resultado no constituye asesoramiento financiero.</p></aside>`
}

function calculatorTemplate() {
  return `<div class="admin-heading"><div><span class="admin-kicker">Herramienta de decisión</span><h1>Calculadora de margen</h1></div><p>Trabaja siempre con importes netos y confirma el tratamiento fiscal con una gestoría.</p></div><div class="calculator-layout"><section class="admin-panel calculator-form"><div class="panel-title"><div><span>Supuestos</span><h2>Costes de la operación</h2></div><button class="reset-button" data-action="reset-calculator">Restablecer</button></div><div class="calculator-fields">${numberField('resalePrice','Precio realista de reventa')}${numberField('hammerPrice','Puja o adjudicación')}${numberField('commissionRate','Comisión de plataforma','%')}${numberField('transport','Transporte y carga')}${numberField('repairs','Revisión o reparaciones')}${numberField('paperwork','Documentación y trámites')}${numberField('contingency','Contingencia','€','Reserva de riesgo')}${numberField('targetMargin','Margen objetivo','%')}</div></section><div id="calculator-result">${calculatorResults()}</div></div>`
}

function leadsTemplate() {
  return `<div class="admin-heading"><div><span class="admin-kicker">Interés comercial</span><h1>Solicitudes</h1></div><p>Entradas generadas desde el formulario público del prototipo.</p></div><section class="admin-panel leads-panel">${leads.length ? `<div class="opportunity-table-wrap"><table class="opportunity-table"><thead><tr><th>Contacto</th><th>Interés</th><th>Datos</th><th>Fecha</th><th>Estado</th></tr></thead><tbody>${leads.map(lead => `<tr><td><div class="lead-contact"><span>${esc(lead.name.slice(0,1).toUpperCase())}</span><div><strong>${esc(lead.name)}</strong><small>${esc(lead.company || 'Particular')}</small></div></div></td><td><strong>${esc(lead.assetTitle)}</strong>${lead.message ? `<small class="table-note">${esc(lead.message)}</small>` : ''}</td><td><a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a><small class="table-note">${esc(lead.phone)}</small></td><td>${new Date(lead.createdAt).toLocaleDateString('es-ES')}</td><td><button class="lead-status ${lead.status === 'Nuevo' ? 'lead-status--new' : ''}" data-action="toggle-lead" data-id="${esc(lead.id)}">${esc(lead.status)}</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="large-empty"><span>${icon('mail',30)}</span><h2>La bandeja está vacía</h2><p>Abre la tienda, envía una solicitud de prueba y aparecerá aquí automáticamente.</p></div>`}</section>`
}

function adminContent() {
  if (adminTab === 'Oportunidades') return opportunitiesTemplate()
  if (adminTab === 'Calculadora') return calculatorTemplate()
  if (adminTab === 'Solicitudes') return leadsTemplate()
  return overviewTemplate()
}

function renderAdmin() {
  const tabs = [['Resumen','grid'],['Oportunidades','trend'],['Calculadora','calculator'],['Solicitudes','users']]
  root.innerHTML = `<div class="admin-shell"><aside class="admin-sidebar"><button class="admin-logo" data-action="go-store">${brand(true)}</button><nav>${tabs.map(([label,ic]) => `<button class="${adminTab === label ? 'active' : ''}" data-action="admin-tab" data-tab="${label}">${icon(ic)} ${label}${label === 'Solicitudes' && leads.filter(x => x.status === 'Nuevo').length ? `<b>${leads.filter(x => x.status === 'Nuevo').length}</b>` : ''}</button>`).join('')}</nav><div class="admin-sidebar__bottom"><div class="admin-demo-note"><span>DEMO</span><p>Sin autenticación ni conexión externa.</p></div><button data-action="go-store">${icon('external')} Abrir tienda</button></div></aside><header class="admin-mobile-header"><button data-action="go-store">${brand(true)}</button><select id="admin-mobile-tab">${tabs.map(([label]) => `<option ${adminTab === label ? 'selected' : ''}>${label}</option>`).join('')}</select></header><main class="admin-main">${adminContent()}</main></div>`
}

function showNewOpportunity() {
  openModal(`<form class="inquiry-form opportunity-form" id="opportunity-form"><div class="eyebrow"><span></span> Captación privada</div><h2>Nueva oportunidad</h2><div class="form-grid"><label class="form-grid__wide">Nombre del activo<input required name="title" placeholder="Ej. Torno CNC Mazak QTN"></label><label>Categoría<select name="category"><option>Vehículos</option><option selected>Maquinaria</option><option>Equipamiento</option><option>Inmobiliario</option></select></label><label>Ubicación<input required name="location"></label><label>Precio público<input required name="price" type="number" min="0"></label><label>Puja estimada<input required name="hammer" type="number" min="0"></label><label>Comisión (%)<input name="commission" type="number" min="0" value="12"></label><label>Otros costes<input name="fixed" type="number" min="0"></label><label>Estado<select name="status"><option>Detectado</option><option selected>En estudio</option><option>Demanda validada</option><option>Adjudicado</option><option>Publicado</option></select></label><label>Fecha límite<input name="deadline" type="date"></label><label class="form-grid__wide">URL privada de origen<input name="sourceUrl" type="url" placeholder="https://..."></label></div><div class="private-note">${icon('shield')}<span>La URL y los costes de adquisición solo aparecen en el panel privado.</span></div><button class="button button--acid button--full" type="submit">Guardar oportunidad ${icon('arrow')}</button></form>`)
}

function render() {
  currentView = location.hash === '#admin' ? 'admin' : 'store'
  currentView === 'admin' ? renderAdmin() : renderStore()
}

function goAdmin() { location.hash = 'admin'; currentView = 'admin'; renderAdmin(); scrollTo(0,0) }
function goStore() { history.pushState('', document.title, location.pathname + location.search); currentView = 'store'; renderStore(); scrollTo(0,0) }

function setAdminTab(tab) { adminTab = tab; renderAdmin(); scrollTo(0,0) }

function handleClick(event) {
  const control = event.target.closest('[data-action]'); if (!control) return
  const action = control.dataset.action
  if (action === 'go-admin') goAdmin()
  if (action === 'go-store') goStore()
  if (action === 'menu') document.querySelector('.main-nav')?.classList.toggle('main-nav--open')
  if (action === 'category') { filters.category = control.dataset.value; drawCatalog() }
  if (action === 'detail') showDetail(control.dataset.id)
  if (action === 'inquiry' || action === 'detail-inquiry') showInquiry(control.dataset.id)
  if (action === 'custom-inquiry') showInquiry()
  if (action === 'close-modal') closeModal()
  if (action === 'backdrop' && event.target === control) closeModal()
  if (action === 'admin-tab') setAdminTab(control.dataset.tab)
  if (action === 'new-opportunity') showNewOpportunity()
  if (action === 'reset-calculator') { calculator = { resalePrice:34500,hammerPrice:23500,commissionRate:15,transport:2800,repairs:900,paperwork:350,contingency:600,targetMargin:20 }; renderAdmin() }
  if (action === 'toggle-lead') { leads = leads.map(lead => lead.id === control.dataset.id ? { ...lead, status: lead.status === 'Nuevo' ? 'Contactado' : 'Nuevo' } : lead); save(STORAGE.leads, leads); renderAdmin() }
}

document.addEventListener('click', handleClick)
document.addEventListener('input', event => {
  if (event.target.id === 'catalog-search') { filters.query = event.target.value; drawCatalog() }
  if (event.target.dataset.calc) { calculator[event.target.dataset.calc] = Number(event.target.value); const result = document.querySelector('#calculator-result'); if (result) result.innerHTML = calculatorResults() }
})
document.addEventListener('change', event => {
  if (event.target.id === 'availability-filter') { filters.availability = event.target.value; drawCatalog() }
  if (event.target.id === 'admin-mobile-tab') setAdminTab(event.target.value)
})
document.addEventListener('submit', event => {
  if (event.target.id === 'inquiry-form') {
    event.preventDefault(); const data = new FormData(event.target); const asset = assets.find(item => item.id === event.target.dataset.asset)
    leads = [{ id:`SOL-${String(Date.now()).slice(-6)}`, assetId:asset?.id || 'custom-search', assetTitle:asset?.title || 'Búsqueda personalizada', name:data.get('name'), company:data.get('company'), email:data.get('email'), phone:data.get('phone'), message:data.get('message'), createdAt:new Date().toISOString(), status:'Nuevo' }, ...leads]
    save(STORAGE.leads, leads); showSuccess()
  }
  if (event.target.id === 'opportunity-form') {
    event.preventDefault(); const data = new FormData(event.target); const id = `custom-${Date.now()}`; const status = data.get('status'); const category = data.get('category')
    const asset = { id, reference:`SE-${String(Date.now()).slice(-4)}`, title:data.get('title'), subtitle:'Oportunidad añadida desde el panel', category, availability:status === 'Publicado' || status === 'Adjudicado' ? 'available' : 'on-demand', price:Number(data.get('price')), location:data.get('location'), metricValue:status, description:'Activo en análisis. Completa su descripción y documentación antes de publicarlo en producción.', highlights:['Información pendiente de completar','Costes introducidos en el panel','Fuente guardada de forma privada'], image:categoryImages[category], sourceUrl:data.get('sourceUrl'), auctionEstimate:Number(data.get('hammer')), commissionRate:Number(data.get('commission')), fixedCosts:Number(data.get('fixed')), pipelineStatus:status, deadline:data.get('deadline') || '', createdAt:new Date().toISOString() }
    const custom = [asset, ...load(STORAGE.assets, [])]; save(STORAGE.assets, custom); assets = [asset, ...assets]; closeModal(); renderAdmin()
  }
})
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal() })
window.addEventListener('hashchange', () => { const next = location.hash === '#admin' ? 'admin' : 'store'; if (next !== currentView) render() })

render()
