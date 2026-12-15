/**
 * Falling Snow (Rough.js hand-drawn style)
 * Hand-drawn hexagonal snowflakes drifting down.
 *
 * A small button in the top-right corner stops the snow (remembered in localStorage).
 * At the end of the post a winter scene waits: a low drift and a snowman that slowly
 * gets buried. It is drawn even when the snow is stopped or motion is reduced.
 *
 * Inside the box, moving the pointer makes wind and pushes nearby flakes aside,
 * and a click or tap drops a new flake with a design of its own.
 * When the box sits in a post (.post-content), a few flakes spill out of its
 * bottom and drift faintly behind the text, and snow settles into a small drift
 * below the end of the post. Nothing of this runs with reduced motion.
 *
 * Parameters (JSON, all optional):
 *   count  number of flakes (default: scales with the container area)
 *   seed   integer seed, so the same flakes appear on every load (default 2026)
 *   still  true renders a single frame and does not animate (used for the cover image)
 *   theme  "light" or "dark" to force a palette (default: follow the page)
 *   spill  false keeps all flakes inside the box (default true)
 *   settle false disables the drift at the end of the post (default true)
 */
(function() {
  'use strict';

  window.registerAnimation('falling-snow', function(container, params) {
    params = params || {};

    // Rough.js is loaded with `defer` from a CDN and may not be ready yet.
    if (typeof rough === 'undefined') {
      let tries = 0;
      const wait = setInterval(function() {
        if (typeof rough !== 'undefined') {
          clearInterval(wait);
          start(container, params);
        } else if (++tries > 100) {
          clearInterval(wait);
        }
      }, 100);
      return;
    }
    start(container, params);
  });

  // Small deterministic PRNG (mulberry32), so flakes look the same on every load.
  function prng(seed) {
    let a = seed >>> 0;
    return function() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function isDark(params) {
    if (params.theme === 'dark') return true;
    if (params.theme === 'light') return false;
    // PaperMod sets data-theme on <html> from the toggle, the saved preference or the OS.
    const theme = document.documentElement.dataset.theme;
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    return document.body.classList.contains('dark') ||
      window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function palette(dark) {
    return {
      background: dark ? '#1e1e1e' : '#f5f5f5',
      flake: dark ? '#dbe9f6' : '#5b7fa6',
      drift: dark ? '#2b3440' : '#e8f0f8',
      cap: dark ? '#eef4fa' : '#ffffff'
    };
  }

  // Draw one snowflake design into its own canvas (a sprite), once.
  // Rough.js re-randomizes every draw, so redrawing each frame would jitter.
  function makeSprite(seed, radius, color, dpr) {
    const rand = prng(seed);
    const pad = 6;
    const size = Math.ceil((radius + pad) * 2);
    const canvas = document.createElement('canvas');
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const rc = rough.canvas(canvas);
    const c = size / 2;
    const opts = {
      stroke: color,
      strokeWidth: radius > 18 ? 1.8 : 1.4,
      roughness: 1.1,
      bowing: 1.2,
      seed: Math.floor(rand() * 100000) + 1
    };

    // One design per flake, repeated on all six arms, like a real crystal.
    const branches = [];
    const branchCount = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < branchCount; i++) {
      branches.push({
        at: 0.3 + (i / branchCount) * 0.5 + rand() * 0.1,
        len: radius * (0.18 + rand() * 0.25) * (1 - i * 0.2),
        angle: Math.PI / 4 + (rand() - 0.5) * 0.35
      });
    }
    const tip = rand();
    const core = rand() < 0.4;

    for (let arm = 0; arm < 6; arm++) {
      const a = (Math.PI / 3) * arm - Math.PI / 2;
      const ex = c + Math.cos(a) * radius;
      const ey = c + Math.sin(a) * radius;
      rc.line(c, c, ex, ey, opts);

      branches.forEach(function(b) {
        const bx = c + Math.cos(a) * radius * b.at;
        const by = c + Math.sin(a) * radius * b.at;
        [-1, 1].forEach(function(side) {
          const ba = a + side * b.angle;
          rc.line(bx, by, bx + Math.cos(ba) * b.len, by + Math.sin(ba) * b.len, opts);
        });
      });

      if (tip < 0.3) {
        rc.circle(ex, ey, Math.max(3, radius * 0.16), opts);
      } else if (tip < 0.55) {
        [-1, 1].forEach(function(side) {
          const ba = a + side * 0.5;
          const l = radius * 0.16;
          rc.line(ex, ey, ex + Math.cos(ba) * l, ey + Math.sin(ba) * l, opts);
        });
      }
    }

    if (core) {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        pts.push([c + Math.cos(a) * radius * 0.22, c + Math.sin(a) * radius * 0.22]);
      }
      rc.polygon(pts, opts);
    }

    return { canvas: canvas, size: size };
  }

  function start(container, params) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let colors = palette(isDark(params));
    const rand = prng(Number.isFinite(params.seed) ? params.seed : 2026);

    const canvas = document.createElement('canvas');
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    // A handful of designs in three depth layers: far flakes are small, faint and slow.
    const layers = [
      { radius: [5, 8], speed: [12, 20], alpha: 0.45 },
      { radius: [9, 14], speed: [22, 34], alpha: 0.7 },
      { radius: [16, 26], speed: [36, 52], alpha: 1 }
    ];
    const designs = layers.map(function(layer) {
      const list = [];
      for (let i = 0; i < 6; i++) {
        list.push({
          seed: Math.floor(rand() * 1e9) + 1,
          radius: layer.radius[0] + rand() * (layer.radius[1] - layer.radius[0])
        });
      }
      return list;
    });
    // Flakes added by clicking get a design of their own.
    const customs = [];
    let sprites = null;
    function buildSprites() {
      sprites = designs.map(function(list) {
        return list.map(function(d) { return makeSprite(d.seed, d.radius, colors.flake, dpr); });
      });
      customs.forEach(function(c) { c.sprite = makeSprite(c.seed, c.radius, colors.flake, dpr); });
    }
    buildSprites();
    function spriteOf(f) {
      return f.custom ? f.custom.sprite : sprites[f.layer][f.design];
    }

    function newFlake(l, r) {
      const layer = layers[l];
      return {
        layer: l,
        design: Math.floor(r() * designs[l].length),
        x: 0,
        y: 0,
        speed: layer.speed[0] + r() * (layer.speed[1] - layer.speed[0]),
        sway: 8 + r() * 18,
        swayFreq: 0.3 + r() * 0.5,
        phase: r() * Math.PI * 2,
        rot: r() * Math.PI * 2,
        spin: (r() - 0.5) * 0.6,
        vx: 0,
        vy: 0
      };
    }
    function swayX(f, t) {
      return f.x + Math.sin(t * f.swayFreq + f.phase) * f.sway;
    }

    const count = Number.isFinite(params.count) ? params.count :
      Math.round(Math.min(90, Math.max(25, (width * height) / 9000)));
    let flakes = [];
    for (let i = 0; i < count; i++) {
      // More far flakes than near ones.
      const l = rand() < 0.45 ? 0 : (rand() < 0.65 ? 1 : 2);
      const f = newFlake(l, rand);
      f.x = rand() * width;
      f.y = rand() * height;
      flakes.push(f);
    }
    flakes.sort(function(a, b) { return a.layer - b.layer; });

    function drawFlake(c, f, x, y, t, alpha) {
      const s = spriteOf(f);
      c.save();
      c.globalAlpha = alpha;
      c.translate(x, y);
      c.rotate(f.rot + t * f.spin);
      c.drawImage(s.canvas, -s.size / 2, -s.size / 2, s.size, s.size);
      c.restore();
    }

    function drawBox(t) {
      ctx.fillStyle = colors.background;
      ctx.fillRect(0, 0, width, height);
      flakes.forEach(function(f) {
        drawFlake(ctx, f, swayX(f, t), f.y, t, f.ghost ? spillAlpha(f.ghost) : layers[f.layer].alpha);
      });
    }

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = !(params.still || reduceMotion);
    const host = container.closest('.post-content');
    const spillOn = animate && !!host && params.spill !== false;
    const settleOn = !params.still && !!host && params.settle !== false;

    // Stop/start state, remembered across pages. Reduced motion never runs.
    const STORAGE_KEY = 'falling-snow-stopped';
    const STOP_FADE = 0.4;  // seconds the flakes outside the box take to fade when stopping
    let stopped = false;
    if (animate) {
      try { stopped = localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { /* storage blocked */ }
    }
    let running = animate && !stopped;
    let stopping = false;
    let fadeLeft = 0;
    let raf = 0;
    let staticQueued = false;
    let last = null;
    let t = 0;
    let onThemeExtra = null;
    // The overlay is faint, so it is drawn at 1x however sharp the screen is.
    const ODPR = 1;
    const FRAME_MS = 32;     // ~30 fps cap
    let drawnKey = null;     // what the scene on the overlay looked like when last drawn
    let busy = false;        // set by updateOverlay: something still moves, keep the loop going

    // Follow the theme toggle and OS changes, unless a theme was forced.
    if (!params.theme) {
      const onThemeChange = function() {
        const next = palette(isDark(params));
        if (next.flake === colors.flake) return;
        colors = next;
        buildSprites();
        if (onThemeExtra) onThemeExtra();
        drawnKey = null;
        if (!running) {
          drawBox(t);
          redrawStatic();
        } else {
          wake();
        }
      };
      new MutationObserver(onThemeChange).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      new MutationObserver(onThemeChange).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', onThemeChange);
    }

    if (!animate && !settleOn) {
      drawBox(0);
      container.dataset.animationReady = 'true';
      return;
    }

    // ---- Interaction: wind from the pointer, new flakes on click ----------
    const WIND = 45;        // px/s at the box edges, for the nearest layer
    const PUSH_RADIUS = 70; // px around the pointer that flakes avoid
    let pointer = null;
    let wind = 0;
    let windTarget = 0;

    function local(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    if (animate) {
      canvas.addEventListener('pointermove', function(e) {
        pointer = local(e);
        windTarget = (pointer.x / width - 0.5) * 2 * WIND;
      });
      canvas.addEventListener('pointerleave', function() {
        pointer = null;
        windTarget = 0;
      });
      canvas.addEventListener('pointerdown', function(e) {
        if (!running || stopping) return;
        const p = local(e);
        if (customs.length >= 30) {
          const oldest = customs.shift();
          flakes = flakes.filter(function(f) { return f.custom !== oldest; });
        }
        const c = { seed: Math.floor(Math.random() * 1e9) + 1, radius: 14 + Math.random() * 10 };
        c.sprite = makeSprite(c.seed, c.radius, colors.flake, dpr);
        customs.push(c);
        const f = newFlake(2, Math.random);
        f.custom = c;
        f.x = p.x;
        f.y = p.y;
        f.phase = -t * f.swayFreq; // start the sway exactly at the pointer
        flakes.push(f);
      });
    }

    // ---- Stop button -----------------------------------------------------
    let button = null;
    function labelButton() {
      button.textContent = stopped ? '❄ Let it snow' : '❄ Stop snow';
      button.setAttribute('aria-pressed', stopped ? 'true' : 'false');
    }
    if (animate) {
      if (!document.getElementById('falling-snow-style')) {
        const style = document.createElement('style');
        style.id = 'falling-snow-style';
        style.textContent =
          '.falling-snow-toggle{position:absolute;top:8px;right:8px;z-index:2;margin:0;padding:3px 10px;' +
          'font:inherit;font-size:12px;line-height:1.5;color:var(--secondary,#666);background:var(--entry,#fff);' +
          'border:1px solid var(--border,#ccc);border-radius:999px;cursor:pointer;opacity:.5;' +
          'transition:opacity .2s,color .2s}' +
          '.falling-snow-toggle:hover,.falling-snow-toggle:focus-visible{opacity:1;color:var(--primary,#111)}' +
          '.falling-snow-toggle:focus-visible{outline:2px solid var(--primary,#111);outline-offset:2px}';
        document.head.appendChild(style);
      }
      if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'falling-snow-toggle';
      labelButton();
      button.addEventListener('click', function() { setStopped(!stopped); });
      container.appendChild(button);
    }

    function setStopped(value) {
      stopped = value;
      try {
        if (value) localStorage.setItem(STORAGE_KEY, '1');
        else localStorage.removeItem(STORAGE_KEY);
      } catch (e) { /* storage blocked */ }
      labelButton();
      if (value) {
        if (running && !stopping) {
          stopping = true;
          fadeLeft = STOP_FADE;
        }
      } else {
        stopping = false;
        running = true;
        last = null; // no time jump after the pause
        // Flakes that were straddling the bottom edge get their twin back.
        flakes.forEach(function(f) {
          if (f.ghost && f.ghost.attached && loose.indexOf(f.ghost) < 0 && loose.length < MAX_LOOSE) loose.push(f.ghost);
        });
        if (!raf) raf = requestAnimationFrame(tick);
      }
    }

    // ---- Integration: spill out of the box, settle at the end of the post --
    const loose = [];        // flakes outside the box, in page coordinates
    const MAX_LOOSE = 80;
    let overlay = null;
    let octx = null;
    let overlayDirty = false;

    // The winter scene at the end of the post.
    const SNOW = { w: 56, h: 68, cx: 28, feet: 66, sink: 3, height: 62 };
    const SNOW_PAD = SNOW.height + 10; // room below the last paragraph
    if (settleOn) {
      const basePad = parseFloat(getComputedStyle(host).paddingBottom) || 0;
      host.style.paddingBottom = (basePad + SNOW_PAD) + 'px';
    }

    if (spillOn || settleOn) {
      // One fixed, click-through canvas behind the text of the page.
      overlay = document.createElement('canvas');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:-1;';
      document.body.appendChild(overlay);
      octx = overlay.getContext('2d');
      const resize = function() {
        const w = document.documentElement.clientWidth;
        const h = window.innerHeight;
        overlay.width = w * ODPR;
        overlay.height = h * ODPR;
        overlay.style.width = w + 'px';
        overlay.style.height = h + 'px';
        octx.setTransform(ODPR, 0, 0, ODPR, 0, 0);
        octx.imageSmoothingQuality = 'high';
        drawnKey = null;
        poke();
      };
      window.addEventListener('resize', resize, { passive: true });
      resize();
      if (settleOn) {
        window.addEventListener('scroll', poke, { passive: true });
        if (window.ResizeObserver) new ResizeObserver(poke).observe(host);
        window.addEventListener('load', poke);
      }
      // Also wake up when the box or the end of the post comes into view.
      if (window.IntersectionObserver) {
        const io = new IntersectionObserver(poke);
        io.observe(container);
        io.observe(host);
      }
    }

    // When the animation is not running (stopped, reduced motion) the overlay is only
    // repainted when something changes: scroll, resize, theme.
    // The loop sleeps when nothing moves. Scroll, resize, visibility and theme changes wake it.
    function wake() {
      if (!running || raf) return;
      last = null; // no time jump after the sleep
      raf = requestAnimationFrame(tick);
    }
    function poke() {
      if (running) wake();
      else redrawStatic();
    }
    function redrawStatic() {
      if (running || staticQueued || !overlay) return;
      staticQueued = true;
      requestAnimationFrame(function() {
        staticQueued = false;
        if (!running) updateOverlay(0, container.getBoundingClientRect());
      });
    }

    // When a flake touches the bottom edge, a twin starts on the page canvas behind
    // the box. It follows the flake exactly until the flake has fully left the box,
    // so the box draws the part above the edge and the page the part below.
    // Most twins fade out within a few centimetres, about a third drift on.
    function startSpill(f) {
      if (!spillOn || loose.length >= MAX_LOOSE) return;
      const g = Object.assign({}, f);
      g.ghost = null;
      g.attached = true;
      g.fade = true;
      g.alpha = layers[f.layer].alpha;
      g.long = !!f.custom || Math.random() < 0.35;
      g.fadeDist = g.long ? window.innerHeight * 0.9 : 50 + Math.random() * 60;
      f.ghost = g;
      loose.push(g);
    }
    function syncSpill(f, boxRect) {
      const g = f.ghost;
      g.x = boxRect.left + window.scrollX + f.x;
      g.y = boxRect.top + window.scrollY + f.y;
      g.edgeY = boxRect.bottom + window.scrollY;
      g.r = spriteOf(f).size / 2 - 6;
      g.vx = f.vx;
    }

    // Outside the box, flakes must never compete with the text: they fade from the
    // moment they touch the bottom edge and are at most TEXT_ALPHA when they reach
    // the first line below the box. The part still inside the box fades the same way.
    const TEXT_ALPHA = 0.2;
    let textGap = 40;
    function spillAlpha(g) {
      const d = Math.max(0, g.y + g.r - g.edgeY); // how far the flake's bottom is past the edge
      let a = 1 - Math.min(1, d / textGap) * (1 - TEXT_ALPHA);
      if (g.long) a *= Math.max(0, 1 - d / g.fadeDist);
      else a *= Math.max(0, 1 - Math.max(0, d - textGap) / 40);
      return g.alpha * a;
    }

    // The drift: a height profile along the bottom of the post, bumpy from the start.
    const BIN = 6;
    const DRIFT_MAX = 10;     // how high snow piles up in the open
    const SNOW_CAP = 12;      // ... and around the snowman's feet
    const DRIFT_TOP = SNOW_CAP + 2;
    const SNOWMAN_AT = 0.8;   // share of the width
    let drift = null;
    let driftDirty = true;
    let driftCanvas = null;
    let driftAny = settleOn;
    let lastDriftDraw = 0;
    let feedAcc = 0;
    let hostWidthCached = 0;

    function baseHeight(i) {
      const r = prng(1000 + i)();
      const h = 5.5 + 1.1 * Math.sin(i * 0.31 + 1.3) + 0.7 * Math.sin(i * 0.83 + 0.4) + (r - 0.5) * 0.9;
      return Math.max(4, Math.min(7, h));
    }
    function capAt(i, w) {
      const dx = i * BIN - w * SNOWMAN_AT;
      return DRIFT_MAX + (SNOW_CAP - DRIFT_MAX) * Math.exp(-(dx / 45) * (dx / 45));
    }

    function ensureDrift(hostRect) {
      const w = Math.round(hostRect.width);
      if (drift && w === hostWidthCached) return;
      hostWidthCached = w;
      const old = drift;
      drift = new Float32Array(Math.ceil(w / BIN) + 1);
      for (let i = 0; i < drift.length; i++) drift[i] = old && i < old.length ? old[i] : baseHeight(i);
      driftCanvas = document.createElement('canvas');
      driftCanvas.width = w * dpr;
      driftCanvas.height = (DRIFT_TOP + 8) * dpr;
      driftDirty = true;
    }

    function land(xInHost) {
      const center = xInHost / BIN;
      const spread = 3;
      for (let i = Math.floor(center - spread); i <= Math.ceil(center + spread); i++) {
        if (i < 0 || i >= drift.length) continue;
        const d = (i - center) / spread;
        drift[i] = Math.max(drift[i], Math.min(capAt(i, hostWidthCached), drift[i] + 1.6 * Math.exp(-d * d * 2)));
      }
      driftDirty = true;
    }

    function renderDrift() {
      const dc = driftCanvas.getContext('2d');
      dc.setTransform(dpr, 0, 0, dpr, 0, 0);
      dc.clearRect(0, 0, driftCanvas.width, driftCanvas.height);
      const rc = rough.canvas(driftCanvas);
      const base = DRIFT_TOP + 6;
      const pts = [];
      for (let k = 0; k < drift.length; k++) pts.push([k * BIN, base - drift[k]]);
      dc.beginPath();
      dc.moveTo(pts[0][0], base);
      pts.forEach(function(p) { dc.lineTo(p[0], p[1]); });
      dc.lineTo(pts[pts.length - 1][0], base);
      dc.closePath();
      dc.fillStyle = colors.drift;
      dc.fill();
      rc.curve(pts, { stroke: colors.flake, strokeWidth: 1.2, roughness: 0.7, bowing: 0.5, seed: 7 });
      driftDirty = false;
    }

    // The snowman: drawn once into a sprite, since rough.js re-randomizes every draw.
    // Coordinates are in sprite pixels; the feet end at y = SNOW.feet.
    let snowman = null;
    function makeSnowman() {
      const canvas = document.createElement('canvas');
      canvas.width = SNOW.w * dpr;
      canvas.height = SNOW.h * dpr;
      const c = canvas.getContext('2d');
      c.scale(dpr, dpr);
      const rc = rough.canvas(canvas);
      const line = colors.flake;
      const body = { stroke: line, strokeWidth: 1.5, roughness: 1, bowing: 1, fill: colors.drift, fillStyle: 'solid' };
      rc.circle(28, 53, 26, Object.assign({ seed: 11 }, body));
      rc.circle(28, 33.5, 19, Object.assign({ seed: 12 }, body));
      rc.circle(28, 20, 14, Object.assign({ seed: 13 }, body));
      // sticks for arms
      const stick = { stroke: line, strokeWidth: 1.5, roughness: 0.8, seed: 21 };
      rc.line(19, 31, 6, 23, stick);
      rc.line(10, 25, 7, 29, Object.assign({}, stick, { seed: 22, strokeWidth: 1.2 }));
      rc.line(37, 31, 50, 24, Object.assign({}, stick, { seed: 23 }));
      rc.line(45, 26.5, 48, 21, Object.assign({}, stick, { seed: 24, strokeWidth: 1.2 }));
      // hat
      const dark = isDark(params);
      const hat = {
        stroke: dark ? '#c8cfd6' : '#2a2e34', fill: dark ? '#14181d' : '#3a3f47', fillStyle: 'solid',
        strokeWidth: 1.4, roughness: 0.8
      };
      rc.rectangle(22, 4, 12, 11, Object.assign({ seed: 31 }, hat));
      rc.rectangle(17, 14, 22, 3, Object.assign({ seed: 32 }, hat));
      // face and buttons
      const dot = { stroke: line, fill: line, fillStyle: 'solid', strokeWidth: 1, roughness: 0.4 };
      rc.circle(25.2, 19, 2, Object.assign({ seed: 41 }, dot));
      rc.circle(30.8, 19, 2, Object.assign({ seed: 42 }, dot));
      rc.circle(28, 31, 2.2, Object.assign({ seed: 43 }, dot));
      rc.circle(28, 37, 2.2, Object.assign({ seed: 44 }, dot));
      rc.polygon([[28, 21.6], [37, 23.4], [28, 25.2]], {
        stroke: '#d9701a', fill: '#f58a1f', fillStyle: 'solid', strokeWidth: 1, roughness: 0.5, seed: 45
      });
      return canvas;
    }

    // Surfaces that collect a little snow, as segments in sprite pixels.
    const surfaces = [
      { xa: 22, ya: 4, xb: 34, yb: 4, max: 3.5, cap: 0 },    // top of the hat
      { xa: 17, ya: 14, xb: 22, yb: 14, max: 2.5, cap: 0 },  // brim, left
      { xa: 34, ya: 14, xb: 39, yb: 14, max: 2.5, cap: 0 },  // brim, right
      { xa: 6, ya: 23, xb: 19, yb: 31, max: 2, cap: 0 },     // arm, left
      { xa: 37, ya: 31, xb: 50, yb: 24, max: 2, cap: 0 }     // arm, right
    ];

    function drawCap(c, s, ox, oy) {
      if (s.cap < 0.15) return;
      const top = [];
      const bottom = [];
      const n = 8;
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const x = ox + s.xa + (s.xb - s.xa) * u;
        const y = oy + s.ya + (s.yb - s.ya) * u;
        const th = s.cap * (0.3 + 0.7 * Math.sin(Math.PI * u));
        top.push([x, y - th - 0.5]);
        bottom.push([x, y + 0.3]);
      }
      c.beginPath();
      c.moveTo(top[0][0], top[0][1]);
      top.forEach(function(p) { c.lineTo(p[0], p[1]); });
      for (let k = n; k >= 0; k--) c.lineTo(bottom[k][0], bottom[k][1]);
      c.closePath();
      c.fillStyle = colors.cap;
      c.fill();
      c.lineWidth = 0.8;
      c.strokeStyle = colors.flake;
      c.globalAlpha = 0.7;
      c.stroke();
      c.globalAlpha = 1;
    }

    onThemeExtra = function() { driftDirty = true; snowman = null; };

    function updateOverlay(dt, boxRect) {
      if (!overlay) return;
      const sx = window.scrollX;
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const live = running && !stopping;
      const fadeScale = stopping ? Math.max(0, fadeLeft / STOP_FADE) : 1;
      const hostRect = host.getBoundingClientRect();
      const settleY = hostRect.bottom + sy;               // page coordinates, bottom of the padding
      const hostLeft = hostRect.left + sx;
      const settleVisible = settleOn && settleY > sy + 40 && settleY < sy + vh;
      const snowX = hostRect.width * SNOWMAN_AT;          // centre of the snowman, in the host
      const spriteTop = settleY - SNOW.feet - SNOW.sink;  // page y of the sprite's top edge

      if (settleOn) ensureDrift(hostRect);

      // While the end of the post is on screen, a little snow falls towards it.
      if (live && settleVisible && loose.length < MAX_LOOSE) {
        feedAcc += dt * 1.5;
        while (feedAcc >= 1) {
          feedAcc -= 1;
          // Start a little above the end, fading in, so the drift grows while you read the last lines.
          const g = newFlake(Math.random() < 0.6 ? 0 : 1, Math.random);
          g.x = Math.random() < 0.25 ?
            hostLeft + snowX + (Math.random() - 0.5) * 90 :
            hostLeft + Math.random() * hostRect.width;
          g.y = Math.max(sy + 10, boxRect.bottom + sy, settleY - 120 - Math.random() * 220);
          g.alpha = Math.min(TEXT_ALPHA, layers[g.layer].alpha * 0.4);
          g.fade = false;
          g.born = t;
          loose.push(g);
        }
      }

      for (let i = loose.length - 1; i >= 0; i--) {
        const g = loose[i];
        if (live && !g.attached) {
          g.y += g.speed * dt;
          g.x += (g.vx || 0) * dt;
          g.vx = (g.vx || 0) * Math.exp(-3 * dt);
        }
        let gone = g.y > sy + vh + 40;
        if (g.fade) {
          g.a = spillAlpha(g);
          if (live && !g.attached && g.a <= 0.01) gone = true;
        } else {
          g.a = g.alpha * Math.min(1, (t - g.born) / 0.8);
        }
        if (live && settleOn && !gone) {
          const x = swayX(g, t) - hostLeft;
          if (x >= 0 && x <= hostRect.width) {
            // Snow that lands on the snowman stays on him, a little at a time.
            const lx = x - (snowX - SNOW.cx);
            for (let k = 0; k < surfaces.length; k++) {
              const s = surfaces[k];
              if (lx < Math.min(s.xa, s.xb) - 6 || lx > Math.max(s.xa, s.xb) + 6) continue;
              const u = Math.max(0, Math.min(1, (lx - s.xa) / (s.xb - s.xa)));
              const yl = spriteTop + s.ya + (s.yb - s.ya) * u;
              if (g.y >= yl && g.y < yl + 14) {
                s.cap = Math.min(s.max, s.cap + 0.6);
                gone = true;
                break;
              }
            }
            if (!gone) {
              const h = drift[Math.min(drift.length - 1, Math.max(0, Math.round(x / BIN)))];
              if (g.y >= settleY - h) {
                land(x);
                gone = true;
              }
            }
          }
        }
        if (gone) loose.splice(i, 1);
      }

      const sceneOnScreen = settleOn && settleY + 20 > sy && settleY - SNOW.height - DRIFT_TOP < sy + vh;
      // Frames are only needed while a flake moves, snow is being fed, or the drift is catching up.
      busy = loose.some(function(g) { return !g.attached; }) ||
        (live && settleVisible) || (sceneOnScreen && driftDirty);
      if (!loose.length && !sceneOnScreen) {
        if (overlayDirty) {
          octx.clearRect(0, 0, overlay.width, overlay.height);
          overlayDirty = false;
        }
        drawnKey = null;
        return;
      }

      // Nothing loose and the scene looks as it did: leave the overlay alone.
      let key = null;
      if (!loose.length && !driftDirty && overlayDirty) {
        key = [hostRect.left, hostRect.width, settleY - sy, snowX, colors.flake, surfaces.map(function(s) { return s.cap; }).join()].join('|');
        if (key === drawnKey) return;
      }

      octx.clearRect(0, 0, overlay.width / ODPR, overlay.height / ODPR);
      loose.forEach(function(g) {
        drawFlake(octx, g, swayX(g, t) - sx, g.y - sy, t, g.a * fadeScale);
      });
      if (sceneOnScreen) {
        if (!snowman) snowman = makeSnowman();
        const ox = hostRect.left + snowX - SNOW.cx;
        const oy = spriteTop - sy;
        octx.drawImage(snowman, ox, oy, SNOW.w, SNOW.h);
        const now = performance.now();
        if (driftDirty && (!running || now - lastDriftDraw > 200)) {
          renderDrift();
          lastDriftDraw = now;
        }
        octx.drawImage(driftCanvas, hostRect.left, settleY - sy - (DRIFT_TOP + 6), hostRect.width, DRIFT_TOP + 8);
        surfaces.forEach(function(s) { drawCap(octx, s, ox, oy); });
      }
      overlayDirty = true;
      drawnKey = loose.length || driftDirty ? null : [hostRect.left, hostRect.width, settleY - sy, snowX, colors.flake, surfaces.map(function(s) { return s.cap; }).join()].join('|');
    }

    // ---- Main loop ----------------------------------------------------------
    function finishStop() {
      running = false;
      stopping = false;
      loose.length = 0;
      updateOverlay(0, container.getBoundingClientRect());
    }

    function tick(now) {
      raf = 0;
      if (!running) return;
      if (last !== null && now - last < FRAME_MS) {
        raf = requestAnimationFrame(tick); // too soon: skip this frame, keep the clock
        return;
      }
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.1);
      last = now;

      const boxRect = container.getBoundingClientRect();

      if (stopping) {
        // The box keeps its frame; the flakes outside fade away where they are.
        fadeLeft -= dt;
        if (fadeLeft <= 0) {
          finishStop();
          return;
        }
        updateOverlay(0, boxRect);
        raf = requestAnimationFrame(tick);
        return;
      }

      t += dt;
      const boxVisible = boxRect.bottom > 0 && boxRect.top < window.innerHeight;

      if (spillOn) {
        const fig = container.closest('figure') || container;
        const next = fig.nextElementSibling;
        textGap = next ? Math.max(10, next.getBoundingClientRect().top - boxRect.bottom) : 40;
      }

      if (boxVisible) {
        wind += (windTarget - wind) * Math.min(1, dt * 2);
        const damp = Math.exp(-3 * dt);
        const keep = [];
        flakes.forEach(function(f) {
          const depth = (f.layer + 1) / 3;
          if (pointer) {
            const dx = swayX(f, t) - pointer.x;
            const dy = f.y - pointer.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < PUSH_RADIUS && d > 0.1) {
              const push = (1 - d / PUSH_RADIUS) * 900 * depth * dt;
              f.vx += (dx / d) * push;
              f.vy += (dy / d) * push;
            }
          }
          f.vx *= damp;
          f.vy *= damp;
          f.x += (wind * depth + f.vx) * dt;
          f.y += (f.speed + f.vy) * dt;

          const margin = spriteOf(f).size;
          if (f.x < -margin) f.x += width + 2 * margin;
          else if (f.x > width + margin) f.x -= width + 2 * margin;

          if (!f.ghost && f.y + margin / 2 > height) startSpill(f);
          if (f.ghost) syncSpill(f, boxRect);

          if (f.y - margin / 2 > height) {
            if (f.ghost) {
              f.ghost.attached = false;
              f.ghost = null;
            }
            if (f.custom) {
              customs.splice(customs.indexOf(f.custom), 1);
              return; // clicked flakes fall once and leave the box
            }
            f.y = -margin;
            f.x = Math.random() * width;
            f.vx = 0;
            f.vy = 0;
          }
          keep.push(f);
        });
        flakes = keep;
        drawBox(t);
      }

      updateOverlay(dt, boxRect);
      // Sleep when the box is off screen and nothing outside it moves.
      if (boxVisible || busy) raf = requestAnimationFrame(tick);
    }

    drawBox(0);
    container.dataset.animationReady = 'true';
    if (running) raf = requestAnimationFrame(tick);
    else redrawStatic();
  }
})();
