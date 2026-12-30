/* =====================================================================
   PROXIMA SQUAD — Section 07C: Photorealistic Regular-Fit Studio Viewer
   100% real-cotton heavyweight photography (tshirt-front.jpg & back) with:
   - Continuous drag-to-turn rotation + inertia + soft shadow edge blend
     (no abrupt 1-click 2D snap; settles cleanly to Front or Back on release)
   - Dynamic moving studio key-light sheen across the real cotton folds
   - Interactive 2.4× Fabric Macro Zoom Loupe (inspect real weave & print!)
   - Studio zoom (+ / − / ↻) + Sri Lanka regular unisex sizing (XS–XXL)
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp } = PX.m;

  PX.initMerch = function () {
    const cfg = PX.cfg.merch;
    const section = PX.$("#merch");
    const stage = PX.$("#merchStage");
    const viewport = PX.$("#merchViewport");
    const rotor = PX.$("#merchRotor");
    if (!cfg || !section || !stage || !viewport || !rotor) return;

    const tagEl = PX.$("#merchTag");
    const statusEl = PX.$("#merchStatus");
    const titleEl = PX.$("#merchTitle");
    const descEl = PX.$("#merchDesc");
    const frontImg = PX.$("#merchFrontImg");
    const backImg = PX.$("#merchBackImg");
    const faceFront = PX.$("#merchFaceFront");
    const faceBack = PX.$("#merchFaceBack");
    const sheenEl = PX.$("#merchSheen");
    const loupeEl = PX.$("#merchLoupe");
    const loupeBtn = PX.$("#merchLoupeBtn");
    const dragHintEl = PX.$("#merchDragHint");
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
    const zoomInBtn = PX.$("#merchZoomIn");
    const zoomOutBtn = PX.$("#merchZoomOut");
    const resetBtn = PX.$("#merchReset");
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

    /* ---------- State ---------- */
    let activeSize = (cfg.sizes || []).find((s) => s.id === cfg.defaultSize) || (cfg.sizes && cfg.sizes[0]);
    let yawDeg = 0;         // continuous rotation in degrees (0 = front, 180 = back)
    let targetYawDeg = 0;
    let velYaw = 0;
    let tiltX = 0, tiltY = 0;
    let targetTiltX = 0, targetTiltY = 0;
    let zoom = 1.0, targetZoom = 1.0;
    let curSizeScale = activeSize ? activeSize.scale : 1.0;
    let targetSizeScale = curSizeScale;
    let pulseScale = 1.0;

    let dragging = false;
    let snapToTarget = true;
    let loupeOn = false;
    let lastX = 0;
    let showingBack = false;

    function normDeg(d) {
      return ((d % 360) + 360) % 360;
    }

    function isBackSide(deg) {
      const n = normDeg(deg);
      return n > 90 && n < 270;
    }

    function syncSideHud(back, animate) {
      if (back === showingBack && animate) return;
      showingBack = back;
      const lbl = back ? "[ VIEW // BACK ]" : "[ VIEW // FRONT ]";
      if (viewLabel) {
        if (animate) PX.scramble(viewLabel, lbl, { duration: 360 });
        else viewLabel.textContent = lbl;
      }
      viewBtns.forEach((b) => b.classList.toggle("is-active", (b.dataset.view === "back") === back));
    }

    function turnTo(back, silent) {
      // Shortest smooth 180° glide to Front (0°) or Back (180°)
      const curN = normDeg(yawDeg);
      const goalN = back ? 180 : 0;
      let delta = goalN - curN;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      targetYawDeg = yawDeg + delta;
      snapToTarget = true;
      velYaw = 0;
      syncSideHud(back, !silent);
      if (!silent) PX.audio.blip(back ? 940 : 760, 0.05, 0.032);
    }

    function setLoupe(on, silent) {
      loupeOn = !!on;
      stage.classList.toggle("is-loupe", loupeOn);
      if (loupeBtn) {
        loupeBtn.classList.toggle("is-active", loupeOn);
        loupeBtn.setAttribute("aria-pressed", String(loupeOn));
      }
      if (dragHintEl) dragHintEl.textContent = loupeOn ? "MOVE TO INSPECT WEAVE" : "DRAG TO TURN";
      if (!loupeOn && loupeEl) loupeEl.classList.remove("is-visible");
      if (loupeOn) {
        // Settle garment flat to active side for razor-sharp macro weave inspection
        turnTo(isBackSide(yawDeg), true);
        targetTiltX = 0; targetTiltY = 0;
      }
      if (!silent) PX.audio.blip(loupeOn ? 1120 : 660, 0.045, 0.03);
    }

    /* ---------- Controls ---------- */
    viewBtns.forEach((b) => {
      b.addEventListener("click", () => turnTo(b.dataset.view === "back", false));
    });
    if (flipBtn) {
      flipBtn.addEventListener("click", () => turnTo(!isBackSide(yawDeg), false));
    }
    if (loupeBtn) {
      loupeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setLoupe(!loupeOn, false);
      });
    }
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetZoom = clamp(targetZoom + 0.22, 1.0, 1.66);
        PX.audio.blip(920, 0.035, 0.025);
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetZoom = clamp(targetZoom - 0.22, 1.0, 1.66);
        PX.audio.blip(680, 0.035, 0.025);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetZoom = 1.0;
        if (loupeOn) setLoupe(false, true);
        turnTo(false, false);
      });
    }

    /* ---------- Continuous Drag-to-Turn + Dynamic Light Sheen + Macro Loupe ---------- */
    viewport.addEventListener("pointerdown", (e) => {
      if (loupeOn) return;
      dragging = true;
      snapToTarget = false;
      lastX = e.clientX;
      velYaw = 0;
      stage.classList.add("is-dragging");
      try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
    });

    viewport.addEventListener("pointermove", (e) => {
      const r = viewport.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const nx = (px / r.width) * 2 - 1;
      const ny = (py / r.height) * 2 - 1;

      // Dynamic studio key-light sheen gliding over real cotton folds
      if (sheenEl) {
        const lx = (px / r.width) * 100;
        const ly = (py / r.height) * 100;
        sheenEl.style.background = `radial-gradient(circle 280px at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(255,248,244,0.11) 0%, rgba(253,68,73,0.04) 38%, rgba(0,0,0,0) 72%)`;
      }

      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        velYaw = dx * 0.52;
        yawDeg += velYaw;
        syncSideHud(isBackSide(yawDeg), true);
        return;
      }

      if (loupeOn && loupeEl) {
        // 2.4× Macro Fabric Loupe tracking exact point on current Front/Back photo
        const activeImgEl = isBackSide(yawDeg) ? backImg : frontImg;
        const imgRect = activeImgEl ? activeImgEl.getBoundingClientRect() : r;
        const ix = (e.clientX - imgRect.left) / Math.max(1, imgRect.width);
        const iy = (e.clientY - imgRect.top) / Math.max(1, imgRect.height);
        if (ix >= 0.04 && ix <= 0.96 && iy >= 0.04 && iy <= 0.96) {
          const mag = 2.4;
          const lw = loupeEl.offsetWidth || 186;
          const lh = loupeEl.offsetHeight || 186;
          const bgW = imgRect.width * mag;
          const bgH = imgRect.height * mag;
          const bgX = -(ix * bgW - lw * 0.5);
          const bgY = -(iy * bgH - lh * 0.5);
          const srcUrl = isBackSide(yawDeg) ? cfg.backImage : cfg.frontImage;
          loupeEl.style.backgroundImage = `url("${srcUrl}")`;
          loupeEl.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
          loupeEl.style.backgroundPosition = `${bgX.toFixed(1)}px ${bgY.toFixed(1)}px`;
          loupeEl.style.transform = `translate3d(${(px - lw * 0.5).toFixed(1)}px, ${(py - lh * 0.5).toFixed(1)}px, 0) scale(1)`;
          loupeEl.classList.add("is-visible");
        } else {
          loupeEl.classList.remove("is-visible");
        }
        return;
      }

      // Subtle luxury studio perspective tilt following pointer
      if (!PX.reduced) {
        targetTiltY = nx * 9;
        targetTiltX = -ny * 6;
      }
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}

      // Project angular momentum & settle gracefully onto the nearest showcase side (Front or Back)
      const projected = yawDeg + velYaw * 8.5;
      const settleBack = isBackSide(projected);
      const curN = normDeg(yawDeg);
      const goalN = settleBack ? 180 : 0;
      let delta = goalN - curN;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      targetYawDeg = yawDeg + delta;
      snapToTarget = true;
      syncSideHud(settleBack, true);
    }

    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
    viewport.addEventListener("pointerleave", () => {
      targetTiltX = 0; targetTiltY = 0;
      if (loupeEl) loupeEl.classList.remove("is-visible");
    });

    /* ---------- Sri Lanka Unisex Size Selector (XS–XXL) ---------- */
    const sizeBtns = [];
    function selectSize(sz, silent) {
      if (!sz) return;
      activeSize = sz;
      sizeBtns.forEach((o) => o.btn.classList.toggle("is-active", o.sz.id === sz.id));
      targetSizeScale = sz.scale || 1.0;
      if (sizeHud) sizeHud.textContent = `SIZE // ${sz.id} · SL UNISEX`;
      if (fitNote) fitNote.textContent = sz.fit;
      if (voteBtn) {
        const sp = voteBtn.querySelector("span");
        if (sp) sp.textContent = `Vote Tee Size ${sz.id} in Discord`;
      }
      if (silent) {
        if (chestEl) chestEl.textContent = sz.chest;
        if (lengthEl) lengthEl.textContent = sz.length;
        if (shoulderEl) shoulderEl.textContent = sz.shoulder;
      } else {
        if (chestEl) PX.scramble(chestEl, sz.chest, { duration: 420 });
        if (lengthEl) PX.scramble(lengthEl, sz.length, { duration: 460 });
        if (shoulderEl) PX.scramble(shoulderEl, sz.shoulder, { duration: 500 });
        pulseScale = 0.95;
        PX.audio.blip(720 + (cfg.sizes.indexOf(sz) * 70), 0.05, 0.034);
      }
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

    if (voteBtn) {
      let resetTimer = null;
      voteBtn.addEventListener("click", () => {
        const szId = activeSize ? activeSize.id : "M";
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
          if (sp && activeSize) sp.textContent = `Vote Tee Size ${activeSize.id} in Discord`;
        }, 2800);
      });
    }

    selectSize(activeSize, true);
    syncSideHud(false, false);

    /* ---------- Smooth 60 FPS Studio Render Loop ---------- */
    PX.addTicker(section, (_time, dt) => {
      if (!dragging && snapToTarget) {
        yawDeg = damp(yawDeg, targetYawDeg, 7.5, dt);
        if (Math.abs(yawDeg - targetYawDeg) < 0.08) {
          yawDeg = targetYawDeg;
        }
      }

      tiltX = damp(tiltX, targetTiltX, 7.5, dt);
      tiltY = damp(tiltY, targetTiltY, 7.5, dt);
      zoom = damp(zoom, targetZoom, 8, dt);
      curSizeScale = damp(curSizeScale, targetSizeScale, 8, dt);
      pulseScale = damp(pulseScale, 1.0, 9, dt);

      const totalScale = curSizeScale * zoom * pulseScale;
      const effYaw = yawDeg + (dragging || loupeOn ? 0 : tiltY);
      const effPitch = loupeOn ? 0 : tiltX;

      rotor.style.transform = `scale(${totalScale.toFixed(4)}) rotateX(${effPitch.toFixed(2)}deg) rotateY(${effYaw.toFixed(2)}deg)`;

      // Realistic directional shadow dimming as the shirt turns past oblique 50°..90° angles
      const rad = (effYaw * Math.PI) / 180;
      const facing = Math.abs(Math.cos(rad)); // 1 straight on, 0 at 90° edge
      const shade = 0.62 + 0.38 * Math.pow(facing, 0.65);
      const edgeFade = clamp((facing - 0.04) / 0.14);
      if (faceFront) {
        faceFront.style.filter = `brightness(${shade.toFixed(3)})`;
        faceFront.style.opacity = edgeFade.toFixed(3);
      }
      if (faceBack) {
        faceBack.style.filter = `brightness(${shade.toFixed(3)})`;
        faceBack.style.opacity = edgeFade.toFixed(3);
      }
    });
  };
})();
