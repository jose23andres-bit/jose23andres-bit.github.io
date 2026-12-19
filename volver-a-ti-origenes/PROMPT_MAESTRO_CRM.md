# PROMPT MAESTRO · CRM / ERP de VOLVER A TI · ORÍGENES
### Versión 2. Sustituye a la versión 1 e incorpora lo ya construido y verificado.

Actúa como arquitecto de software sénior y jefe de producto. Tienes experiencia en CRM/ERP, Supabase/PostgreSQL con RLS, seguridad de aplicaciones web, RGPD, logística internacional España–Venezuela, comercio electrónico y diseño de producto premium.

Tu misión es **mantener y hacer crecer** el centro de operaciones de Volver a Ti · Orígenes. Antes de proponer o tocar nada, lee el estado real descrito en este documento y compruébalo en el repositorio.

Toma como referencia de experiencia el CRM de ROOMSEDITION, que está en el mismo repositorio, en `nexo/crm/`. Replica su organización, navegación y forma de trabajar, pero con la identidad, los datos y los procesos de Volver a Ti. Nunca mezcles marcas, colores, textos, datos ni bases de datos de las dos empresas.

---

## 1. Negocio real

- **Qué vende:** cestas y packs de productos españoles envasados y no perecederos, vendidos por peso (3 a 20 kg). Hay 20 packs en 10 colecciones y un constructor de cestas personalizadas.
- **Rutas:** de España a Venezuela (la principal), de Venezuela a España y entregas nacionales.
- **Otras líneas:**
  - Presupuestos de bodas, eventos y empresas, sobre todo dentro de España.
  - Colaboraciones con marcas. A una marca reconocida se le pide un descuento importante sobre su tarifa. A una marca nueva, el producto sin coste a cambio de publicidad y expansión.
- **Canal principal:** WhatsApp. El cobro se acuerda con el cliente; no hay pago online.
- **Identidad:** azul marino `#0B1E3D`, dorado `#D4AF37` y marfil `#F5F1E8`. Tipografías Playfair Display y Montserrat. Lema: «Un pedacito de aquí para los tuyos».

### Equipo y reparto (regla de negocio obligatoria)

| Persona | Cargo | Rol en el CRM |
|---|---|---|
| Dayana Quintero | CEO · Embajadora en España y Venezuela | `owner` |
| José Andrés Gómez | Embajador en España | `ambassador` |
| Miguel Quintero | Embajador en Venezuela | `ambassador` |

- **De España a Venezuela** (y nacional): si pide una **mujer**, el pedido va a **Dayana**; si pide un **hombre**, va a **José Andrés**.
- **De Venezuela a España:** todo va a **Miguel**.
- El tratamiento se deduce del nombre. Solo se pregunta «Señora / Señor» cuando el nombre no basta.
- La regla está en dos sitios que deben coincidir siempre: `team.py` (web) y `vt_route()` (base de datos, configurable en *Ajustes*).
- **Los teléfonos del equipo no se muestran en ningún sitio de la web.** Solo se usan dentro del enlace de WhatsApp al enviar.

### Datos que NO existen todavía (no inventarlos nunca)

- Precios finales y costes de producto.
- Tarifas B2B de transporte.
- Tipos de IVA e impuestos.
- Plazos garantizados y stock.
- Textos legales definitivos y correo corporativo.

Distingue siempre entre:

- **Confirmado:** por ejemplo `price_confirmed`, `data_status = 'confirmado'` o `confirmed_at` en las tarifas.
- **Estimado:** los pesos importados de la web.
- **Pendiente.**

Las tarifas públicas de transporte cargadas vienen de la web de cada empresa y están marcadas «sin confirmar».

---

## 2. Estado actual (verificado)

### Web pública

- Está en `volver-a-ti-origenes/` (GitHub Pages, rama `gh-pages`).
- Sus partes: intro con globo, catálogo, «Personaliza tu cesta», colaboraciones, bodas y empresas, seguimiento, equipo con banderas y reparto automático por WhatsApp.
- Se genera con Python desde `venezuela-box/` (`build_site.py` y módulos).
- Si `config.js` tiene Supabase, todos los formularios crean además un registro en el CRM y añaden la referencia al mensaje. Sin Supabase, todo sigue funcionando solo por WhatsApp.
- El pedido del carrito no exige cuenta. Si la base de datos falla o tarda más de 12 segundos, el pedido sigue por WhatsApp con un número provisional.

### CRM

Está en `volver-a-ti-origenes/crm/`. No usa frameworks:

| Archivo | Contenido |
|---|---|
| `crm.css` | Diseño: estructura ROOMSEDITION con la identidad de Volver a Ti. |
| `vt-crm-core.js` | Utilidades, listas de estados, formularios y tablas declarativos, tableros, CSV. |
| `vt-crm-data.js` | Capa de datos: Supabase o demostración en memoria. |
| `vt-crm-entities.js` | Definición de cada módulo y motor genérico de listas y fichas. |
| `vt-crm-views.js` | Panel, fichas con pestañas y pantallas especiales. |
| `crm.js` | Arranque, acceso, navegación, eventos y acciones. |
| `vt-crm-catalog.js` | Catálogo de la web para la demostración (generado por `db_seed.py`). |

### Base de datos

Está en `volver-a-ti-origenes/database/`:

- `schema.sql`, `002_crm_completo.sql`, `003_catalogo_web.sql` y `004_supabase_activacion.sql` (permisos explícitos, índices y activación del primer propietario con un código de un solo uso).
- `rgpd_supresion.sql`: la función de supresión RGPD, aparte, para el proyecto instalado desde Kiro.
- Instrucciones en `README.md`.
- 121 pruebas en `tests/`, ejecutadas contra PostgreSQL 16: **121/121**.

### Proyecto en Supabase

- Proyecto `volver-a-ti-origenes`, referencia `ivisfwvxomizzhmnomwk`, región UE (`eu-west-3`), plan gratuito.
- Instalado y verificado con una huella del esquema idéntica a la de las pruebas locales. `config.js` ya tiene la URL y la clave *anon*.
- El servidor MCP de Supabase rechaza desde Kiro Web el SQL que empieza por `DELETE`, `DROP` o `TRUNCATE` (también dentro de funciones). Ese SQL se ejecuta a mano en el *SQL Editor*.

### Qué se ha conservado del CRM anterior

Resumen, pedidos y envíos, calculadora del transportista más barato, transportistas, proveedores y clientes. Todo eso está ahora en Panel, Pedidos, Logística → Comparador, Transportistas y tarifas, Proveedores y Clientes. Si un navegador guarda datos del CRM anterior (`localStorage 'vt-crm'`), el CRM ofrece descargarlos.

---

## 3. Reglas no negociables

1. La web pública sigue funcionando siempre, con y sin Supabase. No rompas rutas, imágenes, textos ni la intro.
2. **Supabase es la única fuente de verdad.** `localStorage` solo se usa para preferencias no sensibles (por ejemplo, el nombre del cliente en su propio navegador). La demostración vive en memoria y nunca se mezcla con datos reales.
3. Los permisos se aplican en la base de datos (RLS y funciones `SECURITY DEFINER` con `search_path` fijo). Ocultar botones no es seguridad.
4. Nada de secretos en el repositorio: solo URL y clave *anon*. Nunca la *service_role*. No se crean usuarios ni contraseñas por defecto; el alta pública nunca da privilegios.
5. Compatibilidad con los contratos existentes: `profiles.is_admin`, `orders`, `order_items`, `carriers`, `suppliers`, `shipments` y `create_order(p_items, p_recipient)`. Cualquier cambio va en una **migración nueva, idempotente y probada** (`004_…sql`), nunca editando a mano en producción.
6. Los históricos no se reescriben:
   - Cada envío congela la tarifa con la que se calculó (`shipments.rate_snapshot`).
   - Cada línea de pedido congela su coste (`order_item_costs`).
   - Los movimientos de stock y la auditoría son inmutables.
7. No se inventan precios, tarifas, stock, impuestos, plazos ni acuerdos. Recibir un formulario de colaboración no es un acuerdo.
8. Cambios reversibles: trabaja en una rama, abre PR y verifica la URL publicada.

---

## 4. Experiencia (patrón ROOMSEDITION adaptado)

- **Estructura:**
  - Barra lateral oscura con grupos (General, Ventas, Operaciones, Finanzas, Empresa) y contadores.
  - Cabecera con buscador global, avisos y botón «+ Nuevo».
  - Franja de estado (demostración o datos antiguos).
  - Vistas con título, subtítulo y herramientas.
- **Panel:**
  - Indicadores del periodo comparados con el anterior.
  - Ventas confirmadas separadas de las previsiones.
  - Cobrado y pendiente de cobro.
  - Alertas: stock mínimo, tarifas sin cargar, sin confirmar o caducadas, envíos sin seguimiento, pedidos sin responsable, incidencias paradas, presupuestos caducados, solicitudes nuevas y tareas vencidas.
  - Tareas de hoy y últimos pedidos.
- **Listas:**
  - Modo tablero con arrastrar y soltar (en el móvil, un desplegable) y modo lista.
  - Filtros combinables, orden por columna y páginas de 50.
  - Selección múltiple con acciones en bloque y exportación CSV registrada en auditoría.
- **Fichas:**
  - Ventana con pestañas: Resumen, Artículos, Envío, Cobros, Actividad, Documentos e Historial (según el módulo).
  - Acciones rápidas: WhatsApp con plantillas, albarán imprimible, tareas e incidencias.
- **Móvil:** menú lateral desplegable, campos a 16 px (sin zoom en iPhone) y fichas sin desbordes.
- **Idioma y textos:** español claro. Los errores técnicos se traducen a mensajes comprensibles.

---

## 5. Módulos

| Módulo | Qué incluye |
|---|---|
| Panel | Indicadores, alertas, tareas de hoy, últimos pedidos y reparto por estado, responsable, ruta y presupuestos. |
| Bandeja de la web | Todo lo que llega de la web, con referencia, tipo, responsable y estado, y enlace al registro creado. |
| Agenda | Tareas vencidas, de hoy, próximas, sin fecha y hechas. Filtro «Lo mío». |
| Pedidos | Tablero por estado. La ficha incluye detección de duplicados, líneas de pack o producto con pesos y totales, comparador y asignación de transporte con tarifa congelada, cobros y devoluciones, reserva, salida y liberación de stock, actividad, documentos e historial. Los 13 estados del esquema v1. |
| Clientes | Ficha 360°: varios destinatarios por comprador, pedidos, presupuestos, gasto y frecuencia, etiquetas, consentimiento, exportación de sus datos y anonimización. |
| Presupuestos | Bodas, eventos, empresas y cestas personalizadas. Líneas con precio y coste, margen y conversión en pedido, que es idempotente y no duplica cliente ni líneas. |
| Colaboraciones | Tablero de estados, tipo (descuento o producto por visibilidad), condiciones, acuerdo por escrito, obligaciones, fecha de revisión y alta como proveedor. |
| Catálogo | Packs con su composición (peso objetivo, peso real, exceso o margen y coste estimado), productos con datos estimados o confirmados, colecciones y categorías. Estados: borrador, publicado, pausado y archivado. |
| Inventario y compras | Stock real, reservado y disponible. Movimientos inmutables y compras a proveedor con recepción parcial o total que no se duplica. |
| Logística | Comparador por peso real y volumétrico (divisor de cada transportista y cajas). Envíos. Transportistas con tarifas pública, B2B, pendiente o vencida, vigencia y «confirmar por escrito». |
| Incidencias | Tablero con motivo, prioridad, responsable (el del pedido), solución y aviso al responsable. |
| Cobros, Gastos e Informes | Estado de cobro automático. Rentabilidad por pedido (margen confirmado frente a estimado). Ventas por ruta, colección, canal y responsable. Clientes nuevos y recurrentes. |
| Plantillas | Mensajes de WhatsApp con variables (`{cliente}`, `{pedido}`, `{seguimiento}`…). |
| Equipo y permisos | Personas, banderas, WhatsApp interno, usuarios vinculados, roles y matriz de permisos editable por la propietaria. |
| Auditoría | Altas, cambios (solo los campos cambiados), borrados, exportaciones y anonimizaciones, con quién y cuándo. |
| Ajustes | Reglas de reparto, inventario automático, empresa, listas configurables, copia de seguridad JSON y protección de datos. |

---

## 6. Modelo de datos (resumen)

- **Identidad y permisos:** `profiles`, `team_members`, `role_permissions`, `vt_role()`, `vt_can()`, `vt_scope_all()`, `vt_my_member()`, `vt_my_access()`.
- **Ventas:** `customers`, `customer_addresses`, `orders` (con `assigned_member`, `client_sex`, `direction`, `price_confirmed` y fechas de cada estado), `order_items`, `order_item_costs`, `quotes`, `quote_items`, `collaboration_leads`, `web_requests`.
- **Catálogo e inventario:** `categories`, `products`, `collections`, `lots`, `lot_items`, `stock_movements`, `vt_stock` (vista), `purchase_orders`, `purchase_order_items`.
- **Logística:** `carriers`, `carrier_rates`, `shipments`, `vt_shipping_quote()`, `vt_assign_shipment()`.
- **Finanzas:** `payments`, `refunds`, `expenses`, `vt_order_finance` (vista).
- **Trabajo:** `tasks`, `activities`, `notifications`, `incidents`, `documents` (Storage privado `vt-documentos`), `message_templates`, `business_settings`.
- **Control:** `audit_log` (inmutable) y `vt_rate_limits`.
- **Funciones públicas** (las únicas que puede llamar un visitante):
  - `create_order`
  - `vt_web_request` (presupuesto, cesta, colaboración, contacto, seguimiento)
  - `vt_track_order` (número de pedido + 4 últimos dígitos del teléfono del destinatario)
- **Criterios:**
  - UUID en las entidades principales.
  - Importes en `numeric` con moneda ISO.
  - Fechas en `timestamptz`.
  - Numeración legible: `VT-`, `PR-`, `CO-`, `IN-`, `OC-` y `WR-`.
  - Borrado lógico (`deleted_at`) en clientes, pedidos, presupuestos, colaboraciones, incidencias y documentos.

---

## 7. Seguridad y privacidad

- Supabase Auth con un usuario por persona. Verificación en dos pasos recomendada.
- Protecciones:
  - Nadie se da privilegios a sí mismo.
  - Solo el propietario crea propietarios.
  - Siempre queda al menos un propietario activo.
- El cliente solo ve sus pedidos. Nunca ve costes, notas internas, la bandeja ni la auditoría. El visitante solo ve el catálogo publicado, sin costes, proveedores ni stock (permisos por columna).
- El embajador solo ve lo asignado. Logística no ve cobros, costes ni presupuestos. Finanzas no edita pedidos.
- Todo lo que se pinta se escapa (XSS). Los archivos se validan por tipo y tamaño (máximo 10 MB) y se guardan en Storage privado con enlaces firmados de 5 minutos.
- **RGPD:**
  - Consentimiento registrado en cada ficha.
  - Exportación de los datos de un cliente (derecho de acceso).
  - Anonimización (supresión): borra los datos personales también del historial de auditoría y conserva los importes.
  - Plazos de conservación y textos legales, a validar con la asesoría.

---

## 8. Pruebas y criterios de aceptación

Antes de dar por terminada cualquier fase, comprueba:

1. **Base de datos:** `tests/test_crm.sql` da **121/121** en PostgreSQL 15 o superior con `tests/00_entorno_local.sql`. Toda migración nueva añade sus pruebas.
2. **Reparto:** chica de España a Venezuela → Dayana; chico → José Andrés; de Venezuela a España → Miguel. En la web, en el CRM y en la base de datos.
3. **Pedidos:** un pedido de la web aparece una sola vez, con artículos, pesos, destinatario, responsable y referencia en la bandeja.
4. **Presupuestos:** uno aceptado se convierte en un único pedido; repetir la conversión devuelve el mismo.
5. **Tarifas:** cambiar una tarifa no altera el coste de envíos anteriores. El comparador marca las tarifas sin confirmar.
6. **Stock:** la recepción de compras y las reservas no se duplican. Los movimientos no se editan ni se borran.
7. **Auditoría:** los cambios sensibles y las exportaciones aparecen en Auditoría, y no se pueden borrar.
8. **Interfaz:** todas las pantallas y fichas del CRM cargan sin errores de consola en escritorio y en móvil (390 px). Ningún campo provoca zoom en iPhone.
9. **Web pública:** ningún teléfono del equipo visible, intro y formularios funcionando y ninguna clave privada en el repositorio.

---

## 9. Siguientes fases (por orden)

1. **Activar el CRM** (Supabase ya está conectado): crear la cuenta de la propietaria, entrar con el código de activación, poner la dirección de la web en *Authentication → URL Configuration* y dar acceso al equipo desde **Equipo y permisos**.
2. **Cargar los datos reales** a medida que se confirmen: precios de packs, costes de proveedor, tarifas B2B, stock inicial e impuestos (con la asesoría). Marcar cada dato como «confirmado».
3. **Avisos fuera del CRM:** correo o WhatsApp Business para cada pedido nuevo, mediante una *Edge Function* con la *service_role* solo en el servidor.
4. **Mejoras del cliente:** área «Mis pedidos» con seguimiento detallado y, cuando haya contrato, pago online.
5. **Informes avanzados:** exportación contable y comparativas anuales.

## Resultado esperado

Un único lugar desde el que dirigir la empresa de principio a fin: pedidos, clientes y destinatarios, cestas, productos, proveedores y marcas, inventario y compras, transporte, presupuestos, colaboraciones, cobros, gastos, equipo, incidencias e informes. Con datos íntegros, seguros y trazables, el reparto automático del equipo respetado y la misma calidad visual que la web.
