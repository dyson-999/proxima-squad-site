/* =====================================================================
   PROXIMA SQUAD — Section 02: Pinned 3D Helical Spiral Showcase
   10 curved cylindrical 3D cards arranged in a vertical 3D helix spiral
   rotating around Y and climbing vertically on scroll, paired with a
   7vw mix-blend-mode:difference swapping title, right-edge clickable
   index rail, summary + tag pills, and live real-time telemetry.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, lerp, damp } = PX.m;
  const C = PX.C;

  PX.initHelix = function () {
    const section = PX.$("#squads");
    const canvas = PX.$("#helixGL");
    if (!section || !canvas || !window.THREE) return;

    const items = PX.cfg.squads.items;
    const count = items.length;
    const titleEl = PX.$("#helixTitle");
    const sectorEl = PX.$("#helixSector");
    const gameEl = PX.$("#helixGame");
    const summaryEl = PX.$("#helixSummary");
    const tagsEl = PX.$("#helixTags");
    const telemetryEl = PX.$("#helixTelemetry");
    const railEl = PX.$("#helixRail");

    // Populate clickable right-edge numeric index rail
    const railBtns = [];
    if (railEl) {
      railEl.innerHTML = "";
      items.forEach((item, i) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.innerHTML = `<span>${PX.pad(i + 1)}</span><i></i>`;
        btn.setAttribute("aria-label", `Jump to ${item.game}`);
        btn.addEventListener("click", () => {
          PX.audio.blip(980 + i * 45, 0.05, 0.04);
          PX.scrollToProgress(section, i / (count - 1));
        });
        li.appendChild(btn);
        railEl.appendChild(li);
        railBtns.push(btn);
      });
    }

    // Swapping editorial title helper
    let activeIdx = -1;
    let swapTimer = null;
    function setTitleMarkup(text) {
      if (!titleEl) return;
      titleEl.innerHTML = text.split(" ").map((w) => `<span class="w"><span>${w}</span></span>`).join(" ");
    }

    function activateCard(idx, immediate) {
      if (idx === activeIdx) return;
      activeIdx = idx;
      const item = items[idx];

      if (sectorEl) sectorEl.textContent = PX.pad(idx + 1);
      if (gameEl) gameEl.textContent = item.code + " · " + item.game;
      if (summaryEl) summaryEl.textContent = item.summary;
      if (tagsEl) {
        tagsEl.innerHTML = item.tags.map((t) => `<span>${t}</span>`).join("");
      }
      railBtns.forEach((b, i) => b.classList.toggle("is-active", i === idx));

      if (titleEl) {
        if (immediate || PX.reduced) {
          setTitleMarkup(item.title);
        } else {
          if (swapTimer) clearTimeout(swapTimer);
          titleEl.classList.add("is-out");
          swapTimer = setTimeout(() => {
            titleEl.classList.remove("is-out");
            titleEl.classList.add("is-in");
            setTitleMarkup(item.title);
            void titleEl.offsetWidth;
            titleEl.classList.remove("is-in");
          }, 120);
        }
      }
      if (!immediate) PX.audio.blip(720 + idx * 55, 0.045, 0.03);
    }

    activateCard(0, true);

    /* ---------- Three.js Helix Scene (Lazy-Mounted Near Viewport) ---------- */
    function mountHelixGL() {
    const renderer = PX.createWebGL
      ? PX.createWebGL(canvas, { antialias: true, powerPreference: "default" })
      : (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" }); } catch (_) { canvas.classList.add("is-gl-lost"); return null; } })();
    if (!renderer) {
      PX.addTicker(section, () => {
        const nearest = clamp(Math.round(PX.progress(section) * (count - 1)), 0, count - 1);
        if (nearest !== activeIdx) activateCard(nearest, false);
      });
      return;
    }
    renderer.setPixelRatio(PX.glDpr ? PX.glDpr() : PX.dpr(1.5));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    const glGuard = PX.guardWebGL ? PX.guardWebGL(canvas) : { isLost: () => false };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(C.stage2).convertSRGBToLinear();
    scene.fog = new THREE.FogExp2(new THREE.Color(C.stage2).convertSRGBToLinear(), 0.048);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    camera.position.set(0, 0.2, 8.8);

    const helixGroup = new THREE.Group();
    scene.add(helixGroup);

    // Subtle architectural central spine & guide rings
    const RADIUS = 3.55;
    const STEP_Y = 1.65;
    const STEP_ANGLE = (Math.PI * 2) / 5.2; // ~69.2 deg per card (~1.92 full turns across 10 cards)

    const spineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -3, 0),
      new THREE.Vector3(0, count * STEP_Y + 3, 0)
    ]);
    const spineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 });
    helixGroup.add(new THREE.Line(spineGeo, spineMat));

    // Curved helical guide rail line
    const railPts = [];
    for (let s = 0; s <= 180; s++) {
      const f = (s / 180) * (count - 1);
      const a = f * STEP_ANGLE;
      railPts.push(new THREE.Vector3(Math.sin(a) * RADIUS, f * STEP_Y, Math.cos(a) * RADIUS));
    }
    const railGeo = new THREE.BufferGeometry().setFromPoints(railPts);
    const railMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(C.accent).convertSRGBToLinear(),
      transparent: true,
      opacity: 0.35
    });
    helixGroup.add(new THREE.Line(railGeo, railMat));

    // Curved cylindrical card geometry facing OUTWARD (+Z at angle 0) so active front card is readable
    const cardArc = 0.64; // radians (~36.7 deg)
    const cardH = 2.75;
    const frontGeo = PX.gl.createCurvedCardGeometry(RADIUS, cardArc, cardH, 18, false);
    const backGeo = PX.gl.createCurvedCardGeometry(RADIUS - 0.03, cardArc, cardH, 12, false);

    // Dark architectural backplate texture for reverse side of cards on far side of helix
    const backCanvas = document.createElement("canvas");
    backCanvas.width = 256; backCanvas.height = 320;
    const bctx = backCanvas.getContext("2d");
    bctx.fillStyle = "#0E0E13"; bctx.fillRect(0, 0, 256, 320);
    bctx.strokeStyle = "rgba(255,255,255,0.14)"; bctx.lineWidth = 2;
    bctx.strokeRect(4, 4, 248, 312);
    for (let i = 1; i < 6; i++) {
      bctx.beginPath(); bctx.moveTo(0, i * 54); bctx.lineTo(256, i * 54); bctx.stroke();
    }
    PX.drawMark(bctx, 96, 118, 84, "rgba(253,68,73,0.4)");
    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.encoding = THREE.sRGBEncoding;

    const cardMeshes = [];
    items.forEach((item, i) => {
      let tex = null;
      const canvasCard = PX.art.helixCard(item, i, () => {
        if (tex) tex.needsUpdate = true;
      });
      tex = new THREE.CanvasTexture(canvasCard);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;

      const frontMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, toneMapped: false });
      const backMat = new THREE.MeshBasicMaterial({ map: backTex, side: THREE.BackSide, toneMapped: false });

      const holder = new THREE.Group();
      holder.position.y = i * STEP_Y;
      holder.rotation.y = i * STEP_ANGLE;

      const frontMesh = new THREE.Mesh(frontGeo, frontMat);
      const backMesh = new THREE.Mesh(backGeo, backMat);
      holder.add(frontMesh);
      holder.add(backMesh);

      // Subtle red registration tick on cylinder at card's altitude
      const tickGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, RADIUS - 0.12)
      ]);
      const tickMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 });
      holder.add(new THREE.Line(tickGeo, tickMat));

      helixGroup.add(holder);
      cardMeshes.push({ holder, frontMat, index: i });
    });

    function resize() {
      const w = section.clientWidth || window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.position.z = w < 760 ? 11.4 : 8.8;
      camera.updateProjectionMatrix();
    }
    resize();
    PX.onResize(resize);

    activateCard(0, true);

    /* ---------- Render loop (visibility-gated) ---------- */
    let smoothP = 0;

    PX.addTicker(section, (time, dt) => {
      const rawP = PX.progress(section);
      smoothP = damp(smoothP, rawP, 8, dt);

      const fIdx = smoothP * (count - 1);
      const nearest = clamp(Math.round(fIdx), 0, count - 1);
      if (nearest !== activeIdx) activateCard(nearest, false);

      const angleRad = fIdx * STEP_ANGLE;
      const climbY = fIdx * STEP_Y;

      // Rotate helix around Y so the active card faces the viewer, and climb vertically
      const mx = PX.state.mouse.sx, my = PX.state.mouse.sy;
      helixGroup.rotation.y = -angleRad + mx * 0.16;
      helixGroup.position.y = -climbY + my * 0.25;
      helixGroup.rotation.x = my * 0.05;
      helixGroup.position.x = window.innerWidth < 760 ? 0 : 1.05; // rightward offset balances left-aligned editorial title & summary

      // Subtle focus scale on nearest card
      cardMeshes.forEach((cm) => {
        const dist = Math.abs(cm.index - fIdx);
        const focus = clamp(1 - dist * 0.55);
        const s = lerp(0.94, 1.03, focus);
        cm.holder.scale.set(s, s, s);
      });

      // Live real-time telemetry readout
      const thetaDeg = (angleRad * 180) / Math.PI;
      if (telemetryEl) {
        telemetryEl.textContent =
          `θ ${thetaDeg.toFixed(1).padStart(5, "0")}° · Y +${climbY.toFixed(2)} · CARD ${PX.pad(nearest + 1)} / ${PX.pad(count)}`;
      }

      if (!glGuard.isLost()) renderer.render(scene, camera);
    }, (vis) => {
      if (vis) {
        smoothP = PX.progress(section);
        const nearest = clamp(Math.round(smoothP * (count - 1)), 0, count - 1);
        activateCard(nearest, true);
      }
    });
    }

    if (PX.lazyMount) PX.lazyMount(section, mountHelixGL, "700px 0px 700px 0px");
    else mountHelixGL();
  };
})();
