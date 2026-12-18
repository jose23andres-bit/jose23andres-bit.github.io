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
