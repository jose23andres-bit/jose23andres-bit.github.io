-- ═══════════════════════════════════════════════════════════════════════════
-- VOLVER A TI · ORÍGENES — 002 · CRM completo
-- PostgreSQL / Supabase. Ejecutar DESPUÉS de database/schema.sql (v1).
-- Idempotente: se puede volver a ejecutar sin perder datos ni duplicar nada.
-- No crea usuarios, contraseñas, precios, tarifas, stock ni impuestos.
-- ═══════════════════════════════════════════════════════════════════════════
begin;

-- ───────────────────────────── 1. Roles y equipo ─────────────────────────────
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('owner','admin','ambassador','operations','logistics','sales','finance','customer'));

create table if not exists public.team_members (
  id text primary key check (id ~ '^[a-z0-9_-]{2,32}$'),
  full_name text not null,
  role_title text not null,
  flags text[] not null default '{}',
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{8,15}$'),
  profile_id uuid unique references public.profiles(id) on delete set null,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Los números de WhatsApp del equipo no se guardan aquí por defecto: se rellenan desde el CRM.
insert into public.team_members(id,full_name,role_title,flags,sort_order) values
 ('dayana','Dayana Quintero','CEO · Embajadora en España y Venezuela','{es,ve}',10),
 ('jose','José Andrés Gómez','Embajador en España','{es}',20),
 ('miguel','Miguel Quintero','Embajador en Venezuela','{ve}',30)
on conflict (id) do nothing;

create table if not exists public.role_permissions (
  role text not null check (role in ('owner','admin','ambassador','operations','logistics','sales','finance')),
  module text not null check (module in ('dashboard','orders','customers','catalog','inventory','purchasing','logistics',
                                          'quotes','partners','payments','finance','tasks','incidents','templates','team','settings','audit')),
  can_read boolean not null default false,
  can_write boolean not null default false,
  can_delete boolean not null default false,
  scope text not null default 'all' check (scope in ('all','assigned')),
  primary key (role, module)
);

-- Matriz de permisos inicial (editable después por la CEO desde el CRM).
-- r = leer, w = crear/editar, d = borrar · scope 'assigned' = solo lo asignado a su persona del equipo.
insert into public.role_permissions(role,module,can_read,can_write,can_delete,scope)
select v.role, v.module, v.perm like '%r%', v.perm like '%w%', v.perm like '%d%', v.scope
from (values
 -- propietario (CEO) y administración: todo
 ('owner','dashboard','rwd','all'),('owner','orders','rwd','all'),('owner','customers','rwd','all'),('owner','catalog','rwd','all'),
 ('owner','inventory','rwd','all'),('owner','purchasing','rwd','all'),('owner','logistics','rwd','all'),('owner','quotes','rwd','all'),
 ('owner','partners','rwd','all'),('owner','payments','rwd','all'),('owner','finance','rwd','all'),('owner','tasks','rwd','all'),
 ('owner','incidents','rwd','all'),('owner','templates','rwd','all'),('owner','team','rwd','all'),('owner','settings','rwd','all'),('owner','audit','r','all'),
 ('admin','dashboard','rwd','all'),('admin','orders','rwd','all'),('admin','customers','rwd','all'),('admin','catalog','rwd','all'),
 ('admin','inventory','rwd','all'),('admin','purchasing','rwd','all'),('admin','logistics','rwd','all'),('admin','quotes','rwd','all'),
 ('admin','partners','rwd','all'),('admin','payments','rwd','all'),('admin','finance','rwd','all'),('admin','tasks','rwd','all'),
 ('admin','incidents','rwd','all'),('admin','templates','rwd','all'),('admin','team','rw','all'),('admin','settings','rw','all'),('admin','audit','r','all'),
 -- embajadores: solo lo que tienen asignado
 ('ambassador','dashboard','r','assigned'),('ambassador','orders','rw','assigned'),('ambassador','customers','rw','assigned'),
 ('ambassador','catalog','r','all'),('ambassador','inventory','r','all'),('ambassador','logistics','rw','assigned'),
 ('ambassador','quotes','rw','assigned'),('ambassador','partners','rw','assigned'),('ambassador','payments','rw','assigned'),
 ('ambassador','tasks','rw','assigned'),('ambassador','incidents','rw','assigned'),('ambassador','templates','r','all'),('ambassador','team','r','all'),
 -- operaciones
 ('operations','dashboard','r','all'),('operations','orders','rw','all'),('operations','customers','rw','all'),('operations','catalog','rw','all'),
 ('operations','inventory','rw','all'),('operations','purchasing','rw','all'),('operations','logistics','rw','all'),('operations','quotes','rw','all'),
 ('operations','partners','r','all'),('operations','payments','r','all'),('operations','tasks','rwd','all'),('operations','incidents','rw','all'),
 ('operations','templates','rw','all'),('operations','team','r','all'),
 -- logística: sin finanzas, cobros, presupuestos ni colaboraciones
 ('logistics','dashboard','r','all'),('logistics','orders','rw','all'),('logistics','customers','r','all'),('logistics','catalog','r','all'),
 ('logistics','inventory','rw','all'),('logistics','purchasing','rw','all'),('logistics','logistics','rwd','all'),('logistics','tasks','rw','all'),
 ('logistics','incidents','rw','all'),('logistics','templates','r','all'),('logistics','team','r','all'),
 -- comercial
 ('sales','dashboard','r','all'),('sales','orders','rw','all'),('sales','customers','rw','all'),('sales','catalog','r','all'),
 ('sales','inventory','r','all'),('sales','logistics','r','all'),('sales','quotes','rwd','all'),('sales','partners','rwd','all'),
 ('sales','payments','r','all'),('sales','tasks','rw','all'),('sales','incidents','r','all'),('sales','templates','rw','all'),('sales','team','r','all'),
 -- finanzas
 ('finance','dashboard','r','all'),('finance','orders','r','all'),('finance','customers','r','all'),('finance','catalog','r','all'),
 ('finance','inventory','r','all'),('finance','purchasing','rw','all'),('finance','logistics','r','all'),('finance','quotes','r','all'),
 ('finance','partners','r','all'),('finance','payments','rwd','all'),('finance','finance','rwd','all'),('finance','tasks','rw','all'),
 ('finance','templates','r','all'),('finance','team','r','all'),('finance','audit','r','all')
) as v(role,module,perm,scope)
on conflict (role,module) do nothing;

-- ───────────────────────── 2. Funciones de acceso (RLS) ─────────────────────────
-- Rol efectivo del usuario conectado. is_admin heredado de la v1 equivale a 'admin'.
create or replace function public.vt_role() returns text
language sql stable security definer set search_path = public as $$
  select case when not p.active then 'inactive'
              when p.role = 'customer' and p.is_admin then 'admin'
              else p.role end
  from public.profiles p where p.id = auth.uid()
$$;

create or replace function public.vt_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.vt_role() in ('owner','admin','ambassador','operations','logistics','sales','finance'), false)
$$;

create or replace function public.vt_can(p_module text, p_action text default 'read') returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select case p_action when 'read' then rp.can_read when 'write' then rp.can_write
                                         when 'delete' then rp.can_delete else false end
                   from public.role_permissions rp
                   where rp.role = public.vt_role() and rp.module = p_module), false)
$$;

create or replace function public.vt_scope_all(p_module text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select rp.scope = 'all' from public.role_permissions rp
                   where rp.role = public.vt_role() and rp.module = p_module), false)
$$;

create or replace function public.vt_my_member() returns text
language sql stable security definer set search_path = public as $$
  select tm.id from public.team_members tm where tm.profile_id = auth.uid() and tm.active limit 1
$$;

-- ¿Puede ver / editar un registro asignado a p_member dentro de p_module?
create or replace function public.vt_sees(p_module text, p_member text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.vt_can(p_module,'read') and (public.vt_scope_all(p_module) or (p_member is not null and p_member = public.vt_my_member()))
$$;
create or replace function public.vt_edits(p_module text, p_member text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.vt_can(p_module,'write') and (public.vt_scope_all(p_module) or (p_member is not null and p_member = public.vt_my_member()))
$$;

-- Accesos del usuario para pintar el CRM (los permisos reales los aplica RLS).
create or replace function public.vt_my_access() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'email', (select p.email from public.profiles p where p.id = auth.uid()),
    'name', (select p.full_name from public.profiles p where p.id = auth.uid()),
    'role', public.vt_role(),
    'member', public.vt_my_member(),
    'member_name', (select tm.full_name from public.team_members tm where tm.id = public.vt_my_member()),
    'modules', coalesce((select jsonb_object_agg(rp.module, jsonb_build_object('read',rp.can_read,'write',rp.can_write,'delete',rp.can_delete,'scope',rp.scope))
                         from public.role_permissions rp where rp.role = public.vt_role()), '{}'::jsonb))
$$;

-- Nadie se da privilegios a sí mismo: solo propietario/admin cambian roles, y solo el propietario crea propietarios.
create or replace function public.vt_guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare me text := public.vt_role();
begin
  if auth.uid() is null then return new; end if;  -- SQL editor / servidor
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
drop trigger if exists vt_guard_profile on public.profiles;
create trigger vt_guard_profile before update on public.profiles for each row execute function public.vt_guard_profile();

-- ───────────────────────── 3. Ajustes, numeración y reparto ─────────────────────────
insert into public.business_settings(key,value,description) values
 ('company', '{"name":"Volver a Ti · Orígenes","tagline":"Un pedacito de aquí para los tuyos","email":"próximamente","default_currency":"EUR","currencies":["EUR","USD"],"timezone":"Europe/Madrid"}', 'Datos de la empresa'),
 ('routing', '{"es-ve":{"mujer":"dayana","hombre":"jose","sin-indicar":"dayana"},"ve-es":"miguel","domestic":{"mujer":"dayana","hombre":"jose","sin-indicar":"dayana"}}', 'Reparto automático de pedidos y solicitudes'),
 ('inventory', '{"auto_stock":false}', 'Si es true: reserva stock al preparar, lo descuenta al enviar y lo libera al cancelar'),
 ('lists', '{"channels":["web","whatsapp","telefono","email","presencial","presupuesto"],"customer_tags":["nuevo","recurrente","empresa","boda/evento","VIP","incidencia"],"expense_categories":["producto","embalaje","transporte","aduanas","publicidad","herramientas","comisiones","otros"],"payment_methods":["transferencia","bizum","efectivo","tarjeta","zelle","pago móvil","otro"],"incident_categories":["retraso","perdida","dano","documentacion","direccion","aduana","pago","otro"]}', 'Listas configurables')
on conflict (key) do nothing;

create table if not exists public.vt_counters (prefix text not null, year integer not null, last integer not null default 0, primary key (prefix, year));
create or replace function public.vt_next_number(p_prefix text) returns text
language plpgsql security definer set search_path = public as $$
declare y integer := extract(year from now())::int; n integer;
begin
  insert into public.vt_counters(prefix,year,last) values (p_prefix,y,1)
  on conflict (prefix,year) do update set last = public.vt_counters.last + 1 returning last into n;
  return p_prefix || '-' || y || '-' || lpad(n::text, 4, '0');
end $$;

-- De España a Venezuela (y nacional): mujer → Dayana, hombre → José Andrés. De Venezuela a España: todo → Miguel.
create or replace function public.vt_route(p_direction text, p_sex text) returns text
language sql stable security definer set search_path = public as $$
  with r as (select coalesce((select value from public.business_settings where key = 'routing'), '{}'::jsonb) as v)
  select coalesce(
    case when p_direction = 've-es' then r.v->>'ve-es'
         else coalesce(r.v->coalesce(nullif(p_direction,''),'es-ve'), r.v->'es-ve')
              ->> (case p_sex when 'f' then 'mujer' when 'm' then 'hombre' else 'sin-indicar' end) end,
    case when p_direction = 've-es' then 'miguel' when p_sex = 'm' then 'jose' else 'dayana' end)
  from r
$$;

-- Límite simple contra abusos de las funciones públicas.
create table if not exists public.vt_rate_limits (id bigint generated always as identity primary key, key text not null, at timestamptz not null default now());
create index if not exists vt_rate_limits_key_at on public.vt_rate_limits(key, at desc);
create or replace function public.vt_throttle(p_key text, p_max integer, p_window interval) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.vt_rate_limits where at < now() - interval '1 day';
  if (select count(*) from public.vt_rate_limits where key = p_key and at > now() - p_window) >= p_max then
    raise exception 'DEMASIADAS_SOLICITUDES: espera unos minutos y vuelve a intentarlo.';
  end if;
  insert into public.vt_rate_limits(key) values (p_key);
end $$;

-- ───────────────────────── 4. Ampliación de tablas de la v1 ─────────────────────────
alter table public.customers
  add column if not exists sex char(1) check (sex in ('f','m')),
  add column if not exists tags text[] not null default '{}',
  add column if not exists assigned_member text references public.team_members(id) on delete set null,
  add column if not exists consent_source text,
  add column if not exists data_deletion_requested_at timestamptz,
  add column if not exists deleted_at timestamptz;
create index if not exists customers_phone_digits_idx on public.customers ((regexp_replace(coalesce(phone,''),'\D','','g')));
create index if not exists customers_member_idx on public.customers(assigned_member);

alter table public.customer_addresses
  add column if not exists document_id text,
  add column if not exists relationship text,
  add column if not exists deleted_at timestamptz;

alter table public.products
  add column if not exists data_status text not null default 'estimado' check (data_status in ('confirmado','estimado','pendiente')),
  add column if not exists publication text not null default 'draft' check (publication in ('draft','published','paused','archived')),
  add column if not exists group_name text,
  add column if not exists volume_cm3 integer check (volume_cm3 is null or volume_cm3 >= 0),
  add column if not exists updated_by uuid references auth.users(id) on delete set null;

alter table public.lots
  add column if not exists data_status text not null default 'estimado' check (data_status in ('confirmado','estimado','pendiente')),
  add column if not exists price_confirmed boolean not null default false,
  add column if not exists packaging_note text;

alter table public.orders
  add column if not exists channel text not null default 'web',
  add column if not exists client_sex char(1) check (client_sex in ('f','m')),
  add column if not exists assigned_member text references public.team_members(id) on delete set null,
  add column if not exists recipient_document text,
  add column if not exists price_confirmed boolean not null default false,
  add column if not exists quote_id uuid unique references public.quotes(id) on delete set null,
  add column if not exists priority text not null default 'normal' check (priority in ('baja','normal','alta','urgente')),
  add column if not exists confirmed_at timestamptz,
  add column if not exists paid_at timestamptz,
  add column if not exists shipped_at timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancel_reason text,
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists deleted_at timestamptz;
create index if not exists orders_member_idx on public.orders(assigned_member, status);
create index if not exists orders_phone_digits_idx on public.orders ((regexp_replace(coalesce(recipient_phone,''),'\D','','g')));

alter table public.order_items
  add column if not exists notes text;

-- Coste interno de cada línea, congelado al crearla. Tabla aparte: el cliente puede leer sus líneas, nunca los costes.
create table if not exists public.order_item_costs (
  order_item_id uuid primary key references public.order_items(id) on delete cascade,
  unit_cost numeric(12,2) check (unit_cost is null or unit_cost >= 0),
  source text not null default 'catalogo',
  updated_at timestamptz not null default now()
);

alter table public.carriers
  add column if not exists routes text[] not null default '{es-ve}',
  add column if not exists website text,
  add column if not exists insurance_notes text,
  add column if not exists documents_notes text;

create table if not exists public.carrier_rates (
  id uuid primary key default gen_random_uuid(),
  carrier_id bigint not null references public.carriers(id) on delete cascade,
  route text not null default 'es-ve' check (route in ('es-ve','ve-es','domestic')),
  service text not null default 'Estándar',
  rate_status text not null default 'pendiente' check (rate_status in ('publica','b2b','pendiente','vencida')),
  first_kg numeric(10,2) check (first_kg is null or first_kg >= 0),
  extra_kg numeric(10,2) check (extra_kg is null or extra_kg >= 0),
  min_charge numeric(10,2) not null default 0,
  per_box numeric(10,2) not null default 0,
  max_box_kg numeric(10,2) not null default 0,
  vol_div numeric(10,2) not null default 6000 check (vol_div > 0),
  fuel_pct numeric(6,2) not null default 0,
  insurance_pct numeric(6,2) not null default 0,
  pickup_fee numeric(10,2) not null default 0,
  currency char(3) not null default 'EUR',
  transit_days text,
  valid_from date not null default current_date,
  valid_until date,
  source_url text,
  confirmed_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists carrier_rates_lookup on public.carrier_rates(route, rate_status, valid_from);

alter table public.shipments
  add column if not exists rate_id uuid references public.carrier_rates(id) on delete set null,
  add column if not exists rate_snapshot jsonb,
  add column if not exists route text,
  add column if not exists kg_real numeric(10,3),
  add column if not exists kg_volumetric numeric(10,3),
  add column if not exists kg_billable numeric(10,3),
  add column if not exists currency char(3) not null default 'EUR',
  add column if not exists insurance_amount numeric(12,2),
  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.shipments drop constraint if exists shipments_status_check;
alter table public.shipments add constraint shipments_status_check
  check (status in ('pending','assigned','picked_up','in_transit','customs','out_for_delivery','delivered','incident','returned','cancelled'));

alter table public.suppliers
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists country text,
  add column if not exists category text,
  add column if not exists is_brand boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

alter table public.quotes
  add column if not exists title text,
  add column if not exists contact_name text,
  add column if not exists contact_phone text,
  add column if not exists contact_email text,
  add column if not exists client_sex char(1) check (client_sex in ('f','m')),
  add column if not exists direction text not null default 'es-ve' check (direction in ('es-ve','ve-es','domestic')),
  add column if not exists event_date_text text,
  add column if not exists budget_text text,
  add column if not exists cost_total numeric(12,2),
  add column if not exists source text not null default 'crm',
  add column if not exists assigned_member text references public.team_members(id) on delete set null,
  add column if not exists payload jsonb,
  add column if not exists converted_order_id uuid references public.orders(id) on delete set null,
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists deleted_at timestamptz;
create index if not exists quotes_member_idx on public.quotes(assigned_member, status);

alter table public.quote_items
  add column if not exists lot_id uuid references public.lots(id) on delete set null,
  add column if not exists unit_cost numeric(12,2),
  add column if not exists sort_order integer not null default 0;

alter table public.collaboration_leads
  add column if not exists reference text unique,
  add column if not exists contact_sex char(1) check (contact_sex in ('f','m')),
  add column if not exists assigned_member text references public.team_members(id) on delete set null,
  add column if not exists source text not null default 'crm',
  add column if not exists review_date date,
  add column if not exists obligations text,
  add column if not exists agreement_terms text,
  add column if not exists supplier_id bigint references public.suppliers(id) on delete set null,
  add column if not exists payload jsonb,
  add column if not exists deleted_at timestamptz;

alter table public.payments
  add column if not exists created_by uuid references auth.users(id) on delete set null;

alter table public.expenses
  add column if not exists created_by uuid references auth.users(id) on delete set null,
  add column if not exists purchase_order_id uuid;

alter table public.stock_movements drop constraint if exists stock_movements_movement_type_check;
alter table public.stock_movements add constraint stock_movements_movement_type_check
  check (movement_type in ('initial','purchase','sale','adjustment','return','waste','reservation','release'));
alter table public.stock_movements drop constraint if exists stock_movements_qty_sign;
alter table public.stock_movements add constraint stock_movements_qty_sign check (movement_type = 'adjustment' or quantity > 0);
alter table public.stock_movements
  add column if not exists purchase_order_id uuid,
  add column if not exists reference text;
create unique index if not exists stock_once_reservation on public.stock_movements(order_id, product_id) where movement_type = 'reservation';
create unique index if not exists stock_once_release on public.stock_movements(order_id, product_id) where movement_type = 'release';
create unique index if not exists stock_once_sale on public.stock_movements(order_id, product_id) where movement_type = 'sale' and order_id is not null;
create unique index if not exists stock_once_receipt on public.stock_movements(purchase_order_id, product_id, reference) where movement_type = 'purchase' and purchase_order_id is not null;

alter table public.activities drop constraint if exists activities_activity_type_check;
alter table public.activities add constraint activities_activity_type_check
  check (activity_type in ('call','whatsapp','email','meeting','note','status_change','system'));
alter table public.activities
  add column if not exists lead_id uuid references public.collaboration_leads(id) on delete cascade,
  add column if not exists supplier_id bigint references public.suppliers(id) on delete cascade;

alter table public.tasks
  add column if not exists assigned_member text references public.team_members(id) on delete set null,
  add column if not exists related_quote_id uuid references public.quotes(id) on delete cascade,
  add column if not exists related_lead_id uuid references public.collaboration_leads(id) on delete cascade;

-- ───────────────────────────── 5. Tablas nuevas ─────────────────────────────
create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  number text unique,
  supplier_id bigint not null references public.suppliers(id),
  status text not null default 'borrador' check (status in ('borrador','enviada','parcial','recibida','cancelada')),
  order_date date not null default current_date,
  expected_date date,
  received_at timestamptz,
  currency char(3) not null default 'EUR',
  subtotal numeric(12,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  invoice_number text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  purchase_order_id uuid not null references public.purchase_orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  qty_ordered numeric(12,3) not null check (qty_ordered > 0),
  qty_received numeric(12,3) not null default 0 check (qty_received >= 0),
  unit_cost numeric(12,2) check (unit_cost is null or unit_cost >= 0),
  line_total numeric(12,2) generated always as (round(qty_ordered * coalesce(unit_cost,0), 2)) stored,
  unique (purchase_order_id, product_id)
);
alter table public.stock_movements drop constraint if exists stock_movements_po_fkey;
alter table public.stock_movements add constraint stock_movements_po_fkey foreign key (purchase_order_id) references public.purchase_orders(id) on delete set null;
alter table public.expenses drop constraint if exists expenses_po_fkey;
alter table public.expenses add constraint expenses_po_fkey foreign key (purchase_order_id) references public.purchase_orders(id) on delete set null;

create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references public.payments(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'EUR',
  reason text,
  status text not null default 'pendiente' check (status in ('pendiente','completado','rechazado')),
  refunded_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  number text unique,
  order_id uuid references public.orders(id) on delete set null,
  shipment_id uuid references public.shipments(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  category text not null default 'otro',
  priority text not null default 'normal' check (priority in ('baja','normal','alta','urgente')),
  status text not null default 'abierta' check (status in ('abierta','en_curso','esperando','resuelta','cerrada')),
  title text not null,
  description text,
  resolution text,
  assigned_member text references public.team_members(id) on delete set null,
  opened_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists incidents_member_idx on public.incidents(assigned_member, status);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, read_at, created_at desc);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png','image/webp')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  order_id uuid references public.orders(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete cascade,
  supplier_id bigint references public.suppliers(id) on delete cascade,
  lead_id uuid references public.collaboration_leads(id) on delete cascade,
  expense_id uuid references public.expenses(id) on delete cascade,
  incident_id uuid references public.incidents(id) on delete cascade,
  purchase_order_id uuid references public.purchase_orders(id) on delete cascade,
  shipment_id uuid references public.shipments(id) on delete cascade,
  uploaded_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint documents_one_owner check (num_nonnulls(order_id,customer_id,quote_id,supplier_id,lead_id,expense_id,incident_id,purchase_order_id,shipment_id) >= 1)
);

create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  module text not null default 'general' check (module in ('general','orders','quotes','partners','incidents','customers')),
  channel text not null default 'whatsapp' check (channel in ('whatsapp','email')),
  body text not null check (length(body) <= 2000),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (name)
);
insert into public.message_templates(name,module,body,sort_order) values
 ('Pedido recibido','orders','Hola {cliente}, hemos recibido tu pedido {pedido}. Te confirmamos disponibilidad, transporte y precio final antes de cobrar nada. Te atiende {responsable}.',10),
 ('Propuesta y precio final','orders','Hola {cliente}, tu pedido {pedido} queda así: {detalle}. Precio final: {importe}. Si te parece bien, te indicamos cómo hacer el pago.',20),
 ('Pago recibido','orders','Hola {cliente}, hemos recibido tu pago del pedido {pedido}. Empezamos a prepararlo.',30),
 ('Pedido enviado','orders','Hola {cliente}, tu pedido {pedido} ya va de camino con {transportista}. Número de seguimiento: {seguimiento}.',40),
 ('Pedido entregado','orders','Hola {cliente}, tu pedido {pedido} ha llegado a {destinatario}. Gracias por confiar en Volver a Ti · Orígenes.',50),
 ('Presupuesto enviado','quotes','Hola {cliente}, te enviamos el presupuesto {referencia}. Es válido hasta el {validez}. Cualquier cambio, nos dices.',60),
 ('Seguimiento de presupuesto','quotes','Hola {cliente}, ¿pudiste revisar el presupuesto {referencia}? Si quieres ajustamos cantidades o productos.',70),
 ('Respuesta a colaboración','partners','Hola {cliente}, gracias por proponer {producto} para nuestras cestas. Lo estamos valorando y te escribimos con los siguientes pasos.',80),
 ('Incidencia en tu envío','incidents','Hola {cliente}, hay una incidencia con tu pedido {pedido}: {detalle}. Ya estamos trabajando en ello y te mantenemos al tanto.',90)
on conflict (name) do nothing;

-- Bandeja de entrada de la web: todo lo que llega queda registrado con referencia.
create table if not exists public.web_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  kind text not null check (kind in ('pedido','cesta','presupuesto','colaboracion','contacto','seguimiento')),
  name text,
  phone text,
  email text,
  direction text,
  client_sex char(1),
  assigned_member text references public.team_members(id) on delete set null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'nuevo' check (status in ('nuevo','en_curso','cerrado','descartado')),
  related_table text,
  related_id uuid,
  handled_by uuid references auth.users(id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists web_requests_member_idx on public.web_requests(assigned_member, status, created_at desc);

-- updated_at en tablas nuevas o que no lo tenían
do $$ declare t text; begin
 foreach t in array array['team_members','carrier_rates','purchase_orders','incidents','message_templates','web_requests','carriers','suppliers'] loop
  execute format('drop trigger if exists touch_updated_at on public.%I', t);
  execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', t);
 end loop;
end $$;

-- ───────────────────────── 6. Auditoría inmutable ─────────────────────────
create or replace function public.vt_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; od jsonb := '{}'; nd jsonb := '{}'; k text; rid text;
begin
  if tg_op in ('UPDATE','DELETE') then o := to_jsonb(old); end if;
  if tg_op in ('INSERT','UPDATE') then n := to_jsonb(new); end if;
  rid := coalesce(n->>'id', o->>'id', n->>'key', o->>'key', concat_ws(':', coalesce(n->>'role',o->>'role'), coalesce(n->>'module',o->>'module')));
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(n) loop
      if k <> 'updated_at' and (o->k) is distinct from (n->k) then od := od || jsonb_build_object(k, o->k); nd := nd || jsonb_build_object(k, n->k); end if;
    end loop;
    if nd = '{}'::jsonb then return new; end if;
    o := od; n := nd;
  end if;
  insert into public.audit_log(table_name, record_id, action, actor_id, old_data, new_data)
  values (tg_table_name, rid, lower(tg_op), auth.uid(), o, n);
  return coalesce(new, old);
end $$;

do $$ declare t text; begin
 foreach t in array array['profiles','team_members','role_permissions','customers','customer_addresses','categories','products','collections','lots','lot_items',
   'orders','order_items','carriers','carrier_rates','shipments','suppliers','supplier_offers','purchase_orders','purchase_order_items','stock_movements',
   'quotes','quote_items','collaboration_leads','payments','refunds','expenses','incidents','tasks','documents','message_templates','business_settings','web_requests'] loop
  execute format('drop trigger if exists vt_audit on public.%I', t);
  execute format('create trigger vt_audit after insert or update or delete on public.%I for each row execute function public.vt_audit()', t);
 end loop;
end $$;

create or replace function public.vt_audit_immutable() returns trigger
language plpgsql as $$
begin
  if current_setting('vt.redacting', true) = 'on' then return coalesce(new, old); end if;
  raise exception 'AUDITORIA_INMUTABLE: el registro de auditoría no se puede modificar ni borrar.';
end $$;
drop trigger if exists audit_log_immutable on public.audit_log;
create trigger audit_log_immutable before update or delete on public.audit_log for each row execute function public.vt_audit_immutable();
revoke update, delete, truncate on public.audit_log from anon, authenticated;

-- Registro de exportaciones (CSV, copias).
create or replace function public.vt_log_export(p_entity text, p_rows integer, p_filters jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.vt_is_staff() then raise exception 'NO_AUTORIZADO'; end if;
  insert into public.audit_log(table_name, record_id, action, actor_id, new_data)
  values (left(coalesce(p_entity,'?'),60), null, 'export', auth.uid(), jsonb_build_object('rows', p_rows, 'filters', coalesce(p_filters,'{}'::jsonb)));
end $$;

-- ───────────────────────── 7. Pedidos: numeración, reparto, historial ─────────────────────────
create or replace function public.vt_orders_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.number is null or btrim(new.number) = '' then
      new.number := 'VT-' || to_char(now(),'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
    end if;
    if new.assigned_member is null then new.assigned_member := public.vt_route(new.direction, new.client_sex); end if;
    if new.created_by is null then new.created_by := auth.uid(); end if;
    if new.country is null then new.country := case when new.direction = 've-es' then 'España' else 'Venezuela' end; end if;
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    case new.status
      when 'aceptado' then new.confirmed_at := coalesce(new.confirmed_at, now());
      when 'pagado' then new.paid_at := coalesce(new.paid_at, now());
      when 'enviado' then new.shipped_at := coalesce(new.shipped_at, now());
      when 'entregado' then new.delivered_at := coalesce(new.delivered_at, now());
      when 'cancelado' then new.cancelled_at := coalesce(new.cancelled_at, now());
      else null;
    end case;
  end if;
  return new;
end $$;
drop trigger if exists vt_orders_before on public.orders;
create trigger vt_orders_before before insert or update on public.orders for each row execute function public.vt_orders_before();

create or replace function public.vt_notify_member(p_member text, p_kind text, p_title text, p_body text, p_link text) returns void
language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, kind, title, body, link)
  select tm.profile_id, p_kind, p_title, p_body, p_link from public.team_members tm
  where tm.id = p_member and tm.profile_id is not null and tm.active
$$;

create or replace function public.vt_orders_after() returns trigger
language plpgsql security definer set search_path = public as $$
declare st jsonb := coalesce((select value from public.business_settings where key = 'inventory'), '{}');
begin
  if tg_op = 'INSERT' then
    insert into public.activities(order_id, customer_id, activity_type, subject, created_by)
    values (new.id, new.customer_id, 'system', 'Pedido creado (' || coalesce(new.channel, new.source, 'web') || ')', auth.uid());
    perform public.vt_notify_member(new.assigned_member, 'order', 'Nuevo pedido ' || new.number, coalesce(new.client_name,'') || ' · ' || coalesce(new.items_text,''), '#/pedidos/' || new.id);
  elsif new.status is distinct from old.status then
    insert into public.activities(order_id, customer_id, activity_type, subject, created_by)
    values (new.id, new.customer_id, 'status_change', 'Estado: ' || old.status || ' → ' || new.status, auth.uid());
    if coalesce((st->>'auto_stock')::boolean, false) then
      if new.status = 'preparando' then perform public.vt_stock_reserve(new.id, true);
      elsif new.status = 'enviado' then perform public.vt_stock_consume(new.id, true);
      elsif new.status in ('cancelado','reembolsado') then perform public.vt_stock_release(new.id, true);
      end if;
    end if;
  end if;
  if tg_op = 'UPDATE' and new.assigned_member is distinct from old.assigned_member and new.assigned_member is not null then
    perform public.vt_notify_member(new.assigned_member, 'order', 'Te han asignado el pedido ' || new.number, coalesce(new.client_name,''), '#/pedidos/' || new.id);
  end if;
  return new;
end $$;

-- Coste unitario congelado en cada línea (histórico): producto o suma de la composición del pack.
create or replace function public.vt_lot_cost(p_lot uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select case when bool_and(p.unit_cost is not null) then round(sum(li.quantity * p.unit_cost), 2) end
  from public.lot_items li join public.products p on p.id = li.product_id where li.lot_id = p_lot
$$;
create or replace function public.vt_order_items_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.line_total := round(coalesce(new.unit_price,0) * new.qty, 2);
  return new;
end $$;
drop trigger if exists vt_order_items_before on public.order_items;
create trigger vt_order_items_before before insert or update on public.order_items for each row execute function public.vt_order_items_before();
create or replace function public.vt_order_items_cost() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.order_item_costs(order_item_id, unit_cost)
  values (new.id, case when new.product_id is not null then (select unit_cost from public.products where id = new.product_id)
                       when new.lot_id is not null then public.vt_lot_cost(new.lot_id) end)
  on conflict (order_item_id) do nothing;
  return null;
end $$;
drop trigger if exists vt_order_items_cost on public.order_items;
create trigger vt_order_items_cost after insert on public.order_items for each row execute function public.vt_order_items_cost();

-- ───────────────────────── 8. Inventario ─────────────────────────
alter table public.stock_movements alter column created_by set default auth.uid();
create or replace function public.vt_stock_apply() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.products set stock_quantity = stock_quantity +
    case new.movement_type when 'initial' then new.quantity when 'purchase' then new.quantity when 'return' then new.quantity
                           when 'sale' then -new.quantity when 'waste' then -new.quantity when 'adjustment' then new.quantity else 0 end
  where id = new.product_id and new.movement_type not in ('reservation','release');
  return null;
end $$;
drop trigger if exists vt_stock_apply on public.stock_movements;
create trigger vt_stock_apply after insert on public.stock_movements for each row execute function public.vt_stock_apply();

create or replace function public.vt_stock_immutable() returns trigger
language plpgsql as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  raise exception 'MOVIMIENTO_INMUTABLE: corrige con un ajuste de stock en lugar de editar o borrar movimientos.';
end $$;
drop trigger if exists vt_stock_immutable on public.stock_movements;
create trigger vt_stock_immutable before update or delete on public.stock_movements for each row execute function public.vt_stock_immutable();

-- Unidades de producto que necesita un pedido (los packs se desglosan por su composición).
create or replace function public.vt_order_needs(p_order uuid) returns table(product_id uuid, qty numeric)
language sql stable security definer set search_path = public as $$
  select x.product_id, sum(x.q) from (
    select oi.product_id, oi.qty::numeric as q from public.order_items oi where oi.order_id = p_order and oi.product_id is not null
    union all
    select li.product_id, li.quantity * oi.qty from public.order_items oi join public.lot_items li on li.lot_id = oi.lot_id
    where oi.order_id = p_order and oi.product_id is null and oi.lot_id is not null
  ) x group by x.product_id
$$;

create or replace function public.vt_check_order_access(p_order uuid, p_module text) returns void
language plpgsql security definer set search_path = public as $$
declare m text;
begin
  if auth.uid() is null then return; end if;
  select assigned_member into m from public.orders where id = p_order;
  if not found then raise exception 'NO_ENCONTRADO: el pedido no existe.'; end if;
  if not public.vt_edits(p_module, m) then raise exception 'NO_AUTORIZADO'; end if;
end $$;

create or replace function public.vt_stock_reserve(p_order uuid, p_internal boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not p_internal then perform public.vt_check_order_access(p_order, 'inventory'); end if;
  insert into public.stock_movements(product_id, movement_type, quantity, order_id, reason)
  select product_id, 'reservation', qty, p_order, 'Reserva del pedido' from public.vt_order_needs(p_order) where qty > 0
  on conflict (order_id, product_id) where movement_type = 'reservation' do nothing;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.vt_stock_release(p_order uuid, p_internal boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not p_internal then perform public.vt_check_order_access(p_order, 'inventory'); end if;
  insert into public.stock_movements(product_id, movement_type, quantity, order_id, reason)
  select r.product_id, 'release', r.quantity, p_order, 'Liberación de reserva'
  from public.stock_movements r where r.order_id = p_order and r.movement_type = 'reservation'
  on conflict (order_id, product_id) where movement_type = 'release' do nothing;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.vt_stock_consume(p_order uuid, p_internal boolean default false) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not p_internal then perform public.vt_check_order_access(p_order, 'inventory'); end if;
  insert into public.stock_movements(product_id, movement_type, quantity, order_id, reason)
  select product_id, 'sale', qty, p_order, 'Salida por envío' from public.vt_order_needs(p_order) where qty > 0
  on conflict (order_id, product_id) where movement_type = 'sale' and order_id is not null do nothing;
  get diagnostics n = row_count;
  perform public.vt_stock_release(p_order, true);
  return n;
end $$;

create or replace view public.vt_stock with (security_invoker = true) as
  select p.id as product_id, p.code, p.name, p.category_id, p.stock_quantity as on_hand,
         coalesce(r.reserved,0) as reserved, p.stock_quantity - coalesce(r.reserved,0) as available, p.min_stock,
         (p.stock_quantity - coalesce(r.reserved,0)) < p.min_stock as below_min
  from public.products p
  left join (select product_id, sum(case movement_type when 'reservation' then quantity else -quantity end) as reserved
             from public.stock_movements where movement_type in ('reservation','release') group by product_id) r on r.product_id = p.id;

-- Recepción de compras: suma stock una sola vez por recepción (p_receipt_ref).
create or replace function public.vt_receive_purchase(p_po uuid, p_lines jsonb, p_receipt_ref text) returns text
language plpgsql security definer set search_path = public as $$
declare l jsonb; v_q numeric; v_item public.purchase_order_items%rowtype; v_pending numeric;
begin
  if auth.uid() is not null and not public.vt_can('purchasing','write') then raise exception 'NO_AUTORIZADO'; end if;
  if coalesce(btrim(p_receipt_ref),'') = '' then raise exception 'FALTA_REFERENCIA_RECEPCION'; end if;
  if jsonb_typeof(p_lines) <> 'array' then raise exception 'LINEAS_NO_VALIDAS'; end if;
  perform 1 from public.purchase_orders where id = p_po and status not in ('cancelada') for update;
  if not found then raise exception 'NO_ENCONTRADO: compra inexistente o cancelada.'; end if;
  for l in select * from jsonb_array_elements(p_lines) loop
    v_q := (l->>'qty')::numeric;
    if v_q is null or v_q <= 0 then continue; end if;
    select * into v_item from public.purchase_order_items where purchase_order_id = p_po and product_id = (l->>'product_id')::uuid for update;
    if not found then raise exception 'PRODUCTO_NO_EN_COMPRA'; end if;
    insert into public.stock_movements(product_id, movement_type, quantity, unit_cost, purchase_order_id, reference, reason)
    values (v_item.product_id, 'purchase', v_q, v_item.unit_cost, p_po, p_receipt_ref, 'Recepción de compra')
    on conflict (purchase_order_id, product_id, reference) where movement_type = 'purchase' and purchase_order_id is not null do nothing;
    if found then update public.purchase_order_items set qty_received = qty_received + v_q where id = v_item.id; end if;
  end loop;
  select coalesce(sum(greatest(qty_ordered - qty_received, 0)),0) into v_pending from public.purchase_order_items where purchase_order_id = p_po;
  update public.purchase_orders set status = case when v_pending = 0 then 'recibida' else 'parcial' end,
         received_at = case when v_pending = 0 then now() else received_at end where id = p_po;
  return case when v_pending = 0 then 'recibida' else 'parcial' end;
end $$;

create or replace function public.vt_po_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.number is null then new.number := public.vt_next_number('OC'); end if;
  if new.created_by is null then new.created_by := auth.uid(); end if;
  return new;
end $$;
drop trigger if exists vt_po_before on public.purchase_orders;
create trigger vt_po_before before insert on public.purchase_orders for each row execute function public.vt_po_before();

create or replace function public.vt_po_totals() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_po uuid := coalesce(new.purchase_order_id, old.purchase_order_id);
begin
  update public.purchase_orders po set subtotal = coalesce((select sum(line_total) from public.purchase_order_items where purchase_order_id = v_po),0),
         total = coalesce((select sum(line_total) from public.purchase_order_items where purchase_order_id = v_po),0) + po.tax_amount
  where po.id = v_po;
  return null;
end $$;
drop trigger if exists vt_po_totals on public.purchase_order_items;
create trigger vt_po_totals after insert or update or delete on public.purchase_order_items for each row execute function public.vt_po_totals();

-- ───────────────────────── 9. Logística: comparador con tarifa congelada ─────────────────────────
create or replace function public.vt_rate_cost(r public.carrier_rates, p_kg_real numeric, p_volume_cm3 numeric)
returns table(boxes integer, kg_billable numeric, cost numeric)
language plpgsql immutable as $$
declare eff numeric; per numeric; bill numeric; b integer; one numeric; tot numeric; v_first numeric := r.first_kg; v_extra numeric := coalesce(r.extra_kg, r.first_kg);
begin
  if v_first is null then return; end if;
  eff := greatest(coalesce(p_kg_real,0), coalesce(p_volume_cm3,0) / r.vol_div);
  b := case when coalesce(r.max_box_kg,0) > 0 then greatest(1, ceil(eff / r.max_box_kg)::integer) else 1 end;
  per := eff / b;
  bill := greatest(1, ceil(per - 1e-9));
  one := v_first + (bill - 1) * v_extra;
  tot := greatest(coalesce(r.min_charge,0), one * b) + coalesce(r.per_box,0) * b + coalesce(r.pickup_fee,0);
  tot := tot * (1 + coalesce(r.fuel_pct,0) / 100);
  boxes := b; kg_billable := bill * b; cost := round(tot, 2);
  return next;
end $$;

-- Ranking de transportistas para un envío. Las tarifas no confirmadas salen marcadas (confirmed = false).
create or replace function public.vt_shipping_quote(p_kg_real numeric, p_volume_cm3 numeric default 0, p_route text default 'es-ve')
returns table(rate_id uuid, carrier_id bigint, carrier text, service text, rate_status text, confirmed boolean,
              boxes integer, kg_billable numeric, cost numeric, currency char(3), transit_days text)
language sql stable security invoker set search_path = public as $$
  select r.id, c.id, c.name, r.service, r.rate_status, (r.rate_status in ('publica','b2b') and r.confirmed_at is not null),
         q.boxes, q.kg_billable, q.cost, r.currency, r.transit_days
  from public.carrier_rates r
  join public.carriers c on c.id = r.carrier_id and c.enabled
  cross join lateral public.vt_rate_cost(r, p_kg_real, p_volume_cm3) q
  where r.route = coalesce(p_route,'es-ve') and r.rate_status <> 'vencida'
    and r.valid_from <= current_date and (r.valid_until is null or r.valid_until >= current_date)
  order by q.cost asc
$$;

create or replace function public.vt_assign_shipment(p_order uuid, p_rate uuid, p_kg_real numeric, p_volume_cm3 numeric default 0, p_tracking text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare r public.carrier_rates%rowtype; c public.carriers%rowtype; q record; worst numeric; v_id uuid; o public.orders%rowtype;
begin
  perform public.vt_check_order_access(p_order, 'logistics');
  select * into o from public.orders where id = p_order;
  select * into r from public.carrier_rates where id = p_rate;
  if not found then raise exception 'NO_ENCONTRADO: tarifa inexistente.'; end if;
  select * into c from public.carriers where id = r.carrier_id;
  select * into q from public.vt_rate_cost(r, p_kg_real, p_volume_cm3);
  if q.cost is null then raise exception 'TARIFA_INCOMPLETA: la tarifa no tiene precio del primer kilo.'; end if;
  select max(x.cost) into worst from public.carrier_rates rr cross join lateral public.vt_rate_cost(rr, p_kg_real, p_volume_cm3) x
   where rr.route = r.route and rr.rate_status <> 'vencida' and rr.valid_from <= current_date and (rr.valid_until is null or rr.valid_until >= current_date);
  insert into public.shipments(order_id, carrier_id, rate_id, rate_snapshot, route, cost, currency, boxes, kg_real, kg_volumetric, kg_billable, savings, tracking_number, status, created_by)
  values (p_order, c.id, r.id, to_jsonb(r) || jsonb_build_object('carrier_name', c.name, 'calculated_at', now()), r.route, q.cost, r.currency, q.boxes,
          p_kg_real, round(coalesce(p_volume_cm3,0) / r.vol_div, 3), q.kg_billable, round(coalesce(worst, q.cost) - q.cost, 2), nullif(btrim(coalesce(p_tracking,'')),''), 'assigned', auth.uid())
  on conflict (order_id) do update set carrier_id = excluded.carrier_id, rate_id = excluded.rate_id, rate_snapshot = excluded.rate_snapshot,
     route = excluded.route, cost = excluded.cost, currency = excluded.currency, boxes = excluded.boxes, kg_real = excluded.kg_real,
     kg_volumetric = excluded.kg_volumetric, kg_billable = excluded.kg_billable, savings = excluded.savings,
     tracking_number = coalesce(excluded.tracking_number, public.shipments.tracking_number), status = 'assigned'
  returning id into v_id;
  update public.orders set carrier_name = c.name, tracking = coalesce(nullif(btrim(coalesce(p_tracking,'')),''), tracking),
         kg_volumetric = round(coalesce(p_volume_cm3,0) / r.vol_div, 3), kg_billable = q.kg_billable
  where id = p_order;
  return v_id;
end $$;

-- ───────────────────────── 10. Pagos y finanzas ─────────────────────────
create or replace function public.vt_payment_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_order uuid := coalesce(new.order_id, old.order_id); paid numeric; refunded numeric; tot numeric;
begin
  if v_order is null then return null; end if;
  select coalesce(sum(amount),0) into paid from public.payments where order_id = v_order and status in ('completed','partially_refunded','refunded');
  select coalesce(sum(amount),0) into refunded from public.refunds where order_id = v_order and status = 'completado';
  select total into tot from public.orders where id = v_order;
  update public.orders set payment_status = case
      when paid > 0 and refunded >= paid then 'refunded'
      when tot > 0 and paid - refunded >= tot then 'paid'
      when paid - refunded > 0 then 'partial'
      else 'pending' end
  where id = v_order;
  return null;
end $$;
drop trigger if exists vt_payment_status on public.payments;
create trigger vt_payment_status after insert or update or delete on public.payments for each row execute function public.vt_payment_status();
drop trigger if exists vt_refund_status on public.refunds;
create trigger vt_refund_status after insert or update or delete on public.refunds for each row execute function public.vt_payment_status();

-- Rentabilidad por pedido: separa lo confirmado de lo estimado.
create or replace view public.vt_order_finance with (security_invoker = true) as
  select o.id as order_id, o.number, o.created_at, o.status, o.direction, o.assigned_member, o.currency,
         o.total, o.price_confirmed,
         coalesce(p.paid,0) - coalesce(rf.refunded,0) as collected,
         i.product_cost, i.cost_complete,
         s.cost as shipping_cost,
         coalesce(e.expenses,0) as other_expenses,
         o.total - coalesce(i.product_cost,0) - coalesce(s.cost,0) - coalesce(e.expenses,0) as margin,
         (o.price_confirmed and i.cost_complete and s.cost is not null) as margin_confirmed
  from public.orders o
  left join (select order_id, sum(amount) paid from public.payments where status in ('completed','partially_refunded','refunded') group by order_id) p on p.order_id = o.id
  left join (select order_id, sum(amount) refunded from public.refunds where status = 'completado' group by order_id) rf on rf.order_id = o.id
  left join (select oi.order_id, sum(c.unit_cost * oi.qty) product_cost, bool_and(c.unit_cost is not null) cost_complete
             from public.order_items oi left join public.order_item_costs c on c.order_item_id = oi.id group by oi.order_id) i on i.order_id = o.id
  left join public.shipments s on s.order_id = o.id
  left join (select order_id, sum(amount) expenses from public.expenses where status <> 'rejected' and order_id is not null group by order_id) e on e.order_id = o.id
  where o.deleted_at is null;

-- ───────────────────────── 11. Presupuestos, colaboraciones e incidencias ─────────────────────────
create or replace function public.vt_numbering_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'quotes' then
    if new.quote_number is null then new.quote_number := public.vt_next_number('PR'); end if;
    if new.assigned_member is null then new.assigned_member := public.vt_route(new.direction, new.client_sex); end if;
  elsif tg_table_name = 'collaboration_leads' then
    if new.reference is null then new.reference := public.vt_next_number('CO'); end if;
    if new.assigned_member is null then new.assigned_member := public.vt_route(case when new.country = 'Venezuela' then 've-es' else 'es-ve' end, new.contact_sex); end if;
  elsif tg_table_name = 'incidents' then
    if new.number is null then new.number := public.vt_next_number('IN'); end if;
    if new.assigned_member is null and new.order_id is not null then select assigned_member, customer_id into new.assigned_member, new.customer_id from public.orders where id = new.order_id; end if;
    if new.status in ('resuelta','cerrada') and new.resolved_at is null then new.resolved_at := now(); end if;
  end if;
  if new.created_by is null then new.created_by := auth.uid(); end if;
  return new;
end $$;
drop trigger if exists vt_numbering_before on public.quotes;
create trigger vt_numbering_before before insert on public.quotes for each row execute function public.vt_numbering_before();
drop trigger if exists vt_numbering_before on public.collaboration_leads;
create trigger vt_numbering_before before insert on public.collaboration_leads for each row execute function public.vt_numbering_before();
drop trigger if exists vt_numbering_before on public.incidents;
create trigger vt_numbering_before before insert or update on public.incidents for each row execute function public.vt_numbering_before();
alter table public.collaboration_leads add column if not exists created_by uuid references auth.users(id) on delete set null;

create or replace function public.vt_incident_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.vt_notify_member(new.assigned_member, 'incident', 'Incidencia ' || new.number, new.title, '#/incidencias/' || new.id);
  return null;
end $$;
drop trigger if exists vt_incident_notify on public.incidents;
create trigger vt_incident_notify after insert on public.incidents for each row execute function public.vt_incident_notify();

-- Convierte un presupuesto aceptado en pedido. Idempotente: si ya se convirtió devuelve el mismo pedido.
create or replace function public.vt_convert_quote(p_quote uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare q public.quotes%rowtype; v_order uuid; v_cust uuid; v_item uuid; li record;
begin
  select * into q from public.quotes where id = p_quote for update;
  if not found then raise exception 'NO_ENCONTRADO: presupuesto inexistente.'; end if;
  if auth.uid() is not null and not (public.vt_edits('quotes', q.assigned_member) and public.vt_can('orders','write')) then raise exception 'NO_AUTORIZADO'; end if;
  if q.converted_order_id is not null then return q.converted_order_id; end if;
  select id into v_order from public.orders where quote_id = q.id;
  if v_order is not null then update public.quotes set converted_order_id = v_order, status = 'converted' where id = q.id; return v_order; end if;
  if q.status <> 'accepted' then raise exception 'PRESUPUESTO_NO_ACEPTADO: marca el presupuesto como aceptado antes de convertirlo.'; end if;
  v_cust := q.customer_id;
  if v_cust is null and coalesce(q.contact_phone,'') <> '' then
    select id into v_cust from public.customers
     where deleted_at is null and regexp_replace(coalesce(phone,''),'\D','','g') = regexp_replace(q.contact_phone,'\D','','g') limit 1;
  end if;
  if v_cust is null then
    insert into public.customers(full_name, phone, email, customer_type, source, sex, assigned_member)
    values (coalesce(nullif(q.contact_name,''),'Cliente sin nombre'), q.contact_phone, q.contact_email,
            case q.request_type when 'wedding' then 'wedding' when 'event' then 'event' when 'corporate' then 'business' else 'individual' end,
            'presupuesto', q.client_sex, q.assigned_member)
    returning id into v_cust;
  end if;
  insert into public.orders(source, channel, direction, customer_id, client_name, client_phone, client_email, client_sex, recipient_name, recipient_phone,
                            country, city, subtotal, shipping_amount, tax_amount, total, currency, status, assigned_member, quote_id, price_confirmed, internal_notes)
  values ('quote', 'presupuesto', q.direction, v_cust, q.contact_name, q.contact_phone, q.contact_email, q.client_sex,
          coalesce(nullif(q.contact_name,''),'Pendiente de indicar'), q.contact_phone, q.delivery_country, q.delivery_city,
          coalesce(q.subtotal,0), coalesce(q.shipping_amount,0), coalesce(q.tax_amount,0), coalesce(q.total,0), q.currency, 'aceptado',
          q.assigned_member, q.id, q.total is not null, 'Creado desde el presupuesto ' || q.quote_number)
  returning id into v_order;
  for li in select qi.*, coalesce(p.code, l.code) as icode, coalesce(p.net_weight_g, l.target_net_weight_g, 0) as inet,
                   coalesce(p.net_weight_g + p.packaging_weight_g, l.packed_weight_g, 0) as igross
            from public.quote_items qi left join public.products p on p.id = qi.product_id left join public.lots l on l.id = qi.lot_id
            where qi.quote_id = q.id order by qi.sort_order loop
    insert into public.order_items(order_id, product_id, lot_id, code, lot_name, qty, unit_price, unit_net_weight_g, unit_packed_weight_g)
    values (v_order, li.product_id, li.lot_id, li.icode, li.description, greatest(1, ceil(li.quantity))::int, coalesce(li.unit_price,0), li.inet, li.igross)
    returning id into v_item;
    if li.unit_cost is not null then
      insert into public.order_item_costs(order_item_id, unit_cost, source) values (v_item, li.unit_cost, 'presupuesto')
      on conflict (order_item_id) do update set unit_cost = excluded.unit_cost, source = 'presupuesto';
    end if;
  end loop;
  update public.orders set items_text = (select string_agg(qty || '× ' || coalesce(lot_name, code, ''), ', ') from public.order_items where order_id = v_order),
         kg_net = coalesce((select sum(qty * unit_net_weight_g) / 1000.0 from public.order_items where order_id = v_order), 0),
         kg_gross = coalesce((select sum(qty * unit_packed_weight_g) / 1000.0 from public.order_items where order_id = v_order), 0)
  where id = v_order;
  update public.quotes set status = 'converted', converted_order_id = v_order, customer_id = v_cust where id = q.id;
  return v_order;
end $$;

-- ───────────────────────── 12. Entrada desde la web (funciones públicas) ─────────────────────────
-- Pedido del checkout. Mismo contrato que la v1; ahora acepta packs (lots) y productos y asigna responsable.
create or replace function public.create_order(p_items jsonb, p_recipient jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid(); v_dir text; v_sex text; v_buyer text; v_name text; v_phone text; v_addr text; v_customer uuid;
  v_order public.orders%rowtype; v_item jsonb; v_lot public.lots%rowtype; v_prod public.products%rowtype; v_qty integer;
  v_net numeric := 0; v_gross numeric := 0; v_sub numeric := 0; v_count integer := 0; v_priced boolean := true; v_code text;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'PEDIDO_NO_VALIDO: el pedido no contiene productos válidos.';
  end if;
  if p_recipient is null or jsonb_typeof(p_recipient) <> 'object' or length(p_recipient::text) > 4000 then raise exception 'DATOS_NO_VALIDOS'; end if;
  v_name := left(btrim(coalesce(p_recipient->>'name','')), 120);
  v_phone := left(btrim(coalesce(p_recipient->>'phone','')), 30);
  v_addr := left(btrim(coalesce(p_recipient->>'address','')), 300);
  if length(v_name) < 2 or length(regexp_replace(v_phone,'\D','','g')) < 6 or length(v_addr) < 8 then
    raise exception 'DATOS_DESTINATARIO: faltan el nombre, el teléfono o la dirección del destinatario.';
  end if;
  v_dir := case p_recipient->>'dir' when 've-es' then 've-es' when 'domestic' then 'domestic' else 'es-ve' end;
  v_sex := case p_recipient->>'sex' when 'f' then 'f' when 'm' then 'm' else null end;
  v_buyer := nullif(left(btrim(coalesce(p_recipient->>'buyer','')), 120), '');
  perform public.vt_throttle('create_order', 30, interval '10 minutes');
  if v_user is not null then
    perform public.vt_throttle('create_order:' || v_user, 5, interval '10 minutes');
    select id into v_customer from public.customers where auth_user_id = v_user;
    if v_customer is null then
      insert into public.customers(full_name, email, auth_user_id, source, sex, privacy_consent_at, consent_source)
      values (coalesce(v_buyer, v_name), (select email from auth.users where id = v_user), v_user, 'web', v_sex, now(), 'checkout web')
      returning id into v_customer;
    end if;
  end if;
  insert into public.orders(user_id, customer_id, source, channel, direction, client_name, client_sex, recipient_name, recipient_phone, recipient_document,
                            country, state, city, address, reference, customer_message, privacy_accepted_at, status, payment_status)
  values (v_user, v_customer, 'web', 'web', v_dir, v_buyer, v_sex, v_name, v_phone, nullif(left(btrim(coalesce(p_recipient->>'cedula','')),30),''),
          case when v_dir = 've-es' then 'España' else 'Venezuela' end, left(p_recipient->>'state',80), left(p_recipient->>'city',80), v_addr,
          left(p_recipient->>'reference',200), left(p_recipient->>'message',300), now(), 'recibido', 'pending')
  returning * into v_order;
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := greatest(1, least(100, coalesce((v_item->>'qty')::integer, 1)));
    v_code := left(btrim(coalesce(v_item->>'code','')), 40);
    select * into v_lot from public.lots where code = v_code and status = 'published';
    if found then
      insert into public.order_items(order_id, lot_id, code, lot_name, qty, unit_price, unit_net_weight_g, unit_packed_weight_g)
      values (v_order.id, v_lot.id, v_lot.code, v_lot.name, v_qty, coalesce(v_lot.sale_price,0), v_lot.target_net_weight_g, v_lot.packed_weight_g);
      v_net := v_net + v_lot.target_net_weight_g * v_qty / 1000.0; v_gross := v_gross + v_lot.packed_weight_g * v_qty / 1000.0;
      if v_lot.sale_price is null or not v_lot.price_confirmed then v_priced := false; end if;
      v_sub := v_sub + coalesce(v_lot.sale_price,0) * v_qty;
    else
      select * into v_prod from public.products where code = v_code and active;
      if not found then raise exception 'NO_DISPONIBLE: % ya no está disponible.', v_code; end if;
      insert into public.order_items(order_id, product_id, code, lot_name, qty, unit_price, unit_net_weight_g, unit_packed_weight_g)
      values (v_order.id, v_prod.id, v_prod.code, v_prod.name, v_qty, coalesce(v_prod.sale_price,0), v_prod.net_weight_g, v_prod.net_weight_g + v_prod.packaging_weight_g);
      v_net := v_net + v_prod.net_weight_g * v_qty / 1000.0; v_gross := v_gross + (v_prod.net_weight_g + v_prod.packaging_weight_g) * v_qty / 1000.0;
      if v_prod.sale_price is null then v_priced := false; end if;
      v_sub := v_sub + coalesce(v_prod.sale_price,0) * v_qty;
    end if;
    v_count := v_count + 1;
  end loop;
  update public.orders set kg_net = round(v_net,3), kg_gross = round(v_gross,3), subtotal = v_sub, total = v_sub, price_confirmed = v_priced,
         items_text = (select string_agg(qty || '× ' || lot_name, ', ') from public.order_items where order_id = v_order.id)
  where id = v_order.id returning * into v_order;
  if v_customer is not null then
    insert into public.customer_addresses(customer_id, label, recipient_name, phone, country, state, city, address_line, reference, document_id)
    select v_customer, 'Último envío', v_name, v_phone, v_order.country, v_order.state, v_order.city, v_addr, v_order.reference, v_order.recipient_document
    where not exists (select 1 from public.customer_addresses a where a.customer_id = v_customer and a.address_line = v_addr and coalesce(a.phone,'') = v_phone);
  end if;
  insert into public.web_requests(reference, kind, name, direction, client_sex, assigned_member, payload, related_table, related_id, status)
  values (v_order.number, 'pedido', v_buyer, v_dir, v_sex, v_order.assigned_member, jsonb_build_object('items', p_items), 'orders', v_order.id, 'en_curso');
  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', case when v_priced then v_order.total end,
                            'currency', v_order.currency, 'status', v_order.status, 'items_count', v_count,
                            'assigned_member', v_order.assigned_member,
                            'member_name', (select full_name from public.team_members where id = v_order.assigned_member));
end $$;

-- Presupuestos (bodas, eventos, empresas), cestas personalizadas, colaboraciones, contacto y seguimiento.
create or replace function public.vt_web_request(p_kind text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := lower(coalesce(p_kind,'')); v_ref text; v_dir text; v_sex text; v_member text; v_name text; v_phone text; v_email text;
  v_id uuid; v_table text; v_type text; v_tipo text;
begin
  if v_kind not in ('presupuesto','cesta','colaboracion','contacto','seguimiento') then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or length(p_data::text) > 6000 then raise exception 'SOLICITUD_NO_VALIDA'; end if;
  if coalesce(p_data->>'website','') <> '' then return jsonb_build_object('reference', 'WR-' || to_char(now(),'YYYY') || '-0000'); end if;  -- trampa anti-bots
  perform public.vt_throttle('web_request', 80, interval '10 minutes');
  v_name := left(btrim(coalesce(p_data->>'name','')), 120);
  if length(v_name) < 2 then raise exception 'FALTA_NOMBRE: indica tu nombre.'; end if;
  v_phone := nullif(left(btrim(coalesce(p_data->>'phone','')), 30), '');
  v_email := nullif(left(lower(btrim(coalesce(p_data->>'email',''))), 160), '');
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then v_email := null; end if;
  v_dir := case p_data->>'dir' when 've-es' then 've-es' else 'es-ve' end;
  if v_kind in ('presupuesto','colaboracion') and coalesce(p_data->>'country', p_data->>'pais','') = 'Venezuela' then v_dir := 've-es'; end if;
  v_sex := case p_data->>'sex' when 'f' then 'f' when 'm' then 'm' else null end;
  v_member := public.vt_route(v_dir, v_sex);
  if v_kind in ('presupuesto','cesta') then
    v_tipo := lower(coalesce(p_data->>'tipo',''));
    v_type := case when v_kind = 'cesta' then 'custom_basket' when v_tipo like 'boda%' then 'wedding' when v_tipo like 'evento%' then 'event'
                   when v_tipo like 'empresa%' then 'corporate' else 'other' end;
    insert into public.quotes(request_type, title, contact_name, contact_phone, contact_email, client_sex, direction, event_date_text, delivery_country, delivery_city,
                              quantity, budget_text, notes, source, assigned_member, status, payload)
    values (v_type, left(coalesce(p_data->>'tipo', case when v_kind = 'cesta' then 'Cesta personalizada' else 'Presupuesto' end),80), v_name, v_phone, v_email, v_sex, v_dir,
            left(p_data->>'fecha',80), left(coalesce(p_data->>'pais', p_data->>'country', case when v_dir = 've-es' then 'Venezuela' else 'España' end),60), left(p_data->>'lugar',120),
            greatest(1, least(100000, coalesce(nullif(regexp_replace(coalesce(p_data->>'num',''),'\D','','g'),'')::integer, 1))),
            left(p_data->>'ppto',80), left(coalesce(p_data->>'det', p_data->>'detalle',''),2000), 'web', v_member, 'new', p_data - 'website')
    returning id, quote_number into v_id, v_ref; v_table := 'quotes';
  elsif v_kind = 'colaboracion' then
    if length(btrim(coalesce(p_data->>'company',''))) < 2 then raise exception 'FALTA_EMPRESA: indica la empresa o marca.'; end if;
    insert into public.collaboration_leads(company_name, contact_name, contact_sex, phone, email, products, target_collection, country, collaboration_type, offered_terms, status, source, assigned_member, payload)
    values (left(btrim(p_data->>'company'),120), v_name, v_sex, v_phone, v_email, left(p_data->>'products',1000), left(p_data->>'cesta',80),
            left(coalesce(p_data->>'pais', p_data->>'country'),60), left(p_data->>'tipo',80), left(p_data->>'cond',1000), 'new', 'web', v_member, p_data - 'website')
    returning id, reference into v_id, v_ref; v_table := 'collaboration_leads';
  else
    v_ref := public.vt_next_number('WR');
  end if;
  insert into public.web_requests(reference, kind, name, phone, email, direction, client_sex, assigned_member, payload, related_table, related_id)
  values (v_ref, v_kind, v_name, v_phone, v_email, v_dir, v_sex, v_member, p_data - 'website', v_table, v_id);
  if v_id is null then
    perform public.vt_notify_member(v_member, 'web', 'Nueva solicitud ' || v_ref, v_kind || ' · ' || v_name, '#/bandeja');
  else
    perform public.vt_notify_member(v_member, 'web', 'Nueva solicitud ' || v_ref, v_kind || ' · ' || v_name, case v_table when 'quotes' then '#/presupuestos/' else '#/colaboraciones/' end || v_id);
  end if;
  return jsonb_build_object('reference', v_ref, 'assigned_member', v_member, 'member_name', (select full_name from public.team_members where id = v_member));
end $$;

-- Seguimiento público: solo con número de pedido + últimos 4 dígitos del teléfono del destinatario.
create or replace function public.vt_track_order(p_number text, p_phone_last4 text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o public.orders%rowtype; d text := right(regexp_replace(coalesce(p_phone_last4,''),'\D','','g'), 4); n text := upper(left(btrim(coalesce(p_number,'')), 40));
begin
  if length(d) < 4 or length(n) < 6 then raise exception 'VERIFICACION_REQUERIDA: indica el número de pedido y los 4 últimos dígitos del teléfono del destinatario.'; end if;
  perform public.vt_throttle('track', 300, interval '10 minutes');
  perform public.vt_throttle('track:' || n, 8, interval '1 hour');
  select * into o from public.orders where upper(number) = n and deleted_at is null;
  if not found or right(regexp_replace(coalesce(o.recipient_phone,''),'\D','','g'), 4) <> d then return jsonb_build_object('found', false); end if;
  return jsonb_build_object('found', true, 'number', o.number, 'status', o.status, 'updated_at', o.updated_at,
                            'carrier', o.carrier_name, 'tracking', o.tracking,
                            'shipped_at', o.shipped_at, 'delivered_at', o.delivered_at);
end $$;

-- ───────────────────────── 13. Protección de datos (RGPD) ─────────────────────────
create or replace function public.vt_anonymize_customer(p_customer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_orders uuid[];
begin
  if auth.uid() is not null and public.vt_role() not in ('owner','admin') then raise exception 'NO_AUTORIZADO'; end if;
  select coalesce(array_agg(id), '{}') into v_orders from public.orders where customer_id = p_customer;
  update public.customers set full_name = 'Cliente anonimizado', email = null, phone = null, notes = null, tags = '{}', auth_user_id = null,
         marketing_consent = false, data_deletion_requested_at = coalesce(data_deletion_requested_at, now()) where id = p_customer;
  delete from public.customer_addresses where customer_id = p_customer;
  update public.quotes set contact_name = 'Anonimizado', contact_phone = null, contact_email = null, payload = null where customer_id = p_customer;
  update public.web_requests set name = 'Anonimizado', phone = null, email = null, payload = '{}' where related_table = 'orders' and related_id = any(v_orders);
  update public.orders set client_name = 'Anonimizado', client_phone = null, client_email = null, recipient_name = 'Anonimizado', recipient_phone = null,
         recipient_document = null, address = null, reference = null, customer_message = null, postal_code = null where id = any(v_orders);
  perform set_config('vt.redacting', 'on', true);
  update public.audit_log set old_data = case when old_data is null then null else '{"redactado":true}'::jsonb end,
                              new_data = case when new_data is null then null else '{"redactado":true}'::jsonb end
   where (table_name = 'customers' and record_id = p_customer::text) or (table_name = 'orders' and record_id = any(select x::text from unnest(v_orders) x))
      or (table_name = 'customer_addresses' and (old_data->>'customer_id' = p_customer::text or new_data->>'customer_id' = p_customer::text));
  perform set_config('vt.redacting', 'off', true);
  insert into public.audit_log(table_name, record_id, action, actor_id, new_data) values ('customers', p_customer::text, 'anonymize', auth.uid(), '{"motivo":"supresión RGPD"}');
end $$;

-- ───────────────────────── 14. Políticas RLS ─────────────────────────
do $$ declare t text; begin
 foreach t in array array['team_members','role_permissions','carrier_rates','purchase_orders','purchase_order_items','refunds','incidents','notifications',
                          'documents','message_templates','web_requests','vt_counters','vt_rate_limits'] loop
  execute format('alter table public.%I enable row level security', t);
 end loop;
end $$;
revoke all on public.vt_counters, public.vt_rate_limits from anon, authenticated;

drop policy if exists "customers_self_or_admin_read" on public.customers;
drop policy if exists customers_admin_read on public.customers;
create policy customers_admin_read on public.customers for select to authenticated using (public.is_vt_admin());

-- Costes internos de líneas: solo finanzas
alter table public.order_item_costs enable row level security;
drop policy if exists item_costs_read on public.order_item_costs;
drop policy if exists item_costs_write on public.order_item_costs;
create policy item_costs_read on public.order_item_costs for select to authenticated using ((select public.vt_can('finance','read')));
create policy item_costs_write on public.order_item_costs for update to authenticated using ((select public.vt_can('finance','write'))) with check ((select public.vt_can('finance','write')));
revoke all on public.vt_stock, public.vt_order_finance from anon;

-- Catálogo: el público solo ve lo publicado y nunca costes, proveedores ni stock.
drop policy if exists "catalog_products_read" on public.products;
drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon using (active and publication = 'published');
revoke select on public.products from anon;
grant select (id, code, name, description, category_id, unit, net_weight_g, packaging_weight_g, length_cm, width_cm, height_cm, sale_price, currency, brand, image_url, active, publication)
  on public.products to anon;

-- Macro para tablas cuyo acceso depende solo del módulo.
create or replace function public.vt_module_policies(p_table text, p_module text) returns void
language plpgsql as $$
begin
  execute format('drop policy if exists %I on public.%I', p_table || '_m_read', p_table);
  execute format('drop policy if exists %I on public.%I', p_table || '_m_ins', p_table);
  execute format('drop policy if exists %I on public.%I', p_table || '_m_upd', p_table);
  execute format('drop policy if exists %I on public.%I', p_table || '_m_del', p_table);
  execute format('create policy %I on public.%I for select to authenticated using ((select public.vt_can(%L,''read'')))', p_table || '_m_read', p_table, p_module);
  execute format('create policy %I on public.%I for insert to authenticated with check ((select public.vt_can(%L,''write'')))', p_table || '_m_ins', p_table, p_module);
  execute format('create policy %I on public.%I for update to authenticated using ((select public.vt_can(%L,''write''))) with check ((select public.vt_can(%L,''write'')))', p_table || '_m_upd', p_table, p_module, p_module);
  execute format('create policy %I on public.%I for delete to authenticated using ((select public.vt_can(%L,''delete'')))', p_table || '_m_del', p_table, p_module);
end $$;
do $$ declare r record; begin
  for r in select * from (values
  ('categories','catalog'),('products','catalog'),('collections','catalog'),('lots','catalog'),('lot_items','catalog'),
  ('carriers','logistics'),('carrier_rates','logistics'),('suppliers','partners'),('supplier_offers','partners'),
  ('purchase_orders','purchasing'),('purchase_order_items','purchasing'),('expenses','finance'),('message_templates','templates')
) as x(t, m) loop perform public.vt_module_policies(r.t, r.m); end loop;
end $$;
-- Los movimientos de stock solo se leen y se crean (nunca se editan).
drop policy if exists stock_m_read on public.stock_movements;
drop policy if exists stock_m_ins on public.stock_movements;
create policy stock_m_read on public.stock_movements for select to authenticated using ((select public.vt_can('inventory','read')));
create policy stock_m_ins on public.stock_movements for insert to authenticated with check ((select public.vt_can('inventory','write')) and movement_type in ('initial','adjustment','return','waste','purchase'));

-- Equipo, permisos y ajustes
drop policy if exists team_read on public.team_members;
drop policy if exists team_write on public.team_members;
create policy team_read on public.team_members for select to authenticated using ((select public.vt_is_staff()));
create policy team_write on public.team_members for all to authenticated using ((select public.vt_can('team','write'))) with check ((select public.vt_can('team','write')));
drop policy if exists perms_read on public.role_permissions;
drop policy if exists perms_owner on public.role_permissions;
create policy perms_read on public.role_permissions for select to authenticated using ((select public.vt_is_staff()));
create policy perms_owner on public.role_permissions for all to authenticated using ((select public.vt_role()) = 'owner') with check ((select public.vt_role()) = 'owner');
drop policy if exists profiles_staff_read on public.profiles;
create policy profiles_staff_read on public.profiles for select to authenticated using ((select public.vt_can('team','read')) and role <> 'customer');
drop policy if exists settings_staff_read on public.business_settings;
drop policy if exists settings_staff_write on public.business_settings;
create policy settings_staff_read on public.business_settings for select to authenticated using ((select public.vt_is_staff()));
create policy settings_staff_write on public.business_settings for update to authenticated using ((select public.vt_can('settings','write'))) with check ((select public.vt_can('settings','write')));
drop policy if exists audit_module_read on public.audit_log;
create policy audit_module_read on public.audit_log for select to authenticated using ((select public.vt_can('audit','read')));

-- Pedidos y líneas (alcance: todo o solo lo asignado)
drop policy if exists orders_staff_read on public.orders;
drop policy if exists orders_staff_ins on public.orders;
drop policy if exists orders_staff_upd on public.orders;
drop policy if exists orders_staff_del on public.orders;
create policy orders_staff_read on public.orders for select to authenticated using ((select public.vt_can('orders','read')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member())));
create policy orders_staff_ins on public.orders for insert to authenticated with check ((select public.vt_can('orders','write')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member())));
create policy orders_staff_upd on public.orders for update to authenticated using ((select public.vt_can('orders','write')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member()))) with check ((select public.vt_can('orders','write')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member())));
create policy orders_staff_del on public.orders for delete to authenticated using ((select public.vt_can('orders','delete')) and ((select public.vt_can('orders','read')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member()))));
drop policy if exists order_items_staff_read on public.order_items;
drop policy if exists order_items_staff_write on public.order_items;
create policy order_items_staff_read on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy order_items_staff_write on public.order_items for all to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and public.vt_edits('orders', o.assigned_member)))
  with check (exists (select 1 from public.orders o where o.id = order_id and public.vt_edits('orders', o.assigned_member)));

-- Clientes y destinatarios
drop policy if exists customers_staff_read on public.customers;
drop policy if exists customers_staff_ins on public.customers;
drop policy if exists customers_staff_upd on public.customers;
drop policy if exists customers_staff_del on public.customers;
create policy customers_staff_read on public.customers for select to authenticated using (
  (select public.vt_can('customers','read')) and ((select public.vt_scope_all('customers')) or assigned_member = (select public.vt_my_member())
   or exists (select 1 from public.orders o where o.customer_id = customers.id and o.assigned_member = (select public.vt_my_member()))));
create policy customers_staff_ins on public.customers for insert to authenticated with check (
  (select public.vt_can('customers','write')) and ((select public.vt_scope_all('customers')) or assigned_member = (select public.vt_my_member())));
create policy customers_staff_upd on public.customers for update to authenticated using (
  (select public.vt_can('customers','write')) and ((select public.vt_scope_all('customers')) or assigned_member = (select public.vt_my_member())
   or exists (select 1 from public.orders o where o.customer_id = customers.id and o.assigned_member = (select public.vt_my_member()))))
  with check ((select public.vt_can('customers','write')));
create policy customers_staff_del on public.customers for delete to authenticated using ((select public.vt_can('customers','delete')) and (select public.vt_scope_all('customers')));
drop policy if exists addresses_staff on public.customer_addresses;
create policy addresses_staff on public.customer_addresses for all to authenticated
  using (exists (select 1 from public.customers c where c.id = customer_id) and (select public.vt_can('customers','read')))
  with check (exists (select 1 from public.customers c where c.id = customer_id) and (select public.vt_can('customers','write')));

-- Logística por pedido
drop policy if exists shipments_staff_read on public.shipments;
drop policy if exists shipments_staff_write on public.shipments;
create policy shipments_staff_read on public.shipments for select to authenticated using (
  (select public.vt_can('logistics','read')) and exists (select 1 from public.orders o where o.id = order_id and public.vt_sees('logistics', o.assigned_member)));
create policy shipments_staff_write on public.shipments for all to authenticated
  using ((select public.vt_can('logistics','write')) and exists (select 1 from public.orders o where o.id = order_id and public.vt_edits('logistics', o.assigned_member)))
  with check ((select public.vt_can('logistics','write')) and exists (select 1 from public.orders o where o.id = order_id and public.vt_edits('logistics', o.assigned_member)));

-- Presupuestos y líneas
drop policy if exists quotes_staff_read on public.quotes;
drop policy if exists quotes_staff_ins on public.quotes;
drop policy if exists quotes_staff_upd on public.quotes;
drop policy if exists quotes_staff_del on public.quotes;
create policy quotes_staff_read on public.quotes for select to authenticated using ((select public.vt_can('quotes','read')) and ((select public.vt_scope_all('quotes')) or assigned_member = (select public.vt_my_member())));
create policy quotes_staff_ins on public.quotes for insert to authenticated with check ((select public.vt_can('quotes','write')) and ((select public.vt_scope_all('quotes')) or assigned_member = (select public.vt_my_member())));
create policy quotes_staff_upd on public.quotes for update to authenticated using ((select public.vt_can('quotes','write')) and ((select public.vt_scope_all('quotes')) or assigned_member = (select public.vt_my_member()))) with check ((select public.vt_can('quotes','write')) and ((select public.vt_scope_all('quotes')) or assigned_member = (select public.vt_my_member())));
create policy quotes_staff_del on public.quotes for delete to authenticated using ((select public.vt_can('quotes','delete')) and ((select public.vt_can('quotes','read')) and ((select public.vt_scope_all('quotes')) or assigned_member = (select public.vt_my_member()))));
drop policy if exists quote_items_staff on public.quote_items;
create policy quote_items_staff on public.quote_items for all to authenticated
  using (exists (select 1 from public.quotes q where q.id = quote_id))
  with check (exists (select 1 from public.quotes q where q.id = quote_id and public.vt_edits('quotes', q.assigned_member)));

-- Colaboraciones
drop policy if exists collab_staff_read on public.collaboration_leads;
drop policy if exists collab_staff_ins on public.collaboration_leads;
drop policy if exists collab_staff_upd on public.collaboration_leads;
drop policy if exists collab_staff_del on public.collaboration_leads;
create policy collab_staff_read on public.collaboration_leads for select to authenticated using ((select public.vt_can('partners','read')) and ((select public.vt_scope_all('partners')) or assigned_member = (select public.vt_my_member())));
create policy collab_staff_ins on public.collaboration_leads for insert to authenticated with check ((select public.vt_can('partners','write')) and ((select public.vt_scope_all('partners')) or assigned_member = (select public.vt_my_member())));
create policy collab_staff_upd on public.collaboration_leads for update to authenticated using ((select public.vt_can('partners','write')) and ((select public.vt_scope_all('partners')) or assigned_member = (select public.vt_my_member()))) with check ((select public.vt_can('partners','write')) and ((select public.vt_scope_all('partners')) or assigned_member = (select public.vt_my_member())));
create policy collab_staff_del on public.collaboration_leads for delete to authenticated using ((select public.vt_can('partners','delete')) and ((select public.vt_can('partners','read')) and ((select public.vt_scope_all('partners')) or assigned_member = (select public.vt_my_member()))));

-- Cobros y devoluciones (alcance por el pedido o presupuesto)
drop policy if exists payments_staff_read on public.payments;
drop policy if exists payments_staff_write on public.payments;
create policy payments_staff_read on public.payments for select to authenticated using ((select public.vt_can('payments','read')) and (
  (select public.vt_scope_all('payments')) or exists (select 1 from public.orders o where o.id = order_id and o.assigned_member = (select public.vt_my_member()))
  or exists (select 1 from public.quotes q where q.id = quote_id and q.assigned_member = (select public.vt_my_member()))));
create policy payments_staff_write on public.payments for all to authenticated
  using ((select public.vt_can('payments','write')) and ((select public.vt_scope_all('payments'))
    or exists (select 1 from public.orders o where o.id = order_id and o.assigned_member = (select public.vt_my_member()))))
  with check ((select public.vt_can('payments','write')) and ((select public.vt_scope_all('payments'))
    or exists (select 1 from public.orders o where o.id = order_id and o.assigned_member = (select public.vt_my_member()))));
drop policy if exists refunds_staff_read on public.refunds;
drop policy if exists refunds_staff_write on public.refunds;
create policy refunds_staff_read on public.refunds for select to authenticated using ((select public.vt_can('payments','read')) and (
  (select public.vt_scope_all('payments')) or exists (select 1 from public.orders o where o.id = order_id and o.assigned_member = (select public.vt_my_member()))));
create policy refunds_staff_write on public.refunds for all to authenticated
  using ((select public.vt_can('payments','write')) and (select public.vt_scope_all('payments')))
  with check ((select public.vt_can('payments','write')) and (select public.vt_scope_all('payments')));

-- Incidencias
drop policy if exists incidents_staff_read on public.incidents;
drop policy if exists incidents_staff_ins on public.incidents;
drop policy if exists incidents_staff_upd on public.incidents;
drop policy if exists incidents_staff_del on public.incidents;
create policy incidents_staff_read on public.incidents for select to authenticated using ((select public.vt_can('incidents','read')) and ((select public.vt_scope_all('incidents')) or assigned_member = (select public.vt_my_member())));
create policy incidents_staff_ins on public.incidents for insert to authenticated with check ((select public.vt_can('incidents','write')) and ((select public.vt_scope_all('incidents')) or assigned_member = (select public.vt_my_member())));
create policy incidents_staff_upd on public.incidents for update to authenticated using ((select public.vt_can('incidents','write')) and ((select public.vt_scope_all('incidents')) or assigned_member = (select public.vt_my_member()))) with check ((select public.vt_can('incidents','write')) and ((select public.vt_scope_all('incidents')) or assigned_member = (select public.vt_my_member())));
create policy incidents_staff_del on public.incidents for delete to authenticated using ((select public.vt_can('incidents','delete')) and ((select public.vt_can('incidents','read')) and ((select public.vt_scope_all('incidents')) or assigned_member = (select public.vt_my_member()))));

-- Tareas y actividad
drop policy if exists tasks_staff on public.tasks;
create policy tasks_staff on public.tasks for all to authenticated
  using ((select public.vt_can('tasks','read')) and ((select public.vt_scope_all('tasks')) or assigned_to = (select auth.uid()) or created_by = (select auth.uid())
         or assigned_member = (select public.vt_my_member())))
  with check ((select public.vt_can('tasks','write')) and ((select public.vt_scope_all('tasks')) or assigned_to = (select auth.uid()) or created_by = (select auth.uid())
         or assigned_member = (select public.vt_my_member())));
drop policy if exists activities_staff_read on public.activities;
drop policy if exists activities_staff_ins on public.activities;
drop policy if exists activities_own_upd on public.activities;
create policy activities_staff_read on public.activities for select to authenticated using ((select public.vt_is_staff()) and (
  created_by = (select auth.uid())
  or (order_id is not null and exists (select 1 from public.orders o where o.id = order_id))
  or (customer_id is not null and exists (select 1 from public.customers c where c.id = customer_id))
  or (quote_id is not null and exists (select 1 from public.quotes q where q.id = quote_id))
  or (lead_id is not null and exists (select 1 from public.collaboration_leads l where l.id = lead_id))
  or (supplier_id is not null and (select public.vt_can('partners','read')))));
create policy activities_staff_ins on public.activities for insert to authenticated with check ((select public.vt_is_staff()) and created_by = (select auth.uid())
  and activity_type in ('call','whatsapp','email','meeting','note'));
create policy activities_own_upd on public.activities for update to authenticated using (created_by = (select auth.uid()) and activity_type in ('call','whatsapp','email','meeting','note'))
  with check (created_by = (select auth.uid()) and activity_type in ('call','whatsapp','email','meeting','note'));

-- Notificaciones: cada persona solo las suyas
drop policy if exists notifications_own on public.notifications;
drop policy if exists notifications_own_upd on public.notifications;
create policy notifications_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_own_upd on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Documentos: los ve quien puede ver el registro al que pertenecen
drop policy if exists documents_staff_read on public.documents;
drop policy if exists documents_staff_ins on public.documents;
drop policy if exists documents_staff_del on public.documents;
drop policy if exists documents_staff_upd on public.documents;
create policy documents_staff_read on public.documents for select to authenticated using ((select public.vt_is_staff()) and (
     (order_id is not null and exists (select 1 from public.orders o where o.id = order_id))
  or (customer_id is not null and exists (select 1 from public.customers c where c.id = customer_id))
  or (quote_id is not null and exists (select 1 from public.quotes q where q.id = quote_id))
  or (lead_id is not null and exists (select 1 from public.collaboration_leads l where l.id = lead_id))
  or (incident_id is not null and exists (select 1 from public.incidents i where i.id = incident_id))
  or (shipment_id is not null and exists (select 1 from public.shipments s where s.id = shipment_id))
  or (supplier_id is not null and (select public.vt_can('partners','read')))
  or (expense_id is not null and (select public.vt_can('finance','read')))
  or (purchase_order_id is not null and (select public.vt_can('purchasing','read')))));
create policy documents_staff_ins on public.documents for insert to authenticated with check ((select public.vt_is_staff()) and uploaded_by = (select auth.uid()));
create policy documents_staff_upd on public.documents for update to authenticated using (uploaded_by = (select auth.uid()) or (select public.vt_role()) in ('owner','admin'))
  with check (uploaded_by = (select auth.uid()) or (select public.vt_role()) in ('owner','admin'));

-- Bandeja de entrada de la web
drop policy if exists web_requests_staff_read on public.web_requests;
drop policy if exists web_requests_staff_upd on public.web_requests;
create policy web_requests_staff_read on public.web_requests for select to authenticated using ((select public.vt_can('orders','read')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member())));
create policy web_requests_staff_upd on public.web_requests for update to authenticated using ((select public.vt_can('orders','write')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member()))) with check ((select public.vt_can('orders','write')) and ((select public.vt_scope_all('orders')) or assigned_member = (select public.vt_my_member())));

-- Almacenamiento privado de documentos (solo si existe el esquema storage de Supabase)
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
    values ('vt-documentos','vt-documentos', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp'])
    on conflict (id) do nothing;
    execute 'drop policy if exists vt_docs_read on storage.objects';
    execute 'drop policy if exists vt_docs_insert on storage.objects';
    execute 'drop policy if exists vt_docs_delete on storage.objects';
    execute $p$create policy vt_docs_read on storage.objects for select to authenticated using (bucket_id = 'vt-documentos' and public.vt_is_staff()
             and exists (select 1 from public.documents d where d.storage_path = storage.objects.name and d.deleted_at is null))$p$;
    execute $p$create policy vt_docs_insert on storage.objects for insert to authenticated with check (bucket_id = 'vt-documentos' and public.vt_is_staff()
             and (storage.foldername(name))[1] in ('pedidos','clientes','presupuestos','proveedores','colaboraciones','gastos','incidencias','compras','envios'))$p$;
    execute $p$create policy vt_docs_delete on storage.objects for delete to authenticated using (bucket_id = 'vt-documentos'
             and (owner = auth.uid() or public.vt_role() in ('owner','admin')))$p$;
  end if;
end $$;

-- ───────────────────────── 15. Permisos de ejecución ─────────────────────────
do $$ declare f text; begin
 foreach f in array array[
   'vt_guard_profile()','vt_next_number(text)','vt_throttle(text,integer,interval)','vt_audit()','vt_orders_before()','vt_orders_after()','vt_notify_member(text,text,text,text,text)',
   'vt_order_items_before()','vt_order_items_cost()','vt_stock_apply()','vt_stock_immutable()','vt_po_before()','vt_po_totals()','vt_payment_status()','vt_numbering_before()','vt_incident_notify()',
   'vt_module_policies(text,text)','vt_audit_immutable()','vt_order_needs(uuid)','vt_check_order_access(uuid,text)','vt_lot_cost(uuid)'] loop
  execute format('revoke all on function public.%s from public, anon, authenticated', f);
 end loop;
 foreach f in array array['vt_stock_reserve(uuid,boolean)','vt_stock_release(uuid,boolean)','vt_stock_consume(uuid,boolean)','vt_receive_purchase(uuid,jsonb,text)',
   'vt_assign_shipment(uuid,uuid,numeric,numeric,text)','vt_convert_quote(uuid)','vt_anonymize_customer(uuid)','vt_log_export(text,integer,jsonb)','vt_my_access()',
   'vt_shipping_quote(numeric,numeric,text)'] loop
  execute format('revoke all on function public.%s from public, anon', f);
  execute format('grant execute on function public.%s to authenticated', f);
 end loop;
 foreach f in array array['create_order(jsonb,jsonb)','vt_web_request(text,jsonb)','vt_track_order(text,text)',
   'vt_role()','vt_is_staff()','vt_can(text,text)','vt_scope_all(text)','vt_my_member()','vt_sees(text,text)','vt_edits(text,text)','vt_route(text,text)','is_vt_admin()'] loop
  execute format('revoke all on function public.%s from public', f);
  execute format('grant execute on function public.%s to anon, authenticated', f);
 end loop;
end $$;

-- El orden de los disparadores de pedidos se crea al final (usa funciones de inventario).
drop trigger if exists vt_orders_after on public.orders;
create trigger vt_orders_after after insert or update on public.orders for each row execute function public.vt_orders_after();

commit;

-- Después de ejecutar:
-- 1) Crea tu usuario en Supabase Auth (Authentication → Users → Add user) con tu correo real.
-- 2) update public.profiles set role = 'owner', is_admin = true, full_name = 'Dayana Quintero' where email = 'CORREO_REAL';
-- 3) update public.team_members set profile_id = (select id from public.profiles where email = 'CORREO_REAL') where id = 'dayana';
