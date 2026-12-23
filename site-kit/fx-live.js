/* hombresai live effect – renders the effect from js/fx-effect.js over the images marked with
   <canvas class="fx-live" data-fx-image="img/hero.webp">. Needs js/fx-engine.js (the hombresai Effects
   engine, WebGL2) and js/fx-effect.js loaded first. Without WebGL2 nothing happens and the photo stays. */
(() => {
  'use strict';
  const cfg = window.HOMBRESAI_FX;
  if (!cfg || typeof FxEngine !== 'function' || typeof fxParseEffect !== 'function') return;
  const canvases = Array.from(document.querySelectorAll('canvas.fx-live'));
  if (!canvases.length) return;

  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MAX_SIDE = 1600; // px of the rendered frame – plenty for a hero, cheap enough for phones
  const effect = fxParseEffect(cfg.source || '', { id: cfg.id, name: cfg.name });
  const look = cfg.look && typeof cfg.look === 'object' ? cfg.look : {};
  const saved = cfg.params && typeof cfg.params === 'object' ? cfg.params : {};

  const params = {};
  for (const p of effect.params) {
    params[p.name] = saved[p.name] != null && typeof fxCoerce === 'function' ? fxCoerce(p, saved[p.name]) : p.default;
    if (p.type === 'charset') {
      const text = saved[p.name + 'Text'];
      params[p.name + 'Text'] = typeof text === 'string' && text.trim() ? text : (cfg.text || 'HOMBRESAI');
    }
  }
  const adjust = Object.assign({}, FX_ADJUST_DEFAULTS, look.adjust || {});
  const finish = Object.assign({}, FX_FINISH_DEFAULTS, fxFinishFrom(effect.finish || {}), look.finish || {});

  // Does the effect move? Same rule as the Effects studio: @animated, optionally switched by a parameter.
  function moves() {
    const a = effect.animated;
    if (!a) return false;
    if (!a.param) return true;
    const v = params[a.param];
    return typeof v === 'boolean' ? v : Number(v) !== 0;
  }

  const luma = hex => {
    const n = parseInt(hex.slice(1), 16);
    return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  };

  // "From your image": the main colours of the photo (k-means on a tiny copy), darkest first.
  function autoPalette(el, count) {
    const k = Math.max(2, Math.min(16, Math.round(count) || 6));
    try {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(el, 0, 0, 48, 48);
      const d = ctx.getImageData(0, 0, 48, 48).data;
      const pts = [];
      for (let i = 0; i < d.length; i += 4) pts.push([d[i], d[i + 1], d[i + 2]]);
      const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
      const centers = [pts.reduce((a, b) => (a[0] + a[1] + a[2] <= b[0] + b[1] + b[2] ? a : b)).slice()];
      const near = pts.map(p => d2(p, centers[0]));
      while (centers.length < k) {
        let best = 0;
        for (let i = 1; i < pts.length; i++) if (near[i] > near[best]) best = i;
        if (!near[best]) break;
        centers.push(pts[best].slice());
        for (let i = 0; i < pts.length; i++) near[i] = Math.min(near[i], d2(pts[i], pts[best]));
      }
      for (let iter = 0; iter < 8; iter++) {
        const sums = centers.map(() => [0, 0, 0, 0]);
        for (const p of pts) {
          let bi = 0;
          for (let j = 1; j < centers.length; j++) if (d2(p, centers[j]) < d2(p, centers[bi])) bi = j;
          const s = sums[bi];
          s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
        }
        sums.forEach((s, j) => { if (s[3]) centers[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
      }
      const hex = c3 => '#' + c3.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
      const colors = centers.map(hex).sort((a, b) => luma(a) - luma(b));
      while (colors.length < 2) colors.push(colors[0] === '#ffffff' ? '#000000' : '#ffffff');
      return colors;
    } catch (e) {
      return ['#000000', '#ffffff'];
    }
  }

  function paletteFor(el) {
    if (Array.isArray(look.colors) && look.colors.length >= 2) return look.colors.slice(0, 16);
    const id = look.palette || effect.palette || 'mono';
    if (id === 'original') return null;
    if (id === 'custom') return Array.isArray(look.custom) && look.custom.length >= 2 ? look.custom.slice(0, 16) : ['#000000', '#ffffff'];
    if (id === 'auto') return autoPalette(el, look.autoCount);
    const p = FX_PALETTES.find(x => x.id === id) || FX_PALETTES[0];
    return p.colors || null;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function start(canvas) {
    const src = canvas.getAttribute('data-fx-image');
    if (!src) return;
    let img;
    try { img = await loadImage(src); } catch (e) { return; }
    let engine;
    try { engine = new FxEngine(canvas); } catch (e) { return; } // no WebGL2 – the photo stays as it is
    const program = engine.compile(effect.source);
    if (!program || !program.ok) return;

    // Keep the texture small: the frame is never drawn larger than MAX_SIDE anyway.
    let el = img;
    let w = img.naturalWidth || 1;
    let h = img.naturalHeight || 1;
    const max = Math.min(MAX_SIDE, engine.maxSize || MAX_SIDE);
    if (Math.max(w, h) > max) {
      const s = max / Math.max(w, h);
      el = document.createElement('canvas');
      el.width = Math.max(1, Math.round(w * s));
      el.height = Math.max(1, Math.round(h * s));
      el.getContext('2d').drawImage(img, 0, 0, el.width, el.height);
      w = el.width;
      h = el.height;
    }
    engine.setSource(el);
    if (getComputedStyle(canvas).objectFit === 'fill') canvas.style.objectFit = 'cover';

    const design = fxDesignSize(w, h);
    const lookNow = { palette: paletteFor(el), adjust, finish };
    const animated = moves() && !reduceMotion;
    const t0 = performance.now();
    let raf = 0;
    let visible = true;
    let lost = false;

    // Rendered at the photo's aspect ratio, as large as the box shows it (object-fit: cover crops the rest).
    function outSize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const cover = Math.max((r.width || w) / w, (r.height || h) / h) * dpr;
      const k = Math.min(1, MAX_SIDE / Math.max(w * cover, h * cover));
      return { width: Math.max(16, Math.round(w * cover * k)), height: Math.max(16, Math.round(h * cover * k)) };
    }

    function frame(now) {
      raf = 0;
      if (lost) return;
      let ok = false;
      try {
        ok = engine.render({ program, effect, params, layers: [], look: lookNow, out: outSize(), design, time: ((now || performance.now()) - t0) / 1000 });
      } catch (e) {
        ok = false;
      }
      if (ok) canvas.classList.add('is-live');
      if (ok && animated && visible) raf = requestAnimationFrame(frame);
    }
    const kick = () => { if (!raf && !lost) raf = requestAnimationFrame(frame); };

    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      lost = true;
      canvas.classList.remove('is-live');
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries.some(en => en.isIntersecting);
        if (visible) kick();
      }, { rootMargin: '120px' }).observe(canvas);
    }
    if ('ResizeObserver' in window) {
      let last = '';
      new ResizeObserver(() => {
        const r = canvas.getBoundingClientRect();
        const key = Math.round(r.width) + 'x' + Math.round(r.height);
        if (key !== last) { last = key; kick(); }
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      } else kick();
    });
    kick();
  }

  canvases.forEach(c => { start(c); });
})();
