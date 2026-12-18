/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Música de fondo
   · Chill-out lounge sin anuncios ni locutores (ambiente de hotel boutique).
     Emisora principal: SomaFM Groove Salad (con un segundo servidor de reserva).
     Si las dos fallan: Radio Swiss Jazz (SRG SSR, pública y sin publicidad).
   · Empieza sola. Los navegadores no dejan sonar audio hasta que el visitante
     toca la página, así que si lo bloquean arranca con el primer toque, clic o tecla.
   · El botón no muestra texto: barras doradas en movimiento cuando suena, altavoz
     tachado en pausa. Permite pararla (obligatorio para cualquier audio automático)
     y se respeta la elección del visitante en su navegador.
   · Entra con un fundido suave y se pausa al cambiar de pestaña.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__reRadio) return; window.__reRadio = true;
  const STREAMS = [
    'https://ice1.somafm.com/groovesalad-128-mp3',
    'https://ice2.somafm.com/groovesalad-128-mp3',
    'https://stream.srg-ssr.ch/m/rsj/mp3_128',
  ];
  const KEY = 're-radio', VOL = 0.28;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wantOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  const setPref = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} };

  let i = 0, playing = false, fadeT = null, hiddenPause = false;
  const audio = new Audio();
  audio.preload = 'none'; audio.volume = 0; audio.src = STREAMS[0];
  audio.addEventListener('error', () => {
    if (i < STREAMS.length - 1) { audio.src = STREAMS[++i]; if (wantOn()) play(); }
    else { playing = false; paint(); }
  });
  audio.addEventListener('playing', () => { playing = true; paint(); fade(VOL, 2200); });
  audio.addEventListener('pause', () => { playing = false; paint(); });

  function fade(to, ms, done) {
    clearInterval(fadeT);
    const from = audio.volume, steps = Math.max(1, Math.round(ms / 50)); let n = 0;
    fadeT = setInterval(() => {
      n++; audio.volume = Math.min(1, Math.max(0, from + (to - from) * (n / steps)));
      if (n >= steps) { clearInterval(fadeT); if (done) done(); }
    }, 50);
  }

  /* ── Botón (sin texto) ── */
  const css = document.createElement('style');
  css.textContent = `
.re-radio{position:fixed;left:16px;bottom:16px;z-index:90;display:grid;place-items:center;width:46px;height:46px;padding:0;border:1px solid rgba(201,163,90,.55);border-radius:50%;background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 6px 18px rgba(22,19,15,.16);cursor:pointer;transition:transform .2s,box-shadow .2s}
.re-radio:hover{transform:translateY(-1px);box-shadow:0 10px 24px rgba(22,19,15,.2)}
.re-radio:focus-visible{outline:2px solid #C9A35A;outline-offset:3px}
.re-radio .eq{display:flex;align-items:flex-end;gap:3px;height:16px}
.re-radio .eq i{display:block;width:3px;height:100%;border-radius:2px;background:linear-gradient(180deg,#E3C381,#B48C45);transform-origin:bottom;animation:reEq 1.1s ease-in-out infinite}
.re-radio .eq i:nth-child(2){animation-duration:.85s;animation-delay:-.3s}
.re-radio .eq i:nth-child(3){animation-duration:1.3s;animation-delay:-.6s}
.re-radio .eq i:nth-child(4){animation-duration:.95s;animation-delay:-.15s}
.re-radio svg{width:19px;height:19px;fill:none;stroke:#A9843F;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
@keyframes reEq{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
@media(prefers-reduced-motion:reduce){.re-radio .eq i{animation:none}.re-radio .eq i:nth-child(1){transform:scaleY(.5)}.re-radio .eq i:nth-child(3){transform:scaleY(.7)}.re-radio,.re-radio:hover{transition:none;transform:none}}
@media print{.re-radio{display:none}}`;
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 're-radio';
  const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  const OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';
  function paint() {
    btn.innerHTML = playing ? EQ : OFF;
    btn.setAttribute('aria-label', playing ? 'Silenciar la música' : 'Poner la música');
    btn.setAttribute('aria-pressed', String(playing));
  }
  function place() {   // por encima de la barra fija de reservar en la ficha (móvil)
    const bar = document.querySelector('.mbar');
    const h = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0;
    btn.style.bottom = (16 + h) + 'px';
  }

  function play() { return audio.play().then(() => true, () => false); }
  function live() { audio.src = STREAMS[i]; return play(); }   // una radio en directo se retoma desde el directo
  function unlockOnce() {
    const go = e => {
      if (e && e.target && e.target.closest && e.target.closest('.re-radio')) return;   // ese toque lo gestiona el botón
      off(); if (wantOn() && !playing) play();
    };
    const evs = ['pointerdown', 'keydown', 'touchstart'];
    const off = () => evs.forEach(n => document.removeEventListener(n, go, true));
    evs.forEach(n => document.addEventListener(n, go, { capture: true, passive: true }));
  }

  btn.addEventListener('click', () => {
    if (playing) { setPref(false); fade(0, reduced ? 0 : 400, () => audio.pause()); }
    else { setPref(true); audio.volume = 0; live(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) { hiddenPause = true; audio.pause(); }
    else if (!document.hidden && hiddenPause) { hiddenPause = false; if (wantOn()) { audio.volume = 0; live(); } }
  });

  function start() {
    paint(); document.body.appendChild(btn); place();
    addEventListener('resize', place);
    // La ficha se pinta después de consultar Supabase: recoloca el botón cuando aparezca su barra móvil.
    new MutationObserver(place).observe(document.body, { childList: true, subtree: true });
    if (wantOn()) play().then(ok => { if (!ok) unlockOnce(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
