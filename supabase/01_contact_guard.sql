-- ═══════════════════════════════════════════════════════════
-- ROOMSEDITION® — Detector de datos de contacto (GENERADO)
-- No editar a mano: node supabase/tools/build-guard-sql.js
-- Mismas reglas que nexo/contact-guard.js
-- re_contact_hit(texto) → nombre de la regla o NULL si el texto es válido
-- ═══════════════════════════════════════════════════════════
create or replace function re_contact_hit(t text) returns text
language plpgsql immutable set search_path = public as $fn$
declare n text; n2 text; i int;
begin
  if t is null or btrim(t) = '' then return null; end if;
  n := normalize(t, NFKC);
  n := translate(n, E'\u200B\u200C\u200D\u200E\u200F\u2060\uFEFF', '');
  n := lower(n);
  n := translate(n, 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc');
  n := regexp_replace(n, '\s+', ' ', 'g');
  n := regexp_replace(n, '(^|[^a-z])cero(?=[^a-z]|$)', '\1 0 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])uno(?=[^a-z]|$)', '\1 1 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])dos(?=[^a-z]|$)', '\1 2 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])tres(?=[^a-z]|$)', '\1 3 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])cuatro(?=[^a-z]|$)', '\1 4 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])cinco(?=[^a-z]|$)', '\1 5 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])seis(?=[^a-z]|$)', '\1 6 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])siete(?=[^a-z]|$)', '\1 7 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])ocho(?=[^a-z]|$)', '\1 8 ', 'g');
  n := regexp_replace(n, '(^|[^a-z])nueve(?=[^a-z]|$)', '\1 9 ', 'g');
  n := regexp_replace(n, '\s+', ' ', 'g');
  if n ~ '@' then return 'arroba'; end if;
  if n ~ '[(\[] ?at ?[)\]]' then return 'email_at'; end if;
  if n ~ '(^|[^a-z])(arroba|gmail|hotmail|outlook|yahoo|icloud|protonmail|e-?mail|mail|correo electronico)([^a-z]|$)' then return 'email_palabra'; end if;
  if n ~ 'https?:|www\.|[a-z0-9]\.(com|es|net|org|io|me|ly|app|co|eu|info|biz|xyz)([^a-z]|$)' then return 'url'; end if;
  if n ~ '(^|[^a-z])(punto|dot) ?(com|es|net|org)([^a-z]|$)' then return 'punto_com'; end if;
  if n ~ '(^|[^a-z])(whats?app|wasap|wassap|watsap|guasap|telegram|signal|instagram|insta|facebook|messenger|snapchat|tiktok|skype|discord)([^a-z]|$)' then return 'app'; end if;
  if n ~ '(^|[^a-z])(telefono|telf|tlf|tfno|movil|celular|llamame|llamadme|llamanos)([^a-z]|$)' then return 'telefono_palabra'; end if;
  n2 := n;
  for i in 1..2 loop
    n2 := regexp_replace(n2, '(^|[^0-9])[0-9]{4}[/.-][0-9]{1,2}[/.-][0-9]{1,2}([^0-9]|$)', '\1 \2', 'g');
    n2 := regexp_replace(n2, '(^|[^0-9])[0-9]{1,2}[/.-][0-9]{1,2}([/.-][0-9]{2,4})?([^0-9]|$)', '\1 \3', 'g');
  end loop;
  if n2 ~ '[0-9]([ .()/-]{0,2}[0-9]){6,}' then return 'telefono'; end if;
  return null;
end $fn$;
