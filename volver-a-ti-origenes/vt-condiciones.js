/* VOLVER A TI · ORÍGENES — condiciones del pedido y del envío (texto único para la web, el CRM y el PDF).
   Cada versión aceptada queda guardada en el pedido (terms_version). Si cambias el texto, crea una versión
   nueva y deja las anteriores en VERSIONS para poder reproducir el PDF de pedidos antiguos. */
(function () {
  'use strict';
  const C1 = {
    version: 'C1-2026-12', fecha: '20/12/2026',
    titulo: 'Condiciones del pedido y del envío',
    intro: 'Estas condiciones explican qué hacemos nosotros, qué te pedimos a ti y qué depende de terceros, como el transportista o la aduana. Léelas antes de confirmar tu pedido.',
    secciones: [
      ['1. Cómo funciona', [
        'Volver a Ti · Orígenes prepara en España cestas y packs de productos envasados y los entrega a una empresa de transporte para que lleguen a Venezuela, o de Venezuela a España.',
        'Tu solicitud no es un cobro. Antes de que pagues nada te confirmamos por WhatsApp la disponibilidad, las marcas, el transporte y el precio final. El pedido es firme cuando aceptas ese precio y haces el pago.']],
      ['2. Calidad de los productos', [
        'Cada cesta lleva productos de primera calidad y de primeras marcas, siempre envasados, cerrados y no perecederos, con fecha de consumo suficiente para el viaje.',
        'Si una marca no está disponible, la sustituimos por otra de calidad igual o superior y te lo decimos antes de enviar. Las imágenes de la web son recreaciones: la presentación final puede variar.']],
      ['3. Peso de la cesta', [
        'Cada cesta tiene un peso neto (el de los productos) y un peso embalado (con caja y relleno). Los dos figuran en tu pedido.',
        'Pesamos la cesta en báscula antes de cerrarla. El transporte se cobra por el mayor entre el peso real y el peso volumétrico.']],
      ['4. Las pruebas que te enviamos', [
        'Antes de entregar la cesta al transportista te enviamos una foto de tu pedido preparado y del peso en báscula. Si algo no te cuadra, nos lo dices y lo revisamos antes de enviarla.',
        'Cuando la entregamos, te enviamos el número de envío para seguirla y el peso que figura en el resguardo del transportista, que debe coincidir con el de la báscula.',
        'Guardamos la foto, el peso y el resguardo de cada envío para cualquier reclamación.']],
      ['5. Datos del destinatario', [
        'Nos facilitas el nombre, el teléfono, la dirección y, si hace falta, el documento de identidad del destinatario, y respondes de que sean correctos. Un dato equivocado puede retrasar o impedir la entrega.',
        'El destinatario puede tener que identificarse al recibir la cesta.']],
      ['6. Transporte y aduana: lo que no depende de nosotros', [
        'Desde que entregamos la cesta al transportista con su resguardo, el viaje lo realiza esa empresa con sus propias condiciones. Los plazos que te indicamos son orientativos.',
        'No respondemos de retrasos, retenciones, inspecciones, tasas o impuestos en destino, cambios de normativa, ni de pérdidas o daños causados por el transportista o la aduana. Tampoco de lo que ocurra por datos incorrectos o por ausencia o rechazo del destinatario.',
        'Si ocurre algo, te ayudamos a reclamar al transportista con la foto, el peso y el resguardo de tu envío.',
        'Nada de lo anterior limita los derechos que la ley reconoce a los consumidores.']],
      ['7. Lo que no se puede enviar', [
        'Solo enviamos productos envasados y no perecederos permitidos en el país de destino. No enviamos productos frescos o refrigerados, medicamentos, líquidos inflamables, dinero ni objetos de valor. Podemos retirar cualquier producto que el transportista o la aduana no admitan, y te avisamos.']],
      ['8. Cambios, cancelación e incidencias', [
        'Puedes cancelar sin coste mientras no hayas pagado. Si cancelas después de pagar y antes de que preparemos la cesta, te devolvemos el importe descontando solo los gastos ya realizados que te justifiquemos.',
        'Las cestas personalizadas se preparan a tu elección; una vez preparadas no admiten desistimiento (artículo 103 de la Ley General para la Defensa de los Consumidores y Usuarios).',
        'Si la cesta llega dañada o falta algo, avísanos en las 48 horas siguientes a la entrega con fotos y lo gestionamos con el transportista.']],
      ['9. Pago', [
        'El pago se hace por el medio que te indiquemos al confirmar el precio final. Nunca te pediremos los datos de tu tarjeta por WhatsApp.']],
      ['10. Tus datos', [
        'Usamos tus datos y los del destinatario solo para preparar, enviar y seguir el pedido y para atenderte. No los vendemos ni los cedemos, salvo al transportista para la entrega. Puedes pedir verlos, corregirlos o borrarlos escribiéndonos.']],
      ['11. Aceptación y firma', [
        'Al marcar la casilla «He leído y acepto las condiciones del pedido y del envío» y escribir tu nombre, firmas electrónicamente estas condiciones. Guardamos la fecha, la hora y la versión que aceptas, y te damos una copia en PDF.']]
    ]
  };
  const VERSIONS = { [C1.version]: C1 };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NAVY = [11, 30, 61], GOLD = [168, 132, 28], GREY = [96, 106, 128], LINE = [222, 212, 190], SOFT = [247, 243, 235];

  function html(v) {
    const c = VERSIONS[v] || C1;
    return `<p class="cond-v">Versión ${esc(c.version)} · ${esc(c.fecha)}</p><p>${esc(c.intro)}</p>` +
      c.secciones.map(([h, ps]) => `<h4>${esc(h)}</h4>${ps.map(p => `<p>${esc(p)}</p>`).join('')}`).join('');
  }
  const fmtDT = iso => { try { return new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso || ''); } };

  /* La web y el CRM escriben el contenido con formatos algo distintos («2 × Arroz (2000 g)» / «2 x Arroz (2000 g)»)
     y el correo puede faltar: la huella usa una forma común para que las dos copias coincidan. */
  const linea = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/^(\d+)\s*[x×]\s*/i, '$1 × ').replace(/\s+/g, ' ').trim();
  async function huella(d) {
    const txt = JSON.stringify([d.ref, d.fecha, d.firma, d.email || '', d.version, (d.contenido || []).map(linea)]);
    try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24).toUpperCase(); }
    catch (e) { let h = 0; for (let i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) >>> 0; return h.toString(16).toUpperCase(); }
  }

  /* d: {ref, tipo, fecha (ISO), firma, email, telefono, envio, destinatario:{nombre,telefono,documento,direccion,ciudad,estado,referencia},
         contenido:[texto], pesos:{neto,embalado}, precio, version, logo (ruta del PNG)} */
  async function pdf(d) {
    const P = window.VT_PDF; if (!P) throw new Error('Falta vt-pdf.js');
    const c = VERSIONS[d.version] || C1, logo = d.logo ? await P.jpegFrom(d.logo, 180) : null, firmaHuella = await huella(d);
    const doc = P.create({ title: c.titulo + ' · ' + (d.ref || ''), author: 'Volver a Ti · Orígenes', margin: 48, bottom: 22 });
    const M = doc.M, X2 = doc.W - M, CW = X2 - M;
    doc.page();
    // Cabecera
    if (logo) doc.image(logo.data, logo.w, logo.h, M, 40, 52, 52);
    const tx = logo ? M + 62 : M;
    doc.y = 46; doc.text('Volver a Ti · Orígenes', { x: tx, size: 17, bold: true, color: NAVY, fixed: true });
    doc.text('España - Venezuela · Cestas, packs y regalos', { x: tx, size: 9, color: GOLD, fixed: true });
    doc.y = 46; doc.text('Copia firmada', { x: M, w: CW, size: 9, bold: true, color: GOLD, align: 'right', fixed: true });
    doc.text(d.ref || '', { x: M, w: CW, size: 12, bold: true, color: NAVY, align: 'right', fixed: true });
    doc.y = 104; doc.line(M, doc.y, X2, doc.y, { color: GOLD, w: 1 }); doc.y += 14;
    doc.text(c.titulo, { size: 18, bold: true, color: NAVY }); doc.y += 4;

    const box = (title, rows) => {
      rows = rows.filter(r => r[1] != null && String(r[1]).trim() !== '');
      if (!rows.length) return;
      const lineH = 14, pad = 10, labW = 150;
      const heights = rows.map(([, v]) => P.wrap(String(v), false, 9.5, CW - labW - pad * 2).length * lineH);
      const h = 22 + heights.reduce((a, b) => a + b, 0) + pad;
      doc.need(h + 8);
      const top = doc.y; doc.rect(M, top, CW, h, { fill: SOFT, stroke: LINE });
      doc.y = top + 8; doc.text(title.toUpperCase(), { x: M + pad, size: 8, bold: true, color: GOLD, fixed: true }); doc.y = top + 22;
      rows.forEach(([k, v], i) => { const y0 = doc.y; doc.text(k, { x: M + pad, w: labW - 6, size: 9, color: GREY, fixed: true }); doc.y = y0; doc.text(String(v), { x: M + pad + labW, w: CW - labW - pad * 2, size: 9.5, bold: i === 0 && title === 'Pedido', color: NAVY, lh: lineH, fixed: true }); doc.y = Math.max(doc.y, y0 + heights[i]); });
      doc.y = top + h + 10;
    };
    box('Pedido', [['Referencia', d.ref], ['Tipo', d.tipo], ['Aceptadas el', fmtDT(d.fecha)], ['Versión de las condiciones', c.version + ' (' + c.fecha + ')']]);
    box('Quien hace el pedido (firma)', [['Nombre', d.firma], ['Correo electrónico', d.email], ['Teléfono', d.telefono], ['Envío', d.envio]]);
    const de = d.destinatario || {};
    box('Destinatario', [['Nombre', de.nombre], ['Teléfono', de.telefono], ['Documento', de.documento], ['Dirección', [de.direccion, de.ciudad, de.estado].filter(Boolean).join(', ')], ['Punto de referencia', de.referencia]]);
    const pesos = d.pesos || {};
    box('Contenido', [['Productos', (d.contenido || []).join('\n')], ['Peso neto', pesos.neto], ['Peso embalado', pesos.embalado], ['Precio', d.precio]]);

    // Condiciones
    doc.need(40); doc.y += 2; doc.text('Condiciones aceptadas', { size: 13, bold: true, color: NAVY }); doc.y += 2;
    doc.text(c.intro, { size: 9.5, color: GREY }); doc.y += 4;
    c.secciones.forEach(([h, ps]) => {
      doc.need(34); doc.text(h, { size: 10.5, bold: true, color: NAVY }); doc.y += 1;
      ps.forEach(p => { doc.text(p, { size: 9.5, color: [40, 48, 66], lh: 12.8 }); doc.y += 2; });
      doc.y += 2;
    });

    // Firma
    doc.need(96); doc.y += 4;
    const top = doc.y, h = 88; doc.rect(M, top, CW, h, { stroke: GOLD, w: 1 });
    doc.y = top + 10; doc.text('FIRMA ELECTRÓNICA', { x: M + 12, size: 8, bold: true, color: GOLD, fixed: true });
    doc.text(d.firma || '', { x: M + 12, size: 15, bold: true, color: NAVY, fixed: true });
    doc.text(`Firmado al marcar «He leído y acepto las condiciones del pedido y del envío» el ${fmtDT(d.fecha)}${d.email ? ', con el correo ' + d.email : ''}.`, { x: M + 12, w: CW - 24, size: 8.8, color: GREY, lh: 12, fixed: true });
    doc.text('Huella de la aceptación: ' + firmaHuella, { x: M + 12, w: CW - 24, size: 8.5, bold: true, color: NAVY, fixed: true });
    doc.y = top + h + 8;

    doc.eachPage((dd, i, n) => {
      dd.line(M, dd.H - 34, X2, dd.H - 34, { color: LINE });
      const y0 = dd.y; dd.y = dd.H - 28;
      dd.text(`Volver a Ti · Orígenes · Condiciones ${c.version} · ${d.ref || ''}`, { x: M, size: 7.5, color: GREY, fixed: true });
      dd.y = dd.H - 28; dd.text(`Página ${i} de ${n}`, { x: M, w: CW, size: 7.5, color: GREY, align: 'right', fixed: true }); dd.y = y0;
    });
    return doc.bytes();
  }

  async function descargar(d, nombre) {
    const b = await pdf(d);
    window.VT_PDF.download(b, nombre || ('condiciones-' + String(d.ref || 'pedido').replace(/[^\w-]+/g, '') + '.pdf'));
    return b;
  }

  /* «Compartir el PDF por WhatsApp»: solo en los móviles que dejan compartir archivos. El PDF se prepara antes del
     toque porque algunos navegadores (iPhone) solo abren el menú de compartir justo después de tocar. */
  function puedeCompartir() {
    try { return !!(navigator.share && navigator.canShare && window.File && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] })); }
    catch (e) { return false; }
  }
  function botonCompartir(d, nombre) {
    if (!puedeCompartir()) return null;
    const name = nombre || ('condiciones-' + String(d.ref || 'pedido').replace(/[^\w-]+/g, '') + '.pdf');
    let file = null;
    const listo = pdf(d).then(b => { file = new File([b], name, { type: 'application/pdf' }); return file; });
    listo.catch(() => {});
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pdf-b pdf-s';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4.2A8 8 0 1 1 8.5 19zM9 9.5c0 3 2.5 5.5 5.5 5.5l1.5-1.5-2-1-1 .7a4 4 0 0 1-2-2l.7-1-1-2z"/></svg>Compartir el PDF por WhatsApp';
    const enviar = f => navigator.share({ files: [f], title: 'Copia firmada ' + (d.ref || ''), text: 'Copia firmada ' + (d.ref || '') + ' · Volver a Ti · Orígenes' })
      .catch(e => { if (!e || e.name !== 'AbortError') window.VT_PDF.download(f, name); });
    btn.onclick = () => { if (file) { enviar(file); return; } btn.disabled = true; listo.then(enviar, () => {}).then(() => { btn.disabled = false; }); };
    return btn;
  }

  window.VT_COND = { version: C1.version, fecha: C1.fecha, VERSIONS, html, pdf, descargar, huella, puedeCompartir, botonCompartir };
})();
