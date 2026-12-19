# ROOMSEDITION® — Base de datos (Supabase)

Estos archivos **no cambian la web**. Preparan la base de datos para altas automáticas, chat y comisiones.

## Instalar (5 minutos)
> **¿Ya instalaste `install.sql` al principio?** Ejecuta solo `pendiente.sql`: lleva del 04 al 11 en un único archivo y al final muestra una fila con «listo» en cada parte.

1. En Supabase abre **SQL Editor → New query**.
2. Pega el contenido de `01_contact_guard.sql` y pulsa **Run**.
3. Nueva consulta: pega `02_schema.sql` y pulsa **Run**. Si da un error, copia el mensaje y me lo pasas.
3b. Nueva consulta: pega `03_listing_details.sql` y pulsa **Run** (datos de la habitación, dirección privada y avisos).
3c. Nueva consulta: pega `04_empresas.sql` y pulsa **Run** (empresas colaboradoras). Si ya instalaste `install.sql` antes, ejecuta solo este.
3d. Nueva consulta: pega `05_eventos.sql` y pulsa **Run** (espacios para eventos: tipo de espacio, tipos de evento, características y aforo).
3e. Nueva consulta: pega `06_avisos.sql` y pulsa **Run** (avisos en Mi cuenta y, si lo configuras, por correo).
3f. Nueva consulta: pega `07_colaboraciones_novedades.sql` y pulsa **Run** (formulario de colaboraciones para hoteles y hostales, y novedades en Mi cuenta). Después pon tu WhatsApp en Panel → Ajustes.
3g. Nueva consulta: pega `08_crm.sql` y pulsa **Run** (el CRM se guarda en tu cuenta de administrador y solo tú puedes abrirlo).
3h. Nueva consulta: pega `09_captacion.sql` y pulsa **Run** (incluye el 08; contactos automáticos en el CRM, página para propietarios y «Recomienda y gana»).
3i. Nueva consulta: pega `10_seguridad.sql` y pulsa **Run** (nadie puede listar las fotos, ver quién es el propietario de un anuncio ni llamar a funciones internas sin cuenta).
3j. Nueva consulta: pega `11_eventos_cobro.sql` y pulsa **Run** (las solicitudes de eventos te llegan primero a ti; tu cobro de cada evento es privado. El 50 % queda solo para habitaciones).
4. Inicia sesión una vez en la web con tu correo y ejecuta (cambia el correo):
   ```sql
   update re_profiles set role = 'admin'
    where id = (select id from auth.users where email = 'TU_CORREO@EJEMPLO.COM');
   ```
5. Pega tus enlaces de Revolut (solo en Supabase, no en el código):
   ```sql
   update re_settings set value = 'https://checkout.revolut.com/pay/…' where key = 'payment_link';      -- comisión
   update re_settings set value = 'https://checkout.revolut.com/pay/…' where key = 'pro_payment_link';  -- Pro 20 €
   ```

## Reglas del negocio (ajustables en `re_settings`)
| Ajuste | Valor | Qué hace |
|---|---|---|
| `commission_first_pct` | 50 | % del primer alquiler de cada anuncio |
| `commission_next_pct` | 0 | % a partir del segundo alquiler (decídelo tú) |
| `free_visible_requests` | 3 | solicitudes que ve un propietario sin Pro |
| `free_contacts` | 1 | huéspedes con los que puede hablar sin Pro |
| `pro_contacts` | 10 | huéspedes con Pro |
| `pro_price_cents` | 2000 | precio Pro por anuncio (20 €) |

## Flujo
1. El propietario publica → `pending` → tú apruebas (`re_admin_set_listing_status`).
2. El huésped solicita (`re_create_request`): el importe lo calcula el servidor.
3. El propietario acepta (`re_respond_request`) → se abre el chat. Sin Pro: 1 contacto.
4. El propietario confirma el alquiler (`re_confirm_rental`) → nace la comisión y ve el enlace de pago.
5. Tú marcas el pago como recibido (`re_admin_mark_commission_paid`).
6. Pro: el propietario lo pide (`re_request_pro`), paga 20 € por tu enlace, y tú lo activas (`re_admin_activate_pro`).

## Empresas colaboradoras (`04_empresas.sql`)
| Ajuste | Valor | Qué hace |
|---|---|---|
| `agency_fee_share_pct` | 25 | % de los honorarios de la empresa en cada operación (se fija en cada empresa al darse de alta; el admin puede cambiarlo por empresa) |
| `agency_min_fee_pct` | 0 | honorarios mínimos computados, en % del alquiler. Evita declarar 1 €. 0 = sin mínimo |
| `agency_vat_pct` | 21 | IVA sumado a tu parte |
| `agency_pay_days` | 7 | días para pagar. Con un pago vencido la empresa no puede confirmar más alquileres |
| `agency_payment_link` | vacío | enlace de pago para empresas (si está vacío, `payment_link`) |
| `agency_bank_details` | vacío | IBAN y titular para transferencia |

Flujo: alta en `nexo/empresas.html` (`re_agency_apply`) → apruebas en el panel (`re_admin_set_agency_status`) → publica →
acepta solicitudes sin límites → confirma declarando sus honorarios (`re_agency_confirm_rental`) → nace tu parte + IVA con fecha límite →
marca pagado → tú lo marcas cobrado y anotas el nº de factura (`re_admin_set_invoice`). Si una revisión muestra honorarios mayores,
`re_admin_adjust_commission` recalcula. Suspender pausa todos sus anuncios.

## Avisos por correo (opcional, `functions/avisos`)
Los avisos aparecen siempre en Mi cuenta → Avisos. Para recibirlos también por correo:
1. Crea una cuenta en https://resend.com **con tu correo de administrador** y crea una API Key.
2. Supabase → **Edge Functions → Deploy a new function → Via Editor**. Nombre: `avisos`. Pega `functions/avisos/index.ts` y despliega.
3. En la función → **Secrets**: `WEBHOOK_SECRET` (un texto largo inventado) y `RESEND_API_KEY`.
4. Supabase → **Database → Webhooks → Create**: tabla `re_notifications`, evento **Insert**, tipo **Supabase Edge Functions**, función `avisos`,
   método POST, añade la cabecera `x-webhook-secret` con el mismo texto del paso 3 (y la cabecera de autorización que ofrece el panel).
5. Sin dominio propio solo te llegan **a ti** los avisos de administrador (anuncios nuevos, empresas, pagos avisados, denuncias).
   Para que lleguen a todos los usuarios: verifica un dominio en Resend y añade el secreto `MAIL_FROM` = `ROOMSEDITION <avisos@tudominio.com>`.

## Detector de datos de contacto
- Fuente: `nexo/contact-guard.js`. El SQL se genera con `node supabase/tools/build-guard-sql.js`.
- Pruebas: `node --test supabase/tests/contact-guard.test.js`.
- Bloquea correos, teléfonos (también con letras o espacios), enlaces y apps de mensajería.
- No detecta nombres propios ni texto dentro de fotos: por eso se guardan los intentos (`re_blocked`) y tú puedes leer todos los chats.

## Seguridad
- La clave **anon/publishable** va en la web. La **service_role nunca** va en el código.
- Todas las tablas tienen RLS. Los huéspedes no ven los porcentajes; el propietario sí ve su comisión.
- Los usuarios deben ser informados de que los chats se pueden revisar (aviso en el chat y en las condiciones).

## Páginas (en `nexo/`)
- `ficha.html?id=…` — ficha de habitación con galería, tour 3D, servicios, piso, condiciones y solicitud. Los espacios para eventos mantienen su estilo.
- `publicar.html` — formulario de publicación en 8 pasos (sin enlazar desde la web hasta conectar Supabase).
- `tour360.js` / `tour360.css` — visor de recorrido 3D (WebGL, sin librerías). Acepta fotos 360° de proporción 2:1.
- `contact-guard.js` — bloqueo de datos de contacto, compartido con la base de datos.
