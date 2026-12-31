/* =====================================================================
   PROXIMA SQUAD — procedural editorial art & card textures
   Zero external image dependencies · Swiss-brutalist high-contrast
   Uses official brand colours (#FD4449 / #1A1A1A / #ECECE8 / #09090C)
   and exact official wordmark + emblem vector paths.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const C = PX.C;
  const art = (PX.art = {});
  const imgCache = {};
  const loadQueue = [];
  let activeLoads = 0;
  const MAX_CONCURRENT = 8;

  function pumpQueue() {
    while (activeLoads < MAX_CONCURRENT && loadQueue.length) {
      const next = loadQueue.shift();
      activeLoads += 1;
      const done = () => {
        activeLoads = Math.max(0, activeLoads - 1);
        pumpQueue();
      };
      next.img.onload = () => {
        next.loaded = true;
        next.cbs.forEach((fn) => { try { fn(next.img); } catch (_) {} });
        next.cbs.length = 0;
        done();
      };
      next.img.onerror = done;
      next.img.src = next.src;
    }
  }

  art.loadImage = function (src, onLoad, priority) {
    if (!src) return null;
    let entry = imgCache[src];
    if (!entry) {
      const img = new Image();
      img.decoding = "async";
      entry = { img, src, loaded: false, cbs: [] };
      imgCache[src] = entry;
      if (priority) {
        img.onload = () => {
          entry.loaded = true;
          entry.cbs.forEach((fn) => { try { fn(img); } catch (_) {} });
          entry.cbs.length = 0;
        };
        img.src = src;
      } else {
        loadQueue.push(entry);
        pumpQueue();
      }
    }
    if (entry.loaded) {
      if (onLoad) onLoad(entry.img);
      return entry.img;
    }
    if (onLoad) entry.cbs.push(onLoad);
    return null;
  };

  art.drawLogoGraphic = function (ctx, img, w, h, opts = {}) {
    const bg = opts.bg || C.stage;
    const fg = opts.light ? C.ink : C.paper;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const aspect = iw / Math.max(1, ih);

    // Probe for transparent PNG logos (e.g. VALORANT, League, Unity) so logos never crop
    // and dark logos automatically get a crisp archival paper (#ECECE8) backdrop
    let hasTransparency = false;
    let needsLightPlate = false;
    if (opts.fit === "auto" || opts.fit === "contain" || !opts.fit) {
      try {
        const probe = makeCanvas(24, 24);
        const pctx = probe.getContext("2d");
        pctx.drawImage(img, 0, 0, 24, 24);
        const px = pctx.getImageData(0, 0, 24, 24).data;
        let opaque = 0, transparent = 0, lumaSum = 0;
        for (let k = 0; k < px.length; k += 4) {
          if (px[k + 3] < 40) { transparent += 1; }
          else {
            opaque += 1;
            lumaSum += 0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2];
          }
        }
        if (transparent > 80 && opaque > 10) {
          hasTransparency = true;
          if ((lumaSum / opaque) < 88) needsLightPlate = true;
        }
      } catch (_) {}
    }

    const useCover = opts.fit === "cover" || (opts.fit === "auto" && !hasTransparency && aspect >= 1.65 && aspect <= 2.3);

    if (useCover) {
      // Full-bleed center-cropped screenshot with subtle dark cinematic vignette
      const boxAspect = w / Math.max(1, h);
      let sx = 0, sy = 0, sw = iw, sh = ih;
      if (aspect > boxAspect) {
        sw = ih * boxAspect;
        sx = (iw - sw) * 0.5;
      } else {
        sh = iw / boxAspect;
        sy = (ih - sh) * 0.5;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

      // Subtle edge vignette only (keep screenshot bright & clear)
      if (opts.vignette !== false) {
        const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        vig.addColorStop(0, "rgba(9,9,12,0.0)");
        vig.addColorStop(1, "rgba(9,9,12,0.22)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      // Uncropped centered frame for official bot logos, game logos, WANTED poster & Proxima Gazette
      drawGrid(ctx, w, h, 8, 6, opts.light ? "rgba(26,26,26,0.1)" : "rgba(255,255,255,0.08)");
      const pad = Math.min(w, h) * (needsLightPlate ? 0.14 : 0.08);
      const availW = w - pad * 2;
      const availH = h - pad * 2;
      let dw = availW, dh = dw / aspect;
      if (dh > availH) { dh = availH; dw = dh * aspect; }
      const ix = (w - dw) * 0.5;
      const iy = (h - dh) * 0.5;

      if (needsLightPlate) {
        ctx.fillStyle = C.paper;
        ctx.fillRect(0, 0, w, h);
        drawGrid(ctx, w, h, 8, 6, "rgba(26,26,26,0.08)");
        ctx.drawImage(img, ix, iy, dw, dh);
      } else {
        ctx.drawImage(img, ix, iy, dw, dh);
        ctx.strokeStyle = opts.light ? "rgba(26,26,26,0.35)" : "rgba(255,255,255,0.28)";
        ctx.lineWidth = 2;
        ctx.strokeRect(ix, iy, dw, dh);
      }
    }

    drawCrosshair(ctx, w * 0.06, h * 0.07, Math.min(w, h) * 0.025, fg);
    drawCrosshair(ctx, w * 0.94, h * 0.93, Math.min(w, h) * 0.025, C.accent);
  };

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function drawCrosshair(ctx, x, y, size, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, size * 0.1);
    ctx.beginPath();
    ctx.moveTo(x - size, y); ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size); ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.restore();
  }

  function drawGrid(ctx, w, h, cols, rows, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    for (let i = 1; i < cols; i++) {
      const x = Math.round((w / cols) * i) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const y = Math.round((h / rows) * j) + 0.5;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------------- 8 procedural graphic motifs ---------------- */
  art.drawMotif = function (ctx, type, seed, w, h, opts = {}) {
    const r = PX.rng(seed || 1);
    const light = !!opts.light;
    const bg = opts.bg || (light ? C.paper : C.stage);
    const fg = opts.fg || (light ? C.ink : C.paper);
    const dim = light ? "rgba(26,26,26,0.14)" : "rgba(255,255,255,0.12)";
    const mid = light ? "rgba(26,26,26,0.42)" : "rgba(255,255,255,0.34)";

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, 8, 6, dim);

    const cx = w * 0.5, cy = h * 0.5;
    const min = Math.min(w, h);

    if (type === "target") {
      // Precision architectural crosshair + stepped concentric circles + red quadrant
      ctx.save();
      ctx.strokeStyle = mid; ctx.lineWidth = Math.max(1, min * 0.004);
      [0.42, 0.31, 0.2, 0.1].forEach((rad, i) => {
        ctx.beginPath();
        ctx.arc(cx, cy, min * rad, 0, Math.PI * 2);
        if (i === 1) ctx.setLineDash([min * 0.02, min * 0.014]);
        else ctx.setLineDash([]);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      // Red architectural arc wedge
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, min * 0.31, -Math.PI * 0.45, -Math.PI * 0.08);
      ctx.closePath();
      ctx.fill();
      // Cut inner hole so it reads as precision dial
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(cx, cy, min * 0.16, 0, Math.PI * 2); ctx.fill();
      // Orthogonal sightlines
      ctx.strokeStyle = fg; ctx.lineWidth = Math.max(1, min * 0.003);
      ctx.beginPath();
      ctx.moveTo(w * 0.08, cy); ctx.lineTo(w * 0.92, cy);
      ctx.moveTo(cx, h * 0.08); ctx.lineTo(cx, h * 0.92);
      ctx.stroke();
      // Center crisp dot
      ctx.fillStyle = C.accent;
      ctx.fillRect(cx - min * 0.018, cy - min * 0.018, min * 0.036, min * 0.036);
      // Scale ticks
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const r1 = min * 0.43, r2 = min * (i % 3 === 0 ? 0.47 : 0.45);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (type === "stairs") {
      // Swiss brutalist stepped monoliths + diagonal slash
      const steps = 7;
      const pad = w * 0.1;
      const sw = (w - pad * 2) / steps;
      const sh = (h - pad * 2) / steps;
      for (let i = 0; i < steps; i++) {
        const x = pad + i * sw;
        const y = h - pad - (i + 1) * sh;
        ctx.fillStyle = i === steps - 2 ? C.accent : (i % 2 === 0 ? fg : mid);
        ctx.fillRect(x, y, sw * 0.88, (i + 1) * sh);
        ctx.strokeStyle = bg; ctx.lineWidth = 2;
        ctx.strokeRect(x, y, sw * 0.88, (i + 1) * sh);
      }
      ctx.strokeStyle = C.accent; ctx.lineWidth = Math.max(2, min * 0.006);
      ctx.beginPath(); ctx.moveTo(pad, h - pad); ctx.lineTo(w - pad, pad); ctx.stroke();
    } else if (type === "grid") {
      // Modular brutalist bento matrix with high-contrast accent blocks
      const cols = 6, rows = 5;
      const pad = w * 0.08;
      const cw = (w - pad * 2) / cols, ch = (h - pad * 2) / rows;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const v = r();
          const x = pad + gx * cw, y = pad + gy * ch;
          if (v > 0.82) {
            ctx.fillStyle = C.accent;
            ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
          } else if (v > 0.56) {
            ctx.fillStyle = fg;
            ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
          } else if (v > 0.34) {
            ctx.strokeStyle = fg; ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 6);
            ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + cw - 3, y + ch - 3); ctx.stroke();
          } else {
            ctx.strokeStyle = mid; ctx.lineWidth = 1;
            ctx.strokeRect(x + 3, y + 3, cw - 6, ch - 6);
          }
        }
      }
    } else if (type === "rings") {
      // Eccentric orbital rings + axis line + accent satellite
      ctx.save();
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const rad = min * (0.07 + t * 0.38);
        const ox = cx + (t - 0.5) * w * 0.14;
        const oy = cy - (t - 0.5) * h * 0.1;
        ctx.strokeStyle = i === 5 ? C.accent : (i % 2 === 0 ? fg : mid);
        ctx.lineWidth = i === 5 ? Math.max(2, min * 0.008) : Math.max(1, min * 0.003);
        ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = C.accent;
      ctx.fillRect(cx + min * 0.22, cy - min * 0.22, min * 0.06, min * 0.06);
      ctx.restore();
    } else if (type === "bars") {
      // Vertical architectural spectrum / brutalist barcode blocks
      const n = 22;
      const padX = w * 0.09, padY = h * 0.14;
      const bw = (w - padX * 2) / n;
      for (let i = 0; i < n; i++) {
        const val = 0.2 + 0.78 * Math.abs(Math.sin((i + seed) * 0.65) * 0.65 + r() * 0.35);
        const bh = (h - padY * 2) * val;
        const x = padX + i * bw;
        const y = h - padY - bh;
        ctx.fillStyle = (i === 6 || i === 15) ? C.accent : (i % 3 === 0 ? fg : mid);
        ctx.fillRect(x + 2, y, Math.max(2, bw - 5), bh);
      }
      // Horizontal datum bar
      ctx.fillStyle = C.accent;
      ctx.fillRect(padX, h * 0.52, w - padX * 2, Math.max(2, min * 0.006));
    } else if (type === "wave") {
      // Topographic contour interference bands
      ctx.save();
      const lines = 20;
      for (let i = 0; i < lines; i++) {
        const yBase = h * 0.12 + (i / (lines - 1)) * h * 0.76;
        ctx.beginPath();
        for (let x = 0; x <= w; x += Math.max(4, w / 90)) {
          const nx = x / w;
          const amp = min * 0.08 * Math.sin(nx * Math.PI);
          const y = yBase + Math.sin(nx * 8.5 + i * 0.42 + seed) * amp + Math.cos(nx * 4.2 - i * 0.2) * amp * 0.45;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = (i === 9 || i === 10) ? C.accent : (i % 2 === 0 ? fg : mid);
        ctx.lineWidth = (i === 9 || i === 10) ? Math.max(2, min * 0.007) : Math.max(1, min * 0.003);
        ctx.stroke();
      }
      ctx.restore();
    } else if (type === "dots") {
      // Architectural halftone matrix + solid red anchor square
      const cols = 12, rows = 9;
      const padX = w * 0.1, padY = h * 0.12;
      const dx = (w - padX * 2) / (cols - 1);
      const dy = (h - padY * 2) / (rows - 1);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = padX + i * dx, y = padY + j * dy;
          const dist = Math.hypot((i - cols * 0.45) / cols, (j - rows * 0.45) / rows);
          const sz = Math.max(2, (1.0 - dist * 1.35) * min * 0.042);
          ctx.fillStyle = dist < 0.2 ? C.accent : fg;
          ctx.fillRect(x - sz * 0.5, y - sz * 0.5, sz, sz);
        }
      }
      ctx.strokeStyle = C.accent; ctx.lineWidth = Math.max(2, min * 0.006);
      ctx.strokeRect(w * 0.24, h * 0.24, w * 0.36, h * 0.36);
    } else {
      // "mark" — monumental official Proxima emblem over architectural drafting lines
      ctx.save();
      ctx.strokeStyle = mid; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w, h);
      ctx.moveTo(w, 0); ctx.lineTo(0, h);
      ctx.stroke();
      const mh = min * 0.62;
      const mw = mh * PX.MARK_RATIO;
      PX.drawMark(ctx, cx - mw * 0.5, cy - mh * 0.5, mh, C.accent);
      // Bounding frame around emblem
      ctx.strokeStyle = fg; ctx.lineWidth = Math.max(1, min * 0.003);
      ctx.strokeRect(cx - mw * 0.62, cy - mh * 0.58, mw * 1.24, mh * 1.16);
      ctx.restore();
    }

    // Registration crosshairs
    drawCrosshair(ctx, w * 0.06, h * 0.07, min * 0.025, fg);
    drawCrosshair(ctx, w * 0.94, h * 0.93, min * 0.025, C.accent);
  };

  /* ---------------- Stage 1 WebGL reel posters (1600×900) ---------------- */
  art.poster = function (spec, w = 1600, h = 900, onUpdate) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");
    const type = spec.type || "monument";

    function paint(heroImg) {
      ctx.fillStyle = C.stage;
      ctx.fillRect(0, 0, w, h);

      // Faint 8-col architectural grid
      drawGrid(ctx, w, h, 8, 4, "rgba(255,255,255,0.06)");

      if (type === "heroPhoto") {
        // Full-bleed crisp featured screenshot (Lead Proxima Squad) — zero dark scrim so left text shines clearly
        if (heroImg) {
          art.drawLogoGraphic(ctx, heroImg, w, h, { bg: C.stage, fit: "cover", vignette: false });
        } else {
          const emH = h * 0.42, emW = emH * PX.MARK_RATIO;
          PX.drawMark(ctx, w * 0.72 - emW * 0.5, h * 0.46 - emH * 0.5, emH, C.accent);
        }
      } else if (type === "monument") {
        // Clean official PROX echo banner framed on the right architectural panel (#1A1A1A)
        const px = w * 0.44;
        const pw = w - px;
        ctx.fillStyle = C.official;
        ctx.fillRect(px, 0, pw, h);

        // Smooth edge blend from deep stage black into official charcoal so hero headline stays high-contrast
        const fade = ctx.createLinearGradient(px - 80, 0, px + 110, 0);
        fade.addColorStop(0, C.stage);
        fade.addColorStop(1, "rgba(26,26,26,0)");
        ctx.fillStyle = fade;
        ctx.fillRect(px - 80, 0, 190, h);

        if (heroImg) {
          const aspect = (heroImg.naturalWidth || 1400) / Math.max(1, heroImg.naturalHeight || 1033);
          const maxW = pw * 0.86;
          const maxH = h * 0.68;
          let dw = maxW, dh = dw / aspect;
          if (dh > maxH) { dh = maxH; dw = dh * aspect; }
          const ix = px + (pw - dw) * 0.52;
          const iy = h * 0.46 - dh * 0.5;
          ctx.drawImage(heroImg, ix, iy, dw, dh);
        } else {
          // Clean fallback before image finishes loading (~15ms)
          const emH = h * 0.42, emW = emH * PX.MARK_RATIO;
          PX.drawMark(ctx, px + pw * 0.5 - emW * 0.5, h * 0.46 - emH * 0.5, emH, C.accent);
        }

        // Subtle vertical divider hairline between left headline zone and right brand showcase
        ctx.strokeStyle = "rgba(255,255,255,0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, 0); ctx.lineTo(px, h);
        ctx.stroke();
      } else if (type === "emblem") {
        // High-contrast split: deep charcoal left, dark slate right, giant centered red emblem
        ctx.fillStyle = C.official;
        ctx.fillRect(0, 0, w * 0.5, h);
        ctx.fillStyle = "#141419";
        ctx.fillRect(w * 0.5, 0, w * 0.5, h);
        drawGrid(ctx, w, h, 8, 6, "rgba(255,255,255,0.06)");

        // Architectural framing ring
        ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(w * 0.7, h * 0.46, h * 0.34, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([8, 8]);
        ctx.beginPath(); ctx.arc(w * 0.7, h * 0.46, h * 0.41, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        const mh = h * 0.52, mw = mh * PX.MARK_RATIO;
        PX.drawMark(ctx, w * 0.7 - mw * 0.5, h * 0.46 - mh * 0.5, mh, C.accent);
      } else if (type === "bento") {
        // Brutalist bento grid on right half with mixed archival paper / obsidian / red tiles
        const bx = w * 0.44, bw = w * 0.56;
        const cells = [
          [0, 0, 0.5, 0.45, C.official, "target"],
          [0.5, 0, 0.5, 0.45, C.accent, "mark"],
          [0, 0.45, 0.38, 0.55, C.paper, "bars"],
          [0.38, 0.45, 0.62, 0.55, "#111116", "wave"]
        ];
        cells.forEach(([fx, fy, fw, fh, bg, motif], idx) => {
          const x = bx + fx * bw, y = fy * h, cw = fw * bw, ch = fh * h;
          ctx.save();
          ctx.beginPath(); ctx.rect(x, y, cw, ch); ctx.clip();
          if (bg === C.accent) {
            ctx.fillStyle = C.accent; ctx.fillRect(x, y, cw, ch);
            const emH = ch * 0.56, emW = emH * PX.MARK_RATIO;
            PX.drawMark(ctx, x + cw * 0.5 - emW * 0.5, y + ch * 0.5 - emH * 0.5, emH, C.stage);
          } else {
            ctx.translate(x, y);
            art.drawMotif(ctx, motif, 40 + idx * 7, cw, ch, { light: bg === C.paper, bg });
          }
          ctx.restore();
          ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cw, ch);
        });
      } else if (type === "field") {
        // Architectural bracket / telemetry schematic across dark stage
        ctx.fillStyle = "#0D0D11"; ctx.fillRect(0, 0, w, h);
        drawGrid(ctx, w, h, 12, 8, "rgba(255,255,255,0.055)");

        // Stepped bracket lines on right half
        ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 2;
        const x0 = w * 0.48, stepX = w * 0.11;
        for (let i = 0; i < 8; i++) {
          const y = h * (0.14 + i * 0.095);
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + stepX, y); ctx.stroke();
          ctx.fillStyle = i === 2 ? C.accent : "rgba(255,255,255,0.16)";
          ctx.fillRect(x0 - 14, y - 6, 12, 12);
        }
        for (let i = 0; i < 4; i++) {
          const y1 = h * (0.14 + i * 0.19), y2 = y1 + h * 0.095, ym = (y1 + y2) * 0.5;
          ctx.beginPath();
          ctx.moveTo(x0 + stepX, y1); ctx.lineTo(x0 + stepX, y2);
          ctx.moveTo(x0 + stepX, ym); ctx.lineTo(x0 + stepX * 2, ym);
          ctx.stroke();
        }
        for (let i = 0; i < 2; i++) {
          const y1 = h * (0.1875 + i * 0.38), y2 = y1 + h * 0.19, ym = (y1 + y2) * 0.5;
          ctx.beginPath();
          ctx.moveTo(x0 + stepX * 2, y1); ctx.lineTo(x0 + stepX * 2, y2);
          ctx.moveTo(x0 + stepX * 2, ym); ctx.lineTo(x0 + stepX * 3, ym);
          ctx.stroke();
        }
        // Highlight winning trace in official brand red
        ctx.strokeStyle = C.accent; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(x0, h * 0.33); ctx.lineTo(x0 + stepX, h * 0.33);
        ctx.lineTo(x0 + stepX, h * 0.3775); ctx.lineTo(x0 + stepX * 2, h * 0.3775);
        ctx.lineTo(x0 + stepX * 2, h * 0.4725); ctx.lineTo(x0 + stepX * 3.4, h * 0.4725);
        ctx.stroke();

        const emH = h * 0.22, emW = emH * PX.MARK_RATIO;
        PX.drawMark(ctx, x0 + stepX * 3.55, h * 0.4725 - emH * 0.5, emH, C.accent);
      } else {
        // "radar" — clean telemetry rings + red sweep + centered minimal mark (no clashing giant text)
        const cx = w * 0.71, cy = h * 0.46;
        for (let i = 1; i <= 6; i++) {
          ctx.strokeStyle = i === 4 ? C.accent : "rgba(255,255,255,0.13)";
          ctx.lineWidth = i === 4 ? 2.2 : 1;
          ctx.beginPath(); ctx.arc(cx, cy, i * h * 0.068, 0, Math.PI * 2); ctx.stroke();
        }
        // Radial spokes
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.strokeStyle = "rgba(255,255,255,0.075)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * h * 0.42, cy + Math.sin(a) * h * 0.42); ctx.stroke();
        }
        // Accent wedge sweep
        ctx.fillStyle = "rgba(253, 68, 73, 0.2)";
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, h * 0.408, -0.62, 0.12); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C.accent; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(0.12) * h * 0.42, cy + Math.sin(0.12) * h * 0.42); ctx.stroke();

        // Crisp centered brand mark inside the radar core
        const emH = h * 0.22, emW = emH * PX.MARK_RATIO;
        PX.drawMark(ctx, cx - emW * 0.5, cy - emH * 0.5, emH, C.accent);
      }

      // Clean registration crosshairs only on synthetic posters (keep real hero screenshots pure)
      if (type !== "heroPhoto") {
        drawCrosshair(ctx, w * 0.5, h * 0.5, 14, "rgba(255,255,255,0.28)");
        drawCrosshair(ctx, w * 0.625, h * 0.22, 12, C.accent);
      }
    }

    const ready = spec.image ? art.loadImage(spec.image, (img) => { paint(img); if (onUpdate) onUpdate(); }, true) : null;
    paint(ready);
    return c;
  };

  /* ---------------- Stage 1 -> Stage 2 Portal Frame (1280×720) ---------------- */
  art.portalFrame = function (src, onUpdate) {
    const w = 1280, h = 720;
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");

    function paint(img) {
      ctx.fillStyle = "#0D0D11";
      ctx.fillRect(0, 0, w, h);
      if (img) {
        art.drawLogoGraphic(ctx, img, w, h, { bg: "#0D0D11", fit: "cover" });
      }
      ctx.strokeStyle = "rgba(255,255,255,0.32)";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = C.accent;
      ctx.fillRect(0, 0, 8, h);
    }

    const ready = src ? art.loadImage(src, (img) => { paint(img); if (onUpdate) onUpdate(); }, true) : null;
    paint(ready);
    return c;
  };

  /* ---------------- Stage 2 orbiting 3D card textures (512×288 desktop / 256×144 mobile) ---------------- */
  art.orbitCard = function (idx, total, onUpdate) {
    const w = 512, h = 288;
    const sc = (PX.isMobile && PX.isMobile()) ? 0.5 : 1;
    const c = makeCanvas(Math.round(w * sc), Math.round(h * sc));
    const ctx = c.getContext("2d");
    const motifs = ["target", "stairs", "grid", "rings", "bars", "wave", "dots", "mark"];
    const motif = motifs[idx % motifs.length];
    const orbitList = (PX.cfg.orbitCards && PX.cfg.orbitCards.length) ? PX.cfg.orbitCards : PX.cfg.squads.items;
    const item = orbitList[idx % orbitList.length];
    const imgSrc = item.image || item.logo;
    const footerLabel = (item.label || item.game || "PROXIMA").toUpperCase();

    function paint(logoImg) {
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      // Dark obsidian architectural card
      ctx.fillStyle = "#0F0F14";
      ctx.fillRect(0, 0, w, h);

      // Artwork panel inset (exact 16:9 inner area — zero horizontal stretching)
      const px = 12, py = 30, pw = w - 24, ph = h - 56;
      ctx.save();
      ctx.translate(px, py);
      if (logoImg) {
        art.drawLogoGraphic(ctx, logoImg, pw, ph, { bg: "#14141A", fit: item.fit || "cover", vignette: false });
      } else {
        art.drawMotif(ctx, motif, idx * 13 + 5, pw, ph, { bg: "#14141A", fg: "#D8D8D2" });
      }
      ctx.restore();

      // Crisp dark architectural frame + 1px hairline border + 4px left red accent rail
      ctx.strokeStyle = "rgba(255,255,255,0.24)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = C.accent;
      ctx.fillRect(0, 0, 4, h);

      // Header telemetry bar
      ctx.fillStyle = "#ECECE8";
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText("NODE " + PX.pad(idx + 1, 2) + " // " + item.code, 14, 20);
      ctx.fillStyle = C.accent;
      ctx.fillRect(w - 22, 12, 8, 8);

      // Footer label + mini official mark
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(footerLabel, 14, h - 9);
      PX.drawMark(ctx, w - 28, h - 24, 17, C.accent);
    }

    const ready = imgSrc ? art.loadImage(imgSrc, (img) => { paint(img); if (onUpdate) onUpdate(); }, false) : null;
    paint(ready);
    return c;
  };

  /* ---------------- Section 2 Helix 3D card textures (720×920 desktop / 360×460 mobile) ---------------- */
  art.helixCard = function (item, idx, onUpdate) {
    const w = 720, h = 920;
    const sc = (PX.isMobile && PX.isMobile()) ? 0.5 : 1;
    const c = makeCanvas(Math.round(w * sc), Math.round(h * sc));
    const ctx = c.getContext("2d");

    function paint(logoImg) {
      ctx.setTransform(sc, 0, 0, sc, 0, 0);
      ctx.fillStyle = "#141419";
      ctx.fillRect(0, 0, w, h);

      // Top bar
      ctx.fillStyle = "#0D0D11";
      ctx.fillRect(0, 0, w, 78);
      ctx.fillStyle = C.accent;
      ctx.fillRect(0, 0, 8, h);

      // Main graphic region
      const gx = 36, gy = 108, gw = w - 72, gh = 540;
      ctx.save();
      ctx.translate(gx, gy);
      if (logoImg) {
        art.drawLogoGraphic(ctx, logoImg, gw, gh, { bg: "#0B0B0F", light: false, fit: item.fit || "cover", vignette: false });
      } else {
        art.drawMotif(ctx, item.art, item.seed * 17 + idx, gw, gh, {
          bg: idx % 3 === 1 ? C.paper : "#0B0B0F",
          light: idx % 3 === 1
        });
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.24)"; ctx.lineWidth = 2;
      ctx.strokeRect(gx, gy, gw, gh);

      // Top telemetry
      ctx.fillStyle = "#FFFFFF";
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.fillText("[ " + PX.pad(idx + 1, 2) + " / 10 ]  " + item.code, 36, 48);
      PX.drawMark(ctx, w - 68, 22, 34, C.accent);

      // Lower editorial block
      ctx.fillStyle = C.accent;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(item.game.toUpperCase(), 36, 704);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = '400 46px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(item.title, 36, 764);

      // Tag pills (0px radius)
      let tx = 36;
      ctx.font = '500 16px "JetBrains Mono", monospace';
      (item.tags || []).forEach((tag) => {
        const tw = ctx.measureText(tag.toUpperCase()).width + 26;
        ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1.5;
        ctx.strokeRect(tx, 798, tw, 36);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText(tag.toUpperCase(), tx + 13, 822);
        tx += tw + 12;
      });

      // Official wordmark footer stamp
      PX.drawWordmark(ctx, w - 196, h - 54, 160, "rgba(255,255,255,0.4)");

      // Outer frame
      ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
    }

    const ready = item.logo ? art.loadImage(item.logo, (img) => { paint(img); if (onUpdate) onUpdate(); }, true) : null;
    paint(ready);
    return c;
  };

  /* ---------------- Archive & preview cards ---------------- */
  art.card = function (type, seed, opts = {}, w = 640, h = 512, onUpdate) {
    const c = makeCanvas(w, h);
    const ctx = c.getContext("2d");

    function paint(logoImg) {
      if (logoImg) {
        art.drawLogoGraphic(ctx, logoImg, w, h, opts);
      } else {
        art.drawMotif(ctx, type, seed, w, h, opts);
      }
      if (opts.code) {
        ctx.fillStyle = opts.light ? C.ink : C.paper;
        ctx.font = '600 17px "JetBrains Mono", monospace';
        ctx.fillText(opts.code, Math.max(54, w * 0.11), Math.max(38, h * 0.082));
      }
      if (opts.stamp !== false && !(logoImg && (opts.fit === "cover" || opts.fit === "auto"))) {
        PX.drawMark(ctx, w - 48, 20, 28, C.accent);
      }
    }

    const ready = opts.logo ? art.loadImage(opts.logo, (img) => { paint(img); if (onUpdate) onUpdate(); }, opts.priority !== false) : null;
    paint(ready);
    return c;
  };

  /* ---------------- Downloadable Verified Squad Pass PNG (1200×700) ---------------- */
  art.drawPass = function (canvas, data) {
    const w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext("2d");
    const verified = !!data.verified;
    const serialStr = String(data.serial || "PRX-GUEST-0000");

    // Deep architectural obsidian base
    ctx.fillStyle = C.stage;
    ctx.fillRect(0, 0, w, h);

    // 8-col faint drafting grid
    drawGrid(ctx, w, h, 8, 5, "rgba(255,255,255,0.055)");

    // Top 8px official red bar + left 8px official red rail
    ctx.fillStyle = verified ? C.accent : "rgba(253,68,73,0.55)";
    ctx.fillRect(0, 0, w, 8);
    ctx.fillRect(0, 0, 8, h);

    // Right-side architectural panel with unique per-member contour waves & emblem
    const rx = Math.round(w * 0.665); // 798px
    ctx.fillStyle = "#111116";
    ctx.fillRect(rx, 8, w - rx, h - 8);
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, h); ctx.stroke();

    ctx.save();
    ctx.beginPath(); ctx.rect(rx, 8, w - rx, h - 8); ctx.clip();
    const seedNum = serialStr.split("").reduce((a, ch, idx) => a + ch.charCodeAt(0) * (idx + 3), 17);
    for (let i = 0; i < 18; i++) {
      const y0 = 56 + i * 36;
      ctx.beginPath();
      for (let x = rx; x <= w; x += 8) {
        const t = (x - rx) / (w - rx);
        const y = y0 + Math.sin(t * 7.2 + i * 0.42 + (seedNum % 97) * 0.13) * 26 * Math.sin(t * Math.PI);
        if (x === rx) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Giant official emblem centered inside upper right panel
    const emH = 224, emW = emH * PX.MARK_RATIO;
    PX.drawMark(ctx, rx + (w - rx - emW) * 0.5, 206 - emH * 0.5, emH, verified ? C.accent : "rgba(253,68,73,0.45)");
    ctx.restore();

    // Top-left official wordmark
    PX.drawWordmark(ctx, 52, 46, 198, "#FFFFFF");

    // Verification pill & Server Role tag (top right of left pane)
    const pillText = verified ? "VERIFIED BY PROX MORGAN" : "UNVERIFIED · GUEST PREVIEW";
    ctx.font = '600 12.5px "JetBrains Mono", monospace';
    const pillW = ctx.measureText(pillText).width + 38;
    const pillX = rx - 46 - pillW;
    const pillY = 48;
    ctx.fillStyle = verified ? "rgba(46,229,139,0.10)" : "rgba(255,255,255,0.06)";
    ctx.fillRect(pillX, pillY, pillW, 30);
    ctx.strokeStyle = verified ? "rgba(46,229,139,0.55)" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pillX, pillY, pillW, 30);
    ctx.fillStyle = verified ? "#2EE58B" : "rgba(255,255,255,0.48)";
    ctx.beginPath(); ctx.arc(pillX + 15, pillY + 15, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = verified ? "#E7FFF2" : "rgba(255,255,255,0.65)";
    ctx.fillText(pillText, pillX + 27, pillY + 19.5);

    // Server role micro-badge right under verification pill
    const srvRole = verified ? String(data.serverRole || "SQUAD MEMBER").toUpperCase() : "VISITOR PASS";
    ctx.fillStyle = verified ? C.accent : "rgba(255,255,255,0.4)";
    ctx.font = '600 12px "JetBrains Mono", monospace';
    const rRoleW = ctx.measureText("[ " + srvRole + " ]").width;
    ctx.fillText("[ " + srvRole + " ]", rx - 46 - rRoleW, pillY + 52);

    // Subtle divider under header
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(52, 120); ctx.lineTo(rx - 46, 120); ctx.stroke();

    // Identity block: Real Discord Avatar (136×136) + Locked Callsign + Handle/Join Date
    const avX = 52, avY = 144, avS = 136;
    ctx.fillStyle = "#13131A";
    ctx.fillRect(avX, avY, avS, avS);
    if (verified && data.avatarImg && data.avatarImg.complete && data.avatarImg.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath(); ctx.rect(avX, avY, avS, avS); ctx.clip();
      const iw = data.avatarImg.naturalWidth, ih = data.avatarImg.naturalHeight;
      const sc = Math.max(avS / iw, avS / ih);
      const dw = iw * sc, dh = ih * sc;
      ctx.drawImage(data.avatarImg, avX + (avS - dw) * 0.5, avY + (avS - dh) * 0.5, dw, dh);
      // Subtle editorial dark vignette at bottom edge of portrait
      const avVig = ctx.createLinearGradient(0, avY + avS * 0.65, 0, avY + avS);
      avVig.addColorStop(0, "rgba(9,9,12,0)");
      avVig.addColorStop(1, "rgba(9,9,12,0.52)");
      ctx.fillStyle = avVig;
      ctx.fillRect(avX, avY + avS * 0.65, avS, avS * 0.35);
      ctx.restore();
    } else {
      const mH = 52, mW = mH * PX.MARK_RATIO;
      PX.drawMark(ctx, avX + (avS - mW) * 0.5, avY + (avS - mH) * 0.5 - 8, mH, "rgba(253,68,73,0.45)");
      ctx.fillStyle = "rgba(255,255,255,0.38)";
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      const lbl = verified ? "AVATAR SYNC" : "NO DISCORD";
      const lw = ctx.measureText(lbl).width;
      ctx.fillText(lbl, avX + (avS - lw) * 0.5, avY + avS - 14);
    }
    ctx.strokeStyle = verified ? "rgba(253,68,73,0.85)" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(avX, avY, avS, avS);
    if (verified && data.online) {
      ctx.fillStyle = "#09090C";
      ctx.fillRect(avX + avS - 20, avY + avS - 20, 20, 20);
      ctx.fillStyle = "#2EE58B";
      ctx.fillRect(avX + avS - 15, avY + avS - 15, 10, 10);
    }

    // Locked Callsign (auto-sized cleanly to fit left pane)
    const idX = avX + avS + 28;
    const idMaxW = rx - 46 - idX;
    ctx.fillStyle = verified ? C.accent : "rgba(255,255,255,0.48)";
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(verified ? "[ CALLSIGN // LOCKED BY DISCORD ]" : "[ CALLSIGN // VISITOR PREVIEW ]", idX, avY + 20);

    const rawCallsign = verified ? String(data.callsign || "OUTLAW").trim() : "CAMP VISITOR";
    const callsign = rawCallsign.toUpperCase();
    let csFont = 64;
    ctx.font = `300 ${csFont}px "Plus Jakarta Sans", sans-serif`;
    while (csFont > 30 && ctx.measureText(callsign).width > idMaxW) {
      csFont -= 2;
      ctx.font = `300 ${csFont}px "Plus Jakarta Sans", sans-serif`;
    }
    let csShown = callsign;
    while (csShown.length > 3 && ctx.measureText(csShown).width > idMaxW) {
      csShown = csShown.slice(0, -2) + "…";
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(csShown, idX - 2, avY + 86);

    // Handle + Joined Date line
    ctx.fillStyle = "rgba(255,255,255,0.58)";
    ctx.font = '500 14px "JetBrains Mono", monospace';
    const subMeta = verified
      ? `${String(data.handle || "").toUpperCase()}  ·  SINCE ${String(data.joined || "EST. 2022").toUpperCase()}`
      : "VERIFY WITH YOUR DISCORD USERNAME TO LOCK STATS";
    ctx.fillText(subMeta, idX, avY + 124);

    // Bot-Assigned Outlaw Rank Strip + Live Progress Bar
    const rY = 306, rH = 82, rW = rx - 98;
    ctx.fillStyle = "#101016";
    ctx.fillRect(52, rY, rW, rH);
    ctx.fillStyle = verified ? C.accent : "rgba(255,255,255,0.28)";
    ctx.fillRect(52, rY, 4, rH);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(52, rY, rW, rH);

    ctx.fillStyle = "rgba(255,255,255,0.48)";
    ctx.font = '500 11.5px "JetBrains Mono", monospace';
    ctx.fillText("OUTLAW RANK // BOT ASSIGNED", 70, rY + 24);

    const rankTitle = verified ? String(data.rank || "Camp Drifter").toUpperCase() : "CAMP VISITOR (UNRANKED)";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(rankTitle, 70, rY + 52);

    const prog = verified ? Math.max(0, Math.min(1, Number(data.rankProgress) || 0)) : 0;
    const rightHint = !verified
      ? "JOIN DISCORD TO EARN RANKS"
      : data.nextRank
        ? `NEXT: ${String(data.nextRank).toUpperCase()} (${Math.round(prog * 100)}%)`
        : "MAX OUTLAW RANK ACHIEVED";
    ctx.fillStyle = verified ? "rgba(255,255,255,0.62)" : "rgba(255,255,255,0.42)";
    ctx.font = '500 12px "JetBrains Mono", monospace';
    const rhW = ctx.measureText(rightHint).width;
    ctx.fillText(rightHint, 52 + rW - 18 - rhW, rY + 48);

    // Rank progress rail
    const barX = 70, barY = rY + 66, barW = rW - 36, barH = 5;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(barX, barY, barW, barH);
    if (verified && prog > 0) {
      const fw = Math.max(6, barW * prog);
      ctx.fillStyle = C.accent;
      ctx.fillRect(barX, barY, fw, barH);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(barX + fw - 3, barY - 1, 3, barH + 2);
    }

    // Live Bot Telemetry Strip (4 crisp cells)
    const vibeList = (PX.cfg.pass && PX.cfg.pass.nonGames) || [];
    const chosenGame = String(data.game || "Valorant");
    const isNonGamer = vibeList.some((v) => v.toLowerCase() === chosenGame.toLowerCase());
    const cells = [
      ["VOICE TIME", verified ? String(data.voiceTime || "0m").toUpperCase() : "--", false],
      ["BOUNTY", verified ? ("$" + Number(data.bounty || 100).toLocaleString("en-US")) : "$0", verified],
      ["BEST STREAK", verified ? `${Number(data.streak || 0)} DAYS` : "--", false],
      [isNonGamer ? "SQUAD VIBE" : "MAIN GAME", chosenGame.toUpperCase(), false]
    ];
    const cy = 408, ch = 104, cw = rW / 4;
    cells.forEach(([k, v, accentVal], i) => {
      const x = 52 + i * cw;
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, cy, cw, ch);
      ctx.fillStyle = "rgba(255,255,255,0.46)";
      ctx.font = '500 11.5px "JetBrains Mono", monospace';
      ctx.fillText(k, x + 14, cy + 32);

      let vf = 20;
      ctx.font = `600 ${vf}px "Plus Jakarta Sans", sans-serif`;
      const maxCellW = cw - 26;
      while (vf > 13 && ctx.measureText(v).width > maxCellW) {
        vf -= 1;
        ctx.font = `600 ${vf}px "Plus Jakarta Sans", sans-serif`;
      }
      let vs = v;
      while (vs.length > 3 && ctx.measureText(vs).width > maxCellW) {
        vs = vs.slice(0, -2) + "…";
      }
      ctx.fillStyle = accentVal ? C.accent : "#FFFFFF";
      ctx.fillText(vs, x + 14, cy + 72);
    });

    // Bottom credential footer lines
    const issuedDate = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    ctx.fillStyle = "rgba(255,255,255,0.52)";
    ctx.font = '500 13.5px "JetBrains Mono", monospace';
    ctx.fillText(`SERIAL  ${serialStr}${verified ? "  ·  PERMANENT ID" : "  ·  PREVIEW ONLY"}`, 52, 562);
    ctx.fillText(`REGION  ${String(data.region || "Sri Lanka").toUpperCase()}  //  ${PX.cfg.brand.coords}`, 52, 592);
    ctx.fillText(`ISSUED  ${issuedDate} (SL TIME)  ·  PROXIMA SQUAD`, 52, 622);

    // Right panel footer: Real scannable ISO/IEC 18004 QR Verification + Discord Invite dock
    const divY = 392;
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(rx + 32, divY); ctx.lineTo(w - 32, divY); ctx.stroke();

    const discordUrl = (PX.cfg && PX.cfg.links && PX.cfg.links.discord) || "https://discord.gg/kb7uDbZepf";
    const siteBase = "https://proximasquad.vercel.app";
    const qrMode = (verified && data.qrMode !== "discord") ? "verify" : "discord";
    const qrPayload = qrMode === "verify"
      ? `${siteBase}/?pass=${encodeURIComponent(serialStr)}`
      : discordUrl;

    const qrX = rx + 36, qrY = 424, qrS = 172;
    // Left crimson accent rail beside (outside) the pure-white QR quiet zone
    ctx.fillStyle = verified ? C.accent : "rgba(253,68,73,0.55)";
    ctx.fillRect(qrX - 6, qrY, 4, qrS);

    if (typeof PX.drawQR === "function") {
      PX.drawQR(ctx, qrPayload, qrX, qrY, qrS, { bg: "#FFFFFF", fg: "#09090C", quiet: 3 });
    } else {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(qrX, qrY, qrS, qrS);
    }

    // Crisp scan metadata column beside QR code
    const qtx = qrX + qrS + 18;
    ctx.fillStyle = C.accent;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText("[ SCAN QR ]", qtx, qrY + 22);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    if (qrMode === "verify") {
      ctx.fillText("LIVE VERIFY", qtx, qrY + 56);
      ctx.fillText("+ DISCORD", qtx, qrY + 82);
    } else {
      ctx.fillText("JOIN SQUAD", qtx, qrY + 56);
      ctx.fillText("DISCORD", qtx, qrY + 82);
    }

    ctx.fillStyle = "rgba(255,255,255,0.56)";
    ctx.font = '500 11px "JetBrains Mono", monospace';
    if (qrMode === "verify") {
      ctx.fillText("CHECK LIVE RANK,", qtx, qrY + 114);
      ctx.fillText("STATS & JOIN", qtx, qrY + 131);
      ctx.fillText("PROXIMA SQUAD", qtx, qrY + 148);
    } else {
      ctx.fillText("POINT CAMERA TO", qtx, qrY + 114);
      ctx.fillText("OPEN OFFICIAL", qtx, qrY + 131);
      ctx.fillText("SERVER INVITE", qtx, qrY + 148);
    }

    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText("ISO 18004 // EC-M", qtx, qrY + qrS - 3);

    // Bottom verification URL stamp
    ctx.fillStyle = verified ? "rgba(255,255,255,0.68)" : "rgba(255,255,255,0.44)";
    ctx.font = '500 11.5px "JetBrains Mono", monospace';
    const footLabel = qrMode === "verify"
      ? "PROXIMASQUAD.VERCEL.APP // VERIFY + JOIN"
      : "DISCORD.GG/KB7UDBZEPF // OFFICIAL INVITE";
    ctx.fillText(footLabel, rx + 32, h - 46);

    // Registration crosshairs & outer frame
    drawCrosshair(ctx, rx, cy, 10, C.accent);
    drawCrosshair(ctx, 52, cy, 10, "#FFFFFF");
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  };
})();
