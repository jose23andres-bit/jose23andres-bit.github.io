// ROOMSEDITION® — Agente de descubrimiento de producto.
// Busca webs de negocios independientes y guarda solo candidatos internos.
// NO copia anuncios, fotos, datos personales ni publica fichas. La importación
// requiere una autorización registrada en re_catalog_sources/re_partner_leads.
//
// Secretos de la Edge Function:
//   CATALOG_AGENT_SECRET   texto largo que también usa la tarea programada
//   BRAVE_SEARCH_API_KEY   clave de Brave Search API
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los proporciona Supabase.

export {};

const SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const AGENT_SECRET = Deno.env.get("CATALOG_AGENT_SECRET") ?? "";
const SEARCH_KEY = Deno.env.get("BRAVE_SEARCH_API_KEY") ?? "";

const BLOCKED_DOMAINS = [
  "idealista.com", "fotocasa.es", "habitaclia.com", "pisos.com", "milanuncios.com",
  "airbnb.com", "booking.com", "vrbo.com", "tripadvisor.com", "bodas.net",
  "eventoplus.com", "venuu.com", "tagvenue.com", "peerspace.com",
  "facebook.com", "instagram.com", "linkedin.com", "youtube.com", "tiktok.com",
  "x.com", "twitter.com", "pinterest.com",
];

type SearchRow = { id: number; query: string; city: string };
type BraveResult = { title?: string; url?: string; description?: string };
type Run = { id: number };

function safeEqual(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function cleanText(value: unknown, max: number) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}
function redactContacts(value: unknown, max: number) {
  return cleanText(value, max * 2)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[dato omitido]")
    .replace(/(?:\+?\d[\s().-]*){8,15}/g, "[dato omitido]")
    .slice(0, max);
}

function candidateUrl(raw: unknown): URL | null {
  try {
    const url = new URL(String(raw ?? ""));
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || host === "localhost" || /^\d+(\.\d+){3}$/.test(host)) return null;
    if (BLOCKED_DOMAINS.some((d) => host === d || host.endsWith("." + d))) return null;
    url.hash = "";
    url.search = "";
    return url;
  } catch (_) {
    return null;
  }
}

async function sb(path: string, init: RequestInit = {}) {
  const response = await fetch(SB + path, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: "Bearer " + SERVICE_KEY,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    signal: init.signal ?? AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Supabase ${response.status}: ${(await response.text()).slice(0, 240)}`);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function startRun(): Promise<Run> {
  const rows = await sb("/rest/v1/re_catalog_runs?select=id", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ status: "running" }),
  });
  return rows[0];
}

async function finishRun(id: number, patch: Record<string, unknown>) {
  await sb(`/rest/v1/re_catalog_runs?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({ ...patch, finished_at: new Date().toISOString() }),
  });
}

async function searchWeb(query: SearchRow): Promise<BraveResult[]> {
  const q = `${query.query} ${query.city} España web oficial`;
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", q);
  url.searchParams.set("count", "10");
  url.searchParams.set("country", "es");
  url.searchParams.set("search_lang", "es");
  url.searchParams.set("safesearch", "moderate");
  const response = await fetch(url, {
    headers: { Accept: "application/json", "X-Subscription-Token": SEARCH_KEY },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Búsqueda ${response.status}`);
  const data = await response.json();
  return Array.isArray(data?.web?.results) ? data.web.results : [];
}

async function saveCandidates(search: SearchRow, results: BraveResult[]) {
  let skipped = 0;
  const rows = results.flatMap((result) => {
    const url = candidateUrl(result.url);
    const title = redactContacts(result.title, 220);
    if (!url || title.length < 2) {
      skipped++;
      return [];
    }
    return [{
      source_url: url.toString().slice(0, 1000),
      domain: url.hostname.toLowerCase().replace(/^www\./, "").slice(0, 253),
      title,
      summary: redactContacts(result.description, 1200) || null,
      city: cleanText(search.city, 60),
      source_query: cleanText(`${search.query} · ${search.city}`, 180),
      last_seen_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }];
  });
  if (rows.length) {
    await sb("/rest/v1/re_catalog_candidates?on_conflict=source_url", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    });
  }
  return { discovered: rows.length, skipped };
}

async function applyRetention() {
  const rejectedBefore = new Date(Date.now() - 30 * 864e5).toISOString();
  const unseenBefore = new Date(Date.now() - 180 * 864e5).toISOString();
  await sb(`/rest/v1/re_catalog_candidates?status=eq.rejected&updated_at=lt.${encodeURIComponent(rejectedBefore)}`, { method: "DELETE" });
  await sb(`/rest/v1/re_catalog_candidates?status=eq.new&last_seen_at=lt.${encodeURIComponent(unseenBefore)}`, { method: "DELETE" });
}

Deno.serve(async (req) => {
  if (req.method !== "POST" || !AGENT_SECRET || !safeEqual(req.headers.get("x-agent-secret") ?? "", AGENT_SECRET)) {
    return new Response(JSON.stringify({ error: "No autorizado" }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
  if (!SB || !SERVICE_KEY || !SEARCH_KEY) {
    return new Response(JSON.stringify({ error: "Agente no configurado" }), { status: 503, headers: { "Content-Type": "application/json" } });
  }

  let run: Run | null = null;
  let searches = 0, discovered = 0, skipped = 0;
  const errors: string[] = [];
  try {
    run = await startRun();
    await applyRetention();
    const rows: SearchRow[] = await sb("/rest/v1/re_catalog_searches?active=is.true&select=id,query,city&order=id&limit=20");
    for (let i = 0; i < rows.length; i += 4) {
      const batch = rows.slice(i, i + 4);
      const outcomes = await Promise.all(batch.map(async (row) => {
        try { return { row, outcome: await saveCandidates(row, await searchWeb(row)) }; }
        catch (error) { return { row, error }; }
      }));
      searches += batch.length;
      for (const item of outcomes) {
        if (item.outcome) { discovered += item.outcome.discovered; skipped += item.outcome.skipped; }
        else errors.push(`${item.row.city}: ${cleanText(item.error instanceof Error ? item.error.message : item.error, 160)}`);
      }
    }
    await finishRun(run.id, {
      status: errors.length ? (discovered ? "partial" : "failed") : "ok",
      searches, discovered, skipped,
      error_summary: errors.length ? errors.join(" | ").slice(0, 2000) : null,
    });
    return new Response(JSON.stringify({ ok: errors.length === 0, searches, discovered, skipped, errors }), {
      status: errors.length && !discovered ? 502 : 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = cleanText(error instanceof Error ? error.message : error, 500);
    if (run) await finishRun(run.id, { status: "failed", searches, discovered, skipped, error_summary: message }).catch(() => {});
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
});
