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

-- ── Comprobación ──
select
  case when to_regclass('public.re_event_deals') is not null then 'listo' else 'FALTA' end as cobro_eventos,
  case when to_regprocedure('re_admin_event_request(uuid,text,integer,text,text)') is not null then 'listo' else 'FALTA' end as revision_eventos;
