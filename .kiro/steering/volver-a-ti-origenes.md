# VOLVER A TI · ORÍGENES — reglas del proyecto

## Estructura
- **Web pública:** `volver-a-ti-origenes/`. Se genera desde `venezuela-box/` (`build_site.py`, `site_js.py`, `site_css.py`, `team.py`…). No edites a mano el HTML publicado.
- **CRM:** `volver-a-ti-origenes/crm/`, sin frameworks. Usa Supabase si `config.js` tiene URL y clave anon; si no, muestra una demostración en memoria que no guarda nada.
- **Base de datos:** `volver-a-ti-origenes/database/`. Se ejecuta en orden `schema.sql` → `002_crm_completo.sql` → `003_catalogo_web.sql` → `004_supabase_activacion.sql` → `005_perfil_fotos.sql` → `006_carlos_quintero.sql` → `007_presupuestos_por_validar.sql` → `008_condiciones_firmadas.sql` → `009_contactos_y_venezuela.sql` → `010_nombre_en_ficha.sql` → `011_cesta_un_toque.sql`.
  - Los cambios nuevos van en `012_…sql`: idempotente y con pruebas en `tests/`.
  - En este entorno no hay PostgreSQL local: los cambios se comprueban en la base real dentro de un bloque `do` que termina con `raise exception`, para que todo se deshaga.
  - `tests/test_crm.sql` debe dar 183/183 o más.
- **Perfil y fotos:** `vt-avatar.js` (raíz de la web) lo usan la web («Mi cuenta») y el CRM («Mi perfil»). Recorta la foto a 512 px JPEG y la sube a `vt-avatares/<uid>/`. El equipo ve el botón «CRM» en la web; la sesión es la misma en los dos.
- **Intro del CRM:** `crm/vt-crm-intro.js`, una por persona (Dayana: España y Venezuela con sus flores; José Andrés: España; Carlos: Venezuela). Fotos de Wikimedia Commons vía `vt-photos.js`, con autoría. Una vez por sesión, `?intro=1` la fuerza; se desactiva en «Mi perfil». Sin música.
- **Generador:** los scripts de `venezuela-box/` no están en el repositorio; los últimos cambios se hicieron directamente en los archivos publicados.
- **Supabase (producción):** proyecto `volver-a-ti-origenes`, referencia `ivisfwvxomizzhmnomwk`, región `eu-west-3`, plan gratuito. `config.js` lleva la URL y la clave *anon* (pública por diseño); nunca la *service_role*.
  - Instalado desde Kiro con el SQL sin borrados que genera `venezuela-box/db_bundle.py`: la macro `vt_module_policies` no existe (sus políticas están creadas una a una).
  - El servidor MCP de Supabase rechaza en Kiro Web el SQL que empieza por `DELETE`, `DROP` o `TRUNCATE`, también dentro de funciones, y los `execute` con esas palabras. Ese SQL lo pega el usuario en el *SQL Editor* (por ejemplo `rgpd_supresion.sql`). No intentes esquivar la comprobación.
  - Comprueba cada cambio con la huella del esquema contra una instalación local probada.
  - El primer propietario se activa en el CRM con un código de un solo uso (`vt_bootstrap`, solo la huella SHA-256). El código no se guarda nunca en el repositorio.
- **Especificación del CRM:** `volver-a-ti-origenes/PROMPT_MAESTRO_CRM.md`.

## Reglas del negocio (no cambiar si el usuario no lo pide)
- **Equipo:**
  - Dayana Quintero: CEO · Embajadora en España y Venezuela, con las dos banderas. Escribir «CEO», nunca «fundadora».
  - José Andrés Gómez: Embajador en España.
  - Carlos Quintero: Embajador en Venezuela (nunca «Miguel»). Su id interno es `miguel`: no cambiarlo.
- **Reparto de pedidos:**
  - De España a Venezuela: si pide una mujer → Dayana; si pide un hombre → José Andrés.
  - De Venezuela a España: todo → Carlos.
  - El criterio es el mismo en `team.py` y en `vt_route()`.
- Los teléfonos del equipo no se muestran en la web. Solo van dentro del enlace de WhatsApp.
- El pedido del carrito no exige cuenta. Si la base de datos falla, el pedido sigue por WhatsApp.
- **Condiciones del pedido (firma):** el texto está en `vt-condiciones.js` (versión `C1-2026-12`). El carrito y la cesta personalizada piden la casilla «He leído y acepto las condiciones…»; el nombre vale como firma. `008` guarda versión, fecha del servidor y firma, y rechaza pedidos sin ellas (`CONDICIONES_NO_ACEPTADAS`). Desde `009` el correo es **opcional** (si se escribe mal: `CORREO_NO_VALIDO`). En la web, la cesta y el carrito tienen un solo campo opcional «Tu WhatsApp o correo» (`VT_contact()` en `index.html` lo separa en teléfono o correo); la casilla de ofertas solo aparece si se escribe algo en él. La huella del PDF ignora el formato de las líneas y el correo vacío, para que la copia de la web y la del CRM coincidan. En el móvil, «Compartir el PDF por WhatsApp» usa el menú de compartir del teléfono. La copia en PDF la genera `vt-pdf.js` en el navegador (web y CRM, botón «PDF firmado»). Si cambias el texto, crea una versión nueva y deja la anterior en `VERSIONS`.
  - El envío del PDF por correo **no está activo**: falta un proveedor de correo (por ejemplo Resend con un dominio propio) y su clave como secreto de Supabase. La columna `terms_email_sent_at` queda preparada.
- **Cesta personalizada en el móvil:** sin productos no se pide ningún dato: el resumen muestra «Elegir los productos de mi cesta» y el formulario (`#b-form`) aparece al añadir el primero. La barra «Ver cesta» se aparta mientras el resumen está en pantalla.
- **Aparición al bajar (`.rv`):** basta con que el bloque asome (`threshold:0`). No volver a un porcentaje visible: la lista de productos mide más de 5.000 px en el móvil y en un iPhone no llegaba nunca al 12 %, así que se quedaba invisible.
- **Envío de la cesta en un toque (`011`):** «Enviar mi pack por WhatsApp» es un enlace: el mismo toque abre WhatsApp con el mensaje hacia quien corresponde. Antes de abrirlo, la web crea el identificador (`VT_uuid`) y registra la solicitud con una petición directa a `/rest/v1/rpc/vt_web_request`; si falla, la repite al volver a la página con el mismo identificador. El mensaje termina con «Ficha y copia firmada en PDF (para el equipo)», un enlace a `crm/#/presupuestos/<id>` (en el carrito, `crm/#/pedidos/<id>`). No hay botón de compartir el PDF: el cliente puede descargar su copia.
- **Avisos del CRM (campana):** cada aviso tiene un botón ✓ que lo quita (marca `read_at`). Abrirlo también lo quita y lleva a su ficha. Si no, se quita solo a las 24 horas, o antes si ya está atendido: presupuesto que ya no está «Por validar», pedido nuevo que ya no está «Recibido», colaboración que ya no es «Por contactar», incidencia resuelta o cerrada, o cualquier registro borrado. El registro sigue en su lista. «Quitar todos» marca todos de una vez. Las filas de `notifications` no se borran; solo se ocultan.
- **José o Dayana:** `VT_sexOf` usa el primer nombre conocido de la lista `VT_NAMES` (también si va detrás del apellido) y, si no hay ninguno, la terminación (-a, -o, -th). `VT_sexGuess` mira además el correo (jose23andres@… → José). Debajo del botón se ve «La recibe …».
- **El tratamiento (Señora/Señor) nunca bloquea:** si el nombre no lo dice, el campo queda como «(opcional)» y atiende quien marca `ROUTING['es-ve']['sin-indicar']` en `config.js` (Dayana), la misma persona a la que `vt_route()` asigna la solicitud. Siempre hay un solo botón de WhatsApp.
- **Clientes y promociones:** todos los contactos de la web quedan en Clientes (`009`). Las promociones solo se envían a quien marcó la casilla (sin marcar por defecto); en el CRM, filtro «Promociones: Sí» y «Exportar CSV». Debajo de cada formulario hay un aviso corto de protección de datos; falta la política completa con los datos de la empresa.
- **España / Venezuela:** al terminar la intro, «¿Dónde vives?» (`vt-mercado.js`, se recuerda en el navegador; `?mercado=ve|es` lo fija). España ve el catálogo de siempre tal cual. Venezuela ve los packs del CRM con `market` `ve` o `ambos` (Catálogo → Packs → «Se muestra a quien vive en», con foto subida a `vt-catalogo`), una cesta a medida por WhatsApp con Carlos y Dayana, y el pedido por defecto «De Venezuela a España». Los packs nuevos de España (`es`/`ambos`) publicados en el CRM salen debajo del catálogo fijo.
- **WhatsApp automático con el PDF:** no está activo. Hace falta la API de WhatsApp Business (Cloud API de Meta) con un número propio y un webhook (función de Supabase) que conteste dentro de la ventana de 24 h.
- **Primera calidad y primeras marcas:** la web lo dice en la portada, la confianza, la nota de los packs, las preguntas frecuentes y el pie. Las marcas concretas de cada cesta se confirman antes del envío.
- **Presupuestos de la web** (cesta personalizada y «Pide tu presupuesto»): entran «Por validar» (`007`). En la ficha, el equipo ve señales para comprobar que es auténtico (WhatsApp con la referencia, nombre al azar, teléfono, contenido, duplicados en 24 h, sesión del equipo) y puede validar (→ «Nuevo»), rechazar o borrar. Borrar archiva con `deleted_at` y se recupera desde la bandeja. La solicitud de la bandeja sigue al presupuesto.
- **Sin música.** La intro del globo (Lechería → Caracas → Madrid) mantiene su esencia.
  - Guion actual (`intro-globe.js`, ~14 s): amanecer visto desde el espacio → bajada a Lechería → Caracas → cruce del Atlántico de la noche al amanecer → amanece en Madrid → plano final con los dos países unidos y el logo.
  - Para revisarla, `index.html#vt=<segundos>` congela la intro en ese instante. En móviles lentos pasa sola a un modo ligero.
- No se inventan precios, tarifas, stock, IVA ni plazos. Los precios sin confirmar se muestran como «Pendiente».
- **Identidad visual:** colores `#0B1E3D`, `#D4AF37` y `#F5F1E8`; tipografías Playfair Display y Montserrat. Nada de emojis, dibujos ni personas.
  - **Rediseño V13** (bloque CSS «V13» al final del último `<style>` de `index.html`, solo estilos): azul marino uniforme en toda la página (`--pn:#030E22`, `--pn2:#071631`, `--pn3:#0B1D3B`), dorado champagne para lo importante (`--ch:#D4B87E`, `--ch2:#E4CFA2`) y blanco cálido para el texto (`--wh:#F3EEE4`). Bordes finos (`--pl`, `--pl2`), esquinas de 8–12 px (`--rr:10px`), sin degradados ni brillos. Los modales (`.md`) siguen claros para que los formularios se lean bien. `theme-color` es `#030E22`.
  - En las fichas de colección la foto va arriba y el texto debajo, sobre azul. El bloque granate decorativo del aviso de Navidad está oculto (`.banner .a`).
- **Logo y cabecera:** son imágenes del cliente y se usan tal cual. No se redibujan ni se retocan.
  - Originales en `img/marca/` (`EABCC5BD-….png` el logo, `1408067C-….png` la cabecera). Solo se les quitó el fondo azul que los rodea.
  - El logo sale en la cabecera del ordenador, la portada, la intro del globo, el pie, la pestaña y todo el CRM (`logo-corazon-*`).
  - **Móvil, desde V13:** la cabecera y la barra inferior se dibujan con CSS (rectangulares, borde dorado fino, mismo azul). La cabecera usa el archivo original `logo-corazon-256` y el rótulo `svg.brand-premium`, sin retocarlos. La barra mide 56 px y marca la sección activa con una línea champagne arriba.
  - **V14** (bloque «V14» tras el de V13): la cabecera y la barra dibujadas llevan la esencia de los banners del cliente, con las mismas medidas. Marco dorado con brillo suave, cintas de España y Venezuela (SVG en `data:` dentro del CSS), botones redondos con aro dorado, contador rojo con borde blanco y «Crear» en cápsula dorada. WhatsApp va en verde y la sección activa lleva una línea abajo.
  - Con `?estilo=imagen` en la dirección (clase `html.vt-img`) vuelven las imágenes del cliente: la cabecera `cabecera-*` con los botones de cuenta, carrito y menú encima, y la barra `barra-*` (de `7BA4AADC-….png`, sin el fondo blanco) con los botones transparentes encima de los dibujados. Si el cliente prefiere las imágenes, basta con invertir el selector `html:not(.vt-img)` del bloque V13.
- **Intro de la web:** mientras se descargan los scripts del globo, `#intro` espera en negro (`.intro:not(.show)`). El logo solo aparece en el plano final, cuando el globo añade `.show`.
- **Pantalla del móvil:** `vt-pantalla.js` pide a la pantalla que no se apague ni se atenúe (Screen Wake Lock) en móviles y tabletas. En iPhone hace falta un primer toque. Se suelta tras 2 minutos sin tocar ni desplazar, y al cambiar de pestaña.
- **Móvil:** campos con letra de 16 px (sin zoom automático en iPhone).

## Publicación
- GitHub Pages desde la rama `gh-pages`. Trabajar en una rama y abrir PR.
- Los scripts llevan `?v=<huella>` para que cada publicación se vea al momento.
