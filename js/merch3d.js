/* =====================================================================
   PROXIMA SQUAD — Section 07C: Real 3D GLB T-Shirt Studio (WebGL)
   Loads our sculpted 10,513-vertex 3D garment model (assets/merch/tshirt-3d.glb)
   with baked ambient occlusion & woven cotton normal map, tinted to exact
   #1A1A1A matte charcoal cotton, and projects our official #FD4449 PROX chest
   mark and 2-line PROXIMA / SQUAD back print directly onto the 3D fabric folds
   using THREE.DecalGeometry — with full 360° free drag-to-orbit, tilt & zoom.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp } = PX.m;

  PX.initMerch = function () {
    const cfg = PX.cfg.merch;
    const section = PX.$("#merch");
    const stage = PX.$("#merchStage");
    const canvas = PX.$("#merchGL");
    if (!cfg || !section || !stage || !canvas || !window.THREE) return;

    const tagEl = PX.$("#merchTag");
    const statusEl = PX.$("#merchStatus");
    const titleEl = PX.$("#merchTitle");
    const descEl = PX.$("#merchDesc");
    const viewLabel = PX.$("#merchViewLabel");
    const loadingEl = PX.$("#merchLoading");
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
    if (hintEl) hintEl.textContent = cfg.hint;
    if (tagsEl) tagsEl.innerHTML = (cfg.tags || []).map((t) => `<span>${t}</span>`).join("");

    /* ---------- Three.js Studio Setup (VirtualThreads-style soft product rig) ---------- */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(PX.dpr(2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    camera.position.set(0, 0.04, 4.4);

    const envMap = PX.gl && PX.gl.createStudioEnv ? PX.gl.createStudioEnv(renderer) : null;

    // Balanced softbox studio lighting so matte #1A1A1A charcoal folds read with rich depth
    scene.add(new THREE.HemisphereLight(0xFFFDF8, 0x202028, 1.05));

    const keyLight = new THREE.DirectionalLight(0xFFFBF6, 1.55);
    keyLight.position.set(3.4, 4.2, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xE0E8FF, 0.85);
    fillLight.position.set(-4.2, 1.8, 3.6);
    scene.add(fillLight);

    const rimLeft = new THREE.DirectionalLight(0xFFFFFF, 1.15);
    rimLeft.position.set(-3.0, 3.6, -4.8);
    scene.add(rimLeft);

    const rimRight = new THREE.DirectionalLight(0xFFF0EE, 0.85);
    rimRight.position.set(3.4, 2.2, -4.4);
    scene.add(rimRight);

    // Subtle soft studio pedestal shadow & crimson turntable hairline
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 256; floorCanvas.height = 256;
    const fctx = floorCanvas.getContext("2d");
    const fg = fctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    fg.addColorStop(0, "rgba(0,0,0,0.58)");
    fg.addColorStop(0.55, "rgba(0,0,0,0.22)");
    fg.addColorStop(1, "rgba(0,0,0,0)");
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 256, 256);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(floorCanvas), transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI * 0.5;
    shadowPlane.position.y = -1.36;
    scene.add(shadowPlane);

    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.20, 80),
      new THREE.MeshBasicMaterial({ color: 0xFD4449, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    baseRing.rotation.x = -Math.PI * 0.5;
    baseRing.position.y = -1.355;
    scene.add(baseRing);

    const pivot = new THREE.Group();
    scene.add(pivot);

    /* ---------- Load Real Sculpted 3D GLB T-Shirt + Project Front & Back Decals ---------- */
    const modelWrap = new THREE.Group();
    pivot.add(modelWrap);

    const texLoader = new THREE.TextureLoader();
    const frontTex = texLoader.load(cfg.frontDecal);
    frontTex.encoding = THREE.sRGBEncoding;
    frontTex.anisotropy = 4;

    const backTex = texLoader.load(cfg.backDecal);
    backTex.encoding = THREE.sRGBEncoding;
    backTex.anisotropy = 4;

    let modelReady = false;
    let appearPop = 0.85;

    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load(
        cfg.model,
        (gltf) => {
          const root = gltf.scene;
          let shirtMesh = null;

          root.traverse((obj) => {
            if (!obj.isMesh) return;
            if (!shirtMesh) shirtMesh = obj;
            // Calibrate exact #1A1A1A matte charcoal cotton while keeping baked AO & normal cotton weave
            const mat = obj.material;
            if (mat) {
              mat.color = new THREE.Color("#1E1E21").convertSRGBToLinear();
              mat.roughness = 0.86;
              mat.metalness = 0.02;
              if (mat.normalScale) mat.normalScale.set(0.55, 0.55);
              if (mat.aoMap) mat.aoMapIntensity = 1.0;
              mat.envMap = envMap;
              mat.envMapIntensity = 0.34;
              mat.side = THREE.DoubleSide;
              mat.needsUpdate = true;
            }
          });

          if (shirtMesh) {
            // Ensure world matrix is clean before projecting DecalGeometry in native mesh space
            root.updateMatrixWorld(true);

            if (THREE.DecalGeometry) {
              // 1. Front Chest: Refined #FD4449 PROX mark hugging every chest fold
              const frontGeo = new THREE.DecalGeometry(
                shirtMesh,
                new THREE.Vector3(0, 0.048, 0.132),
                new THREE.Euler(0, 0, 0),
                new THREE.Vector3(0.112, 0.140, 0.12)
              );
              const frontDecalMat = new THREE.MeshStandardMaterial({
                map: frontTex,
                transparent: true,
                alphaTest: 0.05,
                depthTest: true,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -4,
                roughness: 0.70,
                metalness: 0.02,
                envMap,
                envMapIntensity: 0.25
              });
              const frontDecal = new THREE.Mesh(frontGeo, frontDecalMat);
              frontDecal.renderOrder = 2;
              root.add(frontDecal);

              // 2. Back Upper Torso: Official 2-line red PROXIMA / SQUAD server font
              const backGeo = new THREE.DecalGeometry(
                shirtMesh,
                new THREE.Vector3(0, 0.072, -0.118),
                new THREE.Euler(0, Math.PI, 0),
                new THREE.Vector3(0.238, 0.087, 0.12)
              );
              const backDecalMat = new THREE.MeshStandardMaterial({
                map: backTex,
                transparent: true,
                alphaTest: 0.05,
                depthTest: true,
                depthWrite: false,
                polygonOffset: true,
                polygonOffsetFactor: -4,
                roughness: 0.70,
                metalness: 0.02,
                envMap,
                envMapIntensity: 0.25
              });
              const backDecal = new THREE.Mesh(backGeo, backDecalMat);
              backDecal.renderOrder = 2;
              root.add(backDecal);
            }

            // Center & scale cleanly to fill the studio pedestal frame (~2.45 tall)
            const box = new THREE.Box3().setFromObject(shirtMesh);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const fitScale = 2.42 / Math.max(0.01, size.y);
            root.position.set(-center.x * fitScale, -center.y * fitScale, -center.z * fitScale);
            root.scale.setScalar(fitScale);
            modelWrap.add(root);
          }

          modelReady = true;
          appearPop = 0.88;
          if (loadingEl) loadingEl.classList.add("is-hidden");
        },
        undefined,
        () => {
          if (loadingEl) loadingEl.textContent = "3D MODEL LOAD FAILED";
        }
      );
    }

    /* ---------- 360° Free Orbit Controls, Camera Presets & Sri Lanka Sizes ---------- */
    let activeSize = (cfg.sizes || []).find((s) => s.id === cfg.defaultSize) || (cfg.sizes && cfg.sizes[0]);

    let yaw = 0.28, pitch = 0.06;
    let targetYaw = 0.28, targetPitch = 0.06;
    let velYaw = 0, velPitch = 0;
    let dragging = false, hasTarget = true;
    let lastX = 0, lastY = 0, lastInteract = -10;
    let camDist = 4.35, targetCamDist = 4.35;
    let curScale = 1.0, targetScale = activeSize ? activeSize.scale : 1.0;

    function setCameraAngle(newYaw, newPitch, viewKey, silent) {
      let diff = ((newYaw - yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      targetYaw = yaw + diff;
      targetPitch = clamp(newPitch, -0.72, 0.82);
      hasTarget = true;
      velYaw = 0; velPitch = 0;
      lastInteract = PX.state.time;
      viewBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.view === viewKey));
      if (viewLabel) {
        const lbl = viewKey === "back" ? "[ 3D // BACK VIEW ]" : viewKey === "front" ? "[ 3D // FRONT VIEW ]" : "[ 3D // PROXIMA TEE 01 ]";
        if (silent) viewLabel.textContent = lbl;
        else PX.scramble(viewLabel, lbl, { duration: 400 });
      }
      if (!silent) PX.audio.blip(viewKey === "back" ? 960 : viewKey === "angle" ? 860 : 760, 0.05, 0.032);
    }

    viewBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const v = b.dataset.view;
        if (v === "front") setCameraAngle(0, 0.02, "front", false);
        else if (v === "back") setCameraAngle(Math.PI, 0.02, "back", false);
        else setCameraAngle(0.36, 0.08, "angle", false);
      });
    });

    if (flipBtn) {
      flipBtn.addEventListener("click", () => {
        const norm = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const goingBack = norm < Math.PI * 0.5 || norm > Math.PI * 1.5;
        setCameraAngle(goingBack ? Math.PI : 0, 0.02, goingBack ? "back" : "front", false);
      });
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist - 0.48, 2.5, 5.8);
        PX.audio.blip(920, 0.035, 0.025);
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist + 0.48, 2.5, 5.8);
        PX.audio.blip(680, 0.035, 0.025);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = 4.35;
        setCameraAngle(0.28, 0.06, "angle", false);
      });
    }

    // Sri Lanka Unisex Size Selector (XS - XXL)
    const sizeBtns = [];
    function selectSize(sz, silent) {
      if (!sz) return;
      activeSize = sz;
      sizeBtns.forEach((o) => o.btn.classList.toggle("is-active", o.sz.id === sz.id));
      targetScale = sz.scale || 1.0;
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
        appearPop = 0.94;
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

    /* ---------- Pointer Drag 360° Free Orbit (Mouse + Touch) ---------- */
    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      hasTarget = false;
      lastX = e.clientX;
      lastY = e.clientY;
      velYaw = 0; velPitch = 0;
      stage.classList.add("is-dragging");
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      velYaw = dx * 0.011;
      velPitch = dy * 0.008;
      yaw += velYaw;
      pitch = clamp(pitch + velPitch, -0.75, 0.82);
      lastInteract = PX.state.time;
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      lastInteract = PX.state.time;
      stage.classList.remove("is-dragging");
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    function resize() {
      const w = stage.clientWidth || 500;
      const h = stage.clientHeight || 500;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    resize();
    PX.onResize(resize);

    selectSize(activeSize, true);
    setCameraAngle(0.28, 0.06, "angle", true);

    PX.addTicker(section, (time, dt) => {
      if (!dragging) {
        if (hasTarget) {
          yaw = damp(yaw, targetYaw, 6.5, dt);
          pitch = damp(pitch, targetPitch, 6.5, dt);
          if (Math.abs(yaw - targetYaw) < 0.002 && Math.abs(pitch - targetPitch) < 0.002) {
            hasTarget = false;
            lastInteract = time - 1.2;
          }
        } else {
          yaw += velYaw;
          pitch = clamp(pitch + velPitch, -0.75, 0.82);
          velYaw *= Math.pow(0.05, dt);
          velPitch *= Math.pow(0.05, dt);
          // Smooth VirtualThreads-style gentle turntable rotation when idle
          if (!PX.reduced && time - lastInteract > 2.2) {
            yaw += dt * 0.24;
          }
        }
      }

      camDist = damp(camDist, targetCamDist, 7, dt);
      curScale = damp(curScale, targetScale, 8, dt);
      if (modelReady) appearPop = damp(appearPop, 1.0, 8, dt);

      camera.position.z = camDist;
      camera.position.y = 0.04;
      camera.lookAt(0, 0, 0);

      pivot.rotation.y = yaw;
      pivot.rotation.x = pitch;
      pivot.position.y = Math.sin(time * 1.4) * 0.025;
      pivot.scale.setScalar(curScale * appearPop);
      baseRing.rotation.z = time * 0.12;

      renderer.render(scene, camera);
    }, (vis) => {
      if (vis) resize();
    });
  };
})();
