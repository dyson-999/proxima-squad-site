/* =====================================================================
   PROXIMA SQUAD — Section 01: Pinned 2-Stage Intro WebGL
   Stage 1 (0–35%): Full-viewport GLSL motion showcase reel cycling
                    procedural editorial posters with zoom drift, film
                    grain, and RGB chromatic aberration trails.
   Stage 2 (35–100%): Custom-sculpted 3D beveled emblem in exact official
                    #FD4449 (.convertSRGBToLinear() + ACESFilmic-tuned
                    studio lighting) + 3 curved cylindrical rows of dark
                    inward-facing cards (THREE.FrontSide, cleanly behind).
   Also exports PX.gl helpers shared by Helix and Footer 3D emblem.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, lerp, range, smooth, damp } = PX.m;
  const C = PX.C;
  const gl = (PX.gl = {});

  /* ---------------- Shared: deduplicated 3D official emblem geometry ----------------
     Builds the 3 interlocking contours from PROXIMA_BRAND.mark.contours,
     sampling rounded corners and strictly removing any duplicate or
     near-zero-length consecutive edges so ExtrudeGeometry never emits
     NaN bevel normal warnings. */
  gl.buildEmblemGroup = function (material, opts = {}) {
    const mark = window.PROXIMA_BRAND.mark;
    const scale = (opts.height || 3.4) / mark.h;
    const cx = mark.w * 0.5, cy = mark.h * 0.5;
    const depth = opts.depth != null ? opts.depth : 0.44;
    const bevelSize = opts.bevelSize != null ? opts.bevelSize : 0.055;
    const bevelThickness = opts.bevelThickness != null ? opts.bevelThickness : 0.06;
    const segs = opts.curveSegments || 14;
    const group = new THREE.Group();

    function sampleContour(contour) {
      const raw = [];
      const n = contour.length;
      for (let i = 0; i < n; i++) {
        const [x, y, r] = contour[i];
        if (!r || r <= 0.001) {
          raw.push([x, y]);
          continue;
        }
        const [px, py] = contour[(i - 1 + n) % n];
        const [nx, ny] = contour[(i + 1) % n];
        let ax = px - x, ay = py - y;
        let bx = nx - x, by = ny - y;
        const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
        if (la < 1e-4 || lb < 1e-4) { raw.push([x, y]); continue; }
        ax /= la; ay /= la; bx /= lb; by /= lb;
        const t1x = x + ax * r, t1y = y + ay * r;
        const t2x = x + bx * r, t2y = y + by * r;
        const ccx = x + (ax + bx) * r, ccy = y + (ay + by) * r;
        let s = Math.atan2(t1y - ccy, t1x - ccx);
        let e = Math.atan2(t2y - ccy, t2x - ccx);
        let d = e - s;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        for (let k = 0; k <= segs; k++) {
          const ang = s + (d * k) / segs;
          raw.push([ccx + r * Math.cos(ang), ccy + r * Math.sin(ang)]);
        }
      }

      // Transform to centered Y-up world coordinates & strictly deduplicate
      const pts = [];
      const eps = 1e-3;
      for (let i = 0; i < raw.length; i++) {
        const wx = (raw[i][0] - cx) * scale;
        const wy = -(raw[i][1] - cy) * scale;
        if (pts.length) {
          const prev = pts[pts.length - 1];
          if (Math.hypot(wx - prev.x, wy - prev.y) < eps) continue;
        }
        pts.push(new THREE.Vector2(wx, wy));
      }
      // Remove closing duplicate if last point coincides with first
      while (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < eps) {
        pts.pop();
      }
      // Remove collinear near-degenerate vertices if any
      const clean = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[(i - 1 + pts.length) % pts.length];
        const b = pts[i];
        const c = pts[(i + 1) % pts.length];
        if (a.distanceTo(b) < eps || b.distanceTo(c) < eps) continue;
        clean.push(b);
      }
      // Ensure counter-clockwise winding for consistent outward bevel normals
      if (THREE.ShapeUtils.isClockWise(clean)) clean.reverse();
      return clean;
    }

    // Extrude all 3 ribbons; front ribbon (index 0) sits subtly proud (+0.055 Z)
    // to emphasize the architectural interlocking weave in 3D space.
    mark.contours.forEach((contour, idx) => {
      const pts = sampleContour(contour);
      const shape = new THREE.Shape();
      shape.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, pts[i].y);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness,
        bevelSize,
        bevelOffset: 0,
        bevelSegments: 4,
        curveSegments: 8
      });
      geo.translate(0, 0, -depth * 0.5);
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, material);
      mesh.position.z = idx === 0 ? 0.055 : -0.02;
      group.add(mesh);
    });

    return group;
  };

  /* ---------------- Shared: calibrated glossy brand material ----------------
     Uses .convertSRGBToLinear() with controlled clearcoat & studio env
     so ACESFilmicToneMapping preserves exact saturated #FD4449 red
     without turning pink or silver. */
  gl.createBrandMaterial = function (envMap) {
    const brandLinear = new THREE.Color(C.accent).convertSRGBToLinear();
    const sheenLinear = new THREE.Color("#5A090D").convertSRGBToLinear();
    return new THREE.MeshPhysicalMaterial({
      color: brandLinear,
      emissive: sheenLinear,
      emissiveIntensity: 0.14,
      metalness: 0.06,
      roughness: 0.24,
      clearcoat: 0.92,
      clearcoatRoughness: 0.13,
      reflectivity: 0.55,
      envMap: envMap || null,
      envMapIntensity: 0.42
    });
  };

  /* ---------------- Shared: dark architectural studio PMREM environment ----------------
     Controlled softbox strips on obsidian dark room — gives crisp specular
     edge highlights on chamfered bevels without washing out red albedo. */
  gl.createStudioEnv = function (renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#0A0A0D").convertSRGBToLinear();

    const panels = [
      { pos: [6, 5, 6],   rot: [0, -0.7, 0],   size: [5, 7],   col: "#FFF2EE", mult: 2.2 },
      { pos: [-7, 2, 4],  rot: [0, 1.0, 0],    size: [3.5, 8], col: "#FFD8D8", mult: 1.4 },
      { pos: [0, 8, -4],  rot: [1.1, 0, 0],    size: [9, 3],   col: "#FFFFFF", mult: 1.9 },
      { pos: [0, -7, 3],  rot: [-1.2, 0, 0],   size: [8, 4],   col: "#3A0D10", mult: 1.0 },
      { pos: [4, -1, -7], rot: [0, Math.PI, 0],size: [6, 6],   col: "#FD4449", mult: 1.2 }
    ];
    panels.forEach((p) => {
      const col = new THREE.Color(p.col).convertSRGBToLinear().multiplyScalar(p.mult);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
      );
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      envScene.add(m);
    });

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  };

  gl.addStudioLights = function (scene) {
    const hemi = new THREE.HemisphereLight(
      new THREE.Color("#FFE8E8").convertSRGBToLinear(),
      new THREE.Color("#1E090B").convertSRGBToLinear(),
      0.34
    );
    scene.add(hemi);

    const key = new THREE.DirectionalLight(new THREE.Color("#FFF6F4").convertSRGBToLinear(), 1.15);
    key.position.set(4.5, 5.5, 6.5);
    scene.add(key);

    const rim = new THREE.DirectionalLight(new THREE.Color("#FFFFFF").convertSRGBToLinear(), 0.78);
    rim.position.set(-5.5, 2.8, -4.5);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(new THREE.Color("#FF686C").convertSRGBToLinear(), 0.42);
    fill.position.set(-4.0, -3.5, 4.0);
    scene.add(fill);
  };

  /* ---------------- Shared: curved cylindrical card geometry ----------------
     faceInward=true: sits on the -Z back wall, normal points +Z (inward toward origin).
     faceInward=false: sits on the +Z front wall, normal points +Z (outward toward viewer).
     UV u=0..1 maps left->right as seen from the front face (never mirrored). */
  gl.createCurvedCardGeometry = function (radius, arcAngle, height, segs = 18, faceInward = true) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let iy = 0; iy <= 1; iy++) {
      const v = iy; // 0 bottom, 1 top
      const y = (v - 0.5) * height;
      for (let ix = 0; ix <= segs; ix++) {
        const u = ix / segs;
        const a = (u - 0.5) * arcAngle;
        const sinA = Math.sin(a), cosA = Math.cos(a);
        const x = radius * sinA;
        const z = faceInward ? -radius * cosA : radius * cosA;
        const nx = faceInward ? -sinA : sinA;
        const nz = cosA;
        positions.push(x, y, z);
        normals.push(nx, 0, nz);
        uvs.push(u, v);
      }
    }

    const row = segs + 1;
    for (let ix = 0; ix < segs; ix++) {
      const bl = ix;
      const br = ix + 1;
      const tl = row + ix;
      const tr = row + ix + 1;
      indices.push(tl, bl, br, tl, br, tr);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  };

  /* ---------------- Section 01 Intro Initialization ---------------- */
  PX.initIntro = function () {
    const section = PX.$("#intro");
    const canvas = PX.$("#introGL");
    if (!section || !canvas || !window.THREE) return;

    const stage1El = PX.$("#introStage1");
    const stage2El = PX.$("#introStage2");
    const gridEl = PX.$(".intro__grid", section);
    const reelIndexEl = PX.$("#reelIndex");
    const rotEl = PX.$("#emblemRot");
    const tiltEl = PX.$("#emblemTilt");
    const barEl = PX.$("#emblemBar");
    const pctEl = PX.$("#emblemPct");

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
    renderer.setPixelRatio(PX.dpr(2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.autoClear = false;

    const bgColor = new THREE.Color(C.stage).convertSRGBToLinear();

    /* ---------- STAGE 1: GLSL Motion Showcase Reel ---------- */
    const reelScene = new THREE.Scene();
    const reelCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const posters = PX.cfg.reel.map((spec) => {
      let tex = null;
      const pc = PX.art.poster(spec, 1600, 900, () => {
        if (tex) tex.needsUpdate = true;
      });
      tex = new THREE.CanvasTexture(pc);
      tex.encoding = THREE.sRGBEncoding;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      return tex;
    });

    const reelUniforms = {
      uTexA: { value: posters[0] },
      uTexB: { value: posters[1 % posters.length] },
      uPortalTex: { value: posters[0] },
      uPortalMix: { value: 0 },
      uMix: { value: 0 },
      uTime: { value: 0 },
      uFade: { value: 1 },
      uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTexAspect: { value: 1600 / 900 },
      uMouse: { value: new THREE.Vector2(0, 0) }
    };

    const reelMat = new THREE.ShaderMaterial({
      uniforms: reelUniforms,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform sampler2D uTexA;
        uniform sampler2D uTexB;
        uniform sampler2D uPortalTex;
        uniform float uPortalMix;
        uniform float uMix;
        uniform float uTime;
        uniform float uFade;
        uniform vec2 uRes;
        uniform float uTexAspect;
        uniform vec2 uMouse;
        varying vec2 vUv;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        vec2 coverUv(vec2 uv, float zoom, vec2 drift) {
          float viewAspect = uRes.x / max(1.0, uRes.y);
          vec2 s = vec2(1.0);
          if (viewAspect > uTexAspect) s.y = uTexAspect / viewAspect;
          else s.x = viewAspect / uTexAspect;
          return (uv - 0.5) * s / zoom + 0.5 + drift;
        }

        vec3 sampleChroma(sampler2D tex, vec2 uv, float amt) {
          float r = texture2D(tex, uv + vec2(amt, 0.0)).r;
          float g = texture2D(tex, uv).g;
          float b = texture2D(tex, uv - vec2(amt, 0.0)).b;
          return vec3(r, g, b);
        }

        void main() {
          float transPulse = sin(uMix * 3.14159265) * (1.0 - uPortalMix);
          float shear = (hash(vec2(floor(vUv.y * 28.0), floor(uTime * 14.0))) - 0.5) * 0.045 * transPulse;
          vec2 baseUv = vUv + vec2(shear, 0.0);

          float zA = 1.03 + 0.06 * sin(uTime * 0.22) + uMix * 0.08;
          float zB = 1.12 - uMix * 0.08 + 0.03 * cos(uTime * 0.2);
          vec2 drift = uMouse * 0.014 * (1.0 - uPortalMix);

          vec2 uvA = coverUv(baseUv, zA, drift);
          vec2 uvB = coverUv(baseUv, zB, drift * 0.8);

          float chroma = 0.002 + transPulse * 0.018;
          vec3 colA = sampleChroma(uTexA, uvA, chroma);
          vec3 colB = sampleChroma(uTexB, uvB, chroma);

          // Horizontal wipe + smooth mix
          float wipe = smoothstep(0.0, 1.0, uMix * 1.25 - (1.0 - vUv.x) * 0.25);
          vec3 col = mix(colA, colB, mix(uMix, wipe, 0.55));

          // Lock cleanly onto the Lead Proxima Squad portal frame as scroll transitions into the 3D wall
          if (uPortalMix > 0.001) {
            vec2 uvP = coverUv(vUv, 1.0, vec2(0.0));
            vec3 colP = texture2D(uPortalTex, uvP).rgb;
            col = mix(col, colP, uPortalMix);
          }

          // Analog film grain + subtle vignette (disabled on Lead Proxima Squad hero portal so left side stays bright)
          float grain = (hash(vUv * uRes + fract(uTime) * 317.0) - 0.5) * 0.045 * (1.0 - uPortalMix * 0.85);
          float vig = mix(1.0 - smoothstep(0.55, 1.35, length((vUv - 0.5) * vec2(1.15, 1.0))), 1.0, uPortalMix);
          col = col * (0.90 + 0.10 * vig) + grain;

          gl_FragColor = vec4(col, uFade);
        }
      `
    });
    reelScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), reelMat));

    /* ---------- STAGE 2: 3D Emblem + LAIN Portal + 5-Row 96-Card Panoramic Wall ---------- */
    const s2Scene = new THREE.Scene();
    const s2Cam = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    s2Cam.position.set(0, 0, 8.6);

    const envMap = gl.createStudioEnv(renderer);
    gl.addStudioLights(s2Scene);

    const emblemPivot = new THREE.Group();
    const emblemMat = gl.createBrandMaterial(envMap);
    const emblemMesh = gl.buildEmblemGroup(emblemMat, { height: 3.15, depth: 0.44, bevelSize: 0.055, bevelThickness: 0.062 });
    emblemPivot.add(emblemMesh);
    s2Scene.add(emblemPivot);

    // 5 horizontal curved cylindrical rows (20+19+19+19+19 = 96 unique game screenshots)
    // Radius 9.2–9.8 with camera at z = 8.6 keeps all inward-facing FrontSide cards
    // panoramically curving behind the emblem with zero foreground obstruction.
    const orbitGroup = new THREE.Group();
    s2Scene.add(orbitGroup);

    const rows = [
      { y:  3.28, radius: 9.2, count: 20, speed: 0.055, dir:  1 },
      { y:  1.64, radius: 9.5, count: 19, speed: 0.044, dir: -1 },
      { y:  0.00, radius: 9.8, count: 19, speed: 0.038, dir:  1 },
      { y: -1.64, radius: 9.5, count: 19, speed: 0.046, dir: -1 },
      { y: -3.28, radius: 9.2, count: 19, speed: 0.052, dir:  1 }
    ];

    const totalOrbitCards = rows.reduce((sum, r) => sum + r.count, 0);
    const maxAniso = renderer.capabilities && renderer.capabilities.getMaxAnisotropy
      ? Math.min(4, renderer.capabilities.getMaxAnisotropy())
      : 4;
    const orbitTextures = [];
    for (let i = 0; i < totalOrbitCards; i++) {
      let t = null;
      const oc = PX.art.orbitCard(i, totalOrbitCards, () => {
        if (t) t.needsUpdate = true;
      });
      t = new THREE.CanvasTexture(oc);
      t.encoding = THREE.sRGBEncoding;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = maxAniso;
      orbitTextures.push(t);
    }

    const portalTargetIdx = totalOrbitCards - 1; // NODE 96 // RDO (Lead Proxima Squad)
    let portalTargetMesh = null;
    let portalTargetRadius = 9.2;
    let portalTargetArc = 0.28;
    let portalTargetH = 1.44;
    let portalTargetTex = orbitTextures[portalTargetIdx];

    const orbitRowGroups = [];
    const orbitMaterials = [];
    const orbitMeshes = [];
    const orbitList = (PX.cfg.orbitCards && PX.cfg.orbitCards.length) ? PX.cfg.orbitCards : PX.cfg.squads.items;
    let cardCursor = 0;
    rows.forEach((cfg, rIdx) => {
      const rowG = new THREE.Group();
      rowG.position.y = cfg.y;
      const cardArc = (Math.PI * 2 / cfg.count) * 0.84;
      // Match exact 16:9 texture aspect ratio (512x288) so zero horizontal stretching occurs!
      const cardW = cfg.radius * cardArc;
      const cardH = cardW / (16 / 9);
      const geo = gl.createCurvedCardGeometry(cfg.radius, cardArc, cardH, 10, true);

      for (let i = 0; i < cfg.count; i++) {
        const idx = cardCursor;
        const tex = orbitTextures[idx % orbitTextures.length];
        cardCursor += 1;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          side: THREE.FrontSide,
          transparent: true,
          opacity: 0,
          toneMapped: false
        });
        orbitMaterials.push(mat);
        const card = new THREE.Mesh(geo, mat);
        const rotY = (i / cfg.count) * Math.PI * 2 + rIdx * 0.19;
        card.rotation.y = rotY;
        const item = orbitList[idx % orbitList.length] || {};
        card.userData = {
          cardIdx: idx,
          rotY,
          radius: cfg.radius,
          arc: cardArc,
          cardH,
          hoverLift: 0,
          code: item.code || "PROX",
          label: item.label || item.game || "Proxima Squad",
          image: idx === portalTargetIdx ? "assets/brand/lead-proxima-squad.jpg" : (item.image || item.logo || "")
        };
        rowG.add(card);
        orbitMeshes.push(card);

        if (idx === portalTargetIdx) {
          portalTargetMesh = card;
          portalTargetRadius = cfg.radius;
          portalTargetArc = cardArc;
          portalTargetH = cardH;
          portalTargetTex = tex;
        }
      }
      orbitGroup.add(rowG);
      orbitRowGroups.push({ group: rowG, speed: cfg.speed * cfg.dir });
    });

    // LAIN-style 3D Docking Portal Plane: physically flies from full-viewport Hero
    // straight into NODE 96 // RDO's exact 3D slot on the bottom row (and back out on scroll up!)
    const portalUniforms = {
      uFullTex: { value: posters[0] },
      uCardTex: { value: portalTargetTex },
      uFrameMix: { value: 0 },
      uViewAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
      uTexAspect: { value: 1600 / 900 }
    };
    const portalMat = new THREE.ShaderMaterial({
      uniforms: portalUniforms,
      depthTest: true,
      depthWrite: true,
      transparent: false,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform sampler2D uFullTex;
        uniform sampler2D uCardTex;
        uniform float uFrameMix;
        uniform float uViewAspect;
        uniform float uTexAspect;
        varying vec2 vUv;

        vec2 coverUv(vec2 uv) {
          vec2 s = vec2(1.0);
          if (uViewAspect > uTexAspect) s.y = uTexAspect / uViewAspect;
          else s.x = uViewAspect / uTexAspect;
          return (uv - 0.5) * s + 0.5;
        }

        void main() {
          vec3 colFull = texture2D(uFullTex, coverUv(vUv)).rgb;
          vec3 colCard = texture2D(uCardTex, vUv).rgb;
          vec3 col = mix(colFull, colCard, uFrameMix);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), portalMat);
    portalMesh.visible = false;
    s2Scene.add(portalMesh);

    // Reusable math vectors/quaternions for zero-GC 60 FPS docking
    const _startPos = new THREE.Vector3();
    const _targetPos = new THREE.Vector3();
    const _identQuat = new THREE.Quaternion();
    const _targetQuat = new THREE.Quaternion();

    /* ---------- Resize ---------- */
    function resize() {
      const w = section.clientWidth || window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      s2Cam.aspect = w / Math.max(1, h);
      // Slightly pull camera back on narrow mobile viewports so emblem stays framed
      s2Cam.position.z = w < 760 ? 10.6 : 8.6;
      s2Cam.updateProjectionMatrix();
      reelUniforms.uRes.value.set(w, h);
      portalUniforms.uViewAspect.value = w / Math.max(1, h);
    }
    resize();
    PX.onResize(resize);

    /* ---------- Reel Cycle + Live Events Card ---------- */
    let reelElapsed = 0;
    const HOLD = 3.4, TRANS = 0.85, CYCLE = HOLD + TRANS;
    let lastReelIdx = 0;

    // Dual Hero Stage 1 cards: Card 1 (#liveCard = Live Events / Server Schedule)
    // and Card 2 (#playingCard = Voice Live / Playing Now with automatic official game art)
    // Driven by a single shared master beat so both cards transition on the exact same frame.
    function createHeroCard(ids, initialItems, defaultKicker) {
      const cardEl = PX.$(ids.card);
      const thumbEl = PX.$(ids.thumb);
      const kickerEl = PX.$(ids.kicker);
      const titleEl = PX.$(ids.title);
      const metaEl = PX.$(ids.meta);
      const idxEl = PX.$(ids.idx);
      const ctx = thumbEl ? thumbEl.getContext("2d") : null;

      const ctrl = {
        items: [],
        arts: [],
        idx: 0,
        reveal: 1,
        show(i, animate) {
          if (!ctrl.items.length) return;
          ctrl.idx = i % ctrl.items.length;
          ctrl.reveal = animate ? 0 : 1;
          const ev = ctrl.items[ctrl.idx];
          if (kickerEl) kickerEl.textContent = ev.kicker || defaultKicker;
          if (idxEl) idxEl.textContent = PX.pad(ctrl.idx + 1) + "/" + PX.pad(ctrl.items.length);
          if (animate) {
            if (titleEl) PX.scramble(titleEl, ev.title, { duration: 640 });
            if (metaEl) PX.scramble(metaEl, ev.meta, { duration: 720 });
          } else {
            if (titleEl) titleEl.textContent = ev.title;
            if (metaEl) metaEl.textContent = ev.meta;
          }
          if (ctx && ctrl.arts[ctrl.idx]) PX.drawMosaic(ctx, ctrl.arts[ctrl.idx], animate ? 3 : 9999);
        },
        advance() {
          if (!ctx || ctrl.items.length <= 1 || (cardEl && cardEl.hidden)) return;
          ctrl.show(ctrl.idx + 1, true);
        },
        setItems(items, animate) {
          if (!Array.isArray(items) || !items.length) {
            ctrl.items = [];
            ctrl.arts = [];
            if (cardEl) cardEl.hidden = true;
            return;
          }
          if (cardEl) cardEl.hidden = false;
          ctrl.items = items;
          ctrl.arts = items.map((ev, i) => PX.art.card(
            ev.art || "wave",
            (ev.seed || (i + 3)) * 19,
            { bg: "#0D0D11", logo: ev.logo || "", fit: ev.fit || "auto", vignette: false, stamp: false, priority: true },
            240,
            160,
            () => {
              if (ctx && ctrl.idx === i) {
                ctrl.reveal = 0;
                PX.drawMosaic(ctx, ctrl.arts[i], 3);
              }
            }
          ));
          ctrl.show(0, !!animate);
        },
        tickReveal(dt) {
          if (!ctx || !ctrl.items.length || (cardEl && cardEl.hidden)) return;
          if (ctrl.reveal < 1) {
            ctrl.reveal = clamp(ctrl.reveal + dt / 0.85);
            const stepIdx = Math.min(PX.MOSAIC_STEPS.length - 1, Math.floor(ctrl.reveal * PX.MOSAIC_STEPS.length));
            PX.drawMosaic(ctx, ctrl.arts[ctrl.idx], PX.MOSAIC_STEPS[stepIdx]);
          }
        }
      };

      if (initialItems && initialItems.length) ctrl.setItems(initialItems, false);
      return ctrl;
    }

    const HERO_CARD_CYCLE = 4.6;
    let heroCardTimer = 0;

    const eventsCard = createHeroCard(
      { card: "#liveCard", thumb: "#liveThumb", kicker: "#liveKickerLabel", title: "#liveTitle", meta: "#liveMeta", idx: "#liveIdx" },
      PX.cfg.hero.events.slice(),
      "Live events"
    );
    const playingCard = createHeroCard(
      { card: "#playingCard", thumb: "#playThumb", kicker: "#playKickerLabel", title: "#playTitle", meta: "#playMeta", idx: "#playIdx" },
      [],
      "Playing now"
    );

    // Card 1: Discord Scheduled Events (falls back to static server events if none scheduled)
    PX.setHeroLiveEvents = function (items) {
      if (Array.isArray(items) && items.length) {
        eventsCard.setItems(items, true);
      } else {
        eventsCard.setItems(PX.cfg.hero.events.slice(), false);
      }
    };
    // Card 2: Dedicated Live Voice Channels & Playing Now games card
    PX.setHeroPlayingItems = function (items) {
      playingCard.setItems(items, true);
    };
    // Backwards-compatible alias
    PX.setHeroLiveItems = PX.setHeroPlayingItems;

    /* ---------- Clickable 3D Wall -> Exact Slot Fly-Out & Return Zoom ---------- */
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-9, -9);
    const wallHoverHint = PX.$("#wallHoverHint");
    const wallZoom = PX.$("#wallZoom");
    const wallZoomBackdrop = PX.$("#wallZoomBackdrop");
    const wallZoomCard = PX.$("#wallZoomCard");
    const wallZoomImg = PX.$("#wallZoomImg");
    const wallZoomNode = PX.$("#wallZoomNode");
    const wallZoomLabel = PX.$("#wallZoomLabel");
    const wallZoomClose = PX.$("#wallZoomClose");

    let pointerInCanvas = false;
    let hoveredCard = null;
    let wallInteractive = false;
    let zoomOpen = false;
    let zoomClosing = false;
    let zoomedMesh = null;
    let zoomTimer = null;
    let wallSpeedMul = 1;
    let downX = 0, downY = 0;

    const _vCenter = new THREE.Vector3();
    const _vLeft = new THREE.Vector3();
    const _vRight = new THREE.Vector3();
    const _vTop = new THREE.Vector3();
    const _vBot = new THREE.Vector3();

    function projectCardScreenRect(mesh) {
      const ud = mesh.userData;
      const r = ud.radius;
      const halfArc = ud.arc * 0.5;
      const sinA = Math.sin(halfArc), cosA = Math.cos(halfArc);
      const halfH = ud.cardH * 0.5;
      const vw = window.innerWidth, vh = window.innerHeight;

      const toScreen = (v) => {
        v.applyMatrix4(mesh.matrixWorld).project(s2Cam);
        return { x: (v.x * 0.5 + 0.5) * vw, y: (-v.y * 0.5 + 0.5) * vh };
      };

      const c = toScreen(_vCenter.set(0, 0, -r));
      const l = toScreen(_vLeft.set(-r * sinA, 0, -r * cosA));
      const ri = toScreen(_vRight.set(r * sinA, 0, -r * cosA));
      const t = toScreen(_vTop.set(0, halfH, -r));
      const b = toScreen(_vBot.set(0, -halfH, -r));

      const w = Math.max(40, Math.hypot(ri.x - l.x, ri.y - l.y));
      const h = Math.max(24, Math.hypot(b.x - t.x, b.y - t.y));
      const rotY = clamp(((c.x - vw * 0.5) / Math.max(1, vw * 0.5)) * -34, -38, 38);
      const rotX = clamp(((c.y - vh * 0.5) / Math.max(1, vh * 0.5)) * 16, -20, 20);
      return { cx: c.x, cy: c.y, w, h, rotY, rotX };
    }

    function computeSlotTransform(mesh) {
      if (!wallZoomCard || !mesh) return "translate3d(0,0,0) scale(0.35)";
      const slot = projectCardScreenRect(mesh);
      const tr = wallZoomCard.getBoundingClientRect();
      const tCx = tr.left + tr.width * 0.5;
      const tCy = tr.top + tr.height * 0.5;
      const dx = slot.cx - tCx;
      const dy = slot.cy - tCy;
      const sx = clamp(slot.w / Math.max(1, tr.width), 0.12, 1.0);
      const sy = clamp(slot.h / Math.max(1, tr.height), 0.12, 1.0);
      return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) rotateY(${slot.rotY.toFixed(1)}deg) rotateX(${slot.rotX.toFixed(1)}deg)`;
    }

    function updateHoverHint(mesh) {
      if (!wallHoverHint) return;
      const span = wallHoverHint.querySelector("span");
      if (mesh && mesh.userData) {
        wallHoverHint.classList.add("is-hover");
        if (span) span.textContent = `Click · NODE ${PX.pad(mesh.userData.cardIdx + 1, 2)} // ${mesh.userData.label}`;
      } else {
        wallHoverHint.classList.remove("is-hover");
        if (span) span.textContent = "Click any 3D card to inspect";
      }
    }

    function openWallCard(mesh) {
      if (!wallZoom || !wallZoomCard || !mesh || zoomOpen || zoomClosing) return;
      const ud = mesh.userData;
      if (!ud || !ud.image) return;

      if (zoomTimer) { clearTimeout(zoomTimer); zoomTimer = null; }
      zoomOpen = true;
      zoomClosing = false;
      zoomedMesh = mesh;
      hoveredCard = null;
      canvas.style.cursor = "";
      updateHoverHint(null);

      // Lock page scroll cleanly so the 3D slot stays aligned for exact return docking
      document.body.style.overflow = "hidden";

      if (wallZoomImg) {
        wallZoomImg.src = ud.image;
        wallZoomImg.alt = `${ud.label} — Proxima Squad`;
      }
      if (wallZoomNode) wallZoomNode.textContent = `NODE ${PX.pad(ud.cardIdx + 1, 2)} // ${ud.code}`;
      if (wallZoomLabel) wallZoomLabel.textContent = ud.label.toUpperCase();

      // Hide the 3D card on the wall as it physically lifts off into the cinema viewer
      mesh.visible = false;

      // Measure natural centered rect, snap instantaneously to exact 3D slot rect, then fly smoothly to center
      wallZoomCard.style.transition = "none";
      wallZoomCard.style.transform = "translate3d(0, 0, 0) scale(1)";
      wallZoom.classList.remove("is-closing", "is-open");
      wallZoom.classList.add("is-active");
      wallZoom.setAttribute("aria-hidden", "false");
      void wallZoomCard.offsetWidth;

      const fromTx = computeSlotTransform(mesh);
      wallZoomCard.style.transform = fromTx;
      wallZoomCard.style.opacity = "0.94";
      void wallZoomCard.offsetWidth;

      wallZoomCard.style.transition = "transform 620ms cubic-bezier(0.16, 1, 0.3, 1), opacity 280ms ease";
      wallZoomCard.style.transform = "translate3d(0, 0, 0) scale(1) rotateY(0deg) rotateX(0deg)";
      wallZoomCard.style.opacity = "1";
      wallZoom.classList.add("is-open");
      PX.audio.blip(1080, 0.055, 0.035);
    }

    function closeWallCard() {
      if (!wallZoom || !wallZoomCard || !zoomOpen || zoomClosing) return;
      zoomClosing = true;
      const targetMesh = zoomedMesh;

      // Ensure centered rect measurement before computing exact return vector
      wallZoomCard.style.transition = "none";
      wallZoomCard.style.transform = "translate3d(0, 0, 0) scale(1)";
      void wallZoomCard.offsetWidth;
      const toTx = targetMesh ? computeSlotTransform(targetMesh) : "translate3d(0, 0, 0) scale(0.35)";

      wallZoom.classList.remove("is-open");
      wallZoom.classList.add("is-closing");
      wallZoomCard.style.transition = "transform 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 460ms ease";
      wallZoomCard.style.transform = toTx;
      wallZoomCard.style.opacity = "0.86";
      PX.audio.blip(620, 0.05, 0.03);

      if (zoomTimer) clearTimeout(zoomTimer);
      zoomTimer = setTimeout(() => {
        if (targetMesh) targetMesh.visible = true;
        wallZoom.classList.remove("is-active", "is-closing");
        wallZoom.setAttribute("aria-hidden", "true");
        wallZoomCard.style.transition = "";
        wallZoomCard.style.transform = "";
        wallZoomCard.style.opacity = "";
        document.body.style.overflow = "";
        zoomedMesh = null;
        zoomOpen = false;
        zoomClosing = false;
        zoomTimer = null;
      }, 505);
    }

    if (wallZoomClose) wallZoomClose.addEventListener("click", closeWallCard);
    if (wallZoomBackdrop) wallZoomBackdrop.addEventListener("click", closeWallCard);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && zoomOpen && !zoomClosing) closeWallCard();
    });

    function pickWallCard(clientX, clientY) {
      if (!wallInteractive || zoomOpen || zoomClosing) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, s2Cam);
      // Include emblemPivot so the foreground 3D PROX emblem occludes cards behind it
      const hits = raycaster.intersectObjects([emblemPivot, ...orbitMeshes], true);
      if (!hits.length) return null;
      const first = hits[0].object;
      if (first && first.userData && typeof first.userData.cardIdx === "number" && first.visible) {
        return first;
      }
      return null;
    }

    canvas.addEventListener("pointermove", (e) => {
      pointerInCanvas = true;
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }
    });
    canvas.addEventListener("pointerleave", () => {
      pointerInCanvas = false;
      hoveredCard = null;
      canvas.style.cursor = "";
      updateHoverHint(null);
    });
    canvas.addEventListener("pointerdown", (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!wallInteractive || zoomOpen || zoomClosing) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const hit = pickWallCard(e.clientX, e.clientY);
      if (hit) openWallCard(hit);
    });

    /* ---------- Render loop (visibility-gated) ---------- */
    let smoothProg = 0;
    let spinAccum = 0;

    PX.addTicker(section, (time, dt) => {
      const rawP = PX.progress(section);
      smoothProg = damp(smoothProg, rawP, 8, dt);

      // Stage 1 (0 -> 0.19), LAIN Exact 3D Slot Docking (0.19 -> 0.44), Stage 2 Orbit (0.44 -> 1.0)
      const uiFade = 1 - smooth(range(smoothProg, 0.08, 0.19));
      const portalLock = smooth(range(smoothProg, 0.08, 0.18));
      const portalActive = smoothProg >= 0.185;
      const reelFade = portalActive ? 0 : 1;
      const portalPull = smooth(range(smoothProg, 0.185, 0.44));
      const wallFade = smooth(range(smoothProg, 0.22, 0.40));
      const emblemFade = smooth(range(smoothProg, 0.34, 0.48));
      const wallSpinWeight = smooth(range(smoothProg, 0.44, 0.54));
      const s2Prog = range(smoothProg, 0.44, 0.84);
      const coverP = smooth(range(smoothProg, 0.80, 1.0));

      // Update DOM stages
      if (stage1El) {
        stage1El.style.opacity = uiFade.toFixed(3);
        stage1El.style.transform = `translate3d(0, ${(-range(smoothProg, 0.08, 0.19) * 52).toFixed(1)}px, 0)`;
        stage1El.style.pointerEvents = uiFade > 0.08 ? "auto" : "none";
      }
      if (stage2El) {
        stage2El.style.opacity = emblemFade.toFixed(3);
      }
      if (gridEl) {
        gridEl.style.opacity = (wallFade * 0.9).toFixed(3);
      }

      // Dual Hero Stage 1 cards synced on one shared master beat while Stage 1 is visible
      if (uiFade > 0.05) {
        heroCardTimer += dt;
        if (heroCardTimer >= HERO_CARD_CYCLE) {
          heroCardTimer %= HERO_CARD_CYCLE;
          eventsCard.advance();
          playingCard.advance();
        }
        eventsCard.tickReveal(dt);
        playingCard.tickReveal(dt);
      }

      // Stage 1 reel cycling
      if (reelFade > 0.005) {
        reelElapsed += dt;
        const idx = Math.floor(reelElapsed / CYCLE) % posters.length;
        const nextIdx = (idx + 1) % posters.length;
        const inCycle = reelElapsed % CYCLE;
        const mixVal = inCycle > HOLD ? smooth((inCycle - HOLD) / TRANS) : 0;

        reelUniforms.uTexA.value = posters[idx];
        reelUniforms.uTexB.value = posters[nextIdx];
        reelUniforms.uPortalMix.value = portalLock;
        reelUniforms.uMix.value = mixVal;
        reelUniforms.uTime.value = time;
        reelUniforms.uFade.value = reelFade;
        reelUniforms.uMouse.value.set(PX.state.mouse.sx, PX.state.mouse.sy);

        if (idx !== lastReelIdx) {
          lastReelIdx = idx;
          if (reelIndexEl) reelIndexEl.textContent = "REEL " + PX.pad(idx + 1) + " / " + PX.pad(posters.length);
        }
      }

      // Stage 2: 5-Row 96-Card Panoramic Wall + Exact 3D Docking Portal + 3D Emblem
      renderer.setClearColor(bgColor, 1);
      renderer.clear(true, true, true);

      if (portalActive) {
        const mx = PX.state.mouse.sx, my = PX.state.mouse.sy;
        wallInteractive = wallFade > 0.55 && smoothProg < 0.90;

        // Smoothly pause orbit while zoomed, slow gently while hovering a card so clicking feels effortless
        const targetSpeedMul = (zoomOpen || zoomClosing) ? 0 : (hoveredCard ? 0.25 : 1);
        wallSpeedMul = damp(wallSpeedMul, targetSpeedMul, 7, dt);

        // 1. Update 5-Row 96-Card Panoramic Wall FIRST so NODE 96's world matrix is exact
        if (wallSpinWeight > 0.001) spinAccum += dt * wallSpinWeight * wallSpeedMul;
        orbitRowGroups.forEach((rowObj, idx) => {
          rowObj.group.rotation.y = (spinAccum * rowObj.speed) * wallSpinWeight + s2Prog * (idx % 2 === 0 ? 0.95 : -0.95);
        });
        const wallScale = lerp(1.14, 1.0, wallFade);
        orbitGroup.scale.setScalar(wallScale);
        orbitGroup.rotation.x = -my * 0.07 * wallSpinWeight;
        orbitGroup.rotation.y = mx * 0.09 * wallSpinWeight;
        orbitGroup.position.y = coverP * 0.65;
        orbitGroup.updateMatrixWorld(true);

        // Live 3D card hover detection & physical pop-forward off the curved cylinder
        if (wallInteractive && pointerInCanvas && !zoomOpen && !zoomClosing) {
          raycaster.setFromCamera(pointerNdc, s2Cam);
          const hits = raycaster.intersectObjects([emblemPivot, ...orbitMeshes], true);
          const first = hits.length ? hits[0].object : null;
          const nextHover = (first && first.userData && typeof first.userData.cardIdx === "number" && first.visible) ? first : null;
          if (nextHover !== hoveredCard) {
            hoveredCard = nextHover;
            canvas.style.cursor = hoveredCard ? "pointer" : "";
            updateHoverHint(hoveredCard);
          }
        } else if (hoveredCard) {
          hoveredCard = null;
          canvas.style.cursor = "";
          updateHoverHint(null);
        }

        const baseCardAlpha = wallFade * 0.94;
        for (let i = 0; i < orbitMeshes.length; i++) {
          const m = orbitMeshes[i];
          const ud = m.userData;
          const isHov = m === hoveredCard;
          ud.hoverLift = damp(ud.hoverLift, isHov ? 0.56 : 0, 12, dt);
          if (ud.hoverLift > 0.001) {
            m.position.set(Math.sin(ud.rotY) * ud.hoverLift, 0, Math.cos(ud.rotY) * ud.hoverLift);
          } else {
            m.position.set(0, 0, 0);
          }
          orbitMaterials[i].opacity = isHov ? Math.min(1, wallFade * 1.05) : baseCardAlpha;
        }

        // 2. Exact 3D Docking Portal: flies 100% solid straight into NODE 96 // RDO's exact slot
        const isDocked = portalPull >= 0.996;
        if (portalTargetMesh && portalTargetMesh !== zoomedMesh) {
          portalTargetMesh.visible = isDocked;
        }
        portalMesh.visible = !isDocked;

        if (portalMesh.visible && portalTargetMesh) {
          // Exact full-viewport start rectangle right in front of camera
          const startDist = 4.0;
          const zStart = s2Cam.position.z - startDist;
          const visH = 2 * startDist * Math.tan((s2Cam.fov * Math.PI) / 360);
          const visW = visH * s2Cam.aspect;
          _startPos.set(0, 0, zStart);

          // Exact live 3D center, orientation, and chord size of NODE 96 // RDO on the wall
          _targetPos.set(0, 0, -portalTargetRadius).applyMatrix4(portalTargetMesh.matrixWorld);
          portalTargetMesh.getWorldQuaternion(_targetQuat);
          const targetW = 2 * portalTargetRadius * Math.sin(portalTargetArc * 0.5) * wallScale;
          const targetH = portalTargetH * wallScale;

          // Smooth curved-feel flight straight into its wall slot (and back out on scroll up!)
          portalMesh.position.lerpVectors(_startPos, _targetPos, portalPull);
          portalMesh.quaternion.copy(_identQuat).slerp(_targetQuat, portalPull);
          portalMesh.scale.set(
            lerp(visW, targetW, portalPull),
            lerp(visH, targetH, portalPull),
            1
          );
          portalUniforms.uFrameMix.value = smooth(range(portalPull, 0.55, 1.0));
        }

        // 3. 3D Emblem emerges cleanly in front of the receding card once it clears z = 0
        // Stays crisp & slowly spinning in place while the white About window slides up over it
        emblemPivot.visible = emblemFade > 0.005;
        if (emblemPivot.visible) {
          const rotY = s2Prog * Math.PI * 2 + coverP * 0.45 + mx * 0.34;
          const rotX = -my * 0.24 + Math.sin(time * 0.7) * 0.04;
          const rotZ = -mx * 0.06;

          const enterScale = lerp(0.45, 1.0, emblemFade);
          emblemPivot.scale.setScalar(enterScale);
          emblemPivot.rotation.set(rotX, rotY, rotZ);
          emblemPivot.position.y = Math.sin(time * 1.1) * 0.07 + coverP * 0.55;
        }

        // HUD telemetry updates
        const deg = ((s2Prog * 360) % 360);
        if (rotEl) rotEl.textContent = deg.toFixed(1).padStart(5, "0") + "°";
        if (tiltEl) tiltEl.textContent = (my >= 0 ? "+" : "") + (-my * 14).toFixed(2) + "°";
        if (barEl) barEl.style.transform = `scaleX(${s2Prog.toFixed(4)})`;
        if (pctEl) pctEl.textContent = PX.pad(Math.round(s2Prog * 100), 3) + "%";

        renderer.render(s2Scene, s2Cam);
      } else {
        wallInteractive = false;
        if (hoveredCard) {
          hoveredCard = null;
          canvas.style.cursor = "";
          updateHoverHint(null);
        }
      }

      if (reelFade > 0.005) {
        renderer.clearDepth();
        renderer.render(reelScene, reelCam);
      }
    }, (vis) => {
      if (vis) smoothProg = PX.progress(section);
    });
  };
})();
