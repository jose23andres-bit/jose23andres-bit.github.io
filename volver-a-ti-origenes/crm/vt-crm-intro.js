/* VOLVER A TI · ORÍGENES — CRM · intro de bienvenida personal para cada persona del equipo.
   Dayana (CEO · España y Venezuela): las dos tierras a la vez, sus flores y el corazón de la marca.
   José Andrés (España) y Carlos (Venezuela): su país. Resto del equipo: las dos tierras.
   Fotos reales con licencia libre de Wikimedia Commons (vt-photos.js), con su autoría. Si no cargan, se ven
   fondos con los colores de cada bandera. Sin música. Una vez por sesión; ?intro=1 la fuerza.
   Respeta prefers-reduced-motion (versión breve y quieta). */
(function () {
  'use strict';
  const VT = window.VT, D = VT.Data, esc = VT.esc;
  const P = () => window.VTPhotos;
  const RM = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Lugares extra solo para la intro (fotos de flores y aves: se aceptan en vertical)
  function extraPlaces() {
    const ph = P(); if (!ph || ph.PL.vt_orquidea) return;
    ph.PL.vt_orquidea = { n: 'Orquídea · flor nacional de Venezuela', c: 'PR', cats: ['Cattleya mossiae'], q: ['Cattleya mossiae flower'], k: ['cattleya', 'mossiae'] };
    ph.PL.vt_clavel = { n: 'Clavel · la flor de España', c: 'PR', cats: ['Dianthus caryophyllus', 'Red carnations'], q: ['Dianthus caryophyllus red flower', 'red carnation flower'], k: ['dianthus', 'carnation', 'clavel'] };
    ph.PL.vt_turpial = { n: 'Turpial · ave nacional de Venezuela', c: 'PR', cats: ['Icterus icterus'], q: ['Icterus icterus Venezuelan troupial'], k: ['icterus', 'troupial', 'turpial'] };
  }

  const first = id => { const m = ((window.VT_CONFIG || {}).ORDER_PHONES || []).find(x => x.id === id); return m ? (m.short || m.name) : ''; };
  const CFG = {
    dayana: { hello: 'Bienvenida', role: 'CEO · Embajadora en España y Venezuela', line: 'Dos países, un mismo corazón.', mode: 'both',
      es: ['alhambra', 'sagrada', 'sevilla', 'madrid'], ve: ['angel', 'roraima', 'merida', 'caracas'], flowers: ['vt_clavel', 'vt_orquidea'], extra: 'vt_turpial', len: 12600 },
    jose: { hello: 'Bienvenido', role: 'Embajador en España', line: 'Desde España, cerca de quienes más quieres.', mode: 'es',
      es: ['madrid', 'alhambra', 'sagrada', 'sevilla', 'teide', 'retiro'], len: 10800 },
    miguel: { hello: 'Bienvenido', role: 'Embajador en Venezuela', line: 'Desde Venezuela, acercando a quienes se quieren.', mode: 've',
      ve: ['angel', 'roraima', 'merida', 'morrocoy', 'caracas', 'medanos'], extra: 'vt_turpial', len: 10800 }
  };
  const GENERIC = { hello: 'Te damos la bienvenida', role: 'Equipo de Volver a Ti · Orígenes', line: 'España y Venezuela, más cerca cada día.', mode: 'both',
    es: ['madrid', 'alhambra', 'sevilla'], ve: ['angel', 'roraima', 'caracas'], len: 9000 };

  // Las 8 estrellas en la misma posición que el logo de la web
  const STARS = [[99.1, 111.5], [105, 102.3], [114, 95.5], [125.1, 91.9], [136.9, 91.9], [148, 95.5], [157, 102.3], [162.9, 111.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3"/>`).join('');
  const HEART = 'M100 170 C20 112 0 62 38 30 C66 7 95 24 100 50 C105 24 134 7 162 30 C200 62 180 112 100 170 Z';
  const heartSvg = () => `<svg class="vti-heart" viewBox="0 0 200 190" aria-hidden="true"><defs><clipPath id="vtiH"><path d="${HEART}"/></clipPath><linearGradient id="vtiG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E08A"/><stop offset=".5" stop-color="#D4AF37"/><stop offset="1" stop-color="#9C7A18"/></linearGradient></defs>
    <g clip-path="url(#vtiH)"><rect width="100" height="190" fill="#C8102E"/><rect y="62" width="100" height="62" fill="#F4C300"/><rect x="100" width="110" height="76" fill="#F4C300"/><rect x="100" y="76" width="110" height="40" fill="#1A3FA8"/><rect x="100" y="116" width="110" height="74" fill="#C8102E"/>
    <g fill="#fff">${STARS}</g></g><path d="M100 50 V168" stroke="url(#vtiG)" stroke-width="2.4"/><path class="vti-hl" d="${HEART}" fill="none" stroke="url(#vtiG)" stroke-width="4.5"/></svg>`;

  const CSS = `
.vti{position:fixed;inset:0;z-index:2000;background:#050d1c;color:#F5F1E8;overflow:hidden;font-family:Montserrat,system-ui,sans-serif;opacity:1;transition:opacity .9s ease,transform .9s ease}
.vti.out{opacity:0;transform:scale(1.04);pointer-events:none}
.vti canvas.vti-dust{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none}
.vti-top{position:absolute;left:0;right:0;top:9vh;text-align:center;z-index:8;opacity:0;transition:opacity 1s}
.vti.s1 .vti-top{opacity:1}
.vti-top small{display:block;font-size:11px;letter-spacing:.42em;text-transform:uppercase;color:#D4AF37}
.vti-top i{display:block;height:1px;width:0;margin:12px auto 0;background:linear-gradient(90deg,transparent,#D4AF37,transparent);transition:width 1.6s cubic-bezier(.2,.7,.2,1)}
.vti.s1 .vti-top i{width:min(360px,60vw)}
.vti-stage{position:absolute;inset:0;display:flex;z-index:2;opacity:0;transition:opacity 1.1s,filter 1.4s,transform 1.6s}
.vti.s2 .vti-stage{opacity:1}
.vti.s3 .vti-stage{filter:blur(6px) brightness(.45);transform:scale(1.05)}
.vti-side{position:relative;flex:1;overflow:hidden}
.vti-side+.vti-side{border-left:1.5px solid #D4AF37;box-shadow:-12px 0 40px rgba(212,175,55,.25)}
.vti-side .rib{position:absolute;left:0;right:0;top:0;height:6px;z-index:3;display:flex;flex-direction:column}
.vti-side .rib b{flex:1}
.vti-ph{position:absolute;inset:0;opacity:0;transition:opacity 1.2s ease}
.vti-ph.on{opacity:1}
.vti-ph .bg{position:absolute;inset:0}
.vti-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .9s;transform:scale(1.02)}
.vti-ph img.ok{opacity:1}
.vti-ph.on img{animation:vtiKB 6.5s ease-out forwards}
@keyframes vtiKB{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.16) translate(var(--dx,1.5%),var(--dy,-1.5%))}}
.vti-ph:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,13,28,.55) 0%,rgba(5,13,28,0) 30%,rgba(5,13,28,0) 55%,rgba(5,13,28,.85) 100%)}
.vti-cap{position:absolute;left:28px;right:28px;bottom:30px;z-index:2;transform:translateY(10px);opacity:0;transition:opacity .9s .3s,transform .9s .3s}
.vti-ph.on .vti-cap{opacity:1;transform:none}
.vti-cap span{display:block;font-size:10.5px;letter-spacing:.3em;text-transform:uppercase;color:#D4AF37}
.vti-cap b{display:block;font:600 clamp(20px,2.6vw,30px)/1.15 "Playfair Display",Georgia,serif;color:#fff;margin-top:4px}
.vti-cap a{display:block;font-size:10px;color:rgba(245,241,232,.6);margin-top:6px;text-decoration:none;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.vti-core{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 20px;pointer-events:none}
.vti-heart{width:min(190px,38vw);height:auto;opacity:0;transform:scale(.6);filter:drop-shadow(0 0 0 rgba(212,175,55,0));transition:opacity 1s,transform 1.4s cubic-bezier(.2,.9,.25,1.2),filter 1.6s}
.vti.s3 .vti-heart{opacity:1;transform:scale(1);filter:drop-shadow(0 0 38px rgba(212,175,55,.55))}
.vti.s3 .vti-heart{animation:vtiBeat 1.6s 1.3s ease-in-out 2}
@keyframes vtiBeat{0%,100%{transform:scale(1)}18%{transform:scale(1.07)}32%{transform:scale(.99)}46%{transform:scale(1.05)}}
.vti-hl{stroke-dasharray:640;stroke-dashoffset:640}
.vti.s3 .vti-hl{transition:stroke-dashoffset 2.2s .2s ease;stroke-dashoffset:0}
.vti-hi{margin-top:26px;font-size:12px;letter-spacing:.38em;text-transform:uppercase;color:#D4AF37;opacity:0;transition:opacity .9s .2s}
.vti.s4 .vti-hi{opacity:1}
.vti-name{margin-top:10px;font:600 clamp(34px,6.4vw,76px)/1.05 "Playfair Display",Georgia,serif;letter-spacing:.01em}
.vti-name span{display:inline-block;opacity:0;transform:translateY(22px);filter:blur(6px);transition:opacity .7s,transform .9s cubic-bezier(.2,.8,.2,1),filter .9s}
.vti.s4 .vti-name span{opacity:1;transform:none;filter:none}
.vti-name em{font-style:normal;background:linear-gradient(100deg,#B8921F 0%,#F7E08A 30%,#D4AF37 50%,#FFF3C4 62%,#B8921F 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent}
.vti.s4 .vti-name em{animation:vtiShine 3.2s 1s ease-in-out infinite}
@keyframes vtiShine{from{background-position:100% 0}to{background-position:-60% 0}}
.vti-role{margin-top:14px;font-size:clamp(12px,1.4vw,15px);font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#F5F1E8;opacity:0;transition:opacity 1s 1.1s}
.vti-role svg{width:22px;height:15px;vertical-align:-2px;margin:0 6px;border-radius:2px}
.vti-line{margin-top:12px;font:italic 500 clamp(17px,2.2vw,24px) "Playfair Display",Georgia,serif;color:#EAD9A2;opacity:0;transition:opacity 1.2s 1.8s}
.vti.s4 .vti-role,.vti.s4 .vti-line{opacity:1}
.vti-fl{position:absolute;inset:0;z-index:3;display:flex;opacity:0;transition:opacity 1.8s}
.vti.s3 .vti-fl{opacity:.62}
.vti-fl div{flex:1;background-size:cover;background-position:center;filter:blur(2px) saturate(1.2);transform:scale(1.04);transition:transform 6s ease-out}
.vti.s3 .vti-fl div{transform:scale(1.12)}
.vti-fl:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 52%,rgba(5,13,28,.25) 0%,rgba(5,13,28,.72) 62%,rgba(5,13,28,.9) 100%)}
.vti.s3 .vti-cap{opacity:0}
.vti-skip{position:absolute;right:22px;bottom:22px;z-index:9;height:38px;padding:0 16px;border-radius:999px;border:1px solid rgba(245,241,232,.28);background:rgba(5,13,28,.35);color:#F5F1E8;font:600 12px Montserrat,sans-serif;letter-spacing:.08em;cursor:pointer;backdrop-filter:blur(6px)}
.vti-skip:hover{border-color:#D4AF37;color:#D4AF37}
.vti.single .vti-side+.vti-side{display:none}
@media(max-width:700px){.vti-stage{flex-direction:column}.vti-side+.vti-side{border-left:0;border-top:1.5px solid #D4AF37}.vti-cap{left:18px;bottom:16px}.vti-top{top:6vh}}
@media(prefers-reduced-motion:reduce){.vti *,.vti{transition-duration:.01s!important;animation:none!important}}`;

  function flagRib(c) {
    return c === 've' ? '<div class="rib"><b style="background:#FFCC00"></b><b style="background:#00247D"></b><b style="background:#CF142B"></b></div>'
      : '<div class="rib"><b style="background:#C60B1E"></b><b style="background:#FFC400;flex:2"></b><b style="background:#C60B1E"></b></div>';
  }
  const BG = { es: ['linear-gradient(160deg,#C60B1E 0%,#7a0614 55%,#0B1E3D 100%)', 'linear-gradient(160deg,#FFC400 0%,#C60B1E 70%,#0B1E3D 100%)'],
    ve: ['linear-gradient(160deg,#00247D 0%,#0B1E3D 60%,#CF142B 100%)', 'linear-gradient(160deg,#FFCC00 0%,#00247D 55%,#0B1E3D 100%)'] };
  const NAMES = { es: 'España', ve: 'Venezuela' };

  function slot(c, i) {
    const f = document.createElement('figure'); f.className = 'vti-ph';
    f.style.setProperty('--dx', (i % 2 ? -1.8 : 1.8) + '%'); f.style.setProperty('--dy', (i % 3 ? 1.4 : -1.6) + '%');
    f.innerHTML = `<div class="bg" style="background:${BG[c][i % 2]}"></div><figcaption class="vti-cap"><span>${NAMES[c]}</span><b></b><a target="_blank" rel="noopener"></a></figcaption>`;
    return f;
  }
  function fillSlot(f, key) {
    const ph = P(), pl = ph && ph.PL[key];
    if (pl) f.querySelector('b').textContent = pl.n;
    if (!ph) return;
    ph.pick(key).then(x => {
      if (!x || !f.isConnected) return;
      const im = new Image(); im.alt = ''; im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
      im.onload = () => { im.classList.add('ok'); const a = f.querySelector('a'); a.href = x.p; a.textContent = 'Foto: ' + x.a + ' · ' + x.l + ' · Wikimedia Commons'; };
      im.src = x.u; f.insertBefore(im, f.querySelector('figcaption'));
    }).catch(() => {});
  }
  function photoUrl(key) { const ph = P(); return ph ? ph.pick(key).then(x => x && x.u).catch(() => null) : Promise.resolve(null); }

  // Polvo dorado (ligero, se detiene al terminar)
  function dust(cv) {
    const ctx = cv.getContext('2d'); if (!ctx) return () => {};
    const dpr = Math.min(devicePixelRatio || 1, 1.6); let W, H, run = true;
    const size = () => { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; }; size(); addEventListener('resize', size);
    const pts = Array.from({ length: Math.min(90, Math.round(innerWidth / 14)) }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, v: Math.random() * .00045 + .00012, t: Math.random() * 6.28 }));
    (function f() { if (!run) return; ctx.clearRect(0, 0, W, H);
      pts.forEach(p => { p.y -= p.v; p.t += .03; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
        const a = .25 + .45 * (Math.sin(p.t) * .5 + .5); ctx.beginPath(); ctx.fillStyle = `rgba(240,208,100,${a})`; ctx.arc(p.x * W + Math.sin(p.t) * 6, p.y * H, p.r * dpr, 0, 6.283); ctx.fill(); });
      requestAnimationFrame(f); })();
    return () => { run = false; removeEventListener('resize', size); };
  }

  function greeting() { const h = new Date().getHours(); return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; }
  const FLAG = { es: VT.FLAG.es, ve: VT.FLAG.ve };

  function play(memberId, opts = {}) {
    if (document.querySelector('.vti')) return Promise.resolve();
    if (!document.getElementById('vti-css')) { const s = document.createElement('style'); s.id = 'vti-css'; s.textContent = CSS; document.head.appendChild(s); }
    extraPlaces();
    const c = CFG[memberId] || GENERIC, nm = first(memberId) || ((D.me || {}).full_name || '').split(' ')[0] || '';
    const quiet = RM(), sides = c.mode === 'both' ? ['es', 've'] : [c.mode];
    const ov = document.createElement('div'); ov.className = 'vti' + (sides.length === 1 ? ' single' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Bienvenida');
    const flags = c.mode === 'both' ? FLAG.es + FLAG.ve : FLAG[c.mode];
    const words = (c.hello + (nm ? ',' : '')).split(' ').map(w => `<span>${esc(w)}&nbsp;</span>`).join('') + (nm ? `<span><em>${esc(nm)}</em></span>` : '');
    ov.innerHTML = `<div class="vti-stage"></div><div class="vti-fl"></div><canvas class="vti-dust" aria-hidden="true"></canvas>
      <div class="vti-top"><small>Volver a Ti · Orígenes</small><i></i></div>
      <div class="vti-core">${heartSvg()}<div class="vti-hi">${esc(greeting())}</div><div class="vti-name" aria-live="polite">${words}</div>
        <div class="vti-role">${flags}${esc(c.role)}</div><div class="vti-line">${esc(c.line)}</div></div>
      <button class="vti-skip" type="button">Saltar ›</button>`;
    document.body.appendChild(ov);
    // Retraso escalonado de las palabras del saludo
    ov.querySelectorAll('.vti-name span').forEach((s, i) => { s.style.transitionDelay = (0.25 + i * 0.18) + 's'; });

    // Escenario de fotos: cada lado recorre sus lugares
    const stage = ov.querySelector('.vti-stage'), lists = { es: c.es || [], ve: c.ve || [] }, sl = {};
    sides.forEach(k => { const d = document.createElement('div'); d.className = 'vti-side'; d.innerHTML = flagRib(k); stage.appendChild(d);
      sl[k] = lists[k].map((key, i) => { const f = slot(k, i); d.appendChild(f); fillSlot(f, key); return f; }); });
    if (c.extra && sides.includes('ve')) { const f = slot('ve', 1); sl.ve.splice(2, 0, f); stage.lastChild.appendChild(f); fillSlot(f, c.extra); }
    // Flores detrás del corazón (Dayana)
    if (c.flowers) { const fl = ov.querySelector('.vti-fl'); c.flowers.forEach(k => { const d = document.createElement('div'); fl.appendChild(d); photoUrl(k).then(u => { if (u) d.style.backgroundImage = `url("${u.replace(/"/g, '%22')}")`; }); }); }

    const stopDust = quiet ? () => {} : dust(ov.querySelector('canvas'));
    const T = [], at = (ms, fn) => T.push(setTimeout(fn, ms));
    let done, finished = false; const p = new Promise(r => { done = r; });
    function end() {
      if (finished) return; finished = true; T.forEach(clearTimeout); ov.classList.add('out');
      document.removeEventListener('keydown', key, true);
      setTimeout(() => { stopDust(); ov.remove(); done(); }, 950);
    }
    const key = e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); end(); } };
    document.addEventListener('keydown', key, true);
    ov.querySelector('.vti-skip').onclick = end;
    setTimeout(() => ov.querySelector('.vti-skip').focus({ preventScroll: true }), 50);

    if (quiet) { ov.classList.add('s1', 's3', 's4'); at(3200, end); return p; }
    const L = c.len, montage = L - 5600, n = Math.max(...sides.map(k => sl[k].length)), step = Math.max(1300, montage / n);
    at(150, () => ov.classList.add('s1'));
    at(1300, () => ov.classList.add('s2'));
    for (let i = 0; i < n; i++) at(1300 + i * step, () => sides.forEach(k => { const a = sl[k]; if (!a.length) return; a.forEach(f => f.classList.remove('on')); a[i % a.length].classList.add('on'); }));
    at(1300 + montage, () => ov.classList.add('s3'));
    at(1300 + montage + 1500, () => ov.classList.add('s4'));
    at(opts.len || L, end);
    return p;
  }

  /* ── Cuándo se muestra ── */
  const keyOf = () => 'vt-crm-intro:' + ((D.user || {}).id || 'demo');
  const isOn = () => { try { return localStorage.getItem(keyOf() + ':off') !== '1'; } catch (e) { return true; } };
  function setOn(v) { try { if (v) localStorage.removeItem(keyOf() + ':off'); else localStorage.setItem(keyOf() + ':off', '1'); } catch (e) { /* */ } }
  function maybe() {
    const force = /[?&]intro=1\b/.test(location.search);
    let seen = false; try { seen = sessionStorage.getItem(keyOf()) === '1'; sessionStorage.setItem(keyOf(), '1'); } catch (e) { /* */ }
    if (force || (!seen && isOn())) return play((D.access || {}).member);
    return Promise.resolve();
  }
  // Interruptor de «Mi perfil»
  document.addEventListener('change', e => { if (e.target && e.target.id === 'introOn') { setOn(e.target.checked); VT.toast(e.target.checked ? 'La intro se verá cada vez que entres' : 'Intro desactivada'); } });

  VT.Intro = { play, maybe, isOn, setOn, CFG };
})();
