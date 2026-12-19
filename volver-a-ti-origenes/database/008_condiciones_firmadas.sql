-- VOLVER A TI · ORÍGENES — 008 · Condiciones del pedido aceptadas (firma) y plantillas de foto y número de envío.
-- Quien hace un pedido desde la web (carrito o cesta personalizada) escribe su correo, marca la casilla
-- «He leído y acepto las condiciones del pedido y del envío» y su nombre vale como firma. Se guardan la
-- versión aceptada, la fecha y hora del servidor y la firma. La web le da una copia en PDF.
-- Idempotente. No borra datos ni cambia permisos.

-- 1. Dónde se guarda la aceptación.
alter table public.orders
  add column if not exists terms_version text,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_signature text,
  add column if not exists terms_email_sent_at timestamptz;
alter table public.quotes
  add column if not exists terms_version text,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists terms_signature text,
  add column if not exists terms_email_sent_at timestamptz;

-- 2. Pedido del carrito: exige correo y condiciones aceptadas. Mismo contrato que en 002, con estos campos de más.
create or replace function public.create_order(p_items jsonb, p_recipient jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_dir text; v_sex text; v_buyer text; v_name text; v_phone text; v_addr text; v_customer uuid;
  v_order public.orders%rowtype; v_item jsonb; v_lot public.lots%rowtype; v_prod public.products%rowtype; v_qty integer;
  v_net numeric := 0; v_gross numeric := 0; v_sub numeric := 0; v_count integer := 0; v_priced boolean := true; v_code text;
  v_email text; v_terms text;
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
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'CORREO_NO_VALIDO: indica un correo electrónico válido para enviarte la copia del pedido.';
  end if;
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
  end if;
  insert into public.orders(user_id, customer_id, source, channel, direction, client_name, client_sex, client_email, recipient_name, recipient_phone, recipient_document,
                            country, state, city, address, reference, customer_message, privacy_accepted_at, status, payment_status,
                            terms_version, terms_accepted_at, terms_signature)
  values (v_user, v_customer, 'web', 'web', v_dir, v_buyer, v_sex, v_email, v_name, v_phone, nullif(left(btrim(coalesce(p_recipient->>'cedula','')),30),''),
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
  insert into public.web_requests(reference, kind, name, email, direction, client_sex, assigned_member, payload, related_table, related_id, status)
  values (v_order.number, 'pedido', v_buyer, v_email, v_dir, v_sex, v_order.assigned_member, jsonb_build_object('items', p_items), 'orders', v_order.id, 'en_curso');
  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', case when v_priced then v_order.total end,
                            'currency', v_order.currency, 'status', v_order.status, 'items_count', v_count,
                            'assigned_member', v_order.assigned_member, 'terms_accepted_at', v_order.terms_accepted_at,
                            'member_name', (select full_name from public.team_members where id = v_order.assigned_member));
end $$;

-- 3. Entrada desde la web: igual que en 007; la cesta personalizada exige correo y condiciones aceptadas.
create or replace function public.vt_web_request(p_kind text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := lower(coalesce(p_kind,'')); v_ref text; v_dir text; v_sex text; v_member text; v_name text; v_phone text; v_email text;
  v_id uuid; v_table text; v_type text; v_tipo text; v_terms text; v_at timestamptz;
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
  -- 008: la cesta personalizada exige correo y condiciones aceptadas (firma)
  if v_kind = 'cesta' then
    if v_email is null then raise exception 'CORREO_NO_VALIDO: indica un correo electrónico válido para enviarte la copia de tu cesta.'; end if;
    v_terms := nullif(left(btrim(coalesce(p_data->>'terms_version','')), 40), '');
    if v_terms is null or coalesce(p_data->>'terms_accepted','') not in ('true','1') then
      raise exception 'CONDICIONES_NO_ACEPTADAS: para enviar tu cesta tienes que aceptar las condiciones del pedido y del envío.';
    end if;
    v_at := now();
  end if;
  if v_kind in ('presupuesto','cesta') then
    v_tipo := lower(coalesce(p_data->>'tipo',''));
    v_type := case when v_kind = 'cesta' then 'custom_basket' when v_tipo like 'boda%' then 'wedding' when v_tipo like 'evento%' then 'event'
                   when v_tipo like 'empresa%' then 'corporate' else 'other' end;
    insert into public.quotes(request_type, title, contact_name, contact_phone, contact_email, client_sex, direction, event_date_text, delivery_country, delivery_city,
                              quantity, budget_text, notes, source, assigned_member, status, payload, terms_version, terms_accepted_at, terms_signature)
    values (v_type, left(coalesce(p_data->>'tipo', case when v_kind = 'cesta' then 'Cesta personalizada' else 'Presupuesto' end),80), v_name, v_phone, v_email, v_sex, v_dir,
            left(p_data->>'fecha',80), left(coalesce(p_data->>'pais', p_data->>'country', case when v_dir = 've-es' then 'Venezuela' else 'España' end),60), left(p_data->>'lugar',120),
            greatest(1, least(100000, coalesce(nullif(regexp_replace(coalesce(p_data->>'num',''),'\D','','g'),'')::integer, 1))),
            left(p_data->>'ppto',80), left(coalesce(p_data->>'det', p_data->>'detalle',''),2000), 'web', v_member, 'por_validar', p_data - 'website', v_terms, v_at, case when v_terms is not null then v_name end)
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

-- 4. La supresión RGPD (vt_anonymize_customer) borra también la firma guardada.
create or replace function public.vt_terms_redact_order() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.client_name = 'Anonimizado' and new.client_name is distinct from old.client_name then new.terms_signature := 'Anonimizado'; end if;
  return new;
end $$;
create or replace function public.vt_terms_redact_quote() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.contact_name = 'Anonimizado' and new.contact_name is distinct from old.contact_name then new.terms_signature := 'Anonimizado'; end if;
  return new;
end $$;
create or replace trigger vt_terms_redact before update on public.orders for each row execute function public.vt_terms_redact_order();
create or replace trigger vt_terms_redact before update on public.quotes for each row execute function public.vt_terms_redact_quote();
revoke execute on function public.vt_terms_redact_order() from public, anon, authenticated;
revoke execute on function public.vt_terms_redact_quote() from public, anon, authenticated;

-- 5. Plantillas de WhatsApp para cumplir lo que prometen las condiciones: foto y peso antes de enviar,
--    y número de envío con el peso del resguardo.
insert into public.message_templates(name, module, channel, body, sort_order) values
 ('Foto y peso antes del envío','orders','whatsapp','Hola {cliente}, tu pedido {pedido} ya está preparado. Te enviamos la foto de la cesta y su peso en báscula: {peso}. Si todo está bien, la entregamos al transportista y te mandamos el número de envío.',35),
 ('Número de envío y peso','orders','whatsapp','Hola {cliente}, tu pedido {pedido} ya está en manos de {transportista}. Número de envío: {seguimiento}. Peso declarado en el resguardo: {peso}. Puedes seguirlo en la web con el número de pedido.',38)
on conflict (name) do nothing;
