-- Volver a Ti · Orígenes — esquema inicial de operaciones
-- PostgreSQL / Supabase. Ejecutar como migración en un proyecto NUEVO dedicado.
-- Compatible con el CRM existente: profiles.is_admin, orders, order_items,
-- carriers, suppliers, shipments y RPC create_order(p_items, p_recipient).
begin;

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('owner','admin','operations','logistics','sales','finance','customer')),
  is_admin boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_vt_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.profiles p where p.id = auth.uid() and p.active and (p.is_admin or p.role in ('owner','admin'))) $$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  country_code text,
  preferred_contact text default 'whatsapp' check (preferred_contact in ('whatsapp','email','phone')),
  customer_type text not null default 'individual' check (customer_type in ('individual','business','wedding','event')),
  notes text,
  source text default 'web',
  marketing_consent boolean not null default false,
  privacy_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists customers_phone_idx on public.customers(phone);
create index if not exists customers_email_idx on public.customers(lower(email));

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  label text,
  recipient_name text,
  phone text,
  country text not null,
  state text,
  city text,
  postal_code text,
  address_line text,
  reference text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  sku text,
  name text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  unit text not null default 'unidad',
  net_weight_g integer not null default 0 check (net_weight_g >= 0),
  packaging_weight_g integer not null default 0 check (packaging_weight_g >= 0),
  length_cm numeric(8,2),
  width_cm numeric(8,2),
  height_cm numeric(8,2),
  unit_cost numeric(12,2),
  sale_price numeric(12,2),
  currency char(3) not null default 'EUR',
  barcode text,
  brand text,
  supplier_id bigint,
  stock_quantity numeric(12,3) not null default 0,
  min_stock numeric(12,3) not null default 0,
  requires_carrier_approval boolean not null default false,
  active boolean not null default true,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id, active);
create index if not exists products_code_idx on public.products(code);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  occasion text,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.lots (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  collection_id uuid references public.collections(id) on delete set null,
  description text,
  target_net_weight_g integer not null default 0,
  packed_weight_g integer not null default 0,
  sale_price numeric(12,2),
  currency char(3) not null default 'EUR',
  status text not null default 'draft' check (status in ('draft','published','paused','archived')),
  availability text not null default 'to_confirm' check (availability in ('available','limited','unavailable','to_confirm')),
  image_url text,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lot_items (
  id uuid primary key default gen_random_uuid(),
  lot_id uuid not null references public.lots(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity numeric(10,3) not null default 1 check (quantity > 0),
  is_optional boolean not null default false,
  sort_order integer not null default 0,
  unique(lot_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  number text unique,
  user_id uuid references auth.users(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  source text not null default 'web',
  direction text not null default 'es-ve' check (direction in ('es-ve','ve-es','domestic')),
  client_name text,
  client_phone text,
  client_email text,
  recipient_name text not null,
  recipient_phone text,
  country text default 'Venezuela',
  state text,
  city text,
  postal_code text,
  address text,
  reference text,
  items_text text,
  kg_net numeric(10,3) not null default 0,
  kg_gross numeric(10,3) not null default 0,
  kg_volumetric numeric(10,3),
  kg_billable numeric(10,3),
  subtotal numeric(12,2) not null default 0,
  shipping_amount numeric(12,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  currency char(3) not null default 'EUR',
  status text not null default 'recibido' check (status in ('recibido','pendiente_confirmacion','presupuestado','aceptado','pagado','preparando','listo_recogida','enviado','en_transito','incidencia','entregado','cancelado','reembolsado')),
  payment_status text not null default 'pending' check (payment_status in ('pending','partial','paid','refunded','failed')),
  payment_method text,
  tracking text,
  carrier_name text,
  internal_notes text,
  customer_message text,
  privacy_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);
create index if not exists orders_user_idx on public.orders(user_id);
create index if not exists orders_customer_idx on public.orders(customer_id);
create index if not exists orders_number_idx on public.orders(number);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  lot_id uuid references public.lots(id) on delete set null,
  code text,
  lot_name text,
  qty integer not null default 1 check (qty > 0),
  unit_price numeric(12,2) not null default 0,
  line_total numeric(12,2) not null default 0,
  unit_net_weight_g integer not null default 0,
  unit_packed_weight_g integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists order_items_order_idx on public.order_items(order_id);

create table if not exists public.carriers (
  id bigint generated by default as identity primary key,
  name text not null,
  first_kg numeric(10,2),
  extra_kg numeric(10,2),
  min_charge numeric(10,2) default 0,
  per_box numeric(10,2) default 0,
  max_box_kg numeric(10,2) default 0,
  vol_div numeric(10,2) default 6000,
  fuel_pct numeric(6,2) default 0,
  enabled boolean not null default true,
  negotiated boolean not null default false,
  days text,
  source text,
  notes text,
  contact_name text,
  contact_email text,
  contact_phone text,
  service_type text,
  updated_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id bigint generated by default as identity primary key,
  name text not null,
  web text,
  contact text,
  products text,
  quote text,
  status text not null default 'por contactar',
  notes text,
  tax_id text,
  address text,
  payment_terms text,
  updated_at timestamptz not null default now()
);

alter table public.products drop constraint if exists products_supplier_id_fkey;
alter table public.products add constraint products_supplier_id_fkey foreign key (supplier_id) references public.suppliers(id) on delete set null;

create table if not exists public.supplier_offers (
  id uuid primary key default gen_random_uuid(),
  supplier_id bigint not null references public.suppliers(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade,
  supplier_sku text,
  unit_cost numeric(12,2),
  currency char(3) not null default 'EUR',
  minimum_quantity numeric(12,3),
  valid_from date,
  valid_until date,
  document_url text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  carrier_id bigint references public.carriers(id) on delete set null,
  cost numeric(12,2),
  boxes integer not null default 1,
  savings numeric(12,2),
  tracking_number text,
  status text not null default 'pending',
  shipped_at timestamptz,
  delivered_at timestamptz,
  estimated_delivery date,
  dimensions jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text unique,
  customer_id uuid references public.customers(id) on delete set null,
  request_type text not null default 'custom_basket' check (request_type in ('custom_basket','wedding','event','corporate','other')),
  event_date date,
  delivery_country text,
  delivery_city text,
  quantity integer not null default 1,
  budget_per_unit numeric(12,2),
  currency char(3) not null default 'EUR',
  status text not null default 'new' check (status in ('new','contacted','preparing','sent','accepted','rejected','expired','converted')),
  subtotal numeric(12,2),
  shipping_amount numeric(12,2),
  tax_amount numeric(12,2),
  total numeric(12,2),
  valid_until date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  description text not null,
  quantity numeric(12,3) not null default 1,
  unit_price numeric(12,2),
  line_total numeric(12,2)
);

create table if not exists public.collaboration_leads (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text not null,
  phone text,
  email text,
  products text,
  target_collection text,
  country text,
  collaboration_type text,
  offered_terms text,
  status text not null default 'new' check (status in ('new','reviewing','sample_requested','negotiating','approved','rejected','active')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  quote_id uuid references public.quotes(id) on delete set null,
  amount numeric(12,2) not null check (amount >= 0),
  currency char(3) not null default 'EUR',
  method text,
  status text not null default 'pending' check (status in ('pending','completed','failed','refunded','partially_refunded')),
  reference text,
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  supplier_id bigint references public.suppliers(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  amount numeric(12,2) not null,
  currency char(3) not null default 'EUR',
  expense_date date not null default current_date,
  invoice_number text,
  document_url text,
  status text not null default 'pending' check (status in ('pending','approved','paid','rejected')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id),
  movement_type text not null check (movement_type in ('purchase','sale','adjustment','return','waste')),
  quantity numeric(12,3) not null,
  unit_cost numeric(12,2),
  order_id uuid references public.orders(id) on delete set null,
  reason text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete cascade,
  activity_type text not null check (activity_type in ('call','whatsapp','email','meeting','note','status_change','system')),
  subject text,
  body text,
  due_at timestamptz,
  completed_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assigned_to uuid references auth.users(id) on delete set null,
  related_customer_id uuid references public.customers(id) on delete cascade,
  related_order_id uuid references public.orders(id) on delete cascade,
  due_at timestamptz,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','in_progress','done','cancelled')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  description text,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id text,
  action text not null,
  actor_id uuid,
  old_data jsonb,
  new_data jsonb,
  changed_at timestamptz not null default now()
);
create index if not exists audit_log_changed_idx on public.audit_log(changed_at desc);

-- Actualiza updated_at en tablas editables.
do $$ declare t text; begin
 foreach t in array array['profiles','customers','products','lots','orders','shipments','quotes','collaboration_leads','tasks'] loop
  execute format('drop trigger if exists touch_updated_at on public.%I',t);
  execute format('create trigger touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()',t);
 end loop;
end $$;

-- Perfil privado por defecto al registrarse: nunca concede privilegios administrativos.
create or replace function public.handle_new_vt_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
 insert into public.profiles(id,email,full_name,phone,role,is_admin)
 values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name',''),new.raw_user_meta_data->>'phone','customer',false)
 on conflict(id) do nothing;
 return new;
end $$;
drop trigger if exists on_auth_user_created_vt on auth.users;
create trigger on_auth_user_created_vt after insert on auth.users
for each row execute procedure public.handle_new_vt_user();

-- RPC compatible con el checkout público existente. No confía en precios enviados por el navegador.
create or replace function public.create_order(p_items jsonb, p_recipient jsonb)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
 v_order public.orders%rowtype;
 v_item jsonb;
 v_product public.products%rowtype;
 v_qty integer;
 v_net numeric := 0;
 v_gross numeric := 0;
 v_subtotal numeric := 0;
 v_count integer := 0;
 v_num text;
 v_user uuid := auth.uid();
begin
 if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then
   raise exception 'El pedido no contiene productos.';
 end if;
 if coalesce(trim(p_recipient->>'name'),'')='' or coalesce(trim(p_recipient->>'phone'),'')='' then
   raise exception 'Faltan los datos del destinatario.';
 end if;
 if v_user is not null then
   insert into public.customers(full_name,phone,auth_user_id,source)
   values(coalesce(nullif(p_recipient->>'buyer',''),nullif(p_recipient->>'name','')),p_recipient->>'phone',v_user,'web')
   on conflict(auth_user_id) do nothing;
   select id into v_order.customer_id from public.customers where auth_user_id=v_user limit 1;
 end if;
 v_num := 'VT-'||to_char(now(),'YYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
 insert into public.orders(number,user_id,customer_id,source,direction,client_name,recipient_name,recipient_phone,country,state,city,address,reference,customer_message,privacy_accepted_at,status,payment_status)
 values(v_num,v_user,v_order.customer_id,'web',coalesce(p_recipient->>'dir','es-ve'),p_recipient->>'buyer',p_recipient->>'name',p_recipient->>'phone',
 case when p_recipient->>'dir'='ve-es' then 'España' else 'Venezuela' end,p_recipient->>'state',p_recipient->>'city',p_recipient->>'address',p_recipient->>'reference',p_recipient->>'message',now(),'recibido','pending')
 returning * into v_order;
 for v_item in select * from jsonb_array_elements(p_items) loop
   v_qty := greatest(1,least(100,coalesce((v_item->>'qty')::integer,1)));
   select * into v_product from public.products where code=v_item->>'code' and active=true;
   if not found then raise exception 'Producto no disponible: %',v_item->>'code'; end if;
   insert into public.order_items(order_id,product_id,code,lot_name,qty,unit_price,line_total,unit_net_weight_g,unit_packed_weight_g)
   values(v_order.id,v_product.id,v_product.code,v_product.name,v_qty,coalesce(v_product.sale_price,0),coalesce(v_product.sale_price,0)*v_qty,v_product.net_weight_g,v_product.net_weight_g+v_product.packaging_weight_g);
   v_net := v_net + (v_product.net_weight_g*v_qty)/1000.0;
   v_gross := v_gross + ((v_product.net_weight_g+v_product.packaging_weight_g)*v_qty)/1000.0;
   v_subtotal := v_subtotal + coalesce(v_product.sale_price,0)*v_qty;
   v_count := v_count+1;
 end loop;
 update public.orders set kg_net=v_net,kg_gross=v_gross,subtotal=v_subtotal,total=v_subtotal,items_text=(select string_agg(qty||'× '||lot_name,', ') from public.order_items where order_id=v_order.id) where id=v_order.id returning * into v_order;
 return jsonb_build_object('id',v_order.id,'number',v_order.number,'total',v_order.total,'currency',v_order.currency,'status',v_order.status,'items_count',v_count);
end $$;

-- RLS: acceso por defecto cerrado; público solo consulta catálogo publicado/activo.
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.collections enable row level security;
alter table public.lots enable row level security;
alter table public.lot_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.carriers enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_offers enable row level security;
alter table public.shipments enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.collaboration_leads enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.stock_movements enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;
alter table public.business_settings enable row level security;
alter table public.audit_log enable row level security;

create policy "profiles_self_read" on public.profiles for select to authenticated using (id=auth.uid() or public.is_vt_admin());
create policy "profiles_self_update" on public.profiles for update to authenticated using (id=auth.uid() and not is_admin and role='customer') with check (id=auth.uid() and not is_admin and role='customer');
create policy "profiles_admin_all" on public.profiles for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());

create policy "catalog_categories_read" on public.categories for select to anon,authenticated using (active or public.is_vt_admin());
create policy "catalog_products_read" on public.products for select to anon,authenticated using (active or public.is_vt_admin());
create policy "catalog_collections_read" on public.collections for select to anon,authenticated using (active or public.is_vt_admin());
create policy "catalog_lots_read" on public.lots for select to anon,authenticated using (status='published' or public.is_vt_admin());
create policy "catalog_lot_items_read" on public.lot_items for select to anon,authenticated using (exists(select 1 from public.lots l where l.id=lot_id and l.status='published') or public.is_vt_admin());

create policy "customers_self_or_admin_read" on public.customers for select to authenticated using (auth_user_id=auth.uid() or public.is_vt_admin());
create policy "customers_admin_write" on public.customers for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "addresses_customer_or_admin" on public.customer_addresses for all to authenticated using (public.is_vt_admin() or exists(select 1 from public.customers c where c.id=customer_id and c.auth_user_id=auth.uid())) with check (public.is_vt_admin() or exists(select 1 from public.customers c where c.id=customer_id and c.auth_user_id=auth.uid()));

create policy "orders_customer_or_admin_read" on public.orders for select to authenticated using (user_id=auth.uid() or public.is_vt_admin());
create policy "orders_admin_write" on public.orders for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "order_items_customer_or_admin_read" on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_vt_admin())));
create policy "order_items_admin_write" on public.order_items for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());

create policy "carriers_admin_only" on public.carriers for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "suppliers_admin_only" on public.suppliers for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "supplier_offers_admin_only" on public.supplier_offers for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "shipments_admin_only" on public.shipments for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "quotes_admin_all" on public.quotes for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "quote_items_admin_all" on public.quote_items for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "collaboration_leads_admin_all" on public.collaboration_leads for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "payments_admin_all" on public.payments for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "expenses_admin_all" on public.expenses for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "stock_movements_admin_all" on public.stock_movements for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "activities_admin_all" on public.activities for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "tasks_admin_all" on public.tasks for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "settings_admin_all" on public.business_settings for all to authenticated using (public.is_vt_admin()) with check (public.is_vt_admin());
create policy "audit_admin_read" on public.audit_log for select to authenticated using (public.is_vt_admin());

-- Catálogo inicial de categorías, sin precios ni stock inventados.
insert into public.categories(name,slug,sort_order) values
 ('Conservas','conservas',10),('Despensa','despensa',20),('Dulces','dulces',30),
 ('Higiene','higiene',40),('Infantil','infantil',50),('Limpieza','limpieza',60)
on conflict(slug) do nothing;

insert into public.collections(name,slug,description,occasion,sort_order) values
 ('Navidad','navidad','Turrones, polvorones y sabores de aquí para compartir allí.','Navidad',10),
 ('Sabores de España','sabores-de-espana','Aceite, conservas y despensa española seleccionada.','Regalo',20),
 ('Cuidado personal','cuidado-personal','Higiene personal en packs prácticos.','Familia',30),
 ('Familia','familia','Packs para los más pequeños y toda la familia.','Familia',40),
 ('Regalos','regalos','Cumpleaños y celebraciones.','Celebración',50),
 ('Primera necesidad','primera-necesidad','Packs de productos esenciales.','Urgente',60)
on conflict(slug) do nothing;

commit;

-- Alta inicial del propietario (ejecutar manualmente tras crear su usuario Auth):
-- update public.profiles set role='owner', is_admin=true where email='CORREO_REAL_DEL_PROPIETARIO';
-- No se crea ninguna contraseña ni cuenta administrativa por defecto.
