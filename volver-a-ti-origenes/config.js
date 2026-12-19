// Configuración pública de VOLVER A TI · ORÍGENES
// La "anon key" de Supabase es pública por diseño (la seguridad la dan las reglas RLS del schema.sql).
// NUNCA pegues aquí la "service_role key".
window.VT_CONFIG = {
  SUPABASE_URL: "https://ivisfwvxomizzhmnomwk.supabase.co",  // proyecto volver-a-ti-origenes (UE, París)
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml2aXNmd3Z4b21penpobW5vbXdrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2Njc4MjUsImV4cCI6MjExMzI0MzgyNX0.VdBGbKN9H72tZiykQLC0mTlElnY8nPfWPyewZv2oK0M",  // clave pública «anon» (solo lectura del catálogo + RPC públicas; la protección la dan las reglas RLS)
  PHOTOS: {},               // fotos reales opcionales: { "NAV-05": "img/NAV-05.jpg" }
  ORDER_PHONES: [          // equipo (flags: "es" España, "ve" Venezuela). «id» es interno: Carlos Quintero conserva el id "miguel"
    { id: "dayana", name: "Dayana Quintero",   short: "Dayana",      role: "CEO · Embajadora en España y Venezuela", flags: ["es","ve"], label: "+34 611 375 030", wa: "34611375030" },
    { id: "jose",   name: "José Andrés Gómez", short: "José Andrés", role: "Embajador en España",                    flags: ["es"],      label: "+34 722 705 922", wa: "34722705922" },
    { id: "miguel", name: "Carlos Quintero",   short: "Carlos",      role: "Embajador en Venezuela",                 flags: ["ve"],      label: "+58 424-9058106", wa: "584249058106" }
  ],
  ROUTING: {               // reparto automático de pedidos y mensajes por WhatsApp
    "es-ve": { mujer: "dayana", hombre: "jose", "sin-indicar": "dayana" },  // de España a Venezuela, según quien pide
    "ve-es": "miguel"                                                    // de Venezuela a España: todo a Carlos
  }
};
