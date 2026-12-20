-- VOLVER A TI · ORÍGENES — 009 · Correo opcional, todos los contactos en Clientes, catálogo de Venezuela y fotos.
-- Se ejecuta después de 008_condiciones_firmadas.sql. Se puede ejecutar varias veces. Sin DELETE/DROP/TRUNCATE.
-- · El correo deja de ser obligatorio en el carrito y en la cesta personalizada (si se escribe, se comprueba).
--   Las condiciones aceptadas (008) siguen siendo obligatorias.
-- · Quien hace un pedido, una cesta o pide un presupuesto queda guardado en Clientes si deja correo o teléfono
--   (sin duplicar: se busca por correo o por teléfono). Las cuentas nuevas de la web también quedan en Clientes.
--   El permiso para recibir promociones solo se marca si la persona lo acepta en su casilla (no viene marcada).
-- · El carrito guarda el teléfono de quien compra (client_phone).
-- · Los packs llevan «market»: 'es' (para quien vive en España: el catálogo de siempre), 've' (para quien vive en
--   Venezuela) o 'ambos'. Carlos y Dayana publican desde el CRM los de Venezuela.
-- · Bucket público «vt-catalogo» para las fotos de los packs: sube quien puede editar el catálogo.

-- 1. Permiso de promociones con fecha.
alter table public.customers add column if not exists marketing_consent_at timestamptz;

-- 2. Ficha de cliente para cada contacto de la web (función interna: no la puede llamar nadie desde fuera).
create or replace function public.vt_web_contact(p_name text, p_email text, p_phone text, p_sex text, p_dir text, p_marketing boolean, p_source text, p_market text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid; v_email text := nullif(lower(btrim(coalesce(p_email,''))), ''); v_phone text := nullif(left(btrim(coalesce(p_phone,'')), 30), '');
  v_digits text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g'); v_sex text := case when p_sex in ('f','m') then p_sex end;
  v_country text := case lower(coalesce(p_market,'')) when 've' then 'VE' when 'es' then 'ES' else case when p_dir = 've-es' then 'VE' else 'ES' end end;
  v_mkt boolean := coalesce(p_marketing, false);
begin
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then v_email := null; end if;
  if length(v_digits) < 6 then v_digits := ''; v_phone := null; end if;
  if v_email is null and v_digits = '' then return null; end if;  -- sin correo ni teléfono no hay a quién escribir
  select id into v_id from public.customers
   where deleted_at is null
     and ((v_email is not null and lower(email) = v_email) or (v_digits <> '' and regexp_replace(coalesce(phone,''), '\D', '', 'g') = v_digits))
   order by created_at limit 1;
  if v_id is null then
    insert into public.customers(full_name, email, phone, sex, country_code, source, privacy_consent_at, consent_source,
                                 marketing_consent, marketing_consent_at, assigned_member)
    values (coalesce(nullif(left(btrim(coalesce(p_name,'')), 120), ''), 'Cliente de la web'), v_email, v_phone, v_sex, v_country, 'web', now(),
            left(coalesce(p_source,'web'), 60), v_mkt, case when v_mkt then now() end, public.vt_route(p_dir, v_sex))
    returning id into v_id;
  else
    update public.customers set full_name = case when full_name = 'Cliente de la web' and length(btrim(coalesce(p_name,''))) >= 2 then left(btrim(p_name), 120) else full_name end,
           email = coalesce(email, v_email), phone = coalesce(phone, v_phone), sex = coalesce(sex, v_sex),
           country_code = coalesce(country_code, v_country), marketing_consent = marketing_consent or v_mkt,
           marketing_consent_at = case when v_mkt and not marketing_consent then now() else marketing_consent_at end
     where id = v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.vt_web_contact(text, text, text, text, text, boolean, text, text) from public, anon, authenticated;

-- 3. Pedido del carrito: como en 008, con el correo opcional, el teléfono de quien compra y la ficha de cliente.
create or replace function public.create_order(p_items jsonb, p_recipient jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_dir text; v_sex text; v_buyer text; v_name text; v_phone text; v_addr text; v_customer uuid;
  v_order public.orders%rowtype; v_item jsonb; v_lot public.lots%rowtype; v_prod public.products%rowtype; v_qty integer;
  v_net numeric := 0; v_gross numeric := 0; v_sub numeric := 0; v_count integer := 0; v_priced boolean := true; v_code text;
  v_email text; v_terms text; v_cphone text; v_mkt boolean;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'PEDIDO_NO_VALIDO: el pedido no contiene productos válidos.';
  end if;
  if p_recipient is null or jsonb_typeof(p_recipient) <> 'object' or length(p_recipient::text) > 4000 then raise exception 'DATOS_NO_VALIDOS'; end if;
  v_name := left(btrim(coalesce(p_recipient->>'name','')), 120);
  v_phone := left(btrim(coalesce(p_recipient->>'phone','')), 30);
  v_addr := left(btrim(coalesce(p_recipient->>'address','')), 300);
  if length(v_name) < 2 or length(regexp_replace(v_phone,'\D','','g')) < 6 or length(v_addr) < 8 then
    raise exception 'DATOS_DESTINATARIO: faltan el nombre, el teléfono o la dirección del destinatario.';
  end if;
  v_dir := case p_recipient->>'dir' when 've-es' then 've-es' when 'domestic' then 'domestic' else 'es-ve' end;
  v_sex := case p_recipient->>'sex' when 'f' then 'f' when 'm' then 'm' else null end;
  v_buyer := nullif(left(btrim(coalesce(p_recipient->>'buyer','')), 120), '');
  -- 008: correo para la copia del pedido y condiciones aceptadas (firma)
  v_email := nullif(left(lower(btrim(coalesce(p_recipient->>'email',''))), 160), '');
  if v_email is null and v_user is not null then select lower(email) into v_email from auth.users where id = v_user; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'CORREO_NO_VALIDO: el correo electrónico no es válido. Corrígelo o déjalo en blanco.';
  end if;
  v_cphone := nullif(left(btrim(coalesce(p_recipient->>'buyer_phone','')), 30), '');
  v_mkt := coalesce(p_recipient->>'marketing','') in ('true','1');
  v_terms := nullif(left(btrim(coalesce(p_recipient->>'terms_version','')), 40), '');
  if v_terms is null or coalesce(p_recipient->>'terms_accepted','') not in ('true','1') then
    raise exception 'CONDICIONES_NO_ACEPTADAS: para enviar el pedido tienes que aceptar las condiciones del pedido y del envío.';
  end if;
  perform public.vt_throttle('create_order', 30, interval '10 minutes');
  if v_user is not null then
    perform public.vt_throttle('create_order:' || v_user, 5, interval '10 minutes');
    select id into v_customer from public.customers where auth_user_id = v_user;
    if v_customer is null then
      insert into public.customers(full_name, email, auth_user_id, source, sex, privacy_consent_at, consent_source)
      values (coalesce(v_buyer, v_name), (select email from auth.users where id = v_user), v_user, 'web', v_sex, now(), 'checkout web')
      returning id into v_customer;
    end if;
    update public.customers set phone = coalesce(phone, v_cphone),
           marketing_consent = marketing_consent or v_mkt,
           marketing_consent_at = case when v_mkt and not marketing_consent then now() else marketing_consent_at end
     where id = v_customer;
  else
    -- 009: quien compra sin cuenta también queda en Clientes (si deja correo o teléfono)
    v_customer := public.vt_web_contact(v_buyer, v_email, v_cphone, v_sex, v_dir, v_mkt, 'pedido web', p_recipient->>'market');
  end if;
  insert into public.orders(user_id, customer_id, source, channel, direction, client_name, client_sex, client_email, client_phone, recipient_name, recipient_phone, recipient_document,
                            country, state, city, address, reference, customer_message, privacy_accepted_at, status, payment_status,
                            terms_version, terms_accepted_at, terms_signature)
  values (v_user, v_customer, 'web', 'web', v_dir, v_buyer, v_sex, v_email, v_cphone, v_name, v_phone, nullif(left(btrim(coalesce(p_recipient->>'cedula','')),30),''),
          case when v_dir = 've-es' then 'España' else 'Venezuela' end, left(p_recipient->>'state',80), left(p_recipient->>'city',80), v_addr,
          left(p_recipient->>'reference',200), left(p_recipient->>'message',300), now(), 'recibido', 'pending',
          v_terms, now(), coalesce(v_buyer, v_name))
  returning * into v_order;
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(100, coalesce((v_item->>'qty')::integer, 1)));
    v_code := left(btrim(coalesce(v_item->>'code','')), 40);
    select * into v_lot from public.lots where code = v_code and status = 'published';
    if found then
      insert into public.order_items(order_id, lot_id, code, lot_name, qty, unit_price, unit_net_weight_g, unit_packed_weight_g)
      values (v_order.id, v_lot.id, v_lot.code, v_lot.name, v_qty, coalesce(v_lot.sale_price,0), v_lot.target_net_weight_g, v_lot.packed_weight_g);
      v_net := v_net + v_lot.target_net_weight_g * v_qty / 1000.0; v_gross := v_gross + v_lot.packed_weight_g * v_qty / 1000.0;
      if v_lot.sale_price is null or not v_lot.price_confirmed then v_priced := false; end if;
      v_sub := v_sub + coalesce(v_lot.sale_price,0) * v_qty;
    else
      select * into v_prod from public.products where code = v_code and active;
      if not found then raise exception 'NO_DISPONIBLE: % ya no está disponible.', v_code; end if;
      insert into public.order_items(order_id, product_id, code, lot_name, qty, unit_price, unit_net_weight_g, unit_packed_weight_g)
      values (v_order.id, v_prod.id, v_prod.code, v_prod.name, v_qty, coalesce(v_prod.sale_price,0), v_prod.net_weight_g, v_prod.net_weight_g + v_prod.packaging_weight_g);
      v_net := v_net + v_prod.net_weight_g * v_qty / 1000.0; v_gross := v_gross + (v_prod.net_weight_g + v_prod.packaging_weight_g) * v_qty / 1000.0;
      if v_prod.sale_price is null then v_priced := false; end if;
      v_sub := v_sub + coalesce(v_prod.sale_price,0) * v_qty;
    end if;
    v_count := v_count + 1;
  end loop;
  update public.orders set kg_net = round(v_net,3), kg_gross = round(v_gross,3), subtotal = v_sub, total = v_sub, price_confirmed = v_priced,
         items_text = (select string_agg(qty || '× ' || lot_name, ', ') from public.order_items where order_id = v_order.id)
  where id = v_order.id returning * into v_order;
  if v_customer is not null then
    insert into public.customer_addresses(customer_id, label, recipient_name, phone, country, state, city, address_line, reference, document_id)
    select v_customer, 'Último envío', v_name, v_phone, v_order.country, v_order.state, v_order.city, v_addr, v_order.reference, v_order.recipient_document
    where not exists (select 1 from public.customer_addresses a where a.customer_id = v_customer and a.address_line = v_addr and coalesce(a.phone,'') = v_phone);
  end if;
  insert into public.web_requests(reference, kind, name, phone, email, direction, client_sex, assigned_member, payload, related_table, related_id, status)
  values (v_order.number, 'pedido', v_buyer, v_cphone, v_email, v_dir, v_sex, v_order.assigned_member, jsonb_build_object('items', p_items) || case when p_recipient->>'market' in ('es','ve') then jsonb_build_object('market', p_recipient->>'market') else '{}'::jsonb end, 'orders', v_order.id, 'en_curso');
  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', case when v_priced then v_order.total end,
                            'currency', v_order.currency, 'status', v_order.status, 'items_count', v_count,
                            'assigned_member', v_order.assigned_member, 'terms_accepted_at', v_order.terms_accepted_at,
                            'member_name', (select full_name from public.team_members where id = v_order.assigned_member));
end $$;

-- 4. Entrada desde la web: como en 008, con el correo opcional en la cesta y la ficha de cliente.
create or replace function public.vt_web_request(p_kind text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := lower(coalesce(p_kind,'')); v_ref text; v_dir text; v_sex text; v_member text; v_name text; v_phone text; v_email text;
  v_id uuid; v_table text; v_type text; v_tipo text; v_terms text; v_at timestamptz; v_cust uuid; v_mkt boolean;
begin
  if v_kind not in ('presupuesto','cesta','colaboracion','contacto','seguimiento') then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 6000 then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  if coalesce(p_data->>'website','') <> '' then return jsonb_build_object('reference', 'WR-' || to_char(now(),'YYYY') || '-0000'); end if;  -- trampa anti-bots
  perform public.vt_throttle('web_request', 80, interval '10 minutes');
  v_name := left(btrim(coalesce(p_data->>'name','')), 120);
  if length(v_name) < 2 then raise exception 'FALTA_NOMBRE: indica tu nombre.'; end if;
  v_phone := nullif(left(btrim(coalesce(p_data->>'phone','')), 30), '');
  v_email := nullif(left(lower(btrim(coalesce(p_data->>'email',''))), 160), '');
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then v_email := null; end if;
  v_dir := case p_data->>'dir' when 've-es' then 've-es' else 'es-ve' end;
  if v_kind in ('presupuesto','colaboracion') and coalesce(p_data->>'country', p_data->>'pais','') = 'Venezuela' then v_dir := 've-es'; end if;
  v_sex := case p_data->>'sex' when 'f' then 'f' when 'm' then 'm' else null end;
  v_member := public.vt_route(v_dir, v_sex);
  -- 008/009: la cesta personalizada exige las condiciones aceptadas (firma); el correo es opcional
  if v_kind = 'cesta' then
    v_terms := nullif(left(btrim(coalesce(p_data->>'terms_version','')), 40), '');
    if v_terms is null or coalesce(p_data->>'terms_accepted','') not in ('true','1') then
      raise exception 'CONDICIONES_NO_ACEPTADAS: para enviar tu cesta tienes que aceptar las condiciones del pedido y del envío.';
    end if;
    v_at := now();
  end if;
  -- 009: quien escribe desde la web queda en Clientes si deja correo o teléfono
  v_mkt := coalesce(p_data->>'marketing','') in ('true','1');
  if v_kind in ('presupuesto','cesta','contacto') then
    v_cust := public.vt_web_contact(v_name, v_email, v_phone, v_sex, v_dir, v_mkt, v_kind || ' web', p_data->>'market');
  end if;
  if v_kind in ('presupuesto','cesta') then
    v_tipo := lower(coalesce(p_data->>'tipo',''));
    v_type := case when v_kind = 'cesta' then 'custom_basket' when v_tipo like 'boda%' then 'wedding' when v_tipo like 'evento%' then 'event'
                   when v_tipo like 'empresa%' then 'corporate' else 'other' end;
    insert into public.quotes(request_type, title, contact_name, contact_phone, contact_email, client_sex, direction, event_date_text, delivery_country, delivery_city,
                              quantity, budget_text, notes, source, assigned_member, status, payload, terms_version, terms_accepted_at, terms_signature, customer_id)
    values (v_type, left(coalesce(p_data->>'tipo', case when v_kind = 'cesta' then 'Cesta personalizada' else 'Presupuesto' end),80), v_name, v_phone, v_email, v_sex, v_dir,
            left(p_data->>'fecha',80), left(coalesce(p_data->>'pais', p_data->>'country', case when v_dir = 've-es' then 'Venezuela' else 'España' end),60), left(p_data->>'lugar',120),
            greatest(1, least(100000, coalesce(nullif(regexp_replace(coalesce(p_data->>'num',''),'\D','','g'),'')::integer, 1))),
            left(p_data->>'ppto',80), left(coalesce(p_data->>'det', p_data->>'detalle',''),2000), 'web', v_member, 'por_validar', p_data - 'website', v_terms, v_at, case when v_terms is not null then v_name end, v_cust)
    returning id, quote_number into v_id, v_ref; v_table := 'quotes';
  elsif v_kind = 'colaboracion' then
    if length(btrim(coalesce(p_data->>'company',''))) < 2 then raise exception 'FALTA_EMPRESA: indica la empresa o marca.'; end if;
    insert into public.collaboration_leads(company_name, contact_name, contact_sex, phone, email, products, target_collection, country, collaboration_type, offered_terms, status, source, assigned_member, payload)
    values (left(btrim(p_data->>'company'),120), v_name, v_sex, v_phone, v_email, left(p_data->>'products',1000), left(p_data->>'cesta',80),
            left(coalesce(p_data->>'pais', p_data->>'country'),60), left(p_data->>'tipo',80), left(p_data->>'cond',1000), 'new', 'web', v_member, p_data - 'website')
    returning id, reference into v_id, v_ref; v_table := 'collaboration_leads';
  else
    v_ref := public.vt_next_number('WR');
  end if;
  insert into public.web_requests(reference, kind, name, phone, email, direction, client_sex, assigned_member, payload, related_table, related_id)
  values (v_ref, v_kind, v_name, v_phone, v_email, v_dir, v_sex, v_member, p_data - 'website', v_table, v_id);
  if v_id is null then
    perform public.vt_notify_member(v_member, 'web', 'Nueva solicitud ' || v_ref, v_kind || ' · ' || v_name, '#/bandeja');
  elsif v_table = 'quotes' then
    perform public.vt_notify_member(v_member, 'web', 'Presupuesto por validar ' || v_ref, v_kind || ' · ' || v_name || ' · comprueba que es auténtico', '#/presupuestos/' || v_id);
  else
    perform public.vt_notify_member(v_member, 'web', 'Nueva solicitud ' || v_ref, v_kind || ' · ' || v_name, '#/colaboraciones/' || v_id);
  end if;
  return jsonb_build_object('reference', v_ref, 'assigned_member', v_member, 'member_name', (select full_name from public.team_members where id = v_member), 'terms_accepted_at', v_at);
end $$;

-- 5. Packs para quien vive en España, en Venezuela o en los dos.
alter table public.lots add column if not exists market text not null default 'es';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'lots_market_check' and conrelid = 'public.lots'::regclass) then
    alter table public.lots add constraint lots_market_check check (market in ('es','ve','ambos'));
  end if;
end $$;
create index if not exists lots_market_idx on public.lots(market, status);

-- 6. Cuentas nuevas de la web: además del perfil, una ficha en Clientes (si algo falla, la cuenta se crea igual).
create or replace function public.handle_new_vt_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_mkt boolean := coalesce(new.raw_user_meta_data->>'marketing','') in ('true','1');
  v_email text := nullif(lower(btrim(coalesce(new.email,''))), '');
begin
  insert into public.profiles(id,email,full_name,phone,role,is_admin)
  values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',''),new.raw_user_meta_data->>'phone','customer',false)
  on conflict(id) do nothing;
  begin
    if not exists (select 1 from public.customers where auth_user_id = new.id)
       and not exists (select 1 from public.customers where v_email is not null and lower(email) = v_email and deleted_at is null) then
      insert into public.customers(full_name, email, phone, auth_user_id, source, privacy_consent_at, consent_source, marketing_consent, marketing_consent_at)
      values (coalesce(nullif(left(btrim(coalesce(new.raw_user_meta_data->>'full_name','')), 120), ''), 'Cliente de la web'), v_email,
              nullif(left(btrim(coalesce(new.raw_user_meta_data->>'phone','')), 30), ''), new.id, 'web', now(), 'cuenta web', v_mkt, case when v_mkt then now() end);
    end if;
  exception when others then
    raise warning 'vt: no se pudo crear la ficha de cliente de la cuenta %: %', new.id, sqlerrm;
  end;
  return new;
end $$;
revoke execute on function public.handle_new_vt_user() from public, anon, authenticated;

-- Las cuentas de clientes que ya existían (sin ficha) también pasan a Clientes.
insert into public.customers(full_name, email, phone, auth_user_id, source, privacy_consent_at, consent_source)
select coalesce(nullif(btrim(p.full_name), ''), 'Cliente de la web'), lower(p.email), nullif(btrim(coalesce(p.phone,'')), ''), p.id, 'web', p.created_at, 'cuenta web'
  from public.profiles p
 where coalesce(p.role, 'customer') = 'customer' and not coalesce(p.is_admin, false)
   and not exists (select 1 from public.customers c where c.auth_user_id = p.id)
   and not exists (select 1 from public.customers c where p.email is not null and lower(c.email) = lower(p.email) and c.deleted_at is null)
   and not exists (select 1 from public.team_members t where t.profile_id = p.id);

-- 7. Fotos de los packs (el CRM las comprime a JPEG antes de subirlas).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
    values ('vt-catalogo', 'vt-catalogo', true, 3145728, array['image/jpeg'])
    on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vt_catalogo_insert') then
      execute $p$create policy vt_catalogo_insert on storage.objects for insert to authenticated
        with check (bucket_id = 'vt-catalogo' and (select public.vt_can('catalog','write')) and name ~ '^lotes/[A-Za-z0-9_-]{1,40}-[0-9]{10,16}\.jpg$')$p$;
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vt_catalogo_read') then
      execute $p$create policy vt_catalogo_read on storage.objects for select to authenticated
        using (bucket_id = 'vt-catalogo' and (select public.vt_can('catalog','read')))$p$;
    end if;
  end if;
end $$;
