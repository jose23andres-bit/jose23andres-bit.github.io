-- ═══════════════════════════════════════════════════════════════════════════
-- VOLVER A TI · ORÍGENES — 004 · Endurecimiento para Supabase y activación del propietario
-- Ejecutar DESPUÉS de 003_catalogo_web.sql. Idempotente.
-- · Permisos explícitos: no depende de los permisos por defecto del proyecto.
-- · Políticas de la v1 sin duplicados: la matriz de permisos del CRM manda también para «admin».
-- · Funciones con search_path fijo y ejecución mínima.
-- · Índices en todas las claves foráneas.
-- · Activación del primer propietario con un código de un solo uso (la tabla nace vacía).
-- ═══════════════════════════════════════════════════════════════════════════
begin;

-- ───────────────────────── 1. Permisos de tablas ─────────────────────────
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
-- Visitantes: solo el catálogo (las políticas filtran lo no publicado; sin costes, proveedores ni stock)
grant select on public.categories, public.collections, public.lots, public.lot_items to anon;
grant select (id, code, name, description, category_id, unit, net_weight_g, packaging_weight_g, volume_cm3, length_cm, width_cm, height_cm,
              sale_price, currency, brand, image_url, active, publication) on public.products to anon;
-- Internas: nadie desde la API. La auditoría solo la escriben los disparadores.
revoke all on public.vt_counters, public.vt_rate_limits from anon, authenticated;
revoke insert, update, delete on public.audit_log from authenticated;

-- ───────────────────────── 2. Funciones ─────────────────────────
alter function public.touch_updated_at() set search_path = public;
alter function public.vt_audit_immutable() set search_path = public;
alter function public.vt_stock_immutable() set search_path = public;
alter function public.vt_module_policies(text, text) set search_path = public;
alter function public.vt_rate_cost(public.carrier_rates, numeric, numeric) set search_path = public;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_vt_user() from public, anon, authenticated;
revoke all on function public.vt_rate_cost(public.carrier_rates, numeric, numeric) from public, anon;
grant execute on function public.vt_rate_cost(public.carrier_rates, numeric, numeric) to authenticated;
-- Las funciones auxiliares de permisos solo las usan las políticas de usuarios con sesión: los visitantes no las necesitan.
-- (Los visitantes solo llaman a create_order, vt_web_request y vt_track_order.)
revoke execute on function public.vt_role(), public.vt_is_staff(), public.vt_can(text, text), public.vt_scope_all(text), public.vt_my_member(),
  public.vt_sees(text, text), public.vt_edits(text, text), public.vt_route(text, text), public.is_vt_admin() from anon;

-- ───────────────────────── 3. Políticas: una sola fuente de permisos ─────────────────────────
-- Perfiles: cada uno el suyo; dirección (owner/admin) todos.
drop policy if exists "profiles_self_read" on public.profiles;
create policy "profiles_self_read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_vt_admin()));
drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and not is_admin and role = 'customer')
  with check (id = (select auth.uid()) and not is_admin and role = 'customer');
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles for all to authenticated
  using ((select public.is_vt_admin())) with check ((select public.is_vt_admin()));

-- Catálogo público
drop policy if exists "catalog_categories_read" on public.categories;
create policy "catalog_categories_read" on public.categories for select to anon, authenticated using (active);
drop policy if exists "catalog_collections_read" on public.collections;
create policy "catalog_collections_read" on public.collections for select to anon, authenticated using (active);
drop policy if exists "catalog_lots_read" on public.lots;
create policy "catalog_lots_read" on public.lots for select to anon, authenticated using (status = 'published');
drop policy if exists "catalog_lot_items_read" on public.lot_items;
create policy "catalog_lot_items_read" on public.lot_items for select to anon, authenticated
  using (exists (select 1 from public.lots l where l.id = lot_id and l.status = 'published'));

-- Cliente de la web: solo sus pedidos (las líneas se ven a través del pedido)
drop policy if exists "orders_customer_or_admin_read" on public.orders;
drop policy if exists orders_own_read on public.orders;
create policy orders_own_read on public.orders for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "order_items_customer_or_admin_read" on public.order_items;
drop policy if exists "addresses_customer_or_admin" on public.customer_addresses;

-- Duplicados de la v1 (ya cubiertos por las políticas del CRM según la matriz de permisos)
drop policy if exists "customers_admin_write" on public.customers;
drop policy if exists customers_admin_read on public.customers;
drop policy if exists "orders_admin_write" on public.orders;
drop policy if exists "order_items_admin_write" on public.order_items;
drop policy if exists "carriers_admin_only" on public.carriers;
drop policy if exists "suppliers_admin_only" on public.suppliers;
drop policy if exists "supplier_offers_admin_only" on public.supplier_offers;
drop policy if exists "shipments_admin_only" on public.shipments;
drop policy if exists "quotes_admin_all" on public.quotes;
drop policy if exists "quote_items_admin_all" on public.quote_items;
drop policy if exists "collaboration_leads_admin_all" on public.collaboration_leads;
drop policy if exists "payments_admin_all" on public.payments;
drop policy if exists "expenses_admin_all" on public.expenses;
drop policy if exists "stock_movements_admin_all" on public.stock_movements;
drop policy if exists "activities_admin_all" on public.activities;
drop policy if exists "tasks_admin_all" on public.tasks;
drop policy if exists "settings_admin_all" on public.business_settings;
drop policy if exists "audit_admin_read" on public.audit_log;

-- ───────────────────────── 4. Índices en claves foráneas ─────────────────────────
do $$ declare r record; begin
  for r in
    select c.conrelid::regclass as tbl, c.conname, a.attname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1
      and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
  loop
    execute format('create index if not exists %I on %s (%I)', left(r.conname, 55) || '_ix', r.tbl, r.attname);
  end loop;
end $$;

-- ───────────────────────── 5. Activación del primer propietario ─────────────────────────
-- Un código de un solo uso, guardado solo como huella SHA-256. Funciona mientras no haya propietario activo.
-- Al usarlo no se borra: queda marcado con la fecha y la cuenta que lo usó.
create table if not exists public.vt_bootstrap (
  id smallint primary key default 1 check (id = 1),
  code_hash text not null check (code_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  used_by uuid
);
alter table public.vt_bootstrap enable row level security;
revoke all on public.vt_bootstrap from anon, authenticated;

-- Igual que en 002, con una única excepción controlada: la activación del primer propietario.
create or replace function public.vt_guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare me text := public.vt_role();
begin
  if auth.uid() is null then return new; end if;  -- SQL editor / servidor
  if current_setting('vt.claim', true) = 'on' then return new; end if;  -- solo desde vt_claim_owner()
  if (new.role, new.is_admin, new.active) is distinct from (old.role, old.is_admin, old.active) then
    if me not in ('owner','admin') then raise exception 'NO_AUTORIZADO: no puedes cambiar roles ni permisos.'; end if;
    if (new.role = 'owner' or old.role = 'owner') and me <> 'owner' then raise exception 'NO_AUTORIZADO: solo el propietario gestiona otros propietarios.'; end if;
    if old.role = 'owner' and new.role <> 'owner'
       and (select count(*) from public.profiles where role = 'owner' and active and id <> old.id) = 0 then
      raise exception 'ULTIMO_PROPIETARIO: debe quedar al menos un propietario activo.';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.vt_guard_profile() from public, anon, authenticated;

create or replace function public.vt_code_hash(p_code text) returns text
language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex')
$$;
revoke all on function public.vt_code_hash(text) from public, anon, authenticated;

create or replace function public.vt_claim_available() returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where role = 'owner' and active)
     and exists (select 1 from public.vt_bootstrap where expires_at > now() and used_at is null)
$$;

create or replace function public.vt_claim_owner(p_code text, p_member text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); b public.vt_bootstrap%rowtype;
begin
  if v_uid is null then raise exception 'NO_AUTORIZADO: entra con tu cuenta.'; end if;
  if exists (select 1 from public.profiles where role = 'owner' and active) then
    raise exception 'YA_ACTIVADO: el CRM ya tiene propietaria/o. Pídele que te dé acceso.';
  end if;
  select * into b from public.vt_bootstrap where id = 1 for update;
  if not found or b.used_at is not null or b.expires_at <= now() or public.vt_code_hash(p_code) <> b.code_hash then
    raise exception 'CODIGO_NO_VALIDO: el código no es correcto o ha caducado.';
  end if;
  if p_member is not null and not exists (select 1 from public.team_members where id = p_member) then
    raise exception 'DATOS_NO_VALIDOS: elige una persona del equipo.';
  end if;
  perform set_config('vt.claim', 'on', true);
  update public.profiles set role = 'owner', is_admin = true, active = true where id = v_uid;
  if not found then raise exception 'NO_ENCONTRADO: tu perfil no existe.'; end if;
  perform set_config('vt.claim', 'off', true);
  if p_member is not null then
    update public.team_members set profile_id = null where profile_id = v_uid and id <> p_member;
    update public.team_members set profile_id = v_uid where id = p_member;
  end if;
  update public.vt_bootstrap set used_at = now(), used_by = v_uid where id = 1;
  insert into public.audit_log(table_name, record_id, action, actor_id, new_data)
  values ('profiles', v_uid::text, 'claim_owner', v_uid, jsonb_build_object('member', p_member));
  return public.vt_my_access();
end $$;
revoke all on function public.vt_claim_available() from public, anon;
grant execute on function public.vt_claim_available() to authenticated;
revoke all on function public.vt_claim_owner(text, text) from public, anon;
grant execute on function public.vt_claim_owner(text, text) to authenticated;

commit;

-- Para crear o renovar el código de activación (ejecutar a mano, con un código aleatorio largo):
--   insert into public.vt_bootstrap(id, code_hash, expires_at) values (1, public.vt_code_hash('TU-CODIGO'), now() + interval '14 days')
--   on conflict (id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, used_at = null, used_by = null;
