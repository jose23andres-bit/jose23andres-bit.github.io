'use strict';
/* Genera supabase/01_contact_guard.sql a partir de nexo/contact-guard.js
   Uso:  node supabase/tools/build-guard-sql.js */
const fs = require('fs');
const path = require('path');
const G = require('../../nexo/contact-guard.js');

const q = s => "'" + s.replace(/'/g, "''") + "'";   // literal SQL
const lines = [];
const L = s => lines.push(s);

L('-- ═══════════════════════════════════════════════════════════');
L('-- ROOMSEDITION® — Detector de datos de contacto (GENERADO)');
L('-- No editar a mano: node supabase/tools/build-guard-sql.js');
L('-- Mismas reglas que nexo/contact-guard.js');
L('-- re_contact_hit(texto) → nombre de la regla o NULL si el texto es válido');
L('-- ═══════════════════════════════════════════════════════════');
L('create or replace function re_contact_hit(t text) returns text');
L('language plpgsql immutable set search_path = public as $fn$');
L('declare n text; n2 text; i int;');
L('begin');
L("  if t is null or btrim(t) = '' then return null; end if;");
L('  n := normalize(t, NFKC);');
L("  n := translate(n, E'\\u200B\\u200C\\u200D\\u200E\\u200F\\u2060\\uFEFF', '');");
L('  n := lower(n);');
L(`  n := translate(n, ${q(G.ACC_FROM)}, ${q(G.ACC_TO)});`);
L("  n := regexp_replace(n, '\\s+', ' ', 'g');");
for (const [w, d] of G.DIGIT_WORDS)
  L(`  n := regexp_replace(n, ${q('(^|[^a-z])' + w + '(?=[^a-z]|$)')}, ${q('\\1 ' + d + ' ')}, 'g');`);
L("  n := regexp_replace(n, '\\s+', ' ', 'g');");
for (const [name, re] of G.RULES)
  L(`  if n ~ ${q(re)} then return ${q(name)}; end if;`);
L('  n2 := n;');
L('  for i in 1..2 loop');
L(`    n2 := regexp_replace(n2, ${q(G.DATE_RES[0])}, ${q('\\1 \\2')}, 'g');`);
L(`    n2 := regexp_replace(n2, ${q(G.DATE_RES[1])}, ${q('\\1 \\3')}, 'g');`);
L('  end loop;');
L(`  if n2 ~ ${q(G.PHONE_RE)} then return 'telefono'; end if;`);
L('  return null;');
L('end $fn$;');
L('');

const out = path.join(__dirname, '..', '01_contact_guard.sql');
fs.writeFileSync(out, lines.join('\n'));
console.log('Escrito', out, '(' + lines.length + ' líneas)');
