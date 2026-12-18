# ROOMSEDITION® — Base de datos (Supabase)

Estos archivos **no cambian la web**. Preparan la base de datos para altas automáticas, chat y comisiones.

## Instalar (5 minutos)
1. En Supabase abre **SQL Editor → New query**.
2. Pega el contenido de `01_contact_guard.sql` y pulsa **Run**.
3. Nueva consulta: pega `02_schema.sql` y pulsa **Run**. Si da un error, copia el mensaje y me lo pasas.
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

## Detector de datos de contacto
- Fuente: `nexo/contact-guard.js`. El SQL se genera con `node supabase/tools/build-guard-sql.js`.
- Pruebas: `node --test supabase/tests/contact-guard.test.js`.
- Bloquea correos, teléfonos (también con letras o espacios), enlaces y apps de mensajería.
- No detecta nombres propios ni texto dentro de fotos: por eso se guardan los intentos (`re_blocked`) y tú puedes leer todos los chats.

## Seguridad
- La clave **anon/publishable** va en la web. La **service_role nunca** va en el código.
- Todas las tablas tienen RLS. Los huéspedes no ven los porcentajes; el propietario sí ve su comisión.
- Los usuarios deben ser informados de que los chats se pueden revisar (aviso en el chat y en las condiciones).
