// Configuración pública de VOLVER A TI · ORÍGENES
// La "anon key" de Supabase es pública por diseño (la seguridad la dan las reglas RLS del schema.sql).
// NUNCA pegues aquí la "service_role key".
window.VT_CONFIG = {
  SUPABASE_URL: "",        // p.ej. https://abcd1234.supabase.co
  SUPABASE_ANON_KEY: "",   // Project Settings > API > anon public
  PHOTOS: {},               // fotos reales opcionales: { "NAV-05": "img/NAV-05.jpg" }
  ORDER_PHONES: [          // equipo: a estos WhatsApp llegan pedidos y mensajes (flags: "es" España, "ve" Venezuela)
    { name: "Dayana Quintero",   short: "Dayana",      role: "Fundadora · Embajadora en España y Venezuela", flags: ["es","ve"], label: "+34 611 375 030", wa: "34611375030" },
    { name: "Jose Andres Gómez", short: "Jose Andres", role: "Embajador en España",                          flags: ["es"],      label: "+34 722 705 922", wa: "34722705922" },
    { name: "Miguel Quintero",   short: "Miguel",      role: "Embajador en Venezuela",                       flags: ["ve"],      label: "+58 424-9058106", wa: "584249058106" }
  ],
  RADIO: { on: true, prefer: ["La Mega", "Éxitos", "La Romántica", "Onda", "Fiesta"] }  // radio venezolana de fondo (on: false para quitarla)
};
