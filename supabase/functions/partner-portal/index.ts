// ROOMSEDITION® — Abre el portal de Stripe para gestionar o cancelar Partner.
// Requiere JWT del propietario y una suscripción ligada a su anuncio.

export {};

const SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SITE = (Deno.env.get("SITE_URL") ?? "https://jose23andres-bit.github.io/nexo/").replace(/\/?$/, "/");
const SITE_ORIGIN = new URL(SITE).origin;
const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin === SITE_ORIGIN ? origin : SITE_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
});
const json = (body: unknown, status = 200, origin: string | null = null) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(origin) } });

async function sb(path: string, authorization?: string) {
  const response = await fetch(SB + path, {
    headers: { apikey: SERVICE_KEY, Authorization: authorization ?? "Bearer " + SERVICE_KEY, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(`Supabase ${response.status}`);
  return data;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST" || (origin && origin !== SITE_ORIGIN)) return json({ error: "Petición no permitida" }, 405, origin);
  if (!SB || !SERVICE_KEY || !STRIPE_KEY) return json({ error: "Portal no configurado" }, 503, origin);
  const authorization = req.headers.get("authorization") ?? "";
  if (!/^Bearer\s+\S+$/i.test(authorization)) return json({ error: "Inicia sesión" }, 401, origin);
  try {
    const user = await sb("/auth/v1/user", authorization) as { id?: string };
    const body = await req.json().catch(() => null) as { listing_id?: string } | null;
    const listing = String(body?.listing_id ?? "");
    if (!user?.id || !/^[0-9a-f-]{36}$/i.test(listing)) return json({ error: "Datos no válidos" }, 400, origin);
    const rows = await sb(`/rest/v1/re_event_partner_subscriptions?listing_id=eq.${encodeURIComponent(listing)}&owner_id=eq.${encodeURIComponent(user.id)}&select=provider_customer_id,status&limit=1`) as Array<{ provider_customer_id?: string; status?: string }>;
    const customer = rows[0]?.provider_customer_id ?? "";
    if (!/^cus_/.test(customer)) return json({ error: "Suscripción no encontrada" }, 404, origin);
    const form = new URLSearchParams({ customer, return_url: SITE + "cuenta.html#anuncios" });
    const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: { Authorization: "Bearer " + STRIPE_KEY, "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
      signal: AbortSignal.timeout(20000),
    });
    const session = await response.json().catch(() => ({}));
    if (!response.ok || !/^https:\/\/billing\.stripe\.com\//.test(String(session?.url ?? ""))) throw new Error("Stripe Portal");
    return json({ portal_url: session.url }, 200, origin);
  } catch (error) {
    console.error("partner-portal", String(error instanceof Error ? error.message : error).slice(0, 240));
    return json({ error: "No se pudo abrir la gestión de Partner" }, 502, origin);
  }
});
