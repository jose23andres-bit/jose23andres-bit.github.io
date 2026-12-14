/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Componentes premium (vanilla JS, sin dependencias)
   Cada componente se activa solo si su contenedor existe en la página.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Colores de marca: se leen de las variables CSS de cada página
     (--gold, --gold-l, --cream) para que Rooms (oro) y Events (ámbar) compartan código */
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const GOLD = css('--gold') || '#C9A84C', GOLD_L = css('--gold-l') || '#DFC06A', CREAM = css('--cream') || '#FAF8F3';
  const ACC_RGB = (() => {
    const c = document.createElement('canvas').getContext('2d'); c.fillStyle = GOLD;
    const h = c.fillStyle; // normalizado a #rrggbb
    return h.startsWith('#') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') : '201,168,76';
  })();
  const acc = a => `rgba(${ACC_RGB},${a})`;

  /* Ejecuta fn cuando el elemento entra en pantalla (una vez) */
  function onVisible(el, fn, threshold = 0.25) {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { io.disconnect(); fn(); }
    }, { threshold });
    io.observe(el);
  }
  /* Ajusta un canvas a su tamaño CSS × devicePixelRatio */
  function fitCanvas(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect();
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    return { w: cv.width, h: cv.height, dpr };
  }
  /* Swipe horizontal sencillo */
  function onSwipe(el, left, right) {
    let x0 = null;
    el.addEventListener('pointerdown', e => { x0 = e.clientX; });
    el.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) (dx < 0 ? left : right)();
    });
  }

  /* ════ 2. CARD FAN CAROUSEL ════ */
  function initFan(root) {
    const cards = $$('.fan-card', root.parentElement);
    const dots = $('.rc-dots', root.parentElement);
    let active = Math.floor(cards.length / 2);
    dots.innerHTML = cards.map((_, i) => `<button aria-label="Ir a ${i + 1}"></button>`).join('');
    const dotBtns = $$('button', dots);

    function render() {
      const wide = root.clientWidth > 700;
      cards.forEach((c, i) => {
        const o = i - active, a = Math.abs(o);
        const x = o * (wide ? 150 : 70);
        const rot = o * (wide ? 9 : 7);
        const y = a * a * (wide ? 10 : 8);
        c.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${1 - a * 0.05})`;
        c.style.zIndex = 50 - a;
        c.style.opacity = a > 3 ? 0 : 1;
        c.style.filter = a ? `brightness(${1 - a * 0.12})` : 'none';
        c.classList.toggle('active', o === 0);
      });
      dotBtns.forEach((d, i) => d.classList.toggle('on', i === active));
    }
    const go = i => { active = Math.max(0, Math.min(cards.length - 1, i)); render(); };
    cards.forEach((c, i) => c.addEventListener('click', () => {
      if (i === active && c.dataset.href) location.href = c.dataset.href; else go(i);
    }));
    dotBtns.forEach((d, i) => d.addEventListener('click', () => go(i)));
    $('[data-fan-prev]', root.parentElement).addEventListener('click', () => go(active - 1));
    $('[data-fan-next]', root.parentElement).addEventListener('click', () => go(active + 1));
    onSwipe(root, () => go(active + 1), () => go(active - 1));
    addEventListener('resize', render);
    render();
  }

  /* ════ 3. INTERACTIVE SELECTOR ════ */
  function initSelector(root) {
    const panels = $$('.sel-panel', root);
    panels.forEach(p => {
      p.style.backgroundImage = `url('${p.dataset.img}')`;
      const act = () => panels.forEach(q => q.classList.toggle('active', q === p));
      p.addEventListener('click', act);
      p.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover)').matches) act(); });
      p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
  }

  /* ════ 4. 3D GLOBE (proyección ortográfica en canvas) ════ */
  const CITIES = [
    ['Madrid', 40.42, -3.70], ['Barcelona', 41.39, 2.17], ['Valencia', 39.47, -0.38],
    ['Sevilla', 37.39, -5.98], ['Málaga', 36.72, -4.42], ['Bilbao', 43.26, -2.93],
    ['Zaragoza', 41.65, -0.88], ['Granada', 37.18, -3.60], ['Alicante', 38.35, -0.48],
    ['Palma', 39.57, 2.65], ['Salamanca', 40.96, -5.66], ['Santander', 43.46, -3.80],
  ];
  function initGlobe(root) {
    const cv = $('canvas', root), ctx = cv.getContext('2d');
    const chips = $('.city-chips');
    const rad = Math.PI / 180;
    let W, H, R, dpr;
    let lon0 = -3.7, lat0 = 30;          // centro de la vista (grados)
    let targetLon = null, targetLat = null;
    let drag = null, auto = !reduced, focus = 'Madrid', t0 = performance.now();

    // Puntos de la esfera (distribución de Fibonacci)
    const N = 1400, pts = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i;
      pts.push([Math.asin(y) / rad, Math.atan2(Math.sin(th) * r, Math.cos(th) * r) / rad]);
    }
    function vec(lat, lon) {
      return [Math.cos(lat * rad) * Math.cos(lon * rad), Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)];
    }
    function project(v, lift = 1) {
      const l = lon0 * rad, p = lat0 * rad;
      // rotar alrededor de Z (longitud) y después de Y (latitud)
      const x1 = v[0] * Math.cos(-l) - v[1] * Math.sin(-l), y1 = v[0] * Math.sin(-l) + v[1] * Math.cos(-l), z1 = v[2];
      const x2 = x1 * Math.cos(p) + z1 * Math.sin(p), z2 = -x1 * Math.sin(p) + z1 * Math.cos(p);
      return { x: W / 2 + y1 * R * lift, y: H / 2 - z2 * R * lift, z: x2 };
    }
    function resize() { ({ w: W, h: H, dpr } = fitCanvas(cv)); R = Math.min(W, H) * 0.42; }

    function draw(now) {
      if (drag === null && targetLon !== null) {
        lon0 += (targetLon - lon0) * 0.08; lat0 += (targetLat - lat0) * 0.08;
        if (Math.abs(targetLon - lon0) < 0.05) targetLon = targetLat = null;
      } else if (auto && drag === null) lon0 += 0.06;

      ctx.clearRect(0, 0, W, H);
      // halo y esfera
      const g = ctx.createRadialGradient(W / 2 - R * .3, H / 2 - R * .35, R * .1, W / 2, H / 2, R * 1.15);
      g.addColorStop(0, '#2a3027'); g.addColorStop(.7, '#141811'); g.addColorStop(1, 'rgba(12,15,10,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.15, 0, 7); ctx.fill();
      ctx.strokeStyle = acc(.25); ctx.lineWidth = dpr;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, 7); ctx.stroke();

      // puntos
      for (const [la, lo] of pts) {
        const s = project(vec(la, lo));
        if (s.z <= 0) continue;
        ctx.fillStyle = `rgba(250,248,243,${0.08 + s.z * 0.32})`;
        ctx.fillRect(s.x, s.y, 1.6 * dpr, 1.6 * dpr);
      }
      // arcos desde Madrid
      const mad = vec(CITIES[0][1], CITIES[0][2]);
      const phase = ((now - t0) / 2600) % 1;
      CITIES.slice(1).forEach(([, la, lo], k) => {
        const b = vec(la, lo);
        ctx.beginPath(); let vis = false;
        for (let i = 0; i <= 24; i++) {
          const tt = i / 24, v = [0, 1, 2].map(j => mad[j] * (1 - tt) + b[j] * tt);
          const n = Math.hypot(...v), s = project(v.map(c => c / n), 1 + Math.sin(tt * Math.PI) * 0.06);
          if (s.z > 0) vis = true;
          i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y);
        }
        if (!vis) return;
        ctx.strokeStyle = acc(.45); ctx.lineWidth = 1.2 * dpr; ctx.stroke();
        // partícula viajando por el arco
        const tt = (phase + k / 11) % 1, v = [0, 1, 2].map(j => mad[j] * (1 - tt) + b[j] * tt);
        const n = Math.hypot(...v), s = project(v.map(c => c / n), 1 + Math.sin(tt * Math.PI) * 0.06);
        if (s.z > 0) { ctx.fillStyle = GOLD_L; ctx.beginPath(); ctx.arc(s.x, s.y, 2 * dpr, 0, 7); ctx.fill(); }
      });
      // ciudades
      ctx.font = `600 ${11 * dpr}px Inter, sans-serif`;
      CITIES.forEach(([name, la, lo]) => {
        const s = project(vec(la, lo));
        if (s.z <= 0.05) return;
        const on = name === focus, pulse = (Math.sin(now / 400) + 1) / 2;
        ctx.fillStyle = on ? GOLD : CREAM;
        ctx.beginPath(); ctx.arc(s.x, s.y, (on ? 4 : 2.6) * dpr, 0, 7); ctx.fill();
        if (on) {
          ctx.strokeStyle = acc(0.6 - pulse * 0.5); ctx.lineWidth = 1.5 * dpr;
          ctx.beginPath(); ctx.arc(s.x, s.y, (6 + pulse * 10) * dpr, 0, 7); ctx.stroke();
        }
        if (on || R > 260 * dpr) {
          ctx.fillStyle = on ? GOLD_L : 'rgba(250,248,243,.6)';
          ctx.fillText(name, s.x + 8 * dpr, s.y - 6 * dpr);
        }
      });
      requestAnimationFrame(draw);
    }

    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, lon: lon0, lat: lat0 }; cv.setPointerCapture(e.pointerId); auto = false; targetLon = null; });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      lon0 = drag.lon - (e.clientX - drag.x) * 0.35;
      lat0 = Math.max(-80, Math.min(80, drag.lat + (e.clientY - drag.y) * 0.35));
    });
    const end = () => { drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

    if (chips) {
      chips.innerHTML = CITIES.map(c => `<button type="button">${c[0]}</button>`).join('');
      $$('button', chips).forEach((b, i) => b.addEventListener('click', () => {
        focus = CITIES[i][0]; auto = false;
        // camino más corto en longitud
        let tl = CITIES[i][2]; while (tl - lon0 > 180) tl -= 360; while (lon0 - tl > 180) tl += 360;
        targetLon = tl; targetLat = CITIES[i][1] - 8;
        $$('button', chips).forEach(x => x.classList.toggle('on', x === b));
      }));
      $$('button', chips)[0].classList.add('on');
    }
    resize(); addEventListener('resize', resize);
    requestAnimationFrame(draw);
  }

  /* ════ 6. PROGRESS METRIC CARD ════ */
  function initMetric(root) {
    const bars = $('.mt-bars', root), num = $('.mt-num', root);
    const data = (root.dataset.bars || '').split(',').map(Number);
    const max = Math.max(...data);
    bars.innerHTML = data.map((_, i) => `<i class="${i < data.length - 26 ? 'dim' : ''}"></i>`).join('');
    onVisible(root, () => {
      $$('i', bars).forEach((b, i) => setTimeout(() => { b.style.height = (data[i] / max * 100) + '%'; }, reduced ? 0 : i * 25));
      const target = +num.dataset.target, dec = +(num.dataset.dec || 0), suf = num.dataset.suffix || '';
      const start = performance.now(), dur = reduced ? 1 : 1600;
      (function tick(now) {
        const p = Math.min(1, (now - start) / dur), v = target * (1 - Math.pow(1 - p, 3));
        num.textContent = v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    });
  }

  /* ════ 7. INDICATOR CHART ════ */
  // Serie ILUSTRATIVA de precio medio de habitación (€/mes). No es un dato oficial.
  const SERIES = {
    Madrid:    [455, 470, 480, 470, 440, 450, 490, 530, 570, 610, 640, 660, 680],
    Barcelona: [440, 455, 470, 460, 430, 440, 480, 520, 560, 590, 620, 640, 655],
    Valencia:  [300, 310, 320, 315, 300, 310, 340, 380, 420, 450, 470, 485, 495],
    Sevilla:   [290, 295, 305, 300, 285, 295, 320, 350, 375, 395, 410, 420, 430],
  };
  const MONTHS = ['ene 2023', 'abr 2023', 'jul 2023', 'oct 2023', 'ene 2024', 'abr 2024', 'jul 2024', 'oct 2024', 'ene 2025', 'abr 2025', 'jul 2025', 'oct 2025', 'ene 2026'];
  function initChart(root) {
    const wrap = $('.ic-svg-wrap', root), svg = $('svg', wrap), tip = $('.ic-tip', wrap);
    const val = $('.ic-val', root);
    // Datos propios de la página (opcional): data-series, data-labels, data-unit, data-tip-unit, data-delta
    const series = root.dataset.series ? JSON.parse(root.dataset.series) : SERIES;
    const labels = root.dataset.labels ? JSON.parse(root.dataset.labels) : MONTHS;
    const unit = root.dataset.unit ?? '€';
    const tipUnit = root.dataset.tipUnit ?? ' €/mes';
    const delta = root.dataset.delta ?? 'en 3 años';
    const peakMode = root.dataset.headline === 'peak'; // muestra el mes de mayor valor en vez de la variación
    const all = Object.values(series).flat();
    const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
    const min = lo - span * 0.12, max = hi + span * 0.08;
    let city = Object.keys(series)[0];
    function draw() {
      const data = series[city], W = wrap.clientWidth, H = wrap.clientHeight;
      const pad = 6;
      const X = i => pad + i * (W - pad * 2) / (data.length - 1);
      const Y = v => H - pad - (v - min) / (max - min) * (H - pad * 2);
      const pts = data.map((v, i) => [X(i), Y(v)]);
      // curva suave (Catmull-Rom → Bézier)
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
      }
      const grid = [0.2, 0.4, 0.6, 0.8, 1].map(f => { const y = Y(min + (max - min) * f); return `<line x1="0" x2="${W}" y1="${y}" y2="${y}"/>`; }).join('');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = `
        <defs><linearGradient id="icGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${GOLD}" stop-opacity=".28"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
        </linearGradient></defs>
        <g class="ic-grid">${grid}</g>
        <path class="ic-area" d="${d} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z"/>
        <path class="ic-line" d="${d}"/>
        <line class="ic-cross" x1="0" x2="0" y1="0" y2="${H}"/>
        <circle class="ic-dot" r="6" cx="0" cy="0"/>`;
      const line = $('.ic-line', svg), len = line.getTotalLength();
      if (!reduced) {
        line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
        line.getBoundingClientRect();
        line.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.16,1,.3,1)';
        line.style.strokeDashoffset = 0;
      }
      const last = data[data.length - 1], first = data[0];
      const pct = Math.round((last - first) / first * 100);
      if (peakMode) {
        const k = data.indexOf(Math.max(...data)), lab = String(labels[k] || '');
        val.innerHTML = `${lab.charAt(0).toUpperCase() + lab.slice(1)}<small>mes de mayor demanda</small>`;
      } else {
        val.innerHTML = `${last.toLocaleString('es-ES')}${unit}<small>${pct >= 0 ? '+' : ''}${pct}% ${delta}</small>`;
      }
      wrap._pts = pts; wrap._data = data;
    }
    wrap.addEventListener('pointermove', e => {
      const r = wrap.getBoundingClientRect(), x = e.clientX - r.left, pts = wrap._pts;
      if (!pts) return;
      let i = 0, best = 1e9;
      pts.forEach((p, k) => { const dd = Math.abs(p[0] - x); if (dd < best) { best = dd; i = k; } });
      const [px, py] = pts[i];
      $('.ic-cross', svg).setAttribute('x1', px); $('.ic-cross', svg).setAttribute('x2', px);
      $('.ic-dot', svg).setAttribute('cx', px); $('.ic-dot', svg).setAttribute('cy', py);
      tip.style.left = Math.max(60, Math.min(r.width - 60, px)) + 'px'; tip.style.top = py + 'px';
      tip.innerHTML = `${labels[i] || ''}<br><b>${wrap._data[i].toLocaleString('es-ES')}${tipUnit}</b>`;
      wrap.classList.add('hover');
    });
    wrap.addEventListener('pointerleave', () => wrap.classList.remove('hover'));
    $$('.ic-tabs button', root).forEach(b => b.addEventListener('click', () => {
      city = b.textContent.trim();
      $$('.ic-tabs button', root).forEach(x => x.classList.toggle('on', x === b));
      draw();
    }));
    onVisible(root, draw);
    addEventListener('resize', () => { if (wrap._pts) draw(); });
  }

  /* ════ 8. GLASS FOLDER (en táctil se abre al tocar) ════ */
  function initFolder(root) {
    root.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      root.classList.toggle('open');
    });
  }

  /* ════ 9. ANIMATED MOSAIC PORTRAIT ════ */
  function initMosaic(root) {
    const cv = $('canvas', root), ctx = cv.getContext('2d');
    const img = new Image();
    let size = 48, target = 1, W, H;
    const small = document.createElement('canvas'), sctx = small.getContext('2d');
    function render() {
      const s = Math.max(1, Math.round(size));
      // cover: recortar imagen a la proporción del canvas
      const ir = img.width / img.height, cr = W / H;
      let sw = img.width, sh = img.height, sx = 0, sy = 0;
      if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; } else { sh = img.width / cr; sy = (img.height - sh) / 2; }
      small.width = Math.max(1, Math.ceil(W / s)); small.height = Math.max(1, Math.ceil(H / s));
      sctx.drawImage(img, sx, sy, sw, sh, 0, 0, small.width, small.height);
      ctx.imageSmoothingEnabled = s === 1;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(small, 0, 0, small.width * s, small.height * s);
      if (s > 2) { // rejilla fina entre teselas
        ctx.strokeStyle = 'rgba(12,15,10,.35)'; ctx.lineWidth = 1;
        for (let x = 0; x < W; x += s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      }
    }
    let animating = false;
    function loop() {
      size += (target - size) * (reduced ? 1 : 0.06);
      if (Math.abs(target - size) < 0.3) size = target;
      render();
      if (size !== target) requestAnimationFrame(loop); else animating = false;
    }
    const animateTo = t => { target = t; if (!animating) { animating = true; requestAnimationFrame(loop); } };
    img.onload = () => {
      ({ w: W, h: H } = fitCanvas(cv)); render();
      onVisible(root, () => animateTo(1), 0.5);
      root.addEventListener('mouseenter', () => animateTo(28));
      root.addEventListener('mouseleave', () => animateTo(1));
      addEventListener('resize', () => { ({ w: W, h: H } = fitCanvas(cv)); render(); });
    };
    img.src = root.dataset.img;
  }

  /* ════ 10. POLAROID LINE CAROUSEL ════ */
  function initPolaroid(root) {
    const track = $('.pl-track', root), items = $$('.pl-item', track);
    const cap = $('.pl-caption'), count = $('[data-pl-count]');
    let i = 0;
    function render() {
      const step = items[0].offsetWidth + parseFloat(getComputedStyle(track).gap);
      track.style.transform = `translateX(${-i * step}px)`;
      items.forEach((it, k) => it.classList.toggle('active', k === i));
      cap.innerHTML = `<b>${items[i].dataset.title}</b><span>${items[i].dataset.sub}</span>`;
      count.textContent = `${i + 1} / ${items.length}`;
    }
    const go = n => { i = (n + items.length) % items.length; render(); };
    items.forEach((it, k) => it.addEventListener('click', () => go(k)));
    $('[data-pl-prev]').addEventListener('click', () => go(i - 1));
    $('[data-pl-next]').addEventListener('click', () => go(i + 1));
    onSwipe(root, () => go(i + 1), () => go(i - 1));
    addEventListener('resize', render);
    render();
  }

  /* ════ 11. HALFTONE WORDMARK ════ */
  function initHalftone(root) {
    const cv = $('canvas', root), ctx = cv.getContext('2d');
    const text = root.dataset.text || 'ROOMSEDITION';
    let W, H, dots = [], mouse = { x: -1e4, y: -1e4 }, gap, running = false;
    function build() {
      ({ w: W, h: H } = fitCanvas(cv));
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d');
      let fs = H * 0.9;
      o.font = `600 ${fs}px "Cormorant Garamond", Georgia, serif`;
      const tw = o.measureText(text).width;
      if (tw > W * 0.98) { fs *= W * 0.98 / tw; o.font = `600 ${fs}px "Cormorant Garamond", Georgia, serif`; }
      o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
      o.fillText(text, W / 2, H * 0.55);
      const edition = text.indexOf('EDITION'), splitX = edition > 0
        ? W / 2 - o.measureText(text).width / 2 + o.measureText(text.slice(0, edition)).width : W;
      const px = o.getImageData(0, 0, W, H).data;
      gap = Math.max(4, Math.round(W / 220));
      dots = [];
      for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) {
        const a = px[((y | 0) * W + (x | 0)) * 4 + 3] / 255;
        if (a > 0.05) dots.push({ x, y, a, gold: x >= splitX });
      }
      draw(performance.now());
    }
    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000;
      for (const d of dots) {
        const dx = d.x - mouse.x, dy = d.y - mouse.y, dist = Math.sqrt(dx * dx + dy * dy);
        const near = Math.max(0, 1 - dist / (gap * 14));
        const wave = reduced ? 0.5 : (Math.sin(d.x * 0.01 + t * 1.6) + 1) / 2;
        const r = gap * 0.5 * d.a * (0.45 + wave * 0.35 + near * 0.45);
        ctx.fillStyle = d.gold ? (near > 0.1 ? GOLD_L : GOLD) : `rgba(250,248,243,${0.55 + near * 0.45})`;
        ctx.beginPath(); ctx.arc(d.x, d.y, Math.min(r, gap * 0.62), 0, 6.283); ctx.fill();
      }
      if (running) requestAnimationFrame(draw);
    }
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      mouse = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    });
    cv.addEventListener('pointerleave', () => { mouse = { x: -1e4, y: -1e4 }; });
    new IntersectionObserver(([e]) => {
      const was = running; running = e.isIntersecting && !reduced;
      if (running && !was) requestAnimationFrame(draw);
    }).observe(root);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(build);
    addEventListener('resize', build);
  }

  /* ════ 12. FLOATING DOCK + 13. CIRCULAR NAVIGATION ════ */
  function initDock(dock) {
    document.body.classList.add('has-dock');
    const hero = document.getElementById('hero');
    if (hero) new IntersectionObserver(([e]) => dock.classList.toggle('show', !e.isIntersecting), { threshold: 0.15 }).observe(hero);
    else dock.classList.add('show');

    // magnificación tipo macOS (solo con ratón)
    const btns = $$('a,button', dock);
    if (matchMedia('(hover:hover)').matches && !reduced) {
      dock.addEventListener('mousemove', e => btns.forEach(b => {
        const r = b.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
        const s = 44 + Math.max(0, 1 - d / 140) * 18;
        b.style.width = b.style.height = s + 'px';
      }));
      dock.addEventListener('mouseleave', () => btns.forEach(b => { b.style.width = b.style.height = ''; }));
    }

    const nav = document.getElementById('cnav'), toggle = $('.d-re', dock);
    if (!nav || !toggle) return;
    const links = $$('.cnav-ring a', nav);
    function setOpen(open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open);
      const R = Math.min(170, innerWidth * 0.38);
      links.forEach((a, i) => {
        // arco superior de 195° a 345°, siempre por encima del dock
        const ang = (195 + (i / (links.length - 1)) * 150) * Math.PI / 180;
        a.style.transform = open
          ? `translate(${Math.cos(ang) * R}px, ${Math.sin(ang) * R}px) scale(1)`
          : 'translate(0,0) scale(.3)';
        a.style.transitionDelay = open ? i * 0.04 + 's' : '0s';
        a.tabIndex = open ? 0 : -1;
      });
    }
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    $('.cnav-bg', nav).addEventListener('click', () => setOpen(false));
    addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    setOpen(false);
  }

  /* ── Arranque ── */
  function boot() {
    const run = (sel, fn) => $$(sel).forEach(el => { try { fn(el); } catch (err) { console.error('[RE]', sel, err); } });
    run('.fan', initFan);
    run('.selector', initSelector);
    run('.globe-box', initGlobe);
    run('.metric', initMetric);
    run('.ichart', initChart);
    run('.gfolder', initFolder);
    run('.mosaic', initMosaic);
    run('.polaroid-wrap', initPolaroid);
    run('.halftone', initHalftone);
    run('.dock', initDock);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
