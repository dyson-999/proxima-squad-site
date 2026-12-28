/* =====================================================================
   PROXIMA SQUAD — Sections 03 (About), 04 (Archive), 05 (Star Chart),
   and 07 (Staggered Quotes / Logs)
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, lerp, range, smooth, damp } = PX.m;
  const C = PX.C;

  /* ===================================================================
     03 — EDITORIAL ABOUT & CROSSHAIR STATS (#ECECE8)
     =================================================================== */
  PX.initAbout = function () {
    const section = PX.$("#about");
    if (!section) return;
    const cfg = PX.cfg.about;

    const tagEl = PX.$("#aboutTag");
    const stmtEl = PX.$("#aboutStatement");
    const btnsEl = PX.$("#aboutButtons");
    const statsEl = PX.$("#aboutStats");
    const previewCanvas = PX.$("#aboutCanvas");
    const previewIdxEl = PX.$("#aboutPreviewIdx");

    if (tagEl) tagEl.textContent = cfg.tag;

    // Split statement into individually illuminable words (keep full "Proxima Squad" name)
    let words = [];
    if (stmtEl) {
      const parts = cfg.statement.split(/\s+/);
      stmtEl.innerHTML = parts
        .map((p) => `<span class="w">${p}</span>`)
        .join(" ");
      words = PX.$$(".w", stmtEl);
    }

    // Action buttons
    if (btnsEl) {
      btnsEl.innerHTML = "";
      const b1 = PX.el("a", "btn btn--rail btn--solid", `<span>${cfg.primary}</span><b class="btn__arrow">↗</b>`);
      b1.href = PX.cfg.links.discord;
      b1.target = "_blank"; b1.rel = "noopener";
      const b2 = PX.el("a", "btn btn--rail", `<span>${cfg.secondary}</span><b class="btn__arrow">→</b>`);
      b2.href = cfg.secondaryHref || "#path";
      b2.addEventListener("click", (e) => {
        if (b2.getAttribute("href").startsWith("#")) {
          e.preventDefault();
          PX.scrollToId(b2.getAttribute("href").slice(1));
        }
      });
      btnsEl.append(b1, b2);
    }

    // Prox Apps — 2 custom active bots panel (#proxApps)
    const appsEl = PX.$("#proxApps");
    if (appsEl && Array.isArray(cfg.bots) && cfg.bots.length) {
      appsEl.innerHTML = `
        <div class="prox-apps__head">
          <span class="mono tag">[ PROX APPS — ${PX.pad(cfg.bots.length)} ]</span>
          <span class="mono prox-apps__sync" id="proxAppsSync"><i class="dot"></i> SYNCING LIVE BOT STATUS</span>
        </div>
        <div class="prox-apps__grid">
          ${cfg.bots.map((b, i) => `
            <article class="bot-card" data-bot-id="${b.id}">
              <span class="xh xh--tl"></span><span class="xh xh--br"></span>
              <div class="bot-card__top mono">
                <span class="bot-card__tag">APP ${PX.pad(i + 1)} // ${b.tag}</span>
                <span class="bot-card__status is-pending" data-bot-status><i class="dot"></i> CHECKING</span>
              </div>
              <div class="bot-card__head">
                ${b.logo ? `<img class="bot-card__logo" src="${b.logo}" alt="${b.name} official logo" width="64" height="64" loading="lazy">` : ""}
                <div class="bot-card__title-row">
                  <h3 class="bot-card__name">${b.name}</h3>
                  <span class="bot-card__cmd mono">${b.command}</span>
                </div>
              </div>
              <p class="bot-card__desc">${b.summary}</p>
              <div class="tags" data-bot-badges>
                ${(b.badges || []).map((t) => `<span>${t}</span>`).join("")}
              </div>
            </article>
          `).join("")}
        </div>
      `;
    }

    // 4-row alternating stats grid with '+' crosshair markers on vertical grid intersections
    if (statsEl) {
      statsEl.innerHTML = "";
      const crossCols = [0, 1, 5, 8]; // 8-column grid line offsets
      cfg.stats.forEach((st, i) => {
        const row = PX.el("div", "stat-row");
        row.innerHTML = `
          <span class="stat-row__idx mono">[ 0${i + 1} ]</span>
          <span class="stat-row__value">${st.value}</span>
          <span class="stat-row__label mono">${st.label}</span>
        `;
        crossCols.forEach((colIdx) => {
          const cr = PX.el("i", "cross");
          cr.style.left = `calc(var(--pad) + var(--col) * ${colIdx})`;
          row.appendChild(cr);
        });
        statsEl.appendChild(row);
      });
    }

    // Looping mini mosaic-transition preview canvas (fresh 4:5 frames — zero overlap with Squads)
    const pCtx = previewCanvas ? previewCanvas.getContext("2d") : null;
    const previewSpecs = [
      { motif: "mark",   logo: "assets/gallery/batta-proxima-tattoo.jpg", fit: "contain" },
      { motif: "target", logo: "assets/gallery/about-wukong.jpg",         fit: "cover" },
      { motif: "wave",   logo: "assets/gallery/about-elden.jpg",          fit: "cover" },
      { motif: "grid",   logo: "assets/gallery/about-winds.jpg",          fit: "cover" },
      { motif: "stairs", logo: "assets/gallery/about-crimson.jpg",        fit: "cover" },
      { motif: "bars",   logo: "assets/gallery/about-rdo-snow.jpg",       fit: "cover" }
    ];
    let slideIdx = 0, slideTimer = 0, slideReveal = 1;
    const slides = previewSpecs.map((sp, i) =>
      PX.art.card(sp.motif, 90 + i * 17, {
        bg: i % 2 === 0 ? C.stage : "#14141A",
        code: "LOG-0" + (i + 1),
        logo: sp.logo,
        fit: sp.fit
      }, 480, 600, () => {
        if (pCtx && slideIdx === i) PX.drawMosaic(pCtx, slides[i], 9999);
      })
    );
    if (pCtx) PX.drawMosaic(pCtx, slides[0], 9999);

    PX.addTicker(section, (time, dt) => {
      // Progressive word illumination on scroll
      if (stmtEl && words.length) {
        const rect = stmtEl.getBoundingClientRect();
        const vh = window.innerHeight;
        // Start illuminating when top enters 88% vh, finish when bottom passes 42% vh
        const p = clamp((vh * 0.88 - rect.top) / Math.max(1, rect.height + vh * 0.36));
        const litCount = Math.floor(p * (words.length + 1));
        for (let i = 0; i < words.length; i++) {
          const shouldBeOn = i < litCount;
          if (words[i].classList.contains("on") !== shouldBeOn) {
            words[i].classList.toggle("on", shouldBeOn);
          }
        }
      }

      // Looping mini mosaic preview (3x3 -> crisp)
      if (pCtx) {
        slideTimer += dt;
        if (slideTimer > 3.6) {
          slideTimer = 0;
          slideIdx = (slideIdx + 1) % slides.length;
          slideReveal = 0;
          if (previewIdxEl) previewIdxEl.textContent = PX.pad(slideIdx + 1);
        }
        if (slideReveal < 1) {
          slideReveal = clamp(slideReveal + dt / 0.9);
          const stepIdx = Math.min(PX.MOSAIC_STEPS.length - 1, Math.floor(slideReveal * PX.MOSAIC_STEPS.length));
          PX.drawMosaic(pCtx, slides[slideIdx], PX.MOSAIC_STEPS[stepIdx]);
        }
      }
    });
  };

  /* ===================================================================
     04 — PINNED HORIZONTAL ARCHIVE WITH PIXEL-MOSAIC REVEALS (#ECECE8)
     =================================================================== */
  PX.initArchive = function () {
    const section = PX.$("#archive");
    if (!section) return;
    const cfg = PX.cfg.archive;
    const items = cfg.items;

    const tagEl = PX.$("#archiveTag");
    const titleEl = PX.$("#archiveTitle");
    const introEl = PX.$("#archiveIntro");
    const countEl = PX.$("#archiveCount");
    const trackEl = PX.$("#archiveTrack");
    const ticksEl = PX.$("#rulerTicks");
    const headEl = PX.$("#rulerHead");
    const labelEl = PX.$("#rulerLabel");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) titleEl.textContent = cfg.title;
    if (introEl) introEl.textContent = cfg.intro;

    // Modal elements
    const modal = PX.$("#archiveModal");
    const amCanvas = PX.$("#amCanvas");
    const amId = PX.$("#amId");
    const amCat = PX.$("#amCat");
    const amYear = PX.$("#amYear");
    const amTitle = PX.$("#amTitle");
    const amDesc = PX.$("#amDesc");
    const amStat = PX.$("#amStat");
    const amPrev = PX.$("#amPrev");
    const amNext = PX.$("#amNext");
    let modalIdx = 0;

    function openArchiveModal(idx) {
      modalIdx = (idx + items.length) % items.length;
      const it = items[modalIdx];
      if (amId) amId.textContent = it.id;
      if (amCat) amCat.textContent = "[ " + it.cat + " ]";
      if (amYear) amYear.textContent = it.year + " // " + it.cat.toUpperCase();
      if (amTitle) amTitle.textContent = it.title;
      if (amDesc) amDesc.textContent = it.desc;
      if (amStat) amStat.textContent = it.stat;
      if (amCanvas) {
        const ctx = amCanvas.getContext("2d");
        const paintModal = (srcCanvas) => {
          ctx.clearRect(0, 0, amCanvas.width, amCanvas.height);
          ctx.drawImage(srcCanvas, 0, 0);
        };
        const hi = PX.art.card(it.art, it.seed * 23, { bg: "#0D0D11", code: it.id + " // " + it.year, logo: it.logo, fit: it.fit || "contain" }, 960, 640, () => {
          if (items[modalIdx] === it) paintModal(hi);
        });
        paintModal(hi);
      }
      if (PX.openModal && modal) PX.openModal(modal);
      PX.audio.blip(1120, 0.05, 0.035);
    }

    if (amPrev) amPrev.addEventListener("click", () => openArchiveModal(modalIdx - 1));
    if (amNext) amNext.addEventListener("click", () => openArchiveModal(modalIdx + 1));

    // Build cards + offscreen artwork sources
    const cards = [];
    if (trackEl) {
      trackEl.innerHTML = "";
      items.forEach((it, i) => {
        const btn = PX.el("button", "a-card" + (i % 2 === 1 ? " is-low" : ""));
        btn.type = "button";
        btn.innerHTML = `
          <div class="a-card__frame"><canvas width="520" height="416"></canvas></div>
          <div class="a-card__meta mono"><span>${it.id} · ${it.year}</span><span>${it.cat}</span></div>
          <div class="a-card__title">${it.title}</div>
          <div class="a-card__open mono">Inspect entry →</div>
        `;
        btn.addEventListener("click", () => openArchiveModal(i));
        trackEl.appendChild(btn);

        const c = btn.querySelector("canvas");
        const ctx = c.getContext("2d");
        const cardObj = { el: btn, ctx, src: null, lastStep: -1 };
        const src = PX.art.card(it.art, it.seed * 23, {
          bg: i % 3 === 1 ? "#17171D" : C.stage,
          code: it.id,
          logo: it.logo,
          fit: it.fit || "contain"
        }, 520, 416, () => {
          const step = cardObj.lastStep >= 0 ? PX.MOSAIC_STEPS[cardObj.lastStep] : 3;
          PX.drawMosaic(ctx, src, step);
        });
        cardObj.src = src;
        PX.drawMosaic(ctx, src, 3);
        cards.push(cardObj);
      });
    }

    // Bottom architectural ruler scrubber with clickable ticks
    const totalTicks = (items.length - 1) * 4 + 1;
    if (ticksEl) {
      ticksEl.innerHTML = "";
      for (let t = 0; t < totalTicks; t++) {
        const frac = t / (totalTicks - 1);
        const isMajor = t % 4 === 0;
        const b = document.createElement("button");
        b.type = "button";
        if (isMajor) {
          b.className = "major";
          const itemIdx = t / 4;
          b.innerHTML = `<span>${items[itemIdx].id}</span>`;
        }
        b.setAttribute("aria-label", `Scroll archive to ${Math.round(frac * 100)}%`);
        b.addEventListener("click", () => {
          PX.audio.blip(880 + frac * 420, 0.04, 0.03);
          PX.scrollToProgress(section, frac);
        });
        ticksEl.appendChild(b);
      }
    }

    let maxTx = 0;
    function measure() {
      if (!trackEl) return;
      const vw = window.innerWidth;
      maxTx = Math.max(0, trackEl.scrollWidth - vw + Math.min(120, vw * 0.08));
    }
    measure();
    PX.onResize(measure);

    let smoothP = 0, smoothSkew = 0;

    PX.addTicker(section, (time, dt) => {
      const rawP = PX.progress(section);
      smoothP = damp(smoothP, rawP, 9, dt);

      const targetSkew = clamp(PX.state.velocity * -0.0022, -4.5, 4.5);
      smoothSkew = damp(smoothSkew, targetSkew, 8, dt);

      const tx = -smoothP * maxTx;
      if (trackEl) {
        trackEl.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0) skewX(${smoothSkew.toFixed(2)}deg)`;
      }

      // Sync ruler scrubber & counter
      if (headEl) headEl.style.left = (smoothP * 100).toFixed(3) + "%";
      if (labelEl) labelEl.textContent = PX.pad(Math.round(smoothP * 100), 3);
      const curIdx = clamp(Math.round(smoothP * (items.length - 1)), 0, items.length - 1);
      if (countEl) countEl.textContent = PX.pad(curIdx + 1) + " / " + PX.pad(items.length);

      // Per-card dynamic pixel-mosaic reveal based on horizontal viewport entry
      const vw = window.innerWidth;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const rect = card.el.getBoundingClientRect();
        // Enter from right (rect.left == vw * 1.05 -> 0) and reach crisp near center-right (rect.left <= vw * 0.52 -> 1)
        const enter = clamp((vw * 1.06 - rect.left) / (vw * 0.54));
        const exit = rect.right < vw * 0.14 ? clamp(rect.right / (vw * 0.14)) : 1;
        const vis = clamp(Math.min(enter, exit));
        const stepIdx = clamp(Math.floor(vis * PX.MOSAIC_STEPS.length), 0, PX.MOSAIC_STEPS.length - 1);
        if (stepIdx !== card.lastStep) {
          card.lastStep = stepIdx;
          PX.drawMosaic(card.ctx, card.src, PX.MOSAIC_STEPS[stepIdx]);
        }
      }
    }, (vis) => {
      if (vis) smoothP = PX.progress(section);
    });
  };

  /* ===================================================================
     05 — PINNED 3D STAR-CHART CONSTELLATION PROGRESSION (#0D0D10)
     =================================================================== */
  PX.initStars = function () {
    const section = PX.$("#path");
    const canvas = PX.$("#starsCanvas");
    if (!section || !canvas) return;

    const cfg = PX.cfg.path;
    const tiers = cfg.tiers;
    const ctx = canvas.getContext("2d");

    const tagEl = PX.$("#pathTag");
    const titleEl = PX.$("#pathTitle");
    const delEl = PX.$("#deliverable");
    const delCode = PX.$("#delCode");
    const delName = PX.$("#delName");
    const delText = PX.$("#delText");
    const delPerks = PX.$("#delPerks");
    const tiersEl = PX.$("#tiers");
    const telemetryEl = PX.$("#starsTelemetry");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) {
      titleEl.innerHTML = `${cfg.headlineA} <span class="glow">${cfg.glowWord}</span> ${cfg.headlineB}`;
    }

    // Build 4-step clickable tier scrubber
    const tierBtns = [];
    if (tiersEl) {
      tiersEl.innerHTML = "";
      tiers.forEach((tr, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = `<span>${tr.code}</span><b>${tr.name}</b><i></i>`;
        b.addEventListener("click", () => {
          PX.audio.blip(780 + i * 110, 0.05, 0.035);
          PX.scrollToProgress(section, i / (tiers.length - 1));
        });
        tiersEl.appendChild(b);
        tierBtns.push({ btn: b, bar: b.querySelector("i") });
      });
    }

    // Generate deterministic multi-depth 3D starfield
    const rand = PX.rng(404);
    const stars = [];
    for (let i = 0; i < 240; i++) {
      const z = 0.25 + rand() * 1.0; // depth layer
      stars.push({
        x: rand(),
        y: rand(),
        z,
        size: (0.7 + rand() * 1.4) * z,
        alpha: 0.22 + rand() * 0.68,
        phase: rand() * Math.PI * 2,
        red: rand() > 0.93
      });
    }

    // 4 angled constellation waypoint nodes (normalized viewport coords)
    // Positioned cleanly below headline on left-to-center so horizontal leader connects to right deliverable card
    const nodes = [
      { x: 0.14, y: 0.74 },
      { x: 0.29, y: 0.59 },
      { x: 0.44, y: 0.46 },
      { x: 0.57, y: 0.34 }
    ];

    let activeTier = -1;
    function setTier(idx, silent) {
      if (idx === activeTier) return;
      activeTier = idx;
      const tr = tiers[idx];
      if (delCode) delCode.textContent = tr.code;
      if (delName) delName.textContent = tr.name;
      if (delText) delText.textContent = tr.deliverable;
      if (delPerks) delPerks.innerHTML = tr.perks.map((p) => `<span>${p}</span>`).join("");
      tierBtns.forEach((o, i) => o.btn.classList.toggle("is-active", i === idx));
      if (!silent) PX.audio.blip(860 + idx * 90, 0.045, 0.03);
    }
    setTier(0, true);

    let smoothP = PX.progress(section);

    function renderStars(time, dt, snap) {
      const { w, h, d, cw, ch } = PX.fitCanvas(canvas, 2);
      const rawP = PX.progress(section);
      smoothP = (snap || Math.abs(smoothP - rawP) > 0.35) ? rawP : damp(smoothP, rawP, 8, dt);

      const segFloat = smoothP * (tiers.length - 1);
      const idx = clamp(Math.round(segFloat), 0, tiers.length - 1);
      setTier(idx, false);

      // Update tier progress bars
      tierBtns.forEach((o, i) => {
        let fill = 0;
        if (i < Math.floor(segFloat)) fill = 1;
        else if (i === Math.floor(segFloat)) fill = clamp(segFloat - i);
        if (i === tiers.length - 1 && smoothP > 0.98) fill = 1;
        o.bar.style.transform = `scaleX(${fill.toFixed(3)})`;
      });

      // Draw HiDPI starfield & trajectory
      ctx.save();
      ctx.scale(d, d);
      ctx.fillStyle = C.stars;
      ctx.fillRect(0, 0, cw, ch);

      const mx = PX.state.mouse.sx;
      const my = PX.state.mouse.sy;

      // Subtle celestial coordinate hairlines
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      for (let gx = 1; gx < 8; gx++) {
        const x = (cw / 8) * gx;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke();
      }
      for (let gy = 1; gy < 6; gy++) {
        const y = (ch / 6) * gy;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke();
      }

      // Layered 3D parallax stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        let sx = (s.x * cw - mx * 28 * s.z - smoothP * 70 * s.z) % cw;
        let sy = (s.y * ch - my * 22 * s.z + smoothP * 35 * s.z) % ch;
        if (sx < 0) sx += cw;
        if (sy < 0) sy += ch;
        const tw = 0.65 + 0.35 * Math.sin(time * 1.8 + s.phase);
        ctx.fillStyle = s.red ? `rgba(253,68,73,${(s.alpha * tw).toFixed(3)})` : `rgba(255,255,255,${(s.alpha * tw).toFixed(3)})`;
        ctx.fillRect(sx, sy, s.size, s.size);
      }

      // Convert waypoint nodes to screen coords (compact gracefully on narrow screens)
      const mobile = cw < 760;
      const pts = nodes.map((n, i) => ({
        x: mobile ? cw * (0.14 + i * 0.24) : cw * n.x,
        y: mobile ? ch * (0.44 - i * 0.03) : ch * n.y
      }));

      // Unvisited dashed trajectory line
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.24)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.restore();

      // Interpolate current reticle position along segments
      const segIdx = Math.min(pts.length - 2, Math.floor(segFloat));
      const segT = clamp(segFloat - segIdx);
      const rx = lerp(pts[segIdx].x, pts[segIdx + 1].x, segT);
      const ry = lerp(pts[segIdx].y, pts[segIdx + 1].y, segT);

      // Illuminated passed segments
      ctx.save();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i <= segIdx; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.restore();

      // Waypoint '+' nodes + labels
      ctx.font = '500 10.5px "JetBrains Mono", monospace';
      pts.forEach((p, i) => {
        const passed = segFloat >= i - 0.05;
        const size = passed ? 8 : 6;
        ctx.strokeStyle = passed ? "#FFFFFF" : "rgba(255,255,255,0.42)";
        ctx.lineWidth = passed ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(p.x - size, p.y); ctx.lineTo(p.x + size, p.y);
        ctx.moveTo(p.x, p.y - size); ctx.lineTo(p.x, p.y + size);
        ctx.stroke();

        ctx.fillStyle = passed ? C.accent : "rgba(255,255,255,0.45)";
        ctx.fillText(tiers[i].code, p.x + 11, p.y + 18);
      });

      // Position floating deliverable card smoothly beside reticle
      if (delEl) {
        const cardH = delEl.offsetHeight || 220;
        const minY = mobile ? ch * 0.50 : Math.max(150, ch * 0.24);
        const maxY = Math.max(minY, ch - cardH - (mobile ? 100 : 120));
        const targetY = mobile ? minY : clamp(ry - cardH * 0.45, minY, maxY);
        delEl.style.transform = `translate3d(0, ${targetY.toFixed(1)}px, 0)`;

        // Dashed horizontal leader line projecting from reticle to deliverable card left edge
        if (!mobile) {
          const delRect = delEl.getBoundingClientRect();
          const secRect = canvas.getBoundingClientRect();
          const targetX = delRect.left - secRect.left;
          const anchorY = targetY + cardH * 0.45;
          ctx.save();
          ctx.strokeStyle = "rgba(253,68,73,0.78)";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(rx + 26, ry);
          ctx.lineTo(targetX - 36, ry);
          ctx.lineTo(targetX, anchorY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.accent;
          ctx.fillRect(targetX - 3, anchorY - 3, 6, 6);
          ctx.restore();
        }
      }

      // Rotating dashed glowing reticle around (rx, ry)
      const grad = ctx.createRadialGradient(rx, ry, 2, rx, ry, 48);
      grad.addColorStop(0, "rgba(253, 68, 73, 0.5)");
      grad.addColorStop(0.5, "rgba(253, 68, 73, 0.14)");
      grad.addColorStop(1, "rgba(253, 68, 73, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(rx, ry, 48, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(time * 0.85 + smoothP * Math.PI * 2);
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();

      ctx.rotate(-time * 1.4);
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Core square pip
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(rx - 2.5, ry - 2.5, 5, 5);

      ctx.restore();

      // Astronomical telemetry readout
      if (telemetryEl) {
        const cur = tiers[idx];
        const distLy = (4.24 + smoothP * 118.6).toFixed(2);
        const vec = (smoothP * 360).toFixed(1).padStart(5, "0");
        telemetryEl.innerHTML = `
          <span>RA <b>${cur.ra}</b></span>
          <span>DEC <b>${cur.dec}</b></span>
          <span>DIST <b>${distLy} LY</b> · VEC <b>${vec}°</b></span>
        `;
      }
    }

    renderStars(0, 0.016, true);
    PX.addTicker(section, (time, dt) => renderStars(time, dt, false), (vis) => {
      if (vis) renderStars(PX.state.time, 0.016, true);
    });
  };

  /* ===================================================================
     07 — 2-COLUMN STAGGERED QUOTES / LOGS (#ECECE8)
     =================================================================== */
  PX.initQuotes = function () {
    const cfg = PX.cfg.logs;
    const tagEl = PX.$("#logsTag");
    const titleEl = PX.$("#logsTitle");
    const container = PX.$("#quotes");
    if (!container) return;

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) titleEl.textContent = cfg.title;

    container.innerHTML = "";
    const colA = PX.el("div", "quotes__col");
    const colB = PX.el("div", "quotes__col");

    cfg.quotes.forEach((q, i) => {
      const art = PX.el("article", "quote");
      art.innerHTML = `
        <div class="quote__n mono"><span>LOG // ${PX.pad(i + 1)}</span><span>VERIFIED</span></div>
        <p>“${q.text}”</p>
        <footer class="mono"><b>${q.who}</b><span>${q.role}</span></footer>
      `;
      (i % 2 === 0 ? colA : colB).appendChild(art);
    });

    container.append(colA, colB);
  };

  /* ===================================================================
     07B — ORIGIN DUO / FOUNDERS (#ECECE8)
     =================================================================== */
  PX.initFounders = function () {
    const cfg = PX.cfg.founders;
    const grid = PX.$("#foundersGrid");
    if (!cfg || !grid) return;

    const tagEl = PX.$("#foundersTag");
    const titleEl = PX.$("#foundersTitle");
    const introEl = PX.$("#foundersIntro");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) titleEl.textContent = cfg.title;
    if (introEl) introEl.textContent = cfg.intro;

    grid.innerHTML = cfg.items.map((f) => `
      <article class="founder-card">
        <span class="xh xh--tl"></span><span class="xh xh--br"></span>
        <div class="founder-card__top mono">
          <span>${f.code}</span>
          <span class="founder-card__role">${f.role}</span>
        </div>
        <div class="founder-card__head">
          <img class="founder-card__avatar" src="${f.photo}" alt="${f.name} (${f.callsign})" width="104" height="104" loading="lazy">
          <div class="founder-card__id">
            <h3 class="founder-card__name">${f.name}</h3>
            <span class="founder-card__ign mono">AKA // ${f.callsign}</span>
          </div>
        </div>
        <p class="founder-card__bio">${f.bio}</p>
      </article>
    `).join("");
  };

  /* ===================================================================
     07C — INTERACTIVE MERCH CONCEPT (3D FLIP + TILT + SIZE SELECTOR)
     =================================================================== */
  PX.initMerch = function () {
    const cfg = PX.cfg.merch;
    const stage = PX.$("#merchStage");
    const card = PX.$("#merchCard");
    if (!cfg || !stage || !card) return;

    const tagEl = PX.$("#merchTag");
    const statusEl = PX.$("#merchStatus");
    const titleEl = PX.$("#merchTitle");
    const descEl = PX.$("#merchDesc");
    const frontImg = PX.$("#merchFrontImg");
    const backImg = PX.$("#merchBackImg");
    const viewLabel = PX.$("#merchViewLabel");
    const sizeHud = PX.$("#merchSizeHud");
    const fitNote = PX.$("#merchFitNote");
    const sizesEl = PX.$("#merchSizes");
    const chestEl = PX.$("#msChest");
    const lengthEl = PX.$("#msLength");
    const shoulderEl = PX.$("#msShoulder");
    const tagsEl = PX.$("#merchTags");
    const voteBtn = PX.$("#merchVoteBtn");
    const flipBtn = PX.$("#merchFlipBtn");
    const hintEl = PX.$("#merchHint");
    const viewBtns = PX.$$("#merchViews button");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (statusEl) statusEl.textContent = cfg.status;
    if (titleEl) titleEl.textContent = cfg.title;
    if (descEl) descEl.textContent = cfg.desc;
    if (frontImg) frontImg.src = cfg.frontImage;
    if (backImg) backImg.src = cfg.backImage;
    if (hintEl) hintEl.textContent = cfg.hint;
    if (tagsEl) tagsEl.innerHTML = (cfg.tags || []).map((t) => `<span>${t}</span>`).join("");

    let isBack = false;
    let activeSize = (cfg.sizes || []).find((s) => s.id === cfg.defaultSize) || (cfg.sizes && cfg.sizes[0]);
    let tiltX = 0, tiltY = 0;

    function updateTransform(pulse) {
      const baseRotY = isBack ? 180 : 0;
      const sc = activeSize ? activeSize.scale : 1;
      card.style.transform = `scale(${sc.toFixed(3)}) rotateX(${tiltX.toFixed(2)}deg) rotateY(${(baseRotY + tiltY).toFixed(2)}deg)`;
      if (pulse) {
        card.classList.remove("is-pulsing");
        void card.offsetWidth;
        card.classList.add("is-pulsing");
      }
    }

    function setView(back, silent) {
      isBack = !!back;
      if (viewLabel) {
        const txt = isBack ? "[ VIEW // BACK ]" : "[ VIEW // FRONT ]";
        if (silent) viewLabel.textContent = txt;
        else PX.scramble(viewLabel, txt, { duration: 420 });
      }
      viewBtns.forEach((b) => b.classList.toggle("is-active", (b.dataset.view === "back") === isBack));
      updateTransform(false);
      if (!silent) PX.audio.blip(isBack ? 960 : 780, 0.055, 0.038);
    }

    viewBtns.forEach((b) => {
      b.addEventListener("click", () => setView(b.dataset.view === "back", false));
    });
    if (flipBtn) {
      flipBtn.addEventListener("click", () => setView(!isBack, false));
    }
    stage.addEventListener("click", () => setView(!isBack, false));
    stage.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setView(!isBack, false);
      }
    });

    // Subtle 3D mouse-tilt parallax over the studio showcase
    stage.addEventListener("pointermove", (e) => {
      if (PX.reduced) return;
      const r = stage.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
      tiltY = nx * 10;
      tiltX = -ny * 7;
      card.classList.add("is-tilting");
      updateTransform(false);
    });
    stage.addEventListener("pointerleave", () => {
      tiltX = 0; tiltY = 0;
      card.classList.remove("is-tilting");
      updateTransform(false);
    });

    // Interactive Size Selector with animated measurement readout
    const sizeBtns = [];
    function selectSize(sz, silent) {
      if (!sz) return;
      activeSize = sz;
      sizeBtns.forEach((o) => o.btn.classList.toggle("is-active", o.sz.id === sz.id));
      if (sizeHud) sizeHud.textContent = `SIZE // ${sz.id} · 280 GSM`;
      if (fitNote) fitNote.textContent = `${sz.fit} FIT`;
      if (voteBtn) {
        const sp = voteBtn.querySelector("span");
        if (sp) sp.textContent = `Vote size ${sz.id} in Discord`;
      }
      if (silent) {
        if (chestEl) chestEl.textContent = sz.chest;
        if (lengthEl) lengthEl.textContent = sz.length;
        if (shoulderEl) shoulderEl.textContent = sz.shoulder;
      } else {
        if (chestEl) PX.scramble(chestEl, sz.chest, { duration: 420 });
        if (lengthEl) PX.scramble(lengthEl, sz.length, { duration: 460 });
        if (shoulderEl) PX.scramble(shoulderEl, sz.shoulder, { duration: 500 });
        PX.audio.blip(720 + (cfg.sizes.indexOf(sz) * 75), 0.05, 0.035);
      }
      updateTransform(!silent);
    }

    if (sizesEl && Array.isArray(cfg.sizes)) {
      sizesEl.innerHTML = "";
      cfg.sizes.forEach((sz) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = `<span>${sz.id}</span><i></i>`;
        b.addEventListener("click", () => selectSize(sz, false));
        sizesEl.appendChild(b);
        sizeBtns.push({ btn: b, sz });
      });
    }

    // Vote Size in Discord: copies formatted size vote + opens Discord invite
    if (voteBtn) {
      let resetTimer = null;
      voteBtn.addEventListener("click", () => {
        const szId = activeSize ? activeSize.id : "L";
        const msg = `👕 Proxima Tee 01 Concept — Interested in Size: ${szId}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).catch(() => {});
        }
        const sp = voteBtn.querySelector("span");
        if (sp) sp.textContent = `Copied Size ${szId} · Opening Discord`;
        PX.audio.blip(1260, 0.07, 0.04);
        window.open(PX.cfg.links.discord, "_blank", "noopener");
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          if (sp && activeSize) sp.textContent = `Vote size ${activeSize.id} in Discord`;
        }, 2800);
      });
    }

    setView(false, true);
    selectSize(activeSize, true);
  };
})();
