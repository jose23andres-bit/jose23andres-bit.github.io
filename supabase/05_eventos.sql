-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Espacios para eventos
-- Ejecutar DESPUÉS de install.sql (y de 04_empresas.sql). Se puede repetir.
-- Usa la misma tabla re_listings con kind = 'event' y price_unit = 'event'.
-- Mismo flujo que las habitaciones: revisión, solicitud, chat, confirmación y comisión.
-- ═══════════════════════════════════════════════════════════

alter table re_listings
  add column if not exists venue_type     text check (venue_type is null or venue_type in ('finca','salon','terraza','loft','restaurante','hotel','otro')),
  add column if not exists event_types    text[] not null default '{}'
    check (event_types <@ array['boda','empresa','fiesta','cena','cumple','rodaje']::text[]),
  add column if not exists event_features text[] not null default '{}'
    check (event_features <@ array['catering','cocina','exterior','parking','sonido','accesible','wifi','clima','mobiliario','alojamiento','piscina','sin_horario']::text[]);

grant update (venue_type, event_types, event_features) on re_listings to authenticated;

-- Reglas propias de los espacios
create or replace function re_event_rules() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.kind = 'event' then
    if new.price_unit is distinct from 'event' then raise exception 'PRECIO_POR_EVENTO' using errcode = 'P0001'; end if;
    if new.capacity is null then raise exception 'AFORO_OBLIGATORIO' using errcode = 'P0001'; end if;
    if cardinality(new.event_types) = 0 then raise exception 'TIPO_DE_EVENTO_OBLIGATORIO' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;
drop trigger if exists re_event_rules on re_listings;
create trigger re_event_rules before insert or update on re_listings
  for each row execute function re_event_rules();

-- Una solicitud no puede superar el aforo del espacio
create or replace function re_request_capacity() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_cap int; v_kind text;
begin
  select l.capacity, l.kind into v_cap, v_kind from re_listings l where l.id = new.listing_id;
  if v_kind = 'event' and v_cap is not null and new.guests > v_cap then raise exception 'AFORO_SUPERADO'; end if;
  return new;
end $$;
drop trigger if exists re_request_capacity on re_requests;
create trigger re_request_capacity before insert on re_requests
  for each row execute function re_request_capacity();

revoke execute on function re_event_rules(), re_request_capacity() from public, anon, authenticated;
