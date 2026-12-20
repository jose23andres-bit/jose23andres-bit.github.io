/* VOLVER A TI · ORÍGENES — CRM · definición de módulos y motor genérico de listas, tableros y fichas. */
(function () {
  'use strict';
  const VT = window.VT, D = VT.Data, { esc, L, lab, pill, money, fmtD, fmtDT, kg, num } = VT;
  const ui = VT.ui = { q: '', sort: {}, page: {}, sel: {}, mode: { orders: 'board', quotes: 'board', leads: 'board', incidents: 'board' }, filters: {}, tab: {}, closed: false };

  /* ── Ayudas de datos ── */
  const T = t => D.t[t] || [];
  const byId = (t, id) => T(t).find(x => String(x.id) === String(id));
  const live = rows => rows.filter(r => !r.deleted_at);
  const member = id => T('team_members').find(m => m.id === id);
  const memHtml = id => { const m = member(id); return m ? `<span class="mem">${(m.flags || []).map(f => VT.FLAG[f] || '').join('')}${esc(m.full_name.split(' ')[0] + ' ' + (m.full_name.split(' ')[1] || '').slice(0, 1) + '.')}</span>` : '<span class="pill warn">Sin asignar</span>'; };
  const memOpts = () => T('team_members').filter(m => m.active).sort((a, b) => a.sort_order - b.sort_order).map(m => [m.id, m.full_name + ' · ' + m.role_title]);
  const list = k => { const l = D.setting('lists') || {}; return (l[k] || []).map(x => [x, x.charAt(0).toUpperCase() + x.slice(1)]); };
  const refOpts = (t, labelFn, filter) => () => live(T(t)).filter(filter || (() => true)).map(r => [r.id, labelFn(r)]);
  const cur = [['EUR', 'EUR (€)'], ['USD', 'USD (US$)']];
  const mkHtml = m => { m = m || 'es'; const f = m === 'ambos' ? ['es', 've'] : [m]; return `<span class="mem">${f.map(x => VT.FLAG[x] || '').join('')}${esc(lab('markets', m))}</span>`; };
  const myMarket = () => { const tm = T('team_members').find(m => D.me && m.profile_id === D.me.id); return tm && (tm.flags || []).join() === 've' ? 've' : 'es'; };
  Object.assign(VT, { T, byId, live, member, memHtml, memOpts, list, refOpts, mkHtml });

  /* ── Definición de entidades ── */
  const ENT = VT.ENT = {
    orders: { table: 'orders', module: 'orders', route: 'pedidos', title: 'Pedidos', one: 'pedido', soft: true,
      label: r => r.number || 'Pedido', search: r => [r.number, r.client_name, r.client_phone, r.recipient_name, r.recipient_phone, r.city, r.items_text, r.tracking],
      stages: { field: 'status', list: 'orderStatus', hideClosed: ['cancelado', 'reembolsado', 'entregado'] },
      filters: [['direction', 'Tipo de envío', () => L.dirs], ['assigned_member', 'Responsable', memOpts], ['payment_status', 'Cobro', () => L.payStatus], ['channel', 'Canal', () => list('channels')]],
      cols: [{ k: 'number', l: 'Pedido', f: r => `<b>${esc(r.number)}</b>` }, { k: 'created_at', l: 'Fecha', f: r => fmtD(r.created_at) },
        { k: 'client_name', l: 'Cliente', f: r => esc(r.client_name || '—') }, { k: 'assigned_member', l: 'Responsable', f: r => memHtml(r.assigned_member) },
        { k: 'direction', l: 'Envío', f: r => esc(lab('dirs', r.direction)) }, { k: 'items_text', l: 'Contenido', f: r => esc((r.items_text || '—').slice(0, 60)), wrap: true },
        { k: 'kg_gross', l: 'Peso', num: true, f: r => kg(r.kg_gross) }, { k: 'total', l: 'Total', num: true, f: r => r.price_confirmed ? money(r.total, r.currency) : '<span class="pill warn">Pendiente</span>', sort: r => Number(r.total) || 0 },
        { k: 'status', l: 'Estado', f: r => pill('orderStatus', r.status) }, { k: 'payment_status', l: 'Cobro', f: r => pill('payStatus', r.payment_status) }],
      card: r => `<b>${esc(r.number)}</b><small>${esc(r.client_name || '—')} · ${esc(lab('dirs', r.direction))}</small><small>${memHtml(r.assigned_member)} · ${r.price_confirmed ? money(r.total, r.currency) : 'Precio pendiente'}</small>`,
      def: () => ({ direction: 'es-ve', channel: 'whatsapp', status: 'recibido', currency: 'EUR', priority: 'normal' }),
      fields: [
        { k: 'client_name', l: 'Cliente (quien hace el pedido)', req: true }, { k: 'client_sex', l: 'Tratamiento', t: 'select', opts: L.sex, hint: 'Decide el reparto de España a Venezuela' },
        { k: 'client_phone', l: 'Teléfono del cliente', t: 'tel' }, { k: 'client_email', l: 'Correo del cliente', t: 'email' },
        { k: 'direction', l: 'Tipo de envío', t: 'select', opts: L.dirs, req: true }, { k: 'channel', l: 'Canal', t: 'select', opts: () => list('channels') },
        { k: 'assigned_member', l: 'Responsable', t: 'member', opts: memOpts, blank: 'Automático según las reglas', hint: 'España → Venezuela: chica → Dayana, chico → José Andrés. Venezuela → España: Carlos.' },
        { k: 'customer_id', l: 'Ficha de cliente', t: 'ref', opts: refOpts('customers', c => c.full_name + (c.phone ? ' · ' + c.phone : '')), blank: 'Sin vincular' },
        { k: 'recipient_name', l: 'Destinatario', req: true }, { k: 'recipient_phone', l: 'Teléfono del destinatario', t: 'tel' },
        { k: 'recipient_document', l: 'Cédula / documento', opt: true }, { k: 'country', l: 'País de entrega' }, { k: 'state', l: 'Estado / provincia' }, { k: 'city', l: 'Ciudad' },
        { k: 'postal_code', l: 'Código postal' }, { k: 'reference', l: 'Punto de referencia' }, { k: 'address', l: 'Dirección completa', t: 'textarea' },
        { k: 'status', l: 'Estado', t: 'select', opts: L.orderStatus, req: true }, { k: 'priority', l: 'Prioridad', t: 'select', opts: L.priority },
        { k: 'currency', l: 'Moneda', t: 'select', opts: cur }, { k: 'price_confirmed', l: 'Precio final confirmado con el cliente', t: 'check' },
        { k: 'subtotal', l: 'Productos', t: 'money', min: 0 }, { k: 'shipping_amount', l: 'Transporte cobrado', t: 'money', min: 0 }, { k: 'tax_amount', l: 'Impuestos', t: 'money', min: 0, hint: 'Configura los tipos con tu asesoría' },
        { k: 'discount_amount', l: 'Descuento', t: 'money', min: 0 }, { k: 'total', l: 'Total', t: 'money', min: 0 },
        { k: 'payment_method', l: 'Forma de pago acordada', t: 'select', opts: () => list('payment_methods') }, { k: 'tracking', l: 'Seguimiento' },
        { k: 'customer_message', l: 'Mensaje para la tarjeta', t: 'textarea' }, { k: 'internal_notes', l: 'Notas internas', t: 'textarea' }, { k: 'cancel_reason', l: 'Motivo de cancelación', hide: r => !r || r.status !== 'cancelado' }] },
    customers: { table: 'customers', module: 'customers', route: 'clientes', title: 'Clientes', one: 'cliente', soft: true,
      label: r => r.full_name, search: r => [r.full_name, r.phone, r.email, (r.tags || []).join(' '), r.notes],
      filters: [['customer_type', 'Tipo', () => L.custType], ['assigned_member', 'Responsable', memOpts], ['marketing_consent', 'Promociones', () => L.yesno]],
      cols: [{ k: 'full_name', l: 'Nombre', f: r => `<b>${esc(r.full_name)}</b>` }, { k: 'phone', l: 'Teléfono', f: r => esc(r.phone || '—') }, { k: 'email', l: 'Correo', f: r => esc(r.email || '—') },
        { k: 'marketing_consent', l: 'Promociones', f: r => r.marketing_consent ? '<span class="pill ok">Sí</span>' : '<span class="pill">No</span>', sort: r => r.marketing_consent ? 1 : 0 }, { k: 'customer_type', l: 'Tipo', f: r => esc(lab('custType', r.customer_type)) },
        { k: 'assigned_member', l: 'Responsable', f: r => memHtml(r.assigned_member) }, { k: 'tags', l: 'Etiquetas', f: r => (r.tags || []).map(t => `<span class="pill">${esc(t)}</span>`).join(' ') || '—' },
        { k: 'n', l: 'Pedidos', num: true, f: r => num(VT.custStats(r).n), sort: r => VT.custStats(r).n }, { k: 'spent', l: 'Gastado', num: true, f: r => money(VT.custStats(r).spent), sort: r => VT.custStats(r).spent },
        { k: 'last', l: 'Último pedido', f: r => fmtD(VT.custStats(r).last), sort: r => VT.custStats(r).last || '' }],
      def: () => ({ customer_type: 'individual', preferred_contact: 'whatsapp', tags: [] }),
      fields: [{ k: 'full_name', l: 'Nombre completo', req: true }, { k: 'sex', l: 'Tratamiento', t: 'select', opts: L.sex }, { k: 'phone', l: 'Teléfono / WhatsApp', t: 'tel' },
        { k: 'email', l: 'Correo', t: 'email' }, { k: 'country_code', l: 'País' }, { k: 'customer_type', l: 'Tipo', t: 'select', opts: L.custType },
        { k: 'preferred_contact', l: 'Contacto preferido', t: 'select', opts: L.contact }, { k: 'assigned_member', l: 'Responsable', t: 'member', opts: memOpts },
        { k: 'tags', l: 'Etiquetas', t: 'tags', ph: 'nuevo, recurrente, VIP…' }, { k: 'source', l: 'Origen' },
        { k: 'marketing_consent', l: 'Acepta recibir promociones', t: 'check', hint: 'Solo si lo marcó en la web o lo pidió. Si pide la baja, desmárcalo.' }, { k: 'marketing_consent_at', l: 'Aceptó las promociones el', t: 'datetime', ro: true }, { k: 'privacy_consent_at', l: 'Aceptó la privacidad el', t: 'datetime' },
        { k: 'consent_source', l: 'Cómo lo aceptó' }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    addresses: { table: 'customer_addresses', module: 'customers', title: 'Destinatarios', one: 'destinatario', soft: true, label: r => r.recipient_name || r.label,
      fields: [{ k: 'label', l: 'Etiqueta', ph: 'Casa de mamá' }, { k: 'relationship', l: 'Relación', ph: 'madre, hermano…' }, { k: 'recipient_name', l: 'Destinatario', req: true },
        { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'document_id', l: 'Cédula / documento' }, { k: 'country', l: 'País', req: true }, { k: 'state', l: 'Estado / provincia' },
        { k: 'city', l: 'Ciudad' }, { k: 'postal_code', l: 'Código postal' }, { k: 'reference', l: 'Punto de referencia' }, { k: 'address_line', l: 'Dirección', t: 'textarea' }, { k: 'is_default', l: 'Dirección principal', t: 'check' }] },
    quotes: { table: 'quotes', module: 'quotes', route: 'presupuestos', title: 'Presupuestos', one: 'presupuesto', soft: true, delLabel: 'Borrar',
      label: r => (r.quote_number || 'Presupuesto') + ' · ' + (r.contact_name || ''), search: r => [r.quote_number, r.contact_name, r.contact_phone, r.title, r.delivery_city, r.notes],
      stages: { field: 'status', list: 'quoteStatus', hideClosed: ['rejected', 'expired', 'converted'], moves: ['por_validar', 'new', 'contacted', 'preparing', 'sent', 'accepted', 'rejected', 'expired'] },
      filters: [['request_type', 'Tipo', () => L.quoteType], ['assigned_member', 'Responsable', memOpts]],
      cols: [{ k: 'quote_number', l: 'Referencia', f: r => `<b>${esc(r.quote_number)}</b>` }, { k: 'created_at', l: 'Fecha', f: r => fmtD(r.created_at) }, { k: 'request_type', l: 'Tipo', f: r => esc(lab('quoteType', r.request_type)) },
        { k: 'contact_name', l: 'Contacto', f: r => esc(r.contact_name || '—') }, { k: 'assigned_member', l: 'Responsable', f: r => memHtml(r.assigned_member) }, { k: 'quantity', l: 'Cestas', num: true },
        { k: 'total', l: 'Total', num: true, f: r => money(r.total, r.currency) }, { k: 'status', l: 'Estado', f: r => pill('quoteStatus', r.status) }],
      card: r => `<b>${esc(r.quote_number)}</b><small>${esc(lab('quoteType', r.request_type))} · ${esc(r.contact_name || '—')}</small><small>${memHtml(r.assigned_member)} · ${r.quantity || 1} cestas${r.total != null ? ' · ' + money(r.total, r.currency) : ''}</small>`,
      def: () => ({ request_type: 'wedding', status: 'new', quantity: 1, direction: 'es-ve', currency: 'EUR', source: 'crm' }),
      fields: [{ k: 'title', l: 'Título' }, { k: 'request_type', l: 'Tipo', t: 'select', opts: L.quoteType, req: true }, { k: 'status', l: 'Estado', t: 'select', opts: L.quoteStatus, req: true },
        { k: 'contact_name', l: 'Contacto', req: true }, { k: 'client_sex', l: 'Tratamiento', t: 'select', opts: L.sex }, { k: 'contact_phone', l: 'Teléfono', t: 'tel' }, { k: 'contact_email', l: 'Correo', t: 'email' },
        { k: 'direction', l: 'Tipo de envío', t: 'select', opts: L.dirs }, { k: 'assigned_member', l: 'Responsable', t: 'member', opts: memOpts, blank: 'Automático' },
        { k: 'customer_id', l: 'Ficha de cliente', t: 'ref', opts: refOpts('customers', c => c.full_name), blank: 'Sin vincular' },
        { k: 'delivery_country', l: 'País de entrega' }, { k: 'delivery_city', l: 'Ciudad de entrega' }, { k: 'event_date', l: 'Fecha del evento', t: 'date' }, { k: 'event_date_text', l: 'Fecha indicada por el cliente' },
        { k: 'quantity', l: 'Número de cestas', t: 'number', min: 1, step: 1 }, { k: 'budget_per_unit', l: 'Presupuesto por cesta', t: 'money', min: 0 }, { k: 'budget_text', l: 'Presupuesto indicado por el cliente' },
        { k: 'valid_until', l: 'Válido hasta', t: 'date' }, { k: 'currency', l: 'Moneda', t: 'select', opts: cur },
        { k: 'subtotal', l: 'Productos', t: 'money', min: 0 }, { k: 'shipping_amount', l: 'Transporte', t: 'money', min: 0 }, { k: 'tax_amount', l: 'Impuestos', t: 'money', min: 0 }, { k: 'total', l: 'Total', t: 'money', min: 0 },
        { k: 'notes', l: 'Detalles y personalización', t: 'textarea' }] },
    leads: { table: 'collaboration_leads', module: 'partners', route: 'colaboraciones', title: 'Colaboraciones', one: 'colaboración', soft: true,
      label: r => r.company_name, search: r => [r.reference, r.company_name, r.contact_name, r.phone, r.products, r.target_collection],
      stages: { field: 'status', list: 'collabStatus', hideClosed: ['rejected'] },
      filters: [['collaboration_type', 'Tipo', () => L.collabType], ['assigned_member', 'Responsable', memOpts]],
      cols: [{ k: 'reference', l: 'Ref.', f: r => esc(r.reference || '—') }, { k: 'company_name', l: 'Empresa o marca', f: r => `<b>${esc(r.company_name)}</b>` }, { k: 'contact_name', l: 'Contacto' },
        { k: 'products', l: 'Producto', f: r => esc((r.products || '—').slice(0, 50)), wrap: true }, { k: 'collaboration_type', l: 'Tipo', f: r => esc(r.collaboration_type || '—') },
        { k: 'assigned_member', l: 'Responsable', f: r => memHtml(r.assigned_member) }, { k: 'review_date', l: 'Revisar', f: r => fmtD(r.review_date) }, { k: 'status', l: 'Estado', f: r => pill('collabStatus', r.status) }],
      card: r => `<b>${esc(r.company_name)}</b><small>${esc((r.products || '').slice(0, 60) || '—')}</small><small>${memHtml(r.assigned_member)} · ${esc(r.collaboration_type || 'Sin tipo')}</small>`,
      def: () => ({ status: 'new', country: 'España', source: 'crm' }),
      fields: [{ k: 'company_name', l: 'Empresa o marca', req: true }, { k: 'contact_name', l: 'Persona de contacto', req: true }, { k: 'contact_sex', l: 'Tratamiento', t: 'select', opts: L.sex },
        { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'email', l: 'Correo', t: 'email' }, { k: 'country', l: 'País' }, { k: 'target_collection', l: 'Cesta en la que encaja' },
        { k: 'collaboration_type', l: 'Tipo de colaboración', t: 'select', opts: L.collabType }, { k: 'status', l: 'Estado', t: 'select', opts: L.collabStatus, req: true },
        { k: 'assigned_member', l: 'Responsable', t: 'member', opts: memOpts, blank: 'Automático' }, { k: 'review_date', l: 'Fecha de revisión', t: 'date' },
        { k: 'products', l: 'Productos', t: 'textarea' }, { k: 'offered_terms', l: 'Condiciones que ofrece', t: 'textarea' }, { k: 'agreement_terms', l: 'Acuerdo cerrado', t: 'textarea', hint: 'Solo cuando esté aceptado por ambas partes y por escrito' },
        { k: 'obligations', l: 'Obligaciones (visibilidad, menciones, plazos)', t: 'textarea' }, { k: 'internal_notes', l: 'Notas internas', t: 'textarea' }] },
    suppliers: { table: 'suppliers', module: 'partners', route: 'proveedores', title: 'Proveedores', one: 'proveedor',
      label: r => r.name, search: r => [r.name, r.contact, r.phone, r.email, r.products, r.category],
      filters: [['status', 'Estado', () => L.supplierStatus]],
      cols: [{ k: 'name', l: 'Proveedor', f: r => `<b>${esc(r.name)}</b>${r.is_brand ? ' <span class="pill gold">Marca</span>' : ''}` }, { k: 'category', l: 'Categoría' }, { k: 'contact', l: 'Contacto' },
        { k: 'phone', l: 'Teléfono' }, { k: 'products', l: 'Productos', f: r => esc((r.products || '—').slice(0, 50)), wrap: true }, { k: 'status', l: 'Estado', f: r => pill('supplierStatus', r.status) }],
      def: () => ({ status: 'por contactar', country: 'España' }),
      fields: [{ k: 'name', l: 'Nombre', req: true }, { k: 'is_brand', l: 'Es una marca (fabricante)', t: 'check' }, { k: 'category', l: 'Categoría' }, { k: 'status', l: 'Estado', t: 'select', opts: L.supplierStatus },
        { k: 'contact', l: 'Persona de contacto' }, { k: 'phone', l: 'Teléfono', t: 'tel' }, { k: 'email', l: 'Correo', t: 'email' }, { k: 'web', l: 'Web' }, { k: 'country', l: 'País' },
        { k: 'tax_id', l: 'NIF / CIF' }, { k: 'address', l: 'Dirección' }, { k: 'payment_terms', l: 'Condiciones de pago' }, { k: 'products', l: 'Productos que ofrece', t: 'textarea' },
        { k: 'quote', l: 'Presupuesto / tarifa recibida', t: 'textarea' }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    products: { table: 'products', module: 'catalog', route: 'catalogo', title: 'Productos', one: 'producto',
      label: r => r.name, search: r => [r.code, r.name, r.brand, r.sku, r.group_name],
      filters: [['category_id', 'Categoría', refOpts('categories', c => c.name)], ['publication', 'Publicación', () => L.lotStatus], ['data_status', 'Datos', () => L.dataStatus]],
      cols: [{ k: 'code', l: 'Código', f: r => `<b>${esc(r.code)}</b>` }, { k: 'name', l: 'Producto' }, { k: 'category_id', l: 'Categoría', f: r => esc((byId('categories', r.category_id) || {}).name || '—') },
        { k: 'net_weight_g', l: 'Peso neto', num: true, f: r => num(r.net_weight_g) + ' g' }, { k: 'unit_cost', l: 'Coste', num: true, f: r => money(r.unit_cost) }, { k: 'sale_price', l: 'Precio', num: true, f: r => money(r.sale_price) },
        { k: 'stock_quantity', l: 'Stock', num: true, f: r => num(r.stock_quantity, 2) }, { k: 'data_status', l: 'Datos', f: r => pill('dataStatus', r.data_status) }, { k: 'publication', l: 'Publicación', f: r => pill('lotStatus', r.publication) }],
      def: () => ({ unit: 'unidad', currency: 'EUR', active: true, publication: 'draft', data_status: 'pendiente', net_weight_g: 0, packaging_weight_g: 0 }),
      fields: [{ k: 'code', l: 'Código', req: true }, { k: 'name', l: 'Nombre', req: true }, { k: 'brand', l: 'Marca' }, { k: 'sku', l: 'SKU' }, { k: 'barcode', l: 'Código de barras' },
        { k: 'category_id', l: 'Categoría', t: 'ref', opts: refOpts('categories', c => c.name) }, { k: 'supplier_id', l: 'Proveedor', t: 'ref', opts: refOpts('suppliers', s => s.name) },
        { k: 'unit', l: 'Unidad' }, { k: 'net_weight_g', l: 'Peso neto (g)', t: 'number', min: 0, step: 1 }, { k: 'packaging_weight_g', l: 'Peso del envase (g)', t: 'number', min: 0, step: 1 },
        { k: 'volume_cm3', l: 'Volumen (cm³)', t: 'number', min: 0, step: 1 }, { k: 'length_cm', l: 'Largo (cm)', t: 'number', min: 0 }, { k: 'width_cm', l: 'Ancho (cm)', t: 'number', min: 0 }, { k: 'height_cm', l: 'Alto (cm)', t: 'number', min: 0 },
        { k: 'unit_cost', l: 'Coste unitario', t: 'money', min: 0, hint: 'Solo el confirmado por el proveedor' }, { k: 'sale_price', l: 'Precio de venta', t: 'money', min: 0 }, { k: 'currency', l: 'Moneda', t: 'select', opts: cur },
        { k: 'min_stock', l: 'Stock mínimo', t: 'number', min: 0 }, { k: 'data_status', l: 'Estado de los datos', t: 'select', opts: L.dataStatus }, { k: 'publication', l: 'Publicación', t: 'select', opts: L.lotStatus },
        { k: 'requires_carrier_approval', l: 'Requiere aprobación del transportista', t: 'check' }, { k: 'active', l: 'Activo', t: 'check' }, { k: 'image_url', l: 'Imagen (ruta o URL)', full: true }, { k: 'description', l: 'Descripción', t: 'textarea' }] },
    lots: { table: 'lots', module: 'catalog', route: 'catalogo', title: 'Packs', one: 'pack',
      label: r => r.code + ' · ' + r.name, search: r => [r.code, r.name, r.description],
      filters: [['market', 'País', () => L.markets], ['collection_id', 'Colección', refOpts('collections', c => c.name)], ['status', 'Publicación', () => L.lotStatus], ['availability', 'Disponibilidad', () => L.avail]],
      cols: [{ k: 'code', l: 'Código', f: r => `<b>${esc(r.code)}</b>` }, { k: 'name', l: 'Pack' }, { k: 'collection_id', l: 'Colección', f: r => esc((byId('collections', r.collection_id) || {}).name || '—') },
        { k: 'target_net_weight_g', l: 'Peso objetivo', num: true, f: r => kg(r.target_net_weight_g / 1000) }, { k: 'real', l: 'Peso real', num: true, f: r => kg(VT.lotWeight(r.id) / 1000), sort: r => VT.lotWeight(r.id) },
        { k: 'sale_price', l: 'Precio', num: true, f: r => r.price_confirmed ? money(r.sale_price, r.currency) : '<span class="pill warn">Pendiente</span>' },
        { k: 'market', l: 'País', f: r => mkHtml(r.market) },
        { k: 'availability', l: 'Disponibilidad', f: r => pill('avail', r.availability) }, { k: 'status', l: 'Publicación', f: r => pill('lotStatus', r.status) }],
      def: () => ({ status: 'draft', availability: 'to_confirm', currency: 'EUR', data_status: 'pendiente', target_net_weight_g: 5000, packed_weight_g: 0, market: myMarket() }),
      fields: [{ k: 'code', l: 'Código', req: true }, { k: 'name', l: 'Nombre', req: true }, { k: 'collection_id', l: 'Colección', t: 'ref', opts: refOpts('collections', c => c.name) },
        { k: 'market', l: 'Se muestra a quien vive en', t: 'select', opts: L.markets, req: true, hint: 'Venezuela: sale en la web al elegir «Vivo en Venezuela» (lo publican Carlos y Dayana). España: el catálogo de España. Hace falta «Publicado».' },
        { k: 'status', l: 'Publicación', t: 'select', opts: L.lotStatus }, { k: 'availability', l: 'Disponibilidad', t: 'select', opts: L.avail }, { k: 'data_status', l: 'Estado de los datos', t: 'select', opts: L.dataStatus },
        { k: 'target_net_weight_g', l: 'Peso neto objetivo (g)', t: 'number', min: 0, step: 1 }, { k: 'packed_weight_g', l: 'Peso embalado (g)', t: 'number', min: 0, step: 1 },
        { k: 'sale_price', l: 'Precio de venta', t: 'money', min: 0 }, { k: 'currency', l: 'Moneda', t: 'select', opts: cur }, { k: 'price_confirmed', l: 'Precio confirmado (se puede mostrar)', t: 'check' },
        { k: 'featured', l: 'Destacado', t: 'check' }, { k: 'sort_order', l: 'Orden', t: 'number', step: 1 }, { k: 'image_url', l: 'Foto del pack', t: 'photo', full: true, hint: 'Se reduce sola antes de subirla. Mejor apaisada (4:3).' }, { k: 'packaging_note', l: 'Notas de embalaje', t: 'textarea' }, { k: 'description', l: 'Descripción', t: 'textarea' }] },
    collections: { table: 'collections', module: 'catalog', title: 'Colecciones', one: 'colección', label: r => r.name, search: r => [r.name, r.slug],
      cols: [{ k: 'name', l: 'Colección', f: r => `<b>${esc(r.name)}</b>` }, { k: 'slug', l: 'Identificador' }, { k: 'n', l: 'Packs', num: true, f: r => num(T('lots').filter(l => l.collection_id === r.id).length) }, { k: 'active', l: 'Activa', f: r => r.active ? 'Sí' : 'No' }, { k: 'sort_order', l: 'Orden', num: true }],
      def: () => ({ active: true, sort_order: 100 }),
      fields: [{ k: 'name', l: 'Nombre', req: true }, { k: 'slug', l: 'Identificador', req: true }, { k: 'occasion', l: 'Ocasión' }, { k: 'sort_order', l: 'Orden', t: 'number', step: 1 }, { k: 'active', l: 'Activa', t: 'check' }, { k: 'description', l: 'Descripción', t: 'textarea' }] },
    categories: { table: 'categories', module: 'catalog', title: 'Categorías', one: 'categoría', label: r => r.name, search: r => [r.name],
      cols: [{ k: 'name', l: 'Categoría', f: r => `<b>${esc(r.name)}</b>` }, { k: 'slug', l: 'Identificador' }, { k: 'n', l: 'Productos', num: true, f: r => num(T('products').filter(p => p.category_id === r.id).length) }, { k: 'active', l: 'Activa', f: r => r.active ? 'Sí' : 'No' }],
      def: () => ({ active: true, sort_order: 100 }),
      fields: [{ k: 'name', l: 'Nombre', req: true }, { k: 'slug', l: 'Identificador', req: true }, { k: 'sort_order', l: 'Orden', t: 'number', step: 1 }, { k: 'active', l: 'Activa', t: 'check' }, { k: 'description', l: 'Descripción', t: 'textarea' }] },
    carriers: { table: 'carriers', module: 'logistics', title: 'Transportistas', one: 'transportista', label: r => r.name, search: r => [r.name, r.notes, r.contact_name],
      cols: [{ k: 'name', l: 'Transportista', f: r => `<b>${esc(r.name)}</b>${r.negotiated ? ' <span class="pill ok">B2B</span>' : ''}${r.enabled ? '' : ' <span class="pill">Desactivado</span>'}` },
        { k: 'days', l: 'Plazo comunicado' }, { k: 'rates', l: 'Tarifas', f: r => { const rs = T('carrier_rates').filter(x => x.carrier_id === r.id); return rs.length ? rs.map(x => pill('rate', x.rate_status) + (x.confirmed_at ? ' <span class="pill ok">Confirmada</span>' : '')).join(' ') : '<span class="pill warn">Sin tarifa</span>'; } },
        { k: 'contact_name', l: 'Contacto' }, { k: 'routes', l: 'Rutas', f: r => esc((r.routes || []).map(x => lab('dirs', x)).join(', ')) }],
      def: () => ({ enabled: true, negotiated: false, routes: ['es-ve'] }),
      fields: [{ k: 'name', l: 'Nombre', req: true }, { k: 'service_type', l: 'Servicio' }, { k: 'enabled', l: 'Activo en el comparador', t: 'check' }, { k: 'negotiated', l: 'Tenemos tarifa B2B negociada', t: 'check' },
        { k: 'days', l: 'Plazo comunicado', hint: 'Orientativo: no es una garantía' }, { k: 'website', l: 'Web' }, { k: 'contact_name', l: 'Contacto' }, { k: 'contact_phone', l: 'Teléfono', t: 'tel' }, { k: 'contact_email', l: 'Correo', t: 'email' },
        { k: 'routes', l: 'Rutas', t: 'tags', ph: 'es-ve, ve-es, domestic' }, { k: 'insurance_notes', l: 'Seguro', t: 'textarea' }, { k: 'documents_notes', l: 'Documentación exigida', t: 'textarea' }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    rates: { table: 'carrier_rates', module: 'logistics', title: 'Tarifas', one: 'tarifa', label: r => ((byId('carriers', r.carrier_id) || {}).name || 'Tarifa') + ' · ' + r.service,
      def: () => ({ route: 'es-ve', service: 'Aéreo', rate_status: 'pendiente', vol_div: 6000, min_charge: 0, per_box: 0, max_box_kg: 0, fuel_pct: 0, insurance_pct: 0, pickup_fee: 0, currency: 'EUR', valid_from: VT.todayISO() }),
      fields: [{ k: 'carrier_id', l: 'Transportista', t: 'ref', opts: refOpts('carriers', c => c.name), req: true }, { k: 'route', l: 'Ruta', t: 'select', opts: L.dirs }, { k: 'service', l: 'Servicio' },
        { k: 'rate_status', l: 'Tipo de tarifa', t: 'select', opts: L.rate, hint: 'Pública = la de su web. B2B = negociada por escrito.' }, { k: 'first_kg', l: 'Primer kilo', t: 'money', min: 0 }, { k: 'extra_kg', l: 'Kilo adicional', t: 'money', min: 0, hint: 'Vacío = igual que el primero' },
        { k: 'min_charge', l: 'Mínimo por envío', t: 'money', min: 0 }, { k: 'per_box', l: 'Por caja', t: 'money', min: 0 }, { k: 'max_box_kg', l: 'Máx. kg por caja (0 = sin límite)', t: 'number', min: 0 }, { k: 'vol_div', l: 'Divisor volumétrico', t: 'number', min: 1 },
        { k: 'fuel_pct', l: 'Recargo combustible %', t: 'number', min: 0 }, { k: 'insurance_pct', l: 'Seguro %', t: 'number', min: 0 }, { k: 'pickup_fee', l: 'Recogida', t: 'money', min: 0 }, { k: 'currency', l: 'Moneda', t: 'select', opts: cur },
        { k: 'transit_days', l: 'Plazo comunicado' }, { k: 'valid_from', l: 'Válida desde', t: 'date', req: true }, { k: 'valid_until', l: 'Válida hasta', t: 'date' }, { k: 'source_url', l: 'Fuente (enlace o documento)', full: true }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    purchases: { table: 'purchase_orders', module: 'purchasing', route: 'inventario', title: 'Compras', one: 'compra', label: r => r.number || 'Compra', search: r => [r.number, (byId('suppliers', r.supplier_id) || {}).name, r.invoice_number],
      filters: [['status', 'Estado', () => L.po]],
      cols: [{ k: 'number', l: 'Compra', f: r => `<b>${esc(r.number || '—')}</b>` }, { k: 'order_date', l: 'Fecha', f: r => fmtD(r.order_date) }, { k: 'supplier_id', l: 'Proveedor', f: r => esc((byId('suppliers', r.supplier_id) || {}).name || '—') },
        { k: 'expected_date', l: 'Prevista', f: r => fmtD(r.expected_date) }, { k: 'total', l: 'Total', num: true, f: r => money(r.total, r.currency) }, { k: 'invoice_number', l: 'Factura' }, { k: 'status', l: 'Estado', f: r => pill('po', r.status) }],
      def: () => ({ status: 'borrador', order_date: VT.todayISO(), currency: 'EUR', tax_amount: 0 }),
      fields: [{ k: 'supplier_id', l: 'Proveedor', t: 'ref', opts: refOpts('suppliers', s => s.name), req: true }, { k: 'status', l: 'Estado', t: 'select', opts: L.po }, { k: 'order_date', l: 'Fecha', t: 'date' },
        { k: 'expected_date', l: 'Entrega prevista', t: 'date' }, { k: 'currency', l: 'Moneda', t: 'select', opts: cur }, { k: 'tax_amount', l: 'Impuestos', t: 'money', min: 0 }, { k: 'invoice_number', l: 'Nº de factura' }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    payments: { table: 'payments', module: 'payments', route: 'cobros', title: 'Cobros', one: 'cobro', label: r => money(r.amount, r.currency) + ' · ' + ((byId('orders', r.order_id) || {}).number || ''),
      search: r => [(byId('orders', r.order_id) || {}).number, r.reference, r.method], filters: [['status', 'Estado', () => L.payment], ['method', 'Forma', () => list('payment_methods')]],
      cols: [{ k: 'paid_at', l: 'Fecha', f: r => fmtD(r.paid_at || r.created_at), sort: r => r.paid_at || r.created_at }, { k: 'order_id', l: 'Pedido', f: r => esc((byId('orders', r.order_id) || {}).number || '—') },
        { k: 'amount', l: 'Importe', num: true, f: r => money(r.amount, r.currency) }, { k: 'method', l: 'Forma' }, { k: 'reference', l: 'Referencia' }, { k: 'status', l: 'Estado', f: r => pill('payment', r.status) }],
      def: () => ({ status: 'completed', currency: 'EUR', paid_at: new Date().toISOString() }),
      fields: [{ k: 'order_id', l: 'Pedido', t: 'ref', opts: refOpts('orders', o => o.number + ' · ' + (o.client_name || '')), req: true }, { k: 'amount', l: 'Importe', t: 'money', min: 0, req: true },
        { k: 'currency', l: 'Moneda', t: 'select', opts: cur }, { k: 'method', l: 'Forma de pago', t: 'select', opts: () => list('payment_methods') }, { k: 'status', l: 'Estado', t: 'select', opts: L.payment },
        { k: 'paid_at', l: 'Fecha del cobro', t: 'datetime' }, { k: 'reference', l: 'Referencia / justificante' }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    refunds: { table: 'refunds', module: 'payments', title: 'Devoluciones', one: 'devolución', label: r => money(r.amount, r.currency),
      def: () => ({ status: 'pendiente', currency: 'EUR' }),
      fields: [{ k: 'order_id', l: 'Pedido', t: 'ref', opts: refOpts('orders', o => o.number + ' · ' + (o.client_name || '')), req: true }, { k: 'payment_id', l: 'Cobro', t: 'ref', opts: refOpts('payments', p => money(p.amount, p.currency) + ' · ' + fmtD(p.paid_at)) },
        { k: 'amount', l: 'Importe', t: 'money', min: 0.01, req: true }, { k: 'currency', l: 'Moneda', t: 'select', opts: cur }, { k: 'status', l: 'Estado', t: 'select', opts: L.refund }, { k: 'refunded_at', l: 'Fecha', t: 'datetime' }, { k: 'reason', l: 'Motivo', t: 'textarea' }] },
    expenses: { table: 'expenses', module: 'finance', route: 'gastos', title: 'Gastos', one: 'gasto', label: r => r.description,
      search: r => [r.description, r.category, r.invoice_number, (byId('suppliers', r.supplier_id) || {}).name], filters: [['category', 'Categoría', () => list('expense_categories')], ['status', 'Estado', () => L.expense]],
      cols: [{ k: 'expense_date', l: 'Fecha', f: r => fmtD(r.expense_date) }, { k: 'category', l: 'Categoría' }, { k: 'description', l: 'Concepto', wrap: true }, { k: 'supplier_id', l: 'Proveedor', f: r => esc((byId('suppliers', r.supplier_id) || {}).name || '—') },
        { k: 'order_id', l: 'Pedido', f: r => esc((byId('orders', r.order_id) || {}).number || '—') }, { k: 'amount', l: 'Importe', num: true, f: r => money(r.amount, r.currency) }, { k: 'status', l: 'Estado', f: r => pill('expense', r.status) }],
      def: () => ({ status: 'pending', currency: 'EUR', expense_date: VT.todayISO() }),
      fields: [{ k: 'category', l: 'Categoría', t: 'select', opts: () => list('expense_categories'), req: true }, { k: 'description', l: 'Concepto', req: true }, { k: 'amount', l: 'Importe', t: 'money', req: true },
        { k: 'currency', l: 'Moneda', t: 'select', opts: cur }, { k: 'expense_date', l: 'Fecha', t: 'date', req: true }, { k: 'status', l: 'Estado', t: 'select', opts: L.expense },
        { k: 'supplier_id', l: 'Proveedor', t: 'ref', opts: refOpts('suppliers', s => s.name) }, { k: 'order_id', l: 'Pedido', t: 'ref', opts: refOpts('orders', o => o.number) }, { k: 'purchase_order_id', l: 'Compra', t: 'ref', opts: refOpts('purchase_orders', p => p.number) },
        { k: 'invoice_number', l: 'Nº de factura' }, { k: 'notes', l: 'Notas', t: 'textarea' }] },
    incidents: { table: 'incidents', module: 'incidents', route: 'incidencias', title: 'Incidencias', one: 'incidencia', soft: true, label: r => (r.number || '') + ' · ' + r.title,
      search: r => [r.number, r.title, r.description, (byId('orders', r.order_id) || {}).number], stages: { field: 'status', list: 'incStatus', hideClosed: ['cerrada'] },
      filters: [['category', 'Motivo', () => L.incCat], ['priority', 'Prioridad', () => L.priority], ['assigned_member', 'Responsable', memOpts]],
      cols: [{ k: 'number', l: 'Nº', f: r => `<b>${esc(r.number || '—')}</b>` }, { k: 'opened_at', l: 'Abierta', f: r => fmtD(r.opened_at) }, { k: 'title', l: 'Incidencia', wrap: true }, { k: 'order_id', l: 'Pedido', f: r => esc((byId('orders', r.order_id) || {}).number || '—') },
        { k: 'category', l: 'Motivo', f: r => esc(lab('incCat', r.category)) }, { k: 'priority', l: 'Prioridad', f: r => pill('priority', r.priority) }, { k: 'assigned_member', l: 'Responsable', f: r => memHtml(r.assigned_member) }, { k: 'status', l: 'Estado', f: r => pill('incStatus', r.status) }],
      card: r => `<b>${esc(r.number || '')} · ${esc(r.title)}</b><small>${esc((byId('orders', r.order_id) || {}).number || 'Sin pedido')} · ${esc(lab('incCat', r.category))}</small><small>${memHtml(r.assigned_member)} · ${pill('priority', r.priority)}</small>`,
      def: () => ({ status: 'abierta', priority: 'normal', category: 'otro' }),
      fields: [{ k: 'title', l: 'Título', req: true }, { k: 'order_id', l: 'Pedido', t: 'ref', opts: refOpts('orders', o => o.number + ' · ' + (o.client_name || '')) }, { k: 'category', l: 'Motivo', t: 'select', opts: L.incCat },
        { k: 'priority', l: 'Prioridad', t: 'select', opts: L.priority }, { k: 'status', l: 'Estado', t: 'select', opts: L.incStatus }, { k: 'assigned_member', l: 'Responsable', t: 'member', opts: memOpts, blank: 'El del pedido' },
        { k: 'description', l: 'Qué ha pasado', t: 'textarea' }, { k: 'resolution', l: 'Solución', t: 'textarea' }] },
    tasks: { table: 'tasks', module: 'tasks', route: 'agenda', title: 'Tareas', one: 'tarea', label: r => r.title,
      def: () => ({ status: 'open', priority: 'normal', assigned_member: D.access && D.access.member }),
      fields: [{ k: 'title', l: 'Tarea', req: true, full: true }, { k: 'due_at', l: 'Vence', t: 'datetime' }, { k: 'priority', l: 'Prioridad', t: 'select', opts: L.taskPriority },
        { k: 'assigned_member', l: 'Responsable', t: 'member', opts: memOpts }, { k: 'status', l: 'Estado', t: 'select', opts: L.taskStatus },
        { k: 'related_order_id', l: 'Pedido', t: 'ref', opts: refOpts('orders', o => o.number + ' · ' + (o.client_name || '')) }, { k: 'related_customer_id', l: 'Cliente', t: 'ref', opts: refOpts('customers', c => c.full_name) },
        { k: 'related_quote_id', l: 'Presupuesto', t: 'ref', opts: refOpts('quotes', q => q.quote_number) }, { k: 'description', l: 'Detalles', t: 'textarea' }] }
  };
  Object.keys(ENT).forEach(k => { ENT[k].kind = k; });
  VT.entByTable = t => Object.values(ENT).find(e => e.table === t);
  const NEEDS = {
    orders: ['orders', 'customers', 'team_members'], customers: ['customers', 'orders', 'team_members'], quotes: ['quotes', 'customers', 'team_members'],
    leads: ['collaboration_leads', 'team_members'], suppliers: ['suppliers'], products: ['products', 'categories', 'suppliers'], lots: ['lots', 'lot_items', 'products', 'collections', 'team_members'],
    collections: ['collections', 'lots'], categories: ['categories', 'products'], carriers: ['carriers', 'carrier_rates'], purchases: ['purchase_orders', 'suppliers'],
    payments: ['payments', 'orders'], expenses: ['expenses', 'suppliers', 'orders'], incidents: ['incidents', 'orders', 'team_members'], tasks: ['tasks', 'orders', 'customers', 'quotes', 'team_members']
  };
  VT.NEEDS = NEEDS;

  /* ── Estadísticas de cliente ── */
  let csCache = null;
  VT.custStats = c => {
    if (!csCache) { csCache = {}; live(T('orders')).forEach(o => { if (!o.customer_id || o.status === 'cancelado') return; const s = csCache[o.customer_id] = csCache[o.customer_id] || { n: 0, spent: 0, last: null }; s.n++; s.spent += Number(o.total) || 0; if (!s.last || o.created_at > s.last) s.last = o.created_at; }); setTimeout(() => { csCache = null; }, 0); }
    return csCache[c.id] || { n: 0, spent: 0, last: null };
  };
  VT.lotWeight = id => T('lot_items').filter(i => i.lot_id === id).reduce((s, i) => { const p = byId('products', i.product_id); return s + (p ? Number(p.net_weight_g || 0) * Number(i.quantity) : 0); }, 0);

  /* ── Lista genérica ── */
  VT.filtered = function (kind) {
    const e = ENT[kind], q = VT.norm(ui.q), f = ui.filters[kind] || {};
    let rows = T(e.table); if (e.soft) rows = live(rows);
    rows = rows.filter(r => (!q || VT.hit(q, ...(e.search ? e.search(r) : [e.label(r)]))) && Object.keys(f).every(k => !f[k] || String(r[k]) === String(f[k])));
    if (e.stages && !ui.closed && ui.mode[kind] === 'board') rows = rows.filter(r => !(e.stages.hideClosed || []).includes(r[e.stages.field]));
    return rows;
  };
  VT.listBody = function (kind, rows) {
    const e = ENT[kind], mode = e.stages ? (ui.mode[kind] || 'list') : 'list', sel = ui.sel[kind] = ui.sel[kind] || new Set();
    if (mode === 'board') { const stages = L[e.stages.list].filter(([k]) => ui.closed || !(e.stages.hideClosed || []).includes(k)); const moves = e.stages.moves ? L[e.stages.list].filter(([k]) => e.stages.moves.includes(k)) : null; return VT.boardHtml({ kind, stages, rows, field: e.stages.field, card: e.card, moves }); }
    const bulk = sel.size ? `<div class="bulk"><b>${sel.size} seleccionados</b>${e.stages && D.can(e.module, 'write') ? `<select data-bulk="${kind}:status" aria-label="Cambiar estado"><option value="">Cambiar estado…</option>${VT.optHtml(L[e.stages.list])}</select>` : ''}${e.fields.some(x => x.k === 'assigned_member') && D.can(e.module, 'write') ? `<select data-bulk="${kind}:assigned_member" aria-label="Asignar"><option value="">Asignar a…</option>${VT.optHtml(memOpts())}</select>` : ''}<button class="btn sm line" style="color:#fff;border-color:#ffffff55" type="button" data-act="bulkcsv" data-kind="${kind}">Exportar selección</button>${D.can(e.module, 'delete') ? `<button class="btn sm bad" style="color:#fff;border-color:#ffffff66" type="button" data-act="bulkdel" data-kind="${kind}">Eliminar</button>` : ''}<button class="btn sm line" style="color:#fff;border-color:#ffffff55" type="button" data-act="selnone" data-kind="${kind}">Quitar selección</button></div>` : '';
    return bulk + VT.tableHtml({ id: kind, cols: e.cols, rows, sort: ui.sort[kind] || { k: e.cols[1] && e.cols[1].k === 'created_at' ? 'created_at' : e.cols[0].k, dir: e.cols[1] && e.cols[1].k === 'created_at' ? 'desc' : 'asc' }, page: ui.page[kind], selectable: true, sel, open: r => kind + ':' + r.id, empty: 'No hay ' + e.title.toLowerCase() + ' con estos filtros.' });
  };
  VT.listTools = function (kind, extra = '') {
    const e = ENT[kind], f = ui.filters[kind] || {};
    const filt = (e.filters || []).map(([k, l, opts]) => `<select class="f" data-filter="${kind}:${k}" aria-label="${esc(l)}"><option value="">${esc(l)}: todos</option>${VT.optHtml(opts(), f[k])}</select>`).join('');
    const mode = e.stages ? `<div class="seg"><button type="button" data-mode="${kind}:board" class="${ui.mode[kind] === 'board' ? 'on' : ''}">Tablero</button><button type="button" data-mode="${kind}:list" class="${ui.mode[kind] !== 'board' ? 'on' : ''}">Lista</button></div>` +
      `<label class="chk" style="margin:0"><input type="checkbox" data-act="toggleclosed"${ui.closed ? ' checked' : ''}><span>Ver cerrados</span></label>` : '';
    return filt + mode + extra + `<button class="btn line sm" type="button" data-act="csv" data-kind="${kind}">Exportar CSV</button>` + (D.can(e.module, 'write') ? `<button class="btn" type="button" data-new="${kind}">+ ${esc(e.one.charAt(0).toUpperCase() + e.one.slice(1))}</button>` : '');
  };
  VT.head = (t, sub, tools) => `<div class="head"><div><h1>${t}</h1>${sub ? '<p>' + sub + '</p>' : ''}</div><div class="tools">${tools || ''}</div></div>`;
  VT.listView = function (kind, sub, extraTools, before) {
    const e = ENT[kind], rows = VT.filtered(kind);
    return VT.head(esc(e.title), sub, VT.listTools(kind, extraTools)) + (before || '') + `<div id="lb-${kind}">${VT.listBody(kind, rows)}</div>`;
  };

  /* ── Ficha genérica (crear / editar) ── */
  VT.entityForm = function (kind, rec, opts = {}) {
    const e = ENT[kind], isNew = !rec || !rec.id, canW = D.can(e.module, 'write');
    const r = isNew ? Object.assign(e.def ? e.def() : {}, rec || {}) : rec;
    const fields = e.fields.map(f => canW ? f : Object.assign({}, f, { ro: true }));
    return `<form data-form="${kind}" data-id="${esc(isNew ? '' : r.id)}" novalidate>${VT.fieldsHtml(fields, r, opts.cls || '')}<p class="err" role="alert"></p>
      <div class="acts">${canW ? `<button class="btn" type="submit">${isNew ? 'Crear' : 'Guardar cambios'}</button>` : '<span class="pill">Solo lectura con tu rol</span>'}<button class="btn line" type="button" data-close>${isNew ? 'Cancelar' : 'Cerrar'}</button>
      ${!isNew && D.can(e.module, 'delete') ? `<button class="btn bad sp" type="button" data-act="delete" data-kind="${kind}" data-id="${esc(r.id)}">${e.delLabel || (e.soft ? 'Archivar' : 'Eliminar')}</button>` : ''}</div></form>`;
  };
  VT.saveEntity = async function (kind, form) {
    const e = ENT[kind], id = form.dataset.id, { data, errors } = VT.readFields(form, e.fields);
    const err = form.querySelector('.err');
    if (errors.length) { err.textContent = 'Revisa: ' + [...new Set(errors)].join(', ') + '.'; return null; }
    if (e.prepare) e.prepare(data, id);
    try {
      const row = id ? await D.update(e.table, id, data) : await D.insert(e.table, Object.assign(e.def ? e.def() : {}, form.__extra || {}, data));
      VT.toast(id ? 'Cambios guardados' : (e.one.charAt(0).toUpperCase() + e.one.slice(1)) + ' creado');
      return row;
    } catch (x) { err.textContent = D.friendly(x); return null; }
  };
})();
