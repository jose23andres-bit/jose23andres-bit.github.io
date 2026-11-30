/* Configuración de Supabase (opcional).
 *  - Con estos dos valores vacíos la aplicación funciona en MODO LOCAL (datos solo en este navegador).
 *  - Rellena SOLO la URL del proyecto y la clave pública "anon"/"publishable". La seguridad la dan las políticas RLS de sql/schema.sql.
 *  - NUNCA pongas aquí la clave service_role ni contraseñas. */
window.PEPPER_CONFIG = {
  supabaseUrl: '',      // p. ej. 'https://abcdxyz.supabase.co'
  supabaseAnonKey: '',  // clave anon / publishable
};
