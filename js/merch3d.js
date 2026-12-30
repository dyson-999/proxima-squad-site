/* =====================================================================
   PROXIMA SQUAD — Section 07C: True 3D Interactive Merch Studio (WebGL)
   Real 3D sculpted models with full 360° free drag-to-orbit, vertical tilt,
   inertia, zoom controls, camera presets, and live colorway & size switching:
     - 01 // PROXIMA TEE 01: 3D sculpted heavyweight charcoal tee with real
       torso drape, ribbed crewneck collar, inner neck label, drop-shoulder
       sleeves, woven cotton micro-bump, front #FD4449 PROX mark & back
       2-line PROXIMA / SQUAD server typography.
     - 02 // PROXIMA BAND 01: 3D sculpted thick-walled beveled silicone
       wristband with real 3D debossed bump-mapped PROX mark & PROXIMA SQUAD
       lettering in both Matte Black (#1A1A1A) and Matte White (#F2F2ED).
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp, lerp } = PX.m;
  const C = PX.C;

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / Math.max(1e-5, e1 - e0));
    return t * t * (3 - 2 * t);
  }

  function loadImg(src, cb) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => cb(img);
    img.src = src;
  }

  /* ---------------- Procedural Cotton Weave Bump Map ---------------- */
  function createCottonBumpTexture() {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const imgData = ctx.createImageData(256, 256);
    const d = imgData.data;
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const idx = (y * 256 + x) * 4;
        // Fine cross-hatch jersey cotton knit + tiny organic grain
        const knit = ((x % 2 === 0 ? 12 : -8) + (y % 3 === 0 ? 10 : -6));
        const noise = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 18;
        const v = clamp(128 + knit + noise, 0, 255);
        d[idx] = d[idx + 1] = d[idx + 2] = v;
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 7);
    return tex;
  }

  /* ---------------- 3D Sculpted Heavyweight T-Shirt Geometry ---------------- */
  function buildTorsoGeometry() {
    const uSegs = 80, vSegs = 46;
    const positions = [], uvs = [], indices = [];

    for (let j = 0; j <= vSegs; j++) {
      const v = j / vSegs; // 0 = bottom hem, 1 = neck rim
      // Base height from -1.12 (hem) to +1.06 (top of shoulder/neck)
      const baseY = lerp(-1.12, 1.06, v);

      // Streetwear boxy heavyweight silhouette: gentle waist, broad upper chest, smooth shoulder curve to neck
      const shoulderT = smoothstep(0.70, 1.0, v);
      const neckCurve = Math.pow(shoulderT, 1.55);
      const midTaper = Math.sin(v * Math.PI) * -0.025;
      const chestFull = Math.sin(clamp((v - 0.35) / 0.48) * Math.PI) * 0.045;

      const rx = lerp(0.84 + midTaper + chestFull, 0.33, neckCurve);
      const rz = lerp(0.32 + chestFull * 0.65, 0.23, neckCurve);

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs;
        // u=0.25 -> theta=0 (+Z Front center), u=0.75 -> theta=PI (-Z Back center)
        // Ensures BOTH Front and Back decals read left-to-right with zero mirroring
        const theta = (u - 0.25) * Math.PI * 2;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);

        // Superellipse shaping gives natural flat-front/flat-back chest planes instead of a balloon tube
        const sgnX = sinT >= 0 ? 1 : -1;
        const sgnZ = cosT >= 0 ? 1 : -1;
        const sx = sgnX * Math.pow(Math.abs(sinT), 0.86);
        const sz = sgnZ * Math.pow(Math.abs(cosT), 0.90);

        // Natural chest prominence on upper front + subtle back shoulder-blade curve
        const chestBump = Math.max(0, cosT) * Math.sin(clamp((v - 0.32) / 0.56) * Math.PI) * 0.055;
        const backCurve = Math.max(0, -cosT) * Math.sin(clamp((v - 0.42) / 0.48) * Math.PI) * 0.024;
        // Subtle vertical cotton drape ripples near lower torso
        const drapeAmp = Math.pow(1 - v, 1.4) * 0.022;
        const drape = drapeAmp * (Math.sin(theta * 5 + 0.5) * 0.65 + Math.cos(theta * 8 - 0.4) * 0.35);

        const x = sx * (rx + drape * 0.5);
        const z = sz * (rz + chestBump + backCurve + drape);

        // Realistic crewneck scoop: dips deeper in front (+Z), gentle dip in back (-Z), slopes nicely across shoulders
        const frontScoop = Math.pow(Math.max(0, cosT), 1.9) * 0.165 * smoothstep(0.72, 1.0, v);
        const backScoop  = Math.pow(Math.max(0, -cosT), 2.2) * 0.048 * smoothstep(0.76, 1.0, v);
        const shoulderSlope = Math.pow(Math.abs(sinT), 1.5) * 0.075 * smoothstep(0.72, 1.0, v);
        const y = baseY - frontScoop - backScoop - shoulderSlope;

        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    const row = uSegs + 1;
    for (let j = 0; j < vSegs; j++) {
      for (let i = 0; i < uSegs; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row + 1;
        const d = a + row;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* Sculpted 3D ribbed crewneck collar tracing the exact neck rim */
  function buildCollarGeometry() {
    const uSegs = 64, pSegs = 16;
    const positions = [], uvs = [], indices = [];
    const rx = 0.338, rz = 0.236;
    const tubeR = 0.036, tubeH = 0.068;

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const theta = (u - 0.25) * Math.PI * 2;
      const sinT = Math.sin(theta), cosT = Math.cos(theta);
      const sgnX = sinT >= 0 ? 1 : -1;
      const sgnZ = cosT >= 0 ? 1 : -1;

      const cx = sgnX * Math.pow(Math.abs(sinT), 0.86) * rx;
      const cz = sgnZ * Math.pow(Math.abs(cosT), 0.90) * rz;
      const frontScoop = Math.pow(Math.max(0, cosT), 1.9) * 0.165;
      const backScoop  = Math.pow(Math.max(0, -cosT), 2.2) * 0.048;
      const shoulderSlope = Math.pow(Math.abs(sinT), 1.5) * 0.075;
      const cy = 1.06 - frontScoop - backScoop - shoulderSlope + 0.015;

      // Outward radial direction in XZ
      const len = Math.hypot(cx, cz) || 1;
      const nx = cx / len, nz = cz / len;

      for (let k = 0; k <= pSegs; k++) {
        const v = k / pSegs;
        const phi = v * Math.PI * 2;
        const rib = Math.sin(u * Math.PI * 96) * 0.0028;
        const rOff = Math.cos(phi) * (tubeR + rib);
        const yOff = Math.sin(phi) * tubeH;
        positions.push(cx + nx * rOff, cy + yOff, cz + nz * rOff);
        uvs.push(u * 4, v);
      }
    }

    const stride = pSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let k = 0; k < pSegs; k++) {
        const a = i * stride + k;
        const b = a + stride;
        const c = b + 1;
        const d = a + 1;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* Sculpted 3D drop-shoulder sleeve (side = -1 left, +1 right) */
  function buildSleeveGeometry(side) {
    const rSegs = 36, lSegs = 18;
    const positions = [], uvs = [], indices = [];
    const sleeveLen = 0.84;

    for (let j = 0; j <= lSegs; j++) {
      const t = j / lSegs; // 0 = armhole shoulder seam, 1 = cuff hem
      // Relaxed streetwear drop-shoulder curve
      const alongX = side * (0.70 + t * sleeveLen * 0.78);
      const alongY = 0.72 - Math.pow(t, 1.08) * sleeveLen * 0.66;
      const alongZ = -0.02 + Math.sin(t * Math.PI) * 0.03;

      // Cross-section tapers smoothly from generous armhole to crisp boxy cuff
      const radY = lerp(0.365, 0.255, smoothstep(0, 1, t));
      const radZ = lerp(0.285, 0.230, smoothstep(0, 1, t));

      // Tangent slope for perpendicular sleeve rings
      const tiltAngle = side * (0.58 + t * 0.12);
      const cosA = Math.cos(tiltAngle), sinA = Math.sin(tiltAngle);

      for (let i = 0; i <= rSegs; i++) {
        const u = i / rSegs;
        const ang = u * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const crease = Math.sin(ang * 3 + t * 4) * 0.011 * t;

        // Local ring coordinates (ly along tilted sleeve perpendicular, lz front/back)
        const ly = ca * (radY + crease);
        const lz = sa * (radZ + crease);

        const x = alongX - ly * sinA;
        const y = alongY + ly * cosA;
        const z = alongZ + lz;

        positions.push(x, y, z);
        uvs.push(u, t);
      }
    }

    const row = rSegs + 1;
    for (let j = 0; j < lSegs; j++) {
      for (let i = 0; i < rSegs; i++) {
        const a = j * row + i;
        const b = a + 1;
        const c = a + row + 1;
        const d = a + row;
        if (side > 0) indices.push(a, c, b, a, d, c);
        else indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* ---------------- 3D Sculpted Silicone Wristband Geometry ---------------- */
  function buildWristbandGeometries() {
    const rSegs = 128;
    const rOut = 1.24;
    const rIn = 1.09;
    const halfH = 0.285;
    const bevel = 0.048;

    // 1. Dedicated outer cylindrical print band (exact 0..1 UVs, zero distortion on bevels)
    const bandH = (halfH - bevel) * 2;
    const oPos = [], oUvs = [], oIdx = [];
    for (let j = 0; j <= 1; j++) {
      const v = j;
      const y = lerp(-bandH * 0.5, bandH * 0.5, v);
      for (let i = 0; i <= rSegs; i++) {
        const u = i / rSegs;
        // u=0.25 -> theta=0 (+Z Front center), u=0.75 -> theta=PI (-Z Back center)
        const theta = (u - 0.25) * Math.PI * 2;
        oPos.push(Math.sin(theta) * (rOut + 0.0015), y, Math.cos(theta) * (rOut + 0.0015));
        oUvs.push(u, v);
      }
    }
    const row = rSegs + 1;
    for (let i = 0; i < rSegs; i++) {
      const a = i, b = i + 1, c = row + i + 1, d = row + i;
      oIdx.push(a, b, c, a, c, d);
    }
    const outerGeo = new THREE.BufferGeometry();
    outerGeo.setAttribute("position", new THREE.Float32BufferAttribute(oPos, 3));
    outerGeo.setAttribute("uv", new THREE.Float32BufferAttribute(oUvs, 2));
    outerGeo.setIndex(oIdx);
    outerGeo.computeVertexNormals();

    // 2. Solid thick beveled silicone body (rounded top & bottom lips + smooth interior wall)
    const prof = [];
    const midR = (rOut + rIn) * 0.5;
    const halfT = (rOut - rIn) * 0.5;
    // Outer wall bottom -> top
    prof.push(new THREE.Vector2(rOut, -halfH + bevel));
    prof.push(new THREE.Vector2(rOut,  halfH - bevel));
    // Smooth rounded top edge (7 segments)
    for (let k = 1; k <= 7; k++) {
      const a = (k / 7) * Math.PI;
      prof.push(new THREE.Vector2(midR + Math.cos(a) * halfT, (halfH - bevel) + Math.sin(a) * bevel));
    }
    // Inner wall top -> bottom
    prof.push(new THREE.Vector2(rIn, -halfH + bevel));
    // Smooth rounded bottom edge (7 segments)
    for (let k = 1; k <= 7; k++) {
      const a = Math.PI + (k / 7) * Math.PI;
      prof.push(new THREE.Vector2(midR + Math.cos(a) * halfT, -(halfH - bevel) + Math.sin(a) * bevel));
    }
    const bodyGeo = new THREE.LatheGeometry(prof, rSegs);
    bodyGeo.computeVertexNormals();

    return { outerGeo, bodyGeo };
  }

  /* ---------------- Dynamic 2048×1024 Shirt Texture Painter ---------------- */
  function createShirtTexture(markImg, backImg) {
    const c = document.createElement("canvas");
    c.width = 2048; c.height = 1024;
    const ctx = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;

    function paint() {
      // Exact official #1A1A1A charcoal heavyweight cotton base
      ctx.fillStyle = "#1A1A1A";
      ctx.fillRect(0, 0, c.width, c.height);

      // Subtle vertical garment shading + micro cotton texture
      const grad = ctx.createLinearGradient(0, 0, 0, c.height);
      grad.addColorStop(0, "rgba(255,255,255,0.03)");
      grad.addColorStop(0.5, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.08)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      // Twin-needle bottom hem stitch lines (authentic garment construction)
      ctx.strokeStyle = "rgba(255,255,255,0.065)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(0, c.height - 28); ctx.lineTo(c.width, c.height - 28);
      ctx.moveTo(0, c.height - 20); ctx.lineTo(c.width, c.height - 20);
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle side-seam vertical lines at u=0.0, u=0.5
      ctx.strokeStyle = "rgba(0,0,0,0.22)";
      ctx.lineWidth = 3;
      [0, c.width * 0.5].forEach((sx) => {
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, c.height); ctx.stroke();
      });

      // FRONT CHEST (centered at u = 0.25 -> x = 512, upper-mid chest y ~ 360)
      if (markImg) {
        const mw = 212;
        const mh = mw * (markImg.naturalHeight / Math.max(1, markImg.naturalWidth));
        ctx.drawImage(markImg, c.width * 0.25 - mw * 0.5, c.height * 0.36 - mh * 0.5, mw, mh);
      }

      // BACK UPPER TORSO (centered at u = 0.75 -> x = 1536, shoulder-blade height y ~ 315)
      if (backImg) {
        const bw = 420;
        const bh = bw * (backImg.naturalHeight / Math.max(1, backImg.naturalWidth));
        ctx.drawImage(backImg, c.width * 0.75 - bw * 0.5, c.height * 0.31 - bh * 0.5, bw, bh);
      }

      tex.needsUpdate = true;
    }

    paint();
    return { tex, setImages(m, b) { markImg = m || markImg; backImg = b || backImg; paint(); } };
  }

  /* ---------------- Dynamic 2048×320 Wristband Color + 3D Deboss Bump ---------------- */
  function createBandTextures(markImg, lineImg) {
    const colC = document.createElement("canvas");
    colC.width = 2048; colC.height = 320;
    const colCtx = colC.getContext("2d");

    const bumpC = document.createElement("canvas");
    bumpC.width = 2048; bumpC.height = 320;
    const bumpCtx = bumpC.getContext("2d");

    const colorTex = new THREE.CanvasTexture(colC);
    colorTex.encoding = THREE.sRGBEncoding;
    colorTex.anisotropy = 4;

    const bumpTex = new THREE.CanvasTexture(bumpC);
    bumpTex.anisotropy = 4;

    let currentMode = "black";

    function paint(mode) {
      currentMode = mode || currentMode;
      const isWhite = currentMode === "white";
      const bgHex = isWhite ? "#ECECE6" : "#19191C";
      const subtleInk = isWhite ? "rgba(26,26,26,0.55)" : "rgba(236,236,232,0.42)";
      const railCol = isWhite ? "rgba(26,26,26,0.12)" : "rgba(255,255,255,0.08)";

      // Color canvas
      colCtx.fillStyle = bgHex;
      colCtx.fillRect(0, 0, colC.width, colC.height);

      // Subtle top & bottom grooved molding borders on the silicone band
      colCtx.fillStyle = railCol;
      colCtx.fillRect(0, 14, colC.width, 3);
      colCtx.fillRect(0, colC.height - 17, colC.width, 3);

      // Bump canvas: raised smooth silicone = bright (232), debossed grooves = dark (36)
      bumpCtx.fillStyle = "#E8E8E8";
      bumpCtx.fillRect(0, 0, bumpC.width, bumpC.height);
      bumpCtx.fillStyle = "#9A9A9A";
      bumpCtx.fillRect(0, 14, bumpC.width, 3);
      bumpCtx.fillRect(0, bumpC.height - 17, bumpC.width, 3);

      // Helper to stamp an image onto color canvas AND carve a crisp debossed groove into bump canvas
      function stampDeboss(img, cx, cy, dw, dh) {
        if (!img) return;
        const x = cx - dw * 0.5, y = cy - dh * 0.5;
        colCtx.drawImage(img, x, y, dw, dh);

        // Build dark silhouette on offscreen scratch canvas for true 3D deboss groove
        const tmp = document.createElement("canvas");
        tmp.width = Math.max(2, Math.round(dw));
        tmp.height = Math.max(2, Math.round(dh));
        const tctx = tmp.getContext("2d");
        tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
        tctx.globalCompositeOperation = "source-in";
        tctx.fillStyle = "#222222";
        tctx.fillRect(0, 0, tmp.width, tmp.height);

        bumpCtx.save();
        bumpCtx.filter = "blur(1.4px)";
        bumpCtx.drawImage(tmp, x, y, dw, dh);
        bumpCtx.restore();
      }

      // FRONT (u = 0.25 -> x = 512): Official #FD4449 PROX Mark debossed cleanly
      if (markImg) {
        const mh = 186;
        const mw = mh * (markImg.naturalWidth / Math.max(1, markImg.naturalHeight));
        stampDeboss(markImg, colC.width * 0.25, colC.height * 0.5, mw, mh);
      }

      // BACK (u = 0.75 -> x = 1536): Official #FD4449 PROXIMA SQUAD 1-line lettering debossed cleanly
      if (lineImg) {
        const lw = 760;
        const lh = lw * (lineImg.naturalHeight / Math.max(1, lineImg.naturalWidth));
        stampDeboss(lineImg, colC.width * 0.75, colC.height * 0.5, lw, lh);
      }

      // SIDE ACCENTS (u = 0.0 / 1.0 and u = 0.5): crisp architectural '+' crosshairs & EST. 2022 micro-deboss
      const drawSideDetail = (cx) => {
        colCtx.save();
        colCtx.fillStyle = subtleInk;
        colCtx.font = '600 26px "JetBrains Mono", monospace';
        colCtx.textAlign = "center";
        colCtx.textBaseline = "middle";
        colCtx.fillText("+   EST. 2022   +", cx, colC.height * 0.5);
        colCtx.restore();

        bumpCtx.save();
        bumpCtx.fillStyle = "#5A5A5A";
        bumpCtx.font = '600 26px "JetBrains Mono", monospace';
        bumpCtx.textAlign = "center";
        bumpCtx.textBaseline = "middle";
        bumpCtx.fillText("+   EST. 2022   +", cx, bumpC.height * 0.5);
        bumpCtx.restore();
      };
      drawSideDetail(colC.width * 0.5);
      // Wrap side detail cleanly across u=0 / u=1 seam
      drawSideDetail(0);
      drawSideDetail(colC.width);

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

    // DOM elements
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
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0.1, 5.2);

    const envMap = PX.gl && PX.gl.createStudioEnv ? PX.gl.createStudioEnv(renderer) : null;

    // Calibrated 4-point product photography lighting rig (illuminates both #1A1A1A charcoal & #F2F2ED white!)
    const hemi = new THREE.HemisphereLight(0xFFFDF8, 0x1A1822, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xFFF9F4, 1.55);
    keyLight.position.set(3.8, 4.6, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xDCE6FF, 0.72);
    fillLight.position.set(-4.4, 1.4, 3.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xFFFFFF, 1.15);
    rimLight.position.set(-2.5, 4.2, -5.0);
    scene.add(rimLight);

    const accentRim = new THREE.PointLight(0xFD4449, 0.62, 12);
    accentRim.position.set(3.2, -1.6, -2.6);
    scene.add(accentRim);

    // Subtle circular studio pedestal shadow ring below objects
    const floorCanvas = document.createElement("canvas");
    floorCanvas.width = 256; floorCanvas.height = 256;
    const fctx = floorCanvas.getContext("2d");
    const fg = fctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    fg.addColorStop(0, "rgba(0,0,0,0.55)");
    fg.addColorStop(0.55, "rgba(0,0,0,0.22)");
    fg.addColorStop(1, "rgba(0,0,0,0)");
    fctx.fillStyle = fg;
    fctx.fillRect(0, 0, 256, 256);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(floorCanvas),
      transparent: true,
      depthWrite: false
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), shadowMat);
    shadowPlane.rotation.x = -Math.PI * 0.5;
    shadowPlane.position.y = -1.46;
    scene.add(shadowPlane);

    // Subtle architectural turntable base hairline ring
    const ringGeo = new THREE.RingGeometry(1.38, 1.40, 72);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xFD4449, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    const baseRing = new THREE.Mesh(ringGeo, ringMat);
    baseRing.rotation.x = -Math.PI * 0.5;
    baseRing.position.y = -1.455;
    scene.add(baseRing);

    const pivot = new THREE.Group();
    scene.add(pivot);

    /* ---------- Build 3D T-Shirt ---------- */
    const cottonBump = createCottonBumpTexture();
    const shirtTexCtrl = createShirtTexture(null, null);

    const shirtTorsoMat = new THREE.MeshStandardMaterial({
      map: shirtTexCtrl.tex,
      bumpMap: cottonBump,
      bumpScale: 0.011,
      roughness: 0.86,
      metalness: 0.02,
      envMap,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide
    });
    const shirtPlainMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1A1A1A").convertSRGBToLinear(),
      bumpMap: cottonBump,
      bumpScale: 0.012,
      roughness: 0.87,
      metalness: 0.02,
      envMap,
      envMapIntensity: 0.32,
      side: THREE.DoubleSide
    });
    const innerDarkMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0D0D10").convertSRGBToLinear(),
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    const shirtGroup = new THREE.Group();
    shirtGroup.add(new THREE.Mesh(buildTorsoGeometry(), shirtTorsoMat));
    shirtGroup.add(new THREE.Mesh(buildCollarGeometry(), shirtPlainMat));
    shirtGroup.add(new THREE.Mesh(buildSleeveGeometry(-1), shirtPlainMat));
    shirtGroup.add(new THREE.Mesh(buildSleeveGeometry(1), shirtPlainMat));

    // Recessed inner neck back-patch + miniature woven red PROX neck label (visible when tilting forward!)
    const neckCap = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.24, 32, 1, true), innerDarkMat);
    neckCap.position.set(0, 0.88, 0);
    shirtGroup.add(neckCap);
    const neckTag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.075),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(C.accent).convertSRGBToLinear() })
    );
    neckTag.position.set(0, 0.91, -0.21);
    shirtGroup.add(neckTag);

    pivot.add(shirtGroup);

    /* ---------- Build 3D Silicone Wristband ---------- */
    const bandTexCtrl = createBandTextures(null, null);
    const { outerGeo: bandOuterGeo, bodyGeo: bandBodyGeo } = buildWristbandGeometries();

    const bandOuterMat = new THREE.MeshPhysicalMaterial({
      map: bandTexCtrl.colorTex,
      bumpMap: bandTexCtrl.bumpTex,
      bumpScale: 0.036,
      roughness: 0.50,
      metalness: 0.02,
      clearcoat: 0.28,
      clearcoatRoughness: 0.38,
      envMap,
      envMapIntensity: 0.55
    });
    const bandBodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#1A1A1A").convertSRGBToLinear(),
      roughness: 0.48,
      metalness: 0.02,
      clearcoat: 0.30,
      clearcoatRoughness: 0.35,
      envMap,
      envMapIntensity: 0.55
    });

    const bandGroup = new THREE.Group();
    bandGroup.add(new THREE.Mesh(bandBodyGeo, bandBodyMat));
    bandGroup.add(new THREE.Mesh(bandOuterGeo, bandOuterMat));
    // Slight natural studio angle so you immediately see the 3D thickness & hollow center
    bandGroup.rotation.x = 0.22;
    bandGroup.visible = false;
    pivot.add(bandGroup);

    // Load exact official brand transparent decals onto BOTH 3D models
    loadImg(cfg.decals.mark, (img) => {
      shirtTexCtrl.setImages(img, null);
      bandTexCtrl.setImages(img, null);
    });
    loadImg(cfg.decals.back2Line, (img) => {
      shirtTexCtrl.setImages(null, img);
    });
    loadImg(cfg.decals.band1Line, (img) => {
      bandTexCtrl.setImages(null, img);
    });

    /* ---------- Interactive State & 360° Free Orbit Controls ---------- */
    let activeItem = items[0];
    let activeColor = null;
    let activeSize = null;

    let yaw = 0.24, pitch = 0.08;
    let targetYaw = 0.24, targetPitch = 0.08;
    let velYaw = 0, velPitch = 0;
    let dragging = false, hasTarget = true;
    let lastX = 0, lastY = 0, lastInteract = -10;
    let camDist = 5.05, targetCamDist = 5.05;
    let curScale = 1.0, targetScale = 1.0;
    let switchPop = 1.0;

    function setCameraAngle(newYaw, newPitch, viewKey, silent) {
      // Shortest angular path around 360° so it never spins wildly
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
        const bodyHex = col.id === "white" ? "#ECECE6" : "#19191C";
        bandBodyMat.color.set(bodyHex).convertSRGBToLinear();
        bandOuterMat.roughness = col.id === "white" ? 0.56 : 0.48;
        bandBodyMat.roughness = col.id === "white" ? 0.54 : 0.46;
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
      shadowPlane.position.y = isBand ? -0.92 : -1.46;
      baseRing.position.y = isBand ? -0.915 : -1.455;
      targetCamDist = isBand ? 4.35 : 5.05;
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

      // Update 3 spec column headers
      (activeItem.specLabels || ["CHEST", "LENGTH", "SHOULDER"]).forEach((lbl, i) => {
        if (specLabels[i]) specLabels[i].textContent = lbl;
      });

      // Colorway selector (shown for Wristband 01: Black & White)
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

      // Rebuild size grid (6 cols for Tee XS-XXL, 3 cols for Band S/M - L/XL)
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

      setCameraAngle(isBand ? 0.34 : 0.22, isBand ? 0.28 : 0.08, "angle", true);
      if (!silent) PX.audio.blip(isBand ? 980 : 780, 0.06, 0.038);
    }

    // Build product switcher buttons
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

    // Camera preset buttons
    viewBtns.forEach((b) => {
      b.addEventListener("click", () => {
        const v = b.dataset.view;
        const isBand = activeItem.id === "band";
        if (v === "front") setCameraAngle(0, isBand ? 0.18 : 0.05, "front", false);
        else if (v === "back") setCameraAngle(Math.PI, isBand ? 0.18 : 0.06, "back", false);
        else setCameraAngle(isBand ? 0.42 : 0.36, isBand ? 0.32 : 0.12, "angle", false);
      });
    });

    if (flipBtn) {
      flipBtn.addEventListener("click", () => {
        // Flip smoothly 180° from current angle
        const norm = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const goingBack = norm < Math.PI * 0.5 || norm > Math.PI * 1.5;
        const isBand = activeItem.id === "band";
        setCameraAngle(goingBack ? Math.PI : 0, isBand ? 0.18 : 0.05, goingBack ? "back" : "front", false);
      });
    }

    // Studio zoom & reset micro-buttons (never hijacks page scroll wheel!)
    if (zoomInBtn) {
      zoomInBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist - 0.55, 2.8, 6.4);
        PX.audio.blip(920, 0.035, 0.025);
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        targetCamDist = clamp(targetCamDist + 0.55, 2.8, 6.4);
        PX.audio.blip(680, 0.035, 0.025);
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isBand = activeItem.id === "band";
        targetCamDist = isBand ? 4.35 : 5.05;
        setCameraAngle(isBand ? 0.34 : 0.22, isBand ? 0.28 : 0.08, "angle", false);
      });
    }

    // Discord Vote button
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
      velPitch = dy * 0.0085;
      yaw += velYaw;
      pitch = clamp(pitch + velPitch, -0.78, 0.88);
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

    /* ---------- Resize ---------- */
    function resize() {
      const w = stage.clientWidth || 500;
      const h = stage.clientHeight || 500;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    resize();
    PX.onResize(resize);

    /* ---------- Render Loop (visibility-gated 60 FPS) ---------- */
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
          pitch = clamp(pitch + velPitch, -0.78, 0.88);
          velYaw *= Math.pow(0.05, dt);
          velPitch *= Math.pow(0.05, dt);
          // Smooth gentle studio turntable rotation when idle
          if (!PX.reduced && time - lastInteract > 2.4) {
            yaw += dt * 0.24;
          }
        }
      }

      camDist = damp(camDist, targetCamDist, 7, dt);
      curScale = damp(curScale, targetScale, 8, dt);
      switchPop = damp(switchPop, 1.0, 9, dt);

      camera.position.z = camDist;
      camera.position.y = 0.06;
      camera.lookAt(0, 0, 0);

      pivot.rotation.y = yaw;
      pivot.rotation.x = pitch;
      pivot.position.y = Math.sin(time * 1.45) * 0.032;
      pivot.scale.setScalar(curScale * switchPop);
      baseRing.rotation.z = time * 0.12;

      renderer.render(scene, camera);
    }, (vis) => {
      if (vis) resize();
    });
  };
})();
