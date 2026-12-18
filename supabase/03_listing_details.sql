-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Detalles de la habitación, dirección privada y avisos
-- Ejecutar DESPUÉS de 01_contact_guard.sql y 02_schema.sql. Se puede repetir.
-- Campos que usan nexo/publicar.html (alta) y nexo/ficha.html (ficha).
-- ═══════════════════════════════════════════════════════════

alter table re_listings
  add column if not exists advertiser_type text check (advertiser_type in ('particular','profesional')),
  add column if not exists trader_name     text check (trader_name is null or char_length(trader_name) <= 80),
  add column if not exists trader_id       text check (trader_id is null or char_length(trader_id) <= 20),
  add column if not exists room_type       text check (room_type in ('individual','doble','estudio')),
  add column if not exists size_m2         int  check (size_m2 between 3 and 500),
  add column if not exists bed             text check (bed in ('sencilla','doble','litera','sofa_cama','otra')),
  add column if not exists furnished       boolean not null default true,
  add column if not exists private_bath    boolean not null default false,
  add column if not exists exterior        boolean not null default true,
  add column if not exists flat_rooms      int  check (flat_rooms between 1 and 30),
  add column if not exists flat_baths      int  check (flat_baths between 1 and 30),
  add column if not exists flat_m2         int  check (flat_m2 between 10 and 2000),
  add column if not exists flatmates       int  check (flatmates between 0 and 30),
  add column if not exists amenities       text[] not null default '{}'
    check (amenities <@ array['wifi','aire','calefaccion','lavadora','cocina','ascensor','balcon','escritorio','armario','tv','cerradura','portero']::text[]),
  add column if not exists bills_included  boolean not null default false,
  add column if not exists deposit_months  numeric check (deposit_months between 0 and 6),
  add column if not exists available_from  date,
  add column if not exists max_stay_nights int  check (max_stay_nights between 1 and 3650),
  add column if not exists house_rules     jsonb not null default '{}'::jsonb,
  add column if not exists panoramas       text[] not null default '{}' check (cardinality(panoramas) <= 8),
  add column if not exists declared_at     timestamptz not null default now();

-- El propietario puede editar estos campos (no el estado, ni el propietario, ni first_rental_done)
grant update (advertiser_type, trader_name, trader_id, room_type, size_m2, bed, furnished, private_bath, exterior,
              flat_rooms, flat_baths, flat_m2, flatmates, amenities, bills_included, deposit_months, available_from,
              max_stay_nights, house_rules, panoramas)
  on re_listings to authenticated;

-- Un profesional debe identificarse (obligación de trazabilidad de quien vende en una plataforma)
alter table re_listings drop constraint if exists re_listings_trader_chk;
alter table re_listings add constraint re_listings_trader_chk
  check (advertiser_type is distinct from 'profesional' or (trader_name is not null and trader_id is not null));

-- Registro de alquiler de corta duración (menos de 30 noches). Se puede desactivar sin tocar código:
--   update re_settings set value = 'false' where key = 'require_registration_short_stay';
insert into re_settings (key, value) values ('require_registration_short_stay', 'true') on conflict (key) do nothing;

create or replace function re_listing_rules() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'room' and coalesce(new.min_stay_nights, 1) < 30
     and re_setting('require_registration_short_stay') = 'true'
     and (new.registration_number is null or btrim(new.registration_number) = '') then
    raise exception 'REGISTRO_OBLIGATORIO: las estancias de menos de 30 noches requieren número de registro.' using errcode = 'P0001';
  end if;
  if new.max_stay_nights is not null and new.min_stay_nights is not null and new.max_stay_nights < new.min_stay_nights then
    raise exception 'ESTANCIA_NO_VALIDA: la estancia máxima no puede ser menor que la mínima.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists re_listing_rules on re_listings;
create trigger re_listing_rules before insert or update on re_listings
  for each row execute function re_listing_rules();

-- ── Dirección exacta (privada) ──
create table if not exists re_listing_private (
  listing_id uuid primary key references re_listings(id) on delete cascade,
  address    text not null check (char_length(address) between 5 and 120),
  created_at timestamptz not null default now()
);
alter table re_listing_private enable row level security;
drop policy if exists "dirección: propietario y admin" on re_listing_private;
create policy "dirección: propietario y admin" on re_listing_private for select
  using (exists (select 1 from re_listings l where l.id = listing_id and l.owner_id = auth.uid()) or re_is_admin());
drop policy if exists "dirección: crear propia" on re_listing_private;
create policy "dirección: crear propia" on re_listing_private for insert
  with check (exists (select 1 from re_listings l where l.id = listing_id and l.owner_id = auth.uid()));
drop policy if exists "dirección: editar propia" on re_listing_private;
create policy "dirección: editar propia" on re_listing_private for update
  using (exists (select 1 from re_listings l where l.id = listing_id and l.owner_id = auth.uid()))
  with check (exists (select 1 from re_listings l where l.id = listing_id and l.owner_id = auth.uid()));
revoke all on re_listing_private from anon, authenticated;
grant select, insert, update (address) on re_listing_private to authenticated;

-- La dirección se entrega SOLO a quien tiene un alquiler confirmado en ese anuncio
create or replace function re_confirmed_address(p_request uuid)
returns text language sql stable security definer set search_path = public as $$
  select p.address
  from re_requests r join re_listing_private p on p.listing_id = r.listing_id
  where r.id = p_request and r.guest_id = auth.uid() and r.status = 'confirmed'
$$;
revoke execute on function re_confirmed_address(uuid) from public, anon;
grant execute on function re_confirmed_address(uuid) to authenticated;

-- ── Avisos sobre anuncios (mecanismo de notificación) ──
create table if not exists re_reports (
  id          bigint generated always as identity primary key,
  listing_id  uuid not null references re_listings(id) on delete cascade,
  reporter_id uuid,
  reason      text not null check (reason in ('Información falsa o engañosa','Posible estafa','Contenido ilegal o discriminatorio','Datos de contacto en el anuncio','Otro motivo')),
  details     text check (details is null or char_length(details) <= 1000),
  status      text not null default 'open' check (status in ('open','reviewed','removed','dismissed')),
  created_at  timestamptz not null default now()
);
alter table re_reports enable row level security;
drop policy if exists "avisos: solo admin" on re_reports;
create policy "avisos: solo admin" on re_reports for select using (re_is_admin());
revoke all on re_reports from anon, authenticated;
grant select on re_reports to authenticated;      -- RLS: solo admin

create or replace function re_report_listing(p_listing uuid, p_reason text, p_details text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from re_listings l where l.id = p_listing and l.status = 'approved') then
    raise exception 'ANUNCIO_NO_DISPONIBLE';
  end if;
  insert into re_reports (listing_id, reporter_id, reason, details)
  values (p_listing, auth.uid(), p_reason, left(btrim(coalesce(p_details, '')), 1000));
end $$;
revoke execute on function re_report_listing(uuid, text, text) from public;
grant execute on function re_report_listing(uuid, text, text) to anon, authenticated;   -- cualquiera puede avisar

create or replace function re_admin_resolve_report(p_report bigint, p_status text, p_pause boolean default false)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_status not in ('reviewed','removed','dismissed') then raise exception 'ESTADO_NO_VALIDO'; end if;
  update re_reports set status = p_status where id = p_report;
  if p_pause then
    update re_listings set status = 'paused' where id = (select listing_id from re_reports where id = p_report);
  end if;
end $$;
revoke execute on function re_admin_resolve_report(bigint, text, boolean) from public, anon;
grant execute on function re_admin_resolve_report(bigint, text, boolean) to authenticated;


-- Ajustes que el administrador puede cambiar desde su panel (incluye el nuevo de registro)
create or replace function re_admin_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_key not in ('commission_first_pct','commission_next_pct','payment_link','pro_payment_link',
                   'pro_price_cents','pro_contacts','free_contacts','free_visible_requests',
                   'require_registration_short_stay') then
    raise exception 'AJUSTE_NO_VALIDO';
  end if;
  update re_settings set value = p_value where key = p_key;
end $$;
revoke execute on function re_admin_set_setting(text, text) from public, anon;
grant execute on function re_admin_set_setting(text, text) to authenticated;
