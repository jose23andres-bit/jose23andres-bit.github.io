-- ROOMSEDITION: instalación completa (01 a 11). Pegar entero en el SQL Editor de Supabase y pulsar Run.

-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Detector de datos de contacto (GENERADO)
-- No editar a mano: node supabase/tools/build-guard-sql.js
-- Mismas reglas que nexo/contact-guard.js
-- re_contact_hit(texto) → nombre de la regla o NULL si el texto es válido
-- ═══════════════════════════════════════════════════════════
create or replace function re_contact_hit(t text) returns text
language plpgsql immutable set search_path = public as $fn$
declare n text; n2 text; i int;
begin
  if t is null or btrim(t) = '' then return null; end if;
  n := normalize(t, NFKC);
  n := translate(n, E'\u200B\u200C\u200D\u200E\u200F\u2060\uFEFF', '');
  n := lower(n);
  n := translate(n, 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc');
  n := regexp_replace(n, '\s+', ' ', 'g');
  n := regexp_replace(n, '(^|[^a-z])cero(?=[^a-z]|$)', '\1 0 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])uno(?=[^a-z]|$)', '\1 1 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])dos(?=[^a-z]|$)', '\1 2 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])tres(?=[^a-z]|$)', '\1 3 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])cuatro(?=[^a-z]|$)', '\1 4 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])cinco(?=[^a-z]|$)', '\1 5 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])seis(?=[^a-z]|$)', '\1 6 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])siete(?=[^a-z]|$)', '\1 7 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])ocho(?=[^a-z]|$)', '\1 8 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])nueve(?=[^a-z]|$)', '\1 9 ', 'g');
  n := regexp_replace(n, '\s+', ' ', 'g');
  if n ~ '@' then return 'arroba'; end if;
  if n ~ '[(\[] ?at ?[)\]]' then return 'email_at'; end if;
  if n ~ '(^|[^a-z])(arroba|gmail|hotmail|outlook|yahoo|icloud|protonmail|e-?mail|mail|correo electronico)([^a-z]|$)' then return 'email_palabra'; end if;
  if n ~ 'https?:|www\.|[a-z0-9]\.(com|es|net|org|io|me|ly|app|co|eu|info|biz|xyz)([^a-z]|$)' then return 'url'; end if;
  if n ~ '(^|[^a-z])(punto|dot) ?(com|es|net|org)([^a-z]|$)' then return 'punto_com'; end if;
  if n ~ '(^|[^a-z])(whats?app|wasap|wassap|watsap|guasap|telegram|signal|instagram|insta|facebook|messenger|snapchat|tiktok|skype|discord)([^a-z]|$)' then return 'app'; end if;
  if n ~ '(^|[^a-z])(telefono|telf|tlf|tfno|movil|celular|llamame|llamadme|llamanos)([^a-z]|$)' then return 'telefono_palabra'; end if;
  n2 := n;
  for i in 1..2 loop
    n2 := regexp_replace(n2, '(^|[^0-9])[0-9]{4}[/.-][0-9]{1,2}[/.-][0-9]{1,2}([^0-9]|$)', '\1 \2', 'g');
    n2 := regexp_replace(n2, '(^|[^0-9])[0-9]{1,2}[/.-][0-9]{1,2}([/.-][0-9]{2,4})?([^0-9]|$)', '\1 \3', 'g');
  end loop;
  if n2 ~ '[0-9]([ .()/-]{0,2}[0-9]){6,}' then return 'telefono'; end if;
  return null;
end $fn$;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Esquema de Supabase (PostgreSQL)
-- Ejecutar DESPUÉS de 01_contact_guard.sql, en el SQL Editor.
-- Se puede volver a ejecutar sin romper nada (usa "if not exists", "or replace"
-- y "drop policy if exists").
--
-- Modelo:
--  · Huésped (guest) y propietario/venue (owner) inician sesión con su correo.
--  · El propietario publica un anuncio → pasa a 'pending' → el admin lo aprueba.
--  · El huésped envía una solicitud (importe calculado en el servidor).
--  · GRATIS: el propietario ve las primeras 3 solicitudes y puede hablar con 1 huésped.
--  · PRO (20 € por anuncio): ve todas y puede hablar con hasta 10.
--  · El chat se abre al aceptar. No admite datos de contacto (re_contact_hit).
--  · Al CONFIRMAR el alquiler se crea la comisión (50 % del primer alquiler,
--    ajustable en re_settings) que el propietario paga con el enlace de Revolut.
--  · El admin lee todo y marca los pagos como recibidos.
-- ═══════════════════════════════════════════════════════════

-- ── Ajustes (solo el admin los ve; la web no los lee directamente) ──
create table if not exists re_settings (
  key   text primary key,
  value text not null
);
insert into re_settings (key, value) values
  ('commission_first_pct',   '50'),   -- % sobre el primer alquiler de cada anuncio
  ('commission_next_pct',    '0'),    -- % a partir del segundo (decide tú)
  ('payment_link',           'PEGAR_AQUI_ENLACE_DE_REVOLUT_DE_LA_COMISION'),
  ('pro_payment_link',       'PEGAR_AQUI_ENLACE_DE_REVOLUT_DE_20_EUROS'),
  ('pro_price_cents',        '2000'),
  ('pro_contacts',           '10'),   -- contactos con Pro
  ('free_contacts',          '1'),    -- contactos sin Pro
  ('free_visible_requests',  '3')     -- solicitudes visibles sin Pro
on conflict (key) do nothing;

create or replace function re_setting(k text) returns text
language sql stable security definer set search_path = public as $$
  select value from re_settings where key = k
$$;
create or replace function re_setting_int(k text, d int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select value::int from re_settings where key = k and value ~ '^[0-9]+$'), d)
$$;

-- ── Perfiles ──
create table if not exists re_profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'guest' check (role in ('guest','owner','admin')),
  alias      text not null,
  full_name  text,
  phone      text,
  created_at timestamptz not null default now()
);

create or replace function re_make_alias() returns text
language sql volatile as $$
  select 'Huésped ' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5))
$$;

create or replace function re_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from re_profiles p where p.id = auth.uid() and p.role = 'admin')
$$;

create or replace function re_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into re_profiles (id, alias) values (new.id, re_make_alias()) on conflict do nothing;
  return new;
end $$;
drop trigger if exists re_on_auth_user on auth.users;
create trigger re_on_auth_user after insert on auth.users
  for each row execute function re_new_user();

-- Para usuarios que ya existían antes de instalar esto
create or replace function re_ensure_profile() returns void
language sql security definer set search_path = public as $$
  insert into re_profiles (id, alias) values (auth.uid(), re_make_alias()) on conflict do nothing;
$$;

create or replace function re_become_owner() returns void
language sql security definer set search_path = public as $$
  update re_profiles set role = 'owner' where id = auth.uid() and role = 'guest';
$$;

alter table re_profiles enable row level security;
drop policy if exists "perfil: ver propio" on re_profiles;
create policy "perfil: ver propio" on re_profiles for select using (id = auth.uid() or re_is_admin());
drop policy if exists "perfil: editar propio" on re_profiles;
create policy "perfil: editar propio" on re_profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- ── Anuncios (habitaciones y espacios) ──
create table if not exists re_listings (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references auth.users(id) on delete cascade,
  kind                text not null check (kind in ('room','event')),
  status              text not null default 'pending' check (status in ('pending','approved','rejected','paused')),
  title               text not null check (char_length(title) between 3 and 80),
  description         text not null check (char_length(description) between 20 and 2000),
  city                text not null check (char_length(city) between 2 and 60),
  zone                text check (zone is null or char_length(zone) <= 60),
  price_cents         int  not null check (price_cents > 0 and price_cents < 100000000),
  price_unit          text not null check (price_unit in ('night','month','event')),
  capacity            int  check (capacity is null or capacity between 1 and 5000),
  min_stay_nights     int  check (min_stay_nights is null or min_stay_nights between 1 and 365),
  registration_number text check (registration_number is null or registration_number ~ '^[A-Za-z0-9 /.-]{3,40}$'),
  photos              text[] not null default '{}' check (cardinality(photos) <= 12),
  first_rental_done   boolean not null default false,
  created_at          timestamptz not null default now()
);
create index if not exists re_listings_public on re_listings (status, kind, city);

create or replace function re_guard_listing() returns trigger
language plpgsql set search_path = public as $$
declare h text;
begin
  h := coalesce(re_contact_hit(new.title), re_contact_hit(new.description), re_contact_hit(new.zone));
  if h is not null then
    raise exception 'CONTACTO_BLOQUEADO: los anuncios no pueden incluir datos de contacto.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists re_listing_guard on re_listings;
create trigger re_listing_guard before insert or update of title, description, zone on re_listings
  for each row execute function re_guard_listing();

alter table re_listings enable row level security;
drop policy if exists "anuncios: ver" on re_listings;
create policy "anuncios: ver" on re_listings for select
  using (status = 'approved' or owner_id = auth.uid() or re_is_admin());
drop policy if exists "anuncios: crear" on re_listings;
create policy "anuncios: crear" on re_listings for insert
  with check (owner_id = auth.uid() and status = 'pending' and first_rental_done = false
              and exists (select 1 from re_profiles p where p.id = auth.uid() and p.role in ('owner','admin')));
drop policy if exists "anuncios: editar propios" on re_listings;
create policy "anuncios: editar propios" on re_listings for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- ── Membresía Pro (por anuncio) ──
create table if not exists re_pro (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references re_listings(id) on delete cascade,
  owner_id     uuid not null references auth.users(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','active')),
  price_cents  int  not null,
  contacts_limit int not null,
  pay_link     text,
  reference    text check (reference is null or char_length(reference) <= 80),
  reported_at  timestamptz,
  activated_at timestamptz,
  created_at   timestamptz not null default now()
);
create unique index if not exists re_pro_one_per_listing on re_pro (listing_id);
alter table re_pro enable row level security;
drop policy if exists "pro: ver" on re_pro;
create policy "pro: ver" on re_pro for select using (owner_id = auth.uid() or re_is_admin());

-- ── Solicitudes ──
create table if not exists re_requests (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references re_listings(id) on delete cascade,
  guest_id    uuid not null references auth.users(id) on delete cascade,
  owner_id    uuid not null references auth.users(id) on delete cascade,
  guest_alias text not null,
  check_in    date not null,
  check_out   date not null,
  guests      int  not null default 1 check (guests between 1 and 500),
  note        text check (note is null or char_length(note) <= 500),
  total_cents int  not null check (total_cents > 0),
  status      text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','confirmed')),
  accepted_at timestamptz,
  created_at  timestamptz not null default now(),
  check (check_out >= check_in)
);
create index if not exists re_requests_listing on re_requests (listing_id, created_at);
create unique index if not exists re_requests_one_open on re_requests (listing_id, guest_id)
  where status in ('pending','accepted');
alter table re_requests enable row level security;
drop policy if exists "solicitudes: huésped ve las suyas" on re_requests;
create policy "solicitudes: huésped ve las suyas" on re_requests for select
  using (guest_id = auth.uid() or re_is_admin());
-- El propietario NO lee esta tabla directamente: usa re_owner_requests() (limita lo visible según Pro).

-- ── Comisiones ──
create table if not exists re_commissions (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null unique references re_requests(id) on delete cascade,
  owner_id     uuid not null references auth.users(id) on delete cascade,
  pct          numeric not null,
  amount_cents int not null check (amount_cents >= 0),
  status       text not null default 'due' check (status in ('due','paid','waived')),
  pay_link     text,
  reference    text check (reference is null or char_length(reference) <= 80),
  reported_at  timestamptz,
  paid_at      timestamptz,
  created_at   timestamptz not null default now()
);
alter table re_commissions enable row level security;
drop policy if exists "comisiones: ver" on re_commissions;
create policy "comisiones: ver" on re_commissions for select using (owner_id = auth.uid() or re_is_admin());

-- ── Chat ──
create table if not exists re_messages (
  id         bigint generated always as identity primary key,
  request_id uuid not null references re_requests(id) on delete cascade,
  sender_id  uuid not null references auth.users(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists re_messages_request on re_messages (request_id, created_at);

create table if not exists re_blocked (
  id         bigint generated always as identity primary key,
  request_id uuid,
  user_id    uuid,
  body       text,
  rule       text,
  created_at timestamptz not null default now()
);

create or replace function re_is_participant(p_request uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from re_requests r
                 where r.id = p_request and (r.guest_id = auth.uid() or r.owner_id = auth.uid()))
$$;

alter table re_messages enable row level security;
drop policy if exists "mensajes: ver" on re_messages;
create policy "mensajes: ver" on re_messages for select using (re_is_participant(request_id) or re_is_admin());
alter table re_blocked enable row level security;
drop policy if exists "bloqueados: solo admin" on re_blocked;
create policy "bloqueados: solo admin" on re_blocked for select using (re_is_admin());
alter table re_settings enable row level security;
drop policy if exists "ajustes: solo admin" on re_settings;
create policy "ajustes: solo admin" on re_settings for select using (re_is_admin());

-- Mensajes en tiempo real (RLS se respeta)
do $$ begin
  alter publication supabase_realtime add table re_messages;
exception when others then null;
end $$;

-- ═══════════════════════════════════════════════════════════
-- Límites de un anuncio (interna): contactos, solicitudes visibles, Pro
-- ═══════════════════════════════════════════════════════════
create or replace function re_limits(p_listing uuid)
returns table (contacts_limit int, visible_limit int, is_pro boolean, contacts_used int)
language plpgsql stable security definer set search_path = public as $$
declare v_pro boolean; v_used int; v_lim int;
begin
  select exists (select 1 from re_pro p where p.listing_id = p_listing and p.status = 'active') into v_pro;
  select count(*)::int into v_used from re_requests q where q.listing_id = p_listing and q.accepted_at is not null;
  select p.contacts_limit into v_lim from re_pro p where p.listing_id = p_listing and p.status = 'active';
  return query select
    case when v_pro then coalesce(v_lim, re_setting_int('pro_contacts', 10)) else re_setting_int('free_contacts', 1) end,
    case when v_pro then 2147483647 else re_setting_int('free_visible_requests', 3) end,
    v_pro, v_used;
end $$;

-- Estado de un anuncio para el panel del propietario
create or replace function re_my_listing_status(p_listing uuid)
returns table (is_pro boolean, contacts_limit int, contacts_used int, visible_limit int, pro_status text, pro_pay_link text, pro_price_cents int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from re_listings l where l.id = p_listing and l.owner_id = auth.uid()) then
    raise exception 'NO_AUTORIZADO';
  end if;
  return query
    select x.is_pro, x.contacts_limit, x.contacts_used, x.visible_limit,
           (select p.status from re_pro p where p.listing_id = p_listing),
           (select p.pay_link from re_pro p where p.listing_id = p_listing),
           re_setting_int('pro_price_cents', 2000)
    from re_limits(p_listing) x;
end $$;

-- ═══════════════════════════════════════════════════════════
-- Acciones del huésped
-- ═══════════════════════════════════════════════════════════
create or replace function re_create_request(p_listing uuid, p_in date, p_out date, p_guests int, p_note text)
returns uuid language plpgsql security definer set search_path = public as $$
declare l re_listings%rowtype; v_out date; v_nights int; v_total numeric; v_alias text; v_id uuid;
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUERIDO'; end if;
  select * into l from re_listings x where x.id = p_listing and x.status = 'approved';
  if not found then raise exception 'ANUNCIO_NO_DISPONIBLE'; end if;
  if l.owner_id = auth.uid() then raise exception 'ANUNCIO_PROPIO'; end if;
  v_out := coalesce(p_out, p_in);
  if p_in is null or p_in < current_date or v_out < p_in then raise exception 'FECHAS_NO_VALIDAS'; end if;
  v_nights := greatest(v_out - p_in, 1);
  if v_nights > 365 then raise exception 'FECHAS_NO_VALIDAS'; end if;
  if l.kind = 'room' and l.min_stay_nights is not null and v_nights < l.min_stay_nights then
    raise exception 'ESTANCIA_MINIMA';
  end if;
  if re_contact_hit(p_note) is not null then raise exception 'CONTACTO_BLOQUEADO'; end if;
  v_total := case l.price_unit
               when 'night' then l.price_cents::numeric * v_nights
               when 'month' then round(l.price_cents::numeric * v_nights / 30)
               else l.price_cents::numeric end;
  if v_total <= 0 or v_total > 2000000000 then raise exception 'IMPORTE_NO_VALIDO'; end if;
  perform re_ensure_profile();
  select p.alias into v_alias from re_profiles p where p.id = auth.uid();
  insert into re_requests (listing_id, guest_id, owner_id, guest_alias, check_in, check_out, guests, note, total_cents)
  values (l.id, auth.uid(), l.owner_id, v_alias, p_in, v_out, greatest(coalesce(p_guests, 1), 1), nullif(btrim(p_note), ''), v_total::int)
  returning id into v_id;
  return v_id;
end $$;

-- ═══════════════════════════════════════════════════════════
-- Acciones del propietario
-- ═══════════════════════════════════════════════════════════
-- Solicitudes de un anuncio. Sin Pro, las que pasan del límite salen bloqueadas (locked = true, sin datos).
create or replace function re_owner_requests(p_listing uuid)
returns table (id uuid, guest_alias text, check_in date, check_out date, guests int, note text,
               total_cents int, status text, created_at timestamptz, locked boolean)
language plpgsql stable security definer set search_path = public as $$
declare v_vis int;
begin
  if not exists (select 1 from re_listings l where l.id = p_listing and l.owner_id = auth.uid()) then
    raise exception 'NO_AUTORIZADO';
  end if;
  select x.visible_limit into v_vis from re_limits(p_listing) x;
  return query
    select case when r.rn <= v_vis then r.id end,
           case when r.rn <= v_vis then r.guest_alias end,
           case when r.rn <= v_vis then r.check_in end,
           case when r.rn <= v_vis then r.check_out end,
           case when r.rn <= v_vis then r.guests end,
           case when r.rn <= v_vis then r.note end,
           case when r.rn <= v_vis then r.total_cents end,
           case when r.rn <= v_vis then r.status end,
           r.created_at,
           r.rn > v_vis
    from (select q.*, row_number() over (order by q.created_at, q.id) as rn
          from re_requests q where q.listing_id = p_listing) r
    order by r.rn;
end $$;

create or replace function re_respond_request(p_request uuid, p_accept boolean)
returns text language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; lim record; v_rank int;
begin
  select * into r from re_requests q where q.id = p_request and q.owner_id = auth.uid() and q.status = 'pending' for update;
  if not found then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  if not p_accept then
    update re_requests set status = 'declined' where id = r.id;
    return 'declined';
  end if;
  select * into lim from re_limits(r.listing_id);
  select z.rn into v_rank from (
    select q.id, row_number() over (order by q.created_at, q.id) as rn from re_requests q where q.listing_id = r.listing_id
  ) z where z.id = r.id;
  if v_rank > lim.visible_limit then raise exception 'SOLICITUD_BLOQUEADA_PRO'; end if;
  if lim.contacts_used >= lim.contacts_limit then raise exception 'LIMITE_DE_CONTACTOS'; end if;
  update re_requests set status = 'accepted', accepted_at = now() where id = r.id;
  return 'accepted';
end $$;

-- El propietario confirma a quién alquila → nace la comisión
create or replace function re_confirm_rental(p_request uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; l re_listings%rowtype; v_pct numeric; v_amount int; v_id uuid; v_link text;
begin
  select * into r from re_requests q where q.id = p_request and q.owner_id = auth.uid() and q.status = 'accepted' for update;
  if not found then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  select * into l from re_listings x where x.id = r.listing_id for update;
  if exists (select 1 from re_requests o
             where o.listing_id = r.listing_id and o.id <> r.id and o.status = 'confirmed'
               and daterange(o.check_in, o.check_out, '[]') && daterange(r.check_in, r.check_out, '[]')) then
    raise exception 'FECHAS_OCUPADAS';
  end if;
  v_link := re_setting('payment_link');
  if v_link is null or v_link !~ '^https://' then raise exception 'ENLACE_DE_PAGO_NO_CONFIGURADO'; end if;
  v_pct := case when l.first_rental_done then re_setting('commission_next_pct')::numeric
                else re_setting('commission_first_pct')::numeric end;
  v_amount := round(r.total_cents * v_pct / 100)::int;
  update re_requests set status = 'confirmed' where id = r.id;
  update re_requests set status = 'declined'
   where listing_id = r.listing_id and id <> r.id and status in ('pending','accepted')
     and daterange(check_in, check_out, '[]') && daterange(r.check_in, r.check_out, '[]');
  update re_listings set first_rental_done = true where id = l.id;
  insert into re_commissions (request_id, owner_id, pct, amount_cents, status, pay_link)
  values (r.id, r.owner_id, v_pct, v_amount, case when v_amount > 0 then 'due' else 'waived' end, v_link)
  returning id into v_id;
  return v_id;
end $$;

create or replace function re_report_commission_payment(p_commission uuid, p_ref text)
returns void language sql security definer set search_path = public as $$
  update re_commissions set reference = left(btrim(p_ref), 80), reported_at = now()
   where id = p_commission and owner_id = auth.uid() and status = 'due';
$$;

-- Pedir la membresía Pro de un anuncio (20 €)
create or replace function re_request_pro(p_listing uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_link text;
begin
  if not exists (select 1 from re_listings l where l.id = p_listing and l.owner_id = auth.uid() and l.status = 'approved') then
    raise exception 'NO_AUTORIZADO';
  end if;
  select p.id into v_id from re_pro p where p.listing_id = p_listing;
  if v_id is not null then return v_id; end if;
  v_link := re_setting('pro_payment_link');
  if v_link is null or v_link !~ '^https://' then raise exception 'ENLACE_DE_PAGO_NO_CONFIGURADO'; end if;
  insert into re_pro (listing_id, owner_id, price_cents, contacts_limit, pay_link)
  values (p_listing, auth.uid(), re_setting_int('pro_price_cents', 2000), re_setting_int('pro_contacts', 10), v_link)
  returning id into v_id;
  return v_id;
end $$;

create or replace function re_report_pro_payment(p_pro uuid, p_ref text)
returns void language sql security definer set search_path = public as $$
  update re_pro set reference = left(btrim(p_ref), 80), reported_at = now()
   where id = p_pro and owner_id = auth.uid() and status = 'pending';
$$;

-- ═══════════════════════════════════════════════════════════
-- Chat
-- ═══════════════════════════════════════════════════════════
create or replace function re_send_message(p_request uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; b text; h text;
begin
  b := btrim(coalesce(p_body, ''));
  if b = '' or char_length(b) > 1000 then return jsonb_build_object('ok', false, 'error', 'MENSAJE_NO_VALIDO'); end if;
  select * into r from re_requests q
   where q.id = p_request and (q.guest_id = auth.uid() or q.owner_id = auth.uid()) and q.status in ('accepted','confirmed');
  if not found then return jsonb_build_object('ok', false, 'error', 'SIN_CHAT'); end if;
  h := re_contact_hit(b);
  if h is not null then
    insert into re_blocked (request_id, user_id, body, rule) values (r.id, auth.uid(), b, h);
    -- No se informa de la regla para que no sirva para esquivarla
    return jsonb_build_object('ok', false, 'error', 'CONTACTO_BLOQUEADO');
  end if;
  insert into re_messages (request_id, sender_id, body) values (r.id, auth.uid(), b);
  return jsonb_build_object('ok', true);
end $$;

create or replace function re_my_chats()
returns table (request_id uuid, listing_id uuid, listing_title text, my_role text, other_label text,
               status text, check_in date, check_out date, last_message_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.listing_id, l.title,
         case when r.owner_id = auth.uid() then 'owner' else 'guest' end,
         case when r.owner_id = auth.uid() then r.guest_alias else 'Propietario' end,
         r.status, r.check_in, r.check_out,
         (select max(m.created_at) from re_messages m where m.request_id = r.id)
  from re_requests r join re_listings l on l.id = r.listing_id
  where (r.owner_id = auth.uid() or r.guest_id = auth.uid()) and r.status in ('accepted','confirmed')
  order by 9 desc nulls last
$$;

-- ═══════════════════════════════════════════════════════════
-- Administración (solo role = 'admin')
-- ═══════════════════════════════════════════════════════════
create or replace function re_admin_set_listing_status(p_listing uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_status not in ('pending','approved','rejected','paused') then raise exception 'ESTADO_NO_VALIDO'; end if;
  update re_listings set status = p_status where id = p_listing;
end $$;

create or replace function re_admin_mark_commission_paid(p_commission uuid, p_ref text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  update re_commissions set status = 'paid', paid_at = now(), reference = coalesce(left(p_ref, 80), reference)
   where id = p_commission and status = 'due';
end $$;

create or replace function re_admin_activate_pro(p_pro uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  update re_pro set status = 'active', activated_at = now() where id = p_pro and status = 'pending';
end $$;

create or replace function re_admin_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_key not in ('commission_first_pct','commission_next_pct','payment_link','pro_payment_link',
                   'pro_price_cents','pro_contacts','free_contacts','free_visible_requests') then
    raise exception 'AJUSTE_NO_VALIDO';
  end if;
  update re_settings set value = p_value where key = p_key;
end $$;

-- ═══════════════════════════════════════════════════════════
-- Fotos (Storage): carpeta propia por usuario, lectura pública
-- ═══════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('re-listings', 're-listings', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "fotos: lectura pública" on storage.objects;
create policy "fotos: lectura pública" on storage.objects for select using (bucket_id = 're-listings');
drop policy if exists "fotos: subir propias" on storage.objects;
create policy "fotos: subir propias" on storage.objects for insert to authenticated
  with check (bucket_id = 're-listings' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: borrar propias" on storage.objects;
create policy "fotos: borrar propias" on storage.objects for delete to authenticated
  using (bucket_id = 're-listings' and (storage.foldername(name))[1] = auth.uid()::text);

-- ═══════════════════════════════════════════════════════════
-- Permisos: quitar todo y conceder solo lo necesario
-- ═══════════════════════════════════════════════════════════
revoke all on re_settings, re_profiles, re_pro, re_requests, re_commissions, re_messages, re_blocked, re_listings from anon, authenticated;
grant select on re_listings to anon, authenticated;
grant select on re_profiles, re_pro, re_requests, re_commissions, re_messages to authenticated;
grant select on re_settings, re_blocked to authenticated;                 -- RLS: solo admin
grant insert on re_listings to authenticated;                              -- RLS: solo propietarios
grant update (title, description, city, zone, price_cents, price_unit, capacity, min_stay_nights, registration_number, photos)
  on re_listings to authenticated;
grant update (full_name, phone) on re_profiles to authenticated;

-- Funciones internas: nadie las llama desde la web
revoke execute on function re_limits(uuid), re_setting(text), re_setting_int(text, int), re_make_alias() from public, anon, authenticated;
-- Funciones que la web sí puede llamar (solo con sesión iniciada)
revoke execute on function
  re_ensure_profile(), re_become_owner(), re_my_listing_status(uuid), re_create_request(uuid, date, date, int, text),
  re_owner_requests(uuid), re_respond_request(uuid, boolean), re_confirm_rental(uuid),
  re_report_commission_payment(uuid, text), re_request_pro(uuid), re_report_pro_payment(uuid, text),
  re_send_message(uuid, text), re_my_chats(),
  re_admin_set_listing_status(uuid, text), re_admin_mark_commission_paid(uuid, text),
  re_admin_activate_pro(uuid), re_admin_set_setting(text, text)
  from public, anon;
grant execute on function
  re_ensure_profile(), re_become_owner(), re_my_listing_status(uuid), re_create_request(uuid, date, date, int, text),
  re_owner_requests(uuid), re_respond_request(uuid, boolean), re_confirm_rental(uuid),
  re_report_commission_payment(uuid, text), re_request_pro(uuid), re_report_pro_payment(uuid, text),
  re_send_message(uuid, text), re_my_chats(),
  re_admin_set_listing_status(uuid, text), re_admin_mark_commission_paid(uuid, text),
  re_admin_activate_pro(uuid), re_admin_set_setting(text, text)
  to authenticated;
-- Los helpers de RLS los usan las políticas con el rol del usuario
grant execute on function re_is_admin(), re_is_participant(uuid) to anon, authenticated;
grant execute on function re_contact_hit(text) to authenticated;

-- ═══════════════════════════════════════════════════════════
-- DESPUÉS de ejecutar esto, haz tu usuario administrador (cambia el correo):
--   update re_profiles set role = 'admin'
--    where id = (select id from auth.users where email = 'TU_CORREO@EJEMPLO.COM');
-- Y pega tus enlaces de Revolut (sustituye los enlaces):
--   update re_settings set value = 'https://checkout.revolut.com/pay/…' where key = 'payment_link';
--   update re_settings set value = 'https://checkout.revolut.com/pay/…' where key = 'pro_payment_link';
-- ═══════════════════════════════════════════════════════════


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


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Empresas colaboradoras (agencias que intermedian aquí)
-- Ejecutar DESPUÉS de install.sql (o de 01 + 02 + 03). Se puede repetir.
--
-- Cómo funciona:
--  · Una empresa se da de alta (re_agency_apply) y acepta las condiciones.
--  · El admin la aprueba → puede publicar anuncios, sin límites de contactos ni Pro.
--  · Al CONFIRMAR cada alquiler, la empresa declara sus honorarios de esa operación
--    (lo que cobra ella). ROOMSEDITION cobra el % pactado (25 % por defecto) + IVA.
--  · Plazo de pago (7 días por defecto). Con un pago vencido no puede confirmar más.
--  · El admin puede corregir lo declarado tras una revisión y suspender la empresa
--    (sus anuncios se pausan).
-- ═══════════════════════════════════════════════════════════

-- ── Nuevo rol ──
alter table re_profiles drop constraint if exists re_profiles_role_check;
alter table re_profiles add constraint re_profiles_role_check check (role in ('guest','owner','agency','admin'));

-- ── Ajustes ──
insert into re_settings (key, value) values
  ('agency_fee_share_pct',  '25'),   -- % de los honorarios de la empresa en cada operación
  ('agency_min_fee_pct',    '0'),    -- honorarios mínimos que se computan, en % del alquiler (0 = sin mínimo)
  ('agency_vat_pct',        '21'),   -- IVA que se suma a tu parte (las empresas necesitan factura)
  ('agency_pay_days',       '7'),    -- días para pagar
  ('agency_payment_link',   ''),     -- enlace de pago para empresas (si está vacío se usa payment_link)
  ('agency_bank_details',   ''),     -- datos para transferencia, p. ej. "IBAN ES00 … · Titular …"
  ('agency_terms_version',  '2026-01')
on conflict (key) do nothing;

-- ── Empresas ──
create table if not exists re_agencies (
  id                uuid primary key references auth.users(id) on delete cascade,
  legal_name        text not null check (char_length(legal_name) between 2 and 120),
  trade_name        text check (trade_name is null or char_length(trade_name) between 2 and 80),
  tax_id            text not null check (tax_id ~ '^[A-Za-z0-9-]{8,15}$'),
  address           text not null check (char_length(address) between 5 and 200),
  billing_email     text not null check (char_length(billing_email) <= 120 and billing_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_name      text not null check (char_length(contact_name) between 2 and 80),
  phone             text check (phone is null or phone ~ '^[0-9 +().-]{6,20}$'),
  website           text check (website is null or (website ~ '^https://' and char_length(website) <= 200)),
  license           text check (license is null or char_length(license) <= 60),   -- p. ej. registro AICAT en Cataluña
  status            text not null default 'pending' check (status in ('pending','approved','suspended','rejected')),
  fee_share_pct     numeric not null check (fee_share_pct between 0 and 100),
  terms_version     text not null,
  terms_accepted_at timestamptz not null default now(),
  admin_note        text check (admin_note is null or char_length(admin_note) <= 500),
  approved_at       timestamptz,
  created_at        timestamptz not null default now()
);
alter table re_agencies enable row level security;
drop policy if exists "empresas: ver propia" on re_agencies;
create policy "empresas: ver propia" on re_agencies for select using (id = auth.uid() or re_is_admin());
revoke all on re_agencies from anon, authenticated;
grant select on re_agencies to authenticated;     -- altas y cambios solo por funciones

-- ── Anuncios de empresa ──
alter table re_listings add column if not exists agency_id uuid references re_agencies(id) on delete set null;
create index if not exists re_listings_agency on re_listings (agency_id);

-- Un anuncio de una empresa aprobada queda marcado como suyo y muestra su nombre comercial y CIF
create or replace function re_listing_agency() returns trigger
language plpgsql security definer set search_path = public as $$
declare a re_agencies%rowtype;
begin
  -- Al crear lo decide la base de datos, no la web (en edición no se puede tocar: no hay permiso sobre esa columna)
  if tg_op = 'INSERT' then new.agency_id := null; end if;
  if tg_op = 'INSERT' or new.agency_id is not null then
    select * into a from re_agencies x where x.id = new.owner_id and x.status in ('approved','suspended');
    if found then
      new.agency_id := a.id;
      new.advertiser_type := 'profesional';
      new.trader_name := left(coalesce(a.trade_name, a.legal_name), 80);
      new.trader_id := left(a.tax_id, 20);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists re_listing_agency on re_listings;
create trigger re_listing_agency before insert or update on re_listings
  for each row execute function re_listing_agency();

-- Quién puede crear anuncios: propietarios, admin y empresas aprobadas
drop policy if exists "anuncios: crear" on re_listings;
create policy "anuncios: crear" on re_listings for insert
  with check (owner_id = auth.uid() and status = 'pending' and first_rental_done = false
              and (exists (select 1 from re_profiles p where p.id = auth.uid() and p.role in ('owner','admin'))
                   or exists (select 1 from re_agencies a where a.id = auth.uid() and a.status = 'approved')));

-- Las empresas no usan Pro: sin límites de solicitudes ni de contactos
create or replace function re_limits(p_listing uuid)
returns table (contacts_limit int, visible_limit int, is_pro boolean, contacts_used int)
language plpgsql stable security definer set search_path = public as $$
declare v_pro boolean; v_used int; v_lim int; v_agency boolean;
begin
  select (l.agency_id is not null) into v_agency from re_listings l where l.id = p_listing;
  select exists (select 1 from re_pro p where p.listing_id = p_listing and p.status = 'active') into v_pro;
  select count(*)::int into v_used from re_requests q where q.listing_id = p_listing and q.accepted_at is not null;
  select p.contacts_limit into v_lim from re_pro p where p.listing_id = p_listing and p.status = 'active';
  if coalesce(v_agency, false) then
    return query select 2147483647, 2147483647, true, v_used; return;
  end if;
  return query select
    case when v_pro then coalesce(v_lim, re_setting_int('pro_contacts', 10)) else re_setting_int('free_contacts', 1) end,
    case when v_pro then 2147483647 else re_setting_int('free_visible_requests', 3) end,
    v_pro, v_used;
end $$;
revoke execute on function re_limits(uuid) from public, anon, authenticated;

create or replace function re_pro_not_agency() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from re_listings l where l.id = new.listing_id and l.agency_id is not null) then
    raise exception 'PRO_NO_NECESARIO';
  end if;
  return new;
end $$;
drop trigger if exists re_pro_not_agency on re_pro;
create trigger re_pro_not_agency before insert on re_pro for each row execute function re_pro_not_agency();

-- ── Comisiones: campos para empresas ──
alter table re_commissions
  add column if not exists kind               text not null default 'owner' check (kind in ('owner','agency')),
  add column if not exists fee_declared_cents int  check (fee_declared_cents is null or fee_declared_cents >= 0),
  add column if not exists base_cents         int  check (base_cents is null or base_cents >= 0),
  add column if not exists vat_pct            numeric not null default 0,
  add column if not exists vat_cents          int  not null default 0 check (vat_cents >= 0),
  add column if not exists due_at             timestamptz,
  add column if not exists bank_details       text,
  add column if not exists invoice_number     text check (invoice_number is null or char_length(invoice_number) <= 40),
  add column if not exists adjusted_note      text check (adjusted_note is null or char_length(adjusted_note) <= 300);

-- ═══════════════════════════════════════════════════════════
-- Funciones de la empresa
-- ═══════════════════════════════════════════════════════════
create or replace function re_agency_apply(
  p_legal_name text, p_trade_name text, p_tax_id text, p_address text, p_billing_email text,
  p_contact_name text, p_phone text, p_website text, p_license text, p_terms_version text)
returns text language plpgsql security definer set search_path = public as $$
declare cur re_agencies%rowtype; v_terms text := re_setting('agency_terms_version');
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUERIDO'; end if;
  if p_terms_version is distinct from v_terms then raise exception 'CONDICIONES_NO_ACEPTADAS'; end if;
  if re_contact_hit(coalesce(p_trade_name, '')) is not null or re_contact_hit(p_legal_name) is not null then
    raise exception 'CONTACTO_BLOQUEADO';
  end if;
  select * into cur from re_agencies where id = auth.uid();
  if found and cur.status in ('approved','suspended') then raise exception 'EMPRESA_YA_REGISTRADA'; end if;
  insert into re_agencies (id, legal_name, trade_name, tax_id, address, billing_email, contact_name, phone, website, license,
                           status, fee_share_pct, terms_version, terms_accepted_at)
  values (auth.uid(), btrim(p_legal_name), nullif(btrim(coalesce(p_trade_name, '')), ''), upper(replace(btrim(p_tax_id), ' ', '')),
          btrim(p_address), lower(btrim(p_billing_email)), btrim(p_contact_name), nullif(btrim(coalesce(p_phone, '')), ''),
          nullif(btrim(coalesce(p_website, '')), ''), nullif(btrim(coalesce(p_license, '')), ''),
          'pending', coalesce((select value::numeric from re_settings where key = 'agency_fee_share_pct' and value ~ '^[0-9]+(\.[0-9]+)?$'), 25),
          v_terms, now())
  on conflict (id) do update set
    legal_name = excluded.legal_name, trade_name = excluded.trade_name, tax_id = excluded.tax_id, address = excluded.address,
    billing_email = excluded.billing_email, contact_name = excluded.contact_name, phone = excluded.phone, website = excluded.website,
    license = excluded.license, status = 'pending', fee_share_pct = excluded.fee_share_pct,
    terms_version = excluded.terms_version, terms_accepted_at = now();
  return 'pending';
end $$;

-- Estado de la empresa y cómo pagar (las empresas no leen re_settings)
create or replace function re_agency_status()
returns table (status text, legal_name text, fee_share_pct numeric, vat_pct numeric, pay_days int, min_fee_pct numeric,
               payment_link text, bank_details text, terms_version text, current_terms text, overdue int)
language plpgsql stable security definer set search_path = public as $$
declare v_link text := nullif(re_setting('agency_payment_link'), '');
begin
  if v_link is null or v_link !~ '^https://' then v_link := re_setting('payment_link'); end if;
  if v_link !~ '^https://' then v_link := null; end if;
  return query
    select a.status, a.legal_name, a.fee_share_pct,
           coalesce((select value::numeric from re_settings where key = 'agency_vat_pct' and value ~ '^[0-9]+(\.[0-9]+)?$'), 21),
           re_setting_int('agency_pay_days', 7),
           coalesce((select value::numeric from re_settings where key = 'agency_min_fee_pct' and value ~ '^[0-9]+(\.[0-9]+)?$'), 0),
           v_link, nullif(re_setting('agency_bank_details'), ''), a.terms_version, re_setting('agency_terms_version'),
           (select count(*)::int from re_commissions c where c.owner_id = a.id and c.kind = 'agency' and c.status = 'due' and c.due_at < now())
    from re_agencies a where a.id = auth.uid();
end $$;

-- La empresa confirma un alquiler y declara sus honorarios de esta operación
create or replace function re_agency_confirm_rental(p_request uuid, p_fee_cents int)
returns uuid language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; l re_listings%rowtype; a re_agencies%rowtype;
        v_min numeric; v_vat numeric; v_base int; v_amount int; v_vatc int; v_link text; v_bank text; v_id uuid;
begin
  select * into r from re_requests q where q.id = p_request and q.owner_id = auth.uid() and q.status = 'accepted' for update;
  if not found then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  select * into l from re_listings x where x.id = r.listing_id for update;
  if l.agency_id is distinct from auth.uid() then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  select * into a from re_agencies x where x.id = auth.uid();
  if a.status is distinct from 'approved' then raise exception 'EMPRESA_NO_ACTIVA'; end if;
  if exists (select 1 from re_commissions c where c.owner_id = a.id and c.kind = 'agency' and c.status = 'due' and c.due_at < now()) then
    raise exception 'PAGOS_VENCIDOS';
  end if;
  if p_fee_cents is null or p_fee_cents < 1 or p_fee_cents > 100000000 then raise exception 'HONORARIOS_NO_VALIDOS'; end if;
  if exists (select 1 from re_requests o
             where o.listing_id = r.listing_id and o.id <> r.id and o.status = 'confirmed'
               and daterange(o.check_in, o.check_out, '[]') && daterange(r.check_in, r.check_out, '[]')) then
    raise exception 'FECHAS_OCUPADAS';
  end if;
  v_link := nullif(re_setting('agency_payment_link'), '');
  if v_link is null or v_link !~ '^https://' then v_link := re_setting('payment_link'); end if;
  if v_link !~ '^https://' then v_link := null; end if;
  v_bank := nullif(re_setting('agency_bank_details'), '');
  if v_link is null and v_bank is null then raise exception 'ENLACE_DE_PAGO_NO_CONFIGURADO'; end if;

  v_min := coalesce((select value::numeric from re_settings where key = 'agency_min_fee_pct' and value ~ '^[0-9]+(\.[0-9]+)?$'), 0);
  v_vat := coalesce((select value::numeric from re_settings where key = 'agency_vat_pct' and value ~ '^[0-9]+(\.[0-9]+)?$'), 21);
  v_base := greatest(p_fee_cents, round(r.total_cents * v_min / 100)::int);
  v_amount := round(v_base * a.fee_share_pct / 100)::int;
  v_vatc := round(v_amount * v_vat / 100)::int;

  update re_requests set status = 'confirmed' where id = r.id;
  update re_requests set status = 'declined'
   where listing_id = r.listing_id and id <> r.id and status in ('pending','accepted')
     and daterange(check_in, check_out, '[]') && daterange(r.check_in, r.check_out, '[]');
  update re_listings set first_rental_done = true where id = l.id;
  insert into re_commissions (request_id, owner_id, pct, amount_cents, status, pay_link, kind,
                              fee_declared_cents, base_cents, vat_pct, vat_cents, due_at, bank_details)
  values (r.id, r.owner_id, a.fee_share_pct, v_amount, case when v_amount > 0 then 'due' else 'waived' end, v_link, 'agency',
          p_fee_cents, v_base, v_vat, v_vatc, now() + make_interval(days => re_setting_int('agency_pay_days', 7)), v_bank)
  returning id into v_id;
  return v_id;
end $$;

-- El flujo normal de propietario no vale para anuncios de empresa
create or replace function re_confirm_rental(p_request uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; l re_listings%rowtype; v_pct numeric; v_amount int; v_id uuid; v_link text;
begin
  select * into r from re_requests q where q.id = p_request and q.owner_id = auth.uid() and q.status = 'accepted' for update;
  if not found then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  select * into l from re_listings x where x.id = r.listing_id for update;
  if l.agency_id is not null then raise exception 'CONFIRMACION_DE_EMPRESA'; end if;
  if exists (select 1 from re_requests o
             where o.listing_id = r.listing_id and o.id <> r.id and o.status = 'confirmed'
               and daterange(o.check_in, o.check_out, '[]') && daterange(r.check_in, r.check_out, '[]')) then
    raise exception 'FECHAS_OCUPADAS';
  end if;
  v_link := re_setting('payment_link');
  if v_link is null or v_link !~ '^https://' then raise exception 'ENLACE_DE_PAGO_NO_CONFIGURADO'; end if;
  v_pct := case when l.first_rental_done then re_setting('commission_next_pct')::numeric
                else re_setting('commission_first_pct')::numeric end;
  v_amount := round(r.total_cents * v_pct / 100)::int;
  update re_requests set status = 'confirmed' where id = r.id;
  update re_requests set status = 'declined'
   where listing_id = r.listing_id and id <> r.id and status in ('pending','accepted')
     and daterange(check_in, check_out, '[]') && daterange(r.check_in, r.check_out, '[]');
  update re_listings set first_rental_done = true where id = l.id;
  insert into re_commissions (request_id, owner_id, pct, amount_cents, status, pay_link)
  values (r.id, r.owner_id, v_pct, v_amount, case when v_amount > 0 then 'due' else 'waived' end, v_link)
  returning id into v_id;
  return v_id;
end $$;

-- ═══════════════════════════════════════════════════════════
-- Funciones del administrador
-- ═══════════════════════════════════════════════════════════
create or replace function re_admin_set_agency_status(p_agency uuid, p_status text, p_fee_pct numeric default null, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_status not in ('pending','approved','suspended','rejected') then raise exception 'ESTADO_NO_VALIDO'; end if;
  if p_fee_pct is not null and (p_fee_pct < 0 or p_fee_pct > 100) then raise exception 'PORCENTAJE_NO_VALIDO'; end if;
  update re_agencies set status = p_status,
         fee_share_pct = coalesce(p_fee_pct, fee_share_pct),
         admin_note = coalesce(left(p_note, 500), admin_note),
         approved_at = case when p_status = 'approved' then coalesce(approved_at, now()) else approved_at end
   where id = p_agency;
  if not found then raise exception 'EMPRESA_NO_ENCONTRADA'; end if;
  if p_status = 'approved' then
    update re_profiles set role = 'agency' where id = p_agency and role in ('guest','owner');
    -- Anuncios que publicó antes de ser aprobada → pasan a ser de la empresa
    update re_listings set agency_id = p_agency where owner_id = p_agency and agency_id is null;
  elsif p_status in ('suspended','rejected') then
    update re_listings set status = 'paused' where agency_id = p_agency and status in ('approved','pending');
  end if;
end $$;

-- Corregir los honorarios declarados tras una revisión (recalcula tu parte y el IVA)
create or replace function re_admin_adjust_commission(p_commission uuid, p_fee_cents int, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare c re_commissions%rowtype; v_amount int;
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  select * into c from re_commissions where id = p_commission and kind = 'agency' for update;
  if not found then raise exception 'COMISION_NO_ENCONTRADA'; end if;
  if p_fee_cents is null or p_fee_cents < 0 or p_fee_cents > 100000000 then raise exception 'HONORARIOS_NO_VALIDOS'; end if;
  v_amount := round(p_fee_cents * c.pct / 100)::int;
  update re_commissions set base_cents = p_fee_cents, amount_cents = v_amount,
         vat_cents = round(v_amount * vat_pct / 100)::int,
         status = case when status = 'paid' then 'paid' when v_amount > 0 then 'due' else 'waived' end,
         adjusted_note = left(coalesce(p_note, 'Ajustado por el administrador'), 300)
   where id = c.id;
end $$;

create or replace function re_admin_set_invoice(p_commission uuid, p_number text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  update re_commissions set invoice_number = nullif(left(btrim(coalesce(p_number, '')), 40), '') where id = p_commission;
end $$;

-- No aprobar anuncios de empresas suspendidas o rechazadas
create or replace function re_admin_set_listing_status(p_listing uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_status not in ('pending','approved','rejected','paused') then raise exception 'ESTADO_NO_VALIDO'; end if;
  if p_status = 'approved' and exists (select 1 from re_listings l join re_agencies a on a.id = l.agency_id
                                       where l.id = p_listing and a.status <> 'approved') then
    raise exception 'EMPRESA_NO_ACTIVA';
  end if;
  update re_listings set status = p_status where id = p_listing;
end $$;

-- Ajustes editables desde el panel (incluye los de empresas)
create or replace function re_admin_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_key not in ('commission_first_pct','commission_next_pct','payment_link','pro_payment_link',
                   'pro_price_cents','pro_contacts','free_contacts','free_visible_requests',
                   'require_registration_short_stay',
                   'agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct','agency_pay_days',
                   'agency_payment_link','agency_bank_details') then
    raise exception 'AJUSTE_NO_VALIDO';
  end if;
  if p_key in ('agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct') and (p_value !~ '^[0-9]+(\.[0-9]+)?$' or p_value::numeric > 100) then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'agency_pay_days' and (p_value !~ '^[0-9]+$' or p_value::int not between 1 and 90) then raise exception 'VALOR_NO_VALIDO'; end if;
  if p_key = 'agency_payment_link' and p_value <> '' and p_value !~ '^https://' then raise exception 'VALOR_NO_VALIDO'; end if;
  update re_settings set value = left(p_value, 300) where key = p_key;
end $$;

-- ── Permisos ──
revoke execute on function
  re_agency_apply(text, text, text, text, text, text, text, text, text, text), re_agency_status(),
  re_agency_confirm_rental(uuid, int), re_confirm_rental(uuid),
  re_admin_set_agency_status(uuid, text, numeric, text), re_admin_adjust_commission(uuid, int, text),
  re_admin_set_invoice(uuid, text), re_admin_set_listing_status(uuid, text), re_admin_set_setting(text, text)
  from public, anon;
grant execute on function
  re_agency_apply(text, text, text, text, text, text, text, text, text, text), re_agency_status(),
  re_agency_confirm_rental(uuid, int), re_confirm_rental(uuid),
  re_admin_set_agency_status(uuid, text, numeric, text), re_admin_adjust_commission(uuid, int, text),
  re_admin_set_invoice(uuid, text), re_admin_set_listing_status(uuid, text), re_admin_set_setting(text, text)
  to authenticated;
revoke execute on function re_listing_agency(), re_pro_not_agency() from public, anon, authenticated;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Espacios para eventos
-- Ejecutar DESPUÉS de install.sql (y de 04_empresas.sql). Se puede repetir.
-- Usa la misma tabla re_listings con kind = 'event' y price_unit = 'event'.
-- Mismo flujo que las habitaciones: revisión, solicitud, chat, confirmación y comisión.
-- ═══════════════════════════════════════════════════════════

alter table re_listings
  add column if not exists venue_type     text check (venue_type is null or venue_type in ('finca','salon','terraza','loft','restaurante','hotel','otro')),
  add column if not exists event_types    text[] not null default '{}'
    check (event_types <@ array['boda','empresa','fiesta','cena','cumple','rodaje']::text[]),
  add column if not exists event_features text[] not null default '{}'
    check (event_features <@ array['catering','cocina','exterior','parking','sonido','accesible','wifi','clima','mobiliario','alojamiento','piscina','sin_horario']::text[]);

grant update (venue_type, event_types, event_features) on re_listings to authenticated;

-- Reglas propias de los espacios
create or replace function re_event_rules() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.kind = 'event' then
    if new.price_unit is distinct from 'event' then raise exception 'PRECIO_POR_EVENTO' using errcode = 'P0001'; end if;
    if new.capacity is null then raise exception 'AFORO_OBLIGATORIO' using errcode = 'P0001'; end if;
    if cardinality(new.event_types) = 0 then raise exception 'TIPO_DE_EVENTO_OBLIGATORIO' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;
drop trigger if exists re_event_rules on re_listings;
create trigger re_event_rules before insert or update on re_listings
  for each row execute function re_event_rules();

-- Una solicitud no puede superar el aforo del espacio
create or replace function re_request_capacity() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_cap int; v_kind text;
begin
  select l.capacity, l.kind into v_cap, v_kind from re_listings l where l.id = new.listing_id;
  if v_kind = 'event' and v_cap is not null and new.guests > v_cap then raise exception 'AFORO_SUPERADO'; end if;
  return new;
end $$;
drop trigger if exists re_request_capacity on re_requests;
create trigger re_request_capacity before insert on re_requests
  for each row execute function re_request_capacity();

revoke execute on function re_event_rules(), re_request_capacity() from public, anon, authenticated;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Avisos (en la web y, si se configura, por correo)
-- Ejecutar DESPUÉS de install.sql, 04_empresas.sql y 05_eventos.sql. Se puede repetir.
--
--  · Cada hecho importante crea una fila en re_notifications para quien debe enterarse.
--  · La web los muestra en Mi cuenta → Avisos.
--  · El correo es opcional: la función supabase/functions/avisos los envía con Resend
--    (ver LEEME.md). Los avisos nunca incluyen datos de contacto de nadie.
-- ═══════════════════════════════════════════════════════════

create table if not exists re_notifications (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  kind       text not null,
  title      text not null check (char_length(title) <= 140),
  body       text check (body is null or char_length(body) <= 400),
  link       text check (link is null or link ~ '^[a-z0-9_.-]+\.html([?#][A-Za-z0-9_=&#.%-]*)?$'),
  read_at    timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists re_notifications_user on re_notifications (user_id, created_at desc);
alter table re_notifications enable row level security;
drop policy if exists "avisos propios" on re_notifications;
create policy "avisos propios" on re_notifications for select using (user_id = auth.uid());
revoke all on re_notifications from anon, authenticated;
grant select on re_notifications to authenticated;

-- ── Helpers internos ──
create or replace function re_notify(p_user uuid, p_kind text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into re_notifications (user_id, kind, title, body, link)
  select p_user, p_kind, left(p_title, 140), left(p_body, 400), p_link where p_user is not null;
$$;
create or replace function re_notify_admins(p_kind text, p_title text, p_body text)
returns void language sql security definer set search_path = public as $$
  insert into re_notifications (user_id, kind, title, body, link)
  select p.id, p_kind, left(p_title, 140), left(p_body, 400), null from re_profiles p where p.role = 'admin';
$$;
create or replace function re_listing_title(p_listing uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select title from re_listings where id = p_listing), 'tu anuncio')
$$;

-- ── Solicitudes ──
create or replace function re_tg_request_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform re_notify(new.owner_id, 'request_new', 'Nueva solicitud para «' || re_listing_title(new.listing_id) || '»',
                    'Entra en Mi cuenta para verla y responder.', 'cuenta.html');
  return new;
end $$;
drop trigger if exists re_tg_request_insert on re_requests;
create trigger re_tg_request_insert after insert on re_requests for each row execute function re_tg_request_insert();

create or replace function re_tg_request_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text := re_listing_title(new.listing_id);
begin
  if new.status = old.status then return new; end if;
  if new.status = 'accepted' then
    perform re_notify(new.guest_id, 'request_accepted', 'Han aceptado tu solicitud para «' || t || '»', 'Ya podéis hablar por el chat.', 'cuenta.html#chats');
  elsif new.status = 'declined' then
    perform re_notify(new.guest_id, 'request_declined', 'Tu solicitud para «' || t || '» no ha sido aceptada', 'Hay más opciones esperándote.', 'habitaciones.html');
  elsif new.status = 'confirmed' then
    perform re_notify(new.guest_id, 'request_confirmed', 'Reserva confirmada: «' || t || '»', 'Ya puedes ver la dirección en Mi cuenta.', 'cuenta.html');
  end if;
  return new;
end $$;
drop trigger if exists re_tg_request_status on re_requests;
create trigger re_tg_request_status after update of status on re_requests for each row execute function re_tg_request_status();

-- ── Mensajes (uno por conversación mientras no se lea) ──
create or replace function re_tg_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; v_to uuid; v_link text := 'cuenta.html#chats';
begin
  select * into r from re_requests where id = new.request_id;
  v_to := case when new.sender_id = r.owner_id then r.guest_id else r.owner_id end;
  if exists (select 1 from re_notifications n where n.user_id = v_to and n.kind = 'message' and n.read_at is null
             and n.body = 'Conversación ' || left(r.id::text, 8)) then
    return new;
  end if;
  perform re_notify(v_to, 'message', 'Nuevo mensaje sobre «' || re_listing_title(r.listing_id) || '»', 'Conversación ' || left(r.id::text, 8), v_link);
  return new;
end $$;
drop trigger if exists re_tg_message on re_messages;
create trigger re_tg_message after insert on re_messages for each row execute function re_tg_message();

-- ── Comisiones ──
create or replace function re_tg_commission() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_total int := new.amount_cents + coalesce(new.vat_cents, 0);
begin
  if tg_op = 'INSERT' and new.status = 'due' then
    perform re_notify(new.owner_id, 'commission_due', 'Pago pendiente: ' || replace(to_char(v_total / 100.0, 'FM999999990.00'), '.', ',') || ' €',
                      'Corresponde a un alquiler que has confirmado. Lo tienes en Mi cuenta → Mis anuncios.', 'cuenta.html');
  elsif tg_op = 'UPDATE' and new.reported_at is distinct from old.reported_at and new.reported_at is not null then
    perform re_notify_admins('admin_payment', 'Pago avisado: ' || replace(to_char(v_total / 100.0, 'FM999999990.00'), '.', ',') || ' €',
                             'Referencia: ' || coalesce(new.reference, '—') || '. Compruébalo y márcalo como cobrado.');
  elsif tg_op = 'UPDATE' and new.status = 'paid' and old.status <> 'paid' then
    perform re_notify(new.owner_id, 'commission_paid', 'Hemos recibido tu pago', 'Gracias. Ya no tienes nada pendiente por esta operación.', 'cuenta.html');
  end if;
  return new;
end $$;
drop trigger if exists re_tg_commission on re_commissions;
create trigger re_tg_commission after insert or update on re_commissions for each row execute function re_tg_commission();

-- ── Anuncios ──
create or replace function re_tg_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform re_notify_admins('admin_listing', 'Nuevo anuncio por revisar: «' || new.title || '»', new.city);
  elsif new.status is distinct from old.status then
    if new.status = 'approved' then
      perform re_notify(new.owner_id, 'listing_approved', 'Tu anuncio «' || new.title || '» ya está publicado', 'Te avisaremos cuando llegue una solicitud.', 'ficha.html?id=' || new.id);
    elsif new.status = 'rejected' then
      perform re_notify(new.owner_id, 'listing_rejected', 'Tu anuncio «' || new.title || '» no ha sido aprobado', 'Revisa que cumpla las normas y vuelve a publicarlo.', 'cuenta.html');
    elsif new.status = 'paused' then
      perform re_notify(new.owner_id, 'listing_paused', 'Tu anuncio «' || new.title || '» está pausado', null, 'cuenta.html');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists re_tg_listing on re_listings;
create trigger re_tg_listing after insert or update of status on re_listings for each row execute function re_tg_listing();

-- ── Pro ──
create or replace function re_tg_pro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.reported_at is distinct from old.reported_at and new.reported_at is not null then
    perform re_notify_admins('admin_pro', 'Pago de Pro avisado', 'Referencia: ' || coalesce(new.reference, '—') || '. Actívalo cuando lo compruebes.');
  elsif tg_op = 'UPDATE' and new.status = 'active' and old.status <> 'active' then
    perform re_notify(new.owner_id, 'pro_active', 'ROOMSDELUXE Pro activado', 'Ya ves todas las solicitudes de «' || re_listing_title(new.listing_id) || '».', 'cuenta.html');
  end if;
  return new;
end $$;
drop trigger if exists re_tg_pro on re_pro;
create trigger re_tg_pro after update on re_pro for each row execute function re_tg_pro();

-- ── Avisos de usuarios (denuncias) ──
create or replace function re_tg_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform re_notify_admins('admin_report', 'Denuncia sobre «' || re_listing_title(new.listing_id) || '»', new.reason);
  return new;
end $$;
drop trigger if exists re_tg_report on re_reports;
create trigger re_tg_report after insert on re_reports for each row execute function re_tg_report();

-- ── Empresas ──
create or replace function re_tg_agency() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or (new.status = 'pending' and old.status is distinct from 'pending') then
    perform re_notify_admins('admin_agency', 'Empresa por aprobar: ' || new.legal_name, new.tax_id);
  elsif new.status is distinct from old.status then
    if new.status = 'approved' then
      perform re_notify(new.id, 'agency_approved', 'Tu empresa está aprobada', 'Ya puedes publicar anuncios.', 'empresas.html');
    elsif new.status = 'suspended' then
      perform re_notify(new.id, 'agency_suspended', 'Tu cuenta de empresa está suspendida', 'Revisa los pagos pendientes en Mi cuenta.', 'cuenta.html');
    elsif new.status = 'rejected' then
      perform re_notify(new.id, 'agency_rejected', 'Tu alta de empresa no ha sido aprobada', 'Puedes corregir los datos y volver a enviarla.', 'empresas.html');
    end if;
  end if;
  return new;
end $$;
drop trigger if exists re_tg_agency on re_agencies;
create trigger re_tg_agency after insert or update of status on re_agencies for each row execute function re_tg_agency();

-- ── Lo que llama la web ──
create or replace function re_mark_notifications_read(p_ids bigint[] default null)
returns void language sql security definer set search_path = public as $$
  update re_notifications set read_at = now()
   where user_id = auth.uid() and read_at is null and (p_ids is null or id = any(p_ids));
$$;

revoke execute on function re_notify(uuid, text, text, text, text), re_notify_admins(text, text, text), re_listing_title(uuid),
  re_tg_request_insert(), re_tg_request_status(), re_tg_message(), re_tg_commission(), re_tg_listing(), re_tg_pro(), re_tg_report(), re_tg_agency()
  from public, anon, authenticated;
revoke execute on function re_mark_notifications_read(bigint[]) from public, anon;
grant execute on function re_mark_notifications_read(bigint[]) to authenticated;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Colaboraciones (hoteles, hostales…) y Novedades para usuarios
-- Ejecutar DESPUÉS de 01 a 06. Se puede repetir.
--
--  · Colaboraciones: cualquiera (sin cuenta) envía el formulario de nexo/colaboraciones.html.
--    Solo el administrador lo ve. Te llega un aviso (y correo, si lo activaste en 06).
--    El número de WhatsApp se guarda en re_settings (whatsapp_number), no en el código.
--  · Novedades: el administrador publica noticias que los usuarios ven en Mi cuenta → Inicio.
-- ═══════════════════════════════════════════════════════════

insert into re_settings (key, value) values ('whatsapp_number', '') on conflict (key) do nothing;

-- Número de WhatsApp para el botón público (solo dígitos; vacío = sin botón)
create or replace function re_public_contact()
returns table (whatsapp text) language sql stable security definer set search_path = public as $$
  select case when coalesce(re_setting('whatsapp_number'), '') ~ '^[0-9]{8,15}$' then re_setting('whatsapp_number') else null end
$$;
revoke execute on function re_public_contact() from public;
grant execute on function re_public_contact() to anon, authenticated;

-- ── Solicitudes de colaboración ──
create table if not exists re_partner_leads (
  id            bigint generated always as identity primary key,
  business_name text not null check (char_length(business_name) between 2 and 120),
  business_type text not null check (business_type in ('hotel','hostal','apartamentos','casa_rural','coliving','eventos','otro')),
  city          text not null check (char_length(city) between 2 and 60),
  rooms         int  check (rooms is null or rooms between 1 and 5000),
  contact_name  text not null check (char_length(contact_name) between 2 and 80),
  email         text not null check (char_length(email) <= 120 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone         text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  website       text check (website is null or (website ~ '^https?://' and char_length(website) <= 200)),
  message       text check (message is null or char_length(message) <= 1000),
  status        text not null default 'new' check (status in ('new','contacted','in_progress','won','lost')),
  admin_note    text check (admin_note is null or char_length(admin_note) <= 1000),
  user_id       uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists re_partner_leads_created on re_partner_leads (created_at desc);
alter table re_partner_leads enable row level security;
drop policy if exists "colaboraciones: solo admin" on re_partner_leads;
create policy "colaboraciones: solo admin" on re_partner_leads for select using (re_is_admin());
revoke all on re_partner_leads from anon, authenticated;
grant select on re_partner_leads to authenticated;   -- RLS: solo admin

-- Alta pública con límites contra abusos. p_trap es un campo oculto que solo rellenan los robots.
create or replace function re_partner_apply(
  p_business_name text, p_business_type text, p_city text, p_rooms int, p_contact_name text,
  p_email text, p_phone text, p_website text, p_message text, p_trap text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s().-]', '', 'g');
        v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if coalesce(p_trap, '') <> '' then return 'ok'; end if;                          -- robot: no se guarda
  if (select count(*) from re_partner_leads where created_at > now() - interval '1 day') >= 200 then
    raise exception 'DEMASIADAS_SOLICITUDES';
  end if;
  if (select count(*) from re_partner_leads where email = v_email and created_at > now() - interval '1 day') >= 3 then
    raise exception 'YA_RECIBIDA';
  end if;
  insert into re_partner_leads (business_name, business_type, city, rooms, contact_name, email, phone, website, message, user_id)
  values (btrim(p_business_name), p_business_type, btrim(p_city), p_rooms, btrim(p_contact_name), v_email, v_phone,
          nullif(btrim(coalesce(p_website, '')), ''), nullif(left(btrim(coalesce(p_message, '')), 1000), ''), auth.uid());
  return 'ok';
end $$;
revoke execute on function re_partner_apply(text, text, text, int, text, text, text, text, text, text) from public;
grant execute on function re_partner_apply(text, text, text, int, text, text, text, text, text, text) to anon, authenticated;

create or replace function re_admin_set_lead(p_lead bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_status not in ('new','contacted','in_progress','won','lost') then raise exception 'ESTADO_NO_VALIDO'; end if;
  update re_partner_leads set status = p_status, admin_note = coalesce(left(p_note, 1000), admin_note), updated_at = now() where id = p_lead;
end $$;
revoke execute on function re_admin_set_lead(bigint, text, text) from public, anon;
grant execute on function re_admin_set_lead(bigint, text, text) to authenticated;

-- Aviso al administrador (usa 06_avisos.sql si está instalado)
create or replace function re_tg_partner_lead() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if to_regprocedure('re_notify_admins(text,text,text)') is not null then
    execute 'select re_notify_admins($1, $2, $3)'
      using 'admin_partner', 'Nueva colaboración: ' || new.business_name, new.city || coalesce(' · ' || new.rooms || ' habitaciones', '');
  end if;
  return new;
end $$;
drop trigger if exists re_tg_partner_lead on re_partner_leads;
create trigger re_tg_partner_lead after insert on re_partner_leads for each row execute function re_tg_partner_lead();
revoke execute on function re_tg_partner_lead() from public, anon, authenticated;

-- ── Novedades para los usuarios (Mi cuenta → Inicio) ──
create table if not exists re_news (
  id         bigint generated always as identity primary key,
  title      text not null check (char_length(title) between 3 and 90),
  body       text check (body is null or char_length(body) <= 600),
  link       text check (link is null or link ~ '^[a-z0-9_.-]+\.html([?#][A-Za-z0-9_=&#.%-]*)?$'),
  link_label text check (link_label is null or char_length(link_label) <= 30),
  audience   text not null default 'all' check (audience in ('all','guests','owners')),
  published  boolean not null default true,
  pinned     boolean not null default false,
  created_at timestamptz not null default now()
);
alter table re_news enable row level security;
drop policy if exists "novedades: publicadas" on re_news;
create policy "novedades: publicadas" on re_news for select using (published or re_is_admin());
revoke all on re_news from anon, authenticated;
grant select on re_news to authenticated;

create or replace function re_admin_save_news(p_id bigint, p_title text, p_body text, p_link text, p_link_label text,
                                              p_audience text, p_published boolean, p_pinned boolean)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_id is null then
    insert into re_news (title, body, link, link_label, audience, published, pinned)
    values (btrim(p_title), nullif(btrim(coalesce(p_body, '')), ''), nullif(btrim(coalesce(p_link, '')), ''), nullif(btrim(coalesce(p_link_label, '')), ''),
            coalesce(p_audience, 'all'), coalesce(p_published, true), coalesce(p_pinned, false))
    returning id into v_id;
  else
    update re_news set title = btrim(p_title), body = nullif(btrim(coalesce(p_body, '')), ''), link = nullif(btrim(coalesce(p_link, '')), ''),
           link_label = nullif(btrim(coalesce(p_link_label, '')), ''), audience = coalesce(p_audience, 'all'),
           published = coalesce(p_published, true), pinned = coalesce(p_pinned, false)
     where id = p_id returning id into v_id;
  end if;
  return v_id;
end $$;
create or replace function re_admin_delete_news(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  delete from re_news where id = p_id;
end $$;
revoke execute on function re_admin_save_news(bigint, text, text, text, text, text, boolean, boolean), re_admin_delete_news(bigint) from public, anon;
grant execute on function re_admin_save_news(bigint, text, text, text, text, text, boolean, boolean), re_admin_delete_news(bigint) to authenticated;

-- ── Ajustes editables desde el panel (añade el WhatsApp) ──
create or replace function re_admin_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_key not in ('commission_first_pct','commission_next_pct','payment_link','pro_payment_link',
                   'pro_price_cents','pro_contacts','free_contacts','free_visible_requests',
                   'require_registration_short_stay',
                   'agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct','agency_pay_days',
                   'agency_payment_link','agency_bank_details','whatsapp_number') then
    raise exception 'AJUSTE_NO_VALIDO';
  end if;
  if p_key in ('agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct') and (p_value !~ '^[0-9]+(\.[0-9]+)?$' or p_value::numeric > 100) then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'agency_pay_days' and (p_value !~ '^[0-9]+$' or p_value::int not between 1 and 90) then raise exception 'VALOR_NO_VALIDO'; end if;
  if p_key = 'agency_payment_link' and p_value <> '' and p_value !~ '^https://' then raise exception 'VALOR_NO_VALIDO'; end if;
  if p_key = 'whatsapp_number' then
    p_value := regexp_replace(p_value, '[\s()+.-]', '', 'g');
    if p_value <> '' and p_value !~ '^[0-9]{8,15}$' then raise exception 'VALOR_NO_VALIDO'; end if;
  end if;
  update re_settings set value = left(p_value, 300) where key = p_key;
end $$;
revoke execute on function re_admin_set_setting(text, text) from public, anon;
grant execute on function re_admin_set_setting(text, text) to authenticated;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — CRM en la cuenta del administrador
-- Ejecutar DESPUÉS de 01 a 07. Se puede repetir.
--
--  · nexo/crm/ guarda aquí sus datos (propietarios, buscadores, habitaciones, tareas
--    y plantillas) como un único documento. Solo los administradores lo leen y lo escriben.
--  · version evita que dos pestañas o dispositivos se pisen: si alguien guardó antes,
--    el guardado se rechaza (CRM_CONFLICTO) y la web carga la versión más reciente.
-- ═══════════════════════════════════════════════════════════

create table if not exists re_crm_store (
  id         text primary key default 'main' check (id = 'main'),
  data       jsonb not null,
  version    int  not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table re_crm_store enable row level security;
drop policy if exists "crm: solo admin" on re_crm_store;
create policy "crm: solo admin" on re_crm_store for select using (re_is_admin());
revoke all on re_crm_store from anon, authenticated;
grant select on re_crm_store to authenticated;   -- RLS: solo admin; los cambios, solo por las funciones

-- Leer el CRM (version 0 = aún no hay datos guardados)
create or replace function re_admin_crm_get()
returns table (data jsonb, version int, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if not exists (select 1 from re_crm_store where id = 'main') then
    return query select null::jsonb, 0, null::timestamptz; return;
  end if;
  return query select s.data, s.version, s.updated_at from re_crm_store s where s.id = 'main';
end $$;

-- Guardar el CRM. p_version = la versión que tenía la web al cargar.
create or replace function re_admin_crm_save(p_data jsonb, p_version int)
returns int language plpgsql security definer set search_path = public as $$
declare v_cur int;
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or coalesce((p_data ->> 'ver')::int, 0) <> 1 then raise exception 'CRM_NO_VALIDO'; end if;
  if pg_column_size(p_data) > 5 * 1024 * 1024 then raise exception 'CRM_DEMASIADO_GRANDE'; end if;
  select version into v_cur from re_crm_store where id = 'main' for update;
  if not found then
    if coalesce(p_version, 0) <> 0 then raise exception 'CRM_CONFLICTO'; end if;
    insert into re_crm_store (id, data, version, updated_by) values ('main', p_data, 1, auth.uid());
    return 1;
  end if;
  if v_cur <> coalesce(p_version, -1) then raise exception 'CRM_CONFLICTO'; end if;
  update re_crm_store set data = p_data, version = v_cur + 1, updated_at = now(), updated_by = auth.uid() where id = 'main';
  return v_cur + 1;
end $$;

revoke execute on function re_admin_crm_get(), re_admin_crm_save(jsonb, int) from public, anon;
grant execute on function re_admin_crm_get(), re_admin_crm_save(jsonb, int) to authenticated;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Captación: entrada automática al CRM, página para propietarios
-- y programa «Recomienda y gana»
-- Ejecutar DESPUÉS de 01 a 07. Incluye 08 (CRM en tu cuenta). Se puede repetir.
--
--  · Cada registro, anuncio nuevo y solicitud de colaboración deja una ficha en
--    re_crm_inbox. Al abrir el CRM, entran solas como contactos con su tarea.
--    Solo personas que han dado sus datos a la plataforma: nada de terceros.
--  · re_partner_leads guarda de dónde llega cada persona (utm_source) y quién la recomendó.
--  · Recomendaciones: cada usuario tiene un código; si alguien se registra con él y publica
--    un anuncio aprobado, cuenta como recomendación conseguida. La recompensa la decides tú
--    (ajuste referral_reward) y la marcas como entregada en el panel.
-- ═══════════════════════════════════════════════════════════

-- ── 1. CRM en la cuenta del administrador (lo mismo que 08_crm.sql) ──
create table if not exists re_crm_store (
  id         text primary key default 'main' check (id = 'main'),
  data       jsonb not null,
  version    int  not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table re_crm_store enable row level security;
drop policy if exists "crm: solo admin" on re_crm_store;
create policy "crm: solo admin" on re_crm_store for select using (re_is_admin());
revoke all on re_crm_store from anon, authenticated;
grant select on re_crm_store to authenticated;

create or replace function re_admin_crm_get()
returns table (data jsonb, version int, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if not exists (select 1 from re_crm_store where id = 'main') then
    return query select null::jsonb, 0, null::timestamptz; return;
  end if;
  return query select s.data, s.version, s.updated_at from re_crm_store s where s.id = 'main';
end $$;

create or replace function re_admin_crm_save(p_data jsonb, p_version int)
returns int language plpgsql security definer set search_path = public as $$
declare v_cur int;
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or coalesce((p_data ->> 'ver')::int, 0) <> 1 then raise exception 'CRM_NO_VALIDO'; end if;
  if pg_column_size(p_data) > 5 * 1024 * 1024 then raise exception 'CRM_DEMASIADO_GRANDE'; end if;
  select version into v_cur from re_crm_store where id = 'main' for update;
  if not found then
    if coalesce(p_version, 0) <> 0 then raise exception 'CRM_CONFLICTO'; end if;
    insert into re_crm_store (id, data, version, updated_by) values ('main', p_data, 1, auth.uid());
    return 1;
  end if;
  if v_cur <> coalesce(p_version, -1) then raise exception 'CRM_CONFLICTO'; end if;
  update re_crm_store set data = p_data, version = v_cur + 1, updated_at = now(), updated_by = auth.uid() where id = 'main';
  return v_cur + 1;
end $$;
revoke execute on function re_admin_crm_get(), re_admin_crm_save(jsonb, int) from public, anon;
grant execute on function re_admin_crm_get(), re_admin_crm_save(jsonb, int) to authenticated;

-- ── 2. Bandeja de entrada del CRM ──
create table if not exists re_crm_inbox (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('signup','listing','partner')),
  ref         text not null,          -- id del origen, para no duplicar
  payload     jsonb not null,
  created_at  timestamptz not null default now(),
  imported_at timestamptz,
  unique (kind, ref)
);
alter table re_crm_inbox enable row level security;
drop policy if exists "bandeja crm: solo admin" on re_crm_inbox;
create policy "bandeja crm: solo admin" on re_crm_inbox for select using (re_is_admin());
revoke all on re_crm_inbox from anon, authenticated;
grant select on re_crm_inbox to authenticated;

create or replace function re_crm_push(p_kind text, p_ref text, p_payload jsonb)
returns void language sql security definer set search_path = public as $$
  insert into re_crm_inbox (kind, ref, payload) values (p_kind, p_ref, jsonb_strip_nulls(p_payload)) on conflict (kind, ref) do nothing;
$$;

create or replace function re_admin_crm_inbox()
returns table (id bigint, kind text, payload jsonb, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  return query select i.id, i.kind, i.payload, i.created_at from re_crm_inbox i where i.imported_at is null order by i.id limit 500;
end $$;
create or replace function re_admin_crm_inbox_done(p_ids bigint[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  update re_crm_inbox set imported_at = now() where id = any(p_ids) and imported_at is null;
end $$;
revoke execute on function re_crm_push(text, text, jsonb) from public, anon, authenticated;
revoke execute on function re_admin_crm_inbox(), re_admin_crm_inbox_done(bigint[]) from public, anon;
grant execute on function re_admin_crm_inbox(), re_admin_crm_inbox_done(bigint[]) to authenticated;

-- ── 3. Recomendaciones: código propio y quién te recomendó ──
alter table re_profiles
  add column if not exists ref_code    text,
  add column if not exists referred_by uuid references auth.users(id) on delete set null,
  add column if not exists ref_rewards int not null default 0 check (ref_rewards >= 0);
create unique index if not exists re_profiles_ref_code on re_profiles (ref_code) where ref_code is not null;

insert into re_settings (key, value) values ('referral_reward', '') on conflict (key) do nothing;

create or replace function re_ref_new_code() returns text
language plpgsql volatile set search_path = public as $$
declare c text;
begin
  loop
    c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 7));
    exit when char_length(c) = 7 and not exists (select 1 from re_profiles where ref_code = c);
  end loop;
  return c;
end $$;

-- Al crearse el perfil: anota quién le recomendó (código guardado al registrarse)
create or replace function re_tg_profile_ref() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_code text; v_ref uuid;
begin
  select upper(btrim(raw_user_meta_data ->> 'ref')) into v_code from auth.users where id = new.id;
  if v_code ~ '^[A-Z0-9]{6,10}$' then
    select p.id into v_ref from re_profiles p where p.ref_code = v_code and p.id <> new.id;
    if v_ref is not null then new.referred_by := v_ref; end if;
  end if;
  return new;
end $$;
drop trigger if exists re_tg_profile_ref on re_profiles;
create trigger re_tg_profile_ref before insert on re_profiles for each row execute function re_tg_profile_ref();

-- El usuario: su enlace y cómo va
create or replace function re_my_referral()
returns table (code text, invited int, qualified int, reward text)
language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  if auth.uid() is null then raise exception 'LOGIN_REQUERIDO'; end if;
  select ref_code into v_code from re_profiles where id = auth.uid();
  if not found then raise exception 'LOGIN_REQUERIDO'; end if;
  if v_code is null then
    v_code := re_ref_new_code();
    update re_profiles set ref_code = v_code where id = auth.uid();
  end if;
  return query select v_code,
    (select count(*)::int from re_profiles p where p.referred_by = auth.uid()),
    (select count(distinct p.id)::int from re_profiles p join re_listings l on l.owner_id = p.id and l.status = 'approved' where p.referred_by = auth.uid()),
    nullif(btrim(coalesce(re_setting('referral_reward'), '')), '');
end $$;
revoke execute on function re_my_referral() from public, anon;
grant execute on function re_my_referral() to authenticated;
revoke execute on function re_ref_new_code(), re_tg_profile_ref() from public, anon, authenticated;

-- Datos públicos para las páginas de captación
create or replace function re_public_info()
returns table (whatsapp text, referral_reward text) language sql stable security definer set search_path = public as $$
  select case when coalesce(re_setting('whatsapp_number'), '') ~ '^[0-9]{8,15}$' then re_setting('whatsapp_number') else null end,
         nullif(btrim(coalesce(re_setting('referral_reward'), '')), '')
$$;
revoke execute on function re_public_info() from public;
grant execute on function re_public_info() to anon, authenticated;

-- Panel: quién recomienda y cuántas recompensas lleva entregadas
create or replace function re_admin_referrals()
returns table (user_id uuid, name text, email text, code text, invited int, qualified int, rewarded int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  return query
    select r.id, coalesce(nullif(r.full_name, ''), u.raw_user_meta_data ->> 'display_name', split_part(u.email, '@', 1))::text, u.email::text, r.ref_code,
           (select count(*)::int from re_profiles p where p.referred_by = r.id),
           (select count(distinct p.id)::int from re_profiles p join re_listings l on l.owner_id = p.id and l.status = 'approved' where p.referred_by = r.id),
           r.ref_rewards
    from re_profiles r join auth.users u on u.id = r.id
    where exists (select 1 from re_profiles p where p.referred_by = r.id)
    order by 6 desc, 5 desc;
end $$;
create or replace function re_admin_reward(p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  update re_profiles set ref_rewards = ref_rewards + 1 where id = p_user;
end $$;
revoke execute on function re_admin_referrals(), re_admin_reward(uuid) from public, anon;
grant execute on function re_admin_referrals(), re_admin_reward(uuid) to authenticated;

-- ── 4. Solicitudes de colaboración: propietarios particulares, origen y recomendación ──
alter table re_partner_leads
  add column if not exists source   text check (source is null or char_length(source) <= 80),
  add column if not exists ref_code text check (ref_code is null or ref_code ~ '^[A-Z0-9]{6,10}$');
alter table re_partner_leads drop constraint if exists re_partner_leads_business_type_check;
alter table re_partner_leads add constraint re_partner_leads_business_type_check
  check (business_type in ('propietario','hotel','hostal','apartamentos','casa_rural','coliving','eventos','otro'));

drop function if exists re_partner_apply(text, text, text, int, text, text, text, text, text, text);
create or replace function re_partner_apply(
  p_business_name text, p_business_type text, p_city text, p_rooms int, p_contact_name text,
  p_email text, p_phone text, p_website text, p_message text, p_trap text default null,
  p_source text default null, p_ref text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s().-]', '', 'g');
        v_email text := lower(btrim(coalesce(p_email, '')));
        v_ref   text := upper(btrim(coalesce(p_ref, '')));
        v_src   text := left(regexp_replace(coalesce(p_source, ''), '[^A-Za-z0-9 _./-]', '', 'g'), 80);
begin
  if coalesce(p_trap, '') <> '' then return 'ok'; end if;
  if (select count(*) from re_partner_leads where created_at > now() - interval '1 day') >= 200 then raise exception 'DEMASIADAS_SOLICITUDES'; end if;
  if (select count(*) from re_partner_leads where (email = v_email or phone = v_phone) and created_at > now() - interval '1 day') >= 3 then raise exception 'YA_RECIBIDA'; end if;
  insert into re_partner_leads (business_name, business_type, city, rooms, contact_name, email, phone, website, message, user_id, source, ref_code)
  values (btrim(p_business_name), p_business_type, btrim(p_city), p_rooms, btrim(p_contact_name), v_email, v_phone,
          nullif(btrim(coalesce(p_website, '')), ''), nullif(left(btrim(coalesce(p_message, '')), 1000), ''), auth.uid(),
          nullif(v_src, ''), case when v_ref ~ '^[A-Z0-9]{6,10}$' and exists (select 1 from re_profiles where ref_code = v_ref) then v_ref end);
  return 'ok';
end $$;
revoke execute on function re_partner_apply(text, text, text, int, text, text, text, text, text, text, text, text) from public;
grant execute on function re_partner_apply(text, text, text, int, text, text, text, text, text, text, text, text) to anon, authenticated;

-- ── 5. Lo que llega solo al CRM ──
create or replace function re_tg_crm_signup() returns trigger
language plpgsql security definer set search_path = public as $$
declare u auth.users%rowtype;
begin
  select * into u from auth.users where id = new.id;
  if found and new.role <> 'admin' then
    perform re_crm_push('signup', new.id::text, jsonb_build_object(
      'user_id', new.id, 'email', u.email, 'name', u.raw_user_meta_data ->> 'display_name',
      'source', u.raw_user_meta_data ->> 'src', 'referred', new.referred_by is not null, 'at', coalesce(u.created_at, now())));
  end if;
  return new;
end $$;
drop trigger if exists re_tg_crm_signup on re_profiles;
create trigger re_tg_crm_signup after insert on re_profiles for each row execute function re_tg_crm_signup();

create or replace function re_tg_crm_listing() returns trigger
language plpgsql security definer set search_path = public as $$
declare u auth.users%rowtype; p re_profiles%rowtype; j jsonb := to_jsonb(new);
begin
  select * into u from auth.users where id = new.owner_id;
  select * into p from re_profiles where id = new.owner_id;
  if p.role = 'admin' then return new; end if;
  perform re_crm_push('listing', new.id::text, jsonb_build_object(
    'listing_id', new.id, 'owner_id', new.owner_id, 'email', u.email,
    'name', coalesce(nullif(p.full_name, ''), u.raw_user_meta_data ->> 'display_name'), 'phone', p.phone,
    'title', new.title, 'kind', new.kind, 'city', new.city, 'zone', new.zone,
    'price_cents', new.price_cents, 'price_unit', new.price_unit, 'min_stay_nights', new.min_stay_nights,
    'available_from', j ->> 'available_from', 'advertiser', j ->> 'advertiser_type', 'company', j ->> 'trader_name', 'at', new.created_at));
  return new;
end $$;
drop trigger if exists re_tg_crm_listing on re_listings;
create trigger re_tg_crm_listing after insert on re_listings for each row execute function re_tg_crm_listing();

create or replace function re_tg_crm_partner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform re_crm_push('partner', new.id::text, jsonb_build_object(
    'lead_id', new.id, 'business_name', new.business_name, 'business_type', new.business_type, 'city', new.city, 'rooms', new.rooms,
    'name', new.contact_name, 'email', new.email, 'phone', new.phone, 'website', new.website, 'message', new.message,
    'source', new.source, 'referred', new.ref_code is not null, 'at', new.created_at));
  return new;
end $$;
drop trigger if exists re_tg_crm_partner on re_partner_leads;
create trigger re_tg_crm_partner after insert on re_partner_leads for each row execute function re_tg_crm_partner();

-- Aviso a quien recomendó cuando su recomendado publica (usa 06_avisos.sql)
create or replace function re_tg_ref_listing() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_ref uuid;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select referred_by into v_ref from re_profiles where id = new.owner_id;
    if v_ref is not null and to_regprocedure('re_notify(uuid,text,text,text,text)') is not null
       and not exists (select 1 from re_listings l where l.owner_id = new.owner_id and l.id <> new.id and l.status = 'approved') then
      execute 'select re_notify($1, $2, $3, $4, $5)'
        using v_ref, 'referral', '¡Tu recomendación ya ha publicado!', 'Alguien que se registró con tu enlace tiene su primer anuncio publicado.', 'cuenta.html';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists re_tg_ref_listing on re_listings;
create trigger re_tg_ref_listing after update of status on re_listings for each row execute function re_tg_ref_listing();
revoke execute on function re_tg_crm_signup(), re_tg_crm_listing(), re_tg_crm_partner(), re_tg_ref_listing() from public, anon, authenticated;

-- Lo que ya existía antes de instalar esto también entra al CRM (una sola vez)
insert into re_crm_inbox (kind, ref, payload)
select 'signup', p.id::text, jsonb_strip_nulls(jsonb_build_object('user_id', p.id, 'email', u.email, 'name', coalesce(nullif(p.full_name, ''), u.raw_user_meta_data ->> 'display_name'),
       'source', u.raw_user_meta_data ->> 'src', 'at', u.created_at))
from re_profiles p join auth.users u on u.id = p.id where p.role <> 'admin'
on conflict (kind, ref) do nothing;
insert into re_crm_inbox (kind, ref, payload)
select 'listing', l.id::text, jsonb_strip_nulls(jsonb_build_object('listing_id', l.id, 'owner_id', l.owner_id, 'email', u.email,
       'name', coalesce(nullif(p.full_name, ''), u.raw_user_meta_data ->> 'display_name'), 'phone', p.phone, 'title', l.title, 'kind', l.kind,
       'city', l.city, 'zone', l.zone, 'price_cents', l.price_cents, 'price_unit', l.price_unit, 'at', l.created_at))
from re_listings l join re_profiles p on p.id = l.owner_id join auth.users u on u.id = l.owner_id where p.role <> 'admin'
on conflict (kind, ref) do nothing;
insert into re_crm_inbox (kind, ref, payload)
select 'partner', x.id::text, jsonb_strip_nulls(jsonb_build_object('lead_id', x.id, 'business_name', x.business_name, 'business_type', x.business_type,
       'city', x.city, 'rooms', x.rooms, 'name', x.contact_name, 'email', x.email, 'phone', x.phone, 'website', x.website, 'message', x.message, 'at', x.created_at))
from re_partner_leads x
on conflict (kind, ref) do nothing;

-- ── 6. Ajustes editables desde el panel (añade la recompensa por recomendar) ──
create or replace function re_admin_set_setting(p_key text, p_value text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  if p_key not in ('commission_first_pct','commission_next_pct','payment_link','pro_payment_link',
                   'pro_price_cents','pro_contacts','free_contacts','free_visible_requests',
                   'require_registration_short_stay',
                   'agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct','agency_pay_days',
                   'agency_payment_link','agency_bank_details','whatsapp_number','referral_reward') then
    raise exception 'AJUSTE_NO_VALIDO';
  end if;
  if p_key in ('agency_fee_share_pct','agency_min_fee_pct','agency_vat_pct') and (p_value !~ '^[0-9]+(\.[0-9]+)?$' or p_value::numeric > 100) then
    raise exception 'VALOR_NO_VALIDO';
  end if;
  if p_key = 'agency_pay_days' and (p_value !~ '^[0-9]+$' or p_value::int not between 1 and 90) then raise exception 'VALOR_NO_VALIDO'; end if;
  if p_key = 'agency_payment_link' and p_value <> '' and p_value !~ '^https://' then raise exception 'VALOR_NO_VALIDO'; end if;
  if p_key = 'whatsapp_number' then
    p_value := regexp_replace(p_value, '[\s()+.-]', '', 'g');
    if p_value <> '' and p_value !~ '^[0-9]{8,15}$' then raise exception 'VALOR_NO_VALIDO'; end if;
  end if;
  if p_key = 'referral_reward' and char_length(p_value) > 120 then raise exception 'VALOR_NO_VALIDO'; end if;
  update re_settings set value = left(p_value, 300) where key = p_key;
end $$;
revoke execute on function re_admin_set_setting(text, text) from public, anon;
grant execute on function re_admin_set_setting(text, text) to authenticated;


-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Refuerzo de seguridad (impedir que se saquen datos)
-- Ejecutar DESPUÉS de 01 a 09. Se puede repetir.
--
--  1. Fotos: nadie puede LISTAR el almacén para descubrir fotos ajenas o de perfil.
--     Las fotos siguen viéndose por su dirección pública (así funcionan los buckets públicos).
--  2. Anuncios: sin cuenta solo se pueden leer las columnas que muestra la web
--     (nunca quién es el propietario). Se comprueba al momento y, si algo fallara, se deja como estaba.
--  3. Funciones: sin cuenta solo se pueden llamar las 6 que usa la web pública.
--     Las funciones nuevas que se creen en el futuro nacen cerradas para quien no tiene cuenta.
--  4. Denuncias: límite diario para que nadie pueda saturar el buzón.
-- ═══════════════════════════════════════════════════════════

-- ── 1. Fotos ──
drop policy if exists "fotos: lectura pública" on storage.objects;
drop policy if exists "fotos: ver propias" on storage.objects;
create policy "fotos: ver propias" on storage.objects for select to authenticated
  using (bucket_id = 're-listings' and ((storage.foldername(name))[1] = auth.uid()::text or public.re_is_admin()));

-- ── 2. Anuncios: columnas visibles sin cuenta ──
do $$
begin
  revoke select on public.re_listings from anon;
  grant select (id, kind, status, title, description, city, zone, price_cents, price_unit, capacity, min_stay_nights,
                registration_number, photos, created_at, advertiser_type, trader_name, trader_id, room_type, size_m2, bed,
                furnished, private_bath, exterior, flat_rooms, flat_baths, flat_m2, flatmates, amenities, bills_included,
                deposit_months, available_from, max_stay_nights, house_rules, panoramas, venue_type, event_types, event_features)
    on public.re_listings to anon;
  -- Comprobación: la web pública debe poder seguir leyendo el catálogo
  begin
    set local role anon;
    perform id, kind, title, city, price_cents, photos, created_at from public.re_listings where status = 'approved' and kind = 'room' order by created_at desc limit 1;
    reset role;
  exception when others then
    reset role;
    grant select on public.re_listings to anon;
    raise notice 'Se mantiene el acceso completo de lectura a re_listings: %', sqlerrm;
  end;
end $$;

-- ── 4. Denuncias con límite diario (antes de cerrar funciones, para conservar su permiso) ──
create or replace function re_report_listing(p_listing uuid, p_reason text, p_details text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from re_listings l where l.id = p_listing and l.status = 'approved') then
    raise exception 'ANUNCIO_NO_DISPONIBLE';
  end if;
  if (select count(*) from re_reports where created_at > now() - interval '1 day') >= 300
     or (select count(*) from re_reports where listing_id = p_listing and created_at > now() - interval '1 day') >= 20 then
    raise exception 'DEMASIADOS_AVISOS';
  end if;
  insert into re_reports (listing_id, reporter_id, reason, details)
  values (p_listing, auth.uid(), p_reason, left(btrim(coalesce(p_details, '')), 1000));
end $$;

-- ── 3. Funciones: solo las públicas para quien no tiene cuenta ──
revoke execute on all functions in schema public from public, anon;
grant execute on function
  re_is_admin(), re_is_participant(uuid),
  re_report_listing(uuid, text, text),
  re_public_contact(), re_public_info(),
  re_partner_apply(text, text, text, int, text, text, text, text, text, text, text, text)
  to anon;
grant execute on function re_report_listing(uuid, text, text) to authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;



-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Espacios para eventos: las solicitudes pasan primero por el administrador
-- Ejecutar DESPUÉS de 01 a 10. Se puede repetir.
--
--  · La comisión automática del 50 % (y Pro) es SOLO para habitaciones.
--  · Cada solicitud de un espacio para eventos llega primero al administrador
--    (estado 'review'). El anunciante del espacio no la ve todavía.
--  · El administrador la pasa al espacio o la rechaza. Su cobro de ese evento
--    lo anota él, en privado: importe, nota y estado (pendiente, cobrado, sin cobro).
--  · Ni el anunciante ni quien solicita ven nunca ese cobro.
-- ═══════════════════════════════════════════════════════════

-- ── Nuevo estado: «en revisión por ROOMSEDITION» ──
alter table re_requests drop constraint if exists re_requests_status_check;
alter table re_requests add constraint re_requests_status_check
  check (status in ('review','pending','accepted','declined','cancelled','confirmed'));
drop index if exists re_requests_one_open;
create unique index if not exists re_requests_one_open on re_requests (listing_id, guest_id)
  where status in ('review','pending','accepted');

-- Las solicitudes de eventos nacen en revisión (las habitaciones siguen igual)
create or replace function re_tg_event_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from re_listings l where l.id = new.listing_id and l.kind = 'event') then
    new.status := 'review';
  end if;
  return new;
end $$;
drop trigger if exists re_tg_event_review on re_requests;
create trigger re_tg_event_review before insert on re_requests for each row execute function re_tg_event_review();

-- ── Cobro privado del administrador por cada evento ──
create table if not exists re_event_deals (
  request_id   uuid primary key references re_requests(id) on delete cascade,
  amount_cents int check (amount_cents is null or (amount_cents >= 0 and amount_cents < 100000000)),
  note         text check (note is null or char_length(note) <= 1000),
  status       text not null default 'pending' check (status in ('pending','paid','none')),
  updated_at   timestamptz not null default now()
);
alter table re_event_deals enable row level security;
drop policy if exists "cobro eventos: solo admin" on re_event_deals;
create policy "cobro eventos: solo admin" on re_event_deals for select using (re_is_admin());
revoke all on re_event_deals from anon, authenticated;
grant select on re_event_deals to authenticated;   -- RLS: solo admin

-- ── El anunciante del espacio no ve las solicitudes en revisión ──
create or replace function re_owner_requests(p_listing uuid)
returns table (id uuid, guest_alias text, check_in date, check_out date, guests int, note text,
               total_cents int, status text, created_at timestamptz, locked boolean)
language plpgsql stable security definer set search_path = public as $$
declare v_vis int;
begin
  if not exists (select 1 from re_listings l where l.id = p_listing and l.owner_id = auth.uid()) then
    raise exception 'NO_AUTORIZADO';
  end if;
  select x.visible_limit into v_vis from re_limits(p_listing) x;
  return query
    select case when r.rn <= v_vis then r.id end,
           case when r.rn <= v_vis then r.guest_alias end,
           case when r.rn <= v_vis then r.check_in end,
           case when r.rn <= v_vis then r.check_out end,
           case when r.rn <= v_vis then r.guests end,
           case when r.rn <= v_vis then r.note end,
           case when r.rn <= v_vis then r.total_cents end,
           case when r.rn <= v_vis then r.status end,
           r.created_at,
           r.rn > v_vis
    from (select q.*, row_number() over (order by q.created_at, q.id) as rn
          from re_requests q where q.listing_id = p_listing and q.status <> 'review') r
    order by r.rn;
end $$;

-- Los espacios para eventos no tienen límite de solicitudes ni de contactos (ni necesitan Pro)
create or replace function re_limits(p_listing uuid)
returns table (contacts_limit int, visible_limit int, is_pro boolean, contacts_used int)
language plpgsql stable security definer set search_path = public as $$
declare v_pro boolean; v_used int; v_lim int; v_agency boolean; v_kind text;
begin
  select (l.agency_id is not null), l.kind into v_agency, v_kind from re_listings l where l.id = p_listing;
  select exists (select 1 from re_pro p where p.listing_id = p_listing and p.status = 'active') into v_pro;
  select count(*)::int into v_used from re_requests q where q.listing_id = p_listing and q.accepted_at is not null;
  select p.contacts_limit into v_lim from re_pro p where p.listing_id = p_listing and p.status = 'active';
  if coalesce(v_agency, false) or v_kind = 'event' then
    return query select 2147483647, 2147483647, true, v_used; return;
  end if;
  return query select
    case when v_pro then coalesce(v_lim, re_setting_int('pro_contacts', 10)) else re_setting_int('free_contacts', 1) end,
    case when v_pro then 2147483647 else re_setting_int('free_visible_requests', 3) end,
    v_pro, v_used;
end $$;
revoke execute on function re_limits(uuid) from public, anon, authenticated;

create or replace function re_pro_not_agency() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from re_listings l where l.id = new.listing_id and (l.agency_id is not null or l.kind = 'event')) then
    raise exception 'PRO_NO_NECESARIO';
  end if;
  return new;
end $$;

-- ── Confirmar: en eventos nunca se crea la comisión del 50 % ──
create or replace function re_confirm_rental(p_request uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype; l re_listings%rowtype; v_pct numeric; v_amount int; v_id uuid; v_link text;
begin
  select * into r from re_requests q where q.id = p_request and q.owner_id = auth.uid() and q.status = 'accepted' for update;
  if not found then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  select * into l from re_listings x where x.id = r.listing_id for update;
  if exists (select 1 from re_requests o
             where o.listing_id = r.listing_id and o.id <> r.id and o.status = 'confirmed'
               and daterange(o.check_in, o.check_out, '[]') && daterange(r.check_in, r.check_out, '[]')) then
    raise exception 'FECHAS_OCUPADAS';
  end if;
  if l.kind = 'event' then
    -- El cobro del evento lo gestiona el administrador en privado (re_event_deals)
    update re_requests set status = 'confirmed' where id = r.id;
    update re_requests set status = 'declined'
     where listing_id = r.listing_id and id <> r.id and status in ('pending','accepted')
       and daterange(check_in, check_out, '[]') && daterange(r.check_in, r.check_out, '[]');
    if to_regprocedure('re_notify_admins(text,text,text)') is not null then
      execute 'select re_notify_admins($1, $2, $3)' using 'admin_event', 'Evento confirmado: «' || l.title || '»',
        'El espacio ha confirmado la reserva del ' || to_char(r.check_in, 'DD/MM/YYYY') || '. Revisa tu cobro en Panel → Eventos.';
    end if;
    return null;
  end if;
  if l.agency_id is not null then raise exception 'CONFIRMACION_DE_EMPRESA'; end if;
  v_link := re_setting('payment_link');
  if v_link is null or v_link !~ '^https://' then raise exception 'ENLACE_DE_PAGO_NO_CONFIGURADO'; end if;
  v_pct := case when l.first_rental_done then re_setting('commission_next_pct')::numeric
                else re_setting('commission_first_pct')::numeric end;
  v_amount := round(r.total_cents * v_pct / 100)::int;
  update re_requests set status = 'confirmed' where id = r.id;
  update re_requests set status = 'declined'
   where listing_id = r.listing_id and id <> r.id and status in ('pending','accepted')
     and daterange(check_in, check_out, '[]') && daterange(r.check_in, r.check_out, '[]');
  update re_listings set first_rental_done = true where id = l.id;
  insert into re_commissions (request_id, owner_id, pct, amount_cents, status, pay_link)
  values (r.id, r.owner_id, v_pct, v_amount, case when v_amount > 0 then 'due' else 'waived' end, v_link)
  returning id into v_id;
  return v_id;
end $$;

-- Las empresas tampoco generan su 25 % automático en eventos: se confirma igual que arriba
do $$
begin
  if to_regprocedure('re_agency_confirm_rental(uuid,integer)') is not null then
    execute $f$
      create or replace function re_event_guard_agency() returns trigger
      language plpgsql security definer set search_path = public as $g$
      begin
        if new.kind = 'agency' and exists (select 1 from re_requests q join re_listings l on l.id = q.listing_id
                                           where q.id = new.request_id and l.kind = 'event') then
          return null;   -- en eventos no se crea comisión automática
        end if;
        return new;
      end $g$;
    $f$;
    execute 'drop trigger if exists re_event_guard_agency on re_commissions';
    execute 'create trigger re_event_guard_agency before insert on re_commissions for each row execute function re_event_guard_agency()';
    execute 'revoke execute on function re_event_guard_agency() from public, anon, authenticated';
  end if;
end $$;

-- ── Administrador: pasar o rechazar la solicitud y anotar su cobro ──
create or replace function re_admin_event_request(p_request uuid, p_action text, p_amount_cents int default null, p_note text default null, p_deal_status text default null)
returns void language plpgsql security definer set search_path = public as $$
declare r re_requests%rowtype;
begin
  if not re_is_admin() then raise exception 'NO_AUTORIZADO'; end if;
  select * into r from re_requests where id = p_request for update;
  if not found or not exists (select 1 from re_listings l where l.id = r.listing_id and l.kind = 'event') then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  if p_amount_cents is not null and (p_amount_cents < 0 or p_amount_cents >= 100000000) then raise exception 'IMPORTE_NO_VALIDO'; end if;
  if p_deal_status is not null and p_deal_status not in ('pending','paid','none') then raise exception 'ESTADO_NO_VALIDO'; end if;
  insert into re_event_deals (request_id, amount_cents, note, status)
  values (r.id, p_amount_cents, nullif(left(btrim(coalesce(p_note, '')), 1000), ''), coalesce(p_deal_status, 'pending'))
  on conflict (request_id) do update set
    amount_cents = coalesce(excluded.amount_cents, re_event_deals.amount_cents),
    note = coalesce(excluded.note, re_event_deals.note),
    status = coalesce(p_deal_status, re_event_deals.status), updated_at = now();
  if p_action = 'forward' then
    if r.status <> 'review' then raise exception 'SOLICITUD_NO_VALIDA'; end if;
    update re_requests set status = 'pending' where id = r.id;           -- ahora la ve el espacio
    if to_regprocedure('re_notify(uuid,text,text,text,text)') is not null then
      execute 'select re_notify($1, $2, $3, $4, $5)' using r.owner_id, 'request_new',
        'Nueva solicitud para «' || re_listing_title(r.listing_id) || '»', 'Entra en Mi cuenta para verla y responder.', 'cuenta.html';
    end if;
  elsif p_action = 'decline' then
    if r.status not in ('review','pending') then raise exception 'SOLICITUD_NO_VALIDA'; end if;
    update re_requests set status = 'declined' where id = r.id;
  elsif p_action <> 'save' then
    raise exception 'ACCION_NO_VALIDA';
  end if;
end $$;
revoke execute on function re_admin_event_request(uuid, text, int, text, text) from public, anon;
grant execute on function re_admin_event_request(uuid, text, int, text, text) to authenticated;

-- ── Avisos: la nueva solicitud de evento te llega a ti, no al espacio ──
do $$
begin
  if to_regprocedure('re_notify(uuid,text,text,text,text)') is not null then
    execute $f$
      create or replace function re_tg_request_insert() returns trigger
      language plpgsql security definer set search_path = public as $g$
      begin
        if new.status = 'review' then
          perform re_notify_admins('admin_event', 'Solicitud de evento: «' || re_listing_title(new.listing_id) || '»',
            to_char(new.check_in, 'DD/MM/YYYY') || ' · ' || new.guests || ' personas. Revísala en Panel → Eventos.');
        else
          perform re_notify(new.owner_id, 'request_new', 'Nueva solicitud para «' || re_listing_title(new.listing_id) || '»',
                            'Entra en Mi cuenta para verla y responder.', 'cuenta.html');
        end if;
        return new;
      end $g$;
    $f$;
  end if;
end $$;
revoke execute on function re_tg_event_review() from public, anon, authenticated;

