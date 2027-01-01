import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('homepage sends complete room search and shows only live catalogue cards', () => {
  const html = read('nexo/index.html');
  assert.match(html, /name \? 3200 : 2800/);
  assert.match(html, /q\.set\('salida', out\)/);
  assert.match(html, /q\.set\('pax', p\)/);
  assert.match(html, /window\.RELive\.rooms\(\)/);
  assert.match(html, /Solo mostramos anuncios reales aprobados/);
  assert.doesNotMatch(html, /testimonio|reseña inventada/i);
  const live = read('nexo/re-live.js');
  assert.match(live, /featured_until=gt\./);
  assert.match(live, /limit=500&offset=/);
});

test('escapes vertical covers all Spain without invented inventory', () => {
  const home = read('nexo/index.html');
  const page = read('nexo/experiencias.html');
  assert.match(home, /data-mode="escapes"/);
  assert.match(home, /mode === 'escapes' \? 'experiencias\.html'/);
  assert.match(home, /sIn'\)\.type = escapes \? 'month' : 'date'/);
  assert.match(home, /q\.set\(escapes \? 'mes' : 'fecha', from\)/);
  assert.match(home, /sPax'\)\.max = escapes \? '30' : mode === 'events' \? '500' : '5000'/);
  assert.match(home, /Estancias que merecen el viaje|Descubrir España/);
  for (const territory of ['Andalucía', 'Aragón', 'Asturias', 'Illes Balears', 'Canarias', 'Cantabria', 'Castilla-La Mancha', 'Castilla y León', 'Cataluña', 'Comunitat Valenciana', 'Extremadura', 'Galicia', 'Comunidad de Madrid', 'Región de Murcia', 'Navarra', 'País Vasco', 'La Rioja', 'Ceuta', 'Melilla']) {
    assert.match(page, new RegExp(territory));
  }
  for (const collection of ['Burbujas, glamping y refugios', 'Campo y desconexión', 'Naturaleza activa', 'Bienestar y retiro', 'Sabores del territorio', 'Cultura viva y oficios', 'Noche y cielo']) {
    assert.match(page, new RegExp(collection));
  }
  assert.match(page, /Solo se publicarán propuestas autorizadas/);
  assert.match(page, /Primera selección en marcha/);
  assert.doesNotMatch(page, /ficha\.html\?id=|reseña|testimonio/i);
  const collaboration = read('nexo/colaboraciones.html');
  assert.match(collaboration, /data-vertical="escapadas"/);
  assert.match(collaboration, /vertical === 'escapadas' \? 'escapadas'/);
  assert.match(collaboration, /p_source: source/);
  assert.match(collaboration, /\[Escapadas\]/);
  const admin = read('nexo/admin/admin.js'), crm = read('nexo/crm/crm.js');
  assert.match(admin, /isEscapeLead = r => r\.source === 'escapadas' \|\|/);
  assert.match(crm, /p\.source === 'escapadas' \|\|/);
});

test('new navigation remains responsive after adding Escapadas', () => {
  const home = read('nexo/index.html'), events = read('nexo/eventos.html'), rooms = read('nexo/habitaciones.html'), page = read('nexo/experiencias.html'), account = read('nexo/re-account.js');
  assert.match(home, /@media\(max-width:1000px\)/);
  assert.match(home, /\.burger\{display:flex;width:44px;height:44px/);
  assert.match(events, /@media\(max-width:820px\)/);
  assert.match(events, /\.burger\{display:none;width:44px;height:44px/);
  assert.match(rooms, /@media\(max-width:820px\)/);
  assert.match(rooms, /\.burger\{display:none;width:44px;height:44px/);
  assert.match(page, /@media\(max-width:900px\)/);
  assert.match(page, /flex:0 0 44px/);
  assert.match(page, /\.field input:focus-visible/);
  assert.match(account, /max-height:min\(680px,calc\(100vh - 90px\)\)/);
});

test('event search switches to responsive columns before fields overlap', () => {
  const css = read('nexo/re-growth.css');
  assert.match(css, /@media\(max-width:1080px\)[\s\S]*?search\[data-mode="events"\]\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(css, /@media\(max-width:860px\)[\s\S]*?search\[data-mode="events"\]\{margin:0 18px;grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(css, /@media\(max-width:600px\)[\s\S]*?\.search \.sf\{min-height:66px/);
});

test('final entrypoint and event request journey are coherent', () => {
  const root = read('index.html'), events = read('nexo/eventos.html'), account = read('nexo/cuenta.html'), detail = read('nexo/ficha.html'), api = read('nexo/re-api.js'), radio = read('nexo/re-radio.js'), sw = read('nexo/sw.js');
  assert.match(root, /location\.replace\('\/nexo\/\?release=final-/);
  assert.match(events, />Buscar espacios</);
  assert.match(events, /Buscar → elegir → solicitar/);
  assert.match(events, /La solicitud se envía después, desde la ficha/);
  assert.match(events, />Ver y solicitar</);
  assert.match(events, /Math\.min\(500/);
  assert.match(read('nexo/publicar-espacio.html'), /max="500"/);
  assert.doesNotMatch(events, /<h2>Solicitud<\/h2>|>Solicitar disponibilidad<\/button>/);
  assert.match(account, /re_listings\(title,city,zone,kind\)/);
  assert.match(account, /event \? 'Evento' : 'Estancia'/);
  assert.match(account, /Confirmar evento/);
  assert.match(detail, /modalFocusables/);
  assert.match(detail, /!m\.contains\(document\.activeElement\)/);
  assert.match(detail, /autofocus/);
  assert.match(detail, /eventMax = Math\.min\(Number\(f\.pax\) \|\| 500, 500\)/);
  assert.match(detail, /if \(g > eventMax\)/);
  assert.match(detail, /guestInput\.valueAsNumber > eventMax/);
  assert.match(api, /e\.stopPropagation\(\)/);
  assert.match(api, /const cancel = \(\) => finish\(reject/);
  assert.match(radio, /@media\(max-width:760px\)\{\.re-radio\{display:none!important\}\}/);
  assert.match(sw, /roomsedition-shell-v5/);
  assert.match(sw, /barePage/);
});

test('background radio is opt-in and has no page-wide unlock listener', () => {
  const js = read('nexo/re-radio.js');
  assert.match(js, /localStorage\.getItem\(KEY\) === 'on'/);
  assert.doesNotMatch(js, /unlockOnce|pointerdown.*keydown.*touchstart/s);
  const start = js.slice(js.indexOf('function start()'));
  assert.doesNotMatch(start, /\bplay\(\)|\blive\(\)/);
});

test('catalog agent cannot publish listings or contact candidates', () => {
  const agent = read('supabase/functions/catalog-agent/index.ts');
  assert.match(agent, /BLOCKED_DOMAINS/);
  assert.match(agent, /idealista\.com/);
  assert.match(agent, /redactContacts/);
  assert.doesNotMatch(agent, /re_listings|resend|mailto:|wa\.me|sendMessage/i);
  assert.match(agent, /re_catalog_candidates/);
});

test('catalog and subscription tables are protected by RLS', () => {
  const sql = read('supabase/12_growth_engine.sql');
  for (const table of ['re_catalog_searches', 're_catalog_sources', 're_catalog_candidates', 're_catalog_runs', 're_event_partner_subscriptions']) {
    assert.match(sql, new RegExp(`alter table ${table} enable row level security`));
  }
  assert.match(sql, /auth\.role\(\) <> 'service_role'/);
  assert.match(sql, /commercial_ready/);
  assert.match(sql, /authorization_evidence/);
  assert.match(sql, /re_partner_payment_events/);
  assert.match(sql, /provider_event_created_at/);
  assert.match(sql, /drop function if exists re_admin_event_partner_set/);
  assert.doesNotMatch(sql, /create or replace function re_admin_event_partner_set/);
});

test('Stripe checkout is owner-bound and webhook updates are idempotent', () => {
  const checkout = read('supabase/functions/partner-checkout/index.ts');
  const webhook = read('supabase/functions/partner-webhook/index.ts');
  assert.match(checkout, /listing\.owner_id !== user\.id/);
  assert.match(checkout, /listing\.kind !== "event" \|\| listing\.status !== "approved"/);
  assert.match(checkout, /subscription_data\[metadata\]\[listing_id\]/);
  assert.match(checkout, /commercial_ready/);
  assert.match(webhook, /signatureValid/);
  assert.match(checkout, /recurring\?\.interval !== "month"/);
  assert.match(webhook, /items\?\.data\?\.\[0\]\?\.current_period_end/);
  assert.match(webhook, /p_event_created_at/);
  assert.match(webhook, /re_partner_provider_sync/);
  assert.match(webhook, /checkout\.session\.completed/);
});

test('scheduled agent uses a custom secret without exposing service credentials', () => {
  const workflow = read('.github/workflows/roomsedition-catalog-agent.yml');
  const config = read('supabase/config.toml');
  assert.match(workflow, /x-agent-secret/);
  assert.match(workflow, /concurrency:/);
  assert.doesNotMatch(workflow, /SERVICE_ROLE|BRAVE_SEARCH_API_KEY/);
  assert.match(config, /\[functions\.catalog-agent\][\s\S]*verify_jwt = false/);
  assert.match(config, /\[functions\.partner-checkout\][\s\S]*verify_jwt = true/);
  assert.match(config, /\[functions\.partner-webhook\][\s\S]*verify_jwt = false/);
});

test('public Partner page cannot expose a generic checkout URL', () => {
  const html = read('nexo/partner-eventos.html');
  assert.doesNotMatch(html, /event_partner_payment_link|checkout_url/);
  assert.match(html, /publicar-espacio\.html/);
  assert.match(html, /partner_available/);
});
