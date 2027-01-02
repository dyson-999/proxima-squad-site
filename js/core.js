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
  PX.isMobile = () => (window.innerWidth <= 760 || (PX.isTouch && window.innerWidth <= 900));
  PX.glDpr = () => PX.dpr(PX.isMobile() ? 1.0 : 1.5);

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
    let initVis = !el;
    if (el) {
      const r = el.getBoundingClientRect();
      const pad = window.innerHeight * 0.15;
      initVis = r.bottom >= -pad && r.top <= window.innerHeight + pad;
    }
    const t = { el, fn, visible: initVis, onVisibility };
    tickers.push(t);
    if (el) io.observe(el);
    return t;
  };
  PX.lazyMount = function (el, fn, rootMargin) {
    if (!el || typeof fn !== "function") return;
    let done = false;
    const run = () => {
      if (done) return;
      done = true;
      try { fn(); } catch (err) { console.warn("[PX] lazyMount skipped:", err); }
    };
    if (!("IntersectionObserver" in window)) { run(); return; }
    const obs = new IntersectionObserver((entries) => {
      for (let i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          obs.disconnect();
          run();
          break;
        }
      }
    }, { rootMargin: rootMargin || "700px 0px 700px 0px", threshold: 0 });
    obs.observe(el);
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
    for (let i = 0; i < tickers.length; i++) {
      const t = tickers[i];
      if (!t.visible) continue;
      try { t.fn(PX.state.time, dt); } catch (_) {}
    }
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

  /* ---------------- Deep Space Velvet Pad (Scroll-Synced) + PS5 Lobby UI Audio ---------------- */
  const audio = {
    ctx: null,
    on: false,
    amp: 0,
    meter: { level: 0, bass: 0, high: 0, pulse: 0, bins: new Float32Array(20) },
    _ducked: false,
    _pulse: 0,
    _bus: null,
    _analyser: null,
    _freqBuf: null,
    _timeBuf: null,
    _padBuilt: false,
    _padMaster: null,
    _padFilter: null,
    _shimmerGain: null,
    _scrollEnergy: 0,
    _wheelImpulse: 0,
    _lastScrollY: window.scrollY || 0,
    _lastHoverAt: 0,
    _lastTouchY: null
  };
  PX.audio = audio;

  function ensureAudio() {
    if (!audio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const ac = new AC();
        audio.ctx = ac;
        // Shared master bus + live analyser powering audio-reactive visuals (#ctaGL, #waveCanvas)
        const bus = ac.createGain();
        bus.gain.value = 1;
        const an = ac.createAnalyser();
        an.fftSize = 256;
        an.smoothingTimeConstant = 0.72;
        bus.connect(an);
        an.connect(ac.destination);
        audio._bus = bus;
        audio._analyser = an;
        audio._freqBuf = new Uint8Array(an.frequencyBinCount);
        audio._timeBuf = new Float32Array(an.fftSize);
      }
    }
    if (audio.ctx && audio.ctx.state === "suspended") {
      audio.ctx.resume().catch(() => {});
    }
    return audio.ctx;
  }

  function buildVelvetPad(ac) {
    if (audio._padBuilt || !ac) return;
    audio._padBuilt = true;
    const t = ac.currentTime;

    const padMaster = ac.createGain();
    padMaster.gain.setValueAtTime(0.0001, t);
    padMaster.connect(audio._bus || ac.destination);

    const padFilter = ac.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.setValueAtTime(260, t);
    padFilter.Q.value = 0.65;
    padFilter.connect(padMaster);

    // Pure-sine & soft-triangle cosmic chord (D2, A2, D3, F#3, A3) — zero sawtooth, zero static
    const baseVoices = [
      [73.42, "sine", 0.30, 0.065],
      [110.0, "sine", 0.19, 0.092],
      [146.83, "sine", 0.13, 0.118],
      [185.0, "sine", 0.075, 0.145],
      [220.0, "triangle", 0.036, 0.082]
    ];
    baseVoices.forEach(([freq, type, vol, lfoHz]) => {
      const osc = ac.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      const g = ac.createGain();
      g.gain.setValueAtTime(vol, t);

      const lfo = ac.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(lfoHz, t);
      const lfoG = ac.createGain();
      lfoG.gain.setValueAtTime(vol * 0.30, t);
      lfo.connect(lfoG);
      lfoG.connect(g.gain);

      osc.connect(g);
      g.connect(padFilter);
      osc.start(t);
      lfo.start(t);
    });

    // Dedicated upper cosmic shimmer voices (D4 & E4) that blossom gently as you scroll
    const shimmerGain = ac.createGain();
    shimmerGain.gain.setValueAtTime(0.008, t);
    shimmerGain.connect(padFilter);
    [[293.66, 0.55], [329.63, 0.32], [440.0, 0.16]].forEach(([freq, ratio], idx) => {
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      const g = ac.createGain();
      g.gain.setValueAtTime(ratio, t);
      const lfo = ac.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.11 + idx * 0.04, t);
      const lfoG = ac.createGain();
      lfoG.gain.setValueAtTime(ratio * 0.25, t);
      lfo.connect(lfoG);
      lfoG.connect(g.gain);
      osc.connect(g);
      g.connect(shimmerGain);
      osc.start(t);
      lfo.start(t);
    });

    audio._padMaster = padMaster;
    audio._padFilter = padFilter;
    audio._shimmerGain = shimmerGain;
  }

  function ps5Tone(ac, type, f1, f2, dur, vol, startAt) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, startAt);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, startAt + dur);
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(vol, startAt + Math.min(0.0045, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    o.connect(g);
    g.connect(audio._bus || ac.destination);
    o.start(startAt);
    o.stop(startAt + dur + 0.015);
  }

  function ps5AirSweep(ac, dur, f1, f2, vol, startAt) {
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.0);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(f1, startAt);
    bp.frequency.exponentialRampToValueAtTime(f2, startAt + dur);
    bp.Q.value = 1.0;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.linearRampToValueAtTime(vol, startAt + dur * 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(audio._bus || ac.destination);
    src.start(startAt);
  }

  audio.toggle = function () {
    const ac = ensureAudio();
    if (ac && !audio._padBuilt) buildVelvetPad(ac);
    audio.on = !audio.on;
    if (ac && audio._padMaster) {
      const t = ac.currentTime;
      audio._padMaster.gain.cancelScheduledValues(t);
      const target = audio.on ? (audio._ducked ? 0.022 : 0.16) : 0.0001;
      audio._padMaster.gain.setTargetAtTime(target, t, 0.42);
    }
    audio._pulse = audio.on ? 1 : 0;
    return audio.on;
  };

  audio.duck = function (isDucked) {
    audio._ducked = !!isDucked;
    if (!audio.on || !audio.ctx || !audio._padMaster) return;
    const t = audio.ctx.currentTime;
    audio._padMaster.gain.cancelScheduledValues(t);
    audio._padMaster.gain.setTargetAtTime(audio._ducked ? 0.02 : 0.16, t, 0.25);
  };

  /* PS5 Next-Gen Lobby UI SFX Suite */
  audio.hover = function () {
    if (!audio.on) return;
    const now = performance.now();
    if (now - audio._lastHoverAt < 52) return;
    audio._lastHoverAt = now;
    const ac = ensureAudio();
    if (!ac) return;
    ps5Tone(ac, "sine", 980, 720, 0.028, 0.028, ac.currentTime);
    audio._pulse = Math.max(audio._pulse, 0.35);
  };

  audio.click = function (pitchMul) {
    if (!audio.on) return;
    const ac = ensureAudio();
    if (!ac) return;
    const t = ac.currentTime;
    const mul = clamp(pitchMul || 1, 0.72, 1.35);
    ps5Tone(ac, "sine", 195 * mul, 72 * mul, 0.072, 0.125, t);
    ps5Tone(ac, "sine", 880 * mul, 660 * mul, 0.052, 0.044, t);
    audio._pulse = 1;
  };

  audio.menu = function (opening) {
    if (!audio.on) return;
    const ac = ensureAudio();
    if (!ac) return;
    const t = ac.currentTime;
    const isOpen = opening !== false;
    if (isOpen) {
      ps5Tone(ac, "sine", 260, 520, 0.17, 0.05, t);
      ps5Tone(ac, "sine", 390, 780, 0.19, 0.03, t + 0.02);
      ps5AirSweep(ac, 0.15, 1150, 2200, 0.026, t);
    } else {
      ps5Tone(ac, "sine", 480, 230, 0.15, 0.046, t);
      ps5Tone(ac, "sine", 720, 340, 0.16, 0.024, t + 0.015);
      ps5AirSweep(ac, 0.13, 1900, 950, 0.022, t);
    }
    audio._pulse = 1;
  };

  audio.ready = function () {
    if (!audio.on) return;
    const ac = ensureAudio();
    if (!ac) return;
    const t = ac.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      ps5Tone(ac, "sine", f, f, 0.34, 0.052 - i * 0.005, t + i * 0.045);
    });
    audio._pulse = 1;
  };

  /* Relativistic Warp Jump Hyperdrive Swoosh (Back to Top) */
  audio.warp = function () {
    if (!audio.on) return;
    const ac = ensureAudio();
    if (!ac) return;
    const t = ac.currentTime;
    ps5Tone(ac, "sine", 74, 340, 0.48, 0.12, t);
    ps5Tone(ac, "triangle", 148, 680, 0.46, 0.045, t + 0.04);
    ps5AirSweep(ac, 0.52, 420, 3200, 0.075, t);
    // Arrival deceleration thud + harmonic shimmer
    ps5Tone(ac, "sine", 210, 56, 0.34, 0.14, t + 0.48);
    ps5Tone(ac, "sine", 587.33, 587.33, 0.28, 0.04, t + 0.52);
    audio._pulse = 1;
  };

  /* Backward-compatible blip() -> maps cleanly to PS5 sub-bass + glass tap */
  audio.blip = function (freq = 880, len = 0.05, vol = 0.04) {
    if (!audio.on) return;
    if (len <= 0.03 && vol <= 0.02) {
      audio.hover();
      return;
    }
    const mul = clamp(freq / 920, 0.76, 1.32);
    audio.click(mul);
  };

  /* Capture direct mouse wheel & touchpad/mobile touch impulses for instant scroll sync */
  window.addEventListener("wheel", (e) => {
    const mag = Math.min(1, Math.abs(e.deltaY || 0) / 140);
    if (mag > 0.01) audio._wheelImpulse = Math.min(1, Math.max(audio._wheelImpulse, mag));
  }, { passive: true });

  window.addEventListener("touchstart", (e) => {
    if (e.touches && e.touches[0]) audio._lastTouchY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (e.touches && e.touches[0]) {
      const y = e.touches[0].clientY;
      if (audio._lastTouchY !== null) {
        const mag = Math.min(1, Math.abs(y - audio._lastTouchY) / 36);
        if (mag > 0.01) audio._wheelImpulse = Math.min(1, Math.max(audio._wheelImpulse, mag));
      }
      audio._lastTouchY = y;
    }
  }, { passive: true });

  window.addEventListener("touchend", () => { audio._lastTouchY = null; }, { passive: true });

  /* Delegated PS5 crystalline hover ticks on interactive UI buttons & links */
  const HOVER_SEL = ".btn, .topbar__nav a, .menu__links a, .tiers button, .merch__sizes button, .merch__views button, .ask-prompt-btn, .ask-tabs button, .ask-member-btn, .duel-modes button, .duel-chip, .bot-deck__btn, .ask-fab";
  let lastHoverTarget = null;
  document.addEventListener("pointerover", (e) => {
    if (!audio.on || e.pointerType === "touch") return;
    const hit = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
    if (hit && hit !== lastHoverTarget) {
      lastHoverTarget = hit;
      audio.hover();
    } else if (!hit) {
      lastHoverTarget = null;
    }
  }, { passive: true });

  /* Frame-by-frame scroll-velocity & scroll-depth sync for the Deep Space Velvet Pad */
  PX.addTicker(null, (t, dt) => {
    const sy = window.scrollY || window.pageYOffset || 0;
    const scrollPxPerSec = Math.abs(sy - audio._lastScrollY) / Math.max(0.008, dt);
    audio._lastScrollY = sy;

    const velEnergy = clamp(scrollPxPerSec / 1450, 0, 1);
    const combined = Math.max(velEnergy, audio._wheelImpulse);
    audio._wheelImpulse = damp(audio._wheelImpulse, 0, 7.5, dt);
    audio._scrollEnergy = damp(audio._scrollEnergy, combined, combined > audio._scrollEnergy ? 9 : 2.8, dt);
    audio._pulse = damp(audio._pulse, 0, 7.5, dt);

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollPct = clamp(sy / maxScroll, 0, 1);

    // Topbar sine wave breathes calmly when active and swells smoothly with scroll speed + clicks
    const targetAmp = audio.on ? clamp(0.38 + audio._scrollEnergy * 0.56 + audio._pulse * 0.45, 0, 1.25) : 0;
    audio.amp = damp(audio.amp, targetAmp, 6, dt);

    if (audio.on && audio.ctx && audio._padBuilt) {
      const now = audio.ctx.currentTime;
      const e = audio._scrollEnergy;
      // Gentle cosmic harmonic opening as you scroll (mouse wheel, touchpad, or touch)
      const baseCutoff = 235 + scrollPct * 115;
      const targetCutoff = baseCutoff + e * 680;
      if (audio._padFilter) {
        audio._padFilter.frequency.setTargetAtTime(targetCutoff, now, 0.14);
      }
      if (audio._shimmerGain) {
        const targetShimmer = audio._ducked ? 0.002 : (0.008 + scrollPct * 0.018 + e * 0.115);
        audio._shimmerGain.gain.setTargetAtTime(targetShimmer, now, 0.16);
      }
      if (audio._padMaster) {
        const targetVol = audio._ducked ? 0.02 : (0.145 + e * 0.135);
        audio._padMaster.gain.setTargetAtTime(targetVol, now, 0.18);
      }
    }

    // Update real-time audio reactivity meter for #ctaGL and #waveCanvas
    const m = audio.meter;
    if (audio.on && audio._analyser && audio._freqBuf && audio._timeBuf) {
      audio._analyser.getByteFrequencyData(audio._freqBuf);
      audio._analyser.getFloatTimeDomainData(audio._timeBuf);

      let sumSq = 0;
      for (let i = 0; i < audio._timeBuf.length; i++) sumSq += audio._timeBuf[i] * audio._timeBuf[i];
      const rms = clamp(Math.sqrt(sumSq / audio._timeBuf.length) * 6.2, 0, 1);

      // Bass (bins 0..5) + upper shimmer / UI chimes (bins 6..38)
      let bSum = 0, hSum = 0;
      for (let i = 0; i < 6; i++) bSum += audio._freqBuf[i];
      for (let i = 6; i < 38; i++) hSum += audio._freqBuf[i];
      const bassRaw = clamp((bSum / (6 * 255)) * 1.65 + audio._scrollEnergy * 0.35, 0, 1);
      const highRaw = clamp((hSum / (32 * 255)) * 2.4 + audio._pulse * 0.55, 0, 1);

      m.level = damp(m.level, clamp(Math.max(rms, bassRaw * 0.72, highRaw * 0.85), 0, 1), 10, dt);
      m.bass = damp(m.bass, bassRaw, 8, dt);
      m.high = damp(m.high, highRaw, 12, dt);
      m.pulse = damp(m.pulse, audio._pulse, 14, dt);

      // 20 smooth spectrum rows mapped cleanly across low -> high vocal/harmonic bands
      for (let r = 0; r < 20; r++) {
        const idx = Math.min(audio._freqBuf.length - 1, Math.floor(r * 1.6));
        const val = clamp((audio._freqBuf[idx] / 255) * (1.25 + r * 0.08) + audio._scrollEnergy * 0.22 + audio._pulse * 0.32, 0, 1);
        m.bins[r] = damp(m.bins[r], val, 10, dt);
      }
    } else {
      m.level = damp(m.level, 0, 5, dt);
      m.bass = damp(m.bass, 0, 5, dt);
      m.high = damp(m.high, 0, 6, dt);
      m.pulse = damp(m.pulse, 0, 8, dt);
      for (let r = 0; r < 20; r++) m.bins[r] = damp(m.bins[r], 0, 5, dt);
    }
  });

  /* ---------------- misc ---------------- */
  PX.el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  PX.$ = (s, r = document) => r.querySelector(s);
  PX.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  PX.inView = function (el, margin = 120) {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    return r.bottom >= -margin && r.top <= (window.innerHeight || 800) + margin;
  };
  PX.createWebGL = function (canvas, opts) {
    if (!canvas || !window.THREE) return null;
    try {
      return new THREE.WebGLRenderer(Object.assign({ canvas }, opts || {}));
    } catch (err) {
      canvas.classList.add("is-gl-lost");
      return null;
    }
  };
  PX.guardWebGL = function (canvas, onState) {
    if (!canvas) return { isLost: () => false };
    let lost = false;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      lost = true;
      canvas.classList.add("is-gl-lost");
      if (typeof onState === "function") onState(true);
    }, false);
    canvas.addEventListener("webglcontextrestored", () => {
      lost = false;
      canvas.classList.remove("is-gl-lost");
      if (typeof onState === "function") onState(false);
    }, false);
    return { isLost: () => lost };
  };
  PX.cfg = CFG;
  PX.C = CFG.brand.colors;
})();
