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

-- ── Comprobación final ──
select
  case when not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'fotos: lectura pública')
       then 'listo' else 'FALTA' end as fotos_protegidas,
  case when not has_column_privilege('anon', 'public.re_listings', 'owner_id', 'select') then 'listo'
       else 'sin cambios (ver aviso)' end as propietario_oculto,
  case when has_function_privilege('anon', 're_public_info()', 'execute')
        and not has_function_privilege('anon', 're_my_chats()', 'execute') then 'listo' else 'FALTA' end as funciones_cerradas;
