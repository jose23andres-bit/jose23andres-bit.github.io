// ROOMSEDITION® — Envía por correo cada aviso nuevo de re_notifications (con Resend).
// Se activa con un Database Webhook de Supabase: tabla re_notifications, evento INSERT.
//
// Secretos de la función (Edge Functions → avisos → Secrets). Nunca en el código:
//   WEBHOOK_SECRET   texto largo inventado por ti; el webhook lo manda en la cabecera x-webhook-secret
//   RESEND_API_KEY   clave de https://resend.com (API Keys)
//   MAIL_FROM        opcional. Sin dominio propio: "ROOMSEDITION <onboarding@resend.dev>" (solo llega a ti)
//                    Con dominio verificado en Resend: "ROOMSEDITION <avisos@tudominio.com>" (llega a todos)
//   SITE_URL         opcional. Por defecto https://jose23andres-bit.github.io/nexo/
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los pone Supabase automáticamente.

const SECRET = Deno.env.get("WEBHOOK_SECRET") ?? "";
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("MAIL_FROM") ?? "ROOMSEDITION <onboarding@resend.dev>";
const SITE = (Deno.env.get("SITE_URL") ?? "https://jose23andres-bit.github.io/nexo/").replace(/\/?$/, "/");
const SB = Deno.env.get("SUPABASE_URL") ?? "";
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ONLY_ADMINS = /@resend\.dev>?$/i.test(FROM.trim());   // sin dominio propio, Resend solo entrega a tu correo

type Notification = { id: number; user_id: string; kind: string; title: string; body: string | null; link: string | null };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const sb = (path: string, init: RequestInit = {}) =>
  fetch(SB + path, { ...init, headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", ...(init.headers ?? {}) } });

function safeEqual(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST" || !SECRET || !safeEqual(req.headers.get("x-webhook-secret") ?? "", SECRET)) {
    return new Response("No autorizado", { status: 401 });
  }
  const p = await req.json().catch(() => null);
  const n: Notification | undefined = p?.record;
  if (!p || p.type !== "INSERT" || p.table !== "re_notifications" || !n?.user_id) return new Response("Ignorado");
  if (!RESEND) return new Response("Correo no configurado");

  if (ONLY_ADMINS) {
    const r = await sb(`/rest/v1/re_profiles?id=eq.${encodeURIComponent(n.user_id)}&select=role`);
    const rows = r.ok ? await r.json() : [];
    if (rows[0]?.role !== "admin") return new Response("Solo administradores sin dominio propio");
  }

  const u = await sb(`/auth/v1/admin/users/${encodeURIComponent(n.user_id)}`);
  const email: string | undefined = u.ok ? (await u.json())?.email : undefined;
  if (!email) return new Response("Usuario sin correo");

  const link = n.link && /^[a-z0-9_.-]+\.html([?#][A-Za-z0-9_=&#.%-]*)?$/.test(n.link) ? SITE + n.link : SITE + "cuenta.html";
  const html = `<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:28px;color:#16130F;background:#FBF7F0">
    <p style="letter-spacing:.2em;font-size:12px;color:#A9843F;margin:0 0 18px">ROOMSEDITION®</p>
    <h1 style="font-weight:500;font-size:22px;margin:0 0 10px">${esc(n.title)}</h1>
    ${n.body ? `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#3A352E">${esc(n.body)}</p>` : ""}
    <p style="margin:22px 0"><a href="${esc(link)}" style="display:inline-block;background:#C9A35A;color:#16130F;padding:12px 22px;border-radius:10px;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold">Abrir ROOMSEDITION</a></p>
    <p style="font-family:Arial,sans-serif;font-size:12px;color:#7A7268">Te escribimos porque tienes una cuenta en ROOMSEDITION. Por seguridad, nunca te pediremos datos de pago ni contraseñas por correo.</p></div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + RESEND, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [email], subject: n.title, html, text: `${n.title}\n\n${n.body ?? ""}\n\n${link}` }),
  });
  if (!res.ok) return new Response("Resend: " + res.status + " " + (await res.text()).slice(0, 200), { status: 502 });

  await sb(`/rest/v1/re_notifications?id=eq.${n.id}`, { method: "PATCH", body: JSON.stringify({ emailed_at: new Date().toISOString() }) });
  return new Response("Enviado");
});
