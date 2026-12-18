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
