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
