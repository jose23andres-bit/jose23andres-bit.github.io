# Base de datos y CRM · Volver a Ti · Orígenes

El CRM (`/volver-a-ti-origenes/crm/`) guarda todo en **Supabase** (PostgreSQL + Auth + Storage). La seguridad la aplica la base de datos con RLS: cada rol solo ve y cambia lo que le corresponde, aunque alguien manipule la página.

Mientras Supabase no esté conectado, el CRM ofrece una **demostración** con datos de ejemplo que no se guardan en ningún sitio.

## Proyecto conectado

| | |
|---|---|
| Proyecto | `volver-a-ti-origenes` · referencia `ivisfwvxomizzhmnomwk` |
| Región | UE (París, `eu-west-3`) · plan gratuito |
| Estado | Base de datos instalada y verificada (005_perfil_fotos.sql aplicado el 19-12-2026) (misma huella que las pruebas locales). `007_presupuestos_por_validar.sql` y `008_condiciones_firmadas.sql` se aplicaron el 19-12-2026; `009_contactos_y_venezuela.sql`, `010_nombre_en_ficha.sql` y `011_cesta_un_toque.sql`, el 20-12-2026. Todas se comprobaron en la base real dentro de transacciones que se deshacen (las 19 pruebas nuevas de 009 y 010 pasaron así). Sus pruebas están en `tests/test_crm.sql`, pendientes de pasar completas en local. La web y el CRM ya están conectados en `config.js`. |
| Falta | 1) Crear la cuenta de la propietaria y activar el CRM con el código de activación. 2) Poner la dirección de la web en *Authentication → URL Configuration*. 3) Opcional: pegar `rgpd_supresion.sql` en el *SQL Editor*. |

El plan gratuito pausa el proyecto tras unos 7 días sin actividad: se reactiva desde el panel de Supabase.

## Qué hay en esta carpeta

| Archivo | Qué hace |
|---|---|
| `schema.sql` | Esquema base (v1): perfiles, clientes, catálogo, pedidos, transportistas, proveedores, presupuestos, colaboraciones, cobros, gastos, stock, tareas y auditoría. |
| `002_crm_completo.sql` | El CRM completo: roles y permisos por módulo, equipo y reparto automático, auditoría inmutable, inventario con reservas, compras, tarifas con histórico, comparador de transporte, incidencias, documentos privados, avisos, plantillas, bandeja de la web y RGPD. Se puede ejecutar varias veces. |
| `003_catalogo_web.sql` | El catálogo que ya muestra la web: 10 colecciones, 6 categorías, 35 productos, 20 packs con su composición y 5 transportistas. **Sin precios ni costes.** Los pesos quedan como «estimado». |
| `004_supabase_activacion.sql` | Endurecimiento para Supabase (permisos explícitos, funciones con `search_path` fijo, índices en todas las claves foráneas, políticas sin duplicados) y **activación del primer propietario con un código de un solo uso**. |
| `005_perfil_fotos.sql` | **Perfil con foto**: columna `profiles.avatar_url`, función `vt_update_my_profile` (cada persona cambia solo su nombre, teléfono y foto) y bucket público `vt-avatares`, donde cada usuario solo sube, ve y borra su propia carpeta. Sin `DROP` ni `DELETE`: se puede aplicar desde Kiro. |
| `006_carlos_quintero.sql` | El embajador en Venezuela es **Carlos Quintero**. Su identificador interno sigue siendo `miguel` (reparto y registros asignados). |
| `007_presupuestos_por_validar.sql` | Los presupuestos que llegan desde la web (cesta personalizada y «Pide tu presupuesto») entran **«Por validar»**. El equipo los valida, los rechaza o los borra (se archivan con `deleted_at` y se pueden recuperar). Sin `DELETE` ni cambios de permisos. |
| `008_condiciones_firmadas.sql` | **Condiciones del pedido firmadas**: el carrito y la cesta personalizada exigen correo y la casilla de condiciones; se guardan la versión, la fecha del servidor y la firma (`terms_*` en `orders` y `quotes`). La supresión RGPD borra también la firma. Añade las plantillas «Foto y peso antes del envío» y «Número de envío y peso». Sin `DELETE` ni cambios de permisos. |
| `009_contactos_y_venezuela.sql` | **Correo opcional y todos los contactos en Clientes**: el carrito y la cesta personalizada ya no exigen correo (si se escribe, se comprueba); el carrito guarda el teléfono de quien compra. Quien hace un pedido, una cesta o un presupuesto queda en Clientes si deja correo o teléfono, sin duplicar (función interna `vt_web_contact`), y cada cuenta nueva de la web también. El permiso de promociones (`marketing_consent`, `marketing_consent_at`) solo se marca si la persona lo acepta. **Catálogo por país**: `lots.market` (`es`, `ve`, `ambos`) y bucket público `vt-catalogo` para las fotos de los packs (sube quien edita el catálogo). Sin `DELETE` ni cambios de permisos de las tablas. |
| `010_nombre_en_ficha.sql` | La ficha creada al abrir una cuenta sin nombre («Cliente de la web») toma el nombre y el tratamiento del primer pedido. Solo cambia esa línea de `create_order`. |
| `011_cesta_un_toque.sql` | **La cesta se envía por WhatsApp de un solo toque.** La web crea el identificador de la solicitud antes de abrir WhatsApp y lo manda en `id`: el mensaje ya lleva el enlace a la ficha del CRM (con la copia firmada en PDF) y la solicitud se registra a la vez. Si llega dos veces el mismo identificador, se devuelve la misma solicitud. Solo cambia `vt_web_request`. |
| `rgpd_supresion.sql` | La función de supresión RGPD de un cliente. Ya va dentro de `002`; este archivo solo hace falta en el proyecto instalado desde Kiro (ver abajo). Se puede ejecutar varias veces. |
| `tests/` | 183 pruebas automáticas de la base de datos (permisos por rol, reparto, stock, tarifas, RGPD, activación…). |

## Puesta en marcha (unos 15 minutos)

1. **Crea el proyecto** en [supabase.com](https://supabase.com). Elige una región de la UE y guarda la contraseña de la base de datos en un gestor de contraseñas.
2. **Ejecuta los scripts** en *SQL Editor → New query*, en este orden. Pega cada archivo entero y pulsa *Run*:
   1. `schema.sql`
   2. `002_crm_completo.sql`
   3. `003_catalogo_web.sql`
   4. `004_supabase_activacion.sql`
   5. `005_perfil_fotos.sql`
   6. `006_carlos_quintero.sql`
   7. `007_presupuestos_por_validar.sql`
   8. `008_condiciones_firmadas.sql`
   9. `009_contactos_y_venezuela.sql`
   10. `010_nombre_en_ficha.sql`
   11. `011_cesta_un_toque.sql`
3. **Crea el código de activación** en *SQL Editor* (cambia `TU-CODIGO` por un código aleatorio largo; solo se guarda su huella):
   ```sql
   insert into public.vt_bootstrap(id, code_hash, expires_at) values (1, public.vt_code_hash('TU-CODIGO'), now() + interval '14 days')
   on conflict (id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, used_at = null, used_by = null;
   ```
4. **Crea tu usuario y activa el CRM**: *Authentication → Users → Add user → Create new user*, con tu correo real, una contraseña larga y **Auto Confirm User** marcado. Entra en el CRM con ese correo: te pedirá el código de activación y quién eres del equipo. Al activarlo, tu cuenta queda como propietaria y el código queda marcado como usado (no sirve una segunda vez).
   - También puedes usar «Crear cuenta» en el CRM, pero el correo de confirmación del servicio gratuito de Supabase tiene límites de envío.
   - Alternativa sin código, en *SQL Editor*: `update public.profiles set role = 'owner', is_admin = true where email = 'TU_CORREO';`
5. **Conecta la web y el CRM**: en *Project Settings → API* copia la *Project URL* y la clave **anon / publishable** en `config.js`:
   ```js
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJ...",
   ```
   La clave *anon* es pública por diseño. **Nunca** pegues la clave *service_role* en ningún archivo de la web.
6. **Da acceso al equipo**: crea en *Authentication → Users* las cuentas de José Andrés y Carlos. Después, en el CRM, ve a **Equipo y permisos → Dar acceso** y asígnales el rol «Embajador/a». En «Editar», vincula cada persona del equipo con su usuario y escribe su WhatsApp de pedidos.
7. **Direcciones de los enlaces de correo** (*Authentication → URL Configuration*): pon como *Site URL* `https://jose23andres-bit.github.io/volver-a-ti-origenes/` y añade en *Redirect URLs* `https://jose23andres-bit.github.io/volver-a-ti-origenes/**`. Sin esto, los enlaces de confirmación y de nueva contraseña llevan a `localhost`.
8. **Recomendado**:
   - Activa la verificación en dos pasos (*Authentication → Providers / MFA*) para las cuentas del equipo.
   - Activa las copias automáticas del proyecto.
   - Si los clientes van a crear cuenta en la web, configura un servidor de correo propio (*Authentication → Emails → SMTP*): el servicio gratuito de Supabase limita mucho los envíos.

### Instalación desde Kiro (la de este proyecto)

El servidor MCP de Supabase pide confirmación para el SQL que considera destructivo (sentencias que empiezan por `DELETE`, `DROP` o `TRUNCATE`, también dentro de funciones), y Kiro Web no puede mostrar esa confirmación: la migración se rechaza. Por eso este proyecto se instaló con el mismo SQL en un orden sin borrados, verificado con las 121 pruebas y con una huella del esquema idéntica a la instalación por pasos. Solo hay dos diferencias:

- La macro `vt_module_policies` no existe: sus políticas se crearon una a una (son las mismas).
- La función de supresión RGPD (`vt_anonymize_customer`) contiene un `DELETE` real (borra las direcciones del cliente), así que hay que crearla a mano: abre *SQL Editor → New query*, pega `rgpd_supresion.sql` entero y pulsa *Run*. Hasta entonces, el botón de anonimizar del CRM da error.

## Roles

| Rol | Para quién | Qué ve |
|---|---|---|
| Propietaria/o (`owner`) | Dayana Quintero (CEO) | Todo. Es la única que cambia permisos y crea otros propietarios. |
| Administración (`admin`) | Gestión de confianza | Todo salvo crear propietarios y cambiar la matriz de permisos. |
| Embajador/a (`ambassador`) | José Andrés Gómez y Carlos Quintero | Solo los pedidos, clientes, presupuestos, colaboraciones, cobros e incidencias que tienen asignados. Puede consultar el catálogo, el stock y el comparador. |
| Operaciones (`operations`) | Preparación y gestión diaria | Pedidos, clientes, catálogo, stock, compras, logística y presupuestos. No ve gastos ni informes de rentabilidad. |
| Logística (`logistics`) | Envíos | Pedidos, direcciones, stock, compras y transporte. No ve cobros, costes, gastos ni presupuestos. |
| Comercial (`sales`) | Ventas y colaboraciones | Pedidos, clientes, presupuestos y colaboraciones. |
| Finanzas (`finance`) | Contabilidad | Cobros, devoluciones, gastos, rentabilidad y auditoría. Solo lectura de pedidos. |
| Cliente (`customer`) | Quien se registra en la web | Solo sus propios pedidos. No entra al CRM. |

La propietaria puede ajustar estos permisos desde **Equipo y permisos**.

## Reparto automático

El reparto es el mismo en la web y en la base de datos, y se cambia en **Ajustes → Reparto automático**:

- **De España a Venezuela:** si pide una mujer, va a Dayana Quintero; si pide un hombre, va a José Andrés Gómez.
- **De Venezuela a España:** todo va a Carlos Quintero.

Cada persona recibe un aviso en el CRM cuando le llega algo.

## Qué llega desde la web cuando Supabase está conectado

Todo llega a la **Bandeja de la web** con una referencia, y el mensaje de WhatsApp incluye esa referencia:

- **Pedidos del carrito:** función `create_order`, sin necesidad de cuenta. Acepta packs y productos y calcula pesos. Si la conexión falla o tarda más de 12 segundos, el pedido sigue por WhatsApp con un número provisional, así nunca se pierde.
- **Presupuestos de bodas, eventos y empresas:** referencia `PR-…`.
- **Cestas personalizadas:** también son presupuestos `PR-…`.
- **Propuestas de colaboración:** referencia `CO-…`.
- **Contactos por WhatsApp y consultas de seguimiento:** referencia `WR-…`.
- **Seguimiento público:** pide el número de pedido y los 4 últimos dígitos del teléfono del destinatario. Solo devuelve el estado, el transportista y el número de seguimiento.

Las funciones públicas limitan el número de envíos para frenar abusos y tienen una trampa anti-bots.

## Comprobación después de instalar

1. Entra en el CRM con tu cuenta: verás todos los módulos.
2. Entra con la cuenta de un embajador: solo verá lo suyo.
3. Haz un pedido de prueba en la web y comprueba que aparece una sola vez en **Pedidos** y en la **Bandeja**, asignado a la persona correcta.
4. Cambia una tarifa de un transportista: los envíos ya asignados conservan su coste.
5. Revisa en **Auditoría** que los cambios quedan registrados.

## Pruebas automáticas (opcional, para técnicos)

Necesitas PostgreSQL 15 o superior en local:

```bash
psql -f tests/00_entorno_local.sql          # imita los roles y esquemas de Supabase
psql -f schema.sql -f 002_crm_completo.sql -f 003_catalogo_web.sql -f 004_supabase_activacion.sql -f 005_perfil_fotos.sql -f 006_carlos_quintero.sql -f 007_presupuestos_por_validar.sql -f 008_condiciones_firmadas.sql -f 009_contactos_y_venezuela.sql -f 010_nombre_en_ficha.sql -f 011_cesta_un_toque.sql
psql -f tests/test_crm.sql                  # debe terminar en «TOTAL 183/183»
```

No ejecutes las pruebas en el proyecto real: crean usuarios ficticios.
