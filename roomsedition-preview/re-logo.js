/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Logo oficial en SVG (no modificar el diseño)
   Uso: <span data-logo="full|horizontal|mark" data-tone="dark|light"></span>
   - full: logo completo (monograma, nombre, tagline, Est. 2026)
   - horizontal: monograma + nombre (cabeceras)
   - mark: solo el monograma RE en su recuadro
   tone="light" pinta en blanco las partes negras (para fondos oscuros).
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  let n = 0;
  const SERIF = "'Cinzel','Trajan Pro','Cormorant Garamond',Georgia,serif";
  const MONO = "'Cormorant Garamond','Bodoni 72',Didot,Georgia,serif";

  function gold(id) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8A6A2E"/><stop offset=".35" stop-color="#C9A45A"/>
      <stop offset=".55" stop-color="#E3C77E"/><stop offset=".75" stop-color="#B08A3E"/>
      <stop offset="1" stop-color="#7E5F26"/></linearGradient>`;
  }
  function mark(g, ink, x, y, w, h) {
    // Doble recuadro dorado + R y E superpuestas en diagonal
    return `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="url(#${g})" stroke-width="${w * .022}"/>
      <rect x="${x + w * .05}" y="${y + h * .062}" width="${w * .9}" height="${h * .876}" fill="none" stroke="url(#${g})" stroke-width="${w * .009}"/>
      <text x="${x + w * .2}" y="${y + h * .6}" font-family="${MONO}" font-weight="500" font-size="${h * .58}" fill="${ink}">R</text>
      <text x="${x + w * .44}" y="${y + h * .86}" font-family="${MONO}" font-weight="500" font-size="${h * .58}" fill="${ink}">E</text>`;
  }

  const build = {
    full(ink) {
      const g = 'reg' + (++n);
      return `<svg viewBox="0 0 1000 352" role="img" aria-label="ROOMSEDITION® Luxury Living Spaces, Est. 2026">
        <defs>${gold(g)}</defs>
        ${mark(g, ink, 420, 12, 180, 146)}
        <text x="500" y="252" text-anchor="middle" font-family="${SERIF}" font-weight="500" font-size="96" textLength="772" lengthAdjust="spacingAndGlyphs"><tspan fill="${ink}">ROOMS</tspan><tspan fill="url(#${g})">EDITION</tspan></text>
        <text x="905" y="190" font-family="Georgia,serif" font-size="24" fill="${ink}">®</text>
        <rect x="128" y="291" width="86" height="2.4" fill="url(#${g})"/><rect x="786" y="291" width="86" height="2.4" fill="url(#${g})"/>
        <text x="500" y="303" text-anchor="middle" font-family="${SERIF}" font-weight="500" font-size="31" textLength="548" lengthAdjust="spacing" fill="${ink}">LUXURY LIVING SPACES</text>
        <rect x="362" y="334" width="72" height="1.8" fill="url(#${g})"/><rect x="566" y="334" width="72" height="1.8" fill="url(#${g})"/>
        <text x="500" y="342" text-anchor="middle" font-family="${SERIF}" font-size="20" textLength="104" lengthAdjust="spacing" fill="url(#${g})">EST. 2026</text>
      </svg>`;
    },
    horizontal(ink) {
      const g = 'reg' + (++n);
      return `<svg viewBox="0 0 560 80" role="img" aria-label="ROOMSEDITION®">
        <defs>${gold(g)}</defs>
        ${mark(g, ink, 2, 4, 90, 72)}
        <text x="112" y="58" font-family="${SERIF}" font-weight="500" font-size="44" textLength="420" lengthAdjust="spacingAndGlyphs"><tspan fill="${ink}">ROOMS</tspan><tspan fill="url(#${g})">EDITION</tspan></text>
        <text x="538" y="30" font-family="Georgia,serif" font-size="13" fill="${ink}">®</text>
      </svg>`;
    },
    mark(ink) {
      const g = 'reg' + (++n);
      return `<svg viewBox="0 0 180 146" role="img" aria-label="ROOMSEDITION">
        <defs>${gold(g)}</defs>${mark(g, ink, 4, 4, 172, 138)}</svg>`;
    },
  };

  function render(root = document) {
    root.querySelectorAll('[data-logo]').forEach(el => {
      const kind = build[el.dataset.logo] ? el.dataset.logo : 'full';
      const ink = el.dataset.tone === 'light' ? '#FFFFFF' : '#0C0F0A';
      el.innerHTML = build[kind](ink);
    });
  }
  window.RELogo = { render };
  // Redibujar cuando cargue la tipografía para que textLength se calcule con la fuente real
  render();
  if (document.fonts) document.fonts.ready.then(() => render());
})();
