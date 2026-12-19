# Base de datos y CRM · Volver a Ti · Orígenes

El CRM (`/volver-a-ti-origenes/crm/`) guarda todo en **Supabase** (PostgreSQL + Auth + Storage). La seguridad la aplica la base de datos con RLS: cada rol solo ve y cambia lo que le corresponde, aunque alguien manipule la página.

Mientras Supabase no esté conectado, el CRM ofrece una **demostración** con datos de ejemplo que no se guardan en ningún sitio.

## Qué hay en esta carpeta

| Archivo | Qué hace |
|---|---|
| `schema.sql` | Esquema base (v1): perfiles, clientes, catálogo, pedidos, transportistas, proveedores, presupuestos, colaboraciones, cobros, gastos, stock, tareas y auditoría. |
| `002_crm_completo.sql` | El CRM completo: roles y permisos por módulo, equipo y reparto automático, auditoría inmutable, inventario con reservas, compras, tarifas con histórico, comparador de transporte, incidencias, documentos privados, avisos, plantillas, bandeja de la web y RGPD. Se puede ejecutar varias veces. |
| `003_catalogo_web.sql` | El catálogo que ya muestra la web: 10 colecciones, 6 categorías, 35 productos, 20 packs con su composición y 5 transportistas. **Sin precios ni costes.** Los pesos quedan como «estimado». |
| `tests/` | 103 pruebas automáticas de la base de datos (permisos por rol, reparto, stock, tarifas, RGPD…). |

## Puesta en marcha (unos 15 minutos)

1. **Crea el proyecto** en [supabase.com](https://supabase.com). Elige una región de la UE y guarda la contraseña de la base de datos en un gestor de contraseñas.
2. **Ejecuta los scripts** en *SQL Editor → New query*, en este orden. Pega cada archivo entero y pulsa *Run*:
   1. `schema.sql`
   2. `002_crm_completo.sql`
   3. `003_catalogo_web.sql`
3. **Crea tu usuario**: *Authentication → Users → Add user* con tu correo real y una contraseña larga.
4. **Hazte propietaria del CRM** en *SQL Editor*, cambiando el correo:
   ```sql
   update public.profiles set role = 'owner', is_admin = true, full_name = 'Dayana Quintero' where email = 'TU_CORREO';
   update public.team_members set profile_id = (select id from public.profiles where email = 'TU_CORREO') where id = 'dayana';
   ```
5. **Conecta la web y el CRM**: en *Project Settings → API* copia la *Project URL* y la clave **anon / publishable** en `config.js`:
   ```js
   SUPABASE_URL: "https://xxxx.supabase.co",
   SUPABASE_ANON_KEY: "eyJ...",
   ```
   La clave *anon* es pública por diseño. **Nunca** pegues la clave *service_role* en ningún archivo de la web.
6. **Da acceso al equipo**: crea en *Authentication → Users* las cuentas de José Andrés y Miguel. Después, en el CRM, ve a **Equipo y permisos → Dar acceso** y asígnales el rol «Embajador/a». En «Editar», vincula cada persona del equipo con su usuario y escribe su WhatsApp de pedidos.
7. **Recomendado**:
   - Activa la verificación en dos pasos (*Authentication → Providers / MFA*) para las cuentas del equipo.
   - Activa las copias automáticas del proyecto.
   - En *Authentication → URL Configuration*, pon como *Site URL* la dirección de la web.

## Roles

| Rol | Para quién | Qué ve |
|---|---|---|
| Propietaria/o (`owner`) | Dayana Quintero (CEO) | Todo. Es la única que cambia permisos y crea otros propietarios. |
| Administración (`admin`) | Gestión de confianza | Todo salvo crear propietarios y cambiar la matriz de permisos. |
| Embajador/a (`ambassador`) | José Andrés Gómez y Miguel Quintero | Solo los pedidos, clientes, presupuestos, colaboraciones, cobros e incidencias que tienen asignados. Puede consultar el catálogo, el stock y el comparador. |
| Operaciones (`operations`) | Preparación y gestión diaria | Pedidos, clientes, catálogo, stock, compras, logística y presupuestos. No ve gastos ni informes de rentabilidad. |
| Logística (`logistics`) | Envíos | Pedidos, direcciones, stock, compras y transporte. No ve cobros, costes, gastos ni presupuestos. |
| Comercial (`sales`) | Ventas y colaboraciones | Pedidos, clientes, presupuestos y colaboraciones. |
| Finanzas (`finance`) | Contabilidad | Cobros, devoluciones, gastos, rentabilidad y auditoría. Solo lectura de pedidos. |
| Cliente (`customer`) | Quien se registra en la web | Solo sus propios pedidos. No entra al CRM. |

La propietaria puede ajustar estos permisos desde **Equipo y permisos**.

## Reparto automático

El reparto es el mismo en la web y en la base de datos, y se cambia en **Ajustes → Reparto automático**:

- **De España a Venezuela:** si pide una mujer, va a Dayana Quintero; si pide un hombre, va a José Andrés Gómez.
- **De Venezuela a España:** todo va a Miguel Quintero.

Cada persona recibe un aviso en el CRM cuando le llega algo.

## Qué llega desde la web cuando Supabase está conectado

Todo llega a la **Bandeja de la web** con una referencia, y el mensaje de WhatsApp incluye esa referencia:

- **Pedidos del carrito:** función `create_order`. Acepta packs y productos y calcula pesos.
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
psql -f schema.sql -f 002_crm_completo.sql -f 003_catalogo_web.sql
psql -f tests/test_crm.sql                  # debe terminar en «TOTAL 103/103»
```

No ejecutes las pruebas en el proyecto real: crean usuarios ficticios.
