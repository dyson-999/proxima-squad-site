/* =====================================================================
   PROXIMA SQUAD — Section 07C: Photorealistic Editorial Studio Viewer
   100% real-cotton regular-fit photography (tshirt-front.jpg & back):
   - Smooth photographic studio camera cross-dissolve between Front & Back
     (zero card-flip gimmick!)
   - Subtle studio key-light sheen moving across real cotton folds
   - Interactive 2.4× Fabric Macro Loupe (⊕) + stage zoom (− / + / ↻)
   - Sri Lanka Regular Unisex sizing (XS–XXL) + Discord size voting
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
    const loupeEl = PX.$("#merchLoupe");
    const loupeBtn = PX.$("#merchLoupeBtn");
    const quickFlipBtn = PX.$("#merchQuickFlip");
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

    let activeSize = (cfg.sizes || []).find((s) => s.id === cfg.defaultSize) || (cfg.sizes && cfg.sizes[0]);
    let showingBack = false;
    let loupeOn = false;
    let zoom = 1.0, targetZoom = 1.0;
    let curSizeScale = activeSize ? activeSize.scale : 1.0;
    let targetSizeScale = curSizeScale;
    let pulseScale = 1.0;

    function setSide(back, silent) {
      showingBack = !!back;
      if (faceFront) faceFront.classList.toggle("is-active", !showingBack);
      if (faceBack)  faceBack.classList.toggle("is-active", showingBack);
      viewBtns.forEach((b) => b.classList.toggle("is-active", (b.dataset.view === "back") === showingBack));

      const lbl = showingBack ? "[ VIEW // BACK ]" : "[ VIEW // FRONT ]";
      if (viewLabel) {
        if (silent) viewLabel.textContent = lbl;
        else PX.scramble(viewLabel, lbl, { duration: 360 });
      }
      if (flipBtn) {
        const sp = flipBtn.querySelector("span");
        if (sp) sp.textContent = showingBack ? "View Front" : "View Back";
      }
      if (quickFlipBtn) {
        quickFlipBtn.classList.toggle("is-active", showingBack);
        quickFlipBtn.setAttribute("aria-pressed", String(showingBack));
      }
      if (!silent) {
        if (PX.audio.menu) PX.audio.menu(showingBack);
        else PX.audio.blip(showingBack ? 940 : 760, 0.045, 0.03);
      }
    }

    function setLoupe(on, silent) {
      loupeOn = !!on;
      stage.classList.toggle("is-loupe", loupeOn);
      if (loupeBtn) {
        loupeBtn.classList.toggle("is-active", loupeOn);
        loupeBtn.setAttribute("aria-pressed", String(loupeOn));
      }
      if (dragHintEl) dragHintEl.textContent = loupeOn ? "MOVE TO INSPECT WEAVE" : "STUDIO PREVIEW";
      if (!loupeOn && loupeEl) loupeEl.classList.remove("is-visible");
      if (!silent) PX.audio.blip(loupeOn ? 1120 : 660, 0.045, 0.03);
    }

    viewBtns.forEach((b) => {
      b.addEventListener("click", () => setSide(b.dataset.view === "back", false));
    });
    if (flipBtn) {
      flipBtn.addEventListener("click", () => setSide(!showingBack, false));
    }
    if (quickFlipBtn) {
      quickFlipBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        setSide(!showingBack, false);
      });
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
        setSide(false, false);
      });
    }

    /* ---------- 2.4× Macro Fabric Loupe ---------- */
    viewport.addEventListener("pointermove", (e) => {
      if (!loupeOn || !loupeEl) return;
      const r = viewport.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;

      const activeImgEl = showingBack ? backImg : frontImg;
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
        const srcUrl = showingBack ? cfg.backImage : cfg.frontImage;
        loupeEl.style.backgroundImage = `url("${srcUrl}")`;
        loupeEl.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
        loupeEl.style.backgroundPosition = `${bgX.toFixed(1)}px ${bgY.toFixed(1)}px`;
        loupeEl.style.transform = `translate3d(${(px - lw * 0.5).toFixed(1)}px, ${(py - lh * 0.5).toFixed(1)}px, 0) scale(1)`;
        loupeEl.classList.add("is-visible");
      } else {
        loupeEl.classList.remove("is-visible");
      }
    });

    viewport.addEventListener("pointerleave", () => {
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
        pulseScale = 0.96;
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
        const msg = `👕 Proxima Tee 01 Concept | Interested in Size: ${szId}`;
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
    setSide(false, true);

    /* ---------- Smooth Zoom & Size Scale Loop ---------- */
    PX.addTicker(section, (_time, dt) => {
      zoom = damp(zoom, targetZoom, 8, dt);
      curSizeScale = damp(curSizeScale, targetSizeScale, 8, dt);
      pulseScale = damp(pulseScale, 1.0, 9, dt);
      rotor.style.transform = `scale(${(curSizeScale * zoom * pulseScale).toFixed(4)})`;
    });
  };
})();
