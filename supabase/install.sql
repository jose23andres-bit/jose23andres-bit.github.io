-- ROOMSEDITION: instalación completa (01 + 02 + 03). Pegar entero en el SQL Editor de Supabase y pulsar Run.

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
