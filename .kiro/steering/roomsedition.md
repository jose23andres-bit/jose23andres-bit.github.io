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

## Negocio y backend (Supabase) — decidido con el usuario
- Modelo B: el dinero del alquiler NO pasa por el usuario. El propietario paga SOLO la parte del usuario
  (comisión) con un enlace de Revolut. Nunca retener dinero de terceros ni hacerlo desde una cuenta personal.
- Comisión: 50 % del primer alquiler de cada anuncio (ajustable en re_settings). El huésped no ve ninguna comisión.
- Membresía "ROOMSDELUXE Pro": 20 € por anuncio, ve todas las solicitudes y habla con hasta 10 huéspedes.
  Sin Pro: ve 3 solicitudes y habla con 1. La comisión nace al CONFIRMAR el alquiler, no al aceptar.
- Chat entre huésped y propietario tras aceptar. Prohibido compartir datos de contacto (nexo/contact-guard.js,
  generado a SQL). El usuario (admin) lee todas las conversaciones; los usuarios deben ser avisados.
- Claves: solo la pública (anon) en el código. NUNCA la service_role. Enlaces de pago solo en re_settings.
- Antes de cobrar comisiones el usuario debe estar dado de alta en Hacienda (autónomo/sociedad).
- Esquema en supabase/02_schema.sql. No se pudo probar contra Postgres desde el sandbox (sin red).

## Ficha y alta de habitaciones (referencia: Badi)
- Concepto de portal de habitaciones tipo Badi (no se pudo abrir badi.com, 403): galería, tour 3D, servicios, el piso,
  condiciones, anunciante, tarjeta de solicitud fija; alta gratuita en pasos. Mantener los colores y el logo de ROOMSEDITION.
  No copiar textos, fotos ni marca de Badi.
- Tour 3D: nexo/tour360.js (propio). Sin movimiento automático.
- Reducir responsabilidad: ROOMSEDITION es intermediario; el anunciante declara titularidad/veracidad/normativa (paso 8),
  botón "Denunciar anuncio" (re_reports), profesional identificado (NIF), dirección exacta privada hasta confirmar,
  sin filtros por sexo/edad/origen. No elimina la responsabilidad legal: revisar con un gestor.
