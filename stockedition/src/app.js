const STORAGE = {
  assets: 'stockedition.customAssets',
  leads: 'stockedition.leads',
}

const SERVICE_RATE = 10
const SERVICE_VAT_RATE = 21
const CHANNEL_URL = 'https://www.escrapalia.com/'

const defaultAssets = [
  {
    id: 'ford-transit-custom', reference: 'SE-2401', title: 'Ford Transit Custom 320',
    subtitle: 'Furgón profesional · L2H1 · diésel', category: 'Vehículos', availability: 'available',
    price: 18900, location: 'Madrid', year: 2021, metricValue: '68.400 km',
    description: 'Unidad profesional de demostración con documentación pendiente de verificación. El precio y la disponibilidad deben confirmarse antes de cualquier encargo.',
    highlights: ['Historial documental revisado', 'Dos llaves', 'Entrega coordinada', 'Inspección previa disponible'],
    image: './public/assets/transit.svg', auctionEstimate: 13200, commissionRate: 12, fixedCosts: 1750, pipelineStatus: 'Publicado', createdAt: '2026-05-12',
  },
  {
    id: 'haas-vf2', reference: 'SE-2402', title: 'Centro de mecanizado Haas VF-2',
    subtitle: 'CNC vertical · 3 ejes · cono CT40', category: 'Maquinaria', availability: 'on-demand',
    price: 34500, location: 'País Vasco', year: 2018, metricValue: '7.860 h',
    description: 'Oportunidad bajo pedido. Validamos demanda antes de adquirirla y confirmamos precio final después de la inspección técnica.',
    highlights: ['Vídeo de funcionamiento solicitado', 'Carga cotizada', 'Inspección técnica opcional', 'Precio objetivo, sujeto a adjudicación'],
    image: './public/assets/cnc.svg', auctionEstimate: 23500, commissionRate: 15, fixedCosts: 4650, pipelineStatus: 'Demanda validada', deadline: '2026-06-18', createdAt: '2026-05-18',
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
function money(value) { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(Number(value) || 0) }
function date(value) { return value ? new Date(`${value}`.slice(0, 10) + 'T12:00:00').toLocaleDateString('es-ES') : '—' }
function brand(inverse = false) { return `<span class="brand ${inverse ? 'brand--inverse' : ''}"><span class="brand__mark"><i></i><i></i><i></i></span><span>Stock<span>Edition</span></span></span>` }

let assets = [...load(STORAGE.assets, []), ...defaultAssets]
let leads = load(STORAGE.leads, [])
let currentView = location.hash === '#admin' ? 'admin' : 'store'
let adminTab = 'Resumen'
let filters = { category: 'Todos', availability: 'all', query: '' }
let calculator = { clientBudget: 40000, hammerPrice: 23500, commissionRate: 15, transport: 2800, repairs: 900, paperwork: 350, contingency: 600, serviceRate: SERVICE_RATE, serviceVatRate: SERVICE_VAT_RATE }

const root = document.querySelector('#root')
const modalRoot = document.querySelector('#modal-root')

function heroTemplate() {
  return `<section class="hero" id="top">
    <div class="hero__copy">
      <div class="eyebrow"><span></span> Compra asistida B2B · comisión solo por éxito</div>
      <h1>El activo correcto.<br>El coste <em>claro.</em><br>Sin pujar a ciegas.</h1>
      <p>Localizamos oportunidades profesionales, calculamos la operación completa y cobramos un 10 % más IVA únicamente si la adquisición se formaliza.</p>
      <div class="hero__actions"><a class="button button--acid" href="#catalogo">Ver oportunidades ${icon('arrow')}</a><a class="text-link" href="#comision">Cómo cobramos <span>↘</span></a></div>
    </div>
    <div class="hero__visual" aria-label="Ejemplo de encargo StockEdition">
      <div class="visual-orbit visual-orbit--one"></div><div class="visual-orbit visual-orbit--two"></div>
      <div class="selection-card selection-card--back"><span>ENC / 2408</span><strong>Trazable</strong></div>
      <div class="selection-card"><div class="selection-card__head"><span>RESUMEN DE ENCARGO</span><span>SE–2402</span></div><div class="selection-card__shape"><span>10</span><i>%</i></div><div class="selection-card__title">Compra asistida</div><div class="selection-card__meta"><span>Total estimado</span><strong>38.674,50 €</strong></div><div class="selection-card__score"><span>Comisión visible</span><div><i></i><i></i><i></i><i></i><i></i></div></div><div class="selection-card__stamp">10 % + IVA<br>SOLO CON ÉXITO</div></div>
      <div class="hero-note"><span>01</span><p>Encargo<br><strong>identificado</strong></p></div><div class="hero-note hero-note--right"><span>02</span><p>Comisión<br><strong>transparente</strong></p></div>
    </div>
    <div class="hero__footer"><span>10 % solo si hay adquisición</span><span>Solicitud empresarial trazable</span><span>Sin afiliación oculta</span></div>
  </section>`
}

function assetCard(asset) {
  const demand = asset.availability === 'on-demand'
  const quote = pricingFor(asset)
  return `<article class="asset-card">
    <button class="asset-card__image" data-action="detail" data-id="${esc(asset.id)}" aria-label="Ver ${esc(asset.title)}"><img src="${esc(asset.image)}" alt=""><span class="status-pill ${demand ? 'status-pill--request' : ''}"><i></i>${demand ? 'Sujeto a adjudicación' : 'Oportunidad validada'}</span><span class="asset-card__reference">${esc(asset.reference)}</span><span class="asset-card__open">${icon('arrow')}</span></button>
    <div class="asset-card__body"><div class="asset-card__category">${esc(asset.category)}</div><h3><button data-action="detail" data-id="${esc(asset.id)}">${esc(asset.title)}</button></h3><p>${esc(asset.subtitle)}</p><div class="asset-card__facts"><span>${icon('map', 16)} ${esc(asset.location)}</span>${asset.year ? `<span>${esc(asset.year)}</span>` : ''}<span>${esc(asset.metricValue)}</span></div><div class="asset-card__bottom"><div><small>Total estimado del encargo</small><strong>${money(quote.total)}</strong><small>Base ${money(quote.base)} · gestión 10 % + IVA</small></div><button class="circle-action" data-action="inquiry" data-id="${esc(asset.id)}" aria-label="Solicitar encargo">${icon('arrow')}</button></div></div>
  </article>`
}

function catalogSection() {
  return `<section class="catalog section" id="catalogo">
    <div class="section-heading"><div><span class="section-number">01</span><div class="eyebrow"><span></span> Oportunidades demostrativas</div></div><div><h2>Activos con<br><em>coste transparente.</em></h2><p>El importe mostrado suma el precio base, nuestra gestión del 10 % y el IVA de esa gestión. Transporte, impuestos del bien y costes de terceros se confirman antes de firmar.</p></div></div>
    <div class="catalog-toolbar"><div class="category-tabs" role="tablist" aria-label="Categorías">${['Todos','Vehículos','Maquinaria','Equipamiento','Inmobiliario'].map(item => `<button data-action="category" data-value="${item}" class="${filters.category === item ? 'active' : ''}">${item}</button>`).join('')}</div><div class="catalog-controls"><label class="search-box">${icon('search',18)}<input id="catalog-search" value="${esc(filters.query)}" placeholder="Buscar" aria-label="Buscar activos"></label><select id="availability-filter" aria-label="Filtrar disponibilidad"><option value="all">Todos los estados</option><option value="available">Validado</option><option value="on-demand">Sujeto a adjudicación</option></select></div></div>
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
    ['01','Localizamos','Identificamos oportunidades en canales profesionales sin copiar su catálogo ni presentarnos como afiliados.'],
    ['02','Presupuestamos','Separamos precio base, costes de terceros, gestión del 10 % e IVA antes de aceptar el encargo.'],
    ['03','Documentamos','La empresa cliente recibe una referencia y debe aceptar las condiciones antes de iniciar la gestión.'],
    ['04','Liquidamos','La comisión nace únicamente cuando la adquisición se formaliza. Si no hay éxito, no se devenga.'],
  ]
  return `<section class="method section" id="metodo"><div class="method__intro"><span class="section-number">02</span><div class="eyebrow eyebrow--light"><span></span> El método</div><h2>De oportunidad<br>a encargo <em>trazable.</em></h2><p>StockEdition presta un servicio empresarial de búsqueda y apoyo a la adquisición. No vende activos que todavía no posee.</p></div><div class="method__steps">${steps.map(([n,t,b]) => `<article><span>${n}</span><div class="step-icon"><i></i><i></i><i></i></div><h3>${t}</h3><p>${b}</p></article>`).join('')}</div></section>`
}

function criteriaTemplate() {
  return `<section class="criteria section" id="criterio"><div class="criteria__visual"><div class="criteria__rings"><i></i><i></i><i></i><span>10</span></div><div class="criteria__label">COMISIÓN<br>VISIBLE Y<br>CONDICIONADA</div></div><div class="criteria__copy"><span class="section-number">04</span><div class="eyebrow"><span></span> Por qué StockEdition</div><h2>Intermediación.<br>Sin <em>letra pequeña.</em></h2><p class="criteria__lead">El cliente conoce nuestra función, la base de cálculo y el coste del servicio antes de autorizar cualquier gestión.</p><ul><li>${icon('shield')}<div><strong>Sin falsa disponibilidad</strong><span>Una oportunidad sujeta a adjudicación nunca se presenta como inventario propio.</span></div></li><li>${icon('calculator')}<div><strong>10 % más IVA, desglosado</strong><span>La comisión se calcula sobre el precio base indicado y aparece separada.</span></div></li><li>${icon('document')}<div><strong>Referencia de encargo</strong><span>Cada solicitud queda identificada para poder acreditar su origen y seguimiento.</span></div></li></ul></div></section>`
}

function commissionTemplate() {
  const example = priceBreakdown(10000)
  return `<section class="commission-section section" id="comision"><div class="commission-copy"><span class="section-number">03</span><div class="eyebrow"><span></span> Comisión por éxito</div><h2>Sabes cuánto<br>pagas <em>antes.</em></h2><p>La comisión de StockEdition es el 10 % del precio base del activo. El IVA se aplica únicamente a nuestro servicio. Los costes de la plataforma de origen, transporte, impuestos y revisión se presupuestan aparte.</p><button class="text-link" data-action="legal" data-legal="terms">Leer condiciones del servicio <span>↗</span></button></div><div class="commission-example"><div class="commission-example__head"><span>EJEMPLO DE CÁLCULO</span><span>OPERACIÓN B2B</span></div><dl><div><dt>Precio base del activo</dt><dd>${money(example.base)}</dd></div><div class="fee-line"><dt>Gestión StockEdition · 10 %</dt><dd>${money(example.fee)}</dd></div><div><dt>IVA 21 % sobre la gestión</dt><dd>${money(example.feeVat)}</dd></div><div class="commission-total"><dt>Subtotal estimado</dt><dd>${money(example.total)}</dd></div></dl><p>No incluye costes de terceros. La comisión solo se devenga si la adquisición se formaliza conforme al encargo aceptado.</p></div></section>`
}

function channelTemplate() {
  return `<section class="channel-section section"><div><span class="channel-tag">CANAL EXTERNO MONITORIZADO</span><h2>Escrapalia</h2><p>StockEdition es un servicio independiente y no está afiliado, patrocinado ni respaldado por Escrapalia. No copiamos su catálogo. Podemos analizar oportunidades públicas y enlazar al anuncio original cuando exista un encargo empresarial.</p></div><a class="button button--dark" href="${CHANNEL_URL}" target="_blank" rel="noreferrer">Visitar página original ${icon('external')}</a></section>`
}

function renderStore() {
  root.innerHTML = `<div class="storefront"><div class="demo-bar"><span>MVP B2B</span> Activos ficticios · gestión 10 % + IVA · contratación desactivada</div><header class="site-header"><a href="#top" class="header-brand">${brand()}</a><nav class="main-nav" aria-label="Navegación principal"><a href="#catalogo">Oportunidades</a><a href="#comision">Comisión</a><a href="#metodo">Cómo funciona</a><button class="nav-admin" data-action="go-admin">Panel demo ${icon('arrow',16)}</button></nav><div class="header-actions"><a class="button button--dark button--small" href="#catalogo">Ver activos ${icon('arrow',17)}</a><button class="menu-button" data-action="menu" aria-label="Abrir menú">${icon('menu')}</button></div></header>
  <main>${heroTemplate()}${catalogSection()}${commissionTemplate()}${methodTemplate()}${channelTemplate()}${criteriaTemplate()}<section class="callout section"><span class="callout__index">ENC—00</span><div><div class="eyebrow eyebrow--light"><span></span> Encargo empresarial</div><h2>¿Buscas algo<br>que aún no está aquí?</h2></div><div><p>Indica el activo, el destino y el presupuesto máximo. Recibirás un desglose antes de autorizar la gestión.</p><button class="button button--acid" data-action="custom-inquiry">Solicitar encargo ${icon('arrow')}</button></div></section></main>
  <footer class="footer"><div class="footer__top">${brand(true)}<p>Compra asistida B2B.<br>10 % solo con éxito.</p><button class="text-link text-link--light" data-action="go-admin">Acceso al panel ${icon('arrow',17)}</button></div><div class="footer-legal"><button data-action="legal" data-legal="notice">Aviso legal</button><button data-action="legal" data-legal="terms">Condiciones del servicio</button><button data-action="legal" data-legal="privacy">Privacidad</button><span>Independiente de Escrapalia</span></div><div class="footer__bottom"><span>© 2026 StockEdition · MVP demostrativo</span><span>Madrid · España</span><span>No admite contratación ni pagos reales</span></div></footer></div>`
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
  const quote = pricingFor(asset)
  openModal(`<div class="detail"><div class="detail__image"><img src="${esc(asset.image)}" alt=""><span class="status-pill ${demand ? 'status-pill--request' : ''}"><i></i>${demand ? 'Sujeto a adjudicación' : 'Oportunidad validada'}</span></div><div class="detail__content"><span class="detail__reference">${esc(asset.reference)} · ${esc(asset.category)}</span><h2>${esc(asset.title)}</h2><p class="detail__subtitle">${esc(asset.subtitle)}</p><div class="fee-breakdown"><div><span>Precio base estimado</span><strong>${money(quote.base)}</strong></div><div><span>Gestión StockEdition · 10 %</span><strong>${money(quote.fee)}</strong></div><div><span>IVA sobre la gestión · 21 %</span><strong>${money(quote.feeVat)}</strong></div><div class="fee-breakdown__total"><span>Subtotal estimado</span><strong>${money(quote.total)}</strong></div></div><p class="fee-caveat">No incluye comisión del canal de origen, transporte, impuestos del activo, inspección ni otros costes de terceros.</p><div class="detail__facts"><span>${icon('map')} ${esc(asset.location)}</span>${asset.year ? `<span>${icon('clock')} ${asset.year}</span>` : ''}<span>${icon('trend')} ${esc(asset.metricValue)}</span></div><p class="detail__description">${esc(asset.description)}</p><ul class="detail__highlights">${asset.highlights.map(item => `<li>${icon('check',18)} ${esc(item)}</li>`).join('')}</ul><div class="conditional-note">${icon('document')}<p><strong>Solicitud B2B no vinculante.</strong> El activo no se considera reservado ni adquirido. StockEdition solo cobrará su gestión si existe un encargo aceptado y la adquisición se formaliza.</p></div><button class="button button--dark button--full" data-action="detail-inquiry" data-id="${esc(asset.id)}">Solicitar encargo de compra ${icon('arrow')}</button></div></div>`, true)
}

function showInquiry(id = '') {
  const asset = assets.find(item => item.id === id)
  const title = asset ? asset.title : 'Búsqueda personalizada'
  const quote = asset ? pricingFor(asset) : null
  openModal(`<form class="inquiry-form" id="inquiry-form" data-asset="${asset ? esc(asset.id) : ''}"><div class="eyebrow"><span></span> Solicitud empresarial no vinculante</div><h2>${asset ? 'Solicita el encargo.' : 'Define la búsqueda.'}</h2><div class="inquiry-form__asset"><small>Referencia</small><strong>${esc(title)}</strong>${asset ? `<span>${esc(asset.reference)} · estimado ${money(quote.total)}</span>` : '<span>Presupuesto por definir</span>'}</div>${asset ? `<div class="compact-breakdown"><span>Base <b>${money(quote.base)}</b></span><span>Gestión 10 % <b>${money(quote.fee)}</b></span><span>IVA gestión <b>${money(quote.feeVat)}</b></span></div>` : ''}<div class="form-grid"><label>Representante de la empresa<input name="name" required></label><label>Empresa o profesional<input name="company" required></label><label>NIF/CIF empresarial<input name="taxId" required autocomplete="off"></label><label>Presupuesto máximo<input name="budget" type="number" min="0" value="${asset ? Math.ceil(quote.total) : ''}" required></label><label>Correo electrónico<input name="email" type="email" required></label><label>Teléfono<input name="phone" type="tel" required></label><label class="form-grid__wide">Necesidades y destino<textarea name="message" rows="3" placeholder="Entrega, inspección, documentación, provincia..."></textarea></label></div><label class="consent"><input required name="businessConfirm" type="checkbox"><span>Confirmo que actúo como empresa o profesional, no como consumidor.</span></label><label class="consent"><input required name="feeConfirm" type="checkbox"><span>Entiendo que, si se formaliza la adquisición mediante un encargo aceptado, la gestión de StockEdition será del 10 % del precio base más el IVA aplicable.</span></label><label class="consent"><input required name="privacyConfirm" type="checkbox"><span>Acepto el tratamiento de los datos para responder a esta solicitud. Esta versión es un MVP y no formaliza todavía un contrato.</span></label><div class="form-legal-links"><button type="button" data-action="legal" data-legal="terms">Condiciones</button><button type="button" data-action="legal" data-legal="privacy">Privacidad</button></div><button class="button button--acid button--full" type="submit">Registrar solicitud de encargo ${icon('arrow')}</button></form>`)
}

function showSuccess(lead) {
  openModal(`<div class="success-state"><span>${icon('check',30)}</span><div class="eyebrow"><span></span> Solicitud registrada</div><h2>Referencia<br><em>${esc(lead.id)}</em></h2><p>Se ha creado una solicitud no vinculante. Antes de iniciar cualquier gestión real deberán verificarse la empresa, el activo, todos los costes y las condiciones firmadas.</p>${lead.baseAmount ? `<div class="success-breakdown"><span>Base estimada <b>${money(lead.baseAmount)}</b></span><span>Gestión potencial <b>${money(lead.serviceFee)}</b></span><span>IVA gestión <b>${money(lead.serviceVat)}</b></span></div>` : ''}<button class="button button--dark" data-action="print-summary">Imprimir referencia ${icon('document')}</button><button class="text-link success-close" data-action="close-modal">Cerrar</button></div>`)
}

function showLegal(type) {
  const documents = {
    notice: ['Aviso legal', `<p class="legal-warning"><strong>Pendiente de completar.</strong> Antes de activar contratos deben incorporarse nombre o razón social, NIF/CIF, domicilio, correo, datos registrales y medios de contacto del titular.</p><h3>Naturaleza del sitio</h3><p>StockEdition es un prototipo de servicio independiente de búsqueda y apoyo a la adquisición de activos para empresas y profesionales. No mantiene afiliación con Escrapalia ni con otros canales externos mencionados.</p><h3>Propiedad intelectual</h3><p>El diseño, código e ilustraciones del prototipo son propios. Las marcas de terceros pertenecen a sus titulares y solo se mencionan para identificar canales externos.</p>`],
    terms: ['Condiciones del servicio B2B', `<p class="legal-warning"><strong>Borrador no contractual.</strong> Requiere revisión profesional e identificación fiscal del prestador antes de aceptar encargos.</p><h3>1. Ámbito</h3><p>Servicio dirigido exclusivamente a empresas y profesionales. La solicitud web no constituye por sí sola un mandato, reserva, compraventa ni garantía de adjudicación.</p><h3>2. Comisión</h3><p>La comisión propuesta es el 10 % del precio base expresamente indicado en el encargo, más el IVA aplicable al servicio. Solo se devenga cuando la adquisición se formaliza como resultado del encargo aceptado.</p><h3>3. Costes externos</h3><p>Comisiones de la plataforma de origen, impuestos del activo, transporte, inspección, reparación, almacenamiento y documentación no forman parte de ese 10 % salvo presupuesto escrito.</p><h3>4. Fuentes externas</h3><p>StockEdition actúa de forma independiente. Los activos continúan sujetos a disponibilidad, condiciones y decisiones del titular o canal de origen.</p><h3>5. Aceptación definitiva</h3><p>Cada operación deberá formalizarse en un documento individual con activo, base de cálculo, presupuesto máximo, alcance, duración, protección frente a elusión y causas de terminación.</p>`],
    privacy: ['Privacidad', `<p class="legal-warning"><strong>Pendiente de completar.</strong> Deben incorporarse la identidad y contacto del responsable antes de recoger datos reales.</p><h3>Datos tratados</h3><p>Identificación del representante, empresa, NIF/CIF, contacto, presupuesto e interés comercial.</p><h3>Finalidad y base</h3><p>Responder a solicitudes empresariales y preparar, cuando proceda, un encargo. La base jurídica concreta y los plazos de conservación deberán ser validados antes de producción.</p><h3>Destinatarios y derechos</h3><p>No se prevé comunicar datos a canales externos sin informar al cliente. Deben habilitarse medios para ejercer acceso, rectificación, supresión, oposición, limitación y portabilidad.</p>`],
  }
  const [title, body] = documents[type] || documents.notice
  openModal(`<article class="legal-document"><div class="eyebrow"><span></span> Documento informativo</div><h2>${title}</h2>${body}<button class="button button--dark" data-action="close-modal">Cerrar ${icon('arrow')}</button></article>`)
}

function metricCard(iconName, label, value, detail, tone) {
  return `<article class="metric-card metric-card--${tone}"><div class="metric-card__top"><span>${icon(iconName)}</span><small>${label}</small></div><strong>${value}</strong><p>${detail}</p></article>`
}

function priceBreakdown(baseValue, serviceRate = SERVICE_RATE, vatRate = SERVICE_VAT_RATE) {
  const base = Number(baseValue) || 0
  const fee = base * (Number(serviceRate) || 0) / 100
  const feeVat = fee * (Number(vatRate) || 0) / 100
  return { base, fee, feeVat, total: base + fee + feeVat }
}

function pricingFor(asset) {
  return priceBreakdown(asset.price)
}

function acquisitionFor(asset) {
  const hammer = Number(asset.auctionEstimate) || 0
  const platformFee = hammer * (Number(asset.commissionRate) || 0) / 100
  const thirdPartyCosts = Number(asset.fixedCosts) || 0
  const service = priceBreakdown(asset.price)
  return { hammer, platformFee, thirdPartyCosts, ...service }
}

function overviewTemplate() {
  const baseValue = assets.reduce((sum, asset) => sum + Number(asset.price || 0), 0)
  const potentialFees = baseValue * SERVICE_RATE / 100
  return `<div class="admin-heading"><div><span class="admin-kicker">Vista general</span><h1>Buenos días.<br><em>Hay encargos que validar.</em></h1></div><p>Datos guardados localmente. La contratación real permanece desactivada hasta completar identidad fiscal, contratos y backend.</p></div><div class="metric-grid">${metricCard('grid','Base monitorizada',money(baseValue),`${assets.length} oportunidades demostrativas`,'acid')}${metricCard('trend','Comisión potencial · 10 %',money(potentialFees),'Ingreso bruto antes de estructura e impuestos','ink')}${metricCard('users','Solicitudes de encargo',String(leads.length).padStart(2,'0'),`${leads.filter(x => x.status === 'Nuevo').length} pendientes de validación`,'cream')}</div><div class="admin-grid-two"><section class="admin-panel"><div class="panel-title"><div><span>Pipeline</span><h2>Oportunidades recientes</h2></div><button data-action="admin-tab" data-tab="Oportunidades">Ver todas ${icon('arrow',17)}</button></div><div class="pipeline-list">${assets.slice(0,5).map(asset => { const quote = pricingFor(asset); return `<div class="pipeline-row"><img src="${esc(asset.image)}" alt=""><div><strong>${esc(asset.title)}</strong><span>${esc(asset.reference)} · base ${money(asset.price)}</span></div><span class="${stageClasses[asset.pipelineStatus] || stageClasses.Detectado}">${esc(asset.pipelineStatus || 'Detectado')}</span><strong>${money(quote.fee)}</strong></div>` }).join('')}</div></section><section class="admin-panel admin-panel--activity"><div class="panel-title"><div><span>Encargos</span><h2>Últimas solicitudes</h2></div><button data-action="admin-tab" data-tab="Solicitudes">Abrir ${icon('arrow',17)}</button></div>${leads.length ? `<div class="lead-mini-list">${leads.slice(0,4).map(lead => `<div><span>${esc(lead.name.slice(0,1).toUpperCase())}</span><div><strong>${esc(lead.name)}</strong><small>${esc(lead.id)} · ${esc(lead.assetTitle)}</small></div><time>${new Date(lead.createdAt).toLocaleDateString('es-ES',{day:'2-digit',month:'short'})}</time></div>`).join('')}</div>` : `<div class="panel-empty">${icon('mail')}<strong>Aún no hay solicitudes</strong><p>Registra una solicitud B2B desde el catálogo y aparecerá aquí.</p></div>`}</section></div>`
}

function opportunitiesTemplate() {
  return `<div class="admin-heading admin-heading--row"><div><span class="admin-kicker">Inventario y captación</span><h1>Oportunidades</h1></div><button class="button button--acid" data-action="new-opportunity">${icon('plus')} Nueva oportunidad</button></div><section class="admin-panel opportunity-panel"><div class="opportunity-table-wrap"><table class="opportunity-table"><thead><tr><th>Activo</th><th>Estado</th><th>Base pública</th><th>Gestión 10 %</th><th>IVA gestión</th><th>Total estimado</th><th>Origen privado</th></tr></thead><tbody>${assets.map(asset => { const quote = pricingFor(asset); const source = safeUrl(asset.sourceUrl); return `<tr><td><div class="table-asset"><img src="${esc(asset.image)}" alt=""><div><strong>${esc(asset.title)}</strong><span>${esc(asset.reference)} · ${esc(asset.category)}</span></div></div></td><td><span class="${stageClasses[asset.pipelineStatus] || stageClasses.Detectado}">${esc(asset.pipelineStatus || 'Detectado')}</span></td><td>${money(quote.base)}</td><td><strong>${money(quote.fee)}</strong></td><td>${money(quote.feeVat)}</td><td><strong>${money(quote.total)}</strong></td><td>${source ? `<a class="source-link" href="${esc(source)}" target="_blank" rel="noreferrer">Abrir ${icon('external', 13)}</a>` : '<span class="source-empty">Sin URL</span>'}</td></tr>` }).join('')}</tbody></table></div></section>`
}

function numberField(key, label, suffix = '€', hint = '') {
  return `<label class="number-field"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span><div><input type="number" min="0" step="any" data-calc="${key}" value="${calculator[key]}"><b>${suffix}</b></div></label>`
}

function calculatorResults() {
  const c = calculator
  const platformFee = c.hammerPrice * c.commissionRate / 100
  const fixed = c.transport + c.repairs + c.paperwork + c.contingency
  const serviceFee = c.hammerPrice * c.serviceRate / 100
  const serviceVat = serviceFee * c.serviceVatRate / 100
  const total = c.hammerPrice + platformFee + fixed + serviceFee + serviceVat
  const denominator = 1 + c.commissionRate / 100 + (c.serviceRate / 100) * (1 + c.serviceVatRate / 100)
  const maxHammer = Math.max(0, (c.clientBudget - fixed) / denominator)
  const fits = total <= c.clientBudget
  return `<aside class="calculation-result ${fits ? 'calculation-result--healthy' : 'calculation-result--risk'}"><div class="result-head"><span>${fits ? 'Operación dentro del presupuesto' : 'El total supera el presupuesto'}</span><i></i></div><div class="result-main"><small>Puja máxima según presupuesto</small><strong>${money(maxHammer)}</strong><p>Con un presupuesto máximo de ${money(c.clientBudget)} y los costes introducidos.</p></div><dl><div><dt>Precio de adjudicación</dt><dd>${money(c.hammerPrice)}</dd></div><div><dt>Comisión del canal</dt><dd>${money(platformFee)}</dd></div><div><dt>Otros costes</dt><dd>${money(fixed)}</dd></div><div class="result-profit"><dt>Gestión StockEdition · ${c.serviceRate}%</dt><dd>${money(serviceFee)}</dd></div><div><dt>IVA sobre gestión · ${c.serviceVatRate}%</dt><dd>${money(serviceVat)}</dd></div></dl><div class="result-ratios"><div><small>Total estimado cliente</small><strong>${money(total)}</strong></div><div><small>Ingreso bruto StockEdition</small><strong>${money(serviceFee)}</strong></div></div><p class="result-disclaimer">Estimación B2B. Deben confirmarse impuestos del activo, condiciones del canal y tratamiento fiscal antes de firmar.</p></aside>`
}

function calculatorTemplate() {
  return `<div class="admin-heading"><div><span class="admin-kicker">Herramienta de encargo</span><h1>Calculadora transparente</h1></div><p>Separa el coste del activo, los gastos externos y la comisión de StockEdition.</p></div><div class="calculator-layout"><section class="admin-panel calculator-form"><div class="panel-title"><div><span>Supuestos</span><h2>Coste completo de la adquisición</h2></div><button class="reset-button" data-action="reset-calculator">Restablecer</button></div><div class="calculator-fields">${numberField('clientBudget','Presupuesto máximo cliente')}${numberField('hammerPrice','Puja o adjudicación')}${numberField('commissionRate','Comisión del canal','%')}${numberField('transport','Transporte y carga')}${numberField('repairs','Inspección o reparación')}${numberField('paperwork','Documentación y trámites')}${numberField('contingency','Contingencia','€','Reserva de riesgo')}${numberField('serviceRate','Gestión StockEdition','%','Modelo fijo')}${numberField('serviceVatRate','IVA sobre gestión','%')}</div></section><div id="calculator-result">${calculatorResults()}</div></div>`
}

function leadsTemplate() {
  return `<div class="admin-heading"><div><span class="admin-kicker">Solicitudes B2B</span><h1>Encargos pendientes</h1></div><p>Una solicitud no equivale a un contrato firmado ni permite cobrar la comisión.</p></div><section class="admin-panel leads-panel">${leads.length ? `<div class="opportunity-table-wrap"><table class="opportunity-table"><thead><tr><th>Referencia y contacto</th><th>Empresa</th><th>Interés</th><th>Comisión potencial</th><th>Fecha</th><th>Estado</th></tr></thead><tbody>${leads.map(lead => `<tr><td><div class="lead-contact"><span>${esc(lead.name.slice(0,1).toUpperCase())}</span><div><strong>${esc(lead.id)}</strong><small>${esc(lead.name)} · ${esc(lead.email)}</small></div></div></td><td><strong>${esc(lead.company || 'Sin completar')}</strong><small class="table-note">${esc(lead.taxId || 'Sin NIF/CIF')}</small></td><td><strong>${esc(lead.assetTitle)}</strong>${lead.message ? `<small class="table-note">${esc(lead.message)}</small>` : ''}</td><td><strong>${money(lead.serviceFee || 0)}</strong><small class="table-note">+ ${money(lead.serviceVat || 0)} IVA</small></td><td>${new Date(lead.createdAt).toLocaleDateString('es-ES')}</td><td><button class="lead-status ${lead.status === 'Nuevo' ? 'lead-status--new' : ''}" data-action="toggle-lead" data-id="${esc(lead.id)}">${esc(lead.status)}</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="large-empty"><span>${icon('mail',30)}</span><h2>No hay solicitudes</h2><p>Registra un encargo de prueba desde el catálogo público.</p></div>`}</section>`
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
  openModal(`<form class="inquiry-form opportunity-form" id="opportunity-form"><div class="eyebrow"><span></span> Captación privada</div><h2>Nueva oportunidad</h2><div class="form-grid"><label class="form-grid__wide">Nombre del activo<input required name="title" placeholder="Ej. Torno CNC Mazak QTN"></label><label>Categoría<select name="category"><option>Vehículos</option><option selected>Maquinaria</option><option>Equipamiento</option><option>Inmobiliario</option></select></label><label>Ubicación<input required name="location"></label><label>Precio base público<input required name="price" type="number" min="0"></label><label>Puja estimada<input required name="hammer" type="number" min="0"></label><label>Comisión del canal (%)<input name="commission" type="number" min="0" value="12"></label><label>Otros costes externos<input name="fixed" type="number" min="0"></label><label>Estado<select name="status"><option>Detectado</option><option selected>En estudio</option><option>Demanda validada</option><option>Adjudicado</option><option>Publicado</option></select></label><label>Fecha límite<input name="deadline" type="date"></label><label class="form-grid__wide">URL privada del anuncio original<input name="sourceUrl" type="url" placeholder="https://..."></label></div><div class="private-note">${icon('shield')}<span>La URL del anuncio original permanece en el panel. No copies fotografías ni textos sin autorización.</span></div><button class="button button--acid button--full" type="submit">Guardar oportunidad ${icon('arrow')}</button></form>`)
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
  if (action === 'legal') showLegal(control.dataset.legal)
  if (action === 'print-summary') window.print()
  if (action === 'reset-calculator') { calculator = { clientBudget:40000,hammerPrice:23500,commissionRate:15,transport:2800,repairs:900,paperwork:350,contingency:600,serviceRate:SERVICE_RATE,serviceVatRate:SERVICE_VAT_RATE }; renderAdmin() }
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
    event.preventDefault()
    const data = new FormData(event.target)
    const asset = assets.find(item => item.id === event.target.dataset.asset)
    const quote = asset ? pricingFor(asset) : { base: 0, fee: 0, feeVat: 0, total: 0 }
    const lead = {
      id: `ENC-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      assetId: asset?.id || 'custom-search', assetTitle: asset?.title || 'Búsqueda personalizada',
      name: data.get('name'), company: data.get('company'), taxId: data.get('taxId'),
      email: data.get('email'), phone: data.get('phone'), budget: Number(data.get('budget')),
      message: data.get('message'), baseAmount: quote.base, serviceFee: quote.fee,
      serviceVat: quote.feeVat, estimatedTotal: quote.total, businessConfirmed: true,
      feeAccepted: true, createdAt: new Date().toISOString(), status: 'Nuevo',
    }
    leads = [lead, ...leads]
    save(STORAGE.leads, leads)
    showSuccess(lead)
  }
  if (event.target.id === 'opportunity-form') {
    event.preventDefault(); const data = new FormData(event.target); const id = `custom-${Date.now()}`; const status = data.get('status'); const category = data.get('category')
    const asset = { id, reference:`SE-${String(Date.now()).slice(-4)}`, title:data.get('title'), subtitle:'Oportunidad añadida desde el panel', category, availability:status === 'Publicado' || status === 'Adjudicado' ? 'available' : 'on-demand', price:Number(data.get('price')), location:data.get('location'), metricValue:status, description:'Activo en análisis. Completa su descripción y documentación antes de publicarlo.', highlights:['Información pendiente de verificar','Gestión StockEdition del 10 % desglosada','Fuente guardada de forma privada'], image:categoryImages[category], sourceUrl:data.get('sourceUrl'), auctionEstimate:Number(data.get('hammer')), commissionRate:Number(data.get('commission')), fixedCosts:Number(data.get('fixed')), pipelineStatus:status, deadline:data.get('deadline') || '', createdAt:new Date().toISOString() }
    const custom = [asset, ...load(STORAGE.assets, [])]; save(STORAGE.assets, custom); assets = [asset, ...assets]; closeModal(); renderAdmin()
  }
})

document.addEventListener('keydown', event => { if (event.key === 'Escape') closeModal() })
window.addEventListener('hashchange', () => { const next = location.hash === '#admin' ? 'admin' : 'store'; if (next !== currentView) render() })

render()
