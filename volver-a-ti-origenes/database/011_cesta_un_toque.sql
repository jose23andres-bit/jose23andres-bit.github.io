-- VOLVER A TI · ORÍGENES — 011 · La cesta se envía por WhatsApp de un solo toque, con el enlace a su ficha.
-- Se ejecuta después de 010_nombre_en_ficha.sql. Se puede ejecutar varias veces. Sin DELETE/DROP/TRUNCATE.
-- La web crea el identificador de la solicitud antes de abrir WhatsApp y lo envía en «id»: el mensaje ya lleva el enlace
-- a la ficha del CRM (con la copia firmada en PDF) y la solicitud se registra a la vez. Solo presupuestos y cestas.
-- Si llega dos veces el mismo identificador (reintento o doble toque), se devuelve la solicitud que ya existe.
-- vt_web_request queda igual que en 009 salvo eso; también devuelve «id».

create or replace function public.vt_web_request(p_kind text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := lower(coalesce(p_kind,'')); v_ref text; v_dir text; v_sex text; v_member text; v_name text; v_phone text; v_email text;
  v_id uuid; v_table text; v_type text; v_tipo text; v_terms text; v_at timestamptz; v_cust uuid; v_mkt boolean; v_cid uuid;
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
  -- 011: la web puede traer el identificador de la solicitud (así el WhatsApp ya lleva el enlace a su ficha).
  --      Si esa solicitud ya existe (el mismo envío repetido), se devuelve la misma y no se duplica.
  if v_kind in ('presupuesto','cesta') and coalesce(p_data->>'id','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_cid := (p_data->>'id')::uuid;
    if exists (select 1 from public.quotes where id = v_cid) then
      return (select jsonb_build_object('reference', q.quote_number, 'id', q.id, 'assigned_member', q.assigned_member,
                                        'member_name', (select full_name from public.team_members where id = q.assigned_member), 'terms_accepted_at', q.terms_accepted_at)
                from public.quotes q where q.id = v_cid);
    end if;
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
    insert into public.quotes(id, request_type, title, contact_name, contact_phone, contact_email, client_sex, direction, event_date_text, delivery_country, delivery_city,
                              quantity, budget_text, notes, source, assigned_member, status, payload, terms_version, terms_accepted_at, terms_signature, customer_id)
    values (coalesce(v_cid, gen_random_uuid()), v_type, left(coalesce(p_data->>'tipo', case when v_kind = 'cesta' then 'Cesta personalizada' else 'Presupuesto' end),80), v_name, v_phone, v_email, v_sex, v_dir,
            left(p_data->>'fecha',80), left(coalesce(p_data->>'pais', p_data->>'country', case when v_dir = 've-es' then 'Venezuela' else 'España' end),60), left(p_data->>'lugar',120),
            greatest(1, least(100000, coalesce(nullif(regexp_replace(coalesce(p_data->>'num',''),'\D','','g'),'')::integer, 1))),
            left(p_data->>'ppto',80), left(coalesce(p_data->>'det', p_data->>'detalle',''),2000), 'web', v_member, 'por_validar', p_data - 'website' - 'id', v_terms, v_at, case when v_terms is not null then v_name end, v_cust)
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
  values (v_ref, v_kind, v_name, v_phone, v_email, v_dir, v_sex, v_member, p_data - 'website' - 'id', v_table, v_id);
  if v_id is null then
    perform public.vt_notify_member(v_member, 'web', 'Nueva solicitud ' || v_ref, v_kind || ' · ' || v_name, '#/bandeja');
  elsif v_table = 'quotes' then
    perform public.vt_notify_member(v_member, 'web', 'Presupuesto por validar ' || v_ref, v_kind || ' · ' || v_name || ' · comprueba que es auténtico', '#/presupuestos/' || v_id);
  else
    perform public.vt_notify_member(v_member, 'web', 'Nueva solicitud ' || v_ref, v_kind || ' · ' || v_name, '#/colaboraciones/' || v_id);
  end if;
  return jsonb_build_object('reference', v_ref, 'id', v_id, 'assigned_member', v_member, 'member_name', (select full_name from public.team_members where id = v_member), 'terms_accepted_at', v_at);
end $$;
