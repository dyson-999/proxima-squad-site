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
              ${b.audioPreview ? `
                <div class="bot-deck" data-deck-id="${b.id}">
                  <div class="bot-deck__head mono">
                    <span class="bot-deck__label"><i class="dot"></i><span>${b.audioPreview.deckLabel}</span></span>
                    <div class="bot-deck__right">
                      <span class="bot-deck__eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
                      <span class="bot-deck__time" data-deck-time>READY</span>
                      <button type="button" class="bot-deck__stop" data-deck-stop aria-label="Stop audio preview" hidden>■</button>
                    </div>
                  </div>
                  <div class="bot-deck__grid">
                    ${b.audioPreview.tracks.map((tr, ti) => `
                      <button type="button" class="bot-deck__btn mono" data-deck-track="${ti}">
                        <span class="bot-deck__glyph" aria-hidden="true">▶</span>
                        <span class="bot-deck__name">${tr.label}</span>
                        <i class="bot-deck__rail"></i>
                      </button>
                    `).join("")}
                  </div>
                  <div class="bot-deck__bar" data-deck-bar role="slider" aria-label="Audio preview progress" tabindex="0"><b data-deck-fill></b></div>
                  <div class="bot-deck__caption mono" data-deck-caption>${b.audioPreview.idleText}</div>
                </div>
              ` : ""}
              <div class="tags" data-bot-badges>
                ${(b.badges || []).map((t) => `<span>${t}</span>`).join("")}
              </div>
            </article>
          `).join("")}
        </div>
      `;

      // Interactive Sound Preview Controller (Prox Morgan Voice + Frontier Radio Tuner)
      const decks = new Map();
      let activeDeckId = null;
      let activeTrackIdx = -1;
      let activeAudio = null;
      let audioRaf = 0;

      function fmtSec(s) {
        if (!isFinite(s) || s < 0) return "0:00";
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${sec < 10 ? "0" : ""}${sec}`;
      }

      function stopPreview(restoreIdle) {
        if (audioRaf) { cancelAnimationFrame(audioRaf); audioRaf = 0; }
        if (activeAudio) {
          try { activeAudio.pause(); activeAudio.currentTime = 0; } catch (_) {}
          activeAudio.onended = null;
          activeAudio.onerror = null;
          activeAudio = null;
        }
        if (activeDeckId && decks.has(activeDeckId)) {
          const d = decks.get(activeDeckId);
          d.el.classList.remove("is-playing");
          d.btns.forEach((btn) => {
            btn.classList.remove("is-active");
            const g = btn.querySelector(".bot-deck__glyph");
            if (g) g.textContent = "▶";
          });
          if (d.fillEl) d.fillEl.style.transform = "scaleX(0)";
          if (d.timeEl) d.timeEl.textContent = "READY";
          if (d.stopEl) d.stopEl.hidden = true;
          if (restoreIdle && d.captionEl) d.captionEl.textContent = d.cfg.idleText;
        }
        activeDeckId = null;
        activeTrackIdx = -1;
        if (PX.audio && PX.audio.duck) PX.audio.duck(false);
      }

      function tickAudio() {
        if (!activeAudio || !activeDeckId || !decks.has(activeDeckId)) return;
        const d = decks.get(activeDeckId);
        const dur = activeAudio.duration || 0;
        const cur = activeAudio.currentTime || 0;
        if (dur > 0) {
          if (d.fillEl) d.fillEl.style.transform = `scaleX(${clamp(cur / dur).toFixed(4)})`;
          if (d.timeEl) d.timeEl.textContent = `${fmtSec(cur)} / ${fmtSec(dur)}`;
        }
        if (!activeAudio.paused && !activeAudio.ended) {
          audioRaf = requestAnimationFrame(tickAudio);
        }
      }

      function playTrack(deckId, trackIdx) {
        const d = decks.get(deckId);
        if (!d) return;
        const tr = d.cfg.tracks[trackIdx];
        if (!tr) return;

        // Clicking the currently active button toggles playback off cleanly
        if (activeDeckId === deckId && activeTrackIdx === trackIdx && activeAudio && !activeAudio.paused) {
          stopPreview(true);
          PX.audio.blip(520, 0.04, 0.03);
          return;
        }

        stopPreview(true);
        const audioEl = new Audio(tr.file);
        audioEl.preload = "auto";
        audioEl.volume = deckId === "frontier-radio" ? 0.82 : 0.96;

        activeDeckId = deckId;
        activeTrackIdx = trackIdx;
        activeAudio = audioEl;

        d.el.classList.add("is-playing");
        d.btns.forEach((btn, i) => {
          const isCur = i === trackIdx;
          btn.classList.toggle("is-active", isCur);
          const g = btn.querySelector(".bot-deck__glyph");
          if (g) g.textContent = isCur ? "■" : "▶";
        });
        if (d.timeEl) d.timeEl.textContent = "LOADING";
        if (d.stopEl) d.stopEl.hidden = false;
        if (d.captionEl) PX.scramble(d.captionEl, tr.caption, { duration: 480 });
        if (PX.audio && PX.audio.duck) PX.audio.duck(true);

        audioEl.addEventListener("loadedmetadata", () => {
          if (activeAudio === audioEl && d.timeEl) {
            d.timeEl.textContent = `0:00 / ${fmtSec(audioEl.duration)}`;
          }
        });
        audioEl.onended = () => {
          if (activeAudio === audioEl) stopPreview(true);
        };
        audioEl.onerror = () => {
          if (activeAudio === audioEl) {
            if (d.captionEl) d.captionEl.textContent = "Preview unavailable — join Discord to hear it live!";
            stopPreview(false);
          }
        };

        const p = audioEl.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (activeAudio === audioEl) {
              audioRaf = requestAnimationFrame(tickAudio);
            }
          }).catch(() => {
            if (activeAudio === audioEl) {
              if (d.captionEl) d.captionEl.textContent = "Tap again to allow audio playback.";
              stopPreview(false);
            }
          });
        } else {
          audioRaf = requestAnimationFrame(tickAudio);
        }
      }

      cfg.bots.forEach((b) => {
        if (!b.audioPreview) return;
        const deckEl = appsEl.querySelector(`.bot-deck[data-deck-id="${b.id}"]`);
        if (!deckEl) return;
        const btns = PX.$$("[data-deck-track]", deckEl);
        const fillEl = deckEl.querySelector("[data-deck-fill]");
        const timeEl = deckEl.querySelector("[data-deck-time]");
        const stopEl = deckEl.querySelector("[data-deck-stop]");
        const barEl = deckEl.querySelector("[data-deck-bar]");
        const captionEl = deckEl.querySelector("[data-deck-caption]");
        decks.set(b.id, { el: deckEl, cfg: b.audioPreview, btns, fillEl, timeEl, stopEl, barEl, captionEl });

        btns.forEach((btn, idx) => {
          btn.addEventListener("click", () => playTrack(b.id, idx));
        });
        if (stopEl) {
          stopEl.addEventListener("click", () => {
            stopPreview(true);
            PX.audio.blip(480, 0.04, 0.03);
          });
        }
        if (barEl) {
          barEl.addEventListener("click", (e) => {
            if (activeDeckId !== b.id || !activeAudio || !activeAudio.duration) return;
            const r = barEl.getBoundingClientRect();
            const frac = clamp((e.clientX - r.left) / Math.max(1, r.width));
            activeAudio.currentTime = frac * activeAudio.duration;
          });
        }
      });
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
        // Smooth mosaic unblur on right-edge entry; guarantee 100% crisp once fully on screen (including last card)
        const byLeft = clamp((vw * 1.04 - rect.left) / (vw * 0.34));
        const byRight = rect.right <= vw * 0.98 && rect.left >= -rect.width * 0.25 ? 1 : 0;
        const enter = Math.max(byLeft, byRight);
        const exit = rect.right < vw * 0.12 ? clamp(rect.right / (vw * 0.12)) : 1;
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
     05 — TRUE 3D FLY-THROUGH OUTLAW RANK GRAPH (#0D0D10)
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
    const subEl = PX.$("#pathSub");
    const delEl = PX.$("#deliverable");
    const delCode = PX.$("#delCode");
    const delReq = PX.$("#delReq");
    const delName = PX.$("#delName");
    const delText = PX.$("#delText");
    const delPerks = PX.$("#delPerks");
    const tiersEl = PX.$("#tiers");
    const telemetryEl = PX.$("#starsTelemetry");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) {
      titleEl.innerHTML = `${cfg.headlineA} <span class="glow">${cfg.glowWord}</span> ${cfg.headlineB}`;
    }
    if (subEl && cfg.subtitle) {
      subEl.textContent = cfg.subtitle;
    }

    // Build 4-step clickable tier scrubber
    const tierBtns = [];
    if (tiersEl) {
      tiersEl.innerHTML = "";
      tiers.forEach((tr, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = `<span>${tr.code} · ${tr.hours || ""}</span><b>${tr.name}</b><i></i>`;
        b.addEventListener("click", () => {
          PX.audio.blip(780 + i * 110, 0.05, 0.035);
          PX.scrollToProgress(section, i / (tiers.length - 1));
        });
        tiersEl.appendChild(b);
        tierBtns.push({ btn: b, bar: b.querySelector("i") });
      });
    }

    // Deterministic 3D volumetric starfield & embers spanning z = 0..22
    const rand = PX.rng(404);
    const Z_SPAN = 22.0;
    const stars = [];
    for (let i = 0; i < 420; i++) {
      stars.push({
        x: (rand() - 0.5) * 26.0,
        y: (rand() - 0.5) * 16.0,
        z: rand() * Z_SPAN,
        size: 0.7 + rand() * 1.5,
        alpha: 0.25 + rand() * 0.72,
        phase: rand() * Math.PI * 2,
        red: rand() > 0.87
      });
    }

    // 4 Rank Waypoints placed along a sweeping 3D flight trajectory (world space x, y, z)
    // As scroll advances 0 -> 1, the 3D camera flies directly INTO the graph along +Z!
    const waypoints3D = [
      { x: -1.85, y: -0.95, z: 4.0  }, // R-01 Camp Drifter (0h+)
      { x: -0.65, y: -0.30, z: 7.4  }, // R-02 Trail Hand (10h+)
      { x:  0.55, y:  0.35, z: 10.8 }, // R-03 Posse Rider (50h+)
      { x:  1.45, y:  0.90, z: 14.2 }  // R-04 Campfire Legend (200h+)
    ];
    const FLOOR_Y = -2.45;

    let activeTier = -1;
    function setTier(idx, silent) {
      if (idx === activeTier) return;
      activeTier = idx;
      const tr = tiers[idx];
      if (delCode) delCode.textContent = tr.code;
      if (delReq) delReq.textContent = tr.req || `${tr.ra} · ${tr.dec}`;
      if (delName) delName.textContent = tr.name;
      if (delText) delText.textContent = tr.deliverable;
      if (delPerks) delPerks.innerHTML = tr.perks.map((p) => `<span>${p}</span>`).join("");
      tierBtns.forEach((o, i) => o.btn.classList.toggle("is-active", i === idx));
      if (!silent) PX.audio.blip(860 + idx * 90, 0.045, 0.03);
    }
    setTier(0, true);

    let smoothP = PX.progress(section);
    let smoothVel = 0;

    function renderStars(time, dt, snap) {
      const { d, cw, ch } = PX.fitCanvas(canvas, 2);
      const rawP = PX.progress(section);
      const prevP = smoothP;
      smoothP = (snap || Math.abs(smoothP - rawP) > 0.35) ? rawP : damp(smoothP, rawP, 8, dt);
      const instVel = Math.abs(smoothP - prevP) / Math.max(0.008, dt);
      smoothVel = damp(smoothVel, Math.min(2.5, instVel * 3.2), 7, dt);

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

      const mobile = cw < 760;
      const mx = PX.state.mouse.sx;
      const my = PX.state.mouse.sy;

      // Interpolate active target point along the 3D spline
      const segIdx = Math.min(waypoints3D.length - 2, Math.floor(segFloat));
      const segT = clamp(segFloat - segIdx);
      const focusX = lerp(waypoints3D[segIdx].x, waypoints3D[segIdx + 1].x, segT);
      const focusY = lerp(waypoints3D[segIdx].y, waypoints3D[segIdx + 1].y, segT);
      const focusZ = lerp(waypoints3D[segIdx].z, waypoints3D[segIdx + 1].z, segT);

      // True 3D fly-through camera trailing cleanly behind the active rank waypoint!
      const camX = lerp(-0.5, 1.3, smoothP) + mx * 0.65;
      const camY = lerp(-0.2, 0.6, smoothP) - my * 0.42;
      const camZ = focusZ - (mobile ? 4.4 : 3.7);
      const fov = Math.min(cw, ch) * (mobile ? 0.88 : 0.98);
      const vpX = mobile ? cw * 0.5 : cw * 0.40;
      const vpY = mobile ? ch * 0.43 : ch * 0.55;

      function proj3D(wx, wy, wz) {
        const dz = wz - camZ;
        if (dz <= 0.18) return null;
        const s = fov / dz;
        return {
          x: vpX + (wx - camX) * s,
          y: vpY - (wy - camY) * s,
          dz,
          s
        };
      }

      ctx.save();
      ctx.scale(d, d);
      ctx.fillStyle = C.stars;
      ctx.fillRect(0, 0, cw, ch);

      // Subtle deep-space radial nebula glow around vanishing focus
      const neb = ctx.createRadialGradient(vpX, vpY, 20, vpX, vpY, Math.max(cw, ch) * 0.65);
      neb.addColorStop(0, "rgba(253, 68, 73, 0.085)");
      neb.addColorStop(0.45, "rgba(253, 68, 73, 0.02)");
      neb.addColorStop(1, "rgba(13, 13, 16, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, cw, ch);

      // 1. 3D Perspective Floor Grid & Depth Tunnel Gates (creates true "flying inside the graph" depth!)
      const zMin = Math.floor(camZ) + 1;
      const zMax = zMin + 15;

      // Longitudinal 3D floor & ceiling vanishing rails
      ctx.lineWidth = 1;
      for (let gx = -6; gx <= 6; gx += 2) {
        const pNear = proj3D(gx * 1.15, FLOOR_Y, camZ + 0.6);
        const pFar = proj3D(gx * 1.15, FLOOR_Y, camZ + 16.5);
        if (pNear && pFar) {
          const isAxis = gx === 0;
          ctx.strokeStyle = isAxis ? "rgba(253,68,73,0.22)" : "rgba(255,255,255,0.065)";
          ctx.beginPath();
          ctx.moveTo(pNear.x, pNear.y);
          ctx.lineTo(pFar.x, pFar.y);
          ctx.stroke();
        }
      }

      // Cross-depth 3D floor rungs & subtle architectural tunnel gates rushing past camera
      for (let gz = zMin; gz <= zMax; gz += 1) {
        const relZ = gz - camZ;
        const fade = clamp(1 - relZ / 16.0) * clamp(relZ / 1.4);
        if (fade <= 0.01) continue;

        const fl = proj3D(-7.2, FLOOR_Y, gz);
        const fr = proj3D(7.2, FLOOR_Y, gz);
        if (fl && fr) {
          ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.11).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(fl.x, fl.y); ctx.lineTo(fr.x, fr.y); ctx.stroke();
        }

        // Every 2.0 depth units: full 3D architectural tunnel gate frame rushing past viewer
        if (gz % 2 === 0) {
          const tl = proj3D(-5.8, 3.2, gz);
          const tr = proj3D(5.8, 3.2, gz);
          const bl = proj3D(-5.8, FLOOR_Y, gz);
          const br = proj3D(5.8, FLOOR_Y, gz);
          if (tl && tr && bl && br) {
            ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.085).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y);
            ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y);
            ctx.closePath();
            ctx.stroke();

            // Corner red tick pip on gate frames
            ctx.fillStyle = `rgba(253,68,73,${(fade * 0.42).toFixed(3)})`;
            ctx.fillRect(tl.x - 1.5, tl.y - 1.5, 3, 3);
            ctx.fillRect(tr.x - 1.5, tr.y - 1.5, 3, 3);
          }
        }
      }

      // 2. Volumetric 3D Warp Starfield rushing forward along Z as you scroll
      const travelZ = smoothP * 14.5 + time * 0.22;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        let wz = ((s.z - travelZ) % Z_SPAN + Z_SPAN) % Z_SPAN + camZ + 0.35;
        const p = proj3D(s.x, s.y, wz);
        if (!p || p.x < -40 || p.x > cw + 40 || p.y < -40 || p.y > ch + 40) continue;

        const depthFade = clamp(1 - p.dz / Z_SPAN) * clamp(p.dz / 1.2);
        const tw = 0.72 + 0.28 * Math.sin(time * 2.1 + s.phase);
        const a = s.alpha * depthFade * tw;
        const rad = clamp(s.size * (3.2 / Math.max(0.8, p.dz)), 0.7, 3.4);

        // Motion-blur warp streak when scrolling rapidly into the 3D graph
        if (smoothVel > 0.08 && p.dz < 14) {
          const pPrev = proj3D(s.x, s.y, wz + 0.35 + smoothVel * 0.75);
          if (pPrev) {
            ctx.strokeStyle = s.red ? `rgba(253,68,73,${(a * 0.85).toFixed(3)})` : `rgba(255,255,255,${(a * 0.65).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.8, rad * 0.75);
            ctx.beginPath(); ctx.moveTo(pPrev.x, pPrev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
            continue;
          }
        }
        ctx.fillStyle = s.red ? `rgba(253,68,73,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.fillRect(p.x - rad * 0.5, p.y - rad * 0.5, rad, rad);
      }

      // 3. Project 3D Rank Waypoint Constellation & Altitude Drop-Lines
      const projNodes = waypoints3D.map((wp) => ({
        pt: proj3D(wp.x, wp.y, wp.z),
        floor: proj3D(wp.x, FLOOR_Y, wp.z),
        wp
      }));

      // Unvisited dashed 3D trajectory spline (sampled finely for true perspective curve)
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.26)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      let started = false;
      for (let step = 0; step <= 60; step++) {
        const f = (step / 60) * (waypoints3D.length - 1);
        const i0 = Math.min(waypoints3D.length - 2, Math.floor(f));
        const t0 = f - i0;
        const wx = lerp(waypoints3D[i0].x, waypoints3D[i0 + 1].x, t0);
        const wy = lerp(waypoints3D[i0].y, waypoints3D[i0 + 1].y, t0);
        const wz = lerp(waypoints3D[i0].z, waypoints3D[i0 + 1].z, t0);
        const p = proj3D(wx, wy, wz);
        if (!p) continue;
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();

      // Illuminated passed 3D red trajectory + animated data pulse packets
      ctx.save();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let pStart = false;
      for (let step = 0; step <= 48; step++) {
        const f = (step / 48) * segFloat;
        const i0 = Math.min(waypoints3D.length - 2, Math.floor(f));
        const t0 = f - i0;
        const wx = lerp(waypoints3D[i0].x, waypoints3D[i0 + 1].x, t0);
        const wy = lerp(waypoints3D[i0].y, waypoints3D[i0 + 1].y, t0);
        const wz = lerp(waypoints3D[i0].z, waypoints3D[i0 + 1].z, t0);
        const p = proj3D(wx, wy, wz);
        if (!p) continue;
        if (!pStart) { ctx.moveTo(p.x, p.y); pStart = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();

      // Animated energy pulses racing along the 3D path into the future waypoints
      for (let k = 0; k < 3; k++) {
        const pf = ((time * 0.42 + k * 0.33) % 1) * (waypoints3D.length - 1);
        const i0 = Math.min(waypoints3D.length - 2, Math.floor(pf));
        const t0 = pf - i0;
        const p = proj3D(
          lerp(waypoints3D[i0].x, waypoints3D[i0 + 1].x, t0),
          lerp(waypoints3D[i0].y, waypoints3D[i0 + 1].y, t0),
          lerp(waypoints3D[i0].z, waypoints3D[i0 + 1].z, t0)
        );
        if (p) {
          ctx.fillStyle = C.accent;
          const ps = clamp(4.5 * (4.0 / p.dz), 2, 7);
          ctx.fillRect(p.x - ps * 0.5, p.y - ps * 0.5, ps, ps);
        }
      }

      // Draw each 3D Waypoint Node: vertical altitude stem to floor, 3D orbital ring, '+' crosshair & depth-scaled label
      projNodes.forEach((n, i) => {
        if (!n.pt) return;
        const p = n.pt;
        const passed = segFloat >= i - 0.05;
        const isCurrent = i === idx;
        const depthScale = clamp(4.2 / p.dz, 0.42, 1.55);

        // Vertical altitude drop-line to 3D floor grid (anchors depth visually!)
        if (n.floor) {
          ctx.save();
          ctx.strokeStyle = isCurrent ? "rgba(253,68,73,0.48)" : "rgba(255,255,255,0.14)";
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(n.floor.x, n.floor.y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = isCurrent ? C.accent : "rgba(255,255,255,0.28)";
          ctx.fillRect(n.floor.x - 2.5, n.floor.y - 2.5, 5, 5);
          ctx.restore();
        }

        // Perspective orbital halo ring around each milestone
        const ringR = (isCurrent ? 20 : 12) * depthScale;
        ctx.strokeStyle = isCurrent ? "rgba(253,68,73,0.65)" : (passed ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.14)");
        ctx.lineWidth = isCurrent ? 1.4 : 1;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, ringR, ringR * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Waypoint '+' marker
        const sz = (passed ? 8 : 6) * depthScale;
        ctx.strokeStyle = passed ? "#FFFFFF" : "rgba(255,255,255,0.45)";
        ctx.lineWidth = passed ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(p.x - sz, p.y); ctx.lineTo(p.x + sz, p.y);
        ctx.moveTo(p.x, p.y - sz); ctx.lineTo(p.x, p.y + sz);
        ctx.stroke();

        // Depth-scaled label (e.g. R-02 · 10H+ · TRAIL HAND)
        const fontPx = Math.round(clamp(10.5 * depthScale, 9, 13));
        ctx.font = `600 ${fontPx}px "JetBrains Mono", monospace`;
        ctx.fillStyle = isCurrent ? C.accent : (passed ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.42)");
        const lbl = `${tiers[i].code} · ${tiers[i].hours || ""}`;
        ctx.fillText(lbl, p.x + 12 * depthScale, p.y + 18 * depthScale);
      });

      // 4. Active 3D Focus Reticle & Horizontal Leader to Floating Rank Info Card
      const activePt = proj3D(focusX, focusY, focusZ);
      const rx = activePt ? activePt.x : vpX;
      const ry = activePt ? activePt.y : vpY;

      if (delEl) {
        const cardH = delEl.offsetHeight || 250;
        const minY = mobile ? ch * 0.48 : Math.max(170, ch * 0.28);
        const maxY = Math.max(minY, ch - cardH - (mobile ? 95 : 115));
        const targetY = mobile ? minY : clamp(ry - cardH * 0.45, minY, maxY);
        delEl.style.transform = `translate3d(0, ${targetY.toFixed(1)}px, 0)`;

        if (!mobile && activePt) {
          const delRect = delEl.getBoundingClientRect();
          const secRect = canvas.getBoundingClientRect();
          const targetX = delRect.left - secRect.left;
          const anchorY = targetY + cardH * 0.45;
          ctx.save();
          ctx.strokeStyle = "rgba(253,68,73,0.82)";
          ctx.lineWidth = 1.3;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(rx + 28, ry);
          ctx.lineTo(targetX - 36, ry);
          ctx.lineTo(targetX, anchorY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.accent;
          ctx.fillRect(targetX - 3.5, anchorY - 3.5, 7, 7);
          ctx.restore();
        }
      }

      // Glowing rotating 3D target reticle around active waypoint
      if (activePt) {
        const grad = ctx.createRadialGradient(rx, ry, 2, rx, ry, 58);
        grad.addColorStop(0, "rgba(253, 68, 73, 0.56)");
        grad.addColorStop(0.5, "rgba(253, 68, 73, 0.16)");
        grad.addColorStop(1, "rgba(253, 68, 73, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(rx, ry, 58, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(time * 0.9 + smoothP * Math.PI * 3);
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([9, 6]);
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();

        ctx.rotate(-time * 1.55);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(rx - 3, ry - 3, 6, 6);
      }

      ctx.restore();

      // Clear, real Proxima Squad Rank Telemetry readout (no confusing astronomy jargon)
      if (telemetryEl) {
        const cur = tiers[idx];
        const depthM = (smoothP * 200).toFixed(0).padStart(3, "0");
        telemetryEl.innerHTML = `
          <span>TRACKED BY <b>PROX MORGAN · 24/7</b></span>
          <span>REQUIREMENT <b>${cur.ra}</b> · <b>${cur.dec}</b></span>
          <span>PROGRESS <b>${depthM} / 200H</b> · CMD <b>/PROX STATS</b></span>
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
      if (sizeHud) sizeHud.textContent = `SIZE // ${sz.id} · SL UNISEX`;
      if (fitNote) fitNote.textContent = sz.fit;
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
