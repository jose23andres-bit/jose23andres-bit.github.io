# VOLVER A TI · ORÍGENES — reglas del proyecto

## Estructura
- **Web pública:** `volver-a-ti-origenes/`. Se genera desde `venezuela-box/` (`build_site.py`, `site_js.py`, `site_css.py`, `team.py`…). No edites a mano el HTML publicado.
- **CRM:** `volver-a-ti-origenes/crm/`, sin frameworks. Usa Supabase si `config.js` tiene URL y clave anon; si no, muestra una demostración en memoria que no guarda nada.
- **Base de datos:** `volver-a-ti-origenes/database/`. Se ejecuta en orden `schema.sql` → `002_crm_completo.sql` → `003_catalogo_web.sql` → `004_supabase_activacion.sql` → `005_perfil_fotos.sql` → `006_carlos_quintero.sql`.
  - Los cambios nuevos van en `007_…sql`: idempotente y con pruebas en `tests/`.
  - `tests/test_crm.sql` debe dar 139/139 o más.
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
- **Sin música.** La intro del globo (Lechería → Caracas → Madrid) mantiene su esencia.
  - Guion actual (`intro-globe.js`, ~14 s): amanecer visto desde el espacio → bajada a Lechería → Caracas → cruce del Atlántico de la noche al amanecer → amanece en Madrid → plano final con los dos países unidos y el logo.
  - Para revisarla, `index.html#vt=<segundos>` congela la intro en ese instante. En móviles lentos pasa sola a un modo ligero.
- No se inventan precios, tarifas, stock, IVA ni plazos. Los precios sin confirmar se muestran como «Pendiente».
- **Identidad visual:** colores `#0B1E3D`, `#D4AF37` y `#F5F1E8`; tipografías Playfair Display y Montserrat. Nada de emojis, dibujos ni personas.
- **Logo y cabecera:** son imágenes del cliente y se usan tal cual. No se redibujan ni se retocan.
  - Originales en `img/marca/` (`EABCC5BD-….png` el logo, `1408067C-….png` la cabecera). Solo se les quitó el fondo azul que los rodea.
  - El logo sale en la cabecera del ordenador, la portada, la intro del globo, el pie, la pestaña y todo el CRM (`logo-corazon-*`).
  - En el móvil la cabecera es la imagen `cabecera-*`, con los botones de cuenta, carrito y menú encima en sus mismas posiciones. La foto de la cuenta y el número del carrito se pintan sobre la imagen.
  - La barra inferior del móvil también es imagen del cliente (`7BA4AADC-….png` → `barra-*`, sin el fondo blanco). Los botones Inicio, Catálogo, Crear, Mis pedidos y WhatsApp son transparentes y van encima de los dibujados.
- **Móvil:** campos con letra de 16 px (sin zoom automático en iPhone).

## Publicación
- GitHub Pages desde la rama `gh-pages`. Trabajar en una rama y abrir PR.
- Los scripts llevan `?v=<huella>` para que cada publicación se vea al momento.
