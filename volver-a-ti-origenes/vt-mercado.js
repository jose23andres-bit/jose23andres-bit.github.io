/* VOLVER A TI · ORÍGENES — ¿Dónde vives? España o Venezuela.
   · Después de la intro se elige el país (se recuerda en este navegador; ?mercado=ve|es lo fija desde un enlace).
   · España: el catálogo de siempre, tal cual. Venezuela: los packs que Carlos y Dayana publican en el CRM
     (Catálogo → Packs → «Se muestra a quien vive en»). Los packs nuevos de España publicados en el CRM se añaden
     debajo del catálogo fijo.
   · Si la base de datos no responde, se ofrece escribir por WhatsApp: nunca queda una pantalla vacía. */
(function () {
  'use strict';
  var html = document.documentElement, C = window.VT_CONFIG || {}, D = window.VT_DATA || {};
  var PEND = !!D.pending && !C.PRICES_CONFIRMED;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var eur = function (n) { return Number(n).toFixed(2).replace('.', ',') + ' €'; };
  var kgs = function (g) { var k = (Number(g) || 0) / 1000; return (Math.round(k * 100) / 100).toString().replace('.', ',') + ' kg'; };
  var NAME = { es: 'España', ve: 'Venezuela' };
  var ov = $('#mk-ov');

  function mk() { var m = html.getAttribute('data-mk'); return m === 've' || m === 'es' ? m : null; }
  function member(id) { return window.VT_member ? VT_member(id) : {}; }
  function waLink(p, msg) { return 'https://wa.me/' + String(p.wa || '').replace(/\D/g, '') + (msg ? '?text=' + encodeURIComponent(msg) : ''); }
  function waBtns(msg) {
    var R = C.ROUTING || {}, ids = [typeof R['ve-es'] === 'string' ? R['ve-es'] : 'miguel', 'dayana'], ic = window.VT_WA_ICON || '';
    return '<div class="ve-wa2">' + ids.map(function (id, i) { var p = member(id); if (!p || !p.wa) return '';
      return '<a class="btn ' + (i ? 'btn-dark' : 'btn-gold') + ' wa1" target="_blank" rel="noopener" href="' + esc(waLink(p, msg)) + '">' + ic + 'Escribir a ' + esc(p.short || p.name || '') + '</a>'; }).join('') + '</div>';
  }

  /* ── País elegido: interruptor, menú y valores por defecto ── */
  function paint() {
    var m = mk();
    $$('[data-mk-name]').forEach(function (b) { b.textContent = m ? NAME[m] : 'elige'; });
    $$('#mk-sw use').forEach(function (u) { var h = '#fl-' + (m || 'es'); u.setAttribute('href', h); u.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', h); });
    $$('[data-mk-set]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mk-set') === m); b.setAttribute('aria-pressed', b.getAttribute('data-mk-set') === m ? 'true' : 'false'); });
    $$('[data-ve-wa]').forEach(function (el) { if (!el.innerHTML) el.innerHTML = waBtns(el.getAttribute('data-ve-wa')); });
  }
  function set(m, chosen) {
    if (m !== 'es' && m !== 've') return;
    html.setAttribute('data-mk', m);
    try { localStorage.setItem('vt-mercado', m); } catch (e) { /* modo privado */ }
    if (chosen) {
      /* quien vive en Venezuela envía normalmente de Venezuela a España (lo atiende Carlos); se puede cambiar en el pedido */
      var dir = m === 've' ? 've-es' : 'es-ve';
      if (window.VT_client) VT_client({ dir: dir });
      var sel = $('#co-dir');
      if (sel && sel.value !== dir) { sel.value = dir; try { sel.dispatchEvent(new Event('change')); } catch (e) { /* */ } }
    }
    paint(); render();
  }

  /* ── Ventana «¿Dónde vives?» ── */
  var back = null, toPacks = false;
  function openOv(fromSwitch) {
    if (!ov) return; back = document.activeElement; toPacks = !!fromSwitch; paint();
    ov.classList.add('on'); ov.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    var b = $('.mk-b.on', ov) || $('.mk-md', ov); if (b) setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (e) { /* */ } }, 60);  // sin país, el foco va a la ventana: ninguna opción parece elegida
  }
  function closeOv() {
    if (!ov) return; ov.classList.remove('on'); ov.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    if (back && back.focus && back !== document.body && back.offsetParent !== null) try { back.focus({ preventScroll: true }); } catch (e) { /* */ }
  }
  if (ov) {
    $$('[data-mk-set]', ov).forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-mk-set'), true); closeOv(); var t = $('#packs'); if (t && toPacks) t.scrollIntoView({ block: 'start' }); }); });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mk()) { e.stopPropagation(); closeOv(); } }, true);
    ov.addEventListener('click', function (e) { if (e.target === ov && mk()) closeOv(); });  // si aún no hay país, hay que elegir
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var o = t.closest('[data-mk-open]'); if (o) { e.preventDefault(); openOv(true); return; }
    /* en Venezuela las colecciones de España no se muestran: «Catálogo» lleva a los packs */
    var a = t.closest('a[href="#colecciones"]');
    if (a && mk() === 've') { e.preventDefault(); var p = $('#packs'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  /* Con la URL ?mercado=ve|es el país queda fijado sin preguntar */
  var q = (location.search.match(/[?&]mercado=(es|ve)(&|$)/) || [])[1];
  if (q) { var prev = null; try { prev = localStorage.getItem('vt-mercado'); } catch (e) { /* */ } set(q, prev !== q); }
  /* Sin país elegido: se pregunta al terminar la intro (o ya, si la intro no se muestra) */
  function ask() { if (!mk()) openOv(false); }
  var intro = $('#intro');
  if (!intro || intro.classList.contains('gone')) setTimeout(ask, 50); else document.addEventListener('vt:intro-fin', ask);

  /* ── Packs publicados desde el CRM ── */
  var rows = null, loading = null, fixed = {};
  $$('#grid .card').forEach(function (c) { fixed[c.getAttribute('data-code')] = true; });
  function load() {
    if (loading) return loading;
    var sb = window.VT_SB;
    if (!sb) { rows = []; return (loading = Promise.resolve(rows)); }
    var q1 = sb.from('lots').select('code,name,description,target_net_weight_g,packed_weight_g,sale_price,price_confirmed,currency,image_url,availability,featured,sort_order,market,collections(name)')
      .eq('status', 'published').order('featured', { ascending: false }).order('sort_order', { ascending: true }).limit(80);
    loading = Promise.race([
      q1.then(function (r) { return r && !r.error ? (r.data || []) : null; }, function () { return null; }),
      new Promise(function (res) { setTimeout(function () { res(null); }, 9000); })
    ]).then(function (d) {
      rows = d;
      /* todos los packs publicados quedan registrados en el carrito (también los del otro país que ya estuvieran elegidos) */
      (d || []).forEach(function (l) { if (fixed[l.code] || !window.VT_cartAdd) return; var b = document.createElement('button');
        b.setAttribute('data-code', l.code); b.setAttribute('data-name', l.name); b.setAttribute('data-kg', (Number(l.target_net_weight_g) || 0) / 1000);
        b.setAttribute('data-gross', (Number(l.packed_weight_g) || 0) / 1000); b.setAttribute('data-price', !PEND && l.price_confirmed && l.sale_price != null ? Number(l.sale_price) : 0); VT_cartAdd(b); });
      return d;
    });
    return loading;
  }
  var AV = { available: 'Disponible', limited: 'Pocas unidades', unavailable: 'Agotado', to_confirm: 'Disponibilidad pendiente' };
  function img(u) { u = String(u || ''); return /^https:\/\/[^\s"'<>]+$/.test(u) || /^img\/[\w\/.-]+$/.test(u) ? u : ''; }
  function card(l, m) {
    var code = l.code, kg = (Number(l.target_net_weight_g) || 0) / 1000, gross = (Number(l.packed_weight_g) || 0) / 1000, coll = (l.collections && l.collections.name) || (m === 've' ? 'Venezuela' : 'Nuevo');
    var priced = !PEND && l.price_confirmed && l.sale_price != null, price = priced ? Number(l.sale_price) : 0, off = l.availability === 'unavailable', u = img(l.image_url);
    var who = m === 've' ? 'Te atienden Carlos y Dayana' : 'Envío a Venezuela: a confirmar';
    var a = document.createElement('article'); a.className = 'card dyn';
    a.setAttribute('data-code', code); a.setAttribute('data-name', l.name); a.setAttribute('data-kg', kg); a.setAttribute('data-gross', gross); a.setAttribute('data-price', price);
    a.innerHTML = '<div class="im" role="button" tabindex="0" aria-label="Ver detalles de ' + esc(l.name) + '">' +
      (u ? '<img class="render" src="' + esc(u) + '" width="1000" height="750" loading="lazy" decoding="async" alt="' + esc(l.name) + '">' : '<span class="noimg" aria-hidden="true"><svg viewBox="0 0 100 100"><use href="#e-gift" xlink:href="#e-gift"/></svg></span>') +
      '<span class="badge">' + esc(coll) + '</span>' + (kg ? '<span class="kgb">' + esc(kgs(l.target_net_weight_g)) + '</span>' : '') + '</div>' +
      '<div class="cb"><span class="ct">' + esc(coll) + '</span><h3>' + esc(l.name) + '</h3>' +
      (kg ? '<div class="wt">Peso neto ' + esc(kgs(l.target_net_weight_g)) + (gross ? ' · Embalado ' + esc(kgs(l.packed_weight_g)) : '') + '</div>' : '') +
      '<div class="ship">' + esc(who) + '</div>' +
      '<div class="price' + (priced ? '' : ' pend') + '">' + (priced ? esc(eur(price)) : 'Precio pendiente') + '<small>' + esc(AV[l.availability] || AV.to_confirm) + ' · Ref. ' + esc(code) + '</small></div>' +
      '<div class="act"><button class="btn btn-dark det" type="button">Detalles</button><button class="btn btn-gold add" type="button"' + (off ? ' disabled' : '') + '>' + (off ? 'Agotado' : 'Seleccionar') + '</button></div></div>';
    var add = $('.add', a); add.setAttribute('data-code', code); add.setAttribute('data-name', l.name); add.setAttribute('data-price', price); add.setAttribute('data-kg', kg); add.setAttribute('data-gross', gross);
    if (window.VT_cartAdd) VT_cartAdd(add);
    var openIt = function () { detail(l, a, m); };
    $('.det', a).onclick = openIt; var im = $('.im', a); im.onclick = openIt;
    im.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); } };
    return a;
  }
  function detail(l, a, m) {
    var o = $('#ov-det'), body = $('#pd-body'); if (!o || !body) return;
    var priced = !PEND && l.price_confirmed && l.sale_price != null, msg = 'Hola' + (m === 've' ? ', vivo en Venezuela' : '') + '. Quiero información sobre el pack ' + l.code + ' - ' + l.name;
    body.innerHTML = '<div><div class="pim">' + $('.im', a).innerHTML + '</div></div><div><span class="eyebrow">' + esc((l.collections && l.collections.name) || (m === 've' ? 'Para quien vive en Venezuela' : 'Volver a Ti')) + '</span><h3>' + esc(l.name) + '</h3>' +
      '<div class="pr">' + (priced ? esc(eur(l.sale_price)) : 'Precio pendiente') + '</div><small style="color:var(--muted)">' + (priced ? 'IVA no incluido' : 'Precio, disponibilidad y marcas se confirman por WhatsApp antes de pagar.') + '</small>' +
      '<div class="kvs"><div><b>Peso neto</b><br>' + esc(kgs(l.target_net_weight_g)) + '</div><div><b>Peso embalado</b><br>' + (l.packed_weight_g ? esc(kgs(l.packed_weight_g)) : 'A confirmar') + '</div><div><b>Referencia</b><br>' + esc(l.code) + '</div><div><b>Disponibilidad</b><br>' + esc(AV[l.availability] || AV.to_confirm) + '</div></div>' +
      (l.description ? '<h4 style="font-family:var(--pf);font-size:20px;margin-top:8px">Qué incluye</h4><p class="ve-desc">' + esc(l.description) + '</p>' : '') +
      '<p class="hint">Cada cesta lleva productos de primera calidad y de primeras marcas. Las marcas concretas se confirman antes del envío.</p>' +
      '<button class="btn btn-gold" id="pd-add" style="width:100%;margin-top:14px"' + (l.availability === 'unavailable' ? ' disabled' : '') + '>Añadir a mi selección</button><div class="pd-wa"><button class="btn btn-dark sm" type="button" id="pd-wa">' + (window.VT_WA_ICON || '') + 'Consultar por WhatsApp</button></div></div>';
    $('#pd-add', body).onclick = function () { $('.add', a).click(); o.classList.remove('on'); };
    $('#pd-wa', body).onclick = function () { if (window.VT_openWA) VT_openWA({ msg: msg }); };
    $$('.ov').forEach(function (x) { x.classList.remove('on'); }); o.classList.add('on');
  }
  var shown = { es: false, ve: false };
  function render() {
    var m = mk(); if (!m) return;
    if (m === 've') {
      var empty = $('#ve-empty'), grid = $('#grid-ve');
      if (rows === null && !shown.ve) { empty.innerHTML = '<p class="ve-load">Cargando las cestas de Venezuela…</p>'; empty.classList.add('on'); }
    }
    load().then(function (d) {
      var cur = mk(); if (cur !== m) return;
      if (m === 've') {
        var grid = $('#grid-ve'), empty = $('#ve-empty'), list = (d || []).filter(function (l) { return l.market === 've' || l.market === 'ambos'; });
        if (!shown.ve) { grid.innerHTML = ''; list.forEach(function (l) { grid.appendChild(card(l, 've')); }); shown.ve = true; }
        if (list.length) { empty.classList.remove('on'); empty.innerHTML = ''; }
        else {
          empty.innerHTML = '<h3>' + (d === null ? 'No hemos podido cargar las cestas de Venezuela' : 'Carlos y Dayana están preparando las cestas de Venezuela') + '</h3>' +
            '<p>' + (d === null ? 'Revisa tu conexión y vuelve a intentarlo. Mientras tanto, escríbeles y te preparan la tuya.' : 'Muy pronto verás aquí los artículos y las cestas para quien vive en Venezuela. Mientras tanto, escríbeles y te preparan la tuya.') + '</p>' +
            waBtns('Hola, vivo en Venezuela y quiero información sobre las cestas.') +
            '<button type="button" class="btn btn-dark sm ve-es-go" data-mk-go="es">Ver las cestas de España</button>';
          empty.classList.add('on'); shown.ve = false; if (d === null) loading = null;  // se reintenta al volver a elegir
          var go = $('[data-mk-go]', empty); if (go) go.onclick = function () { set('es', true); };
        }
      } else if (!shown.es) {
        var gx = $('#grid-es-x'), extra = (d || []).filter(function (l) { return (l.market === 'es' || l.market === 'ambos') && !fixed[l.code]; });
        extra.forEach(function (l) { gx.appendChild(card(l, 'es')); }); shown.es = true;
      }
    });
  }
  paint(); render();
  window.VT_mercado = { get: mk, set: function (m) { set(m, true); }, abrir: openOv };
})();
