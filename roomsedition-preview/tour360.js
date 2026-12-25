/* © 2026 ROOMSEDITION®. Todos los derechos reservados. Prohibida su copia, reproducción o uso sin autorización escrita. */
/* ═══════════════════════════════════════════════════════════
   ROOMSEDITION® — Recorrido 3D (visor de fotos 360° en WebGL, sin librerías)
   Uso:  RETour.mount(elemento, [{ name:'Habitación', src:'https://…/pano.jpg' }, …])
         src = foto equirrectangular (proporción 2:1) hecha con una cámara 360 o con
         la app de tu móvil (Google Street View, Insta360, Ricoh…).
         src = 'demo:habitacion' | 'demo:salon' | 'demo:bano' → sala de muestra generada.
   Se maneja arrastrando (ratón o dedo), con la rueda / pellizco para acercar y con
   las flechas del teclado. Sin movimiento automático. Si el navegador no tiene
   WebGL se muestra la foto plana.
   ═══════════════════════════════════════════════════════════ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RETour = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0.0, 1.0); }';
  const FRAG = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
    'varying vec2 v; uniform sampler2D t; uniform vec2 res; uniform float yaw; uniform float pitch; uniform float fov;',
    'void main(){',
    '  vec2 q = (gl_FragCoord.xy - 0.5 * res) / res.y;',
    '  float f = 0.5 / tan(fov * 0.5);',
    '  vec3 d = normalize(vec3(q.x, q.y, f));',
    '  float cp = cos(pitch), sp = sin(pitch);',
    '  d = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);',
    '  float cy = cos(yaw), sy = sin(yaw);',
    '  d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);',
    '  float u = atan(d.x, d.z) / 6.2831853 + 0.5;',
    '  float w = asin(clamp(d.y, -1.0, 1.0)) / 3.1415926 + 0.5;',
    '  gl_FragColor = texture2D(t, vec2(u, 1.0 - w));',
    '}',
  ].join('\n');

  /* ── Sala de muestra (traza rayos dentro de una caja) ── */
  const PALETTES = {
    habitacion: { wall: [0.93, 0.89, 0.82], floor: [0.62, 0.45, 0.30], deco: 'cama' },
    salon:      { wall: [0.88, 0.90, 0.88], floor: [0.55, 0.40, 0.28], deco: 'sofa' },
    bano:       { wall: [0.92, 0.94, 0.95], floor: [0.80, 0.82, 0.83], deco: 'bano' },
  };
  function hash(n) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function demoPanorama(kind) {
    const pal = PALETTES[kind] || PALETTES.habitacion;
    const W = 2048, H = 1024, canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d'), img = g.createImageData(W, H), px = img.data;
    const RW = 4.4, RD = 3.8, Y0 = -1.4, Y1 = 1.2;           // cámara en (0,0,0), ojos a 1,4 m
    for (let y = 0; y < H; y++) {
      const lat = (0.5 - (y + 0.5) / H) * Math.PI, cl = Math.cos(lat), sl = Math.sin(lat);
      for (let x = 0; x < W; x++) {
        const lon = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
        const dx = Math.sin(lon) * cl, dy = sl, dz = Math.cos(lon) * cl;
        const tx = dx > 1e-6 ? (RW / 2) / dx : dx < -1e-6 ? (-RW / 2) / dx : 1e9;
        const tz = dz > 1e-6 ? (RD / 2) / dz : dz < -1e-6 ? (-RD / 2) / dz : 1e9;
        const ty = dy > 1e-6 ? Y1 / dy : dy < -1e-6 ? Y0 / dy : 1e9;
        const t = Math.min(tx, ty, tz), hx = dx * t, hy = dy * t, hz = dz * t;
        let r, gr, b;
        if (t === ty && dy < 0) {                              // suelo
          const plank = Math.floor(hz / 0.16), s = 0.9 + 0.1 * hash(plank + 7 * Math.floor(hx / 0.9));
          const seam = Math.abs(((hz / 0.16) % 1)) < 0.02 ? 0.82 : 1;
          [r, gr, b] = pal.floor.map(c => c * s * seam);
        } else if (t === ty) {                                 // techo
          const lamp = Math.hypot(hx, hz) < 0.35 ? 1.08 : 1;
          [r, gr, b] = [0.96 * lamp, 0.95 * lamp, 0.93 * lamp];
        } else {                                               // paredes
          const onX = t === tx, u = onX ? hz : hx;
          const nx = onX ? Math.sign(dx) : 0, nz = onX ? 0 : Math.sign(dz);
          let c = pal.wall.slice();
          const shade = 0.86 + 0.14 * (hy - Y0) / (Y1 - Y0);
          c = c.map(v => v * shade);
          if (hy < Y0 + 0.11) c = c.map(v => v * 0.72);        // rodapié
          // ventana en la pared +z
          if (nz > 0 && Math.abs(u) < 0.95 && hy > -0.35 && hy < 0.95) {
            const edge = Math.abs(u) > 0.88 || hy < -0.28 || hy > 0.88 || Math.abs(u) < 0.025;
            c = edge ? [0.42, 0.38, 0.34] : [0.72 + 0.12 * (hy + 0.35), 0.86 + 0.06 * (hy + 0.35), 1.0];
          }
          // puerta en la pared -z
          if (nz < 0 && Math.abs(u - 1.0) < 0.46 && hy < 0.7) c = [0.40, 0.28, 0.19];
          if (pal.deco === 'cama' && nx < 0 && Math.abs(u) < 1.0 && hy < Y0 + 0.55) c = [0.97, 0.96, 0.94];            // cama
          if (pal.deco === 'cama' && nx < 0 && Math.abs(u) < 1.05 && hy >= Y0 + 0.55 && hy < Y0 + 1.5) c = [0.45, 0.36, 0.25]; // cabecero
          if (pal.deco === 'cama' && nx > 0 && Math.abs(u + 0.4) < 0.7 && hy > Y0 + 0.75 && hy < Y0 + 0.82) c = [0.5, 0.4, 0.3]; // escritorio
          if (pal.deco === 'sofa' && nx < 0 && Math.abs(u) < 1.3 && hy < Y0 + 0.75) c = [0.38, 0.45, 0.50];
          if (pal.deco === 'bano' && nx > 0 && Math.abs(u) < 0.5 && hy < Y0 + 0.9) c = [0.98, 0.98, 0.98];
          [r, gr, b] = c;
        }
        const k = 0.82 + 0.18 * Math.exp(-t * 0.12), o = (y * W + x) * 4;   // luz suave según distancia
        px[o] = Math.min(255, r * k * 255); px[o + 1] = Math.min(255, gr * k * 255); px[o + 2] = Math.min(255, b * k * 255); px[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return canvas;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      if (src.indexOf('demo:') === 0) { setTimeout(() => resolve(demoPanorama(src.slice(5))), 20); return; }
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im); im.onerror = () => reject(new Error('No se pudo cargar la imagen'));
      im.src = src;
    });
  }

  /* ── Visor ── */
  function mount(host, scenes) {
    if (!host || !scenes || !scenes.length) return null;
    host.classList.add('re-tour');
    host.innerHTML = '<canvas class="rt-cv" aria-label="Recorrido 3D de la habitación" tabindex="0"></canvas>' +
      '<div class="rt-load">Cargando recorrido 3D…</div>' +
      '<div class="rt-hint">Arrastra para mirar · rueda o pellizco para acercar</div>' +
      '<button class="rt-fs" type="button" aria-label="Pantalla completa"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>' +
      '<div class="rt-bar"></div>';
    const cv = host.querySelector('canvas'), load = host.querySelector('.rt-load'),
          bar = host.querySelector('.rt-bar'), hint = host.querySelector('.rt-hint');
    const state = { yaw: 0, pitch: 0, fov: 80 * Math.PI / 180, idx: 0, dirty: true, ready: false };
    const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }) || cv.getContext('experimental-webgl');

    function fallback(img) {
      load.style.display = 'none'; hint.style.display = 'none';
      host.classList.add('rt-flat');
      cv.style.display = 'none';
      let f = host.querySelector('img.rt-img');
      if (!f) { f = document.createElement('img'); f.className = 'rt-img'; host.insertBefore(f, bar); }
      f.alt = scenes[state.idx].name; f.src = img.toDataURL ? img.toDataURL('image/jpeg', .8) : img.src;
    }

    let prog, tex, maxTex = 2048;
    if (gl) {
      const sh = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog); gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture();
      maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);
    }

    function upload(img) {
      // Reescala a 2:1 con potencia de 2 (WebGL1 lo exige para repetir y evita límites de memoria)
      const w = Math.min(maxTex, 4096), h = w / 2, c = document.createElement('canvas');
      c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      state.dirty = true;
    }
    function draw() {
      if (!gl || !state.ready || !state.dirty) return;
      state.dirty = false;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(gl.getUniformLocation(prog, 'res'), cv.width, cv.height);
      gl.uniform1f(gl.getUniformLocation(prog, 'yaw'), state.yaw);
      gl.uniform1f(gl.getUniformLocation(prog, 'pitch'), state.pitch);
      gl.uniform1f(gl.getUniformLocation(prog, 'fov'), state.fov);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    (function loop() { draw(); requestAnimationFrame(loop); })();

    function show(i) {
      state.idx = i; state.ready = false; load.style.display = ''; load.textContent = 'Cargando recorrido 3D…';
      bar.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
      loadImage(scenes[i].src).then(img => {
        if (!gl) return fallback(img);
        upload(img); state.ready = true; state.dirty = true; load.style.display = 'none';
      }).catch(() => { load.textContent = 'No se pudo cargar este recorrido.'; });
    }

    // Miniaturas de las estancias
    if (scenes.length > 1) {
      bar.innerHTML = scenes.map((s, i) => '<button type="button">' + String(s.name).replace(/[<>&"]/g, '') + '</button>').join('');
      bar.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => show(i)));
    } else bar.style.display = 'none';

    // Control con ratón y dedo
    const ptrs = new Map(); let pinch = 0;
    const clamp = () => {
      state.pitch = Math.max(-1.45, Math.min(1.45, state.pitch));
      state.fov = Math.max(35 * Math.PI / 180, Math.min(105 * Math.PI / 180, state.fov));
      state.dirty = true;
    };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); hint.style.opacity = 0; cv.classList.add('drag'); });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const [px, py] = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) {
        const k = state.fov / cv.getBoundingClientRect().height;
        state.yaw -= (e.clientX - px) * k; state.pitch += (e.clientY - py) * k; clamp();
      } else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) { state.fov *= pinch / d; clamp(); }
        pinch = d;
      }
    });
    const up = e => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) cv.classList.remove('drag'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); state.fov *= e.deltaY > 0 ? 1.06 : 0.94; clamp(); }, { passive: false });
    cv.addEventListener('keydown', e => {
      const s = 0.08, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
      if (m) { e.preventDefault(); state.yaw += m[0]; state.pitch += m[1]; clamp(); }
      if (e.key === '+' || e.key === '=') { state.fov *= 0.94; clamp(); }
      if (e.key === '-') { state.fov *= 1.06; clamp(); }
    });
    host.querySelector('.rt-fs').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (host.requestFullscreen) host.requestFullscreen();
    });
    addEventListener('resize', resize);
    document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
    resize(); show(0);

    const api = { state, show, resize, canvas: cv };
    host.__tour = api;
    return api;
  }

  return { mount, demoPanorama };
});
