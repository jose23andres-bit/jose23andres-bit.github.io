-- ═══════════════════════════════════════════════════════════════════════════
-- VOLVER A TI · ORÍGENES — Supresión RGPD de un cliente (vt_anonymize_customer)
-- Ya va incluida en 002_crm_completo.sql. Este archivo solo hace falta en el proyecto
-- instalado desde Kiro: pégalo entero en Supabase → SQL Editor → New query y pulsa Run.
-- Solo crea la función (no borra nada al ejecutarlo). Se puede ejecutar varias veces.
-- La función, cuando la usa la propietaria o administración desde el CRM, anonimiza al cliente
-- y sus pedidos y borra sus direcciones guardadas.
-- ═══════════════════════════════════════════════════════════════════════════
begin;

create or replace function public.vt_anonymize_customer(p_customer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_orders uuid[];
begin
  if auth.uid() is not null and public.vt_role() not in ('owner','admin') then raise exception 'NO_AUTORIZADO'; end if;
  select coalesce(array_agg(id), '{}') into v_orders from public.orders where customer_id = p_customer;
  update public.customers set full_name = 'Cliente anonimizado', email = null, phone = null, notes = null, tags = '{}', auth_user_id = null,
         marketing_consent = false, data_deletion_requested_at = coalesce(data_deletion_requested_at, now()) where id = p_customer;
  delete from public.customer_addresses where customer_id = p_customer;
  update public.quotes set contact_name = 'Anonimizado', contact_phone = null, contact_email = null, payload = null where customer_id = p_customer;
  update public.web_requests set name = 'Anonimizado', phone = null, email = null, payload = '{}' where related_table = 'orders' and related_id = any(v_orders);
  update public.orders set client_name = 'Anonimizado', client_phone = null, client_email = null, recipient_name = 'Anonimizado', recipient_phone = null,
         recipient_document = null, address = null, reference = null, customer_message = null, postal_code = null where id = any(v_orders);
  perform set_config('vt.redacting', 'on', true);
  update public.audit_log set old_data = case when old_data is null then null else '{"redactado":true}'::jsonb end,
                              new_data = case when new_data is null then null else '{"redactado":true}'::jsonb end
   where (table_name = 'customers' and record_id = p_customer::text) or (table_name = 'orders' and record_id = any(select x::text from unnest(v_orders) x))
      or (table_name = 'customer_addresses' and (old_data->>'customer_id' = p_customer::text or new_data->>'customer_id' = p_customer::text));
  perform set_config('vt.redacting', 'off', true);
  insert into public.audit_log(table_name, record_id, action, actor_id, new_data) values ('customers', p_customer::text, 'anonymize', auth.uid(), '{"motivo":"supresión RGPD"}');
end $$;
revoke all on function public.vt_anonymize_customer(uuid) from public, anon;
grant execute on function public.vt_anonymize_customer(uuid) to authenticated;

commit;
