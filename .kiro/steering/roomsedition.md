# ROOMSEDITION® — reglas del proyecto

## Estructura
- Entrada: `nexo/index.html` (la raíz redirige a `/nexo/`). Estilo sencillo de concesionario premium
  (referencia: drivercars.es): cabecera blanca fija, foto quieta, filtro, rejilla de fichas, servicios,
  ventajas, franja de contacto y footer. SIN animaciones de movimiento (ni zoom, ni carruseles, ni deslizados).
- Ficha: `nexo/ficha.html?id=…` con estilo de página de proyecto de ARK Architects (ark-architects.com):
  foto a pantalla completa con nombre en mayúsculas Cinzel, texto en dos columnas, fotos grandes,
  características y "Solicitar información". Datos de ejemplo en `nexo/fichas.js`.
- Intro: solo el logo, 1,8 s, una vez por sesión, solo fundido.
- Rooms (habitaciones): `habinza/`. Paleta crema `#FAF8F3`, negro `#0C0F0A`, oro `#C9A84C`.
- Events (eventos): `venuzo/`. Paleta obsidiana `#0A0B0D`, ámbar `#D4933A`.
- `nexo/habitaciones/` y `nexo/espacios/` son copias antiguas no enlazadas: no editarlas.
- Componentes compartidos: `habinza/assets/css/re-components.css` y `habinza/assets/js/re-components.js`
  (los colores se leen de las variables CSS `--gold`, `--gold-l`, `--cream` de cada página).

## Logo — NO CAMBIAR
- Fuente única: `nexo/re-logo.js` (SVG). Usar `<span data-logo="full|horizontal|mark" data-tone="dark|light">`.
  Tipografía Cinzel (nombre y tagline), Cormorant Garamond (monograma), oro metálico en degradado.
- Monograma "RE" dentro de doble recuadro dorado, "ROOMS" negro + "EDITION" dorado con ®,
  "LUXURY LIVING SPACES" entre líneas doradas y "EST. 2026".
- No modificar su diseño, colores, tipografía (Cormorant Garamond) ni proporciones. Solo se puede animar su aparición.

## Referencias de diseño del usuario
- ProfitizeBuild (es.profitizebuild.com): Polaroid Line Carousel, Halftone Wordmark Footer, Avatar Group,
  Progress Metric Card, Web3 Bento, Sign In Page, Floating Dock, Indicator Chart, Works Wheel,
  Circular Navigation, 3D Globe, Progressive Blur Card, Interactive Selector, Card Fan Carousel,
  Apoteosis, Animated Mosaic Portrait, Shari, Dashboard Sidebar, Glass Folder, Norte.
- Estilo editorial inmobiliario de lujo: JamesEdition, Sotheby's International Realty, BARNES.
- El usuario prefiere diseños sencillos y quietos: drivercars.es es la referencia actual de la entrada.

## Convenciones
- HTML/CSS/JS sin frameworks ni dependencias. Respetar `prefers-reduced-motion`.
- Datos de demostración siempre marcados como "ilustrativo" o "demo"; nunca escribirlos en localStorage.
- Publicación: GitHub Pages desde `gh-pages`. Trabajar en rama y abrir PR.
