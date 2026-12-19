# VOLVER A TI · ORÍGENES — reglas del proyecto

## Estructura
- **Web pública:** `volver-a-ti-origenes/`. Se genera desde `venezuela-box/` (`build_site.py`, `site_js.py`, `site_css.py`, `team.py`…). No edites a mano el HTML publicado.
- **CRM:** `volver-a-ti-origenes/crm/`, sin frameworks. Usa Supabase si `config.js` tiene URL y clave anon; si no, muestra una demostración en memoria que no guarda nada.
- **Base de datos:** `volver-a-ti-origenes/database/`. Se ejecuta en orden `schema.sql` → `002_crm_completo.sql` → `003_catalogo_web.sql`.
  - Los cambios nuevos van en `004_…sql`: idempotente y con pruebas en `tests/`.
  - `tests/test_crm.sql` debe dar 103/103 o más.
- **Especificación del CRM:** `volver-a-ti-origenes/PROMPT_MAESTRO_CRM.md`.

## Reglas del negocio (no cambiar si el usuario no lo pide)
- **Equipo:**
  - Dayana Quintero: CEO · Embajadora en España y Venezuela, con las dos banderas. Escribir «CEO», nunca «fundadora».
  - José Andrés Gómez: Embajador en España.
  - Miguel Quintero: Embajador en Venezuela.
- **Reparto de pedidos:**
  - De España a Venezuela: si pide una mujer → Dayana; si pide un hombre → José Andrés.
  - De Venezuela a España: todo → Miguel.
  - El criterio es el mismo en `team.py` y en `vt_route()`.
- Los teléfonos del equipo no se muestran en la web. Solo van dentro del enlace de WhatsApp.
- **Sin música.** La intro del globo (Lechería → Caracas → Madrid) mantiene su esencia.
- No se inventan precios, tarifas, stock, IVA ni plazos. Los precios sin confirmar se muestran como «Pendiente».
- **Identidad visual:** colores `#0B1E3D`, `#D4AF37` y `#F5F1E8`; tipografías Playfair Display y Montserrat. Nada de emojis, dibujos ni personas.
- **Móvil:** campos con letra de 16 px (sin zoom automático en iPhone).

## Publicación
- GitHub Pages desde la rama `gh-pages`. Trabajar en una rama y abrir PR.
- Los scripts llevan `?v=<huella>` para que cada publicación se vea al momento.
