-- VOLVER A TI · ORÍGENES — 010 · Nombre real en la ficha de las cuentas nuevas.
-- Se ejecuta después de 009_contactos_y_venezuela.sql. Se puede ejecutar varias veces. Sin DELETE/DROP/TRUNCATE.
-- Desde 009 cada cuenta nueva de la web tiene ficha en Clientes desde el alta. Si la cuenta se abrió sin nombre, la
-- ficha se llama «Cliente de la web»: con el primer pedido toma el nombre de quien lo hace (y el tratamiento, si se sabe).
-- create_order queda igual que en 009 salvo esa línea.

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
    -- 010: la ficha creada al abrir la cuenta sin nombre toma el de quien hace el pedido
    update public.customers set full_name = case when full_name = 'Cliente de la web' and v_buyer is not null then v_buyer else full_name end,
           sex = coalesce(sex, v_sex), phone = coalesce(phone, v_cphone),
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
