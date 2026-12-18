// Configuración pública de VOLVER A TI · ORÍGENES
// La "anon key" de Supabase es pública por diseño (la seguridad la dan las reglas RLS del schema.sql).
// NUNCA pegues aquí la "service_role key".
window.VT_CONFIG = {
  SUPABASE_URL: "",        // p.ej. https://abcd1234.supabase.co
  SUPABASE_ANON_KEY: "",   // Project Settings > API > anon public
  PHOTOS: {},               // fotos reales opcionales: { "NAV-05": "img/NAV-05.jpg" }
  ORDER_PHONES: [          // a estos números llegan los pedidos (WhatsApp)
    { label: "+34 722 705 922", wa: "34722705922" },
    { label: "+34 611 375 030", wa: "34611375030" }
  ]
};
