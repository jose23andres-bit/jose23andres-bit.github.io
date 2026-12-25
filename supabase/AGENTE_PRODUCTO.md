# Motor de producto y plan Partner de ROOMSEDITION

Este módulo descubre webs de espacios independientes y las guarda como **candidatos internos**. No copia anuncios o fotografías, no contacta automáticamente y no publica nada sin autorización.

## Qué queda automatizado

1. GitHub ejecuta `catalog-agent` los lunes y jueves.
2. La función consulta las búsquedas activas configuradas en el Panel.
3. Brave Search devuelve webs candidatas.
4. El agente bloquea portales inmobiliarios, redes sociales y agregadores conocidos.
5. Guarda URL sin parámetros, dominio, título, resumen público, ciudad y consulta de origen. Los patrones reconocibles de correo y teléfono se sustituyen por `[dato omitido]`.
6. El administrador revisa cada candidato en Panel → Motor de producto.
7. Para marcarlo como autorizado hay que confirmar el permiso y anotar dónde se conserva la prueba.
8. Los candidatos nuevos que no vuelven a aparecer caducan a los 180 días; los descartados se eliminan a los 30 días.

La autorización para consultar una web no concede por sí sola derechos sobre fotografías o textos de terceros. La publicación requiere que el titular confirme los datos y sus derechos de uso.

## Activación

### 1. Base de datos

Ejecuta `12_growth_engine.sql` después de los archivos 01 a 11. Estos archivos previos están actualmente en la rama/PR de Supabase del proyecto; el SQL 12 no funciona de forma aislada. Comprueba que la última consulta devuelve `listo` en las cuatro columnas.

### 2. Agente de catálogo

Despliega `functions/catalog-agent/index.ts` con el nombre `catalog-agent`. `supabase/config.toml` desactiva la verificación JWT únicamente para esta función porque usa su propio secreto constante.

Configura en Supabase, nunca en GitHub ni en el código:

- `CATALOG_AGENT_SECRET`: texto aleatorio largo.
- `BRAVE_SEARCH_API_KEY`: clave de Brave Search API.

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los proporciona Supabase a la función.

La API de Brave usa el endpoint oficial de búsqueda web y la cabecera `X-Subscription-Token`: [documentación oficial](https://api.search.brave.com/app/documentation/web-search/get-started).

### 3. Tarea programada

Añade estos secretos en GitHub Actions:

- `ROOMSEDITION_AGENT_URL`: URL completa de la función `catalog-agent`.
- `ROOMSEDITION_AGENT_SECRET`: el mismo valor de `CATALOG_AGENT_SECRET`.

El workflow `.github/workflows/roomsedition-catalog-agent.yml` muestra una advertencia y se salta la ejecución si faltan. Usa un grupo de concurrencia para que no haya dos ejecuciones simultáneas. También puede iniciarse manualmente desde GitHub Actions.

## Suscripción automática Partner con Stripe

La contratación no usa un enlace genérico. Solo el propietario autenticado de un anuncio de evento aprobado puede crear una sesión. Stripe confirma altas, renovaciones, impagos y cancelaciones por webhook; cada evento se registra una sola vez.

### 1. Configuración en Stripe

1. Crea un producto recurrente mensual en euros.
2. Configura Stripe Tax, los registros fiscales y el tratamiento inclusivo/exclusivo del precio. Checkout solicita dirección de facturación y NIF/CIF cuando corresponda.
3. Activa y configura Stripe Customer Portal para que el propietario pueda cambiar el método de pago o cancelar desde Mi cuenta.
4. Conserva el `Price ID` (`price_...`). El importe debe coincidir con `event_partner_price_cents`.
5. Registra como webhook la URL pública de `partner-webhook`.
6. Suscribe al menos estos eventos:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`

Stripe recomienda crear la Checkout Session en el servidor y confirmar el estado mediante webhooks: [suscripciones con Checkout](https://docs.stripe.com/payments/checkout/build-subscriptions) y [webhooks](https://docs.stripe.com/webhooks).

### 2. Edge Functions

Despliega:

- `partner-checkout` con verificación JWT activada.
- `partner-portal` con verificación JWT activada.
- `partner-webhook` con JWT desactivado; verifica criptográficamente `Stripe-Signature` y rechaza firmas de más de cinco minutos.

Configura estos secretos en Supabase:

- `STRIPE_SECRET_KEY`
- `STRIPE_EVENT_PARTNER_PRICE_ID`
- `STRIPE_WEBHOOK_SECRET`
- `SITE_URL` (opcional; por defecto apunta a la web actual)

### 3. Bloqueo comercial de seguridad

En Panel → Ajustes:

- `event_partner_price_cents`: importe mensual mostrado, en céntimos. Debe coincidir exactamente con Stripe.
- `commercial_ready`: debe permanecer en `false` hasta que un profesional complete y revise razón social, NIF, domicilio, correo, fiscalidad, precio total, renovación, cancelación y privacidad.

Con `commercial_ready=false`, la página recoge interesados, pero Mi cuenta no permite iniciar pagos. Solo después de la revisión legal se cambia a `true`.

## Límites deliberados

- No se consultan Idealista, Fotocasa, Airbnb, Booking ni otros portales bloqueados.
- No se buscan ni extraen contactos. Los correos o teléfonos reconocibles que aparezcan accidentalmente en un resultado se ocultan.
- No se envían correos, WhatsApp ni formularios automáticos.
- Un resultado de búsqueda nunca se convierte directamente en anuncio.
- No se promete un número de solicitudes, reservas o ingresos.
- Las fuentes autorizadas conservan tipo, fecha, administrador verificador y referencia de la prueba.

La LSSI limita las comunicaciones comerciales electrónicas no solicitadas; consulta el [texto consolidado oficial](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758), especialmente el artículo 21.

## Costes externos

Los créditos usados para desarrollar el código no cubren la operación. Brave Search, Stripe, Supabase, el correo y el almacenamiento pueden tener costes propios. Configura límites de gasto y revisa las ejecuciones en Panel → Motor de producto.

> Documentación de proveedores y contenido jurídico resumidos y reformulados. Deben revisarse antes de la apertura comercial.
