/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Anuncios reales (aprobados) desde Supabase
   RELive.rooms()  → lista de fichas de habitaciones aprobadas ([] si no hay conexión)
   RELive.byId(id) → una ficha aprobada (o null)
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
    if (!A() || !(await A().whenReady)) return [];
    try { const rows = await A().select('re_listings', 'select=' + FIELDS + '&status=eq.approved&kind=eq.room&order=created_at.desc&limit=60'); return rows.map(toFicha).filter(f => f.imgs.length); }
    catch (e) { return []; }
  }
  async function byId(id) {
    if (!A() || !A().isUuid(id) || !(await A().whenReady)) return null;
    try { const rows = await A().select('re_listings', 'select=' + FIELDS + '&id=eq.' + id + '&status=eq.approved&kind=eq.room'); return rows[0] ? toFicha(rows[0]) : null; }
    catch (e) { return null; }
  }
  root.RELive = { rooms, byId, toFicha };
})(window);
