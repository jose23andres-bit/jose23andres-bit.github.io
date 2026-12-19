-- VOLVER A TI · ORÍGENES — 005 · Perfil de usuario con foto
-- Se ejecuta después de 004_supabase_activacion.sql. Se puede ejecutar varias veces.
-- Escrito sin DELETE/DROP/TRUNCATE para que también se pueda aplicar desde Kiro (servidor MCP de Supabase).
--
-- Qué añade:
--   1. profiles.avatar_url: dirección pública de la foto de perfil.
--   2. vt_update_my_profile(): cada persona (cliente o equipo) cambia SOLO su nombre, teléfono y foto.
--      No toca rol, is_admin ni active (eso sigue protegido por vt_guard_profile).
--   3. Bucket público «vt-avatares»: cada usuario sube, ve y borra únicamente su carpeta «<uid>/».
--      Las fotos se leen por su dirección pública; nadie puede listar las carpetas de los demás.

-- ───────────── 1. Columna de la foto ─────────────
alter table public.profiles add column if not exists avatar_url text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_avatar_url_check' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_avatar_url_check check (
      avatar_url is null or (
        length(avatar_url) <= 500
        and avatar_url ~ '^https://[^[:space:]"''<>]+/storage/v1/object/public/vt-avatares/[0-9a-f-]{36}/[A-Za-z0-9._-]+$'
        and split_part(split_part(avatar_url, '/vt-avatares/', 2), '/', 1) = id::text));
  end if;
end $$;

-- ───────────── 2. Editar el propio perfil ─────────────
-- p_* = null → no se cambia; '' → se vacía.
create or replace function public.vt_update_my_profile(p_full_name text default null, p_phone text default null, p_avatar_url text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(p_full_name);
  v_phone text := btrim(p_phone);
  v_av text := btrim(p_avatar_url);
  r public.profiles;
begin
  if v_uid is null then raise exception 'NO_AUTORIZADO: inicia sesión.'; end if;
  if v_name is not null and length(v_name) > 120 then raise exception 'DATOS_NO_VALIDOS: el nombre es demasiado largo (máximo 120 caracteres).'; end if;
  if v_phone is not null and v_phone <> '' and v_phone !~ '^\+?[0-9][0-9 ().-]{5,24}$' then raise exception 'DATOS_NO_VALIDOS: el teléfono no es válido.'; end if;
  if v_av is not null and v_av <> '' and split_part(split_part(v_av, '/vt-avatares/', 2), '/', 1) <> v_uid::text then
    raise exception 'DATOS_NO_VALIDOS: la foto debe estar en tu carpeta.';
  end if;
  update public.profiles set
    full_name  = case when v_name  is null then full_name  else nullif(v_name, '')  end,
    phone      = case when v_phone is null then phone      else nullif(v_phone, '') end,
    avatar_url = case when v_av    is null then avatar_url else nullif(v_av, '')    end,
    updated_at = now()
  where id = v_uid
  returning * into r;
  if not found then raise exception 'NO_AUTORIZADO: no encontramos tu perfil.'; end if;
  return jsonb_build_object('id', r.id, 'email', r.email, 'full_name', r.full_name, 'phone', r.phone, 'avatar_url', r.avatar_url, 'role', r.role, 'is_admin', r.is_admin);
end $$;
revoke all on function public.vt_update_my_profile(text, text, text) from public, anon;
grant execute on function public.vt_update_my_profile(text, text, text) to authenticated;

-- ───────────── 3. Almacenamiento de fotos ─────────────
do $$ begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
    values ('vt-avatares', 'vt-avatares', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vt_avatar_own_read') then
      execute $p$create policy vt_avatar_own_read on storage.objects for select to authenticated
        using (bucket_id = 'vt-avatares' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vt_avatar_own_insert') then
      execute $p$create policy vt_avatar_own_insert on storage.objects for insert to authenticated
        with check (bucket_id = 'vt-avatares' and (storage.foldername(name))[1] = (select auth.uid())::text and array_length(storage.foldername(name), 1) = 1)$p$;
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vt_avatar_own_remove') then
      execute $p$create policy vt_avatar_own_remove on storage.objects for delete to authenticated
        using (bucket_id = 'vt-avatares' and (storage.foldername(name))[1] = (select auth.uid())::text)$p$;
    end if;
  end if;
end $$;
