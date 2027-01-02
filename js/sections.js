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
          <span class="mono tag">[ PROX APPS · ${PX.pad(cfg.bots.length)} ]</span>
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
              ${b.id === "prox-morgan" ? `
                <div class="bot-card__actions">
                  <button type="button" class="btn btn--rail btn--solid-red bot-card__duel" data-open-duel>
                    <span>Play High Noon Duel</span><b class="btn__arrow">→</b>
                  </button>
                  <button type="button" class="btn btn--rail" data-open-ask>
                    <span>Ask Prox Morgan</span><b class="btn__arrow">→</b>
                  </button>
                </div>
              ` : ""}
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
            if (d.captionEl) d.captionEl.textContent = "Preview unavailable. Join Discord to hear it live!";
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

      PX.stopAudioPreview = () => stopPreview(true);
      PX.$$("[data-open-duel]", appsEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          stopPreview(true);
          if (PX.openDuelModal) PX.openDuelModal();
        });
      });
      PX.$$("[data-open-ask]", appsEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          stopPreview(true);
          if (PX.openAskModal) PX.openAskModal();
        });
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

    // Dedicated Full-HD Tattoo & "Proxima" Magnifier Modal (exclusively for inspectable entries like A-04)
    const modal = PX.$("#archiveModal");
    const amId = PX.$("#amId");
    const amCat = PX.$("#amCat");
    const amYear = PX.$("#amYear");
    const amTitle = PX.$("#amTitle");
    const amDesc = PX.$("#amDesc");
    const amPerson = PX.$("#amPerson");
    const amStat = PX.$("#amStat");
    const amStage = PX.$("#amStage");
    const amMediaWrap = PX.$("#amMediaWrap");
    const amPhoto = PX.$("#amPhoto");
    const amHotspot = PX.$("#amHotspot");
    const amLoupe = PX.$("#amLoupe");
    const amModeBadge = PX.$("#amModeBadge");
    const amStageHint = PX.$("#amStageHint");
    const amZoomBtn = PX.$("#amZoomProxima");
    const amZoomLabel = PX.$("#amZoomLabel");
    const amLoupeBtn = PX.$("#amLoupeToggle");
    const amLoupeLabel = PX.$("#amLoupeLabel");

    let currentItem = null;
    let isZoomed = false;
    let isLoupe = false;

    function updateTattooView() {
      const z = (currentItem && currentItem.zoomTarget) || { x: 51.2, y: 49.0, scale: 3.35, label: "\"PROXIMA\" INK" };
      if (amHotspot) {
        amHotspot.style.left = `${z.x}%`;
        amHotspot.style.top = `${z.y}%`;
      }
      if (amMediaWrap) {
        amMediaWrap.style.transformOrigin = `${z.x}% ${z.y}%`;
        amMediaWrap.style.transform = isZoomed ? `scale(${z.scale})` : "scale(1)";
      }
      if (amStage) {
        amStage.classList.toggle("is-zoomed", isZoomed);
        amStage.classList.toggle("is-loupe", isLoupe);
      }
      if (amLoupe && !isLoupe) amLoupe.classList.remove("is-visible");
      if (amZoomBtn) {
        amZoomBtn.setAttribute("aria-pressed", String(isZoomed));
        amZoomBtn.classList.toggle("is-active", isZoomed);
      }
      if (amZoomLabel) {
        amZoomLabel.textContent = isZoomed ? "Reset Full Tattoo View" : `Magnify "Proxima" Name (${z.scale.toFixed(1)}×)`;
      }
      if (amLoupeBtn) {
        amLoupeBtn.setAttribute("aria-pressed", String(isLoupe));
        amLoupeBtn.classList.toggle("is-active", isLoupe);
      }
      if (amLoupeLabel) {
        amLoupeLabel.textContent = isLoupe ? "Disable Free Loupe" : "Free Magnifier Loupe";
      }
      if (amModeBadge) {
        amModeBadge.textContent = isZoomed
          ? `LOCKED · ${z.label} (${z.scale.toFixed(1)}×)`
          : isLoupe
            ? "OPTICAL LOUPE · 3.0×"
            : "FULL VIEW";
      }
      if (amStageHint) {
        amStageHint.textContent = isZoomed
          ? "ZOOMED ON \"PROXIMA\" · CLICK IMAGE TO RESET"
          : isLoupe
            ? "MOVE CURSOR OR DRAG FINGER OVER THE PHOTO TO MAGNIFY"
            : "CLICK THE RED TARGET OR BUTTON TO MAGNIFY \"PROXIMA\"";
      }
    }

    function openArchiveModal(idx) {
      const it = items[(idx + items.length) % items.length];
      if (!it || !it.inspectable) return;
      currentItem = it;
      isZoomed = false;
      isLoupe = false;

      if (amId) amId.textContent = it.id;
      if (amCat) amCat.textContent = "[ SQUAD " + it.cat.toUpperCase() + " · " + it.year + " ]";
      if (amYear) amYear.textContent = it.year + " // " + it.cat.toUpperCase();
      if (amTitle) amTitle.textContent = it.title;
      if (amDesc) amDesc.textContent = it.desc;
      if (amPhoto && it.logo) {
        amPhoto.src = it.logo;
        amPhoto.alt = it.title;
      }
      if (amLoupe && it.logo) {
        amLoupe.style.backgroundImage = `url("${it.logo}")`;
      }
      if (amPerson) {
        if (it.person && it.person.photo) {
          amPerson.hidden = false;
          amPerson.innerHTML = "";
          const pImg = document.createElement("img");
          pImg.className = "modal__person-av";
          pImg.src = it.person.photo;
          pImg.alt = it.person.name || "";
          const pInfo = document.createElement("div");
          pInfo.className = "modal__person-info";
          const pName = document.createElement("b");
          pName.textContent = it.person.name || "";
          const pRole = document.createElement("span");
          pRole.className = "mono";
          pRole.textContent = it.person.badge || "";
          pInfo.append(pName, pRole);
          amPerson.append(pImg, pInfo);
        } else {
          amPerson.hidden = true;
          amPerson.innerHTML = "";
        }
      }
      if (amStat) amStat.textContent = it.stat;
      updateTattooView();
      if (PX.openModal && modal) PX.openModal(modal);
      if (PX.audio && PX.audio.click) PX.audio.click();
    }

    if (amZoomBtn) {
      amZoomBtn.addEventListener("click", () => {
        isZoomed = !isZoomed;
        if (isZoomed) isLoupe = false;
        updateTattooView();
        if (PX.audio && PX.audio.click) PX.audio.click(isZoomed ? 1.15 : 0.92);
      });
    }
    if (amHotspot) {
      amHotspot.addEventListener("click", (e) => {
        e.stopPropagation();
        isZoomed = true;
        isLoupe = false;
        updateTattooView();
        if (PX.audio && PX.audio.click) PX.audio.click(1.18);
      });
    }
    if (amLoupeBtn) {
      amLoupeBtn.addEventListener("click", () => {
        isLoupe = !isLoupe;
        if (isLoupe) isZoomed = false;
        updateTattooView();
        if (PX.audio && PX.audio.click) PX.audio.click();
      });
    }
    if (amMediaWrap) {
      amMediaWrap.addEventListener("click", () => {
        if (isZoomed) {
          isZoomed = false;
          updateTattooView();
          if (PX.audio && PX.audio.click) PX.audio.click(0.92);
        }
      });
      const moveLoupe = (e) => {
        if (!isLoupe || !amLoupe || !amPhoto) return;
        const r = amPhoto.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return;
        const x = clamp(e.clientX - r.left, 0, r.width);
        const y = clamp(e.clientY - r.top, 0, r.height);
        const L = 190;
        const Z = 3.0;
        amLoupe.style.left = `${(x - L * 0.5).toFixed(1)}px`;
        amLoupe.style.top = `${(y - L * 0.5).toFixed(1)}px`;
        amLoupe.style.backgroundSize = `${(r.width * Z).toFixed(1)}px ${(r.height * Z).toFixed(1)}px`;
        amLoupe.style.backgroundPosition = `${(-(x * Z - L * 0.5)).toFixed(1)}px ${(-(y * Z - L * 0.5)).toFixed(1)}px`;
        amLoupe.classList.add("is-visible");
      };
      amMediaWrap.addEventListener("pointermove", moveLoupe);
      amMediaWrap.addEventListener("pointerdown", moveLoupe);
      amMediaWrap.addEventListener("pointerleave", () => {
        if (amLoupe) amLoupe.classList.remove("is-visible");
      });
    }

    PX.openArchiveById = function (id) {
      const idx = items.findIndex((x) => x.id === id);
      if (idx >= 0) openArchiveModal(idx);
    };

    // Build cards + offscreen artwork sources (ONLY inspectable entries like A-04 have the unmissable CTA button)
    const cards = [];
    if (trackEl) {
      trackEl.innerHTML = "";
      items.forEach((it, i) => {
        const isSpec = Boolean(it.inspectable);
        const cardEl = PX.el("article", "a-card" + (i % 2 === 1 ? " is-low" : "") + (isSpec ? " a-card--featured" : " a-card--static"));
        cardEl.innerHTML = `
          <div class="a-card__frame"><canvas width="520" height="416"></canvas></div>
          <div class="a-card__meta mono"><span>${it.id} · ${it.year}</span><span>${it.cat}</span></div>
          <div class="a-card__title">${it.title}</div>
          ${isSpec ? `<button type="button" class="a-card__cta mono"><span class="a-card__cta-dot"></span><span>${it.ctaLabel || "Inspect Tattoo & Magnify \"Proxima\""}</span><b>⊕</b></button>` : ""}
        `;
        if (isSpec) {
          const openFn = () => openArchiveModal(i);
          const ctaBtn = cardEl.querySelector(".a-card__cta");
          const frameEl = cardEl.querySelector(".a-card__frame");
          if (ctaBtn) ctaBtn.addEventListener("click", openFn);
          if (frameEl) frameEl.addEventListener("click", openFn);
        }
        trackEl.appendChild(cardEl);

        const c = cardEl.querySelector("canvas");
        const ctx = c.getContext("2d");
        const cardObj = { el: cardEl, ctx, src: null, lastStep: -1 };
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
     05 — LIVE 3D SQUAD CONSTELLATION & FLY-THROUGH RANK GRAPH (#0D0D10)
     Every glowing star in the 3D tunnel is a real Proxima Squad member
     pulled live from Prox Morgan (/api/constellation):
     - Depth (Z) & orbital radius reflect real tracked Discord voice hours
     - Green pulsing beacons = live in Discord Voice / Online right now
     - Crimson beacons = Top 3 Squad Leaders on /prox leaderboard
     - Hover/Click any star or search your Discord name to fly to it &
       open a live holographic dossier linked to your Verified Squad Pass!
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
    const delRankView = PX.$("#delRankView");
    const delMemberView = PX.$("#delMemberView");
    const delCode = PX.$("#delCode");
    const delReq = PX.$("#delReq");
    const delName = PX.$("#delName");
    const delText = PX.$("#delText");
    const delPerks = PX.$("#delPerks");
    const tiersEl = PX.$("#tiers");
    const telemetryEl = PX.$("#starsTelemetry");

    // Live Constellation HUD & Dossier elements
    const starHud = PX.$("#starHud");
    const starLiveStat = PX.$("#starLiveStat");
    const starSearch = PX.$("#starSearch");
    const starResults = PX.$("#starResults");
    const starBtnTop = PX.$("#starBtnTop");
    const starBtnLive = PX.$("#starBtnLive");
    const starBtnReset = PX.$("#starBtnReset");

    const sdRankPos = PX.$("#sdRankPos");
    const sdRole = PX.$("#sdRole");
    const sdClose = PX.$("#sdClose");
    const sdAvatar = PX.$("#sdAvatar");
    const sdAvatarFb = PX.$("#sdAvatarFb");
    const sdDot = PX.$("#sdDot");
    const sdName = PX.$("#sdName");
    const sdHandle = PX.$("#sdHandle");
    const sdLiveTag = PX.$("#sdLiveTag");
    const sdBotRank = PX.$("#sdBotRank");
    const sdNextRank = PX.$("#sdNextRank");
    const sdProgressFill = PX.$("#sdProgressFill");
    const sdVoice = PX.$("#sdVoice");
    const sdBounty = PX.$("#sdBounty");
    const sdStreak = PX.$("#sdStreak");
    const sdDuels = PX.$("#sdDuels");
    const sdOpenPass = PX.$("#sdOpenPass");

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
          clearSelectedStar(true);
          PX.audio.blip(780 + i * 110, 0.05, 0.035);
          PX.scrollToProgress(section, i / (tiers.length - 1));
        });
        tiersEl.appendChild(b);
        tierBtns.push({ btn: b, bar: b.querySelector("i") });
      });
    }

    // Background ambient 3D volumetric starfield spanning z = 0..22
    const rand = PX.rng(404);
    const Z_SPAN = 22.0;
    const bgStars = [];
    for (let i = 0; i < 360; i++) {
      bgStars.push({
        x: (rand() - 0.5) * 26.0,
        y: (rand() - 0.5) * 16.0,
        z: rand() * Z_SPAN,
        size: 0.65 + rand() * 1.25,
        alpha: 0.16 + rand() * 0.48,
        phase: rand() * Math.PI * 2,
        red: rand() > 0.90
      });
    }

    // 4 Rank Waypoints along sweeping 3D flight trajectory
    const waypoints3D = [
      { x: -1.85, y: -0.95, z: 4.0  }, // R-01 Camp Drifter (0h+)
      { x: -0.65, y: -0.30, z: 7.4  }, // R-02 Trail Rider (10h+)
      { x:  0.55, y:  0.35, z: 10.8 }, // R-03 Camp Outlaw (50h+)
      { x:  1.45, y:  0.90, z: 14.2 }  // R-04 Campfire Legend (200h+)
    ];
    const FLOOR_Y = -2.45;

    function splineAt(p) {
      const f = clamp(p, 0, 1) * (waypoints3D.length - 1);
      const i0 = Math.min(waypoints3D.length - 2, Math.floor(f));
      const t0 = f - i0;
      return {
        x: lerp(waypoints3D[i0].x, waypoints3D[i0 + 1].x, t0),
        y: lerp(waypoints3D[i0].y, waypoints3D[i0 + 1].y, t0),
        z: lerp(waypoints3D[i0].z, waypoints3D[i0 + 1].z, t0)
      };
    }

    function hoursToProgress(hours) {
      const h = Math.max(0, Number(hours) || 0);
      if (h <= 10)  return (h / 10) * 0.333;
      if (h <= 50)  return 0.333 + ((h - 10) / 40) * 0.334;
      if (h <= 200) return 0.667 + ((h - 50) / 150) * 0.293;
      return clamp(0.96 + Math.min(1, (h - 200) / 200) * 0.04, 0, 1);
    }

    function hashSerial(str) {
      let h = 2166136261;
      const s = String(str || "PRX");
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0) / 4294967296;
    }

    // Live Squad Member Stars state
    let memberStars = [];
    let constellationMeta = { starCount: 0, onlineCount: 0, inVoiceCount: 0, totalHours: 0, loaded: false };
    let selectedStar = null;
    let hoveredStar = null;
    let pointerIn = false;
    let pointerX = -999, pointerY = -999;
    let topCycleIdx = 0;
    let liveCycleIdx = 0;

    function buildMemberStars(members) {
      const prevSerial = selectedStar ? selectedStar.member.serial : null;
      const list = Array.isArray(members) ? members : [];
      memberStars = list.map((m, i) => {
        const h1 = hashSerial(m.serial || m.handle || String(i));
        const h2 = hashSerial((m.serial || String(i)) + ":r");
        const rawP = hoursToProgress(m.hours);
        // Smooth helical galactic spread across all 200+ members so outer drifters form a rich 3D star cloud
        const spread = (h1 - 0.5) * (m.hours < 0.5 ? 0.24 : (m.hours < 2 ? 0.14 : 0.055));
        const baseP = clamp(rawP + spread, 0.02, 0.994);
        const tierIdx = clamp(Math.round(baseP * (waypoints3D.length - 1)), 0, waypoints3D.length - 1);
        const isTop3 = (m.rankPos || 99) <= 3;
        // Higher ranked members orbit closer to the luminous crimson spline core!
        const minR = isTop3 ? 0.52 : (m.hours >= 50 ? 0.72 : (m.hours >= 2 ? 1.0 : 1.25));
        const maxR = isTop3 ? 1.12 : (m.hours >= 50 ? 1.65 : (m.hours >= 2 ? 2.4 : 3.25));
        const orbitR = lerp(minR, maxR, h2);
        const baseAngle = i * 2.399963 + h1 * Math.PI * 2; // Golden-angle spiral distribution
        const orbitSpeed = (0.045 + h2 * 0.065) * (i % 2 === 0 ? 1 : -1);
        const yTilt = 0.64 + (h1 - 0.5) * 0.24;

        return {
          member: m,
          baseP,
          tierIdx,
          orbitR,
          baseAngle,
          orbitSpeed,
          yTilt,
          phase: h1 * Math.PI * 2,
          // Screen-space cache updated every frame for crisp hover/click targeting
          sx: -999,
          sy: -999,
          dz: 99,
          hitR: 16,
          visible: false
        };
      });

      // Preserve currently inspected star across live background refreshes
      hoveredStar = null;
      if (prevSerial) {
        const match = memberStars.find((st) => st.member.serial === prevSerial);
        if (match) {
          selectedStar = match;
          populateDossier(match.member);
        }
      }
    }

    function populateDossier(m) {
      if (!m) return;
      if (sdRankPos) sdRankPos.textContent = `#${PX.pad(m.rankPos || 1)} IN SQUAD`;
      if (sdRole) sdRole.textContent = `[ ${String(m.serverRole || "SQUAD MEMBER").toUpperCase()} ]`;
      if (sdName) sdName.textContent = m.callsign || "Outlaw";
      if (sdHandle) sdHandle.textContent = `${m.handle || ""} · SINCE ${m.joined || "EST. 2022"}`;

      if (sdLiveTag) {
        sdLiveTag.classList.remove("is-idle");
        if (m.inVoice) {
          sdLiveTag.textContent = `● IN VOICE · ${String(m.voiceChannel || "HANGOUT").toUpperCase()}` + (m.playing ? ` · ${m.playing.toUpperCase()}` : "");
        } else if (m.playing) {
          sdLiveTag.textContent = `● PLAYING · ${String(m.playing).toUpperCase()}`;
        } else if (m.online) {
          sdLiveTag.textContent = "● ONLINE IN DISCORD";
        } else {
          sdLiveTag.classList.add("is-idle");
          sdLiveTag.textContent = "○ OFFLINE · TRACKED BY PROX MORGAN";
        }
      }

      if (sdDot) {
        sdDot.classList.remove("is-online", "is-voice");
        if (m.inVoice) sdDot.classList.add("is-voice");
        else if (m.online) sdDot.classList.add("is-online");
      }

      if (sdAvatar && sdAvatarFb) {
        const initials = String(m.callsign || "PX").replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "PX";
        sdAvatarFb.textContent = initials;
        if (m.avatarProxy) {
          sdAvatar.hidden = true;
          sdAvatarFb.hidden = false;
          sdAvatar.onload = () => { sdAvatar.hidden = false; sdAvatarFb.hidden = true; };
          sdAvatar.onerror = () => { sdAvatar.hidden = true; sdAvatarFb.hidden = false; };
          sdAvatar.src = m.avatarProxy;
        } else {
          sdAvatar.hidden = true;
          sdAvatarFb.hidden = false;
        }
      }

      if (sdBotRank) sdBotRank.textContent = String(m.rank || "Camp Drifter").toUpperCase();
      const prog = clamp(Number(m.rankProgress) || 0, 0, 1);
      if (sdNextRank) {
        sdNextRank.textContent = m.nextRank
          ? `NEXT: ${String(m.nextRank).toUpperCase()} (${Math.round(prog * 100)}%)`
          : "MAX RANK";
      }
      if (sdProgressFill) sdProgressFill.style.transform = `scaleX(${Math.max(0.03, prog).toFixed(3)})`;
      if (sdVoice) sdVoice.textContent = String(m.voiceTime || "0m").toUpperCase();
      if (sdBounty) sdBounty.textContent = "$" + Number(m.bounty || 100).toLocaleString("en-US");
      if (sdStreak) sdStreak.textContent = `${Number(m.streak || 0)} DAYS`;
      if (sdDuels) sdDuels.textContent = `${Number(m.duelWins || 0)} WINS`;
    }

    function selectMemberStar(star, shouldScroll, silent) {
      if (!star) return;
      selectedStar = star;
      populateDossier(star.member);
      if (delRankView) delRankView.hidden = true;
      if (delMemberView) delMemberView.hidden = false;
      if (starBtnReset) starBtnReset.hidden = false;
      if (starResults) { starResults.innerHTML = ""; starResults.hidden = true; }
      if (delEl) {
        delEl.classList.remove("is-morph");
        void delEl.offsetWidth;
        delEl.classList.add("is-morph");
      }
      if (shouldScroll && Math.abs(smoothP - star.baseP) > 0.08) {
        PX.scrollToProgress(section, star.baseP);
      }
      if (!silent) PX.audio.blip(1160, 0.055, 0.038);
    }

    function clearSelectedStar(silent) {
      selectedStar = null;
      if (delMemberView) delMemberView.hidden = true;
      if (delRankView) delRankView.hidden = false;
      if (starBtnReset) starBtnReset.hidden = true;
      if (!silent) PX.audio.blip(720, 0.04, 0.03);
    }

    if (sdClose) sdClose.addEventListener("click", () => clearSelectedStar(false));
    if (starBtnReset) starBtnReset.addEventListener("click", () => clearSelectedStar(false));
    if (sdOpenPass) {
      sdOpenPass.addEventListener("click", () => {
        if (!selectedStar) return;
        const serial = selectedStar.member.serial;
        if (serial && typeof PX.verifyPassBySerial === "function") {
          PX.verifyPassBySerial(serial);
        } else if (typeof PX.openPassModal === "function") {
          PX.openPassModal();
        }
      });
    }

    /* ---------- Search & Quick Jump Controls ---------- */
    function filterStars(query) {
      const q = String(query || "").trim().replace(/^@+/, "").toLowerCase();
      if (!q) return [];
      return memberStars
        .filter((st) => {
          const m = st.member;
          return (
            String(m.callsign || "").toLowerCase().includes(q) ||
            String(m.handle || "").toLowerCase().includes(q) ||
            String(m.rank || "").toLowerCase().includes(q) ||
            String(m.playing || "").toLowerCase().includes(q)
          );
        })
        .slice(0, 6);
    }

    function renderStarSearchResults(matches) {
      if (!starResults) return;
      starResults.innerHTML = "";
      if (!matches.length) {
        starResults.hidden = true;
        return;
      }
      matches.forEach((st) => {
        const m = st.member;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "star-hit";

        if (m.avatarProxy) {
          const img = document.createElement("img");
          img.src = m.avatarProxy;
          img.alt = "";
          img.loading = "lazy";
          btn.appendChild(img);
        } else {
          const fb = document.createElement("span");
          fb.className = "star-hit__fb mono";
          fb.textContent = String(m.callsign || "PX").slice(0, 2).toUpperCase();
          btn.appendChild(fb);
        }

        const info = document.createElement("span");
        info.className = "star-hit__info";
        const nameB = document.createElement("b");
        nameB.textContent = `#${m.rankPos} ${m.callsign}`;
        const subSm = document.createElement("small");
        subSm.className = "mono";
        subSm.textContent = `${m.rank}` + (m.inVoice ? " · IN VOICE" : (m.online ? " · ONLINE" : ""));
        info.appendChild(nameB);
        info.appendChild(subSm);
        btn.appendChild(info);

        const hrs = document.createElement("span");
        hrs.className = "star-hit__hrs mono";
        hrs.textContent = m.voiceTime || "0m";
        btn.appendChild(hrs);

        btn.addEventListener("click", () => {
          if (starSearch) starSearch.value = m.callsign || "";
          selectMemberStar(st, true, false);
        });
        starResults.appendChild(btn);
      });
      starResults.hidden = false;
    }

    if (starSearch) {
      starSearch.addEventListener("input", () => {
        const hits = filterStars(starSearch.value);
        renderStarSearchResults(hits);
      });
      starSearch.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const hits = filterStars(starSearch.value);
          if (hits.length) selectMemberStar(hits[0], true, false);
        } else if (e.key === "Escape") {
          starSearch.value = "";
          renderStarSearchResults([]);
          starSearch.blur();
        }
      });
    }

    if (starBtnTop) {
      starBtnTop.addEventListener("click", () => {
        if (!memberStars.length) return;
        const cap = Math.min(3, memberStars.length);
        const target = memberStars[topCycleIdx % cap];
        topCycleIdx = (topCycleIdx + 1) % cap;
        selectMemberStar(target, true, false);
      });
    }

    if (starBtnLive) {
      starBtnLive.addEventListener("click", () => {
        if (!memberStars.length) return;
        const inVc = memberStars.filter((st) => st.member.inVoice);
        const pool = inVc.length ? inVc : memberStars.filter((st) => st.member.online);
        const list = pool.length ? pool : memberStars;
        const target = list[liveCycleIdx % list.length];
        liveCycleIdx = (liveCycleIdx + 1) % list.length;
        selectMemberStar(target, true, false);
      });
    }

    /* ---------- Canvas Hover & Click Targeting ---------- */
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      pointerY = e.clientY - r.top;
      pointerIn = true;
    });
    canvas.addEventListener("pointerleave", () => {
      pointerIn = false;
      hoveredStar = null;
      canvas.style.cursor = "default";
    });
    canvas.addEventListener("click", (e) => {
      const r = canvas.getBoundingClientRect();
      const cx = e.clientX - r.left;
      const cy = e.clientY - r.top;
      // Hit-test nearest projected real member star (generous 30px radius for touch/mouse comfort)
      let best = null;
      let bestDist = 30;
      for (let i = 0; i < memberStars.length; i++) {
        const st = memberStars[i];
        if (!st.visible) continue;
        const dist = Math.hypot(st.sx - cx, st.sy - cy);
        if (dist < bestDist) {
          bestDist = dist;
          best = st;
        }
      }
      if (best) {
        selectMemberStar(best, false, false);
      } else if (selectedStar) {
        clearSelectedStar(false);
      }
    });

    /* ---------- Fetch Live Constellation from Prox Morgan (Auto-Synced, Zero Manual Refresh) ---------- */
    let constelFetching = false;
    let lastConstelAt = 0;

    async function loadConstellation(force) {
      if (constelFetching) return;
      const now = Date.now();
      if (!force && now - lastConstelAt < 4500) return;
      constelFetching = true;
      lastConstelAt = now;
      const url = cfg.constellationEndpoint || "/api/constellation";
      try {
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !Array.isArray(data.members)) {
          if (starLiveStat && !constellationMeta.loaded) {
            starLiveStat.textContent = "RANK MAP · SYNCING BOT";
          }
          return;
        }
        constellationMeta = {
          starCount: data.starCount || data.members.length,
          onlineCount: data.onlineCount || 0,
          inVoiceCount: data.inVoiceCount || 0,
          totalHours: data.totalHours || 0,
          loaded: true
        };
        buildMemberStars(data.members);
        if (starLiveStat) {
          const vcBit = constellationMeta.inVoiceCount > 0
            ? `${constellationMeta.inVoiceCount} IN VOICE`
            : `${constellationMeta.onlineCount} ONLINE`;
          starLiveStat.textContent = `${constellationMeta.starCount} SQUAD STARS · ${vcBit}`;
        }
      } catch (_) {
        if (starLiveStat && !constellationMeta.loaded) {
          starLiveStat.textContent = "PROX MORGAN · 3D RANK MAP";
        }
      } finally {
        constelFetching = false;
      }
    }
    loadConstellation(true);
    setInterval(() => {
      if (!document.hidden && PX.inView && PX.inView(section, 260)) loadConstellation(false);
    }, 10000);
    window.addEventListener("px:live", (ev) => {
      const det = ev && ev.detail;
      if (document.hidden) return;
      if (det && det.voiceChanged) loadConstellation(true);
      else if (PX.inView && PX.inView(section, 260) && Date.now() - lastConstelAt > 9000) loadConstellation(false);
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && PX.inView && PX.inView(section, 260)) loadConstellation(true);
    });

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
      if (!silent && !selectedStar) PX.audio.blip(860 + idx * 90, 0.045, 0.03);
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

      const focus = splineAt(smoothP);

      // True 3D fly-through camera trailing smoothly behind active rank depth
      const camX = lerp(-0.5, 1.3, smoothP) + mx * 0.62;
      const camY = lerp(-0.2, 0.6, smoothP) - my * 0.40;
      const camZ = focus.z - (mobile ? 4.4 : 3.7);
      const fov = Math.min(cw, ch) * (mobile ? 0.88 : 0.98);
      const vpX = mobile ? cw * 0.5 : cw * 0.39;
      const vpY = mobile ? ch * 0.40 : ch * 0.55;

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

      // Subtle deep-space radial nebula glow
      const neb = ctx.createRadialGradient(vpX, vpY, 20, vpX, vpY, Math.max(cw, ch) * 0.65);
      neb.addColorStop(0, "rgba(253, 68, 73, 0.085)");
      neb.addColorStop(0.45, "rgba(253, 68, 73, 0.02)");
      neb.addColorStop(1, "rgba(13, 13, 16, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, cw, ch);

      // 1. 3D Perspective Floor Grid & Architectural Depth Tunnel Gates
      const zMin = Math.floor(camZ) + 1;
      const zMax = zMin + 15;

      ctx.lineWidth = 1;
      for (let gx = -6; gx <= 6; gx += 2) {
        const pNear = proj3D(gx * 1.15, FLOOR_Y, camZ + 0.6);
        const pFar = proj3D(gx * 1.15, FLOOR_Y, camZ + 16.5);
        if (pNear && pFar) {
          ctx.strokeStyle = gx === 0 ? "rgba(253,68,73,0.2)" : "rgba(255,255,255,0.055)";
          ctx.beginPath(); ctx.moveTo(pNear.x, pNear.y); ctx.lineTo(pFar.x, pFar.y); ctx.stroke();
        }
      }

      for (let gz = zMin; gz <= zMax; gz += 1) {
        const relZ = gz - camZ;
        const fade = clamp(1 - relZ / 16.0) * clamp(relZ / 1.4);
        if (fade <= 0.01) continue;

        const fl = proj3D(-7.2, FLOOR_Y, gz);
        const fr = proj3D(7.2, FLOOR_Y, gz);
        if (fl && fr) {
          ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.095).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(fl.x, fl.y); ctx.lineTo(fr.x, fr.y); ctx.stroke();
        }
        if (gz % 2 === 0) {
          const tl = proj3D(-5.8, 3.2, gz);
          const tr = proj3D(5.8, 3.2, gz);
          const bl = proj3D(-5.8, FLOOR_Y, gz);
          const br = proj3D(5.8, FLOOR_Y, gz);
          if (tl && tr && bl && br) {
            ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.072).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y);
            ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y);
            ctx.closePath();
            ctx.stroke();
            ctx.fillStyle = `rgba(253,68,73,${(fade * 0.36).toFixed(3)})`;
            ctx.fillRect(tl.x - 1.5, tl.y - 1.5, 3, 3);
            ctx.fillRect(tr.x - 1.5, tr.y - 1.5, 3, 3);
          }
        }
      }

      // 2. Ambient Background Starfield with scroll warp streaks
      const travelZ = smoothP * 14.5 + time * 0.20;
      for (let i = 0; i < bgStars.length; i++) {
        const s = bgStars[i];
        const wz = ((s.z - travelZ) % Z_SPAN + Z_SPAN) % Z_SPAN + camZ + 0.35;
        const p = proj3D(s.x, s.y, wz);
        if (!p || p.x < -30 || p.x > cw + 30 || p.y < -30 || p.y > ch + 30) continue;
        const depthFade = clamp(1 - p.dz / Z_SPAN) * clamp(p.dz / 1.2);
        const tw = 0.72 + 0.28 * Math.sin(time * 2.0 + s.phase);
        const a = s.alpha * depthFade * tw;
        const rad = clamp(s.size * (3.0 / Math.max(0.8, p.dz)), 0.6, 2.8);
        if (smoothVel > 0.1 && p.dz < 14) {
          const pPrev = proj3D(s.x, s.y, wz + 0.32 + smoothVel * 0.65);
          if (pPrev) {
            ctx.strokeStyle = s.red ? `rgba(253,68,73,${(a * 0.7).toFixed(3)})` : `rgba(255,255,255,${(a * 0.52).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.7, rad * 0.7);
            ctx.beginPath(); ctx.moveTo(pPrev.x, pPrev.y); ctx.lineTo(p.x, p.y); ctx.stroke();
            continue;
          }
        }
        ctx.fillStyle = s.red ? `rgba(253,68,73,${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.fillRect(p.x - rad * 0.5, p.y - rad * 0.5, rad, rad);
      }

      // 3. Project 3D Rank Waypoint Spine
      const projNodes = waypoints3D.map((wp) => ({
        pt: proj3D(wp.x, wp.y, wp.z),
        floor: proj3D(wp.x, FLOOR_Y, wp.z),
        wp
      }));

      // Unvisited dashed trajectory
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 1.3;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      let started = false;
      for (let step = 0; step <= 60; step++) {
        const pt = splineAt(step / 60);
        const p = proj3D(pt.x, pt.y, pt.z);
        if (!p) continue;
        if (!started) { ctx.moveTo(p.x, p.y); started = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();

      // Illuminated passed crimson trajectory
      ctx.save();
      ctx.strokeStyle = C.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let pStart = false;
      for (let step = 0; step <= 48; step++) {
        const pt = splineAt((step / 48) * smoothP);
        const p = proj3D(pt.x, pt.y, pt.z);
        if (!p) continue;
        if (!pStart) { ctx.moveTo(p.x, p.y); pStart = true; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();

      // Animated energy packets racing down the spine
      for (let k = 0; k < 3; k++) {
        const pt = splineAt((time * 0.38 + k * 0.33) % 1);
        const p = proj3D(pt.x, pt.y, pt.z);
        if (p) {
          ctx.fillStyle = C.accent;
          const ps = clamp(4.2 * (4.0 / p.dz), 2, 6.5);
          ctx.fillRect(p.x - ps * 0.5, p.y - ps * 0.5, ps, ps);
        }
      }

      // Draw the 4 Rank Milestone Waypoints
      projNodes.forEach((n, i) => {
        if (!n.pt) return;
        const p = n.pt;
        const passed = segFloat >= i - 0.05;
        const isCurrent = i === idx && !selectedStar;
        const depthScale = clamp(4.2 / p.dz, 0.42, 1.5);

        if (n.floor) {
          ctx.save();
          ctx.strokeStyle = isCurrent ? "rgba(253,68,73,0.44)" : "rgba(255,255,255,0.12)";
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(n.floor.x, n.floor.y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = isCurrent ? C.accent : "rgba(255,255,255,0.24)";
          ctx.fillRect(n.floor.x - 2, n.floor.y - 2, 4, 4);
          ctx.restore();
        }

        const ringR = (isCurrent ? 19 : 11) * depthScale;
        ctx.strokeStyle = isCurrent ? "rgba(253,68,73,0.62)" : (passed ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.12)");
        ctx.lineWidth = isCurrent ? 1.3 : 1;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, ringR, ringR * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        const sz = (passed ? 7.5 : 5.5) * depthScale;
        ctx.strokeStyle = passed ? "#FFFFFF" : "rgba(255,255,255,0.42)";
        ctx.lineWidth = passed ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(p.x - sz, p.y); ctx.lineTo(p.x + sz, p.y);
        ctx.moveTo(p.x, p.y - sz); ctx.lineTo(p.x, p.y + sz);
        ctx.stroke();

        const fontPx = Math.round(clamp(10 * depthScale, 8.5, 12.5));
        ctx.font = `600 ${fontPx}px "JetBrains Mono", monospace`;
        ctx.fillStyle = isCurrent ? C.accent : (passed ? "rgba(255,255,255,0.70)" : "rgba(255,255,255,0.38)");
        ctx.fillText(`${tiers[i].code} · ${tiers[i].hours || ""}`, p.x + 12 * depthScale, p.y + 17 * depthScale);
      });

      // 4. REAL PROXIMA SQUAD MEMBER STARS (3D Orbiting Constellation!)
      let nextHovered = null;
      let bestHoverDist = 26;
      const visibleMembers = [];

      for (let i = 0; i < memberStars.length; i++) {
        const st = memberStars[i];
        const center = splineAt(st.baseP);
        const ang = st.baseAngle + time * st.orbitSpeed;
        const wx = center.x + Math.cos(ang) * st.orbitR;
        const wy = clamp(center.y + Math.sin(ang) * st.orbitR * st.yTilt, FLOOR_Y + 0.35, 2.75);
        const wz = center.z + Math.sin(ang * 0.7 + st.phase) * 0.32;

        const p = proj3D(wx, wy, wz);
        if (!p || p.dz > 16.5 || p.x < -30 || p.x > cw + 30 || p.y < -30 || p.y > ch + 30) {
          st.visible = false;
          continue;
        }
        st.sx = p.x;
        st.sy = p.y;
        st.dz = p.dz;
        st.visible = true;
        visibleMembers.push(st);

        if (pointerIn) {
          const dist = Math.hypot(p.x - pointerX, p.y - pointerY);
          if (dist < bestHoverDist) {
            bestHoverDist = dist;
            nextHovered = st;
          }
        }
      }

      if (nextHovered !== hoveredStar) {
        hoveredStar = nextHovered;
        canvas.style.cursor = hoveredStar ? "pointer" : "default";
        if (hoveredStar) PX.audio.blip(1240, 0.025, 0.015);
      }

      // Sort back-to-front by depth so foreground stars paint cleanly over distant ones
      visibleMembers.sort((a, b) => b.dz - a.dz);

      // Draw clean 3D constellation tether filaments (priority/near stars only so 200+ stars stay uncluttered!)
      let tetherCount = 0;
      for (let i = visibleMembers.length - 1; i >= 0; i--) {
        const st = visibleMembers[i];
        const wpNode = projNodes[st.tierIdx];
        if (!wpNode || !wpNode.pt) continue;
        const isFocus = st === selectedStar || st === hoveredStar;
        const isPriority = isFocus || st.member.inVoice || (st.member.rankPos || 999) <= 12;
        if (!isPriority && (st.dz > 6.8 || tetherCount >= 18)) continue;
        const fade = clamp(1 - st.dz / 15.5) * clamp(st.dz / 1.1);
        if (fade <= 0.02 && !isFocus) continue;
        if (!isPriority) tetherCount++;

        ctx.strokeStyle = isFocus
          ? "rgba(253,68,73,0.58)"
          : st.member.inVoice
            ? `rgba(46,229,139,${(fade * 0.24).toFixed(3)})`
            : `rgba(255,255,255,${(fade * 0.07).toFixed(3)})`;
        ctx.lineWidth = isFocus ? 1.25 : 0.75;
        ctx.beginPath();
        ctx.moveTo(st.sx, st.sy);
        ctx.lineTo(wpNode.pt.x, wpNode.pt.y);
        ctx.stroke();
      }

      // Draw each Real Squad Member Star Beacon + Clean Anti-Overlap Micro Labels
      const labeledPts = [];
      function canLabel(lx, ly) {
        for (let k = 0; k < labeledPts.length; k++) {
          if (Math.abs(labeledPts[k][0] - lx) < 108 && Math.abs(labeledPts[k][1] - ly) < 22) return false;
        }
        labeledPts.push([lx, ly]);
        return true;
      }

      for (let i = 0; i < visibleMembers.length; i++) {
        const st = visibleMembers[i];
        const m = st.member;
        const isSel = st === selectedStar;
        const isHov = st === hoveredStar;
        const isTop3 = (m.rankPos || 99) <= 3;
        const ds = clamp(4.2 / st.dz, 0.38, 1.85);
        const fade = isSel || isHov ? 1.0 : clamp(1 - st.dz / 16.0) * clamp(st.dz / 0.85);
        const pulse = 0.78 + 0.22 * Math.sin(time * 3.1 + st.phase);

        const coreColor = m.inVoice
          ? "#2EE58B"
          : (isTop3 || isSel)
            ? C.accent
            : m.online
              ? "#B8FFE0"
              : "#ECECE8";
        const glowColor = m.inVoice
          ? "rgba(46,229,139,"
          : (isTop3 || isSel || isHov)
            ? "rgba(253,68,73,"
            : m.online
              ? "rgba(46,229,139,"
              : "rgba(236,236,232,";

        // Soft volumetric star aura
        const auraR = (isSel ? 28 : isHov ? 22 : m.inVoice ? 20 : isTop3 ? 17 : 10) * ds;
        const g = ctx.createRadialGradient(st.sx, st.sy, 0.5, st.sx, st.sy, auraR);
        g.addColorStop(0, `${glowColor}${(fade * (isSel || isHov ? 0.65 : 0.42) * pulse).toFixed(3)})`);
        g.addColorStop(1, `${glowColor}0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(st.sx, st.sy, auraR, 0, Math.PI * 2); ctx.fill();

        // Expanding sonar ring for members LIVE IN VOICE RIGHT NOW!
        if (m.inVoice) {
          const ringT = (time * 0.65 + st.phase) % 1;
          const sr = (5 + ringT * 19) * ds;
          ctx.strokeStyle = `rgba(46,229,139,${((1 - ringT) * fade * 0.68).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(st.sx, st.sy, sr, 0, Math.PI * 2); ctx.stroke();
        }

        // Crisp 4-point star flare for Top 3 / In-Voice / Selected
        if (isTop3 || isSel || isHov || m.inVoice) {
          const flare = (isSel ? 11 : isTop3 ? 8.5 : 7) * ds;
          ctx.strokeStyle = `${glowColor}${(fade * 0.82).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(st.sx - flare, st.sy); ctx.lineTo(st.sx + flare, st.sy);
          ctx.moveTo(st.sx, st.sy - flare); ctx.lineTo(st.sx, st.sy + flare);
          ctx.stroke();
        }

        // Crisp star core
        const cr = clamp((isSel ? 4.4 : isHov ? 4.0 : isTop3 ? 3.5 : m.inVoice ? 3.4 : m.online ? 2.8 : 2.2) * ds, 1.8, 6.2);
        ctx.fillStyle = coreColor;
        ctx.beginPath(); ctx.arc(st.sx, st.sy, cr, 0, Math.PI * 2); ctx.fill();
        if (isTop3 || isSel || m.inVoice) {
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath(); ctx.arc(st.sx, st.sy, cr * 0.48, 0, Math.PI * 2); ctx.fill();
        }

        // Hover square lock-on bracket
        if (isHov && !isSel) {
          const bsz = 12 * ds;
          ctx.strokeStyle = C.accent;
          ctx.lineWidth = 1.3;
          ctx.strokeRect(st.sx - bsz, st.sy - bsz, bsz * 2, bsz * 2);
        }

        // Clean anti-overlap callsign label for priority or near foreground stars
        const wantLabel = isSel || isHov || m.inVoice || isTop3 || (!mobile && st.dz < 5.6);
        if (wantLabel && (isSel || isHov || canLabel(st.sx, st.sy))) {
          const tagText = isHov || isSel
            ? `#${m.rankPos} ${String(m.callsign || "").toUpperCase()} · ${String(m.voiceTime || "0m").toUpperCase()}`
            : m.inVoice
              ? `● ${String(m.callsign || "").toUpperCase()}`
              : isTop3
                ? `#${m.rankPos} ${String(m.callsign || "").toUpperCase()}`
                : String(m.callsign || "").toUpperCase();
          const fpx = Math.round(clamp((isSel || isHov ? 11 : 9.5) * Math.min(1.18, ds), 8.5, 11.5));
          ctx.font = `600 ${fpx}px "JetBrains Mono", monospace`;
          const tw = ctx.measureText(tagText).width;
          const lx = st.sx + cr + 7;
          const ly = st.sy + 3.5;

          if (isHov || isSel) {
            ctx.fillStyle = "rgba(11,11,16,0.88)";
            ctx.fillRect(lx - 5, ly - fpx - 2, tw + 10, fpx + 7);
            ctx.strokeStyle = isSel ? C.accent : "rgba(255,255,255,0.4)";
            ctx.lineWidth = 1;
            ctx.strokeRect(lx - 5, ly - fpx - 2, tw + 10, fpx + 7);
            ctx.fillStyle = "#FFFFFF";
            ctx.fillText(tagText, lx, ly);
          } else {
            ctx.fillStyle = m.inVoice
              ? `rgba(46,229,139,${(fade * 0.92).toFixed(3)})`
              : isTop3
                ? `rgba(255,255,255,${(fade * 0.88).toFixed(3)})`
                : `rgba(236,236,232,${(fade * 0.62).toFixed(3)})`;
            ctx.fillText(tagText, lx, ly);
          }
        }
      }

      // 5. Active Focus Reticle & 3D Leader Line -> Snaps to Selected Member Star OR Active Rank Waypoint!
      const useMemberAnchor = !!(selectedStar && selectedStar.visible);
      const activePt = useMemberAnchor
        ? { x: selectedStar.sx, y: selectedStar.sy }
        : proj3D(focus.x, focus.y, focus.z);
      const rx = activePt ? activePt.x : vpX;
      const ry = activePt ? activePt.y : vpY;

      if (delEl) {
        const cardH = delEl.offsetHeight || 220;
        const starsHeadEl = PX.$(".stars__head", section);
        const headBottom = starsHeadEl ? (starsHeadEl.offsetTop + starsHeadEl.offsetHeight + 12) : 176;
        const hudClear = (!mobile && starHud) ? (starHud.offsetTop + starHud.offsetHeight + 14) : headBottom;
        const hudTop = (mobile && starHud) ? (starHud.offsetTop - 10) : (ch - 108);
        const minY = mobile ? Math.max(headBottom, ch * 0.24) : Math.max(hudClear, ch * 0.25);
        const maxY = Math.max(minY, mobile ? (hudTop - cardH) : (ch - cardH - 108));
        const targetY = mobile ? clamp(minY + Math.max(0, (maxY - minY) * 0.45), headBottom, Math.max(headBottom, maxY)) : clamp(ry - cardH * 0.44, minY, maxY);
        delEl.style.transform = `translate3d(0, ${targetY.toFixed(1)}px, 0)`;

        if (!mobile && activePt) {
          const delRect = delEl.getBoundingClientRect();
          const secRect = canvas.getBoundingClientRect();
          const targetX = delRect.left - secRect.left;
          const anchorY = targetY + cardH * 0.44;
          const leadColor = (useMemberAnchor && selectedStar.member.inVoice)
            ? "rgba(46,229,139,0.88)"
            : "rgba(253,68,73,0.84)";
          ctx.save();
          ctx.strokeStyle = leadColor;
          ctx.lineWidth = 1.3;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(rx + (rx < targetX - 36 ? 26 : -26), ry);
          ctx.lineTo(targetX - 32, ry);
          ctx.lineTo(targetX, anchorY);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = (useMemberAnchor && selectedStar.member.inVoice) ? "#2EE58B" : C.accent;
          ctx.fillRect(targetX - 3.5, anchorY - 3.5, 7, 7);
          ctx.restore();
        }
      }

      // Rotating dual-ring 3D targeting reticle on active anchor
      if (activePt) {
        const retAccent = (useMemberAnchor && selectedStar.member.inVoice) ? "#2EE58B" : C.accent;
        const retGlow = (useMemberAnchor && selectedStar.member.inVoice) ? "rgba(46,229,139," : "rgba(253,68,73,";
        const grad = ctx.createRadialGradient(rx, ry, 2, rx, ry, 54);
        grad.addColorStop(0, `${retGlow}0.52)`);
        grad.addColorStop(0.5, `${retGlow}0.14)`);
        grad.addColorStop(1, `${retGlow}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(rx, ry, 54, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(time * 0.9 + smoothP * Math.PI * 3);
        ctx.strokeStyle = retAccent;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([9, 6]);
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();

        ctx.rotate(-time * 1.55);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        if (!useMemberAnchor) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(rx - 3, ry - 3, 6, 6);
        }
      }

      ctx.restore();

      // Live Proxima Squad Constellation Telemetry readout
      if (telemetryEl) {
        const cur = tiers[idx];
        const depthM = (smoothP * 200).toFixed(0).padStart(3, "0");
        const metaLine = constellationMeta.loaded
          ? `STARS <b>${constellationMeta.starCount}</b> · TRACKED <b>${constellationMeta.totalHours}H</b>`
          : `REQUIREMENT <b>${cur.ra}</b> · <b>${cur.dec}</b>`;
        telemetryEl.innerHTML = `
          <span>LIVE CONSTELLATION · <b>PROX MORGAN 24/7</b></span>
          <span>${metaLine}</span>
          <span>DEPTH <b>${depthM} / 200H</b> · CLICK ANY STAR</span>
        `;
      }
    }

    renderStars(0, 0.016, true);
    PX.addTicker(section, (time, dt) => renderStars(time, dt, false), (vis) => {
      if (vis) {
        renderStars(PX.state.time, 0.016, true);
        loadConstellation(false);
      }
    });
  };

  /* ===================================================================
     07 — DARK CAMPFIRE FLASHLIGHT REVEAL LOGS (#09090D)
     =================================================================== */
  PX.initQuotes = function () {
    const section = PX.$("#logs");
    const cfg = PX.cfg.logs;
    const tagEl = PX.$("#logsTag");
    const titleEl = PX.$("#logsTitle");
    const container = PX.$("#quotes");
    const revealBtn = PX.$("#logsRevealBtn");
    if (!section || !container) return;

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) titleEl.textContent = cfg.title;

    container.innerHTML = "";
    const colA = PX.el("div", "quotes__col");
    const colB = PX.el("div", "quotes__col");
    const cardEls = [];
    const secretEls = [];

    cfg.quotes.forEach((q, i) => {
      const art = PX.el("article", "quote");
      const nBar = PX.el("div", "quote__n mono");
      nBar.innerHTML = `<span>LOG // ${PX.pad(i + 1)}</span><span>VERIFIED</span>`;
      const p = document.createElement("p");
      p.textContent = `“${q.text}”`;
      const ft = PX.el("footer", "mono" + (q.avatar ? " quote__foot--av" : ""));
      if (q.avatar) {
        const av = document.createElement("img");
        av.className = "quote__avatar";
        av.src = q.avatar;
        av.alt = q.who || "";
        av.width = 40;
        av.height = 40;
        av.loading = "lazy";
        const meta = document.createElement("div");
        meta.className = "quote__foot-meta";
        const b = document.createElement("b");
        b.textContent = q.who;
        const sp = document.createElement("span");
        sp.textContent = q.role;
        meta.append(b, sp);
        ft.append(av, meta);
      } else {
        const b = document.createElement("b");
        b.textContent = q.who;
        const sp = document.createElement("span");
        sp.textContent = q.role;
        ft.append(b, sp);
      }
      art.append(nBar, p, ft);

      if (q.secret) {
        const sec = PX.el("div", "quote__secret");
        const st = PX.el("span", "quote__secret-tag mono", `[ ${q.secretTag || "CAMP WHISPER"} ]`);
        const sx = PX.el("span", "quote__secret-text", q.secret);
        sec.append(st, sx);
        art.appendChild(sec);
        secretEls.push(sec);
      }

      cardEls.push(art);
      (i % 2 === 0 ? colA : colB).appendChild(art);
    });

    container.append(colA, colB);

    let allLit = false;
    if (revealBtn) {
      revealBtn.addEventListener("click", () => {
        allLit = !allLit;
        section.classList.toggle("is-all-lit", allLit);
        revealBtn.classList.toggle("is-active", allLit);
        revealBtn.setAttribute("aria-pressed", String(allLit));
        revealBtn.textContent = allLit ? "Torch Mode" : "Illuminate All";
        if (PX.audio && PX.audio.click) PX.audio.click(allLit ? 1.15 : 0.9);
      });
    }

    // Smooth campfire lantern pointer tracking (mouse + touch drag)
    const torch = { tx: 0, ty: 0, x: 0, y: 0, inside: false, alpha: 0, inited: false };

    function setPointer(clientX, clientY) {
      const r = section.getBoundingClientRect();
      torch.tx = clientX - r.left;
      torch.ty = clientY - r.top;
      if (!torch.inited) {
        torch.x = torch.tx;
        torch.y = torch.ty;
        torch.inited = true;
      }
      torch.inside = true;
    }

    section.addEventListener("pointermove", (e) => setPointer(e.clientX, e.clientY), { passive: true });
    section.addEventListener("pointerdown", (e) => setPointer(e.clientX, e.clientY), { passive: true });
    section.addEventListener("pointerleave", () => { torch.inside = false; });

    PX.addTicker(section, (time, dt) => {
      const sr = section.getBoundingClientRect();
      if (!torch.inited) {
        torch.tx = torch.x = sr.width * 0.5;
        torch.ty = torch.y = sr.height * 0.42;
      }
      torch.x = damp(torch.x, torch.tx, 11, dt);
      torch.y = damp(torch.y, torch.ty, 11, dt);
      torch.alpha = damp(torch.alpha, torch.inside ? 1 : 0, 5.5, dt);

      // Gentle organic campfire light flicker
      const flicker = 0.93 + 0.07 * Math.sin(time * 9.5) * Math.cos(time * 5.3);
      section.style.setProperty("--lx", `${torch.x.toFixed(1)}px`);
      section.style.setProperty("--ly", `${torch.y.toFixed(1)}px`);
      section.style.setProperty("--torch-alpha", (torch.alpha * flicker).toFixed(3));

      if (allLit) return;

      const absX = sr.left + torch.x;
      const absY = sr.top + torch.y;

      for (let i = 0; i < cardEls.length; i++) {
        const el = cardEls[i];
        const cr = el.getBoundingClientRect();
        const cx = clamp(absX, cr.left, cr.right);
        const cy = clamp(absY, cr.top, cr.bottom);
        const d = Math.hypot(absX - cx, absY - cy);
        const lit = torch.alpha * clamp(1 - d / 290, 0, 1) * flicker;
        el.style.setProperty("--lit", lit.toFixed(3));
      }

      for (let i = 0; i < secretEls.length; i++) {
        const sec = secretEls[i];
        const br = sec.getBoundingClientRect();
        const lx = absX - br.left;
        const ly = absY - br.top;
        sec.style.setProperty("--sx", `${lx.toFixed(1)}px`);
        sec.style.setProperty("--sy", `${ly.toFixed(1)}px`);
        sec.style.setProperty("--sec-op", (torch.alpha * flicker).toFixed(3));
      }
    });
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

    // Compact Brand Designer Credit (Kasun Navodya, right after Zabo's game spotlight)
    const des = PX.cfg.brandDesigner;
    if (des) {
      const dTag = PX.$("#designerTag");
      const dBadge = PX.$("#designerBadge");
      const dPhoto = PX.$("#designerPhoto");
      const dName = PX.$("#designerName");
      const dRole = PX.$("#designerRole");
      const dBio = PX.$("#designerBio");
      const dMark = PX.$("#designerMark");
      if (dTag) dTag.textContent = des.tag;
      if (dBadge) dBadge.textContent = des.badge;
      if (dPhoto && des.photo) { dPhoto.src = des.photo; dPhoto.alt = des.name; }
      if (dName) dName.textContent = des.name;
      if (dRole) dRole.textContent = des.role;
      if (dBio) dBio.textContent = des.bio;
      if (dMark) dMark.innerHTML = PX.markSVG();
    }
  };

  /* ===================================================================
     07B-2 — BUILT BY THE SQUAD: ZABO (ADMIN & INDIE DEV) / STEAM SPOTLIGHT
     =================================================================== */
  PX.initDevSpotlight = function () {
    const cfg = PX.cfg.devSpotlight;
    const card = PX.$("#devSpotCard");
    if (!cfg || !card) return;

    const tagEl = PX.$("#devSpotTag");
    const badgeEl = PX.$("#devSpotBadge");
    const roleEl = PX.$("#devRole");
    const nameEl = PX.$("#devName");
    const photoEl = PX.$("#devPhoto");
    const studioEl = PX.$("#devStudio");
    const bioEl = PX.$("#devBio");
    const appLabel = PX.$("#devAppLabel");
    const frameIdxEl = PX.$("#devFrameIdx");
    const captionEl = PX.$("#devCaption");
    const routeStopEl = PX.$("#devRouteStop");
    const routePin = PX.$("#devRoutePin");
    const routeFill = PX.$("#devRouteFill");
    const coverImg = PX.$("#devCoverImg");
    const capLink = PX.$("#devCapsuleLink");
    const steamBtn = PX.$("#devSteamBtn");
    const nextBtn = PX.$("#devNextBtn");
    const titleEl = PX.$("#devGameTitle");
    const subEl = PX.$("#devGameSub");
    const descEl = PX.$("#devGameDesc");
    const specsEl = PX.$("#devSpecs");
    const tagsEl = PX.$("#devTags");
    const thumbsEl = PX.$("#devThumbs");
    const stageEl = PX.$("#devStage");
    const imgA = PX.$("#devImgA");
    const imgB = PX.$("#devImgB");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (badgeEl) badgeEl.textContent = cfg.badge;
    if (roleEl) roleEl.textContent = cfg.devRole;
    if (nameEl) nameEl.textContent = cfg.devName;
    if (photoEl && cfg.devPhoto) {
      photoEl.src = cfg.devPhoto;
      photoEl.alt = cfg.devCallsign ? `${cfg.devName} (${cfg.devCallsign})` : cfg.devName;
    }
    if (studioEl) studioEl.textContent = cfg.studio.toUpperCase();
    if (bioEl) bioEl.textContent = cfg.devBio;
    if (appLabel) appLabel.textContent = `[ STEAM APP // ${cfg.appId} ]`;
    if (coverImg) coverImg.src = cfg.cover;
    if (capLink) capLink.href = cfg.steamUrl;
    if (steamBtn) steamBtn.href = cfg.steamUrl;
    if (titleEl) titleEl.textContent = cfg.gameTitle;
    if (subEl) subEl.textContent = cfg.gameSubtitle.toUpperCase();
    if (descEl) descEl.textContent = cfg.gameDesc;

    if (specsEl) {
      specsEl.innerHTML = (cfg.specs || []).map((s) =>
        `<div class="dev-spec"><span>${s.k}</span><b>${s.v}</b></div>`
      ).join("");
    }
    if (tagsEl) {
      tagsEl.innerHTML = (cfg.tags || []).map((t) => `<span>${t}</span>`).join("");
    }

    const shots = cfg.shots || [];
    if (!shots.length) return;

    let active = 0;
    let useA = true;
    let paused = false;
    let timer = null;

    const thumbBtns = [];
    if (thumbsEl) {
      thumbsEl.innerHTML = "";
      shots.forEach((s, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dev-thumb" + (i === 0 ? " is-active" : "");
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", i === 0 ? "true" : "false");
        b.innerHTML = `<img src="${s.img}" alt="${s.label}" loading="lazy"><span class="mono">${PX.pad(i + 1)} ${s.label}</span>`;
        b.addEventListener("click", () => {
          showShot(i, true);
          if (PX.audio && PX.audio.click) PX.audio.click();
        });
        b.addEventListener("pointerenter", () => {
          if (PX.audio && PX.audio.hover) PX.audio.hover();
        });
        thumbsEl.appendChild(b);
        thumbBtns.push(b);
      });
    }

    function showShot(idx, userTriggered) {
      const next = ((idx % shots.length) + shots.length) % shots.length;
      const s = shots[next];
      const changed = next !== active;
      active = next;

      if (imgA && imgB && changed) {
        const incoming = useA ? imgB : imgA;
        const outgoing = useA ? imgA : imgB;
        const token = active;
        const commit = () => {
          if (active !== token) return;
          incoming.classList.add("is-active");
          outgoing.classList.remove("is-active");
          useA = !useA;
        };
        incoming.onload = null;
        incoming.alt = `${cfg.gameTitle} - ${s.label}`;
        if (incoming.getAttribute("src") === s.img && incoming.complete) {
          commit();
        } else {
          incoming.onload = commit;
          incoming.src = s.img;
          if (incoming.complete) commit();
        }
      } else if (imgA && !imgA.getAttribute("src")) {
        imgA.src = s.img;
      }

      if (frameIdxEl) frameIdxEl.textContent = `${PX.pad(next + 1)} / ${PX.pad(shots.length)} · ${s.stop}`;
      if (captionEl) captionEl.textContent = s.caption;
      if (routeStopEl) routeStopEl.textContent = s.stop;
      const pct = shots.length > 1 ? 4 + (next / (shots.length - 1)) * 92 : 50;
      if (routePin) routePin.style.left = `${pct.toFixed(1)}%`;
      if (routeFill) routeFill.style.width = `${pct.toFixed(1)}%`;

      thumbBtns.forEach((b, i) => {
        const on = i === next;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", on ? "true" : "false");
      });

      if (userTriggered) resetCycle();
    }

    function resetCycle() {
      if (timer) clearInterval(timer);
      if (PX.reduced) return;
      timer = setInterval(() => {
        if (!paused && !document.hidden) showShot(active + 1, false);
      }, 4800);
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        showShot(active + 1, true);
        if (PX.audio && PX.audio.click) PX.audio.click();
      });
    }

    // Subtle 3D perspective cursor tilt + specular light sheen on desktop
    if (stageEl && !PX.isTouch && !PX.reduced) {
      let rx = 0, ry = 0, trx = 0, tryY = 0;
      stageEl.addEventListener("pointerenter", () => { paused = true; });
      stageEl.addEventListener("pointermove", (e) => {
        const r = stageEl.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        trx = (0.5 - ny) * 5.2;
        tryY = (nx - 0.5) * 6.5;
        stageEl.style.setProperty("--gx", `${(nx * 100).toFixed(1)}%`);
        stageEl.style.setProperty("--gy", `${(ny * 100).toFixed(1)}%`);
      });
      stageEl.addEventListener("pointerleave", () => {
        paused = false;
        trx = 0; tryY = 0;
      });
      PX.addTicker(card, (_, dt) => {
        rx = damp(rx, trx, 7, dt);
        ry = damp(ry, tryY, 7, dt);
        stageEl.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      });
    } else if (stageEl) {
      stageEl.addEventListener("click", () => showShot(active + 1, true));
    }

    showShot(0, false);
    resetCycle();
  };
})();
