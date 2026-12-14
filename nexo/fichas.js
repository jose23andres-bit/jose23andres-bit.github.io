/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Fichas de EJEMPLO (ilustrativas, no son anuncios reales).
   Las usan la portada (nexo/index.html) y la ficha (nexo/ficha.html).
   No se guardan en localStorage ni entran en el motor de matching.
   ═══════════════════════════════════════════════════════════ */
window.RE_FICHAS = (function () {
  const R = 'rooms', E = 'events';
  return [
    { id: 'chamberi', kind: R, type: 'Individual', name: 'Habitación Chamberí', city: 'Madrid', zone: 'Chamberí',
      price: '580 € /mes', specs: ['14 m²', 'Baño privado', 'Gastos incluidos'],
      imgs: ['1522708323590-d24dbb6b0267', '1502672260266-1c1ef2d93688', '1560185893-a55cbc8c57e8'],
      text: 'Habitación exterior en un piso señorial de techos altos, a dos calles de la plaza de Olavide. Luz de mañana, escritorio amplio y un baño solo para ti.',
      features: ['Exterior, orientación este', 'Baño privado', 'Escritorio y armario empotrado', 'Luz, agua y wifi incluidos', 'Metro Iglesia a 4 minutos', 'Estancia mínima: 6 meses'] },
    { id: 'eixample', kind: R, type: 'Doble', name: 'Suite Eixample', city: 'Barcelona', zone: 'Eixample',
      price: '650 € /mes', specs: ['18 m²', 'Balcón', 'Amueblada'],
      imgs: ['1540518614846-7eded433c457', '1555041469-a586c61ea9bc', '1505691938895-1758d7feb511'],
      text: 'Suite doble con balcón a la calle en una finca modernista restaurada. Suelos hidráulicos originales y cocina compartida con otra persona.',
      features: ['Balcón a calle', 'Cama de 150 cm', 'Suelos hidráulicos originales', 'Cocina compartida (2 personas)', 'Ascensor', 'Apta para pareja'] },
    { id: 'ruzafa', kind: R, type: 'Estudio', name: 'Estudio Ruzafa', city: 'Valencia', zone: 'Ruzafa',
      price: '490 € /mes', specs: ['24 m²', 'Cocina propia', 'Wifi'],
      imgs: ['1555041469-a586c61ea9bc', '1522708323590-d24dbb6b0267', '1560448204-603b3fc33ddc'],
      text: 'Estudio independiente con cocina propia en el barrio más creativo de Valencia. Silencioso, luminoso y a diez minutos andando del centro.',
      features: ['Totalmente independiente', 'Cocina equipada', 'Lavadora', 'Wifi de fibra', 'Mercado de Ruzafa a 3 minutos', 'Estancia mínima: 4 meses'] },
    { id: 'triana', kind: R, type: 'Individual', name: 'Habitación Triana', city: 'Sevilla', zone: 'Triana',
      price: '420 € /mes', specs: ['12 m²', 'Patio', 'Gastos incluidos'],
      imgs: ['1560448204-603b3fc33ddc', '1560185893-a55cbc8c57e8', '1540518614846-7eded433c457'],
      text: 'Habitación tranquila en una casa con patio andaluz, a un paseo del puente de Triana. Ideal para estudiantes y para quien trabaja en remoto.',
      features: ['Patio compartido', 'Aire acondicionado', 'Gastos incluidos', 'Casa de 3 habitaciones', 'Junto al río', 'Estancia mínima: 5 meses'] },
    { id: 'eclipse', kind: E, type: 'Club', name: 'Sala Eclipse', city: 'Madrid', zone: 'Centro',
      price: 'desde 2.000 €', specs: ['Hasta 200 pax', 'Sonido propio', 'Noche'], pax: 200,
      imgs: ['1566737236500-c8ac43014a67', '1492684223066-81342ee5ff30', '1470337458703-46ad1756a187'],
      text: 'Club privatizable en pleno centro, con equipo de sonido e iluminación propios. Pensado para fiestas privadas, lanzamientos y aniversarios.',
      features: ['Capacidad: 200 personas', 'Sonido e iluminación profesional', 'Barra completa', 'Guardarropa', 'Horario hasta las 6:00', 'Seguridad incluida'] },
    { id: 'cima', kind: E, type: 'Rooftop', name: 'Rooftop Cima', city: 'Barcelona', zone: 'Eixample',
      price: 'desde 1.500 €', specs: ['Hasta 120 pax', 'Vistas', 'Cóctel'], pax: 120,
      imgs: ['1492684223066-81342ee5ff30', '1571896349842-33c89424de2d', '1414235077428-338989a2e8c0'],
      text: 'Azotea con vistas a la Sagrada Familia para cócteles al atardecer. Zona cubierta para invierno y catering de la casa.',
      features: ['Capacidad: 120 personas', 'Vistas a la Sagrada Familia', 'Zona cubierta', 'Catering propio', 'DJ o música en directo', 'Accesible'] },
    { id: 'villa-dorada', kind: E, type: 'Finca', name: 'Villa Dorada', city: 'Valencia', zone: 'L\'Horta',
      price: 'desde 3.500 €', specs: ['Hasta 300 pax', 'Jardín', 'Bodas'], pax: 300,
      imgs: ['1519671482749-fd09be7ccebf', '1519225421980-715cb0215aed', '1464349153735-7db50ed83c84'],
      text: 'Finca rodeada de naranjos a veinte minutos de Valencia. Jardín para ceremonia, salón para banquete y alojamiento para los novios.',
      features: ['Capacidad: 300 personas', 'Jardín para ceremonia', 'Salón para banquete', 'Suite nupcial', 'Aparcamiento', 'Sin límite de horario'] },
    { id: 'velvet', kind: E, type: 'Coctelería', name: 'Bar Velvet', city: 'Madrid', zone: 'Salamanca',
      price: 'desde 800 €', specs: ['Hasta 60 pax', 'Privatización', 'Barra'], pax: 60,
      imgs: ['1470337458703-46ad1756a187', '1414235077428-338989a2e8c0', '1566737236500-c8ac43014a67'],
      text: 'Coctelería de terciopelo y madera, privatizable para grupos pequeños. Carta de cócteles a medida para tu evento.',
      features: ['Capacidad: 60 personas', 'Privatización total', 'Cócteles a medida', 'Música ambiente', 'Barrio de Salamanca', 'Ideal para cumpleaños'] },
  ];
})();
