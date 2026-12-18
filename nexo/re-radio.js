/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Radio Afro House de fondo
   · Empieza sola. Los navegadores no dejan sonar audio hasta que el visitante
     toca la página, así que si el navegador lo bloquea, arranca con el primer
     toque, clic o tecla, sin que haya que pulsar nada concreto.
   · Botón discreto para silenciarla (obligatorio en accesibilidad: todo audio
     automático debe poder pararse). Si alguien la para, se respeta en su navegador.
   · Emisora principal: Technolovers AFRO HOUSE. United Music Afro House y
     Pressure Radio actúan como reserva si la emisión principal falla.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__reRadio) return; window.__reRadio = true;
  const STREAMS = [
    'https://stream.technolovers.fm/afro-house?ref=roomsedition',
    'https://icy.unitedradio.it/um063.mp3',
    'https://stream.pressureradio.com/live',
  ];
  const KEY = 're-radio', VOL = 0.3;
  const wantOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
  const setPref = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} };

  let i = 0, playing = false;
  const audio = new Audio();
  audio.preload = 'none'; audio.volume = VOL; audio.src = STREAMS[0];
  audio.addEventListener('error', () => { if (i < STREAMS.length - 1) { audio.src = STREAMS[++i]; if (wantOn()) play(); } else { playing = false; paint(); } });
  audio.addEventListener('playing', () => { playing = true; paint(); });
  audio.addEventListener('pause', () => { playing = false; paint(); });

  /* Botón */
  const css = document.createElement('style');
  css.textContent = '.re-radio{position:fixed;left:16px;bottom:16px;z-index:90;display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px 0 12px;border:1px solid #E9E1D4;border-radius:999px;background:rgba(255,255,255,.94);color:#16130F;font:600 12.5px/1 Inter,system-ui,sans-serif;box-shadow:0 4px 14px rgba(22,19,15,.12);cursor:pointer}'
    + '.re-radio svg{width:16px;height:16px;fill:none;stroke:#A9843F;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    + '.re-radio:focus-visible{outline:2px solid #C9A35A;outline-offset:2px}'
    + '@media(max-width:560px){.re-radio span{display:none}.re-radio{padding:0 11px}}';
  document.head.appendChild(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 're-radio';
  const ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';
  function paint() {
    btn.innerHTML = (playing ? ON : OFF) + '<span>' + (playing ? 'Afro House' : 'Música en pausa') + '</span>';
    btn.setAttribute('aria-label', playing ? 'Silenciar la radio Afro House' : 'Poner la radio Afro House');
    btn.title = playing ? 'Technolovers AFRO HOUSE · pulsa para silenciar' : 'Pulsa para poner Afro House';
  }
  function place() {   // por encima de la barra fija de reservar en la ficha (móvil)
    const bar = document.querySelector('.mbar');
    const h = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0;
    btn.style.bottom = (16 + h) + 'px';
  }

  function play() { return audio.play().then(() => true, () => false); }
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
    if (playing) { audio.pause(); setPref(false); }
    else { setPref(true); play(); }
  });

  function start() {
    paint(); document.body.appendChild(btn); place();
    addEventListener('resize', place);
    // La ficha se pinta después de consultar Supabase: recoloca el botón cuando aparezca su barra móvil.
    const observer = new MutationObserver(place); observer.observe(document.body, { childList: true, subtree: true });
    if (wantOn()) play().then(ok => { if (!ok) unlockOnce(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
