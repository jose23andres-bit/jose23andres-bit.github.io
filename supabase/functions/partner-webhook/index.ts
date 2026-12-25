// ROOMSEDITION® — Webhook de Stripe para activar, renovar, pausar o cancelar Partner.
// Debe desplegarse con verify_jwt=false. La autenticación real es Stripe-Signature.

export {};

const SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const encoder = new TextEncoder();

type StripeObject = Record<string, unknown>;
type StripeEvent = { id?: string; type?: string; created?: number; data?: { object?: StripeObject } };

function safeEqual(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

async function signatureValid(raw: string, header: string) {
  const parts = header.split(",").map((x) => x.trim().split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1] ?? "";
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!/^\d+$/.test(timestamp) || !signatures.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", encoder.encode(WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(timestamp + "." + raw)));
  const expected = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return signatures.some((value) => safeEqual(expected, value.toLowerCase()));
}

async function sbRpc(name: string, body: Record<string, unknown>) {
  const response = await fetch(`${SB}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${text.slice(0, 240)}`);
  return text ? JSON.parse(text) : null;
}

async function stripeGet(path: string) {
  const response = await fetch("https://api.stripe.com/v1" + path, {
    headers: { Authorization: "Bearer " + STRIPE_KEY },
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Stripe ${response.status}: ${String(data?.error?.message ?? "error").slice(0, 180)}`);
  return data as StripeObject;
}

function idOf(value: unknown) {
  if (typeof value === "string") return value;
  return value && typeof value === "object" && "id" in value ? String((value as { id: unknown }).id ?? "") : "";
}
function metadataOf(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) if (typeof item === "string") out[key] = item;
  return out;
}
function periodEnd(subscription: StripeObject) {
  const items = subscription.items as { data?: Array<{ current_period_end?: number }> } | undefined;
  const seconds = Number(items?.data?.[0]?.current_period_end ?? subscription.current_period_end ?? 0);
  return seconds > 0 ? new Date(seconds * 1000).toISOString() : null;
}
function priceOf(subscription: StripeObject) {
  const items = subscription.items as { data?: Array<{ price?: { unit_amount?: number } }> } | undefined;
  return Number(items?.data?.[0]?.price?.unit_amount ?? 0) || 2900;
}
function stateOf(subscription: StripeObject) {
  const status = String(subscription.status ?? "");
  if (status === "active" || status === "trialing") return "active";
  if (status === "canceled" || status === "incomplete_expired") return "cancelled";
  if (status === "incomplete") return "pending_payment";
  return "paused";
}

Deno.serve(async (req) => {
  if (req.method !== "POST" || !SB || !SERVICE_KEY || !STRIPE_KEY || !WEBHOOK_SECRET) return new Response("No autorizado", { status: 401 });
  const raw = await req.text();
  if (!(await signatureValid(raw, req.headers.get("stripe-signature") ?? ""))) return new Response("Firma no válida", { status: 400 });

  try {
    const event = JSON.parse(raw) as StripeEvent;
    if (!event.id || !event.type || !event.data?.object) return new Response("Ignorado");
    const handled = new Set([
      "checkout.session.completed", "customer.subscription.created", "customer.subscription.updated",
      "customer.subscription.deleted", "invoice.paid", "invoice.payment_failed",
    ]);
    if (!handled.has(event.type)) return new Response("Ignorado");

    const object = event.data.object;
    const subscriptionIdFromEvent = event.type.startsWith("customer.subscription.")
      ? idOf(object.id)
      : idOf(object.subscription ?? (object.parent as { subscription_details?: { subscription?: unknown } } | undefined)?.subscription_details?.subscription);
    if (!subscriptionIdFromEvent) return new Response("Sin suscripción", { status: 200 });
    let subscription: StripeObject;
    try { subscription = await stripeGet(`/subscriptions/${encodeURIComponent(subscriptionIdFromEvent)}`); }
    catch (error) {
      if (event.type === "customer.subscription.deleted") subscription = object;
      else throw error;
    }

    const metadata = metadataOf(subscription.metadata);
    const sessionMetadata = metadataOf(object.metadata);
    const listingId = metadata.listing_id || sessionMetadata.listing_id;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(listingId ?? "")) return new Response("Sin anuncio", { status: 200 });
    const subscriptionId = idOf(subscription.id);
    const customerId = idOf(subscription.customer);
    await sbRpc("re_partner_provider_sync", {
      p_event_id: event.id,
      p_event_type: event.type,
      p_event_created_at: event.created ? new Date(event.created * 1000).toISOString() : new Date().toISOString(),
      p_listing: listingId,
      p_status: stateOf(subscription),
      p_price_cents: priceOf(subscription),
      p_subscription: subscriptionId || null,
      p_customer: customerId || null,
      p_period_end: periodEnd(subscription),
    });
    return new Response("Procesado", { status: 200 });
  } catch (error) {
    console.error("partner-webhook", String(error instanceof Error ? error.message : error).slice(0, 400));
    return new Response("Error temporal", { status: 500 });
  }
});
