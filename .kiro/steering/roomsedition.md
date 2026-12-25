# ROOMSEDITION® — reglas del proyecto

## Estructura (todo vive en `nexo/`)
- Entrada: `nexo/index.html` (la raíz redirige a `/nexo/`). Réplica de la MAQUETA del cliente: cabecera blanca con
  el logo completo en una pestaña curva, hero con foto, buscador de 4 campos, 4 ventajas, 2 tarjetas oscuras,
  destinos y footer negro.
- Intro de la portada: foto del hero con zoom lento, logo en blanco y oro (`data-tone="light"`), línea dorada,
  «Te damos la bienvenida» + nombre elegido por el usuario (`localStorage re-name`). Una vez por sesión
  (`sessionStorage re-intro-v4`), `?intro=1` la fuerza. Solo opacidad/transformaciones.
- Habitaciones `nexo/habitaciones.html` (estilo Almaris, oro, no marrón) · Eventos `nexo/eventos.html` (mismo diseño) ·
  Ficha `nexo/ficha.html?id=` (habitación tipo Badi con tour 360°; espacio tipo ARK).
- Solo anuncios reales aprobados desde Supabase (`re-live.js`). Nada de fichas inventadas.
- Cuenta `cuenta.html`, publicar `publicar.html` y `publicar-espacio.html`, empresas `empresas.html`,
  administración `admin/` (usa `crm/crm.css`), CRM `crm/` (solo administrador; datos en Supabase con `08_crm.sql`,
  en el navegador si no está instalado). Los accesos a Panel y CRM salen en el menú de la cuenta cuando `re-admin` = 1.
- Textos legales: `nexo/legal/` (aviso-legal, privacidad, cookies, terminos). Borradores pendientes de revisión.
- `habinza/`, `venuzo/`, `nexo/habitaciones/` y `nexo/espacios/` ya no tienen código: solo páginas que redirigen
  a las nuevas para no romper enlaces antiguos. No añadir nada ahí.
- Captación: `nexo/propietarios.html` (página para anuncios con utm_source), «Recomienda y gana» en Mi cuenta (?ref=CÓDIGO),
  pestaña Captación en el panel y entrada automática al CRM desde `re_crm_inbox` (SQL 09). Nunca scraping de portales
  ni mensajes a quien no ha dado sus datos (LSSI art. 21, RGPD).
- Motor de producto (SQL 12): `nexo/partner-eventos.html`, Panel → Motor de producto y Edge Function
  `supabase/functions/catalog-agent/`. Solo descubre webs independientes y guarda URL/título/resumen como candidatos
  internos. Nunca extrae contactos, fotos ni fichas de portales; nunca publica ni contacta automáticamente. Para marcar
  `authorized` o configurar un feed debe existir permiso verificable. Plan Partner destaca anuncios aprobados mediante
  `featured_until`; no prometer solicitudes, reservas ni ingresos.
- Radio de fondo `nexo/re-radio.js` (Afro House, arranca con el primer toque, botón para silenciar).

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
- El usuario prefiere diseños sencillos; la intro sí puede ser cinematográfica.

## Convenciones
- HTML/CSS/JS sin frameworks ni dependencias. Respetar `prefers-reduced-motion`.
- No mostrar datos inventados. Nunca guardar en el navegador la dirección exacta ni datos personales de otros.
- Publicación: GitHub Pages desde `gh-pages`. Trabajar en rama y abrir PR.

## Seguridad
- La protección real está en Supabase: RLS en todas las tablas, `10_seguridad.sql` (fotos sin listado, columnas públicas
  de anuncios sin owner_id, funciones cerradas para anon salvo re_is_admin, re_is_participant, re_report_listing,
  re_public_contact, re_public_info y re_partner_apply). Toda función nueva que deba llamar anon necesita su GRANT.
- Netlify: CSP y demás cabeceras en `nexo/_headers` (si se añade un dominio externo, añadirlo a la CSP). `nexo/robots.txt`.
- Nunca publicar secretos ni volcados de código (se retiró CHATGPT_EXPORT.md).

## Cobro de eventos (regla del negocio)
- La comisión automática del 50 % del primer alquiler y ROOMSDELUXE Pro son SOLO para habitaciones.
- Espacios para eventos: cada solicitud nace en estado `review` y la ve primero el administrador (Panel → Eventos).
  Él la pasa al espacio o la rechaza, y anota su cobro privado por evento en `re_event_deals` (solo admin).
  Nunca mostrar ese cobro al anunciante ni al solicitante, ni prometer un porcentaje en las páginas de eventos (SQL 11).
