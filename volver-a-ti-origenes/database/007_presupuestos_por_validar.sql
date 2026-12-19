-- VOLVER A TI · ORÍGENES — 007 · Presupuestos de la web «Por validar».
-- Lo que llega desde la web (la cesta personalizada y «Pide tu presupuesto») entra como «Por validar».
-- El equipo comprueba que es auténtico (por ejemplo, que ha llegado el WhatsApp con la referencia) y
-- entonces lo valida (pasa a «Nuevo»), lo rechaza o lo borra. Borrar archiva el presupuesto (deleted_at):
-- desaparece de las listas del CRM, pero sigue en la base de datos y se puede recuperar.
-- Idempotente: se puede ejecutar varias veces. No borra datos ni cambia permisos.

-- 1. Nuevo estado «por_validar» en los presupuestos.
alter table public.quotes
  drop constraint if exists quotes_status_check,
  add constraint quotes_status_check
    check (status in ('por_validar','new','contacted','preparing','sent','accepted','rejected','expired','converted'));

-- 2. Entrada desde la web: igual que en 002, salvo que los presupuestos empiezan «Por validar»
--    y el aviso al responsable lo indica. Las colaboraciones y el contacto no cambian.
create or replace function public.vt_web_request(p_kind text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := lower(coalesce(p_kind,'')); v_ref text; v_dir text; v_sex text; v_member text; v_name text; v_phone text; v_email text;
  v_id uuid; v_table text; v_type text; v_tipo text;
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
  if v_kind in ('presupuesto','cesta') then
    v_tipo := lower(coalesce(p_data->>'tipo',''));
    v_type := case when v_kind = 'cesta' then 'custom_basket' when v_tipo like 'boda%' then 'wedding' when v_tipo like 'evento%' then 'event'
                   when v_tipo like 'empresa%' then 'corporate' else 'other' end;
    insert into public.quotes(request_type, title, contact_name, contact_phone, contact_email, client_sex, direction, event_date_text, delivery_country, delivery_city,
                              quantity, budget_text, notes, source, assigned_member, status, payload)
    values (v_type, left(coalesce(p_data->>'tipo', case when v_kind = 'cesta' then 'Cesta personalizada' else 'Presupuesto' end),80), v_name, v_phone, v_email, v_sex, v_dir,
            left(p_data->>'fecha',80), left(coalesce(p_data->>'pais', p_data->>'country', case when v_dir = 've-es' then 'Venezuela' else 'España' end),60), left(p_data->>'lugar',120),
            greatest(1, least(100000, coalesce(nullif(regexp_replace(coalesce(p_data->>'num',''),'\D','','g'),'')::integer, 1))),
            left(p_data->>'ppto',80), left(coalesce(p_data->>'det', p_data->>'detalle',''),2000), 'web', v_member, 'por_validar', p_data - 'website')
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
  return jsonb_build_object('reference', v_ref, 'assigned_member', v_member, 'member_name', (select full_name from public.team_members where id = v_member));
end $$;
