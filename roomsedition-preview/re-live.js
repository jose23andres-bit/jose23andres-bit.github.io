/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Anuncios reales (aprobados) desde Supabase
   RELive.rooms()  → lista de fichas de habitaciones aprobadas ([] si no hay conexión)
   RELive.events() → lista de espacios para eventos aprobados
   RELive.byId(id) → una ficha aprobada, habitación o espacio (o null)
   Devuelve el mismo formato que nexo/fichas.js (+ _real:true y _details).
   Solo se usan imágenes que estén en nuestro almacenamiento (REApi.safeImg).
   ═══════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const FIELDS = 'id,kind,status,title,description,city,zone,price_cents,price_unit,min_stay_nights,max_stay_nights,photos,panoramas,room_type,size_m2,bed,furnished,private_bath,exterior,flat_rooms,flat_baths,flat_m2,flatmates,amenities,bills_included,deposit_months,available_from,house_rules,advertiser_type,trader_name,created_at';
  const BED = { sencilla: 'Cama de 90 cm', doble: 'Cama doble', litera: 'Litera', sofa_cama: 'Sofá cama', otra: 'Cama' };
  const nights = n => { n = Number(n) || 1; if (n === 1) return '1 noche'; if (n < 7) return n + ' noches'; if (n === 7) return '1 semana'; if (n < 30) return n + ' noches'; if (n === 30) return '1 mes'; if (n % 30 === 0 && n < 365) return (n / 30) + ' meses'; if (n === 365) return '1 año'; return n + ' noches'; };
  const euro = c => (Number(c) / 100).toLocaleString('es-ES', { useGrouping: 'always', maximumFractionDigits: 0 });
  const rules = r => { r = r || {}; return [r.smoke ? 'Se permite fumar' : 'No se permite fumar', r.pets ? 'Mascotas permitidas' : 'Sin mascotas', r.couples ? 'Parejas bienvenidas' : 'No se admiten parejas', r.parties ? 'Se permiten reuniones' : 'No se permiten fiestas']; };
  const A = () => root.REApi;
  const state = { lastError: null };
  const begin = () => { state.lastError = null; };
  const unavailable = e => { state.lastError = e || new Error('SERVICIO_NO_DISPONIBLE'); return []; };

  const EV_FIELDS = 'id,kind,status,title,description,city,zone,price_cents,price_unit,capacity,photos,venue_type,event_types,event_features,advertiser_type,trader_name,created_at,featured_until';
  const EV_FIELDS_LEGACY = 'id,kind,status,title,description,city,zone,price_cents,price_unit,capacity,photos,venue_type,event_types,event_features,advertiser_type,trader_name,created_at';
  const VENUE = { finca: 'Finca', salon: 'Salón', terraza: 'Terraza', loft: 'Loft', restaurante: 'Restaurante', hotel: 'Hotel', otro: 'Espacio' };
  const EVT = { boda: 'Bodas', empresa: 'Eventos de empresa', fiesta: 'Fiestas privadas', cena: 'Cenas privadas', cumple: 'Cumpleaños', rodaje: 'Rodajes y sesiones' };
  const FEAT = { catering: 'Catering propio o libre', cocina: 'Cocina', exterior: 'Zona exterior', parking: 'Aparcamiento', sonido: 'Equipo de sonido', accesible: 'Accesible', wifi: 'Wifi', clima: 'Climatización', mobiliario: 'Mesas y sillas', alojamiento: 'Alojamiento', piscina: 'Piscina', sin_horario: 'Sin límite de horario' };
  function toEvent(r) {
    const imgs = (r.photos || []).map(A().safeImg).filter(Boolean);
    return {
      id: r.id, kind: 'events', type: VENUE[r.venue_type] || 'Espacio', name: r.title, city: r.city, zone: r.zone || r.city,
      price: 'Desde ' + euro(r.price_cents) + ' €', pax: r.capacity, specs: ['Hasta ' + r.capacity + ' personas'], imgs, text: r.description,
      features: (r.event_types || []).map(k => EVT[k]).filter(Boolean).concat((r.event_features || []).map(k => FEAT[k]).filter(Boolean)),
      eventTypes: r.event_types || [], _real: true, _priceCents: r.price_cents,
      _featured: !!(r.featured_until && new Date(r.featured_until) > new Date()),
      _details: { advertiser: r.advertiser_type === 'profesional' ? (r.trader_name || 'Profesional') : 'Particular' },
    };
  }
  function toFicha(r) {
    const safe = A().safeImg;
    const imgs = (r.photos || []).map(safe).filter(Boolean), panos = (r.panoramas || []).map(safe).filter(Boolean);
    const unit = r.price_unit === 'night' ? ' /noche' : r.price_unit === 'month' ? ' /mes' : '';
    const type = r.room_type === 'estudio' ? 'Estudio' : r.room_type === 'doble' ? 'Doble' : 'Individual';
    const specs = [r.size_m2 ? r.size_m2 + ' m²' : '', r.private_bath ? 'Baño privado' : '', r.bills_included ? 'Gastos incluidos' : ''].filter(Boolean);
    return {
      id: r.id, kind: 'rooms', type, name: r.title, city: r.city, zone: r.zone || r.city, price: euro(r.price_cents) + ' €' + unit,
      specs: specs.length ? specs : [type], imgs, text: r.description, features: [], guests: r.room_type === 'doble' ? 2 : 1, _real: true,
      _details: {
        roomType: type, size: r.size_m2, bed: BED[r.bed] || '—', furnished: r.furnished, privateBath: r.private_bath, exterior: r.exterior,
        flatRooms: r.flat_rooms, flatBaths: r.flat_baths, flatM2: r.flat_m2, flatmates: r.flatmates, bills: r.bills_included,
        deposit: Number(r.deposit_months) || 0, availableFrom: r.available_from, minStay: nights(r.min_stay_nights), maxStay: r.max_stay_nights ? nights(r.max_stay_nights) : 'Sin límite',
        amenities: r.amenities || [], rules: rules(r.house_rules), panos: panos.map((src, i) => ({ name: 'Estancia ' + (i + 1), src })),
        advertiser: r.advertiser_type === 'profesional' ? (r.trader_name || 'Profesional') : 'Particular',
      },
    };
  }
  async function rooms() {
    begin(); if (!A() || !(await A().whenReady)) return unavailable();
    try { const rows = await A().select('re_listings', 'select=' + FIELDS + '&status=eq.approved&kind=eq.room&order=created_at.desc&limit=60'); return rows.map(toFicha).filter(f => f.imgs.length); }
    catch (e) { return unavailable(e); }
  }
  async function events() {
    begin(); if (!A() || !(await A().whenReady)) return unavailable();
    try {
      let rows;
      try {
        const now = encodeURIComponent(new Date().toISOString()), featured = [];
        for (let offset = 0; ; offset += 500) {
          const page = await A().select('re_listings', 'select=' + EV_FIELDS + '&status=eq.approved&kind=eq.event&featured_until=gt.' + now + '&order=featured_until.desc&limit=500&offset=' + offset);
          featured.push(...page);
          if (page.length < 500) break;
        }
        const recent = await A().select('re_listings', 'select=' + EV_FIELDS + '&status=eq.approved&kind=eq.event&order=created_at.desc&limit=60');
        rows = featured.concat(recent.filter(r => !featured.some(f => f.id === r.id)));
      }
      catch (e) { rows = await A().select('re_listings', 'select=' + EV_FIELDS_LEGACY + '&status=eq.approved&kind=eq.event&order=created_at.desc&limit=60'); }
      return rows.map(toEvent).filter(f => f.imgs.length).sort((a, b) => Number(b._featured) - Number(a._featured));
    }
    catch (e) { return unavailable(e); }
  }
  async function byId(id) {
    begin(); if (!A() || !A().isUuid(id) || !(await A().whenReady)) { state.lastError = new Error('SERVICIO_NO_DISPONIBLE'); return null; }
    try {
      const k = await A().select('re_listings', 'select=kind&id=eq.' + id + '&status=eq.approved');
      if (!k[0]) return null;
      if (k[0].kind === 'event') {
        let rows;
        try { rows = await A().select('re_listings', 'select=' + EV_FIELDS + '&id=eq.' + id + '&status=eq.approved'); }
        catch (e) { rows = await A().select('re_listings', 'select=' + EV_FIELDS_LEGACY + '&id=eq.' + id + '&status=eq.approved'); }
        return rows[0] ? toEvent(rows[0]) : null;
      }
      const rows = await A().select('re_listings', 'select=' + FIELDS + '&id=eq.' + id + '&status=eq.approved&kind=eq.room'); return rows[0] ? toFicha(rows[0]) : null;
    } catch (e) { state.lastError = e; return null; }
  }
  root.RELive = { rooms, events, byId, toFicha, toEvent, VENUE, EVT, FEAT, state };
})(window);
