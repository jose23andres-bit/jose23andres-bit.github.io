\set ON_ERROR_STOP 1
\pset tuples_only on
\pset format unaligned
create schema if not exists t;
grant usage on schema t to anon, authenticated;
create table if not exists t.results(id serial, name text, ok boolean, info text);
grant all on t.results to anon, authenticated; grant usage on sequence t.results_id_seq to anon, authenticated;
create or replace function t.ok(p_name text, p_ok boolean, p_info text default null) returns void language sql as $$ insert into t.results(name,ok,info) values (p_name, coalesce(p_ok,false), p_info) $$;
create or replace function t.err(p_name text, p_sql text, p_like text) returns void language plpgsql as $$
begin
  begin execute p_sql; insert into t.results(name,ok,info) values (p_name,false,'no falló');
  exception when others then insert into t.results(name,ok,info) values (p_name, sqlerrm ilike p_like, sqlerrm); end;
end $$;
create or replace function t.as_user(p_email text) returns void language plpgsql as $$
begin perform set_config('request.jwt.claims', json_build_object('sub', t.uid(p_email), 'role','authenticated')::text, false); end $$;  -- t.uid lee auth.users aunque ya se haya cambiado de rol
create or replace function t.uid(p_email text) returns uuid language sql security definer as $$ select id from auth.users where email=p_email $$;
grant execute on all functions in schema t to anon, authenticated;

-- usuarios de prueba (el disparador crea su perfil de cliente)
insert into auth.users(email, raw_user_meta_data) values
 ('ceo@t','{"full_name":"Dayana"}'),('jose@t','{}'),('miguel@t','{}'),('logi@t','{}'),('fin@t','{}'),('cli@t','{}'),('cli2@t','{}'),('adm@t','{}');
update public.profiles set role='owner', is_admin=true where email='ceo@t';
update public.profiles set role='ambassador' where email in ('jose@t','miguel@t');
update public.profiles set role='logistics' where email='logi@t';
update public.profiles set role='finance' where email='fin@t';
update public.profiles set role='admin' where email='adm@t';
update public.team_members set profile_id=(select id from public.profiles where email='ceo@t') where id='dayana';
update public.team_members set profile_id=(select id from public.profiles where email='jose@t') where id='jose';
update public.team_members set profile_id=(select id from public.profiles where email='miguel@t') where id='miguel';
-- catálogo: precio confirmado de prueba en un pack
update public.lots set sale_price = 50, price_confirmed = true where code = 'NAV-03';
update public.products set unit_cost = 1 where code in (select p.code from public.lot_items li join public.products p on p.id=li.product_id join public.lots l on l.id=li.lot_id where l.code='NAV-03');
select t.ok('seed: 20 packs', (select count(*) from public.lots)=20);
select t.ok('seed: composición de todos los packs', (select count(distinct lot_id) from public.lot_items)=20);
select t.ok('seed: 35 productos', (select count(*) from public.products)=35, (select count(*)::text from public.products));
select t.ok('seed: tarifas públicas sin confirmar', (select count(*) from public.carrier_rates where rate_status='publica' and confirmed_at is null)=2);

-- ───── cliente: pedidos desde la web con reparto automático
select t.as_user('cli@t'); set role authenticated;
select t.ok('cliente: create_order chico es-ve → José Andrés',
  (public.create_order('[{"code":"NAV-03","qty":2},{"code":"arroz","qty":1}]','{"name":"Luis Pérez","phone":"+58 414 1234567","address":"Av. Principal 123, Lechería","city":"Lechería","state":"Anzoátegui","buyer":"Carlos","sex":"m","dir":"es-ve","cedula":"V-123","email":"cliente@ejemplo.es","terms_version":"C1-2026-12","terms_accepted":true}')->>'assigned_member')='jose');
select t.ok('cliente: chica es-ve → Dayana',
  (public.create_order('[{"code":"ALI-05","qty":1}]','{"name":"Ana Ruiz","phone":"+58 412 7654321","address":"Calle 5, Caracas centro","buyer":"Laura","sex":"f","dir":"es-ve","email":"cliente@ejemplo.es","terms_version":"C1-2026-12","terms_accepted":true}')->>'assigned_member')='dayana');
select t.ok('cliente: ve-es → Carlos',
  (public.create_order('[{"code":"ALI-05","qty":1}]','{"name":"Rosa Gil","phone":"+34 600 111 222","address":"Calle Mayor 1, Madrid","buyer":"Laura","sex":"f","dir":"ve-es","email":"cliente@ejemplo.es","terms_version":"C1-2026-12","terms_accepted":true}')->>'assigned_member')='miguel');
select t.ok('cliente: solo ve sus pedidos', (select count(*) from public.orders)=3);
select t.ok('cliente: ve sus líneas', (select count(*) from public.order_items)=4);
select t.ok('cliente: no ve costes internos', (select count(*) from public.order_item_costs)=0);
select t.ok('cliente: no ve fichas de clientes', (select count(*) from public.customers)=0);
select t.ok('cliente: no ve auditoría', (select count(*) from public.audit_log)=0);
select t.ok('cliente: no ve bandeja', (select count(*) from public.web_requests)=0);
select t.err('cliente: no puede hacerse admin', $$update public.profiles set role='owner', is_admin=true where id=auth.uid()$$, '%');
select t.ok('cliente: sigue siendo cliente', (select role from public.profiles where id=auth.uid())='customer');
select t.ok('cliente: precio pendiente si hay productos sin precio', (select bool_and(not price_confirmed) from public.orders));
reset role;
select t.ok('pedido: pesos calculados', (select kg_net from public.orders where client_name='Carlos') = 6 + 1);
select t.ok('pedido: coste congelado del pack', (select c.unit_cost from public.order_item_costs c join public.order_items oi on oi.id=c.order_item_id where oi.code='NAV-03') is not null);
select t.ok('pedido: actividad creada', (select count(*) from public.activities where activity_type='system')=3);
select t.ok('pedido: notificación a José', (select count(*) from public.notifications n join public.profiles p on p.id=n.user_id where p.email='jose@t')=1);
select t.ok('pedido: dirección guardada al cliente', (select count(*) from public.customer_addresses)>=1);

-- ───── anónimo: formularios públicos
reset role; select set_config('request.jwt.claims','{"role":"anon"}',false); set role anon;
select t.ok('anon: presupuesto boda España, chica → Dayana', (public.vt_web_request('presupuesto','{"name":"María","sex":"f","phone":"600","tipo":"Boda","num":"40","pais":"España","fecha":"20 de junio"}')->>'assigned_member')='dayana');
select t.ok('anon: presupuesto en Venezuela → Carlos', (public.vt_web_request('presupuesto','{"name":"Pedro","sex":"m","phone":"0414","tipo":"Empresa","pais":"Venezuela"}')->>'assigned_member')='miguel');
select t.ok('anon: colaboración chico España → José', (public.vt_web_request('colaboracion','{"name":"Jorge","sex":"m","company":"Turrones SL","products":"Turrón","pais":"España"}')->>'assigned_member')='jose');
select t.ok('anon: referencia de presupuesto', (public.vt_web_request('cesta','{"name":"Laura","sex":"f","det":"3 kg","email":"laura@ejemplo.es","terms_version":"C1-2026-12","terms_accepted":true}')->>'reference') like 'PR-%');
select t.ok('anon: contacto', (public.vt_web_request('contacto','{"name":"Carlos","sex":"m","dir":"ve-es"}')->>'assigned_member')='miguel');
select t.ok('anon: trampa anti-bots', (public.vt_web_request('contacto','{"name":"Bot","website":"x"}')->>'reference') like 'WR-%');
select t.err('anon: tipo no válido', $$select public.vt_web_request('hack','{}')$$, '%SOLICITUD_NO_VALIDA%');
select t.err('anon: no ve pedidos', $$select count(*) from public.orders$$, '%permission denied%');
select t.ok('anon: ve packs publicados', (select count(*) from public.lots)=20);
select t.ok('anon: ve productos publicados', (select count(*) from (select code, name from public.products) x)=34);
select t.err('anon: no ve costes de producto', $$select unit_cost from public.products$$, '%permission denied%');
select t.err('anon: no ve stock', $$select stock_quantity from public.products$$, '%permission denied%');
select t.err('anon: no usa las funciones internas de permisos', $$select public.vt_can('orders','read')$$, '%permission denied%');
select t.err('anon: no consulta el reparto interno', $$select public.vt_route('es-ve','f')$$, '%permission denied%');
select t.err('anon: no llama funciones internas', $$select public.vt_convert_quote(gen_random_uuid())$$, '%permission denied%');
select t.ok('anon: seguimiento con datos erróneos', (public.vt_track_order('VT-000000-AAAAAA', '0000')->>'found')='false');
reset role;
select t.ok('seguimiento: datos correctos', (select public.vt_track_order(number, '4567')->>'status' from public.orders where client_name='Carlos')='recibido');
do $$ declare i int; n text := (select number from public.orders where client_name='Laura' and direction='es-ve'); begin
  for i in 1..9 loop begin perform public.vt_track_order(n, '9999'); exception when others then
    perform t.ok('seguimiento: límite de intentos', sqlerrm like 'DEMASIADAS%', sqlerrm); return; end; end loop;
  perform t.ok('seguimiento: límite de intentos', false, 'sin límite'); end $$;

-- ───── José (embajador): solo lo suyo
select t.as_user('jose@t'); set role authenticated;
select t.ok('José: ve solo sus pedidos', (select count(*) from public.orders)=1 and (select bool_and(assigned_member='jose') from public.orders));
select t.ok('José: ve el cliente de su pedido', (select count(*) from public.customers)=1);
select t.ok('José: ve sus colaboraciones', (select count(*) from public.collaboration_leads)=1);
select t.ok('José: no ve presupuestos ajenos', (select count(*) from public.quotes)=0);
with u as (update public.orders set status='pendiente_confirmacion' returning 1) select t.ok('José: cambia el estado de su pedido', (select count(*) from u)=1);
with u as (update public.orders set status='cancelado' where assigned_member<>'jose' returning 1) select t.ok('José: no toca pedidos de otros', (select count(*) from u)=0);
select t.err('José: no se reasigna pedidos de otros', $$insert into public.orders(recipient_name, assigned_member) values ('x','dayana')$$, '%row-level security%');
select t.ok('José: no ve gastos', (select count(*) from public.expenses)=0);
select t.ok('José: no ve auditoría', (select count(*) from public.audit_log)=0);
select t.ok('José: ve el catálogo', (select count(*) from public.products)=35);
select t.ok('José: ve su bandeja', (select count(*) from public.web_requests where assigned_member<>'jose')=0 and (select count(*) from public.web_requests)>=2);
select t.ok('José: permisos', (public.vt_my_access()->>'role')='ambassador' and (public.vt_my_access()->>'member')='jose');
with u as (update public.role_permissions set can_read=true where role='ambassador' and module='dashboard' returning 1) select t.ok('José: no cambia permisos', (select count(*) from u)=0);
select t.ok('José: matriz intacta', (select count(*) from public.role_permissions where role='ambassador' and module='finance')=0);
reset role;

-- ───── logística
select t.as_user('logi@t'); set role authenticated;
select t.ok('Logística: ve todos los pedidos', (select count(*) from public.orders)=3);
select t.ok('Logística: no ve cobros', (select count(*) from public.payments)=0);
select t.ok('Logística: no ve costes', (select count(*) from public.order_item_costs)=0);
select t.ok('Logística: no ve presupuestos', (select count(*) from public.quotes)=0);
select t.ok('Logística: comparador ordena por coste', (select string_agg(carrier || ':' || cost, ' | ' order by cost) from public.vt_shipping_quote(3.5, 0, 'es-ve'))='Envíos Tricolor:48.00 | Liberty Express:73.46',
  (select string_agg(carrier || ':' || cost || ':' || confirmed, ' | ' order by cost) from public.vt_shipping_quote(3.5, 0, 'es-ve')));
select t.ok('Logística: volumétrico cuenta', (select cost from public.vt_shipping_quote(2, 60000, 'es-ve') where carrier='Envíos Tricolor')=120);
select t.ok('Logística: asigna envío', public.vt_assign_shipment((select id from public.orders where client_name='Carlos'), (select r.id from public.carrier_rates r join public.carriers c on c.id=r.carrier_id where c.name='Envíos Tricolor'), 7.6, 0, 'TRK-1') is not null);
reset role;
update public.carrier_rates set first_kg = 99, extra_kg = 99 where carrier_id = (select id from public.carriers where name='Envíos Tricolor');
select t.ok('Tarifas: el histórico no cambia', (select cost from public.shipments limit 1)=96 and (select (rate_snapshot->>'first_kg')::numeric from public.shipments limit 1)=12);

-- ───── finanzas
select t.as_user('fin@t'); set role authenticated;
insert into public.payments(order_id, amount, method, status, paid_at) values ((select id from public.orders where client_name='Carlos'), 40, 'transferencia', 'completed', now());
select t.ok('Finanzas: cobro parcial', (select payment_status from public.orders where client_name='Carlos')='partial');
select t.ok('Finanzas: ve rentabilidad', (select count(*) from public.vt_order_finance)=3);
with u as (update public.orders set status='cancelado' returning 1) select t.ok('Finanzas: no edita pedidos', (select count(*) from u)=0);
reset role;

-- ───── CEO: presupuesto → pedido, stock y auditoría
select t.as_user('ceo@t'); set role authenticated;
select t.ok('CEO: ve todo', (select count(*) from public.orders)=3 and (select count(*) from public.quotes)=3);
update public.quotes set status='accepted', total=500, subtotal=500 where contact_name='María';
insert into public.quote_items(quote_id, lot_id, description, quantity, unit_price, unit_cost) select q.id, l.id, 'Cesta Navidad Mini', 40, 12.5, 7 from public.quotes q, public.lots l where q.contact_name='María' and l.code='NAV-03';
select t.ok('CEO: convierte presupuesto', public.vt_convert_quote((select id from public.quotes where contact_name='María')) is not null);
select t.ok('CEO: conversión idempotente', public.vt_convert_quote((select id from public.quotes where contact_name='María')) = (select converted_order_id from public.quotes where contact_name='María'));
select t.ok('CEO: una sola orden por presupuesto', (select count(*) from public.orders where quote_id is not null)=1);
select t.ok('CEO: cliente creado desde presupuesto', (select count(*) from public.customers where source='presupuesto')=1);
select t.ok('CEO: coste del presupuesto conservado', (select c.unit_cost from public.order_item_costs c join public.order_items oi on oi.id=c.order_item_id join public.orders o on o.id=oi.order_id where o.quote_id is not null)=7);
select t.err('CEO: no convierte presupuesto sin aceptar', $$select public.vt_convert_quote((select id from public.quotes where contact_name='Pedro'))$$, '%PRESUPUESTO_NO_ACEPTADO%');
insert into public.stock_movements(product_id, movement_type, quantity, reason) select id, 'initial', 100, 'Inventario inicial' from public.products where code='arroz';
select t.ok('Stock: entrada inicial', (select on_hand from public.vt_stock where code='arroz')=100);
select t.ok('Stock: reserva', public.vt_stock_reserve((select id from public.orders where client_name='Carlos')) > 0);
select t.ok('Stock: reserva una sola vez', public.vt_stock_reserve((select id from public.orders where client_name='Carlos')) = 0);
select t.ok('Stock: disponible descuenta reserva', (select available from public.vt_stock where code='arroz')=99);
select t.ok('Stock: salida al enviar', public.vt_stock_consume((select id from public.orders where client_name='Carlos')) > 0);
select t.ok('Stock: descuenta y libera', (select on_hand from public.vt_stock where code='arroz')=99 and (select reserved from public.vt_stock where code='arroz')=0);
select t.ok('Stock: salida una sola vez', public.vt_stock_consume((select id from public.orders where client_name='Carlos')) = 0 and (select on_hand from public.vt_stock where code='arroz')=99);
with d as (delete from public.stock_movements returning 1) select t.ok('Stock: movimientos inmutables', (select count(*) from d) = 0);
with u as (update public.stock_movements set quantity = 1 returning 1) select t.ok('Stock: tampoco se editan', (select count(*) from u) = 0);
select t.ok('Stock: siguen intactos', (select count(*) from public.stock_movements) > 0);
select t.ok('Auditoría: registra cambios', (select count(*) from public.audit_log where table_name='orders' and action='update')>0);
select t.ok('Auditoría: guarda quién lo hizo', (select count(*) from public.audit_log where actor_id=t.uid('jose@t'))>0);
select t.err('Auditoría: no se borra', $$delete from public.audit_log$$, '%');
select t.ok('Auditoría: sigue intacta', (select count(*) from public.audit_log)>10);
update public.profiles set role='operations' where email='cli2@t';
select t.ok('CEO: asigna roles', (select role from public.profiles where email='cli2@t')='operations');
select t.err('CEO: debe quedar un propietario', $$update public.profiles set role='admin' where email='ceo@t'$$, '%ULTIMO_PROPIETARIO%');
reset role;
select t.as_user('adm@t'); set role authenticated;
select t.err('Admin: no crea propietarios', $$update public.profiles set role='owner' where email='cli2@t'$$, '%solo el propietario%');
reset role;


-- ───── compras, stock automático, incidencias y documentos
select t.as_user('ceo@t'); set role authenticated;
insert into public.suppliers(name, status) values ('Distribuciones Prueba', 'activo');
insert into public.purchase_orders(supplier_id) select id from public.suppliers where name='Distribuciones Prueba';
insert into public.purchase_order_items(purchase_order_id, product_id, qty_ordered, unit_cost) select po.id, p.id, 10, 2.5 from public.purchase_orders po, public.products p where p.code='aceite';
select t.ok('Compras: número OC', (select number from public.purchase_orders limit 1) like 'OC-%');
select t.ok('Compras: total calculado', (select total from public.purchase_orders limit 1)=25);
select t.ok('Compras: recepción parcial', public.vt_receive_purchase((select id from public.purchase_orders limit 1), (select jsonb_build_array(jsonb_build_object('product_id', id, 'qty', 4)) from public.products where code='aceite'), 'r1')='parcial');
select t.ok('Compras: misma recepción no duplica', public.vt_receive_purchase((select id from public.purchase_orders limit 1), (select jsonb_build_array(jsonb_build_object('product_id', id, 'qty', 4)) from public.products where code='aceite'), 'r1')='parcial');
select t.ok('Compras: stock tras recepción', (select on_hand from public.vt_stock where code='aceite')=4);
select t.ok('Compras: recepción completa', public.vt_receive_purchase((select id from public.purchase_orders limit 1), (select jsonb_build_array(jsonb_build_object('product_id', id, 'qty', 6)) from public.products where code='aceite'), 'r2')='recibida');
select t.ok('Compras: stock final', (select on_hand from public.vt_stock where code='aceite')=10);
update public.business_settings set value = '{"auto_stock":true}' where key='inventory';
update public.orders set status='preparando' where client_name='Laura' and direction='es-ve';
select t.ok('Auto: reserva al preparar', (select count(*) from public.stock_movements m join public.orders o on o.id=m.order_id where o.client_name='Laura' and o.direction='es-ve' and m.movement_type='reservation')>0);
update public.orders set status='enviado' where client_name='Laura' and direction='es-ve';
select t.ok('Auto: salida al enviar', (select count(*) from public.stock_movements m join public.orders o on o.id=m.order_id where o.client_name='Laura' and o.direction='es-ve' and m.movement_type='sale')>0);
select t.ok('Auto: fecha de envío', (select shipped_at is not null from public.orders where client_name='Laura' and direction='es-ve'));
reset role;
select t.as_user('jose@t'); set role authenticated;
insert into public.incidents(order_id, title, category) select id, 'Retraso en aduana', 'aduana' from public.orders where assigned_member='jose';
select t.ok('Incidencia: número y responsable', (select number like 'IN-%' and assigned_member='jose' from public.incidents limit 1));
insert into public.documents(title, storage_path, mime_type, size_bytes, order_id) select 'Factura', 'pedidos/' || id || '/factura.pdf', 'application/pdf', 1000, id from public.orders where assigned_member='jose';
select t.ok('Documento: José ve el suyo', (select count(*) from public.documents)=1);
select t.ok('Notificaciones: José ve las suyas', (select count(*) from public.notifications)>=2 and (select bool_and(user_id=auth.uid()) from public.notifications));
reset role;
select t.as_user('miguel@t'); set role authenticated;
select t.ok('Documento: Carlos no ve el de José', (select count(*) from public.documents)=0);
select t.ok('Incidencia: Carlos no ve la de José', (select count(*) from public.incidents)=0);
select t.ok('Notificaciones: Carlos no ve las de José', (select count(*) from public.notifications where user_id<>auth.uid())=0);
reset role;

-- ───── RGPD
select t.as_user('ceo@t'); set role authenticated;
select public.vt_anonymize_customer((select customer_id from public.orders where client_name='Carlos'));
reset role;
select t.ok('RGPD: pedido anonimizado', (select count(*) from public.orders where recipient_name='Luis Pérez')=0);
select t.ok('RGPD: auditoría redactada', (select count(*) from public.audit_log where new_data::text like '%Luis Pérez%' or old_data::text like '%Luis Pérez%')=0);
select t.ok('RGPD: importes conservados', (select sum(total) from public.orders) > 0);


-- ───── 004: activación del primer propietario, permisos explícitos y disparadores
reset role;
select t.ok('004: sin código no hay activación', public.vt_claim_available() = false);
insert into auth.users(email) values ('nuevo@t');
select t.as_user('nuevo@t'); set role authenticated;
select t.err('004: con propietario no se activa', $$select public.vt_claim_owner('X', null)$$, '%YA_ACTIVADO%');
reset role; select set_config('request.jwt.claims', '', false);
update public.profiles set role = 'admin' where email = 'ceo@t';
insert into public.vt_bootstrap(id, code_hash, expires_at) values (1, public.vt_code_hash('ABCD-1234-EFGH'), now() + interval '1 day');
select t.as_user('nuevo@t'); set role authenticated;
select t.ok('004: activación disponible', public.vt_claim_available() = true);
select t.err('004: código incorrecto', $$select public.vt_claim_owner('ABCD-0000-EFGH', 'jose')$$, '%CODIGO_NO_VALIDO%');
select t.err('004: cliente no lee la tabla del código', $$select * from public.vt_bootstrap$$, '%permission denied%');
select t.ok('004: código correcto (sin guiones ni mayúsculas)', (public.vt_claim_owner('abcd1234efgh', 'jose')->>'role') = 'owner');
select t.ok('004: queda vinculado a José', (select profile_id from public.team_members where id = 'jose') = auth.uid());
select t.ok('004: el código se consume', public.vt_claim_available() = false);
select t.err('004: no se puede repetir', $$select public.vt_claim_owner('abcd1234efgh', null)$$, '%YA_ACTIVADO%');
reset role; select set_config('request.jwt.claims', '', false);
select t.ok('004: activación auditada', exists (select 1 from public.audit_log where action = 'claim_owner'));
select t.ok('004: el código queda marcado como usado (no se borra)', (select used_at is not null and used_by is not null from public.vt_bootstrap where id = 1));
update public.profiles set role = 'owner' where email = 'ceo@t';
select t.err('004: anon sin acceso a tablas internas', $$set local role anon; select count(*) from public.customers$$, '%permission denied%');
reset role;
create role tester nologin; grant usage on schema auth to tester; grant insert on auth.users to tester;
set role tester; insert into auth.users(email) values ('trigger@t'); reset role;
select t.ok('004: el alta crea el perfil sin permisos de ejecución', exists (select 1 from public.profiles where email = 'trigger@t' and role = 'customer'));
select t.ok('004: índices en claves foráneas', not exists (
  select 1 from pg_constraint c where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey,1) = 1
  and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])));
reset role;
-- ───── 005: perfil con foto (nombre, teléfono y foto propios; carpeta privada en el bucket)
select t.as_user('jose@t'); set role authenticated;
select t.ok('005: el equipo cambia su nombre y teléfono',
  (public.vt_update_my_profile('José Andrés Gómez', '+34 600 000 000', null)->>'full_name') = 'José Andrés Gómez');
select t.ok('005: null no cambia nada', (public.vt_update_my_profile(null, null, null)->>'phone') = '+34 600 000 000');
select t.ok('005: guarda una foto de su carpeta',
  (public.vt_update_my_profile(null, null, 'https://x.supabase.co/storage/v1/object/public/vt-avatares/' || auth.uid() || '/a1.jpg')->>'avatar_url') like '%/vt-avatares/' || auth.uid() || '/a1.jpg');
select t.err('005: no acepta la foto de otra persona',
  format($$select public.vt_update_my_profile(null, null, 'https://x.supabase.co/storage/v1/object/public/vt-avatares/%s/a.jpg')$$, t.uid('ceo@t')), '%DATOS_NO_VALIDOS%');
select t.err('005: no acepta un teléfono no válido', $$select public.vt_update_my_profile(null, 'llámame', null)$$, '%DATOS_NO_VALIDOS%');
select t.ok('005: el rol no cambia', (select role from public.profiles where id = auth.uid()) = 'ambassador');
select t.ok('005: vacío quita la foto', (public.vt_update_my_profile(null, null, '')->>'avatar_url') is null);
with x as (insert into storage.objects(bucket_id, name) values ('vt-avatares', auth.uid() || '/avatar-1700000000001.jpg') returning 1) select t.ok('005: sube a su carpeta', (select count(*) = 1 from x));
select t.err('005: no sube a la carpeta de otra persona', format($$insert into storage.objects(bucket_id, name) values ('vt-avatares', '%s/avatar-1700000000001.jpg')$$, t.uid('ceo@t')), '%row-level security%');
reset role; select set_config('request.jwt.claims', '', false);
insert into storage.objects(bucket_id, name, owner) values ('vt-avatares', t.uid('ceo@t') || '/avatar-1700000000002.jpg', t.uid('ceo@t'));
select t.as_user('jose@t'); set role authenticated;
select t.ok('005: no ve ni lista las fotos de los demás', (select count(*) from storage.objects where bucket_id = 'vt-avatares') = 1);
with x as (delete from storage.objects where bucket_id = 'vt-avatares' and name like t.uid('ceo@t') || '/%' returning 1) select t.ok('005: no borra fotos ajenas', (select count(*) = 0 from x));
select t.err('005: solo nombres avatar-<ms>.jpg', $$insert into storage.objects(bucket_id, name) values ('vt-avatares', auth.uid() || '/x.php')$$, '%row-level security%');
with x as (delete from storage.objects where bucket_id = 'vt-avatares' returning 1) select t.ok('005: borra las suyas', (select count(*) = 1 from x));
select t.as_user('cli@t');
select t.ok('005: un cliente también edita su perfil', (public.vt_update_my_profile('Cliente Uno', null, null)->>'role') = 'customer');
reset role; select set_config('request.jwt.claims', '', false);
select t.err('005: anon no puede editar perfiles', $$set local role anon; select public.vt_update_my_profile('x', null, null)$$, '%permission denied%');
reset role;
select t.ok('005: bucket público con límite de 2 MB', (select public and file_size_limit = 2097152 from storage.buckets where id = 'vt-avatares'));
select t.err('005: la tabla rechaza fotos fuera de la carpeta del perfil', format($$update public.profiles set avatar_url = 'https://x.supabase.co/storage/v1/object/public/vt-avatares/%s/a.jpg' where email = 'jose@t'$$, t.uid('ceo@t')), '%profiles_avatar_url_check%');
-- ───── 007: los presupuestos de la web entran «Por validar»
reset role; select set_config('request.jwt.claims', '', false);
create table t.r007 as select public.vt_web_request('cesta','{"name":"Rosa","sex":"m","det":"2 kg","items":[{"code":"NAV-03","qty":1}],"email":"rosa@ejemplo.es","terms_version":"C1-2026-12","terms_accepted":true}') as c,
  public.vt_web_request('presupuesto','{"name":"Inés","sex":"f","tipo":"Boda","num":"30","pais":"España"}') as p,
  public.vt_web_request('colaboracion','{"name":"Luis","sex":"m","company":"Conservas SL","products":"Atún","pais":"España"}') as l;
grant select on t.r007 to authenticated;
select t.ok('007: la cesta de la web entra por validar', (select status from public.quotes where quote_number = (select c->>'reference' from t.r007)) = 'por_validar');
select t.ok('007: el presupuesto de la web entra por validar', (select status from public.quotes where quote_number = (select p->>'reference' from t.r007)) = 'por_validar');
select t.ok('007: la colaboración sigue entrando como nueva', (select status from public.collaboration_leads where reference = (select l->>'reference' from t.r007)) = 'new');
select t.ok('007: la bandeja la marca como nueva', (select status from public.web_requests where reference = (select c->>'reference' from t.r007)) = 'nuevo');
select t.ok('007: el aviso pide comprobarla', exists (select 1 from public.notifications where title = 'Presupuesto por validar ' || (select c->>'reference' from t.r007)));
select t.err('007: no admite estados inventados', $$update public.quotes set status = 'inventado' where quote_number = (select c->>'reference' from t.r007)$$, '%quotes_status_check%');
select t.as_user('jose@t'); set role authenticated;
with x as (update public.quotes set status = 'new' where quote_number = (select c->>'reference' from t.r007) returning 1) select t.ok('007: el responsable la valida', (select count(*) = 1 from x));
with x as (update public.quotes set status = 'rejected' where quote_number = (select p->>'reference' from t.r007) returning 1) select t.ok('007: no rechaza las de otra persona', (select count(*) = 0 from x));
select t.as_user('ceo@t');
with x as (update public.quotes set status = 'rejected' where quote_number = (select p->>'reference' from t.r007) returning 1) select t.ok('007: dirección la rechaza', (select count(*) = 1 from x));
with x as (update public.quotes set deleted_at = now() where quote_number = (select c->>'reference' from t.r007) returning 1) select t.ok('007: borrar la archiva', (select count(*) = 1 from x));
reset role; select set_config('request.jwt.claims', '', false);
select t.ok('007: lo borrado sigue en la base y se puede recuperar', (select count(*) from public.quotes where quote_number = (select c->>'reference' from t.r007) and deleted_at is not null) = 1);
-- ───── 008: condiciones del pedido aceptadas (firma) y correo para la copia
reset role; select set_config('request.jwt.claims', '', false);
select t.err('008: pedido sin aceptar las condiciones', $$select public.create_order('[{"code":"ALI-05","qty":1}]','{"name":"Ana Ruiz","phone":"+58 412 7654321","address":"Calle 5, Caracas centro","buyer":"Laura","sex":"f","dir":"es-ve","email":"a@ejemplo.es"}')$$, '%CONDICIONES_NO_ACEPTADAS%');
select t.err('008/009: pedido con el correo mal escrito', $$select public.create_order('[{"code":"ALI-05","qty":1}]','{"name":"Ana Ruiz","phone":"+58 412 7654321","address":"Calle 5, Caracas centro","buyer":"Laura","sex":"f","dir":"es-ve","email":"laura@","terms_version":"C1-2026-12","terms_accepted":true}')$$, '%CORREO_NO_VALIDO%');
select t.err('008: cesta sin aceptar las condiciones', $$select public.vt_web_request('cesta','{"name":"Pepe","sex":"m","det":"1 kg","email":"p@ejemplo.es"}')$$, '%CONDICIONES_NO_ACEPTADAS%');
select t.ok('008/009: cesta sin correo (desde 009 el correo es opcional)', (public.vt_web_request('cesta','{"name":"Pepe","sex":"m","det":"1 kg","terms_version":"C1-2026-12","terms_accepted":true}')->>'reference') like 'PR-%');
select t.ok('008: el presupuesto de boda no pide condiciones', (public.vt_web_request('presupuesto','{"name":"Marta","sex":"f","tipo":"Boda","pais":"España"}')->>'reference') like 'PR-%');
create table t.r008 as select public.create_order('[{"code":"ALI-05","qty":1}]','{"name":"Ana Ruiz","phone":"+58 412 7654321","address":"Calle 5, Caracas centro","buyer":"Marta Gil","sex":"f","dir":"es-ve","email":"Marta@Ejemplo.es","terms_version":"C1-2026-12","terms_accepted":true}') as o;
select t.ok('008: el pedido guarda la versión, la fecha y la firma', (select terms_version = 'C1-2026-12' and terms_accepted_at is not null and terms_signature = 'Marta Gil' and client_email = 'marta@ejemplo.es' from public.orders where number = (select o->>'number' from t.r008)));
select t.ok('008: create_order devuelve la fecha de aceptación', (select (o->>'terms_accepted_at') is not null from t.r008));
select t.ok('008: la cesta guarda la firma', (select terms_signature = 'Rosa' and terms_version = 'C1-2026-12' from public.quotes where quote_number = (select c->>'reference' from t.r007)));
update public.orders set client_name = 'Anonimizado' where number = (select o->>'number' from t.r008);
select t.ok('008: la supresión RGPD borra la firma', (select terms_signature = 'Anonimizado' from public.orders where number = (select o->>'number' from t.r008)));
select t.ok('008: plantillas de foto y número de envío', (select count(*) from public.message_templates where name in ('Foto y peso antes del envío','Número de envío y peso')) = 2);
-- ───── 009: correo opcional, todos los contactos en Clientes, catálogo de Venezuela y fotos · 010: nombre en la ficha
reset role; select set_config('request.jwt.claims', '', false);
create table t.r009 as select public.create_order('[{"code":"ALI-05","qty":1}]','{"name":"Ana Ruiz","phone":"+58 412 7654321","address":"Calle 5, Caracas centro","buyer":"Jos","buyer_phone":"+34 611 000 999","marketing":true,"dir":"es-ve","market":"es","terms_version":"C1-2026-12","terms_accepted":true}') as o;
select t.ok('009: pedido sin correo ni tratamiento', (select client_email is null and client_sex is null from public.orders where number = (select o->>'number' from t.r009)));
select t.ok('009: sin tratamiento lo atiende quien marca «sin indicar» (Dayana)', (select o->>'assigned_member' from t.r009) = 'dayana');
select t.ok('009: el pedido guarda el teléfono de quien compra', (select client_phone from public.orders where number = (select o->>'number' from t.r009)) = '+34 611 000 999');
select t.ok('009: quien compra sin cuenta queda en Clientes con su permiso de promociones', (select c.full_name = 'Jos' and c.marketing_consent and c.marketing_consent_at is not null and c.consent_source = 'pedido web' and c.country_code = 'ES'
  from public.customers c join public.orders o on o.customer_id = c.id where o.number = (select o->>'number' from t.r009)));
create table t.r009c as select public.vt_web_request('cesta','{"name":"Jos","phone":"+34 611 000 999","email":"Jos@Ejemplo.es","det":"1 kg","terms_version":"C1-2026-12","terms_accepted":true}') as c;
select t.ok('009: mismo teléfono, misma ficha (se completa el correo)', (select q.customer_id = o.customer_id and c.email = 'jos@ejemplo.es' from public.quotes q, public.orders o, public.customers c
  where q.quote_number = (select c->>'reference' from t.r009c) and o.number = (select o->>'number' from t.r009) and c.id = q.customer_id));
select t.ok('009: sin marcar la casilla no se quita el permiso de promociones', (select c.marketing_consent from public.customers c join public.quotes q on q.customer_id = c.id where q.quote_number = (select c->>'reference' from t.r009c)));
create table t.r009p as select public.vt_web_request('presupuesto','{"name":"Empresa Caracas","phone":"0414 555 0000","email":"eventos@ejemplo.ve","tipo":"Empresa","pais":"Venezuela","market":"ve"}') as p,
  public.vt_web_request('cesta','{"name":"Jo","det":"1 kg","terms_version":"C1-2026-12","terms_accepted":true}') as n,
  public.vt_web_request('cesta','{"name":"Pepa","email":"pepa@","phone":"612 000 111","det":"1 kg","terms_version":"C1-2026-12","terms_accepted":true}') as m;
select t.ok('009: presupuesto de quien vive en Venezuela: ficha con país VE y para Carlos', (select c.country_code = 'VE' and c.assigned_member = 'miguel' and not c.marketing_consent
  from public.customers c join public.quotes q on q.customer_id = c.id where q.quote_number = (select p->>'reference' from t.r009p)));
select t.ok('009: sin correo ni teléfono no se crea ficha', (select customer_id is null from public.quotes where quote_number = (select n->>'reference' from t.r009p)));
select t.ok('009: correo mal escrito en la cesta: se guarda sin correo (con ficha por el teléfono)', (select contact_email is null and customer_id is not null from public.quotes where quote_number = (select m->>'reference' from t.r009p)));
select t.err('009: nadie de fuera llama a vt_web_contact', $$set local role anon; select public.vt_web_contact('x','x@ejemplo.es',null,null,'es-ve',true,'x')$$, '%permission denied%');
reset role;
select t.ok('009: los packs de siempre son de España', (select count(*) filter (where market = 'es') = count(*) from public.lots));
select t.err('009: país de pack no válido', $$update public.lots set market = 'xx' where code = 'ALI-05'$$, '%lots_market_check%');
select t.ok('009: bucket de fotos del catálogo (público, solo JPEG, 3 MB)', (select public and allowed_mime_types = array['image/jpeg'] and file_size_limit = 3145728 from storage.buckets where id = 'vt-catalogo'));
select t.as_user('ceo@t'); set role authenticated;
with x as (insert into storage.objects(bucket_id, name) values ('vt-catalogo', 'lotes/VE-01-1734567890123.jpg') returning 1) select t.ok('009: quien edita el catálogo sube fotos de packs', (select count(*) = 1 from x));
select t.err('009: solo con el nombre previsto', $$insert into storage.objects(bucket_id, name) values ('vt-catalogo', 'otra/foto.jpg')$$, '%row-level security%');
select t.as_user('cli@t');
select t.err('009: un cliente no sube fotos al catálogo', $$insert into storage.objects(bucket_id, name) values ('vt-catalogo', 'lotes/VE-02-1734567890123.jpg')$$, '%row-level security%');
reset role; select set_config('request.jwt.claims', '', false);
select t.ok('010: la ficha de la cuenta toma el nombre del primer pedido', (select full_name from public.customers where auth_user_id = t.uid('cli@t')) = 'Carlos');
insert into auth.users(email, raw_user_meta_data) values ('nueva@t', '{"full_name":"Nueva Cliente","phone":"611 222 333","marketing":true}');
select t.ok('009: cada cuenta nueva queda en Clientes (con promociones si las acepta)', (select full_name = 'Nueva Cliente' and phone = '611 222 333' and marketing_consent and consent_source = 'cuenta web' from public.customers where auth_user_id = t.uid('nueva@t')));
select t.ok('009: una sola ficha por cuenta', (select count(*) from public.customers where auth_user_id = t.uid('cli@t')) = 1);
-- ───── 011: la cesta llega con su identificador (el WhatsApp ya lleva el enlace a su ficha)
reset role; select set_config('request.jwt.claims', '', false);
create table t.r011 as select gen_random_uuid() as id, null::jsonb as a, null::jsonb as b;
update t.r011 set a = public.vt_web_request('cesta', jsonb_build_object('id', id::text, 'name','Toque Uno','sex','m','det','1 kg','terms_version','C1-2026-12','terms_accepted',true));
update t.r011 set b = public.vt_web_request('cesta', jsonb_build_object('id', id::text, 'name','Toque Uno','sex','m','det','1 kg','terms_version','C1-2026-12','terms_accepted',true));
select t.ok('011: la cesta se guarda con el identificador de la web', (select count(*) = 1 from public.quotes q join t.r011 r on r.id = q.id));
select t.ok('011: el mismo envío repetido devuelve la misma referencia', (select (a->>'reference') = (b->>'reference') and (a->>'id') = id::text from t.r011));
select t.ok('011: la bandeja apunta a la misma ficha', (select related_id = r.id from public.web_requests w join t.r011 r on w.reference = r.a->>'reference'));
select t.ok('011: un identificador mal escrito se ignora', (public.vt_web_request('cesta','{"id":"no-es-uuid","name":"Toque Dos","det":"1 kg","terms_version":"C1-2026-12","terms_accepted":true}')->>'id') ~ '^[0-9a-f-]{36}$');
select t.err('011: repetir el identificador no se salta las condiciones', format($$select public.vt_web_request('cesta','{"id":"%s","name":"Otra persona"}')$$, (select id from t.r011)), '%CONDICIONES_NO_ACEPTADAS%');
select (case when ok then 'PASS ' else 'FAIL ' end) || name || coalesce('  ['||info||']','') from t.results order by id;
select 'TOTAL ' || count(*) filter (where ok) || '/' || count(*) from t.results;
