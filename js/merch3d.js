/* =====================================================================
   PROXIMA SQUAD — Section 07C: Real 3D Cloth-Simulated T-Shirt Studio
   VirtualThreads-grade Three.js WebGL garment studio:
   - Sculpted 10,513-vertex 3D garment (tshirt-3d.glb) subtly tailored to
     a modern heavyweight boxy streetwear drape + baked ambient occlusion.
   - Real PBR cloth MeshPhysicalMaterial with tactile woven 280 GSM cotton
     jersey knit normal/roughness/melange maps + true velvet/cotton sheen.
   - GPU-accelerated living cloth vertex shader shared across the shirt,
     front PROX decal, back PROXIMA / SQUAD decal, AND shadow depth pass:
     subtle human breathing, invisible-model sway, natural sleeve swing,
     hem breeze ripples, and real interactive drag-velocity cloth lag!
   - Soft architectural sunlit studio cyclorama with window-gobo shadows
     & real PCFSoftShadowMap cast shadow (plus 1-click Dark Studio toggle).
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp } = PX.m;

  /* ---------------- Procedural 280 GSM Woven Cotton Knit Maps ---------------- */
  function createHeavyCottonMaps() {
    const S = 512;
    const albC = document.createElement("canvas");
    albC.width = S; albC.height = S;
    const albCtx = albC.getContext("2d");
    const albImg = albCtx.createImageData(S, S);

    const nrmC = document.createElement("canvas");
    nrmC.width = S; nrmC.height = S;
    const nrmCtx = nrmC.getContext("2d");
    const nrmImg = nrmCtx.createImageData(S, S);

    const rghC = document.createElement("canvas");
    rghC.width = S; rghC.height = S;
    const rghCtx = rghC.getContext("2d");
    const rghImg = rghCtx.createImageData(S, S);

    // Build deterministic micro-heightfield of vertical jersey knit wales + fine cotton slub
    const h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        // Jersey knit V-stitch ribs (fine vertical wales + subtle horizontal courses)
        const wale = Math.sin(x * Math.PI * 0.5) * 0.42;
        const course = Math.sin((y + (x % 4) * 0.45) * Math.PI * 0.5) * 0.34;
        const slub = Math.sin(y * 0.14 + Math.sin(x * 0.08) * 2.1) * 0.16;
        // High-frequency organic fiber fuzz
        const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const fuzz = ((n - Math.floor(n)) - 0.5) * 0.38;
        h[y * S + x] = wale + course + slub + fuzz;
      }
    }

    const ad = albImg.data, nd = nrmImg.data, rd = rghImg.data;
    const strength = 2.6;
    for (let y = 0; y < S; y++) {
      const ym = (y - 1 + S) % S, yp = (y + 1) % S;
      for (let x = 0; x < S; x++) {
        const xm = (x - 1 + S) % S, xp = (x + 1) % S;
        const idx = y * S + x;
        const p = idx * 4;

        // Subtle heavyweight charcoal cotton melange (exact #1A1A1A average with organic thread depth)
        const hv = h[idx];
        const shade = clamp(Math.round(28 + hv * 6.5), 16, 44);
        ad[p] = shade;
        ad[p + 1] = shade;
        ad[p + 2] = clamp(shade + 1, 16, 46);
        ad[p + 3] = 255;

        // Tangent-space normal from height gradient
        const dx = (h[y * S + xp] - h[y * S + xm]) * strength;
        const dy = (h[yp * S + x] - h[ym * S + x]) * strength;
        const dz = 1.0;
        const len = Math.hypot(dx, dy, dz) || 1;
        nd[p]     = clamp(Math.round(((-dx / len) * 0.5 + 0.5) * 255), 0, 255);
        nd[p + 1] = clamp(Math.round(((-dy / len) * 0.5 + 0.5) * 255), 0, 255);
        nd[p + 2] = clamp(Math.round((( dz / len) * 0.5 + 0.5) * 255), 0, 255);
        nd[p + 3] = 255;

        // Matte cotton roughness map (0.80..0.95)
        const rVal = clamp(Math.round(224 - hv * 16), 196, 248);
        rd[p] = rd[p + 1] = rd[p + 2] = rVal;
        rd[p + 3] = 255;
      }
    }

    albCtx.putImageData(albImg, 0, 0);
    nrmCtx.putImageData(nrmImg, 0, 0);
    rghCtx.putImageData(rghImg, 0, 0);

    const makeTiled = (canvas, isSRGB, rep) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rep, rep);
      t.anisotropy = 4;
      if (isSRGB) t.encoding = THREE.sRGBEncoding;
      return t;
    };

    return {
      albedoMap: makeTiled(albC, true, 14),
      normalMap: makeTiled(nrmC, false, 18),
      roughnessMap: makeTiled(rghC, false, 14)
    };
  }

  /* ---------------- Architectural Sunlit Gobo Studio Cyclorama ---------------- */
  function createStudioBackdropTexture(mode) {
    const W = 1024, H = 1024;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");

    const isLight = mode === "light";
    // Soft warm stone daylight studio (VirtualThreads editorial mood) vs Obsidian dark studio
    const bg = ctx.createRadialGradient(W * 0.44, H * 0.36, 40, W * 0.5, H * 0.5, W * 0.72);
    if (isLight) {
      bg.addColorStop(0, "#F4EFE6");
      bg.addColorStop(0.58, "#E3DDD2");
      bg.addColorStop(1, "#C6BEB2");
    } else {
      bg.addColorStop(0, "#23242D");
      bg.addColorStop(0.55, "#15161C");
      bg.addColorStop(1, "#0B0B0F");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft architectural window-slat & branch gobo shadows angled across the wall
    ctx.save();
    ctx.filter = "blur(26px)";
    ctx.translate(W * 0.5, H * 0.42);
    ctx.rotate(-0.46);
    ctx.fillStyle = isLight ? "rgba(92, 82, 70, 0.17)" : "rgba(0, 0, 0, 0.34)";
    for (let i = -3; i <= 3; i++) {
      ctx.fillRect(-W, i * 168 - 32, W * 2, 54);
    }
    // Cross window muntin bar
    ctx.fillRect(-34, -H, 68, H * 2);
    ctx.fillRect(280, -H, 48, H * 2);
    ctx.restore();

    // Subtle floor horizon fade at bottom of cyclorama
    const floorGrad = ctx.createLinearGradient(0, H * 0.76, 0, H);
    floorGrad.addColorStop(0, "rgba(0,0,0,0)");
    floorGrad.addColorStop(1, isLight ? "rgba(95,86,74,0.22)" : "rgba(0,0,0,0.48)");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, H * 0.76, W, H * 0.24);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /* ---------------- Subtle Boxy Streetwear Fit Refinement on GLB Mesh ---------------- */
  function tailorStreetwearSilhouette(geo) {
    const pos = geo.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Gently relax slim waist taper into a modern heavyweight boxy streetwear drape
      const waistT = clamp((0.08 - y) / 0.42);
      const boxyBoost = waistT * waistT * 0.085;
      x *= (1.0 + boxyBoost);
      z *= (1.0 + boxyBoost * 0.55);

      // Subtle fuller drop-shoulder & sleeve volume
      const sleeveT = clamp((Math.abs(x) - 0.14) / 0.14) * clamp((y + 0.10) / 0.30);
      x *= (1.0 + sleeveT * 0.045);

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  /* ---------------- GPU Living-Cloth Vertex Motion Shader ----------------
     Applied identically to the T-shirt, Front PROX decal, Back PROXIMA SQUAD
     decal, AND the shadow-casting depth material so cloth, prints, and real
     cast shadows breathe, sway, ripple, and lag behind drags in 100% sync! */
  const CLOTH_VERTEX_HELPERS = /* glsl */`
    uniform float uTime;
    uniform float uSpinVel;
    uniform float uMotion;

    vec3 applyClothMotion(vec3 p) {
      float m = uMotion;
      if (m <= 0.001) return p;

      // 0 at top collar (+0.25), 1 at bottom hem (-0.35)
      float down = clamp((0.25 - p.y) / 0.61, 0.0, 1.0);
      float hemW = down * down;
      float sleeveW = smoothstep(0.13, 0.27, abs(p.x)) * smoothstep(-0.15, 0.14, p.y);

      // 1. Calm human breathing chest expansion
      float breath = sin(uTime * 2.1) * 0.5 + 0.5;
      float chestMask = smoothstep(-0.18, 0.10, p.y) * smoothstep(0.24, 0.07, p.y) * smoothstep(0.22, 0.0, abs(p.x));
      p.z += (p.z >= 0.0 ? 1.0 : -1.0) * breath * 0.0058 * chestMask * m;

      // 2. Invisible-wearer subtle walking/standing posture sway & shoulder counter-twist
      float walkP = uTime * 1.65;
      float twist = sin(walkP - 0.55) * 0.068 * (down - 0.32) * m;
      float ct = cos(twist), st = sin(twist);
      float rx = p.x * ct - p.z * st;
      float rz = p.x * st + p.z * ct;
      p.x = rx + sin(walkP) * 0.0095 * down * m;
      p.z = rz;
      p.y += sin(walkP * 2.0) * 0.0042 * (1.0 - down * 0.35) * m;

      // 3. Organic travelling heavy-cotton breeze ripple down to the hem
      float ripple = sin(p.x * 16.0 - uTime * 2.6 + p.y * 8.5) * 0.0042 * hemW
                   + cos(p.x * 10.5 + uTime * 1.95 - p.y * 12.0) * 0.0030 * hemW;
      p.z += ripple * m;

      // 4. Natural sleeve swing with delayed phase
      float sSwing = sin(walkP - 1.15) * 0.0155 * sleeveW * m;
      p.z += (p.x >= 0.0 ? sSwing : -sSwing);
      p.y += abs(sSwing) * 0.32;

      // 5. Real interactive drag inertia: hem & sleeves trail physically behind spin velocity!
      float lag = clamp(-uSpinVel * 5.2, -0.34, 0.34) * (hemW * 0.85 + sleeveW * 0.65);
      float cl = cos(lag), sl = sin(lag);
      float lx = p.x * cl - p.z * sl;
      float lz = p.x * sl + p.z * cl;
      p.x = lx;
      p.z = lz;

      return p;
    }
  `;

  function injectClothShader(material, uniforms, cacheKey) {
    material.customProgramCacheKey = () => cacheKey;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uSpinVel = uniforms.uSpinVel;
      shader.uniforms.uMotion = uniforms.uMotion;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\n" + CLOTH_VERTEX_HELPERS)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = applyClothMotion(transformed);");
    };
    material.needsUpdate = true;
  }

  /* ===================================================================
     07C — INITIALIZE REAL CLOTH 3D T-SHIRT STUDIO
     =================================================================== */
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
    const themeBtn = PX.$("#merchThemeToggle");
    const hintEl = PX.$("#merchHint");
    const viewBtns = PX.$$("#merchViews button");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (statusEl) statusEl.textContent = cfg.status;
    if (titleEl) titleEl.textContent = cfg.title;
    if (descEl) descEl.textContent = cfg.desc;
    if (hintEl) hintEl.textContent = cfg.hint;
    if (tagsEl) tagsEl.innerHTML = (cfg.tags || []).map((t) => `<span>${t}</span>`).join("");

    /* ---------- Three.js Renderer with Real Soft Cast Shadows ---------- */
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(PX.dpr(2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 40);
    camera.position.set(0, 0.04, 4.45);

    const envMap = PX.gl && PX.gl.createStudioEnv ? PX.gl.createStudioEnv(renderer) : null;

    /* ---------- Sunlit Editorial Cyclorama Wall (Receives Real Cast Shadow!) ---------- */
    const texLightWall = createStudioBackdropTexture("light");
    const texDarkWall  = createStudioBackdropTexture("dark");
    let studioMode = "light"; // Default: VirtualThreads warm sunlit studio so #1A1A1A cotton pops dramatically!
    stage.classList.add("is-light-studio");

    const wallMat = new THREE.MeshStandardMaterial({
      map: texLightWall,
      roughness: 0.96,
      metalness: 0.0
    });
    const wallPlane = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 9.5), wallMat);
    wallPlane.position.set(0, 0, -1.65);
    wallPlane.receiveShadow = true;
    scene.add(wallPlane);

    /* ---------- Calibrated Editorial Studio Light Rig ---------- */
    const hemi = new THREE.HemisphereLight(0xFFFDF8, 0x3A3530, 0.62);
    scene.add(hemi);

    // Warm angled key sunbeam (casts real soft shadow of the breathing T-shirt onto the studio wall!)
    const keyLight = new THREE.DirectionalLight(0xFFF9F0, 1.42);
    keyLight.position.set(-2.6, 3.2, 4.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 12.0;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 4.5;
    scene.add(keyLight);

    // Cool subtle side fill to sculpt cotton fold crevices cleanly
    const fillLight = new THREE.DirectionalLight(0xDCE6FF, 0.42);
    fillLight.position.set(3.8, 0.9, 3.2);
    scene.add(fillLight);

    // Crisp studio edge rim light
    const rimLight = new THREE.DirectionalLight(0xFFFFFF, 0.85);
    rimLight.position.set(2.4, 3.4, -3.6);
    scene.add(rimLight);

    function applyStudioMode(mode, silent) {
      studioMode = mode === "dark" ? "dark" : "light";
      const isLight = studioMode === "light";
      stage.classList.toggle("is-light-studio", isLight);
      wallMat.map = isLight ? texLightWall : texDarkWall;
      wallMat.needsUpdate = true;
      hemi.intensity = isLight ? 0.62 : 0.72;
      keyLight.intensity = isLight ? 1.42 : 1.55;
      fillLight.intensity = isLight ? 0.42 : 0.56;
      rimLight.intensity = isLight ? 0.85 : 1.15;
      if (themeBtn) {
        themeBtn.textContent = isLight ? "☾" : "☀";
        themeBtn.title = isLight ? "Switch to dark obsidian studio" : "Switch to sunlit daylight studio";
      }
      if (!silent) PX.audio.blip(isLight ? 980 : 640, 0.045, 0.03);
    }

    if (themeBtn) {
      themeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        applyStudioMode(studioMode === "light" ? "dark" : "light", false);
      });
    }
    applyStudioMode("light", true);

    /* ---------- Shared GPU Cloth-Simulation Uniforms ---------- */
    const clothUniforms = {
      uTime:    { value: 0 },
      uSpinVel: { value: 0 },
      uMotion:  { value: PX.reduced ? 0 : 1 }
    };

    const pivot = new THREE.Group();
    scene.add(pivot);
    const modelWrap = new THREE.Group();
    pivot.add(modelWrap);

    /* ---------- Real 280 GSM Cotton Knit Textures & Decals ---------- */
    const cotton = createHeavyCottonMaps();
    const texLoader = new THREE.TextureLoader();

    const frontTex = texLoader.load(cfg.frontDecal);
    frontTex.encoding = THREE.sRGBEncoding;
    frontTex.anisotropy = 4;

    const backTex = texLoader.load(cfg.backDecal);
    backTex.encoding = THREE.sRGBEncoding;
    backTex.anisotropy = 4;

    let modelReady = false;
    let appearPop = 0.88;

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

            // Tailor to relaxed heavyweight streetwear proportions BEFORE projecting decals
            tailorStreetwearSilhouette(obj.geometry);

            const origMat = obj.material;
            // Upgrade to true PBR Cloth MeshPhysicalMaterial with velvet/cotton sheen + 280 GSM weave
            const clothMat = new THREE.MeshPhysicalMaterial({
              color: new THREE.Color("#FFFFFF"),
              map: cotton.albedoMap,
              normalMap: cotton.normalMap,
              normalScale: new THREE.Vector2(0.85, 0.85),
              roughnessMap: cotton.roughnessMap,
              roughness: 0.92,
              metalness: 0.0,
              sheen: 0.92,
              sheenRoughness: 0.62,
              sheenColor: new THREE.Color("#7B7B86").convertSRGBToLinear(),
              aoMap: origMat && origMat.aoMap ? origMat.aoMap : null,
              aoMapIntensity: 1.05,
              envMap,
              envMapIntensity: 0.24,
              side: THREE.DoubleSide
            });
            injectClothShader(clothMat, clothUniforms, "proxima-cloth-tee-v1");
            obj.material = clothMat;
            obj.castShadow = true;
            obj.receiveShadow = true;

            // Matching animated shadow depth pass so cast shadow breathes & sways in sync!
            const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
            injectClothShader(depthMat, clothUniforms, "proxima-cloth-depth-v1");
            obj.customDepthMaterial = depthMat;
          });

          if (shirtMesh) {
            root.updateMatrixWorld(true);

            if (THREE.DecalGeometry) {
              // Match woven cotton thread scale 1:1 inside the smaller decal UV box
              const decalNormal = cotton.normalMap.clone();
              decalNormal.repeat.set(3.2, 3.2);
              decalNormal.needsUpdate = true;

              // Screen-print ink material: exact #FD4449 hue (neutral scalar prevents highlight washout)
              // with matching woven cotton texture showing right through the ink!
              const makePrintMat = (mapTex, key) => {
                const m = new THREE.MeshPhysicalMaterial({
                  color: new THREE.Color("#D8D8D8").convertSRGBToLinear(),
                  map: mapTex,
                  normalMap: decalNormal,
                  normalScale: new THREE.Vector2(0.42, 0.42),
                  transparent: true,
                  alphaTest: 0.05,
                  depthTest: true,
                  depthWrite: false,
                  polygonOffset: true,
                  polygonOffsetFactor: -4,
                  roughness: 0.80,
                  metalness: 0.0,
                  sheen: 0.25,
                  sheenRoughness: 0.78,
                  sheenColor: new THREE.Color("#FF8A8E").convertSRGBToLinear(),
                  envMap,
                  envMapIntensity: 0.14
                });
                injectClothShader(m, clothUniforms, key);
                return m;
              };

              // 1. Front Chest: Refined #FD4449 PROX mark
              const frontGeo = new THREE.DecalGeometry(
                shirtMesh,
                new THREE.Vector3(0, 0.062, 0.132),
                new THREE.Euler(0, 0, 0),
                new THREE.Vector3(0.106, 0.132, 0.12)
              );
              const frontDecal = new THREE.Mesh(frontGeo, makePrintMat(frontTex, "proxima-decal-front-v1"));
              frontDecal.renderOrder = 2;
              root.add(frontDecal);

              // 2. Back Upper Torso: Official 2-line red PROXIMA / SQUAD server font
              const backGeo = new THREE.DecalGeometry(
                shirtMesh,
                new THREE.Vector3(0, 0.076, -0.118),
                new THREE.Euler(0, Math.PI, 0),
                new THREE.Vector3(0.236, 0.086, 0.12)
              );
              const backDecal = new THREE.Mesh(backGeo, makePrintMat(backTex, "proxima-decal-back-v1"));
              backDecal.renderOrder = 2;
              root.add(backDecal);
            }

            const box = new THREE.Box3().setFromObject(shirtMesh);
            const center = box.getCenter(new THREE.Vector3());
            const size = box.getSize(new THREE.Vector3());
            const fitScale = 2.44 / Math.max(0.01, size.y);
            root.position.set(-center.x * fitScale, -center.y * fitScale, -center.z * fitScale);
            root.scale.setScalar(fitScale);
            modelWrap.add(root);
          }

          modelReady = true;
          appearPop = 0.90;
          if (loadingEl) loadingEl.classList.add("is-hidden");
        },
        undefined,
        () => {
          if (loadingEl) loadingEl.textContent = "3D MODEL LOAD FAILED";
        }
      );
    }

    /* ---------- 360° Free Orbit Controls, Live Angle HUD & Sri Lanka Sizes ---------- */
    let activeSize = (cfg.sizes || []).find((s) => s.id === cfg.defaultSize) || (cfg.sizes && cfg.sizes[0]);

    let yaw = 0.32, pitch = 0.05;
    let targetYaw = 0.32, targetPitch = 0.05;
    let velYaw = 0, velPitch = 0;
    let smoothSpinVel = 0;
    let dragging = false, hasTarget = true;
    let lastX = 0, lastY = 0, lastInteract = -10;
    let camDist = 4.42, targetCamDist = 4.42;
    let curScale = 1.0, targetScale = activeSize ? activeSize.scale : 1.0;
    let lastHudView = "";

    function syncLiveViewHud(currentYaw) {
      const norm = ((currentYaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const deg = (norm * 180) / Math.PI;
      let key = "angle", label = "[ 3D // 3/4 STUDIO ]";
      if (deg <= 26 || deg >= 334) {
        key = "front"; label = "[ 3D // FRONT VIEW ]";
      } else if (deg >= 152 && deg <= 208) {
        key = "back"; label = "[ 3D // BACK VIEW ]";
      } else if ((deg >= 68 && deg <= 112) || (deg >= 248 && deg <= 292)) {
        key = "angle"; label = "[ 3D // SIDE PROFILE ]";
      }
      if (label !== lastHudView) {
        lastHudView = label;
        if (viewLabel) viewLabel.textContent = label;
        viewBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.view === key));
      }
    }

    function setCameraAngle(newYaw, newPitch, viewKey, silent) {
      let diff = ((newYaw - yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      targetYaw = yaw + diff;
      targetPitch = clamp(newPitch, -0.72, 0.80);
      hasTarget = true;
      velYaw = 0; velPitch = 0;
      lastInteract = PX.state.time;
      viewBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.view === viewKey));
      if (!silent) PX.audio.blip(viewKey === "back" ? 960 : viewKey === "angle" ? 860 : 760, 0.05, 0.032);
    }

    viewBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const v = b.dataset.view;
        if (v === "front") setCameraAngle(0, 0.02, "front", false);
        else if (v === "back") setCameraAngle(Math.PI, 0.02, "back", false);
        else setCameraAngle(0.36, 0.06, "angle", false);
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
        targetCamDist = clamp(targetCamDist - 0.48, 2.55, 5.8);
        PX.audio.blip(920, 0.035, 0.025);
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist + 0.48, 2.55, 5.8);
        PX.audio.blip(680, 0.035, 0.025);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = 4.42;
        setCameraAngle(0.32, 0.05, "angle", false);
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
      pitch = clamp(pitch + velPitch, -0.72, 0.80);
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
    setCameraAngle(0.32, 0.05, "angle", true);

    PX.addTicker(section, (time, dt) => {
      const prevYaw = yaw;
      if (!dragging) {
        if (hasTarget) {
          yaw = damp(yaw, targetYaw, 6.2, dt);
          pitch = damp(pitch, targetPitch, 6.2, dt);
          if (Math.abs(yaw - targetYaw) < 0.002 && Math.abs(pitch - targetPitch) < 0.002) {
            hasTarget = false;
            lastInteract = time - 1.2;
          }
        } else {
          yaw += velYaw;
          pitch = clamp(pitch + velPitch, -0.72, 0.80);
          velYaw *= Math.pow(0.05, dt);
          velPitch *= Math.pow(0.05, dt);
          // Smooth gentle showcase drift when idle
          if (!PX.reduced && time - lastInteract > 2.4) {
            yaw += dt * 0.19;
          }
        }
      }

      // Feed real instantaneous spin velocity into the GPU cloth inertia lag!
      const instSpin = (yaw - prevYaw) / Math.max(0.008, dt);
      smoothSpinVel = damp(smoothSpinVel, instSpin * 0.12, 8.5, dt);
      clothUniforms.uTime.value = time;
      clothUniforms.uSpinVel.value = smoothSpinVel;

      camDist = damp(camDist, targetCamDist, 7, dt);
      curScale = damp(curScale, targetScale, 8, dt);
      if (modelReady) appearPop = damp(appearPop, 1.0, 8, dt);

      camera.position.z = camDist;
      camera.position.y = 0.04;
      camera.lookAt(0, 0, 0);

      // Subtle natural human posture lean & counter-roll combined with user orbit
      const idleRoll = PX.reduced ? 0 : Math.sin(time * 1.65) * 0.032;
      const idleTilt = PX.reduced ? 0 : Math.cos(time * 1.15) * 0.018;
      pivot.rotation.y = yaw;
      pivot.rotation.x = pitch + idleTilt;
      pivot.rotation.z = idleRoll;
      pivot.position.y = PX.reduced ? 0 : Math.sin(time * 1.65 * 2.0) * 0.018;
      pivot.scale.setScalar(curScale * appearPop);

      syncLiveViewHud(yaw);
      renderer.render(scene, camera);
    }, (vis) => {
      if (vis) resize();
    });
  };
})();
