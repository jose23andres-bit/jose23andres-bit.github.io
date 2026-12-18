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
