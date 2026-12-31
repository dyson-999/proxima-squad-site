/* =====================================================================
   PROXIMA SQUAD — Section 08: Pixel-Shear Wave CTA Shader,
   Footer Rising 3D Brand Emblem, Interactive Wavy Contour Card,
   and Squad Pass PNG Generator Modal
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp } = PX.m;
  const C = PX.C;

  /* ===================================================================
     08A — MONOCHROME PIXEL-SHEAR WAVE CTA SHADER (#ECECE8 -> #09090C)
     =================================================================== */
  PX.initCTA = function () {
    const section = PX.$("#join");
    const canvas = PX.$("#ctaGL");
    if (!section) return;

    const cfg = PX.cfg.cta;
    const tagEl = PX.$("#ctaTag");
    const titleEl = PX.$("#ctaTitle");
    const bodyEl = PX.$("#ctaBody");
    const btnsEl = PX.$("#ctaButtons");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) titleEl.textContent = cfg.title;
    if (bodyEl) bodyEl.textContent = cfg.body;

    // Hanging dark action buttons anchored beneath card bottom-left
    if (btnsEl) {
      btnsEl.innerHTML = "";
      cfg.buttons.forEach((b) => {
        const el = PX.el(b.action ? "button" : "a", "btn btn--rail btn--dark",
          `<span>${b.label}</span><b class="btn__arrow">${b.primary ? "↗" : "→"}</b>`);
        if (b.action === "pass") {
          el.type = "button";
          el.addEventListener("click", () => PX.openPassModal && PX.openPassModal());
        } else if (b.action === "duel") {
          el.type = "button";
          el.addEventListener("click", () => PX.openDuelModal && PX.openDuelModal());
        } else {
          el.href = b.href || "#";
          if (b.primary) { el.target = "_blank"; el.rel = "noopener"; }
          else if (b.href && b.href.startsWith("#")) {
            el.addEventListener("click", (e) => { e.preventDefault(); PX.scrollToId(b.href.slice(1)); });
          }
        }
        btnsEl.appendChild(el);
      });
    }

    if (!canvas || !window.THREE) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(PX.dpr(2));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    /* Interactive 256-node Spring-Wave Liquid Physics Simulation (Cursor-Driven) */
    const N = 256;
    const h = new Float32Array(N);
    const v = new Float32Array(N);
    const wake = new Float32Array(N);
    const lD = new Float32Array(N);
    const rD = new Float32Array(N);
    const texBytes = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      texBytes[i * 4] = 128;
      texBytes[i * 4 + 1] = 0;
      texBytes[i * 4 + 2] = 0;
      texBytes[i * 4 + 3] = 255;
    }

    const waveTex = new THREE.DataTexture(texBytes, N, 1, THREE.RGBAFormat);
    waveTex.magFilter = THREE.LinearFilter;
    waveTex.minFilter = THREE.LinearFilter;
    waveTex.wrapS = THREE.ClampToEdgeWrapping;
    waveTex.wrapT = THREE.ClampToEdgeWrapping;
    waveTex.generateMipmaps = false;
    waveTex.needsUpdate = true;

    const ptr = { x: 0.5, y: 0.5, vx: 0, vy: 0, active: 0, lastX: 0.5, lastY: 0.5, inside: false };

    function injectSplash(nx, strength, radiusNodes) {
      const center = Math.round(clamp(nx, 0, 1) * (N - 1));
      const rad = radiusNodes || 10;
      for (let i = Math.max(0, center - rad); i <= Math.min(N - 1, center + rad); i++) {
        const dist = Math.abs(i - center) / rad;
        const falloff = Math.cos(dist * Math.PI * 0.5);
        const f2 = falloff * falloff;
        v[i] += strength * f2;
        wake[i] = Math.min(0.6, wake[i] + Math.min(0.35, Math.abs(strength) * 14) * f2);
      }
    }

    function updatePointerFromEvent(e, isClick) {
      const r = section.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const nx = clamp((e.clientX - r.left) / r.width, 0, 1);
      const ny = clamp(1 - (e.clientY - r.top) / r.height, 0, 1); // 0 = bottom, 1 = top (matches GLSL vUv.y)
      if (!ptr.inside) {
        ptr.lastX = nx;
        ptr.lastY = ny;
        ptr.inside = true;
      }
      const dx = nx - ptr.lastX;
      const dy = ny - ptr.lastY;
      ptr.vx = dx;
      ptr.vy = dy;
      ptr.x = nx;
      ptr.y = ny;
      ptr.lastX = nx;
      ptr.lastY = ny;
      ptr.active = 1;

      if (isClick) {
        injectSplash(nx, -0.018, 34);
        return;
      }
      const speed = Math.hypot(dx * 1.4, dy);
      if (speed > 0.002) {
        // Calm, heavy-liquid response: only a gentle broad swell follows the cursor near the horizon
        const prox = Math.exp(-Math.pow((ny - 0.48) / 0.22, 2));
        const push = clamp(dy * 0.12 - Math.abs(dx) * 0.05, -0.006, 0.006);
        injectSplash(nx, push * prox, 30);
      }
    }

    section.addEventListener("pointermove", (e) => updatePointerFromEvent(e, false), { passive: true });
    section.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest("a, button")) return;
      updatePointerFromEvent(e, true);
    }, { passive: true });
    section.addEventListener("pointerleave", () => { ptr.inside = false; });

    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uScroll: { value: 0 },
      uPtr: { value: new THREE.Vector2(0.5, 0.5) },
      uPtrActive: { value: 0 },
      uWaveTex: { value: waveTex }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uTime;
        uniform vec2 uRes;
        uniform float uScroll;
        uniform vec2 uPtr;
        uniform float uPtrActive;
        uniform sampler2D uWaveTex;
        varying vec2 vUv;

        float hash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        // Smooth 3-tap filtered sample of the spring physics DataTexture
        vec3 samplePhysics(float x) {
          float dx = 1.0 / 256.0;
          vec3 a = texture2D(uWaveTex, vec2(clamp(x - dx, 0.0, 1.0), 0.5)).rgb;
          vec3 b = texture2D(uWaveTex, vec2(clamp(x, 0.0, 1.0), 0.5)).rgb;
          vec3 c = texture2D(uWaveTex, vec2(clamp(x + dx, 0.0, 1.0), 0.5)).rgb;
          return a * 0.25 + b * 0.5 + c * 0.25;
        }

        // Silky domain-warped liquid internal flow inside the obsidian fluid
        float liquidFlow(vec2 p, float t) {
          vec2 q = vec2(
            sin(p.x * 2.4 + t * 0.55) + cos(p.y * 3.1 - t * 0.42),
            cos(p.x * 2.1 - t * 0.48) + sin(p.y * 2.8 + t * 0.36)
          );
          vec2 r = p + q * 0.34;
          return 0.5 + 0.5 * sin(r.x * 3.4 + r.y * 2.6 + t * 0.4);
        }

        void main() {
          vec3 colPaper  = vec3(0.9255, 0.9255, 0.9098); // #ECECE8
          vec3 colDark   = vec3(0.0353, 0.0353, 0.0471); // #09090C
          vec3 colSilk   = vec3(0.105, 0.108, 0.135);    // Glossy obsidian caustic sheen
          vec3 colAccent = vec3(0.9922, 0.2667, 0.2863); // #FD4449 Proxima Red

          // Read live spring-physics height, velocity energy, and cursor wake
          vec3 phys = samplePhysics(vUv.x);
          float springH = (phys.r - 0.5) * 0.3;
          float energy  = phys.g;
          float wakeG   = phys.b;

          // Estimate local surface slope for realistic specular light reflection along curved waves
          float dx = 1.0 / 90.0;
          float hL = (samplePhysics(vUv.x - dx).r - 0.5) * 0.3;
          float hR = (samplePhysics(vUv.x + dx).r - 0.5) * 0.3;
          float slope = (hR - hL) * 10.0;

          // Gentle ambient ocean swell + live cursor spring wave + soft magnetic pull near pointer
          float ambient = 0.024 * sin(vUv.x * 3.6 + uTime * 0.38)
                        + 0.008 * sin(vUv.x * 7.4 - uTime * 0.55);
          float baseLine = 0.49 - (uScroll - 0.5) * 0.09;

          // Soft ferrofluid attraction when hovering near the liquid horizon
          float ptrDistX = (vUv.x - uPtr.x) * (uRes.x / max(1.0, uRes.y));
          float ptrPullY = clamp(uPtr.y - baseLine, -0.14, 0.14);
          float magPull  = exp(-ptrDistX * ptrDistX * 6.0) * ptrPullY * 0.1 * uPtrActive;

          float surfaceY = baseLine + ambient + springH + magPull;
          float dist = vUv.y - surfaceY;

          // Razor-smooth anti-aliased liquid edge (zero blocky pixels)
          float px = 1.5 / max(1.0, uRes.y);
          float inLiquid = smoothstep(px, -px, dist);

          // Glossy moving obsidian fluid interior (subsurface silk currents + cursor swirl)
          vec2 aspectUv = vec2(vUv.x * (uRes.x / max(1.0, uRes.y)), vUv.y);
          vec2 ptrAspect = vec2(uPtr.x * (uRes.x / max(1.0, uRes.y)), uPtr.y);
          float dPtr = length(aspectUv - ptrAspect);
          float ptrGlow = exp(-dPtr * dPtr * 18.0) * uPtrActive;

          float flow1 = liquidFlow(aspectUv * 1.9 + vec2(0.0, springH * 2.4), uTime);
          float flow2 = liquidFlow(aspectUv * 3.2 - vec2(uTime * 0.12, springH * 3.6), uTime * 0.8);
          float caustic = pow(flow1 * flow2, 1.35);

          // Depth shading: glossy light-catching near the crest, deep obsidian below
          float depthFade = exp(-max(0.0, -dist) * 4.2);
          vec3 liquidCol = mix(colDark, colSilk, caustic * (0.42 + 0.45 * depthFade));
          // Subtle metallic crest sheen driven by wave curvature
          float crestSheen = smoothstep(0.045, 0.0, abs(dist)) * clamp(abs(slope) * 0.6 + energy * 0.8, 0.0, 1.0);
          liquidCol += vec3(0.22, 0.22, 0.26) * crestSheen * 0.55;
          // Warm crimson subsurface reflection near disturbed waves & cursor
          liquidCol = mix(liquidCol, colAccent * 0.35, (wakeG * 0.12 + ptrGlow * 0.08) * depthFade);

          // Clean soft contact shadow cast onto the #ECECE8 paper just above the liquid curve
          float paperRimShadow = exp(-max(0.0, dist) * 90.0) * 0.03;
          vec3 skyCol = colPaper - vec3(paperRimShadow);

          vec3 col = mix(skyCol, liquidCol, inLiquid);

          // Silky glowing #FD4449 liquid meniscus highlight tracing the exact curved wave rim
          float rimLine = exp(-abs(dist) * 420.0);
          float rimPower = clamp(0.7 + wakeG * 0.25 + ptrGlow * 0.1, 0.0, 1.0);
          col = mix(col, colAccent, rimLine * rimPower);

          // Fine crisp paper/analog micro-grain
          float grain = (hash(vUv * uRes + fract(uTime) * 317.0) - 0.5) * 0.014;
          col += grain;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

    function resize() {
      const r = section.getBoundingClientRect();
      renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
      uniforms.uRes.value.set(Math.max(1, r.width), Math.max(1, r.height));
    }
    resize();
    PX.onResize(resize);

    PX.addTicker(section, (time, dt) => {
      const r = section.getBoundingClientRect();
      const scrollP = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
      const stepScale = Math.min(2.0, dt * 60);

      // Step 1: Spring-damper physics on each liquid surface node
      const tension = 0.03 * stepScale;
      const dampF = Math.pow(0.9, stepScale);
      for (let i = 0; i < N; i++) {
        v[i] += -tension * h[i];
        v[i] *= dampF;
        h[i] += v[i] * stepScale;
        h[i] = clamp(h[i], -0.09, 0.09);
        wake[i] = damp(wake[i], 0, 1.6, dt);
      }

      // Step 2: Coupled wave propagation left & right across neighbors (4 smooth passes)
      const spread = 0.22;
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < N; i++) {
          if (i > 0) {
            lD[i] = spread * (h[i] - h[i - 1]);
            v[i - 1] += lD[i] * stepScale * 0.5;
          }
          if (i < N - 1) {
            rD[i] = spread * (h[i] - h[i + 1]);
            v[i + 1] += rD[i] * stepScale * 0.5;
          }
        }
        for (let i = 0; i < N; i++) {
          if (i > 0) h[i - 1] += lD[i] * 0.22;
          if (i < N - 1) h[i + 1] += rD[i] * 0.22;
        }
      }

      // Smooth edge damping so reflections stay silky at screen borders
      h[0] *= 0.9; h[N - 1] *= 0.9;

      // Pack spring height, velocity energy, and cursor wake into DataTexture
      for (let i = 0; i < N; i++) {
        texBytes[i * 4]     = Math.round(clamp(0.5 + h[i], 0, 1) * 255);
        texBytes[i * 4 + 1] = Math.round(clamp(Math.abs(v[i]) * 18, 0, 1) * 255);
        texBytes[i * 4 + 2] = Math.round(clamp(wake[i], 0, 1) * 255);
      }
      waveTex.needsUpdate = true;

      ptr.active = damp(ptr.active, ptr.inside ? 1 : 0, 4.5, dt);
      uniforms.uTime.value = time;
      uniforms.uScroll.value = scrollP;
      uniforms.uPtr.value.set(ptr.x, ptr.y);
      uniforms.uPtrActive.value = ptr.active;
      renderer.render(scene, camera);
    });
  };

  /* ===================================================================
     08B — FOOTER: RISING 3D BRAND EMBLEM + WAVY CONTOUR CARD + PASS MODAL
     =================================================================== */
  PX.initFooter = function () {
    const footer = PX.$("#footer");
    if (!footer) return;
    const cfg = PX.cfg.footer;

    const coordsEl = PX.$("#footerCoords");
    const colsEl = PX.$("#footerCols");
    const legalEl = PX.$("#footerLegal");
    const passKicker = PX.$("#passKicker");
    const passTitle = PX.$("#passTitle");
    const passCta = PX.$("#passCta");

    if (coordsEl) coordsEl.textContent = PX.cfg.brand.coords + " // EST. " + PX.cfg.brand.est;
    if (legalEl) legalEl.textContent = cfg.legal;
    if (passKicker) passKicker.textContent = cfg.passCard.kicker;
    if (passTitle) passTitle.textContent = cfg.passCard.title;
    if (passCta) passCta.textContent = cfg.passCard.cta;

    // 3 link columns
    if (colsEl) {
      colsEl.innerHTML = "";
      cfg.columns.forEach((col) => {
        const div = PX.el("div", "footer__col");
        const linksHtml = col.links.map((l) => {
          const ext = l.href.startsWith("http") ? ' target="_blank" rel="noopener"' : "";
          return `<li><a href="${l.href}"${ext}>${l.label}</a></li>`;
        }).join("");
        div.innerHTML = `<h4 class="mono">[ ${col.title} ]</h4><ul>${linksHtml}</ul>`;
        colsEl.appendChild(div);
      });
      // Smooth scroll (or modal trigger) for internal footer links
      PX.$$("a[href^='#']", colsEl).forEach((a) => {
        a.addEventListener("click", (e) => {
          const id = a.getAttribute("href").slice(1);
          if (id === "duel") {
            e.preventDefault();
            if (PX.openDuelModal) PX.openDuelModal();
            return;
          }
          if (id === "ask") {
            e.preventDefault();
            if (PX.openAskModal) PX.openAskModal();
            return;
          }
          if (id && document.getElementById(id)) {
            e.preventDefault();
            PX.scrollToId(id);
          }
        });
      });
    }

    /* ---------- Rising 3D Brand-Colored Emblem (#footerGL) ---------- */
    const fCanvas = PX.$("#footerGL");
    if (fCanvas && window.THREE && PX.gl) {
      const renderer = new THREE.WebGLRenderer({ canvas: fCanvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(PX.dpr(2));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
      camera.position.set(0, 0.15, 6.2);

      const envMap = PX.gl.createStudioEnv(renderer);
      PX.gl.addStudioLights(scene);

      const mat = PX.gl.createBrandMaterial(envMap);
      const emblem = PX.gl.buildEmblemGroup(mat, { height: 2.95, depth: 0.42, bevelSize: 0.052, bevelThickness: 0.058 });
      const pivot = new THREE.Group();
      pivot.add(emblem);
      scene.add(pivot);

      function resizeF() {
        const r = fCanvas.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
      }
      resizeF();
      PX.onResize(resizeF);

      let rise = 0;
      PX.addTicker(footer, (time, dt) => {
        const rect = footer.getBoundingClientRect();
        const targetRise = clamp((window.innerHeight - rect.top) / (window.innerHeight * 0.85));
        rise = damp(rise, targetRise, 5, dt);

        // Emblem rises smoothly from below the baseline as footer enters view
        pivot.position.y = (rise - 1) * 2.2 - 0.18 + Math.sin(time * 1.1) * 0.05;
        pivot.rotation.y = time * 0.45 + PX.state.mouse.sx * 0.45;
        pivot.rotation.x = -0.14 - PX.state.mouse.sy * 0.18;
        renderer.render(scene, camera);
      });
    }

    /* ---------- Audio-Reactive Wavy-Contour Wireframe Card (#waveCanvas) ---------- */
    const waveCard = PX.$("#waveCard");
    const waveCanvas = PX.$("#waveCanvas");
    if (waveCard && waveCanvas) {
      const wCtx = waveCanvas.getContext("2d");
      let hoverAmp = 0, isHover = false, contourPhase = 0;
      waveCard.addEventListener("pointerenter", () => {
        isHover = true;
        if (PX.audio && PX.audio.hover) PX.audio.hover();
      });
      waveCard.addEventListener("pointerleave", () => { isHover = false; });
      waveCard.addEventListener("click", () => PX.openPassModal && PX.openPassModal());

      PX.addTicker(footer, (time, dt) => {
        const { d, cw, ch } = PX.fitCanvas(waveCanvas, 2);
        hoverAmp = damp(hoverAmp, isHover ? 1 : 0, 6, dt);
        const m = PX.audio && PX.audio.meter ? PX.audio.meter : { level: 0, bass: 0, high: 0, pulse: 0, bins: null };
        contourPhase += dt * (1.0 + hoverAmp * 1.1 + m.level * 1.6 + m.pulse * 0.9);

        wCtx.save();
        wCtx.scale(d, d);
        wCtx.fillStyle = "#0D0D11";
        wCtx.fillRect(0, 0, cw, ch);

        const rows = 20, cols = 42;
        for (let r = 0; r < rows; r++) {
          const v = r / (rows - 1);
          const yBase = ch * (0.14 + v * 0.68);
          const band = m.bins ? m.bins[r] : m.level;
          const isAccent = r === 7 || r === 8;
          const rowBoost = band * (isAccent ? 22 : 13) + m.pulse * (isAccent ? 12 : 6);

          wCtx.beginPath();
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            const x = u * cw;
            const env = Math.sin(u * Math.PI);
            const wave =
              Math.sin(u * 8.5 + contourPhase + v * 3.2) * (10 + hoverAmp * 9 + rowBoost) * env +
              Math.cos(u * 14.0 - contourPhase * 0.72 + v * 5.0) * (5 + hoverAmp * 5 + m.high * 9 + m.pulse * 5) * env;
            const y = yBase + wave;
            if (c === 0) wCtx.moveTo(x, y); else wCtx.lineTo(x, y);
          }

          if (isAccent) {
            const alpha = Math.min(1, 0.55 + hoverAmp * 0.35 + m.level * 0.42 + m.pulse * 0.25);
            wCtx.strokeStyle = `rgba(253, 68, 73, ${alpha.toFixed(2)})`;
            wCtx.lineWidth = 1.5 + m.level * 0.9 + m.pulse * 0.6;
            if (m.level > 0.08 || m.pulse > 0.1) {
              wCtx.shadowColor = "rgba(253, 68, 73, 0.75)";
              wCtx.shadowBlur = 6 + m.level * 12 + m.pulse * 8;
            }
          } else {
            const alpha = Math.min(0.65, 0.1 + v * 0.16 + band * 0.26 + m.pulse * 0.12);
            wCtx.strokeStyle = `rgba(236, 236, 232, ${alpha.toFixed(2)})`;
            wCtx.lineWidth = 0.9 + band * 0.45;
            wCtx.shadowBlur = 0;
          }
          wCtx.stroke();
          wCtx.shadowBlur = 0;
        }

        // Subtle dark gradient scrim at bottom so card typography reads cleanly
        const scrim = wCtx.createLinearGradient(0, ch * 0.45, 0, ch);
        scrim.addColorStop(0, "rgba(13,13,17,0)");
        scrim.addColorStop(1, "rgba(13,13,17,0.92)");
        wCtx.fillStyle = scrim;
        wCtx.fillRect(0, ch * 0.45, cw, ch * 0.55);

        wCtx.restore();
      });
    }

    /* ---------- Footer Interactive Black Hole Singularity Wordmark (Exact Back-of-Tee Font) ---------- */
    const pCanvas = PX.$("#particleWordmark");
    if (pCanvas) {
      const pCtx = pCanvas.getContext("2d");
      const img1 = new Image();
      const img2 = new Image();
      img1.src = "assets/merch/proxima-squad-1line.png";
      img2.src = "assets/merch/proxima-squad-2line.png";

      let particles = [];
      let shockwaves = []; // { x, y, r, maxR, alpha }
      let lastLayoutKey = "";
      const bh = {
        x: -9999, y: -9999, tx: -9999, ty: -9999,
        active: false, alpha: 0,
        holding: false, charge: 0, // 0..1 supermassive collapse charge while holding click
        spin: 0
      };

      function buildParticles(cw, ch) {
        const useTwoLine = cw < 680;
        const srcImg = useTwoLine ? img2 : img1;
        if (!srcImg.complete || !srcImg.naturalWidth) return;

        const key = `${Math.round(cw)}x${Math.round(ch)}:${useTwoLine ? 2 : 1}`;
        if (key === lastLayoutKey && particles.length) return;
        lastLayoutKey = key;

        const padX = Math.max(12, cw * 0.025);
        const padY = Math.max(18, ch * 0.16);
        const availW = Math.max(40, cw - padX * 2);
        const availH = Math.max(30, ch - padY * 2);
        const aspect = srcImg.naturalWidth / srcImg.naturalHeight;
        let drawW = availW;
        let drawH = drawW / aspect;
        if (drawH > availH) {
          drawH = availH;
          drawW = drawH * aspect;
        }
        const ox = (cw - drawW) * 0.5;
        const oy = (ch - drawH) * 0.5;

        const off = document.createElement("canvas");
        const sw = Math.max(80, Math.round(cw));
        const sh = Math.max(40, Math.round(ch));
        off.width = sw;
        off.height = sh;
        const octx = off.getContext("2d", { willReadFrequently: true });
        octx.clearRect(0, 0, sw, sh);
        octx.drawImage(srcImg, ox, oy, drawW, drawH);
        const data = octx.getImageData(0, 0, sw, sh).data;

        let opaqueCount = 0;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] > 110) opaqueCount++;
        }
        const target = cw < 680 ? 1800 : 3100;
        const step = Math.max(2, Math.round(Math.sqrt(Math.max(1, opaqueCount) / target)));

        const next = [];
        for (let y = 0; y < sh; y += step) {
          for (let x = 0; x < sw; x += step) {
            const a = data[(y * sw + x) * 4 + 3];
            if (a > 115) {
              const hx = x + (Math.random() - 0.5) * step * 0.42;
              const hy = y + (Math.random() - 0.5) * step * 0.42;
              next.push({
                hx, hy,
                x: hx + (Math.random() - 0.5) * 24,
                y: hy + (Math.random() - 0.5) * 24,
                vx: 0, vy: 0,
                sz: Math.max(1.35, step * 0.5) * (0.86 + Math.random() * 0.28),
                ph: Math.random() * Math.PI * 2,
                mass: 0.8 + Math.random() * 0.45
              });
            }
          }
        }
        particles = next;
      }

      function onImgLoad() {
        const r = pCanvas.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) buildParticles(r.width, r.height);
      }
      img1.addEventListener("load", onImgLoad);
      img2.addEventListener("load", onImgLoad);

      function updateBHPointer(clientX, clientY) {
        const r = pCanvas.getBoundingClientRect();
        bh.tx = clientX - r.left;
        bh.ty = clientY - r.top;
        if (!bh.active) {
          bh.x = bh.tx;
          bh.y = bh.ty;
        }
        bh.active = true;
      }

      function triggerSupernova(x, y, power) {
        const burstR = 165 + power * 155;
        const burstR2 = burstR * burstR;
        const impulse = 11 + power * 15;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = p.x - x;
          const dy = p.y - y;
          const d2 = dx * dx + dy * dy;
          if (d2 < burstR2) {
            const dist = Math.sqrt(d2) || 1;
            const fall = 1 - dist / burstR;
            const f = (0.35 + fall * fall) * impulse / p.mass;
            const nx = dx / dist;
            const ny = dy / dist;
            // Relativistic radial ejection + rotational slingshot
            p.vx += nx * f - ny * f * 0.35 + (Math.random() - 0.5) * 3.2;
            p.vy += ny * f + nx * f * 0.35 + (Math.random() - 0.5) * 3.2;
          }
        }
        shockwaves.push({ x, y, r: 10, maxR: burstR * 0.92, alpha: 0.95 });
        if (PX.audio && PX.audio.ready && power > 0.35) PX.audio.ready();
        else if (PX.audio && PX.audio.click) PX.audio.click(1.18);
      }

      pCanvas.addEventListener("pointermove", (e) => updateBHPointer(e.clientX, e.clientY), { passive: true });
      pCanvas.addEventListener("pointerleave", () => {
        if (bh.holding) {
          triggerSupernova(bh.x, bh.y, bh.charge);
          bh.holding = false;
        }
        bh.active = false;
      });
      pCanvas.addEventListener("pointerdown", (e) => {
        updateBHPointer(e.clientX, e.clientY);
        bh.holding = true;
        if (PX.audio && PX.audio.menu) PX.audio.menu(true);
      }, { passive: true });
      window.addEventListener("pointerup", () => {
        if (bh.holding) {
          triggerSupernova(bh.x, bh.y, Math.max(0.25, bh.charge));
          bh.holding = false;
        }
      });

      PX.onResize(() => {
        lastLayoutKey = "";
        const r = pCanvas.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) buildParticles(r.width, r.height);
      });

      // Draw faint spacetime coordinate fabric warped inward by Black Hole gravitational lensing
      function drawSpacetimeGrid(ctx, cw, ch, gx, gy, strength) {
        const cols = 22;
        const rows = 6;
        const wellR = 175 + bh.charge * 110;
        const warpPx = (24 + bh.charge * 34) * strength;

        function warpPt(x, y) {
          if (strength < 0.01) return [x, y];
          const dx = gx - x;
          const dy = gy - y;
          const dist = Math.hypot(dx, dy) + 18;
          const pull = Math.exp(-(dist * dist) / (wellR * wellR * 0.72)) * warpPx;
          return [x + (dx / dist) * pull, y + (dy / dist) * pull];
        }

        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.032 + strength * 0.035).toFixed(3)})`;
        ctx.lineWidth = 1;

        for (let r = 1; r < rows; r++) {
          const y0 = (r / rows) * ch;
          ctx.beginPath();
          for (let s = 0; s <= 40; s++) {
            const [wx, wy] = warpPt((s / 40) * cw, y0);
            if (s === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }
        for (let c = 1; c < cols; c++) {
          const x0 = (c / cols) * cw;
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const [wx, wy] = warpPt(x0, (s / 18) * ch);
            if (s === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }
      }

      // Draw Gargantua-style Schwarzschild Event Horizon + Relativistic Photon Ring
      function drawBlackHole(ctx, x, y, alpha, charge, spin) {
        if (alpha < 0.02) return;
        const horizonR = 11 + charge * 12;
        const photonR = horizonR + 4 + charge * 3;
        const haloR = photonR * (3.4 + charge * 1.4);

        ctx.save();
        ctx.globalAlpha = alpha;

        // 1. Relativistic accretion corona glow (Proxima Red -> hot amber)
        const corona = ctx.createRadialGradient(x, y, horizonR * 0.85, x, y, haloR);
        corona.addColorStop(0, "rgba(255, 232, 210, 0.72)");
        corona.addColorStop(0.22, "rgba(253, 68, 73, 0.48)");
        corona.addColorStop(0.55, "rgba(253, 68, 73, 0.12)");
        corona.addColorStop(1, "rgba(9, 9, 12, 0)");
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(x, y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // 2. Tilted swirling relativistic accretion disc band (Interstellar look)
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.22 + Math.sin(spin * 0.4) * 0.06);
        ctx.scale(1, 0.34);
        ctx.strokeStyle = `rgba(255, 198, 168, ${(0.45 + charge * 0.4).toFixed(2)})`;
        ctx.lineWidth = 2.2 + charge * 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, photonR * 1.75, spin, spin + Math.PI * 1.55);
        ctx.stroke();
        ctx.strokeStyle = `rgba(253, 68, 73, ${(0.6 + charge * 0.35).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, photonR * 2.25, -spin * 1.3, -spin * 1.3 + Math.PI * 1.2);
        ctx.stroke();
        ctx.restore();

        // 3. Pitch-black Schwarzschild Event Horizon void
        ctx.fillStyle = "#040407";
        ctx.beginPath();
        ctx.arc(x, y, horizonR, 0, Math.PI * 2);
        ctx.fill();

        // 4. Razor-sharp glowing Einstein Photon Ring right around the event horizon
        ctx.strokeStyle = "#FFF1E6";
        ctx.lineWidth = 1.35 + charge * 0.7;
        ctx.shadowColor = "#FD4449";
        ctx.shadowBlur = 10 + charge * 14;
        ctx.beginPath();
        ctx.arc(x, y, horizonR + 1.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.restore();
      }

      PX.addTicker(footer, (time, dt) => {
        const { d, cw, ch } = PX.fitCanvas(pCanvas, 2);
        if (!particles.length) buildParticles(cw, ch);
        if (!particles.length) return;

        const stepS = Math.min(2, dt * 60);
        bh.x = damp(bh.x, bh.tx, 14, dt);
        bh.y = damp(bh.y, bh.ty, 14, dt);
        bh.alpha = damp(bh.alpha, bh.active ? 1 : 0, 7, dt);
        bh.charge = damp(bh.charge, bh.holding ? 1 : 0, bh.holding ? 2.4 : 6, dt);
        bh.spin += dt * (2.6 + bh.charge * 5.2);

        // Gravitational parameters: smooth orbital capture around Event Horizon
        const gravR = (cw < 680 ? 115 : 175) + bh.charge * 135;
        const gravR2 = gravR * gravR;
        const orbitR = 24 + bh.charge * 16; // Equilibrium photon-sphere orbit radius
        const springBase = 0.055 * stepS;
        const fric = Math.pow(0.895, stepS);

        pCtx.save();
        pCtx.scale(d, d);
        pCtx.clearRect(0, 0, cw, ch);

        // 1. Spacetime curvature grid bending into the Black Hole
        drawSpacetimeGrid(pCtx, cw, ch, bh.x, bh.y, bh.alpha);

        // 2. Update & draw star-particles with Keplerian orbital swirl + relativistic blackbody heating
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          let inWell = 0;

          if (bh.alpha > 0.05) {
            const dx = bh.x - p.x;
            const dy = bh.y - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < gravR2 && d2 > 0.25) {
              const dist = Math.sqrt(d2);
              const t = 1 - dist / gravR;
              inWell = t;
              const nx = dx / dist;
              const ny = dy / dist;
              // Tangential vector (counter-clockwise relativistic orbital spin)
              const tx = -ny;
              const ty = nx;

              // Pull inward toward the photon-sphere orbit, gently deflect right at the Event Horizon so particles orbit!
              const massMul = (1.0 + bh.charge * 2.15) * bh.alpha / p.mass;
              const radialForce = dist > orbitR
                ? (t * t * 1.65 * massMul)
                : (-((orbitR - dist) / orbitR) * 1.85 * massMul);
              const orbitalSpin = (0.95 + t * 2.35) * t * massMul;

              p.vx += (nx * radialForce + tx * orbitalSpin) * stepS;
              p.vy += (ny * radialForce + ty * orbitalSpin) * stepS;
            }
          }

          // Home restoring gravity weakens inside the event horizon well, then smoothly reforms PROXIMA SQUAD
          const homePull = springBase * (1 - inWell * (0.62 + bh.charge * 0.28));
          p.vx += (p.hx - p.x) * homePull;
          p.vy += (p.hy - p.y) * homePull;
          p.vx *= fric;
          p.vy *= fric;
          p.x += p.vx * stepS;
          p.y += p.vy * stepS;

          const spd = Math.hypot(p.vx, p.vy);
          const heat = Math.min(1, spd * 0.11 + inWell * 0.55);
          const breathe = 0.28 * Math.sin(time * 2.0 + p.ph);

          // Blackbody relativistic heating: Proxima Red (#FD4449) -> Accretion Amber -> White-Hot Photon Sphere
          let col;
          if (heat > 0.62) {
            const k = (heat - 0.62) / 0.38;
            col = `rgb(255, ${Math.round(168 + k * 84)}, ${Math.round(108 + k * 138)})`;
          } else if (heat > 0.18) {
            const k = (heat - 0.18) / 0.44;
            col = `rgb(254, ${Math.round(68 + k * 100)}, ${Math.round(73 + k * 35)})`;
          } else {
            col = "#FD4449";
          }

          // Spaghettification: fast orbiting particles stretch into crisp light-streaks along velocity
          if (spd > 2.2) {
            pCtx.strokeStyle = col;
            pCtx.lineWidth = p.sz * 0.95;
            pCtx.beginPath();
            pCtx.moveTo(p.x, p.y);
            pCtx.lineTo(p.x - p.vx * 1.45, p.y - p.vy * 1.45);
            pCtx.stroke();
          } else {
            const sz = p.sz * (1 + heat * 0.25);
            pCtx.fillStyle = col;
            pCtx.fillRect(p.x + breathe - sz * 0.5, p.y - sz * 0.5, sz, sz);
          }
        }

        // 3. Expanding Einstein Lensing Supernova shockwaves on click release
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 6.5) + dt * 140;
          sw.alpha = damp(sw.alpha, 0, 4.8, dt);
          if (sw.alpha < 0.02 || sw.r >= sw.maxR) {
            shockwaves.splice(i, 1);
            continue;
          }
          pCtx.strokeStyle = `rgba(255, 224, 206, ${(sw.alpha * 0.72).toFixed(2)})`;
          pCtx.lineWidth = 1.8 * sw.alpha + 0.6;
          pCtx.beginPath();
          pCtx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
          pCtx.stroke();

          pCtx.strokeStyle = `rgba(253, 68, 73, ${(sw.alpha * 0.55).toFixed(2)})`;
          pCtx.lineWidth = 3.2 * sw.alpha;
          pCtx.beginPath();
          pCtx.arc(sw.x, sw.y, sw.r * 0.88, 0, Math.PI * 2);
          pCtx.stroke();
        }

        // 4. Render the Event Horizon & Photon Ring right on top of the orbital vortex
        drawBlackHole(pCtx, bh.x, bh.y, bh.alpha, bh.charge, bh.spin);

        pCtx.restore();
      });
    }

    /* ---------- Verified Squad Pass PNG Generator Modal (Live via Prox Morgan) ---------- */
    const passModal = PX.$("#passModal");
    const passForm = PX.$("#passForm");
    const passCanvas = PX.$("#passCanvas");
    const pfLookup = PX.$("#pfLookup");
    const pfVerifyBtn = PX.$("#pfVerifyBtn");
    const pfStatus = PX.$("#pfStatus");
    const pfMatches = PX.$("#pfMatches");
    const pfLockedCard = PX.$("#pfLockedCard");
    const pfLockedBadge = PX.$("#pfLockedBadge");
    const pfCallsignVal = PX.$("#pfCallsignVal");
    const pfRankVal = PX.$("#pfRankVal");
    const pfStatsVal = PX.$("#pfStatsVal");
    const pfGame = PX.$("#pfGame");
    const pfRegion = PX.$("#pfRegion");
    const pfDownload = PX.$("#pfDownload");
    const pfActionAlt = PX.$("#pfActionAlt");
    const pmSerial = PX.$("#pmSerial");
    const pfQrBtns = PX.$$("#pfQrModes button");
    const pfScanBanner = PX.$("#pfScanBanner");
    const pfScanTitle = PX.$("#pfScanTitle");
    const pfScanSub = PX.$("#pfScanSub");
    const pfScanJoin = PX.$("#pfScanJoin");

    if (pfScanJoin && PX.cfg.links && PX.cfg.links.discord) {
      pfScanJoin.href = PX.cfg.links.discord;
    }

    function populateSelect(sel, opts) {
      if (!sel) return;
      sel.innerHTML = (opts || []).map((o) => `<option value="${o}">${o}</option>`).join("");
    }
    function populateGameSelect(sel, games, nonGames) {
      if (!sel) return;
      sel.innerHTML = "";
      if (Array.isArray(games) && games.length) {
        const g1 = document.createElement("optgroup");
        g1.label = "Games";
        games.forEach((name) => {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          g1.appendChild(opt);
        });
        sel.appendChild(g1);
      }
      if (Array.isArray(nonGames) && nonGames.length) {
        const g2 = document.createElement("optgroup");
        g2.label = "Non-Gaming / Hangout";
        nonGames.forEach((name) => {
          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          g2.appendChild(opt);
        });
        sel.appendChild(g2);
      }
    }
    populateGameSelect(pfGame, PX.cfg.pass.games, PX.cfg.pass.nonGames);
    populateSelect(pfRegion, PX.cfg.pass.regions);

    let verifiedMember = null;
    let loadedAvatarImg = null;
    let avatarLoadToken = 0;
    let qrMode = "verify"; // "verify" (live check + Discord join) | "discord" (direct invite)

    function setStatus(text, tone) {
      if (!pfStatus) return;
      pfStatus.textContent = text;
      pfStatus.classList.remove("is-ok", "is-err");
      if (tone === "ok") pfStatus.classList.add("is-ok");
      if (tone === "err") pfStatus.classList.add("is-err");
    }

    function syncLockedUi() {
      const v = !!verifiedMember;
      if (pfLockedCard) pfLockedCard.classList.toggle("is-verified", v);
      if (pfLockedBadge) pfLockedBadge.textContent = v ? "● VERIFIED BY PROX MORGAN" : "○ UNVERIFIED GUEST";
      if (pfCallsignVal) {
        pfCallsignVal.textContent = v
          ? `${verifiedMember.callsign} (${verifiedMember.handle})`
          : "CAMP VISITOR";
      }
      if (pfRankVal) {
        pfRankVal.textContent = v ? verifiedMember.rank : "UNRANKED";
      }
      if (pfStatsVal) {
        pfStatsVal.textContent = v
          ? `${verifiedMember.voiceTime} · $${Number(verifiedMember.bounty || 100).toLocaleString("en-US")} · ${verifiedMember.streak}d streak`
          : "-- · $0";
      }
      if (pfDownload) {
        const sp = pfDownload.querySelector("span") || pfDownload;
        sp.textContent = v ? "Download Verified PNG" : "Download Guest PNG";
      }
      if (pfActionAlt) {
        const sp = pfActionAlt.querySelector("span") || pfActionAlt;
        sp.textContent = v ? "Switch Member" : "Join Discord ↗";
      }
    }

    function redrawPass() {
      if (!passCanvas) return;
      const serial = verifiedMember ? verifiedMember.serial : "PRX-GUEST-0000";
      if (pmSerial) pmSerial.textContent = serial;
      PX.art.drawPass(passCanvas, {
        verified: !!verifiedMember,
        callsign: verifiedMember ? verifiedMember.callsign : "CAMP VISITOR",
        handle: verifiedMember ? verifiedMember.handle : "",
        serverRole: verifiedMember ? verifiedMember.serverRole : "VISITOR PASS",
        rank: verifiedMember ? verifiedMember.rank : "Camp Visitor",
        nextRank: verifiedMember ? verifiedMember.nextRank : null,
        rankProgress: verifiedMember ? verifiedMember.rankProgress : 0,
        voiceTime: verifiedMember ? verifiedMember.voiceTime : "--",
        bounty: verifiedMember ? verifiedMember.bounty : 0,
        streak: verifiedMember ? verifiedMember.streak : 0,
        joined: verifiedMember ? verifiedMember.joined : "",
        online: verifiedMember ? !!verifiedMember.online : false,
        avatarImg: verifiedMember ? loadedAvatarImg : null,
        qrMode,
        game: pfGame ? pfGame.value : "Valorant",
        region: pfRegion ? pfRegion.value : "Sri Lanka",
        serial
      });
    }

    pfQrBtns.forEach((b) => {
      b.addEventListener("click", () => {
        qrMode = b.dataset.qr === "discord" ? "discord" : "verify";
        pfQrBtns.forEach((el) => el.classList.toggle("is-active", el.dataset.qr === qrMode));
        redrawPass();
        PX.audio.blip(qrMode === "verify" ? 1020 : 840, 0.04, 0.03);
      });
    });

    function applyVerifiedMember(member) {
      verifiedMember = member;
      loadedAvatarImg = null;
      const myToken = ++avatarLoadToken;

      // Auto-select member's currently played Discord game if available
      if (pfGame && member && member.playing) {
        const playingClean = String(member.playing).trim();
        const opts = Array.from(pfGame.options);
        const hit = opts.find((o) => o.value.toLowerCase() === playingClean.toLowerCase());
        if (hit) {
          pfGame.value = hit.value;
        } else if (playingClean.length >= 2 && playingClean.length <= 28) {
          let customOpt = pfGame.querySelector("option[data-live-game]");
          if (!customOpt) {
            customOpt = document.createElement("option");
            customOpt.setAttribute("data-live-game", "1");
            pfGame.insertBefore(customOpt, pfGame.firstChild);
          }
          customOpt.value = playingClean;
          customOpt.textContent = playingClean;
          pfGame.value = playingClean;
        }
      }

      syncLockedUi();
      redrawPass();

      const avatarSrc = member && (member.avatarProxy || "");
      if (avatarSrc) {
        const img = new Image();
        img.onload = () => {
          if (myToken !== avatarLoadToken) return;
          loadedAvatarImg = img;
          redrawPass();
        };
        img.src = avatarSrc;
      }
    }

    function renderMatches(matches) {
      if (!pfMatches) return;
      if (!Array.isArray(matches) || matches.length <= 1) {
        pfMatches.innerHTML = "";
        pfMatches.hidden = true;
        return;
      }
      pfMatches.innerHTML = "";
      matches.forEach((m, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pass-match" + (idx === 0 ? " is-active" : "");

        if (m.avatarProxy) {
          const av = document.createElement("img");
          av.src = m.avatarProxy;
          av.alt = "";
          av.loading = "lazy";
          btn.appendChild(av);
        } else {
          btn.appendChild(document.createElement("span"));
        }

        const nameWrap = document.createElement("span");
        nameWrap.className = "pass-match__name";
        const bEl = document.createElement("b");
        bEl.textContent = String(m.callsign || "Outlaw");
        const smEl = document.createElement("small");
        smEl.className = "mono";
        smEl.textContent = String(m.handle || "");
        nameWrap.appendChild(bEl);
        nameWrap.appendChild(smEl);
        btn.appendChild(nameWrap);

        const rankEl = document.createElement("span");
        rankEl.className = "pass-match__rank mono";
        rankEl.textContent = String(m.rank || "Camp Drifter");
        btn.appendChild(rankEl);

        btn.addEventListener("click", () => {
          PX.$$(".pass-match", pfMatches).forEach((el) => el.classList.remove("is-active"));
          btn.classList.add("is-active");
          applyVerifiedMember(m);
          setStatus(`Verified ${m.callsign} (${m.handle}) · Bot rank & stats locked.`, "ok");
          PX.audio.blip(1180, 0.05, 0.035);
        });
        pfMatches.appendChild(btn);
      });
      pfMatches.hidden = false;
    }

    function clearMember() {
      verifiedMember = null;
      loadedAvatarImg = null;
      avatarLoadToken++;
      if (pfMatches) { pfMatches.innerHTML = ""; pfMatches.hidden = true; }
      if (pfScanBanner) pfScanBanner.hidden = true;
      if (pfLookup) { pfLookup.value = ""; pfLookup.focus(); }
      setStatus("Already in Proxima Squad Discord? Enter your username or server nickname to verify & lock your real Callsign, Bot Rank & stats.", "");
      syncLockedUi();
      redrawPass();
    }

    async function lookupMember() {
      const q = ((pfLookup && pfLookup.value) || "").trim().replace(/^@+/, "").trim();
      if (q.length < 2) {
        setStatus("Enter at least 2 characters of your Discord username or server nickname.", "err");
        return;
      }
      if (pfVerifyBtn) pfVerifyBtn.disabled = true;
      if (pfScanBanner) pfScanBanner.hidden = true;
      setStatus("Checking Proxima Squad Discord via Prox Morgan...", "");
      if (pfMatches) { pfMatches.innerHTML = ""; pfMatches.hidden = true; }

      try {
        const endpoint = (PX.cfg.pass && PX.cfg.pass.memberEndpoint) || "/api/member";
        const r = await fetch(`${endpoint}?q=${encodeURIComponent(q)}`, { cache: "no-store" });
        const data = await r.json().catch(() => null);
        if (!r.ok || !data || !data.ok) {
          setStatus((data && data.error) || "Could not verify right now. Make sure Prox Morgan is online.", "err");
          return;
        }
        if (!data.found || !data.member) {
          verifiedMember = null;
          loadedAvatarImg = null;
          syncLockedUi();
          redrawPass();
          setStatus(`No Discord member matching "${q}". Check spelling or join Discord first.`, "err");
          PX.audio.blip(340, 0.06, 0.03);
          return;
        }

        applyVerifiedMember(data.member);
        renderMatches(data.matches || []);
        const extra = (data.matches && data.matches.length > 1) ? ` (${data.matches.length} matches, pick yours below)` : "";
        setStatus(`✓ Verified ${data.member.callsign} (${data.member.handle})${extra}`, "ok");
        if (PX.audio.ready) PX.audio.ready();
        else PX.audio.blip(1320, 0.07, 0.04);
      } catch (_) {
        setStatus("Verification offline. Check your connection or try again shortly.", "err");
      } finally {
        if (pfVerifyBtn) pfVerifyBtn.disabled = false;
      }
    }

    if (passForm) {
      passForm.addEventListener("submit", (e) => {
        e.preventDefault();
        lookupMember();
      });
    }

    [pfGame, pfRegion].forEach((el) => {
      if (el) el.addEventListener("change", redrawPass);
    });

    if (pfActionAlt) {
      pfActionAlt.addEventListener("click", () => {
        if (verifiedMember) {
          clearMember();
          PX.audio.blip(780, 0.045, 0.03);
        } else {
          window.open(PX.cfg.links.discord, "_blank", "noopener");
          PX.audio.blip(1040, 0.05, 0.035);
        }
      });
    }

    if (pfDownload && passCanvas) {
      pfDownload.addEventListener("click", () => {
        redrawPass();
        const slug = (verifiedMember ? verifiedMember.callsign : "guest")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "member";
        const link = document.createElement("a");
        link.download = `proxima-squad-pass-${slug}.png`;
        link.href = passCanvas.toDataURL("image/png");
        link.click();
        if (PX.audio.ready) PX.audio.ready();
        else PX.audio.blip(1480, 0.08, 0.045);
      });
    }

    syncLockedUi();

    PX.openPassModal = function () {
      redrawPass();
      if (PX.openModal && passModal) PX.openModal(passModal);
      if (pfLookup && !verifiedMember) setTimeout(() => pfLookup.focus(), 120);
      if (PX.audio.menu) PX.audio.menu(true);
      else PX.audio.blip(1040, 0.05, 0.04);
    };

    /* ---------- Auto-Verify Scanned QR Serial (?pass=PRX-XXXX-XXXX) ---------- */
    PX.verifyPassBySerial = async function (rawSerial) {
      const serial = String(rawSerial || "").trim().toUpperCase();
      if (!serial) return;

      if (pfScanBanner) {
        pfScanBanner.hidden = false;
        pfScanBanner.classList.remove("is-invalid");
      }
      if (pfScanTitle) pfScanTitle.textContent = `● VERIFYING SERIAL ${serial}...`;
      if (pfScanSub) pfScanSub.textContent = "Checking live with Prox Morgan on Proxima Squad Discord...";
      if (PX.openModal && passModal) PX.openModal(passModal);
      redrawPass();

      try {
        const endpoint = (PX.cfg.pass && PX.cfg.pass.memberEndpoint) || "/api/member";
        const r = await fetch(`${endpoint}?serial=${encodeURIComponent(serial)}`, { cache: "no-store" });
        const data = await r.json().catch(() => null);
        if (!r.ok || !data || !data.ok) {
          if (pfScanBanner) pfScanBanner.classList.add("is-invalid");
          if (pfScanTitle) pfScanTitle.textContent = "✕ VERIFICATION UNAVAILABLE";
          if (pfScanSub) pfScanSub.textContent = (data && data.error) || "Prox Morgan could not be reached right now.";
          return;
        }
        if (!data.found || !data.member) {
          verifiedMember = null;
          loadedAvatarImg = null;
          syncLockedUi();
          redrawPass();
          if (pfScanBanner) pfScanBanner.classList.add("is-invalid");
          if (pfScanTitle) pfScanTitle.textContent = `✕ PASS NOT RECOGNIZED (${serial})`;
          if (pfScanSub) pfScanSub.textContent = "This serial does not match an active Proxima Squad member, or they have left the server.";
          return;
        }

        applyVerifiedMember(data.member);
        if (pfLookup) pfLookup.value = data.member.callsign || "";
        if (pfScanBanner) pfScanBanner.classList.remove("is-invalid");
        if (pfScanTitle) pfScanTitle.textContent = "✓ AUTHENTIC PROXIMA SQUAD PASS · VERIFIED LIVE";
        if (pfScanSub) {
          const liveNote = data.member.online ? "Currently online in Discord" : "Verified active server member";
          pfScanSub.textContent = `${data.member.callsign} (${data.member.handle}) · ${data.member.rank} · ${data.member.voiceTime} in VC · ${liveNote}.`;
        }
        setStatus(`✓ QR Serial ${serial} verified live via Prox Morgan.`, "ok");
      } catch (_) {
        if (pfScanBanner) pfScanBanner.classList.add("is-invalid");
        if (pfScanTitle) pfScanTitle.textContent = "✕ VERIFICATION OFFLINE";
        if (pfScanSub) pfScanSub.textContent = "Could not reach Prox Morgan right now. You can still join Proxima Squad Discord below.";
      }
    };
  };
})();
