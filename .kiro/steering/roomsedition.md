# ROOMSEDITION® — reglas del proyecto

## Estructura
- Entrada: `nexo/index.html` (la raíz redirige a `/nexo/`). Réplica de la MAQUETA del cliente: cabecera blanca con
  el logo completo en una pestaña curva, hero con foto y texto a la izquierda ("Encuentra tu espacio perfecto"),
  buscador de 4 campos con botón dorado, 4 ventajas con iconos dorados, 2 tarjetas oscuras (Habitaciones /
  Espacios para Eventos), "Destinos Destacados en España" y footer negro. Sin animaciones.
- Habitaciones: `nexo/habitaciones.html`, formato de plantilla de hotel (Almaris): hero crema con cifras e imagen,
  barra negra de reserva con contadores, bienvenida con fotos superpuestas, rejilla 3x2 con botón RESERVAR en oro degradado
  (mismos colores que la portada, NO marrón) y footer negro. POCA información: el usuario pidió quitar cifras, bienvenida y bloques extra.
- Eventos: `nexo/eventos.html`, MISMO diseño que habitaciones.html (barra negra: fecha, personas, tipo →
  venuzo/solicitar.html; rejilla 3x2 con botón SOLICITAR). La portada y los menús enlazan aquí.
- Ficha: `nexo/ficha.html?id=…` con estilo de página de proyecto de ARK Architects (ark-architects.com):
  foto a pantalla completa con nombre en mayúsculas Cinzel, texto en dos columnas, fotos grandes,
  características y "Solicitar información". Datos de ejemplo en `nexo/fichas.js`.
- Intro: solo el logo, 1,8 s, una vez por sesión, solo fundido.
- Rooms (habitaciones): `habinza/`. Paleta crema `#FAF8F3`, negro `#0C0F0A`, oro `#C9A84C`.
- Events (eventos): `venuzo/`. Misma paleta que la portada: negro cálido `#16130F`, crema `#FBF7F0`, oro `#C9A35A`
  (botones en degradado dorado). El usuario rechazó la paleta azulada/naranja anterior.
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

## CRM interno (nexo/crm/)
- Captación manual de propietarios y buscadores: panel, tableros por fases con arrastrar y soltar, habitaciones,
  coincidencias (ciudad, presupuesto, zona, fechas, estancia), agenda, plantillas, copias JSON/CSV.
- v1 guarda en localStorage (solo en el navegador del usuario), sin login. La página es pública pero noindex y vacía.
- NO es copia del CRM de Gianmarco (no se pudo ver: 403 en Netlify/Drive, repo vacío). Ajustar cuando el usuario
  envíe capturas. No scrapear otros portales: captación solo a mano. Guardar consentimiento (RGPD) por contacto.
- Pendiente: pasar a Supabase con login de administrador y conectar con los anuncios (re_listings).
