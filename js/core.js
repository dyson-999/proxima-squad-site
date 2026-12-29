/* =====================================================================
   PROXIMA SQUAD — core runtime
   Visibility-gated RAF loop · scroll progress · brand vector helpers ·
   scramble text · pixel mosaic · procedural WebAudio
   ===================================================================== */
(function () {
  "use strict";
  const PX = (window.PX = window.PX || {});
  const CFG = window.PROXIMA_CONFIG;
  const BRAND = window.PROXIMA_BRAND;

  /* ---------------- math ---------------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
  PX.m = { clamp, lerp, range, smooth, easeOutCubic, easeInOutCubic, damp };
  PX.dpr = (max = 2) => Math.min(window.devicePixelRatio || 1, max);
  PX.pad = (n, l = 2) => String(Math.floor(Math.abs(n))).padStart(l, "0");
  PX.isTouch = matchMedia("(hover: none)").matches;
  PX.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* seeded RNG */
  PX.rng = function (seed) {
    let s = (seed * 9301 + 49297) % 233280 || 1;
    return function () {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      return ((s >>> 0) % 100000) / 100000;
    };
  };

  /* ---------------- state ---------------- */
  PX.state = { scrollY: window.scrollY, vh: window.innerHeight, vw: window.innerWidth, velocity: 0, mouse: { x: 0, y: 0, sx: 0, sy: 0 }, time: 0 };
  let lastScroll = window.scrollY;
  window.addEventListener("scroll", () => { PX.state.scrollY = window.scrollY; }, { passive: true });
  window.addEventListener("resize", () => { PX.state.vh = window.innerHeight; PX.state.vw = window.innerWidth; resizeHandlers.forEach((f) => f()); });
  window.addEventListener("pointermove", (e) => {
    PX.state.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    PX.state.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });
  const resizeHandlers = [];
  PX.onResize = (f) => resizeHandlers.push(f);

  /* ---------------- visibility-gated loop ----------------
     Each ticker is bound to an element; an IntersectionObserver flips it
     on/off so off-screen WebGL + 2D canvas loops stop rendering entirely. */
  const tickers = [];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      tickers.forEach((t) => { if (t.el === en.target) { t.visible = en.isIntersecting; if (t.onVisibility) t.onVisibility(t.visible); } });
    });
  }, { rootMargin: "15% 0px 15% 0px", threshold: 0 });
  PX.addTicker = function (el, fn, onVisibility) {
    const t = { el, fn, visible: !el, onVisibility };
    tickers.push(t);
    if (el) io.observe(el);
    return t;
  };
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    PX.state.time += dt;
    const sy = PX.state.scrollY;
    PX.state.velocity = damp(PX.state.velocity, (sy - lastScroll) / Math.max(dt, 0.001), 10, dt);
    lastScroll = sy;
    const ms = PX.state.mouse;
    ms.sx = damp(ms.sx, ms.x, 4, dt); ms.sy = damp(ms.sy, ms.y, 4, dt);
    for (let i = 0; i < tickers.length; i++) { const t = tickers[i]; if (t.visible) t.fn(PX.state.time, dt); }
    requestAnimationFrame(frame);
  }
  PX.startLoop = () => requestAnimationFrame(frame);

  /* ---------------- pinned scroll progress ---------------- */
  PX.progress = function (el) {
    const r = el.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total <= 0 ? 0 : clamp(-r.top / total);
  };
  PX.scrollToProgress = function (el, p) {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const total = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + total * clamp(p) + 1, behavior: "smooth" });
  };
  PX.scrollToId = function (id) {
    const el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
  };

  /* ---------------- brand vector helpers ---------------- */
  PX.wordPath = new Path2D(BRAND.wordmark.d);
  PX.markPath = new Path2D(BRAND.mark.d);
  PX.wordmarkSVG = function (label = "Proxima Squad") {
    return `<span class="wm" role="img" aria-label="${label}"><svg viewBox="0 0 ${BRAND.wordmark.w} ${BRAND.wordmark.h}" preserveAspectRatio="xMinYMid meet"><path fill="currentColor" fill-rule="evenodd" d="${BRAND.wordmark.d}"/></svg></span>`;
  };
  PX.markSVG = function () {
    return `<span class="mk" role="img" aria-label="Proxima Squad emblem"><svg viewBox="0 0 ${BRAND.mark.w} ${BRAND.mark.h}"><path fill="currentColor" d="${BRAND.mark.d}"/></svg></span>`;
  };
  /* draw the official wordmark at (x,y) with a given width (aspect preserved) */
  PX.drawWordmark = function (ctx, x, y, width, color) {
    const s = width / BRAND.wordmark.w;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = color; ctx.fill(PX.wordPath, "evenodd"); ctx.restore();
    return BRAND.wordmark.h * s;
  };
  PX.drawMark = function (ctx, x, y, height, color) {
    const s = height / BRAND.mark.h;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = color; ctx.fill(PX.markPath); ctx.restore();
    return BRAND.mark.w * s;
  };
  PX.WORD_RATIO = BRAND.wordmark.w / BRAND.wordmark.h;
  PX.MARK_RATIO = BRAND.mark.w / BRAND.mark.h;

  /* ---------------- scramble cypher text ---------------- */
  const GLYPHS = "▮▯/\\<>_-+*#=01ABCDEFXYZ";
  PX.scramble = function (el, text, opts = {}) {
    const dur = opts.duration || 900;
    const start = performance.now();
    const from = el.textContent;
    const len = Math.max(from.length, text.length);
    if (el._scr) cancelAnimationFrame(el._scr);
    const step = (now) => {
      const t = clamp((now - start) / dur);
      let out = "";
      for (let i = 0; i < len; i++) {
        const reveal = i / len;
        if (t >= reveal * 0.75 + 0.25) out += text[i] || "";
        else if (t >= reveal * 0.75) out += text[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        else out += from[i] || "";
      }
      el.textContent = out;
      if (t < 1) el._scr = requestAnimationFrame(step); else el.textContent = text;
    };
    el._scr = requestAnimationFrame(step);
  };

  /* ---------------- pixel mosaic ----------------
     Draws `src` onto ctx downsampled to `cells` columns (nearest-neighbour),
     cells >= src width means crisp. */
  const tmp = document.createElement("canvas");
  const tctx = tmp.getContext("2d");
  PX.drawMosaic = function (ctx, src, cells) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.imageSmoothingEnabled = true;
    if (cells >= W * 0.5) { ctx.clearRect(0, 0, W, H); ctx.drawImage(src, 0, 0, W, H); return; }
    const cw = Math.max(1, Math.round(cells));
    const ch = Math.max(1, Math.round(cells * (H / W)));
    tmp.width = cw; tmp.height = ch;
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(src, 0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(tmp, 0, 0, cw, ch, 0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
  };
  /* resolution ladder used by all pixel reveals: 3×3 → crisp */
  PX.MOSAIC_STEPS = [3, 6, 12, 24, 48, 96, 9999];

  /* ---------------- canvas sizing helper ---------------- */
  PX.fitCanvas = function (canvas, maxDpr = 2) {
    const r = canvas.getBoundingClientRect();
    const d = PX.dpr(maxDpr);
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return { w, h, d, cw: r.width, ch: r.height };
  };

  /* ---------------- procedural WebAudio ---------------- */
  const audio = { ctx: null, on: false, master: null, filter: null, amp: 0 };
  PX.audio = audio;
  function buildAudio() {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    const filter = ac.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420; filter.Q.value = 6; filter.connect(master);
    // drone: detuned saws + sub sine
    [[55, "sawtooth", 0.16], [55.4, "sawtooth", 0.16], [82.41, "triangle", 0.12], [27.5, "sine", 0.3]].forEach(([f, type, g]) => {
      const o = ac.createOscillator(); o.type = type; o.frequency.value = f;
      const gn = ac.createGain(); gn.gain.value = g; o.connect(gn); gn.connect(filter); o.start();
    });
    // slow LFO on the filter
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = ac.createGain(); lfoG.gain.value = 180; lfo.connect(lfoG); lfoG.connect(filter.frequency); lfo.start();
    // airy noise bed
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ac.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.7;
    const ng = ac.createGain(); ng.gain.value = 0.025; noise.connect(bp); bp.connect(ng); ng.connect(master); noise.start();
    audio.ctx = ac; audio.master = master; audio.filter = filter;
  }
  audio.toggle = function () {
    if (!audio.ctx) buildAudio();
    audio.on = !audio.on;
    const t = audio.ctx.currentTime;
    if (audio.on) audio.ctx.resume();
    audio.master.gain.cancelScheduledValues(t);
    audio.master.gain.setTargetAtTime(audio.on ? (audio._ducked ? 0.03 : 0.22) : 0, t, 0.35);
    return audio.on;
  };
  audio.duck = function (isDucked) {
    audio._ducked = !!isDucked;
    if (!audio.on || !audio.ctx || !audio.master) return;
    const t = audio.ctx.currentTime;
    audio.master.gain.cancelScheduledValues(t);
    audio.master.gain.setTargetAtTime(audio._ducked ? 0.03 : 0.22, t, 0.22);
  };
  audio.blip = function (freq = 1320, len = 0.06, vol = 0.05) {
    if (!audio.on || !audio.ctx) return;
    const ac = audio.ctx, t = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "square"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
  };
  /* scroll velocity opens the filter — the drone reacts to motion */
  PX.addTicker(null, (t, dt) => {
    audio.amp = damp(audio.amp, audio.on ? 1 : 0, 3, dt);
    if (audio.on && audio.filter) {
      const v = Math.min(1, Math.abs(PX.state.velocity) / 3000);
      audio.filter.frequency.setTargetAtTime(380 + v * 1600, audio.ctx.currentTime, 0.12);
    }
  });

  /* ---------------- misc ---------------- */
  PX.el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  PX.$ = (s, r = document) => r.querySelector(s);
  PX.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  PX.cfg = CFG;
  PX.C = CFG.brand.colors;
})();
