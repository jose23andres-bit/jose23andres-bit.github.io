/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Detector de datos de contacto (chat, anuncios, notas)
   Fuente única de las reglas. El SQL de Supabase se GENERA a partir de este
   archivo (supabase/tools/build-guard-sql.js), así que navegador y base de datos
   aplican exactamente lo mismo. Las expresiones usan solo la parte común de
   JavaScript y PostgreSQL (ARE).

   REGuard.check(texto) → nombre de la regla que salta, o null si es válido.
   Límite conocido: no detecta un nombre propio ni texto dentro de una foto, y
   alguien decidido puede esquivar con rodeos. Por eso se guardan los intentos y
   el administrador puede leer todas las conversaciones.
   ═══════════════════════════════════════════════════════════ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.REGuard = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ACC_FROM = 'áàäâãéèëêíìïîóòöôõúùüûñç';
  const ACC_TO = 'aaaaaeeeeiiiiooooouuuunc';
  const DIGIT_WORDS = [['cero', '0'], ['uno', '1'], ['dos', '2'], ['tres', '3'], ['cuatro', '4'],
    ['cinco', '5'], ['seis', '6'], ['siete', '7'], ['ocho', '8'], ['nueve', '9']];

  // Fechas que NO son un teléfono (se quitan antes de buscar números)
  const DATE_RES = [
    '(^|[^0-9])[0-9]{4}[/.-][0-9]{1,2}[/.-][0-9]{1,2}([^0-9]|$)',
    '(^|[^0-9])[0-9]{1,2}[/.-][0-9]{1,2}([/.-][0-9]{2,4})?([^0-9]|$)',
  ];

  // Reglas sobre el texto normalizado: [nombre, expresión]
  const RULES = [
    ['arroba', '@'],
    ['email_at', '[(\\[] ?at ?[)\\]]'],
    ['email_palabra', '(^|[^a-z])(arroba|gmail|hotmail|outlook|yahoo|icloud|protonmail|e-?mail|mail|correo electronico)([^a-z]|$)'],
    ['url', 'https?:|www\\.|[a-z0-9]\\.(com|es|net|org|io|me|ly|app|co|eu|info|biz|xyz)([^a-z]|$)'],
    ['punto_com', '(^|[^a-z])(punto|dot) ?(com|es|net|org)([^a-z]|$)'],
    ['app', '(^|[^a-z])(whats?app|wasap|wassap|watsap|guasap|telegram|signal|instagram|insta|facebook|messenger|snapchat|tiktok|skype|discord)([^a-z]|$)'],
    ['telefono_palabra', '(^|[^a-z])(telefono|telf|tlf|tfno|movil|celular|llamame|llamadme|llamanos)([^a-z]|$)'],
  ];
  // Siete o más cifras seguidas (con hasta 2 separadores entre ellas), ya sin fechas
  const PHONE_RE = '[0-9]([ .()/-]{0,2}[0-9]){6,}';

  function normalize(t) {
    let n = String(t == null ? '' : t).normalize('NFKC');
    n = n.replace(/[\u200B-\u200F\u2060\uFEFF]/g, '').toLowerCase();
    n = n.split('').map(c => { const i = ACC_FROM.indexOf(c); return i < 0 ? c : ACC_TO[i]; }).join('');
    n = n.replace(/\s+/g, ' ');
    // El final de palabra se mira con (?=…) para no «comerse» el espacio que necesita la siguiente
    for (const [w, d] of DIGIT_WORDS)
      n = n.replace(new RegExp('(^|[^a-z])' + w + '(?=[^a-z]|$)', 'g'), '$1 ' + d + ' ');
    return n.replace(/\s+/g, ' ');
  }
  function stripDates(n) {
    for (let k = 0; k < 2; k++)
      for (const re of DATE_RES) n = n.replace(new RegExp(re, 'g'), '$1 $' + (re === DATE_RES[0] ? '2' : '3'));
    return n;
  }
  function check(text) {
    if (text == null || !String(text).trim()) return null;
    const n = normalize(text);
    for (const [name, re] of RULES) if (new RegExp(re).test(n)) return name;
    if (new RegExp(PHONE_RE).test(stripDates(n))) return 'telefono';
    return null;
  }

  return { check, normalize, stripDates, RULES, PHONE_RE, DATE_RES, DIGIT_WORDS, ACC_FROM, ACC_TO };
});
