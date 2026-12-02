/* Intro de captación — motivacional, 5 actos, ~6 s. Se salta con toque, clic o teclado.
 * Se muestra una vez por sesión (sessionStorage). Respeta prefers-reduced-motion. */
(function () {
  const P = (window.P = window.P || {});
  const q = new URLSearchParams(location.search);
  const forced = q.get('intro') === '1';
  const skip = q.get('intro') === '0' || (!forced && (navigator.webdriver || sessionStorage.getItem('pp_intro_seen')));
  P.introDone = Promise.resolve();
  if (skip) return;
  sessionStorage.setItem('pp_intro_seen', '1');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 5 actos */
  const ACTS = [
    { id: 'a1', dur: 1300, html: `
      <div class="ia-rings"><s></s><s></s><s></s><s></s></div>
      <div class="ia-logo"><img src="icons/favicon.png" alt=""></div>
      <div class="ia-word" data-t="0">PEPPER</div>` },
    { id: 'a2', dur: 1200, html: `
      <div class="ia-bg2"></div>
      <div class="ia-counter"><b id="ia-num">0</b><span>negocios esperando tu llamada</span></div>` },
    { id: 'a3', dur: 1300, html: `
      <div class="ia-bg3"></div>
      <div class="ia-steps">
        <div class="ia-step" style="--d:0"><span class="ia-dot"></span>Llama · Presenta Pepper</div>
        <div class="ia-step" style="--d:1"><span class="ia-dot"></span>Envía el enlace de alta</div>
        <div class="ia-step" style="--d:2"><span class="ia-dot"></span>Clínica activa · Dinero directo</div>
      </div>` },
    { id: 'a4', dur: 1200, html: `
      <div class="ia-bg4"></div>
      <div class="ia-quote">
        <div class="ia-qt">Cada <em>NO</em> que aceptas es una clínica que pierde pacientes por no ofrecer financiación.</div>
      </div>` },
    { id: 'a5', dur: 999999, html: `
      <div class="ia-finalring r1"></div>
      <div class="ia-finalring r2"></div>
      <img class="ia-finalogo" src="icons/favicon.png" alt="Pepper">
      <div class="ia-title"><span>BASE DE CONTROL</span><strong>DE ALTAS</strong></div>
      <div class="ia-sub">José Andrés Gómez · Captación Nacional</div>
      <div class="ia-cta">Toca para empezar →</div>` },
  ];

  const el = document.createElement('div');
  el.id = 'intro'; el.className = reduce ? 'reduce' : '';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Intro – Base de control de altas Pepper');
  const scene = document.createElement('div'); scene.id = 'ia-scene'; el.appendChild(scene);
  const skipBtn = document.createElement('button'); skipBtn.className = 'i-skip'; skipBtn.type = 'button'; skipBtn.textContent = 'Saltar'; el.appendChild(skipBtn);
  const mount = () => document.body.appendChild(el);
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  let cur = 0, timer, resolve;
  P.introDone = new Promise((r) => (resolve = r));
  let gone = false;
  const close = () => { if (gone) return; gone = true; clearTimeout(timer); el.classList.add('out'); setTimeout(() => { el.remove(); resolve(); }, reduce ? 50 : 600); };

  function showAct(i) {
    if (i >= ACTS.length) { close(); return; }
    const a = ACTS[i];
    scene.innerHTML = `<div class="ia-act" id="${a.id}">${a.html}</div>`;
    scene.querySelector('.ia-act').getBoundingClientRect(); /* force reflow */
    scene.querySelector('.ia-act').classList.add('in');

    /* contador animado acto 2 */
    if (a.id === 'a2') {
      const numEl = document.getElementById('ia-num');
      const target = 6700, step = Math.ceil(target / 55);
      let n = 0;
      const tick = () => { n = Math.min(n + step + Math.round(n / 400), target); numEl.textContent = n.toLocaleString('es-ES'); if (n < target) requestAnimationFrame(tick); };
      tick();
    }

    clearTimeout(timer);
    if (!reduce && a.dur < 999999) timer = setTimeout(() => { const a2=scene.querySelector('.ia-act'); if(a2) a2.classList.add('out'); setTimeout(() => { if(i+1>=ACTS.length) close(); else showAct(i+1); }, 350); }, a.dur);
  }

  skipBtn.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  el.addEventListener('click', (e) => {
    if (e.target === skipBtn) return;
    if (cur >= ACTS.length - 1) { close(); return; }
    clearTimeout(timer);
    const a = scene.querySelector('.ia-act'); if (a) a.classList.add('out');
    setTimeout(() => { cur++; showAct(cur); }, 220);
  });
  document.addEventListener('keydown', function k(e) { if (['Escape', 'Enter', ' '].includes(e.key)) { close(); document.removeEventListener('keydown', k); } });

  setTimeout(() => showAct(0), 10);
})();
