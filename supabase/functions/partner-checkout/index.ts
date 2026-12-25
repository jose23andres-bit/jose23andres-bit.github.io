// ROOMSEDITION® — Crea una suscripción Partner ligada a un anuncio aprobado.
// Requiere JWT del propietario. El precio real procede de un Price recurrente de Stripe.

export {};

const SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const STRIPE_PRICE = Deno.env.get("STRIPE_EVENT_PARTNER_PRICE_ID") ?? "";
const SITE = (Deno.env.get("SITE_URL") ?? "https://jose23andres-bit.github.io/nexo/").replace(/\/?$/, "/");
const SITE_ORIGIN = new URL(SITE).origin;

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin === SITE_ORIGIN ? origin : SITE_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
});
const json = (body: unknown, status = 200, origin: string | null = null) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(origin) },
});

async function sb(path: string, init: RequestInit = {}, authorization?: string) {
  const response = await fetch(SB + path, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: authorization ?? "Bearer " + SERVICE_KEY,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
  if (!response.ok) throw new Error(typeof data === "object" && data && "message" in data ? String((data as { message: unknown }).message) : `Supabase ${response.status}`);
  return data;
}

async function stripe(path: string, init: RequestInit = {}) {
  const response = await fetch("https://api.stripe.com/v1" + path, {
    ...init,
    headers: { Authorization: "Bearer " + STRIPE_KEY, ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Stripe ${response.status}: ${String(data?.error?.message ?? "error").slice(0, 180)}`);
  return data;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST" || (origin && origin !== SITE_ORIGIN)) return json({ error: "Petición no permitida" }, 405, origin);
  if (!SB || !SERVICE_KEY || !STRIPE_KEY || !STRIPE_PRICE) return json({ error: "Pago Partner no configurado" }, 503, origin);
  const authorization = req.headers.get("authorization") ?? "";
  if (!/^Bearer\s+\S+$/i.test(authorization)) return json({ error: "Inicia sesión" }, 401, origin);

  try {
    const user = await sb("/auth/v1/user", { method: "GET" }, authorization) as { id?: string; email?: string };
    if (!user?.id) return json({ error: "Sesión no válida" }, 401, origin);
    const payload = await req.json().catch(() => null) as { listing_id?: string } | null;
    const listingId = String(payload?.listing_id ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(listingId)) return json({ error: "Anuncio no válido" }, 400, origin);

    const listings = await sb(`/rest/v1/re_listings?id=eq.${encodeURIComponent(listingId)}&select=id,owner_id,kind,status,title&limit=1`) as Array<{ owner_id: string; kind: string; status: string; title: string }>;
    const listing = listings[0];
    if (!listing || listing.owner_id !== user.id) return json({ error: "No tienes permiso sobre este anuncio" }, 403, origin);
    if (listing.kind !== "event" || listing.status !== "approved") return json({ error: "El espacio debe estar aprobado" }, 409, origin);
    const settings = await sb("/rest/v1/re_settings?key=in.(event_partner_price_cents,commercial_ready)&select=key,value") as Array<{ key?: string; value?: string }>;
    const setting = (key: string) => settings.find((row) => row.key === key)?.value ?? "";
    if (setting("commercial_ready") !== "true") throw new Error("La contratación está pendiente de revisión legal");

    const existing = await sb(`/rest/v1/re_event_partner_subscriptions?listing_id=eq.${encodeURIComponent(listingId)}&select=status,current_period_end,provider_session_id,provider_subscription_id&limit=1`) as Array<{ status?: string; current_period_end?: string; provider_session_id?: string; provider_subscription_id?: string }>;
    if (/^sub_/.test(existing[0]?.provider_subscription_id ?? "") && existing[0]?.status !== "cancelled") throw new Error("SUBSCRIPTION_EXISTS");
    if (existing[0]?.status === "active" && existing[0]?.current_period_end && new Date(existing[0].current_period_end) > new Date()) throw new Error("PLAN_YA_ACTIVO");
    if (existing[0]?.status === "pending_payment" && /^cs_/.test(existing[0]?.provider_session_id ?? "")) {
      const prior = await stripe(`/checkout/sessions/${encodeURIComponent(existing[0].provider_session_id!)}`);
      if (prior?.status === "open" && /^https:\/\/checkout\.stripe\.com\//.test(String(prior?.url ?? ""))) return json({ checkout_url: prior.url }, 200, origin);
      if (prior?.status !== "expired") throw new Error("CHECKOUT_PROCESSING");
    }

    const price = await stripe(`/prices/${encodeURIComponent(STRIPE_PRICE)}`);
    if (!price?.active || !price?.recurring || price?.recurring?.interval !== "month" || Number(price?.recurring?.interval_count ?? 0) !== 1 || price?.currency !== "eur" || !(Number(price?.unit_amount) >= 100)) {
      throw new Error("El precio recurrente de Stripe no es válido");
    }
    if (Number(setting("event_partner_price_cents")) !== Number(price.unit_amount)) throw new Error("El precio público y el Price de Stripe no coinciden");
    const reference = await sb("/rest/v1/rpc/re_partner_checkout_prepare", {
      method: "POST",
      body: JSON.stringify({ p_user: user.id, p_listing: listingId, p_price_cents: Number(price.unit_amount) }),
    }) as string;

    const form = new URLSearchParams();
    form.set("mode", "subscription");
    form.set("line_items[0][price]", STRIPE_PRICE);
    form.set("line_items[0][quantity]", "1");
    form.set("client_reference_id", reference);
    if (user.email) form.set("customer_email", user.email);
    form.set("success_url", SITE + "cuenta.html?partner=success#anuncios");
    form.set("cancel_url", SITE + "cuenta.html?partner=cancel#anuncios");
    form.set("locale", "es");
    form.set("billing_address_collection", "required");
    form.set("tax_id_collection[enabled]", "true");
    form.set("automatic_tax[enabled]", "true");
    form.set("metadata[listing_id]", listingId);
    form.set("metadata[checkout_reference]", reference);
    form.set("subscription_data[metadata][listing_id]", listingId);
    form.set("subscription_data[metadata][owner_id]", user.id);
    form.set("subscription_data[description]", `ROOMSEDITION Partner · ${String(listing.title).slice(0, 120)}`);

    const bucket = Math.floor(Date.now() / (15 * 60 * 1000));
    const session = await stripe("/checkout/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": `roomsedition-${reference}-${bucket}` },
      body: form,
    });
    if (!session?.id || !/^https:\/\/checkout\.stripe\.com\//.test(String(session?.url ?? ""))) throw new Error("Stripe no devolvió una sesión segura");
    await sb("/rest/v1/rpc/re_partner_checkout_session", { method: "POST", body: JSON.stringify({ p_listing: listingId, p_session: session.id }) });
    return json({ checkout_url: session.url }, 200, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo iniciar el pago";
    const safe = /CHECKOUT_PROCESSING/.test(message) ? "Stripe está confirmando el pago. Actualiza Mi cuenta en unos segundos" : /SUBSCRIPTION_EXISTS/.test(message) ? "Esta suscripción debe gestionarse desde el Portal Partner" : /PLAN_YA_ACTIVO/.test(message) ? "Este espacio ya tiene Partner activo" : /ANUNCIO_NO_PUBLICADO/.test(message) ? "El espacio debe estar aprobado" : "No se pudo iniciar el pago seguro";
    console.error("partner-checkout", message.slice(0, 300));
    return json({ error: safe }, /CHECKOUT_PROCESSING|SUBSCRIPTION_EXISTS|PLAN_YA_ACTIVO|ANUNCIO_NO_PUBLICADO/.test(message) ? 409 : 502, origin);
  }
});
