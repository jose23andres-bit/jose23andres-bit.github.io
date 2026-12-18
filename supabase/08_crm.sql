-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — CRM en la cuenta del administrador
-- Ejecutar DESPUÉS de 01 a 07. Se puede repetir.
--
--  · nexo/crm/ guarda aquí sus datos (propietarios, buscadores, habitaciones, tareas
--    y plantillas) como un único documento. Solo los administradores lo leen y lo escriben.
--  · version evita que dos pestañas o dispositivos se pisen: si alguien guardó antes,
--    el guardado se rechaza (CRM_CONFLICTO) y la web carga la versión más reciente.
-- ═══════════════════════════════════════════════════════════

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
grant select on re_crm_store to authenticated;   -- RLS: solo admin; los cambios, solo por las funciones

-- Leer el CRM (version 0 = aún no hay datos guardados)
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

-- Guardar el CRM. p_version = la versión que tenía la web al cargar.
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
