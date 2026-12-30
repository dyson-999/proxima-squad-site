/* =====================================================================
   PROXIMA SQUAD — Section 07C: True 3D Interactive Merch Studio (WebGL)
   - 01 // PROXIMA TEE 01: Photorealistic studio Front & Back garment
     mounted on a gently contoured 3D volumetric cloth shell with solid
     layered garment thickness, dynamic moving studio lighting, floating
     pedestal shadow, and full 360° free drag-to-orbit + vertical tilt.
   - 02 // PROXIMA BAND 01: Seamless single-mesh 3D beveled silicone
     wristband with mathematically smooth zero-seam normals, true-aspect
     1:1 debossed #FD4449 PROX mark & PROXIMA SQUAD server lettering,
     real 3D deboss bump-map shading, and Matte Black / Matte White switch.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp, lerp } = PX.m;
  const C = PX.C;

  function loadImg(src, cb) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => cb(img);
    img.src = src;
  }

  /* ---------------- 3D Contoured Cloth Shell for Photorealistic Tee ----------------
     Creates a subtly dome-contoured 3D garment surface (so torso & chest have
     real curvature catching studio light as you orbit 360°). */
  function buildContouredClothGeo(width, height, segs, domeDepth, zOffset, flipBack) {
    const geo = new THREE.PlaneGeometry(width, height, segs, segs);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / (width * 0.5);
      const ny = y / (height * 0.5);
      // Gentle natural chest/torso dome + soft sleeve drape curvature
      const r2 = nx * nx * 0.85 + ny * ny * 0.55;
      const dome = Math.max(0, 1 - r2) * domeDepth;
      const ripple = Math.sin(nx * 5.2) * 0.008 * (1 - Math.abs(ny) * 0.5);
      const z = zOffset + dome + ripple;
      pos.setZ(i, z);
    }
    if (flipBack) {
      // Rotate 180° around Y: moves +zOffset/+dome to -zOffset/-dome facing -Z,
      // and keeps back print reading left-to-right when orbited 180°!
      geo.rotateY(Math.PI);
    }
    geo.computeVertexNormals();
    return geo;
  }

  /* ---------------- Seamless Zero-Crease 3D Beveled Silicone Wristband ----------------
     Single continuous watertight ring with analytic vertex normals (zero seam
     crease at 0°/360°!) and clean UV mapping strictly across the outer face. */
  const BAND_R_OUT = 1.24;
  const BAND_R_IN  = 1.09;
  const BAND_HALF_H = 0.275;
  const BAND_BEVEL = 0.046;
  const BAND_FLAT_H = (BAND_HALF_H - BAND_BEVEL) * 2; // 0.366 physical height

  function buildSeamlessWristbandGeo() {
    const rSegs = 160;
    const midR = (BAND_R_OUT + BAND_R_IN) * 0.5;
    const halfT = (BAND_R_OUT - BAND_R_IN) * 0.5;
    const yFlat = BAND_HALF_H - BAND_BEVEL;

    // Build closed cross-section profile [r, y, nr, ny, uvV]
    // uvV in [0.04..0.96] strictly on outer flat wall; clamped to clean bg strip (0.01) on bevels & inner wall!
    const prof = [];
    // 1. Outer flat wall (bottom -> top, 6 slices for clean lighting interpolation)
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      prof.push([BAND_R_OUT, lerp(-yFlat, yFlat, t), 1, 0, lerp(0.05, 0.95, t)]);
    }
    // 2. Smooth rounded top rim (8 segments, analytic outward normal)
    for (let k = 1; k <= 8; k++) {
      const a = (k / 8) * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nr = ca * BAND_BEVEL, ny = sa * halfT;
      const nl = Math.hypot(nr, ny) || 1;
      prof.push([midR + ca * halfT, yFlat + sa * BAND_BEVEL, nr / nl, ny / nl, 0.99]);
    }
    // 3. Smooth inner wall (top -> bottom)
    for (let k = 1; k <= 3; k++) {
      const t = k / 3;
      prof.push([BAND_R_IN, lerp(yFlat, -yFlat, t), -1, 0, 0.01]);
    }
    // 4. Smooth rounded bottom rim (8 segments)
    for (let k = 1; k <= 8; k++) {
      const a = Math.PI + (k / 8) * Math.PI;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nr = ca * BAND_BEVEL, ny = sa * halfT;
      const nl = Math.hypot(nr, ny) || 1;
      prof.push([midR + ca * halfT, -yFlat + sa * BAND_BEVEL, nr / nl, ny / nl, 0.01]);
    }

    const pCount = prof.length;
    const positions = [], normals = [], uvs = [], indices = [];

    for (let j = 0; j < pCount; j++) {
      const [rad, py, nr, ny, uvV] = prof[j];
      for (let i = 0; i <= rSegs; i++) {
        const u = i / rSegs;
        // u=0.25 -> theta=0 (+Z Front center), u=0.75 -> theta=PI (-Z Back center)
        const theta = (u - 0.25) * Math.PI * 2;
        const sinT = Math.sin(theta), cosT = Math.cos(theta);
        positions.push(sinT * rad, py, cosT * rad);
        normals.push(sinT * nr, ny, cosT * nr);
        uvs.push(u, uvV);
      }
    }

    const row = rSegs + 1;
    for (let j = 0; j < pCount - 1; j++) {
      for (let i = 0; i < rSegs; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row + 1;
        const d = a + row;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  /* ---------------- True-Aspect 1:1 Debossed Wristband Texture + Bump Map ----------------
     Compensates mathematically for the cylinder circumference-to-height ratio so
     both the PROX emblem and PROXIMA SQUAD lettering render with ZERO stretching! */
  function createBandTextures(markImg, lineImg) {
    const W = 2048, H = 256;
    const colC = document.createElement("canvas");
    colC.width = W; colC.height = H;
    const colCtx = colC.getContext("2d");

    const bumpC = document.createElement("canvas");
    bumpC.width = W; bumpC.height = H;
    const bumpCtx = bumpC.getContext("2d");

    const colorTex = new THREE.CanvasTexture(colC);
    colorTex.encoding = THREE.sRGBEncoding;
    colorTex.anisotropy = 4;

    const bumpTex = new THREE.CanvasTexture(bumpC);
    bumpTex.anisotropy = 4;

    // Exact physical surface aspect of the flat outer strip (v in [0.05..0.95] -> 90% of canvas H)
    const physCirc = Math.PI * 2 * BAND_R_OUT;
    const physAspect = physCirc / BAND_FLAT_H;
    const canvasAspect = W / (H * 0.90);
    // Horizontal compression factor on canvas so physical wrap restores exact 1:1 proportions
    const stretchX = physAspect / canvasAspect;

    let currentMode = "black";

    function paint(mode) {
      currentMode = mode || currentMode;
      const isWhite = currentMode === "white";
      const bgHex = isWhite ? "#ECECE6" : "#1A1A1D";
      const subtleInk = isWhite ? "rgba(26,26,26,0.58)" : "rgba(236,236,232,0.45)";

      colCtx.fillStyle = bgHex;
      colCtx.fillRect(0, 0, W, H);

      // Raised smooth silicone = bright (232), debossed grooves = dark (38)
      bumpCtx.fillStyle = "#E8E8E8";
      bumpCtx.fillRect(0, 0, W, H);

      function stampDeboss(img, cx, cy, targetH) {
        if (!img) return;
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const dh = targetH;
        const dw = (dh * aspect) / stretchX;
        const x = cx - dw * 0.5;
        const y = cy - dh * 0.5;
        colCtx.drawImage(img, x, y, dw, dh);

        const tmp = document.createElement("canvas");
        tmp.width = Math.max(4, Math.round(dw * 2));
        tmp.height = Math.max(4, Math.round(dh * 2));
        const tctx = tmp.getContext("2d");
        tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
        tctx.globalCompositeOperation = "source-in";
        tctx.fillStyle = "#222222";
        tctx.fillRect(0, 0, tmp.width, tmp.height);

        bumpCtx.save();
        bumpCtx.filter = "blur(1.2px)";
        bumpCtx.drawImage(tmp, x, y, dw, dh);
        bumpCtx.restore();
      }

      // 1. FRONT (u = 0.25 -> x = 512): Official #FD4449 PROX Mark at exact 1:1 proportions!
      stampDeboss(markImg, W * 0.25, H * 0.5, 168);

      // 2. BACK (u = 0.75 -> x = 1536): Official #FD4449 PROXIMA SQUAD 1-line lettering at exact 1:1 proportions!
      stampDeboss(lineImg, W * 0.75, H * 0.5, 72);

      // 3. SIDE ACCENTS (u = 0.5 and u = 0 / 1): crisp true-aspect micro-deboss
      const drawSideDetail = (cx) => {
        [
          { ctx: colCtx, fill: subtleInk },
          { ctx: bumpCtx, fill: "#626262" }
        ].forEach(({ ctx, fill }) => {
          ctx.save();
          ctx.translate(cx, H * 0.5);
          ctx.scale(1 / stretchX, 1);
          ctx.fillStyle = fill;
          ctx.font = '600 28px "JetBrains Mono", monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("+   EST. 2022   +", 0, 0);
          ctx.restore();
        });
      };
      drawSideDetail(W * 0.5);
      drawSideDetail(0);
      drawSideDetail(W);

      colorTex.needsUpdate = true;
      bumpTex.needsUpdate = true;
    }

    paint("black");
    return {
      colorTex,
      bumpTex,
      setMode(mode) { paint(mode); },
      setImages(m, l) { markImg = m || markImg; lineImg = l || lineImg; paint(currentMode); }
    };
  }

  /* ===================================================================
     07C — INITIALIZE 3D WEBGL MERCH STUDIO
     =================================================================== */
  PX.initMerch = function () {
    const cfg = PX.cfg.merch;
    const section = PX.$("#merch");
    const stage = PX.$("#merchStage");
    const canvas = PX.$("#merchGL");
    if (!cfg || !section || !stage || !canvas || !window.THREE) return;

    const items = cfg.items || [];
    if (!items.length) return;

    const tagEl = PX.$("#merchTag");
    const statusEl = PX.$("#merchStatus");
    const titleEl = PX.$("#merchTitle");
    const descEl = PX.$("#merchDesc");
    const viewLabel = PX.$("#merchViewLabel");
    const swatchEl = PX.$("#merchSwatch");
    const sizeHud = PX.$("#merchSizeHud");
    const fitNote = PX.$("#merchFitNote");
    const sizeLabelEl = PX.$("#merchSizeLabel");
    const itemBtnsWrap = PX.$("#merchItems");
    const colorWrap = PX.$("#merchColorWrap");
    const colorBtnsWrap = PX.$("#merchColors");
    const viewBtns = PX.$$("#merchViews button");
    const sizesEl = PX.$("#merchSizes");
    const specLabels = [PX.$("#msLbl1"), PX.$("#msLbl2"), PX.$("#msLbl3")];
    const specVals = [PX.$("#msVal1"), PX.$("#msVal2"), PX.$("#msVal3")];
    const tagsEl = PX.$("#merchTags");
    const voteBtn = PX.$("#merchVoteBtn");
    const flipBtn = PX.$("#merchFlipBtn");
    const zoomInBtn = PX.$("#merchZoomIn");
    const zoomOutBtn = PX.$("#merchZoomOut");
    const resetBtn = PX.$("#merchReset");
    const hintEl = PX.$("#merchHint");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (statusEl) statusEl.textContent = cfg.status;

    /* ---------- Three.js Studio Setup ---------- */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(PX.dpr(2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.08, 4.9);

    const envMap = PX.gl && PX.gl.createStudioEnv ? PX.gl.createStudioEnv(renderer) : null;

    // Studio photography light rig
    scene.add(new THREE.HemisphereLight(0xFFFDF8, 0x1A1822, 0.92));

    const keyLight = new THREE.DirectionalLight(0xFFF9F4, 1.45);
    keyLight.position.set(3.6, 4.4, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xE2EAFF, 0.68);
    fillLight.position.set(-4.2, 1.5, 3.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xFFFFFF, 1.12);
    rimLight.position.set(-2.2, 4.0, -5.0);
    scene.add(rimLight);

    const accentRim = new THREE.PointLight(0xFD4449, 0.45, 12);
    accentRim.position.set(3.2, -1.5, -2.6);
    scene.add(accentRim);

    // Subtle soft pedestal shadow & crimson turntable ring
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 256; floorCanvas.height = 256;
    const fctx = floorCanvas.getContext("2d");
    const fg = fctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    fg.addColorStop(0, "rgba(0,0,0,0.52)");
    fg.addColorStop(0.55, "rgba(0,0,0,0.20)");
    fg.addColorStop(1, "rgba(0,0,0,0)");
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 256, 256);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 3.1),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(floorCanvas), transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI * 0.5;
    shadowPlane.position.y = -1.42;
    scene.add(shadowPlane);

    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.34, 1.36, 80),
      new THREE.MeshBasicMaterial({ color: 0xFD4449, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    baseRing.rotation.x = -Math.PI * 0.5;
    baseRing.position.y = -1.415;
    scene.add(baseRing);

    const pivot = new THREE.Group();
    scene.add(pivot);

    /* ---------- 01: Photorealistic Contoured 3D Volumetric T-Shirt ---------- */
    const shirtGroup = new THREE.Group();
    const texLoader = new THREE.TextureLoader();

    const frontTex = texLoader.load(cfg.decals.teeFront);
    frontTex.encoding = THREE.sRGBEncoding;
    frontTex.anisotropy = 4;

    const backTex = texLoader.load(cfg.decals.teeBack);
    backTex.encoding = THREE.sRGBEncoding;
    backTex.anisotropy = 4;

    const teeFrontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      transparent: true,
      alphaTest: 0.32,
      roughness: 0.82,
      metalness: 0.02,
      envMap,
      envMapIntensity: 0.28,
      side: THREE.FrontSide
    });
    const teeBackMat = new THREE.MeshStandardMaterial({
      map: backTex,
      transparent: true,
      alphaTest: 0.32,
      roughness: 0.82,
      metalness: 0.02,
      envMap,
      envMapIntensity: 0.28,
      side: THREE.FrontSide
    });
    const teeCoreMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      color: new THREE.Color("#141417").convertSRGBToLinear(),
      transparent: true,
      alphaTest: 0.45,
      roughness: 0.94,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    // Gently contoured front + back photorealistic garment shells + solid dark cotton core layers
    const W_TEE = 2.68, H_TEE = 2.68;
    shirtGroup.add(new THREE.Mesh(buildContouredClothGeo(W_TEE, H_TEE, 28, 0.12, 0.048, false), teeFrontMat));
    shirtGroup.add(new THREE.Mesh(buildContouredClothGeo(W_TEE, H_TEE, 28, 0.12, 0.048, true),  teeBackMat));
    // Solid inner depth slices eliminate paper-thin edge look when orbiting through 90°!
    const coreZ = [-0.036, -0.024, -0.012, 0, 0.012, 0.024, 0.036];
    coreZ.forEach((z) => {
      const slice = new THREE.Mesh(buildContouredClothGeo(W_TEE, H_TEE, 14, 0.085, z, false), teeCoreMat);
      shirtGroup.add(slice);
    });
    pivot.add(shirtGroup);

    /* ---------- 02: Seamless 3D Debossed Silicone Wristband ---------- */
    const bandTexCtrl = createBandTextures(null, null);
    const bandGeo = buildSeamlessWristbandGeo();
    const bandMat = new THREE.MeshPhysicalMaterial({
      map: bandTexCtrl.colorTex,
      bumpMap: bandTexCtrl.bumpTex,
      bumpScale: 0.034,
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.26,
      clearcoatRoughness: 0.36,
      envMap,
      envMapIntensity: 0.52
    });
    const bandGroup = new THREE.Group();
    bandGroup.add(new THREE.Mesh(bandGeo, bandMat));
    bandGroup.rotation.x = 0.24;
    bandGroup.visible = false;
    pivot.add(bandGroup);

    // Load exact official transparent decals for the 3D wristband
    loadImg(cfg.decals.mark, (img) => bandTexCtrl.setImages(img, null));
    loadImg(cfg.decals.band1Line, (img) => bandTexCtrl.setImages(null, img));

    /* ---------- Interactive State & 360° Free Orbit Controls ---------- */
    let activeItem = items[0];
    let activeColor = null;
    let activeSize = null;

    let yaw = 0.24, pitch = 0.06;
    let targetYaw = 0.24, targetPitch = 0.06;
    let velYaw = 0, velPitch = 0;
    let dragging = false, hasTarget = true;
    let lastX = 0, lastY = 0, lastInteract = -10;
    let camDist = 4.75, targetCamDist = 4.75;
    let curScale = 1.0, targetScale = 1.0;
    let switchPop = 1.0;

    function setCameraAngle(newYaw, newPitch, viewKey, silent) {
      let diff = ((newYaw - yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      targetYaw = yaw + diff;
      targetPitch = clamp(newPitch, -0.72, 0.82);
      hasTarget = true;
      velYaw = 0; velPitch = 0;
      lastInteract = PX.state.time;
      viewBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.view === viewKey));
      if (!silent) PX.audio.blip(viewKey === "back" ? 960 : viewKey === "angle" ? 860 : 760, 0.05, 0.032);
    }

    function updateSwatchHud() {
      if (!swatchEl) return;
      const hex = activeColor ? activeColor.hex : "#1A1A1A";
      const chip = swatchEl.querySelector("i");
      const label = swatchEl.querySelector("b");
      if (chip) chip.style.background = hex;
      if (label) label.textContent = hex.toUpperCase();
    }

    function updateVoteButtonText() {
      if (!voteBtn || !activeItem) return;
      const sp = voteBtn.querySelector("span");
      if (!sp) return;
      if (activeItem.id === "band" && activeColor) {
        sp.textContent = `Vote ${activeColor.short} Band (${activeSize ? activeSize.id : "M/L"}) in Discord`;
      } else {
        sp.textContent = `Vote Tee Size ${activeSize ? activeSize.id : "M"} in Discord`;
      }
    }

    function selectColor(col, silent) {
      if (!col) return;
      activeColor = col;
      if (colorBtnsWrap) {
        PX.$$("button", colorBtnsWrap).forEach((b) => b.classList.toggle("is-active", b.dataset.color === col.id));
      }
      if (activeItem.id === "band") {
        bandTexCtrl.setMode(col.id);
        bandMat.roughness = col.id === "white" ? 0.56 : 0.46;
        bandMat.clearcoat = col.id === "white" ? 0.18 : 0.28;
      }
      updateSwatchHud();
      updateVoteButtonText();
      if (!silent) {
        switchPop = 0.92;
        PX.audio.blip(col.id === "white" ? 1040 : 680, 0.05, 0.035);
      }
    }

    function selectSize(sz, silent) {
      if (!sz) return;
      activeSize = sz;
      if (sizesEl) {
        PX.$$("button", sizesEl).forEach((b) => b.classList.toggle("is-active", b.dataset.size === sz.id));
      }
      targetScale = sz.scale || 1.0;
      if (sizeHud) sizeHud.textContent = `SIZE // ${sz.id} · ${activeItem.sizeHudTag || "SL UNISEX"}`;
      if (fitNote) fitNote.textContent = sz.fit || "";
      const vals = sz.specs || [];
      specVals.forEach((el, idx) => {
        if (!el || vals[idx] == null) return;
        if (silent) el.textContent = vals[idx];
        else PX.scramble(el, vals[idx], { duration: 420 + idx * 45 });
      });
      updateVoteButtonText();
      if (!silent) {
        switchPop = 0.94;
        PX.audio.blip(740 + (activeItem.sizes.indexOf(sz) * 65), 0.048, 0.032);
      }
    }

    function selectItem(itemId, silent) {
      const next = items.find((it) => it.id === itemId) || items[0];
      activeItem = next;
      const isBand = activeItem.id === "band";

      if (itemBtnsWrap) {
        PX.$$("button", itemBtnsWrap).forEach((b) => b.classList.toggle("is-active", b.dataset.item === activeItem.id));
      }

      shirtGroup.visible = !isBand;
      bandGroup.visible = isBand;
      shadowPlane.position.y = isBand ? -0.92 : -1.42;
      baseRing.position.y = isBand ? -0.915 : -1.415;
      targetCamDist = isBand ? 4.30 : 4.75;
      if (silent) camDist = targetCamDist;
      switchPop = silent ? 1.0 : 0.72;

      if (titleEl) {
        if (silent) titleEl.textContent = activeItem.title;
        else PX.scramble(titleEl, activeItem.title, { duration: 460 });
      }
      if (descEl) descEl.textContent = activeItem.desc;
      if (hintEl) hintEl.textContent = activeItem.hint;
      if (viewLabel) {
        const lbl = `[ 3D // ${activeItem.title.toUpperCase()} ]`;
        if (silent) viewLabel.textContent = lbl;
        else PX.scramble(viewLabel, lbl, { duration: 420 });
      }
      if (sizeLabelEl) sizeLabelEl.textContent = activeItem.sizeLabel || "Select size (Sri Lanka)";
      if (tagsEl) tagsEl.innerHTML = (activeItem.tags || []).map((t) => `<span>${t}</span>`).join("");

      (activeItem.specLabels || ["CHEST", "LENGTH", "SHOULDER"]).forEach((lbl, i) => {
        if (specLabels[i]) specLabels[i].textContent = lbl;
      });

      if (colorWrap && colorBtnsWrap) {
        if (activeItem.colors && activeItem.colors.length) {
          colorWrap.hidden = false;
          colorBtnsWrap.innerHTML = activeItem.colors.map((c) => `
            <button type="button" class="merch__color-btn mono" data-color="${c.id}">
              <i style="background:${c.hex}"></i>
              <span>${c.name}</span>
              <small>${c.hex}</small>
            </button>
          `).join("");
          PX.$$("button", colorBtnsWrap).forEach((b) => {
            b.addEventListener("click", () => {
              const found = activeItem.colors.find((c) => c.id === b.dataset.color);
              if (found) selectColor(found, false);
            });
          });
          const defCol = activeItem.colors.find((c) => c.id === activeItem.defaultColor) || activeItem.colors[0];
          selectColor(defCol, true);
        } else {
          colorWrap.hidden = true;
          activeColor = null;
          updateSwatchHud();
        }
      }

      if (sizesEl && Array.isArray(activeItem.sizes)) {
        sizesEl.classList.toggle("is-three", activeItem.sizes.length === 3);
        sizesEl.innerHTML = activeItem.sizes.map((sz) => `
          <button type="button" data-size="${sz.id}"><span>${sz.id}</span><i></i></button>
        `).join("");
        PX.$$("button", sizesEl).forEach((b) => {
          b.addEventListener("click", () => {
            const found = activeItem.sizes.find((s) => s.id === b.dataset.size);
            if (found) selectSize(found, false);
          });
        });
        const defSz = activeItem.sizes.find((s) => s.id === activeItem.defaultSize) || activeItem.sizes[0];
        selectSize(defSz, silent);
      }

      setCameraAngle(isBand ? 0.30 : 0.24, isBand ? 0.26 : 0.06, "angle", true);
      if (!silent) PX.audio.blip(isBand ? 980 : 780, 0.06, 0.038);
    }

    if (itemBtnsWrap) {
      itemBtnsWrap.innerHTML = items.map((it, idx) => `
        <button type="button" data-item="${it.id}">
          <small>0${idx + 1}</small>
          <span>${it.shortTitle}</span>
        </button>
      `).join("");
      PX.$$("button", itemBtnsWrap).forEach((b) => {
        b.addEventListener("click", () => {
          if (b.dataset.item !== activeItem.id) selectItem(b.dataset.item, false);
        });
      });
    }

    viewBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const v = b.dataset.view;
        const isBand = activeItem.id === "band";
        if (v === "front") setCameraAngle(0, isBand ? 0.16 : 0.02, "front", false);
        else if (v === "back") setCameraAngle(Math.PI, isBand ? 0.16 : 0.02, "back", false);
        else setCameraAngle(isBand ? 0.38 : 0.30, isBand ? 0.28 : 0.08, "angle", false);
      });
    });

    if (flipBtn) {
      flipBtn.addEventListener("click", () => {
        const norm = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const goingBack = norm < Math.PI * 0.5 || norm > Math.PI * 1.5;
        const isBand = activeItem.id === "band";
        setCameraAngle(goingBack ? Math.PI : 0, isBand ? 0.16 : 0.02, goingBack ? "back" : "front", false);
      });
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist - 0.52, 2.75, 6.2);
        PX.audio.blip(920, 0.035, 0.025);
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist + 0.52, 2.75, 6.2);
        PX.audio.blip(680, 0.035, 0.025);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isBand = activeItem.id === "band";
        targetCamDist = isBand ? 4.30 : 4.75;
        setCameraAngle(isBand ? 0.30 : 0.24, isBand ? 0.26 : 0.06, "angle", false);
      });
    }

    if (voteBtn) {
      let resetTimer = null;
      voteBtn.addEventListener("click", () => {
        const szId = activeSize ? activeSize.id : "M";
        const msg = activeItem.id === "band" && activeColor
          ? `🖤 Proxima Band 01 Concept — Color: ${activeColor.name} · Size: ${szId}`
          : `👕 Proxima Tee 01 Concept — Interested in Size: ${szId}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).catch(() => {});
        }
        const sp = voteBtn.querySelector("span");
        if (sp) sp.textContent = "Copied Vote · Opening Discord";
        PX.audio.blip(1260, 0.07, 0.04);
        window.open(PX.cfg.links.discord, "_blank", "noopener");
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(updateVoteButtonText, 2800);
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
      pitch = clamp(pitch + velPitch, -0.75, 0.85);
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

    selectItem(items[0].id, true);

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
          pitch = clamp(pitch + velPitch, -0.75, 0.85);
          velYaw *= Math.pow(0.05, dt);
          velPitch *= Math.pow(0.05, dt);
          if (!PX.reduced && time - lastInteract > 2.4) {
            yaw += dt * 0.22;
          }
        }
      }

      camDist = damp(camDist, targetCamDist, 7, dt);
      curScale = damp(curScale, targetScale, 8, dt);
      switchPop = damp(switchPop, 1.0, 9, dt);

      camera.position.z = camDist;
      camera.position.y = 0.05;
      camera.lookAt(0, 0, 0);

      pivot.rotation.y = yaw;
      pivot.rotation.x = pitch;
      pivot.position.y = Math.sin(time * 1.45) * 0.03;
      pivot.scale.setScalar(curScale * switchPop);
      baseRing.rotation.z = time * 0.12;

      renderer.render(scene, camera);
    }, (vis) => {
      if (vis) resize();
    });
  };
})();
