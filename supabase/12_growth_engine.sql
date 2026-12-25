-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Motor de producto autorizado y plan Partner para eventos
-- Ejecutar DESPUÉS de 01 a 11. Se puede repetir.
--
-- Principios:
--  · El agente solo descubre webs públicas y guarda candidatos internos.
--  · Nunca copia ni publica fichas, textos o fotos de un portal tercero.
--  · Una fuente solo puede importarse cuando existe autorización registrada.
--  · El plan Partner destaca anuncios aprobados, sin prometer solicitudes.
-- ═══════════════════════════════════════════════════════════

-- ── Ajustes comerciales públicos (la clave de búsqueda NUNCA vive aquí) ──
insert into re_settings (key, value) values
  ('event_partner_price_cents', '2900'),
  ('commercial_ready', 'false')
on conflict (key) do nothing;

drop function if exists re_public_growth_info();
create or replace function re_public_growth_info()
returns table (partner_price_cents int, partner_available boolean)
language sql stable security definer set search_path = public as $$
  select re_setting_int('event_partner_price_cents', 2900),
         coalesce(re_setting('commercial_ready'), 'false') = 'true'
$$;
revoke execute on function re_public_growth_info() from public;
grant execute on function re_public_growth_info() to anon, authenticated;

-- ── Solicitudes de espacios interesados en Esencial o Partner ──
alter table re_partner_leads
  add column if not exists growth_plan text
    check (growth_plan is null or growth_plan in ('free','partner')),
  add column if not exists growth_terms_version text,
  add column if not exists growth_terms_at timestamptz,
  add column if not exists import_authorized boolean not null default false,
  add column if not exists import_terms_version text,
  add column if not exists import_authorized_at timestamptz;

drop function if exists re_event_partner_apply(text,text,text,text,text,text,text,text,boolean,boolean,text,text);
create or replace function re_event_partner_apply(
  p_business_name text,
  p_city text,
  p_contact_name text,
  p_email text,
  p_phone text,
  p_website text,
  p_message text,
  p_plan text,
  p_import_authorized boolean,
  p_terms_accepted boolean,
  p_source text default null,
  p_ref text default null,
  p_trap text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s().-]', '', 'g');
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_web text := nullif(btrim(coalesce(p_website, '')), '');
  v_source text := left(regexp_replace(coalesce(p_source, ''), '[^A-Za-z0-9 _./-]', '', 'g'), 80);
  v_ref text := upper(btrim(coalesce(p_ref, '')));
begin
  if coalesce(p_trap, '') <> '' then return 'ok'; end if;
  if not coalesce(p_terms_accepted, false) then raise exception 'CONDICIONES_NO_ACEPTADAS'; end if;
  if p_plan not in ('free','partner') then raise exception 'PLAN_NO_VALIDO'; end if;
  if char_length(btrim(coalesce(p_business_name, ''))) not between 2 and 120
     or char_length(btrim(coalesce(p_city, ''))) not between 2 and 60
     or char_length(btrim(coalesce(p_contact_name, ''))) not between 2 and 80 then
    raise exception 'DATOS_NO_VALIDOS';
  end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 120 then
    raise exception 'CORREO_NO_VALIDO';
  end if;
  if v_phone !~ '^\+?[0-9]{8,15}$' then raise exception 'TELEFONO_NO_VALIDO'; end if;
  if v_web is not null and (v_web !~ '^https://' or char_length(v_web) > 200) then
    raise exception 'WEB_NO_VALIDA';
  end if;
  if coalesce(p_import_authorized, false) and v_web is null then
    raise exception 'WEB_NECESARIA_PARA_IMPORTAR';
  end if;
  perform pg_advisory_xact_lock(hashtext('re_event_partner_apply'));
  if (select count(*) from re_partner_leads where created_at > now() - interval '1 day') >= 200 then
    raise exception 'DEMASIADAS_SOLICITUDES';
  end if;
  if (select count(*) from re_partner_leads
      where (email = v_email or phone = v_phone) and created_at > now() - interval '1 day') >= 3 then
    raise exception 'YA_RECIBIDA';
  end if;

  insert into re_partner_leads (
    business_name, business_type, city, rooms, contact_name, email, phone,
    website, message, status, user_id, source, ref_code, growth_plan,
    growth_terms_version, growth_terms_at,
    import_authorized, import_terms_version, import_authorized_at)
  values (
    btrim(p_business_name), 'eventos', btrim(p_city), null, btrim(p_contact_name),
    v_email, v_phone, v_web, nullif(left(btrim(coalesce(p_message, '')), 1000), ''),
    'new', auth.uid(), nullif(v_source, ''),
    case when v_ref ~ '^[A-Z0-9]{6,10}$' and exists (select 1 from re_profiles where ref_code = v_ref) then v_ref end,
    p_plan,
    'event-partner-2026-01', now(),
    coalesce(p_import_authorized, false),
    case when coalesce(p_import_authorized, false) then 'event-partner-2026-01' end,
    case when coalesce(p_import_authorized, false) then now() end);
  return 'ok';
end $$;
revoke execute on function re_event_partner_apply(text,text,text,text,text,text,text,text,boolean,boolean,text,text,text) from public;
grant execute on function re_event_partner_apply(text,text,text,text,text,text,text,text,boolean,boolean,text,text,text) to anon, authenticated;

-- Amplía la ficha que entra al CRM con el plan y la autorización aportada.
create or replace function re_tg_crm_partner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform re_crm_push('partner', new.id::text, jsonb_build_object(
    'lead_id', new.id, 'business_name', new.business_name, 'business_type', new.business_type,
    'city', new.city, 'rooms', new.rooms, 'name', new.contact_name, 'email', new.email,
    'phone', new.phone, 'website', new.website, 'message', new.message, 'source', new.source,
    'referred', new.ref_code is not null, 'growth_plan', new.growth_plan,
    'import_authorized', new.import_authorized, 'import_terms_version', new.import_terms_version,
    'at', new.created_at));
  return new;
end $$;
revoke execute on function re_tg_crm_partner() from public, anon, authenticated;

-- ── Suscripción Partner de un anuncio de evento ──
alter table re_listings
  add column if not exists featured_until timestamptz;
grant select (featured_until) on re_listings to anon, authenticated;

create table if not exists re_event_partner_subscriptions (
  id                  uuid primary key default gen_random_uuid(),
  listing_id          uuid not null unique references re_listings(id) on delete cascade,
  owner_id            uuid not null references auth.users(id) on delete cascade,
  status              text not null default 'requested'
    check (status in ('requested','pending_payment','active','paused','cancelled')),
  price_cents         int not null check (price_cents between 100 and 10000000),
  checkout_reference       text unique,
  provider                  text not null default 'stripe' check (provider in ('stripe')),
  provider_session_id       text unique,
  provider_subscription_id  text unique,
  provider_customer_id      text,
  provider_event_created_at timestamptz,
  provider_event_id         text,
  current_period_end        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
alter table re_event_partner_subscriptions
  add column if not exists provider text not null default 'stripe',
  add column if not exists provider_session_id text,
  add column if not exists provider_subscription_id text,
  add column if not exists provider_customer_id text,
  add column if not exists provider_event_created_at timestamptz,
  add column if not exists provider_event_id text;
create unique index if not exists re_event_partner_session on re_event_partner_subscriptions (provider_session_id) where provider_session_id is not null;
create unique index if not exists re_event_partner_provider_subscription on re_event_partner_subscriptions (provider_subscription_id) where provider_subscription_id is not null;
create index if not exists re_event_partner_owner on re_event_partner_subscriptions (owner_id, created_at desc);
create index if not exists re_event_partner_status on re_event_partner_subscriptions (status, current_period_end);
alter table re_event_partner_subscriptions enable row level security;
drop policy if exists "partner eventos: ver propio o admin" on re_event_partner_subscriptions;
create policy "partner eventos: ver propio o admin" on re_event_partner_subscriptions
  for select to authenticated using (owner_id = auth.uid() or re_is_admin());
revoke all on re_event_partner_subscriptions from anon, authenticated;
grant select on re_event_partner_subscriptions to authenticated;

drop function if exists re_request_event_partner(uuid);

-- Los cambios del proveedor se registran para que cada webhook sea idempotente.
create table if not exists re_partner_payment_events (
  event_id     text primary key,
  event_type   text not null check (char_length(event_type) between 3 and 120),
  event_created_at timestamptz not null,
  listing_id   uuid references re_listings(id) on delete set null,
  received_at  timestamptz not null default now()
);
alter table re_partner_payment_events
  add column if not exists event_created_at timestamptz;
update re_partner_payment_events set event_created_at = received_at where event_created_at is null;
alter table re_partner_payment_events alter column event_created_at set not null;
alter table re_partner_payment_events enable row level security;
drop policy if exists "eventos de pago: solo admin" on re_partner_payment_events;
create policy "eventos de pago: solo admin" on re_partner_payment_events
  for select to authenticated using (re_is_admin());
revoke all on re_partner_payment_events from anon, authenticated;
grant select on re_partner_payment_events to authenticated;

-- Solo las Edge Functions con service_role pueden preparar y sincronizar cobros.
create or replace function re_partner_checkout_prepare(
  p_user uuid,
  p_listing uuid,
  p_price_cents int)
returns text
language plpgsql security definer set search_path = public as $$
declare v_listing re_listings%rowtype; v_ref text; v_current re_event_partner_subscriptions%rowtype;
begin
  if auth.role() <> 'service_role' then raise exception 'NO_AUTORIZADO'; end if;
  select * into v_listing from re_listings where id = p_listing for update;
  if not found or v_listing.owner_id <> p_user then raise exception 'NO_AUTORIZADO'; end if;
  if v_listing.kind <> 'event' then raise exception 'PLAN_SOLO_EVENTOS'; end if;
  if v_listing.status <> 'approved' then raise exception 'ANUNCIO_NO_PUBLICADO'; end if;
  if p_price_cents not between 100 and 10000000 then raise exception 'PRECIO_NO_VALIDO'; end if;
  select * into v_current from re_event_partner_subscriptions where listing_id = p_listing;
  if found and v_current.provider_subscription_id is not null and v_current.status <> 'cancelled' then raise exception 'SUBSCRIPTION_EXISTS'; end if;
  v_ref := 'EVP-' || upper(substr(replace(p_listing::text, '-', ''), 1, 10));
  insert into re_event_partner_subscriptions (listing_id, owner_id, status, price_cents, checkout_reference)
  values (p_listing, p_user, 'pending_payment', p_price_cents, v_ref)
  on conflict (listing_id) do update set owner_id = excluded.owner_id, status = 'pending_payment',
    price_cents = excluded.price_cents, checkout_reference = excluded.checkout_reference,
    provider_session_id = null, provider_subscription_id = null, provider_customer_id = null,
    provider_event_created_at = null, provider_event_id = null,
    current_period_end = null, updated_at = now();
  return v_ref;
end $$;

create or replace function re_partner_checkout_session(p_listing uuid, p_session text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.role() <> 'service_role' then raise exception 'NO_AUTORIZADO'; end if;
  if p_session is null or char_length(p_session) not between 5 and 250 then raise exception 'SESION_NO_VALIDA'; end if;
  update re_event_partner_subscriptions set provider_session_id = p_session, updated_at = now()
   where listing_id = p_listing and status = 'pending_payment';
  if not found then raise exception 'SUSCRIPCION_NO_ENCONTRADA'; end if;
end $$;

drop function if exists re_partner_provider_sync(text,text,uuid,text,int,text,text,timestamptz);
create or replace function re_partner_provider_sync(
  p_event_id text,
  p_event_type text,
  p_event_created_at timestamptz,
  p_listing uuid,
  p_status text,
  p_price_cents int,
  p_subscription text,
  p_customer text,
  p_period_end timestamptz)
returns boolean
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_inserted int; v_applied int;
begin
  if auth.role() <> 'service_role' then raise exception 'NO_AUTORIZADO'; end if;
  if p_event_id is null or char_length(p_event_id) not between 5 and 250 then raise exception 'EVENTO_NO_VALIDO'; end if;
  if p_event_created_at is null or p_event_created_at > now() + interval '5 minutes' then raise exception 'FECHA_EVENTO_NO_VALIDA'; end if;
  if p_status not in ('pending_payment','active','paused','cancelled') then raise exception 'ESTADO_NO_VALIDO'; end if;
  insert into re_partner_payment_events (event_id, event_type, event_created_at, listing_id)
  values (p_event_id, left(p_event_type, 120), p_event_created_at, p_listing)
  on conflict (event_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then return false; end if;
  select owner_id into v_owner from re_listings where id = p_listing and kind = 'event';
  if not found then raise exception 'ANUNCIO_NO_DISPONIBLE'; end if;
  insert into re_event_partner_subscriptions (
    listing_id, owner_id, status, price_cents, checkout_reference,
    provider_subscription_id, provider_customer_id, provider_event_created_at,
    provider_event_id, current_period_end)
  values (
    p_listing, v_owner, p_status, p_price_cents,
    'EVP-' || upper(substr(replace(p_listing::text, '-', ''), 1, 10)),
    nullif(p_subscription, ''), nullif(p_customer, ''), p_event_created_at,
    p_event_id, p_period_end)
  on conflict (listing_id) do update set
    status = excluded.status, price_cents = excluded.price_cents,
    provider_subscription_id = coalesce(excluded.provider_subscription_id, re_event_partner_subscriptions.provider_subscription_id),
    provider_customer_id = coalesce(excluded.provider_customer_id, re_event_partner_subscriptions.provider_customer_id),
    provider_event_created_at = excluded.provider_event_created_at,
    provider_event_id = excluded.provider_event_id,
    current_period_end = excluded.current_period_end, updated_at = now()
  where re_event_partner_subscriptions.provider_event_created_at is null
     or excluded.provider_event_created_at >= re_event_partner_subscriptions.provider_event_created_at;
  get diagnostics v_applied = row_count;
  if v_applied = 0 then return false; end if;
  update re_listings set featured_until = case
    when p_status = 'active' and p_period_end > now() then p_period_end else null end
   where id = p_listing;
  return true;
end $$;

revoke execute on function
  re_partner_checkout_prepare(uuid,uuid,int),
  re_partner_checkout_session(uuid,text),
  re_partner_provider_sync(text,text,timestamptz,uuid,text,int,text,text,timestamptz)
from public, anon, authenticated;
grant execute on function
  re_partner_checkout_prepare(uuid,uuid,int),
  re_partner_checkout_session(uuid,text),
  re_partner_provider_sync(text,text,timestamptz,uuid,text,int,text,text,timestamptz)
to service_role;

-- El estado comercial lo controla Stripe por webhook. El panel es de solo lectura
-- para evitar que una acción local mantenga un cobro activo o cree un estado ficticio.
drop function if exists re_admin_event_partner_set(uuid,text,text,timestamptz);

-- ── Búsquedas configuradas por el administrador ──
create table if not exists re_catalog_searches (
  id          bigint generated always as identity primary key,
  query       text not null check (char_length(query) between 3 and 120),
  city        text not null check (char_length(city) between 2 and 60),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (query, city)
);
alter table re_catalog_searches enable row level security;
drop policy if exists "busquedas catalogo: solo admin" on re_catalog_searches;
create policy "busquedas catalogo: solo admin" on re_catalog_searches
  for select to authenticated using (re_is_admin());
revoke all on re_catalog_searches from anon, authenticated;
grant select on re_catalog_searches to authenticated;

insert into re_catalog_searches (query, city, active) values
  ('finca para eventos independiente', 'Madrid', true),
  ('espacio para eventos independiente', 'Barcelona', true),
  ('terraza para eventos privada', 'Valencia', true),
  ('salón para eventos independiente', 'Sevilla', true),
  ('finca para bodas independiente', 'Málaga', true)
on conflict (query, city) do nothing;

-- Fuentes que han autorizado una importación. robots.txt nunca sustituye este permiso.
create table if not exists re_catalog_sources (
  id                  bigint generated always as identity primary key,
  name                text not null check (char_length(name) between 2 and 120),
  website_url         text not null unique check (website_url ~ '^https://' and char_length(website_url) <= 500),
  feed_url            text check (feed_url is null or (feed_url ~ '^https://' and char_length(feed_url) <= 500)),
  authorization_kind  text check (authorization_kind is null or authorization_kind in ('owner_form','contract','api_terms')),
  authorization_evidence text check (authorization_evidence is null or char_length(authorization_evidence) <= 500),
  authorized_at       timestamptz,
  verified_by         uuid references auth.users(id) on delete set null,
  active              boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check ((authorized_at is null and authorization_kind is null and authorization_evidence is null) or
         (authorized_at is not null and authorization_kind is not null and authorization_evidence is not null))
);
alter table re_catalog_sources
  add column if not exists authorization_evidence text,
  add column if not exists verified_by uuid references auth.users(id) on delete set null;
alter table re_catalog_sources enable row level security;
drop policy if exists "fuentes catalogo: solo admin" on re_catalog_sources;
create policy "fuentes catalogo: solo admin" on re_catalog_sources
  for select to authenticated using (re_is_admin());
revoke all on re_catalog_sources from anon, authenticated;
grant select on re_catalog_sources to authenticated;

-- Resultado interno del agente. No contiene correos, teléfonos ni fotos copiadas.
create table if not exists re_catalog_candidates (
  id              bigint generated always as identity primary key,
  source_url      text not null unique check (source_url ~ '^https://' and char_length(source_url) <= 1000),
  domain          text not null check (char_length(domain) between 3 and 253),
  title           text not null check (char_length(title) between 2 and 220),
  summary         text check (summary is null or char_length(summary) <= 1200),
  city            text check (city is null or char_length(city) <= 60),
  source_query    text check (source_query is null or char_length(source_query) <= 180),
  status          text not null default 'new'
    check (status in ('new','reviewing','authorized','rejected','imported')),
  admin_note      text check (admin_note is null or char_length(admin_note) <= 1000),
  authorized_at   timestamptz,
  authorization_evidence text check (authorization_evidence is null or char_length(authorization_evidence) <= 500),
  imported_listing_id uuid references re_listings(id) on delete set null,
  first_seen_at   timestamptz not null default now(),
  last_seen_at    timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table re_catalog_candidates
  add column if not exists authorization_evidence text;
create index if not exists re_catalog_candidates_status on re_catalog_candidates (status, first_seen_at desc);
create index if not exists re_catalog_candidates_domain on re_catalog_candidates (domain);
alter table re_catalog_candidates enable row level security;
drop policy if exists "candidatos catalogo: solo admin" on re_catalog_candidates;
create policy "candidatos catalogo: solo admin" on re_catalog_candidates
  for select to authenticated using (re_is_admin());
revoke all on re_catalog_candidates from anon, authenticated;
grant select on re_catalog_candidates to authenticated;

create table if not exists re_catalog_runs (
  id            bigint generated always as identity primary key,
  status        text not null check (status in ('running','ok','partial','failed')),
  searches      int not null default 0 check (searches >= 0),
  discovered    int not null default 0 check (discovered >= 0),
  skipped       int not null default 0 check (skipped >= 0),
  error_summary text check (error_summary is null or char_length(error_summary) <= 2000),
  started_at    timestamptz not null default now(),
  finished_at   timestamptz
);
alter table re_catalog_runs enable row level security;
drop policy if exists "ejecuciones catalogo: solo admin" on re_catalog_runs;
create policy "ejecuciones catalogo: solo admin" on re_catalog_runs
  for select to authenticated using (re_is_admin());
revoke all on re_catalog_runs from anon, authenticated;
grant select on re_catalog_runs to authenticated;

create or replace function re_admin_catalog_search_save(
  p_id bigint,
  p_query text,
  p_city text,
  p_active boolean)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if char_length(btrim(coalesce(p_query, ''))) not between 3 and 120
     or char_length(btrim(coalesce(p_city, ''))) not between 2 and 60 then
    raise exception 'DATOS_NO_VALIDOS';
  end if;
  if p_id is null then
    insert into re_catalog_searches (query, city, active)
    values (btrim(p_query), btrim(p_city), coalesce(p_active, true))
    on conflict (query, city) do update set active = excluded.active, updated_at = now()
    returning id into v_id;
  else
    update re_catalog_searches
       set query = btrim(p_query), city = btrim(p_city), active = coalesce(p_active, active), updated_at = now()
     where id = p_id returning id into v_id;
  end if;
  if v_id is null then raise exception 'BUSQUEDA_NO_ENCONTRADA'; end if;
  return v_id;
end $$;

drop function if exists re_admin_catalog_candidate_set(bigint,text,text,boolean,uuid);
create or replace function re_admin_catalog_candidate_set(
  p_id bigint,
  p_status text,
  p_note text default null,
  p_permission_confirmed boolean default false,
  p_evidence text default null,
  p_listing uuid default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_status not in ('new','reviewing','authorized','rejected','imported') then
    raise exception 'ESTADO_NO_VALIDO';
  end if;
  if p_status in ('authorized','imported') and not coalesce(p_permission_confirmed, false) then
    raise exception 'AUTORIZACION_OBLIGATORIA';
  end if;
  if p_status in ('authorized','imported') and char_length(btrim(coalesce(p_evidence, ''))) < 5 then
    raise exception 'EVIDENCIA_OBLIGATORIA';
  end if;
  if p_status = 'imported' and p_listing is null then raise exception 'ANUNCIO_OBLIGATORIO'; end if;
  update re_catalog_candidates
     set status = p_status,
         admin_note = nullif(left(btrim(coalesce(p_note, '')), 1000), ''),
         authorized_at = case when p_status in ('authorized','imported') then coalesce(authorized_at, now()) else null end,
         authorization_evidence = case when p_status in ('authorized','imported') then left(btrim(p_evidence), 500) else null end,
         imported_listing_id = case when p_status = 'imported' then p_listing else null end,
         updated_at = now()
   where id = p_id;
  if not found then raise exception 'CANDIDATO_NO_ENCONTRADO'; end if;
end $$;

drop function if exists re_admin_catalog_source_save(bigint,text,text,text,text,boolean,boolean);
create or replace function re_admin_catalog_source_save(
  p_id bigint,
  p_name text,
  p_website_url text,
  p_feed_url text,
  p_authorization_kind text,
  p_evidence text,
  p_permission_confirmed boolean,
  p_active boolean)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; v_web text := btrim(coalesce(p_website_url, '')); v_feed text := nullif(btrim(coalesce(p_feed_url, '')), '');
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 120 or v_web !~ '^https://' then
    raise exception 'DATOS_NO_VALIDOS';
  end if;
  if v_feed is not null and v_feed !~ '^https://' then raise exception 'FEED_NO_VALIDO'; end if;
  if coalesce(p_permission_confirmed, false) and p_authorization_kind not in ('owner_form','contract','api_terms') then
    raise exception 'AUTORIZACION_NO_VALIDA';
  end if;
  if coalesce(p_permission_confirmed, false) and char_length(btrim(coalesce(p_evidence, ''))) < 5 then
    raise exception 'EVIDENCIA_OBLIGATORIA';
  end if;
  if not coalesce(p_permission_confirmed, false) and v_feed is not null then
    raise exception 'AUTORIZACION_OBLIGATORIA';
  end if;
  if p_id is null then
    insert into re_catalog_sources (name, website_url, feed_url, authorization_kind, authorization_evidence, authorized_at, verified_by, active)
    values (btrim(p_name), v_web, v_feed,
            case when p_permission_confirmed then p_authorization_kind end,
            case when p_permission_confirmed then left(btrim(p_evidence), 500) end,
            case when p_permission_confirmed then now() end,
            case when p_permission_confirmed then auth.uid() end,
            coalesce(p_active, true))
    on conflict (website_url) do update set
      name = excluded.name, feed_url = excluded.feed_url,
      authorization_kind = excluded.authorization_kind,
      authorization_evidence = excluded.authorization_evidence,
      authorized_at = excluded.authorized_at, verified_by = excluded.verified_by,
      active = excluded.active, updated_at = now()
    returning id into v_id;
  else
    update re_catalog_sources set
      name = btrim(p_name), website_url = v_web, feed_url = v_feed,
      authorization_kind = case when p_permission_confirmed then p_authorization_kind end,
      authorization_evidence = case when p_permission_confirmed then left(btrim(p_evidence), 500) end,
      authorized_at = case when p_permission_confirmed then coalesce(authorized_at, now()) end,
      verified_by = case when p_permission_confirmed then auth.uid() end,
      active = coalesce(p_active, active), updated_at = now()
    where id = p_id returning id into v_id;
  end if;
  if v_id is null then raise exception 'FUENTE_NO_ENCONTRADA'; end if;
  return v_id;
end $$;

revoke execute on function
  re_admin_catalog_search_save(bigint,text,text,boolean),
  re_admin_catalog_candidate_set(bigint,text,text,boolean,text,uuid),
  re_admin_catalog_source_save(bigint,text,text,text,text,text,boolean,boolean)
from public, anon;
grant execute on function
  re_admin_catalog_search_save(bigint,text,text,boolean),
  re_admin_catalog_candidate_set(bigint,text,text,boolean,text,uuid),
  re_admin_catalog_source_save(bigint,text,text,text,text,text,boolean,boolean)
to authenticated;

-- ── Ajustes: amplía la lista permitida sin abrir claves ni secretos ──
create or replace function re_admin_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_key not in (
    'commission_first_pct','commission_next_pct','payment_link','pro_payment_link',
    'pro_price_cents','pro_contacts','free_contacts','free_visible_requests',
    'require_registration_short_stay','agency_fee_share_pct','agency_min_fee_pct',
    'agency_vat_pct','agency_pay_days','agency_payment_link','agency_bank_details',
    'whatsapp_number','referral_reward','event_partner_price_cents','commercial_ready') then
    raise exception 'AJUSTE_NO_VALIDO';
  end if;
  if p_key in ('agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct')
     and (p_value !~ '^[0-9]+(\.[0-9]+)?$' or p_value::numeric > 100) then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'agency_pay_days' and (p_value !~ '^[0-9]+$' or p_value::int not between 1 and 90) then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'agency_payment_link'
     and p_value <> '' and p_value !~ '^https://' then raise exception 'VALOR_NO_VALIDO'; end if;
  if p_key = 'event_partner_price_cents'
     and (p_value !~ '^[0-9]+$' or p_value::int not between 100 and 10000000) then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'commercial_ready' and p_value not in ('true','false') then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'whatsapp_number' then
    p_value := regexp_replace(p_value, '[\s()+.-]', '', 'g');
    if p_value <> '' and p_value !~ '^[0-9]{8,15}$' then raise exception 'VALOR_NO_VALIDO'; end if;
  end if;
  if p_key = 'referral_reward' and char_length(p_value) > 120 then raise exception 'VALOR_NO_VALIDO'; end if;
  insert into re_settings (key, value) values (p_key, left(p_value, 500))
  on conflict (key) do update set value = excluded.value;
end $$;
revoke execute on function re_admin_set_setting(text,text) from public, anon;
grant execute on function re_admin_set_setting(text,text) to authenticated;

-- ── Comprobación ──
select
  case when to_regclass('public.re_catalog_candidates') is not null then 'listo' else 'FALTA' end as candidatos,
  case when to_regclass('public.re_event_partner_subscriptions') is not null then 'listo' else 'FALTA' end as partner_eventos,
  case when to_regprocedure('re_public_growth_info()') is not null then 'listo' else 'FALTA' end as pagina_publica,
  case when has_function_privilege('anon', 're_event_partner_apply(text,text,text,text,text,text,text,text,boolean,boolean,text,text,text)', 'execute')
       then 'listo' else 'FALTA' end as alta_publica;
