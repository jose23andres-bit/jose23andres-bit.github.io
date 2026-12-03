/* Intro de captación — 5 actos.
 * Aparece SOLO UNA VEZ (localStorage permanente). Se quita sola. Toque avanza. */
(function () {
  const P = (window.P = window.P || {});

  /* ── Guardia: una sola vez, persiste entre sesiones (localStorage) ── */
  const q = new URLSearchParams(location.search);
  const SEEN_KEY = 'pp_intro_v1';
  /* ?intro=0 → nunca mostrar; ?intro=1 → forzar; sin parámetro → mostrar solo si no se vio */
  const SEEN = localStorage.getItem(SEEN_KEY) || sessionStorage.getItem(SEEN_KEY);
  if (q.get('intro') === '0' || (!q.get('intro') && SEEN)) {
    P.introDone = Promise.resolve(); return;
  }
  /* Guardamos ANTES de mostrar para que un reload inmediato ya no la vea */
  if (!q.get('intro')) { localStorage.setItem(SEEN_KEY,'1'); sessionStorage.setItem(SEEN_KEY,'1'); }

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── SVGs por sector ── */
  const SVG = {
    Dental:     `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 7C17 7 11 12 11 19c0 4 1.5 7.5 3 11l2 8c.6 2.2 1.8 3 3.2 3h9.6c1.4 0 2.6-.8 3.2-3l2-8c1.5-3.5 3-7 3-11 0-7-6-12-13-12z"/><path d="M18 13c1.8-1.5 3.8-2 6-2s4.2.5 6 2"/><line x1="24" y1="17" x2="24" y2="30"/></svg>`,
    Audiología: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M17 14a10 10 0 0 1 20 0c0 7.5-6.5 11-6.5 16.5a4.5 4.5 0 0 1-9 0"/><circle cx="19.5" cy="39" r="2.5"/><path d="M18 26a6 6 0 0 1 6-6"/></svg>`,
    Óptica:     `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="14" cy="24" r="8"/><circle cx="34" cy="24" r="8"/><line x1="22" y1="24" x2="26" y2="24"/><path d="M6 24c2-8 6-12 8-12M42 24c-2-8-6-12-8-12"/></svg>`,
    Estética:   `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M24 7l3.5 10H38l-8.5 6.5 3.5 10.5L24 28l-9 6 3.5-10.5L10 17h10.5z"/><line x1="24" y1="7" x2="24" y2="13"/><line x1="38" y1="24" x2="32" y2="24"/><line x1="24" y1="41" x2="24" y2="35"/><line x1="10" y1="24" x2="16" y2="24"/></svg>`,
  };
  const SECTORS = [
    { key: 'Dental',     n: 824, color: '#4FC3F7' },
    { key: 'Óptica',     n: 75,  color: '#A5D6A7' },
    { key: 'Audiología', n: 28,  color: '#FFD54F' },
    { key: 'Estética',   n: 72,  color: '#F48FB1' },
  ];

  /* ── 5 actos con duraciones en ms ── */
  const ACTS = [
    { id:'a1', dur: 2400, html:`
      <div class="ia-rings"><s></s><s></s><s></s><s></s></div>
      <div class="ia-logo"><img src="icons/favicon.png" width="100" height="100" alt="Pepper"></div>
      <div class="ia-word">PEPPER</div>` },

    { id:'a2', dur: 3200, html:`
      <div class="ia-bg2"></div>
      <div class="ia-counter"><b id="ia-num">0</b><span>negocios esperan tu llamada</span></div>` },

    { id:'a3', dur: 4000, html:`
      <div class="ia-bg3"></div>
      <p class="ia-sec-title">Los sectores que vas a activar</p>
      <div class="ia-sectors">${SECTORS.map((s,i)=>`
        <div class="ia-sec" style="--d:${i};--sc:${s.color}">
          <span class="ia-sec-icon" style="color:${s.color}">${SVG[s.key]||''}</span>
          <span class="ia-sec-name">${s.key}</span>
          <span class="ia-sec-n" style="color:${s.color}">${s.n.toLocaleString('es-ES')} negocios</span>
        </div>`).join('')}
      </div>` },

    { id:'a4', dur: 3000, html:`
      <div class="ia-bg4"></div>
      <div class="ia-steps">
        <div class="ia-step" style="--d:0"><span class="ia-dot"></span>Llama · Presenta Pepper</div>
        <div class="ia-step" style="--d:1"><span class="ia-dot"></span>Envía el enlace de alta</div>
        <div class="ia-step" style="--d:2"><span class="ia-dot"></span>Clínica activa · Cobro directo</div>
      </div>` },

    { id:'a5', dur: 3200, html:`
      <div class="ia-finalring r1"></div><div class="ia-finalring r2"></div>
      <img class="ia-finalogo" src="icons/favicon.png" width="92" height="92" alt="Pepper">
      <div class="ia-title"><span>BASE DE CONTROL</span><strong>DE ALTAS</strong></div>
      <div class="ia-sub">José Andrés Gómez · Captación Nacional</div>
      <div class="ia-cta">Toca para empezar →</div>` },
  ];

  /* ── DOM ── */
  const el = document.createElement('div');
  el.id = 'intro'; if (reduce) el.className = 'reduce';
  el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true');
  el.innerHTML = `<div id="ia-scene"></div>
    <div class="ia-dots">${ACTS.map((_,i)=>`<span></span>`).join('')}</div>
    <button class="ia-skip" id="ia-skip" type="button">Saltar</button>`;

  const mount = () => document.body.appendChild(el);
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  const scene   = el.querySelector('#ia-scene');
  const skipBtn = el.querySelector('#ia-skip');
  const dotEls  = [...el.querySelectorAll('.ia-dots span')];

  let cur = 0, timer, gone = false;
  let resolveDone;
  P.introDone = new Promise(r => (resolveDone = r));

  /* Cierre con animación */
  const close = () => {
    if (gone) return; gone = true;
    clearTimeout(timer);
    el.classList.add('out');
    setTimeout(() => { el.remove(); resolveDone(); }, reduce ? 20 : 560);
  };

  /* Avanza al siguiente acto */
  const advance = () => {
    clearTimeout(timer);
    const act = scene.querySelector('.ia-act');
    if (act) act.classList.add('out');
    const delay = reduce ? 10 : 300;
    setTimeout(() => { cur++; cur >= ACTS.length ? close() : showAct(cur); }, delay);
  };

  function showAct(i) {
    cur = i;
    const a = ACTS[i];
    scene.innerHTML = `<div class="ia-act" id="${a.id}">${a.html}</div>`;
    void scene.firstElementChild.offsetHeight; /* force reflow */
    scene.firstElementChild.classList.add('in');

    /* dots */
    dotEls.forEach((d, idx) => { d.classList.toggle('on', idx === i); });
    skipBtn.textContent = i === ACTS.length - 1 ? 'Entrar' : 'Saltar';

    /* contador animado acto 2 */
    if (a.id === 'a2') {
      const numEl = document.getElementById('ia-num');
      const target = 6734; let n = 0;
      const tick = () => {
        const prog = n / target;
        const step = prog < .25 ? 4 : prog < .7 ? 55 : prog < .96 ? 95 : 8;
        n = Math.min(n + step, target);
        numEl.textContent = Math.round(n).toLocaleString('es-ES');
        if (n < target) requestAnimationFrame(tick);
        else numEl.textContent = target.toLocaleString('es-ES');
      };
      requestAnimationFrame(tick);
    }

    /* auto-avance */
    if (!reduce) timer = setTimeout(advance, a.dur);
  }

  /* Eventos */
  skipBtn.addEventListener('click', e => { e.stopPropagation(); close(); });
  el.addEventListener('click', e => { if (e.target === skipBtn) return; advance(); });
  document.addEventListener('keydown', function k(e) {
    if (['Escape','Enter',' '].includes(e.key)) { close(); document.removeEventListener('keydown', k); }
  });

  /* Inicio */
  setTimeout(() => showAct(0), 10);
})();
