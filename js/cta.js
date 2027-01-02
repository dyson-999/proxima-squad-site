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
          else if (b.href === "#intro") {
            el.addEventListener("click", (e) => {
              e.preventDefault();
              if (PX.warpToTop) PX.warpToTop();
              else PX.scrollToId("intro");
            });
          } else if (b.href && b.href.startsWith("#")) {
            el.addEventListener("click", (e) => { e.preventDefault(); PX.scrollToId(b.href.slice(1)); });
          }
        }
        btnsEl.appendChild(el);
      });
    }

    if (!canvas || !window.THREE) return;

    function mountCtaGL() {
    const renderer = PX.createWebGL
      ? PX.createWebGL(canvas, { antialias: false, powerPreference: "default" })
      : (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "default" }); } catch (_) { canvas.classList.add("is-gl-lost"); return null; } })();
    if (!renderer) return;
    renderer.setPixelRatio(PX.glDpr ? PX.glDpr() : PX.dpr(1.5));
    const ctaGuard = PX.guardWebGL ? PX.guardWebGL(canvas, (lost) => {
      if (!lost && waveTex) waveTex.needsUpdate = true;
    }) : { isLost: () => false };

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
      if (!ctaGuard.isLost()) renderer.render(scene, camera);
    });
    }

    if (PX.lazyMount) PX.lazyMount(section, mountCtaGL, "700px 0px 700px 0px");
    else mountCtaGL();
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
          if (id === "proxima") {
            e.preventDefault();
            if (PX.openProximaModal) PX.openProximaModal();
            return;
          }
          if (id && document.getElementById(id)) {
            e.preventDefault();
            PX.scrollToId(id);
          }
        });
      });
    }

    /* ---------- Rising 3D Brand-Colored Emblem (#footerGL, Lazy-Mounted) ---------- */
    const fCanvas = PX.$("#footerGL");
    function mountFooterGL() {
      const fRenderer = (fCanvas && window.THREE && PX.gl)
        ? (PX.createWebGL
          ? PX.createWebGL(fCanvas, { antialias: true, alpha: true, powerPreference: "default" })
          : (() => { try { return new THREE.WebGLRenderer({ canvas: fCanvas, antialias: true, alpha: true, powerPreference: "default" }); } catch (_) { fCanvas.classList.add("is-gl-lost"); return null; } })())
        : null;
      if (!fRenderer) return;
      const renderer = fRenderer;
      renderer.setPixelRatio(PX.glDpr ? PX.glDpr() : PX.dpr(1.5));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.96;
      const footGuard = PX.guardWebGL ? PX.guardWebGL(fCanvas) : { isLost: () => false };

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
        if (!footGuard.isLost()) renderer.render(scene, camera);
      });
    }
    if (fCanvas && window.THREE && PX.gl) {
      if (PX.lazyMount) PX.lazyMount(footer, mountFooterGL, "700px 0px 700px 0px");
      else mountFooterGL();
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

    /* ---------- Footer Interactive Relativistic Black Hole & Supernova Wordmark (Exact Back-of-Tee Font) ---------- */
    const pCanvas = PX.$("#particleWordmark");
    if (pCanvas) {
      const pCtx = pCanvas.getContext("2d");
      const img1 = new Image();
      const img2 = new Image();
      img1.src = "assets/merch/proxima-squad-1line.png";
      img2.src = "assets/merch/proxima-squad-2line.png";

      let particles = [];
      let bgStars = [];
      let shockwaves = []; // { x, y, r, maxR, alpha, flash, angle }
      let ejecta = [];     // High-energy supernova plasma sparks
      let lastLayoutKey = "";
      const bh = {
        x: -9999, y: -9999, tx: -9999, ty: -9999,
        active: false, alpha: 0,
        holding: false, charge: 0,
        novaCool: 0, // Disables black hole pull during supernova blast so explosion travels cleanly!
        spin: 0,
        tilt: -0.24  // Gargantua accretion disk inclination angle
      };

      function buildParticles(cw, ch) {
        const useTwoLine = cw < 680;
        const srcImg = useTwoLine ? img2 : img1;
        if (!srcImg.complete || !srcImg.naturalWidth) return;

        const key = `${Math.round(cw)}x${Math.round(ch)}:${useTwoLine ? 2 : 1}`;
        if (key === lastLayoutKey && particles.length) return;
        lastLayoutKey = key;

        // Deep-space background stars (physically bent by Einstein gravitational lensing!)
        const starCount = cw < 680 ? 55 : 110;
        bgStars = Array.from({ length: starCount }, () => ({
          x: Math.random() * cw,
          y: Math.random() * ch,
          r: 0.45 + Math.random() * 0.95,
          a: 0.16 + Math.random() * 0.42,
          ph: Math.random() * Math.PI * 2
        }));

        const padX = Math.max(12, cw * 0.025);
        const padY = Math.max(20, ch * 0.17);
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
        const target = cw < 680 ? 1850 : 3200;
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
                x: hx, y: hy,
                vx: 0, vy: 0,
                sz: Math.max(1.25, step * 0.46) * (0.85 + Math.random() * 0.3),
                ph: Math.random() * Math.PI * 2,
                mass: 0.8 + Math.random() * 0.45,
                heat: 0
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
        const pwr = clamp(power, 0.3, 1.0);
        // Disable black hole gravity briefly so the supernova wave cleanly expands across the wordmark!
        bh.novaCool = 1.15 + pwr * 0.55;
        bh.charge = 0;

        const burstR = 190 + pwr * 210;
        const burstR2 = burstR * burstR;
        const impulse = 8.5 + pwr * 12.5;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = p.x - x;
          const dy = p.y - y;
          const d2 = dx * dx + dy * dy;
          if (d2 < burstR2) {
            const dist = Math.sqrt(d2) || 1;
            const fall = 1 - dist / burstR;
            const f = (0.3 + fall * fall) * impulse / p.mass;
            const nx = dx / dist;
            const ny = dy / dist;
            p.vx = nx * f - ny * f * 0.18 + (Math.random() - 0.5) * 2.4;
            p.vy = ny * f + nx * f * 0.18 + (Math.random() - 0.5) * 2.4;
            p.heat = Math.min(1, p.heat + 0.55 + fall * 0.45);
          }
        }

        // Spawn incandescent supernova ejecta filaments
        const sparkCount = Math.round(48 + pwr * 56);
        for (let i = 0; i < sparkCount; i++) {
          const ang = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
          const spd = (3.5 + Math.random() * 9.5) * (0.7 + pwr * 0.65);
          ejecta.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 1.0,
            decay: 0.75 + Math.random() * 0.9,
            sz: 0.9 + Math.random() * 1.5,
            hue: Math.random() // 0 = white-cyan core, 1 = crimson nebula shell
          });
        }

        shockwaves.push({
          x, y,
          r: 8,
          maxR: burstR * 1.05,
          alpha: 1.0,
          flash: 1.0,
          pwr,
          angle: bh.tilt + Math.PI * 0.5
        });

        if (PX.audio && PX.audio.ready) PX.audio.ready();
        else if (PX.audio && PX.audio.click) PX.audio.click(1.22);
      }

      pCanvas.addEventListener("pointermove", (e) => updateBHPointer(e.clientX, e.clientY), { passive: true });
      pCanvas.addEventListener("pointerleave", () => {
        if (bh.holding) {
          triggerSupernova(bh.x, bh.y, Math.max(0.45, bh.charge));
          bh.holding = false;
        }
        bh.active = false;
      });
      pCanvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        updateBHPointer(e.clientX, e.clientY);
        bh.holding = true;
        bh.novaCool = 0;
        if (PX.audio && PX.audio.menu) PX.audio.menu(true);
      });
      window.addEventListener("pointerup", () => {
        if (bh.holding) {
          triggerSupernova(bh.x, bh.y, Math.max(0.45, bh.charge));
          bh.holding = false;
        }
      });

      PX.onResize(() => {
        lastLayoutKey = "";
        const r = pCanvas.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) buildParticles(r.width, r.height);
      });

      // 1. Background starfield + subtle spacetime grid bent via Einstein Ring Gravitational Lensing
      function drawLensedSpace(ctx, cw, ch, gx, gy, strength, charge, time) {
        const einsteinR = (22 + charge * 20) * strength;
        const einsteinR2 = einsteinR * einsteinR;

        // Faint warped spacetime fabric
        const cols = 20, rows = 5;
        const wellR = 140 + charge * 90;
        const warpPx = (16 + charge * 24) * strength;
        function warpGrid(x, y) {
          if (strength < 0.01) return [x, y];
          const dx = gx - x, dy = gy - y;
          const dist = Math.hypot(dx, dy) + 16;
          const pull = Math.exp(-(dist * dist) / (wellR * wellR * 0.65)) * warpPx;
          return [x + (dx / dist) * pull, y + (dy / dist) * pull];
        }
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.025 + strength * 0.025).toFixed(3)})`;
        ctx.lineWidth = 1;
        for (let r = 1; r < rows; r++) {
          const y0 = (r / rows) * ch;
          ctx.beginPath();
          for (let s = 0; s <= 36; s++) {
            const [wx, wy] = warpGrid((s / 36) * cw, y0);
            if (s === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }
        for (let c = 1; c < cols; c++) {
          const x0 = (c / cols) * cw;
          ctx.beginPath();
          for (let s = 0; s <= 14; s++) {
            const [wx, wy] = warpGrid(x0, (s / 14) * ch);
            if (s === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        }

        // Real Einstein-ring lensed background stars (apparent position shifts radially outward around shadow!)
        for (let i = 0; i < bgStars.length; i++) {
          const st = bgStars[i];
          let sx = st.x, sy = st.y, boost = 0;
          if (strength > 0.02) {
            const dx = st.x - gx;
            const dy = st.y - gy;
            const d = Math.hypot(dx, dy);
            if (d < 10 + charge * 8) continue; // Occluded behind Event Horizon shadow
            if (d < 180) {
              // Real thin-lens equation: theta_img = theta + theta_E^2 / theta
              const shift = Math.min(28, einsteinR2 / Math.max(12, d));
              sx += (dx / d) * shift;
              sy += (dy / d) * shift;
              boost = clamp(shift / 16, 0, 1);
            }
          }
          const tw = 0.72 + 0.28 * Math.sin(time * 2.2 + st.ph);
          ctx.fillStyle = boost > 0.35
            ? `rgba(255, 224, 200, ${Math.min(0.95, st.a + boost * 0.45).toFixed(2)})`
            : `rgba(236, 236, 244, ${(st.a * tw).toFixed(2)})`;
          ctx.fillRect(sx, sy, st.r + boost * 0.7, st.r + boost * 0.7);
        }
      }

      // 2. Scientifically Styled Gargantua Black Hole:
      //    - Gravitationally lensed upper & lower back-disk arches
      //    - Asymmetric Doppler relativistic beaming (left approaching = blazing blue-white/gold, right receding = deep crimson)
      //    - Pitch-black Schwarzschild shadow + ISCO inner dark gap + crisp asymmetric Photon Ring
      function drawGargantuaBack(ctx, x, y, alpha, charge, spin, tilt) {
        if (alpha < 0.02) return;
        const rs = 12 + charge * 11;        // Schwarzschild shadow radius
        const photonR = rs * 1.18;          // Photon sphere ring
        const diskInner = rs * 1.48;        // ISCO (Innermost Stable Circular Orbit)
        const diskOuter = rs * (3.15 + charge * 0.75);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(tilt);

        // Soft gravitational ambient halo (asymmetric Doppler beamed: brighter on left approaching side)
        const halo = ctx.createRadialGradient(-rs * 0.45, 0, rs * 0.6, 0, 0, diskOuter * 1.55);
        halo.addColorStop(0, "rgba(255, 235, 210, 0.36)");
        halo.addColorStop(0.32, "rgba(253, 68, 73, 0.24)");
        halo.addColorStop(0.7, "rgba(180, 28, 36, 0.07)");
        halo.addColorStop(1, "rgba(9, 9, 12, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, diskOuter * 1.55, 0, Math.PI * 2);
        ctx.fill();

        // Subtle relativistic polar jets when charging supermassive collapse
        if (charge > 0.08) {
          const jetH = rs * (3.5 + charge * 5.2);
          const jGrad = ctx.createLinearGradient(0, -jetH, 0, jetH);
          jGrad.addColorStop(0, "rgba(255, 220, 200, 0)");
          jGrad.addColorStop(0.42, `rgba(253, 68, 73, ${(0.28 * charge).toFixed(2)})`);
          jGrad.addColorStop(0.5, `rgba(255, 244, 232, ${(0.52 * charge).toFixed(2)})`);
          jGrad.addColorStop(0.58, `rgba(253, 68, 73, ${(0.28 * charge).toFixed(2)})`);
          jGrad.addColorStop(1, "rgba(255, 220, 200, 0)");
          ctx.fillStyle = jGrad;
          ctx.beginPath();
          ctx.moveTo(-2.2 * charge, -jetH);
          ctx.lineTo(2.2 * charge, -jetH);
          ctx.lineTo(0.8, 0);
          ctx.lineTo(2.2 * charge, jetH);
          ctx.lineTo(-2.2 * charge, jetH);
          ctx.lineTo(-0.8, 0);
          ctx.closePath();
          ctx.fill();
        }

        // Gravitationally Lensed Upper & Lower Accretion Arches (back of disk bent OVER & UNDER the shadow!)
        const archGrad = ctx.createLinearGradient(-photonR * 1.8, 0, photonR * 1.8, 0);
        archGrad.addColorStop(0, "rgba(255, 248, 235, 0.92)");   // Doppler blueshifted approaching edge
        archGrad.addColorStop(0.35, "rgba(255, 174, 118, 0.78)");
        archGrad.addColorStop(0.72, "rgba(253, 68, 73, 0.52)");
        archGrad.addColorStop(1, "rgba(145, 20, 28, 0.28)");     // Doppler redshifted receding edge

        // Upper lensed arch (bending over top of event horizon)
        for (let k = 0; k < 4; k++) {
          const rA = photonR + k * (2.1 + charge * 0.9);
          ctx.strokeStyle = archGrad;
          ctx.globalAlpha = alpha * (0.72 - k * 0.16);
          ctx.lineWidth = Math.max(0.8, 2.3 - k * 0.45);
          ctx.beginPath();
          ctx.arc(0, 0, rA, Math.PI * 1.04, Math.PI * 1.96);
          ctx.stroke();
        }
        // Secondary lower mirror arch (bending under bottom of event horizon)
        for (let k = 0; k < 3; k++) {
          const rB = photonR + k * (1.7 + charge * 0.6);
          ctx.strokeStyle = archGrad;
          ctx.globalAlpha = alpha * (0.48 - k * 0.14);
          ctx.lineWidth = Math.max(0.7, 1.7 - k * 0.4);
          ctx.beginPath();
          ctx.arc(0, 0, rB, Math.PI * 0.08, Math.PI * 0.92);
          ctx.stroke();
        }

        // Back half of equatorial accretion disk (behind the shadow)
        ctx.save();
        ctx.scale(1, 0.26);
        for (let k = 0; k < 6; k++) {
          const frac = k / 5;
          const rD = diskInner + frac * (diskOuter - diskInner);
          ctx.strokeStyle = archGrad;
          ctx.globalAlpha = alpha * (0.65 - frac * 0.42);
          ctx.lineWidth = 2.6 - frac * 1.3;
          ctx.beginPath();
          ctx.arc(0, 0, rD, Math.PI, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Pitch-black Schwarzschild Event Horizon Shadow + ISCO falloff
        ctx.globalAlpha = alpha;
        const shadowG = ctx.createRadialGradient(0, 0, rs * 0.82, 0, 0, photonR * 1.04);
        shadowG.addColorStop(0, "#020204");
        shadowG.addColorStop(0.85, "#040407");
        shadowG.addColorStop(1, "rgba(4, 4, 7, 0)");
        ctx.fillStyle = shadowG;
        ctx.beginPath();
        ctx.arc(0, 0, photonR * 1.04, 0, Math.PI * 2);
        ctx.fill();

        // Razor-sharp asymmetric Einstein Photon Ring (brightest on Doppler-boosted left edge!)
        const ringG = ctx.createLinearGradient(-photonR, 0, photonR, 0);
        ringG.addColorStop(0, "#FFFFFF");
        ringG.addColorStop(0.4, "#FFD2A8");
        ringG.addColorStop(0.75, "#FD4449");
        ringG.addColorStop(1, "rgba(180, 32, 42, 0.6)");
        ctx.strokeStyle = ringG;
        ctx.lineWidth = 1.35 + charge * 0.55;
        ctx.shadowColor = "rgba(253, 68, 73, 0.85)";
        ctx.shadowBlur = 8 + charge * 10;
        ctx.beginPath();
        ctx.arc(0, 0, rs + 1.1, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.restore();
      }

      // Front half of the equatorial accretion disk crossing IN FRONT of the black hole shadow!
      function drawGargantuaFront(ctx, x, y, alpha, charge, spin, tilt) {
        if (alpha < 0.02) return;
        const rs = 12 + charge * 11;
        const diskInner = rs * 1.42;
        const diskOuter = rs * (3.15 + charge * 0.75);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        ctx.scale(1, 0.26);

        const frontGrad = ctx.createLinearGradient(-diskOuter, 0, diskOuter, 0);
        frontGrad.addColorStop(0, "rgba(255, 252, 245, 0.98)");
        frontGrad.addColorStop(0.32, "rgba(255, 190, 128, 0.92)");
        frontGrad.addColorStop(0.68, "rgba(253, 68, 73, 0.68)");
        frontGrad.addColorStop(1, "rgba(128, 18, 26, 0.26)");

        // Layered glowing plasma filaments sweeping across the front of the event horizon
        for (let k = 0; k < 7; k++) {
          const frac = k / 6;
          const rD = diskInner + frac * (diskOuter - diskInner);
          const wobble = Math.sin(spin * (1.8 - frac * 0.7) + k * 1.7) * 0.14;
          ctx.strokeStyle = frontGrad;
          ctx.globalAlpha = alpha * (0.92 - frac * 0.52);
          ctx.lineWidth = (3.4 - frac * 1.9) * (1 + charge * 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, rD, 0.04 + wobble * 0.3, Math.PI - 0.04 + wobble * 0.3);
          ctx.stroke();
        }
        ctx.restore();
      }

      PX.addTicker(footer, (time, dt) => {
        const { d, cw, ch } = PX.fitCanvas(pCanvas, 2);
        if (!particles.length) buildParticles(cw, ch);
        if (!particles.length) return;

        const stepS = Math.min(2, dt * 60);
        bh.x = damp(bh.x, bh.tx, 13, dt);
        bh.y = damp(bh.y, bh.ty, 13, dt);
        if (bh.novaCool > 0) bh.novaCool = Math.max(0, bh.novaCool - dt);
        const bhVisible = bh.active && bh.novaCool <= 0.15;
        bh.alpha = damp(bh.alpha, bhVisible ? 1 : 0, bh.novaCool > 0 ? 18 : 7, dt);
        bh.charge = damp(bh.charge, (bh.holding && bh.novaCool <= 0) ? 1 : 0, bh.holding ? 2.2 : 7, dt);
        bh.spin += dt * (2.2 + bh.charge * 4.2);

        const gravR = (cw < 680 ? 105 : 155) + bh.charge * 110;
        const gravR2 = gravR * gravR;
        const iscoR = 22 + bh.charge * 16; // Tightly hugs the real ISCO accretion disk!
        const cosT = Math.cos(bh.tilt);
        const sinT = Math.sin(bh.tilt);
        const springBase = 0.048 * stepS;
        const fric = Math.pow(0.905, stepS);

        pCtx.save();
        pCtx.scale(d, d);
        pCtx.clearRect(0, 0, cw, ch);

        // 1. Lensed starfield + curved spacetime grid
        drawLensedSpace(pCtx, cw, ch, bh.x, bh.y, bh.alpha, bh.charge, time);

        // 2. Gargantua back disk, lensed arches, Schwarzschild shadow & photon ring
        drawGargantuaBack(pCtx, bh.x, bh.y, bh.alpha, bh.charge, bh.spin, bh.tilt);

        // 3. Star-particles with elliptical Keplerian accretion orbits & Doppler beaming
        const gravOn = bh.alpha > 0.05 && bh.novaCool <= 0.05;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          let inWell = 0;
          let doppler = 0; // +1 approaching left side (hot white-gold), -1 receding right side (deep crimson)

          if (gravOn) {
            const dx = bh.x - p.x;
            const dy = bh.y - p.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < gravR2 && d2 > 0.25) {
              const dist = Math.sqrt(d2);
              const t = 1 - dist / gravR;
              inWell = t;

              // Project into tilted Gargantua disk plane so captured particles form a sleek flat-ish accretion swirl
              const rx = -dx * cosT - dy * sinT;
              const ry =  dx * sinT - dy * cosT;
              doppler = clamp(-rx / Math.max(18, iscoR * 1.8), -1, 1);

              const nx = dx / dist;
              const ny = dy / dist;
              const tx = -ny;
              const ty = nx;

              const massMul = (0.78 + bh.charge * 1.55) * bh.alpha / p.mass;
              // Keplerian v ~ 1/sqrt(r), gentle smooth capture without chaotic flinging
              const radial = dist > iscoR
                ? (t * t * 1.15 * massMul)
                : (-((iscoR - dist) / iscoR) * 1.65 * massMul);
              const swirl = (0.55 + Math.sqrt(t) * 1.25) * t * massMul;
              // Subtle vertical flattening toward disk plane near ISCO
              const flatten = -ry * 0.016 * t * massMul;

              p.vx += (nx * radial + tx * swirl - sinT * flatten) * stepS;
              p.vy += (ny * radial + ty * swirl + cosT * flatten) * stepS;
            }
          }

          // Home restoring pull: suspended briefly during supernova so explosion expands cleanly!
          const novaHold = bh.novaCool > 0.35 ? 0.14 : 1.0;
          const homePull = springBase * novaHold * (1 - inWell * (0.68 + bh.charge * 0.24));
          p.vx += (p.hx - p.x) * homePull;
          p.vy += (p.hy - p.y) * homePull;
          p.vx *= fric;
          p.vy *= fric;

          // Cap max speed cleanly so streaks stay razor-fine and astrophysically graceful
          const spd = Math.hypot(p.vx, p.vy);
          if (spd > 11.5) {
            const sc = 11.5 / spd;
            p.vx *= sc;
            p.vy *= sc;
          }
          p.x += p.vx * stepS;
          p.y += p.vy * stepS;

          const targetHeat = clamp(spd * 0.095 + inWell * (0.42 + doppler * 0.38), 0, 1);
          p.heat = damp(p.heat, targetHeat, targetHeat > p.heat ? 10 : 3.2, dt);
          const h = p.heat;
          const breathe = 0.22 * Math.sin(time * 2.0 + p.ph);

          // True Relativistic Blackbody + Doppler Beaming Color Ramp
          let col;
          if (h > 0.68) {
            const k = (h - 0.68) / 0.32;
            col = `rgba(255, ${Math.round(196 + k * 56)}, ${Math.round(145 + k * 105)}, 0.96)`;
          } else if (h > 0.26) {
            const k = (h - 0.26) / 0.42;
            col = `rgba(255, ${Math.round(78 + k * 118)}, ${Math.round(76 + k * 69)}, 0.92)`;
          } else if (inWell > 0.15 && doppler < -0.25) {
            // Redshifted receding accretion side: deeper crimson
            col = "rgba(186, 36, 44, 0.85)";
          } else {
            col = "#FD4449";
          }

          // Fine, delicate starlight velocity micro-trails (capped to <=8px, 1px hairline — zero chunky noodles!)
          if (spd > 1.8) {
            const trail = Math.min(8.5, spd * 0.85);
            const ux = p.vx / (spd || 1);
            const uy = p.vy / (spd || 1);
            pCtx.strokeStyle = col;
            pCtx.lineWidth = Math.min(1.45, p.sz * 0.72);
            pCtx.beginPath();
            pCtx.moveTo(p.x, p.y);
            pCtx.lineTo(p.x - ux * trail, p.y - uy * trail);
            pCtx.stroke();
          } else {
            const sz = p.sz * (1 + h * 0.18);
            pCtx.fillStyle = col;
            pCtx.fillRect(p.x + breathe - sz * 0.5, p.y - sz * 0.5, sz, sz);
          }
        }

        // 4. Front half of Gargantua accretion disk crossing IN FRONT of the Event Horizon shadow
        drawGargantuaFront(pCtx, bh.x, bh.y, bh.alpha, bh.charge, bh.spin, bh.tilt);

        // 5. Supernova Ejecta Plasma Sparks
        for (let i = ejecta.length - 1; i >= 0; i--) {
          const s = ejecta[i];
          s.x += s.vx * stepS;
          s.y += s.vy * stepS;
          s.vx *= Math.pow(0.955, stepS);
          s.vy *= Math.pow(0.955, stepS);
          s.life -= dt * s.decay;
          if (s.life <= 0.02) {
            ejecta.splice(i, 1);
            continue;
          }
          const a = clamp(s.life, 0, 1);
          pCtx.strokeStyle = s.hue < 0.45
            ? `rgba(255, 240, 224, ${(a * 0.92).toFixed(2)})`
            : `rgba(253, 68, 73, ${(a * 0.88).toFixed(2)})`;
          pCtx.lineWidth = s.sz;
          pCtx.beginPath();
          pCtx.moveTo(s.x, s.y);
          pCtx.lineTo(s.x - s.vx * 1.4, s.y - s.vy * 1.4);
          pCtx.stroke();
        }

        // 6. Supernova Core Flash, Bipolar Relativistic Jets & Dual Expanding Shockwave Nebula
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.r += dt * (210 + sw.pwr * 170) * (0.4 + 0.6 * (1 - sw.r / sw.maxR));
          sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
          sw.flash = damp(sw.flash, 0, 7.5, dt);
          if (sw.alpha <= 0.015 && sw.flash <= 0.015) {
            shockwaves.splice(i, 1);
            continue;
          }

          // Blinding supernova core ignition flash + bipolar gamma-ray burst
          if (sw.flash > 0.02) {
            const fR = 46 + (1 - sw.flash) * 95;
            const fg = pCtx.createRadialGradient(sw.x, sw.y, 1, sw.x, sw.y, fR);
            fg.addColorStop(0, `rgba(255, 255, 255, ${(sw.flash * 0.98).toFixed(2)})`);
            fg.addColorStop(0.28, `rgba(255, 210, 165, ${(sw.flash * 0.72).toFixed(2)})`);
            fg.addColorStop(0.62, `rgba(253, 68, 73, ${(sw.flash * 0.35).toFixed(2)})`);
            fg.addColorStop(1, "rgba(9, 9, 12, 0)");
            pCtx.fillStyle = fg;
            pCtx.beginPath();
            pCtx.arc(sw.x, sw.y, fR, 0, Math.PI * 2);
            pCtx.fill();

            // Bipolar relativistic supernova jet flash
            const jLen = 95 + sw.pwr * 110;
            pCtx.save();
            pCtx.translate(sw.x, sw.y);
            pCtx.rotate(sw.angle);
            const jg = pCtx.createLinearGradient(-jLen, 0, jLen, 0);
            jg.addColorStop(0, "rgba(255,255,255,0)");
            jg.addColorStop(0.45, `rgba(255, 224, 200, ${(sw.flash * 0.75).toFixed(2)})`);
            jg.addColorStop(0.5, `rgba(255, 255, 255, ${(sw.flash * 0.95).toFixed(2)})`);
            jg.addColorStop(0.55, `rgba(255, 224, 200, ${(sw.flash * 0.75).toFixed(2)})`);
            jg.addColorStop(1, "rgba(255,255,255,0)");
            pCtx.strokeStyle = jg;
            pCtx.lineWidth = 2.4 * sw.flash + 0.6;
            pCtx.beginPath();
            pCtx.moveTo(-jLen, 0);
            pCtx.lineTo(jLen, 0);
            pCtx.stroke();
            pCtx.restore();
          }

          // Expanding shockwave shells (hot white-amber plasma front + crimson nebula wake)
          if (sw.alpha > 0.02) {
            const nebG = pCtx.createRadialGradient(sw.x, sw.y, Math.max(1, sw.r * 0.7), sw.x, sw.y, sw.r * 1.06);
            nebG.addColorStop(0, "rgba(253, 68, 73, 0)");
            nebG.addColorStop(0.75, `rgba(253, 68, 73, ${(sw.alpha * 0.24).toFixed(2)})`);
            nebG.addColorStop(0.95, `rgba(255, 232, 208, ${(sw.alpha * 0.52).toFixed(2)})`);
            nebG.addColorStop(1, "rgba(255, 255, 255, 0)");
            pCtx.fillStyle = nebG;
            pCtx.beginPath();
            pCtx.arc(sw.x, sw.y, sw.r * 1.06, 0, Math.PI * 2);
            pCtx.fill();

            pCtx.strokeStyle = `rgba(255, 238, 220, ${(sw.alpha * 0.78).toFixed(2)})`;
            pCtx.lineWidth = 1.4 * sw.alpha + 0.4;
            pCtx.beginPath();
            pCtx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            pCtx.stroke();
          }
        }

        pCtx.restore();
      });
    }

    /* ---------- Verified Squad Pass PNG Generator Modal (Discord OAuth2 Owner-Locked) ---------- */
    const passModal = PX.$("#passModal");
    const passForm = PX.$("#passForm");
    const passCanvas = PX.$("#passCanvas");
    const pmTitle = PX.$("#pmTitle");
    const pfAuthBox = PX.$("#pfAuthBox");
    const pfAuthLoggedOut = PX.$("#pfAuthLoggedOut");
    const pfAuthLoggedIn = PX.$("#pfAuthLoggedIn");
    const pfAuthUser = PX.$("#pfAuthUser");
    const pfRefreshAuth = PX.$("#pfRefreshAuth");
    const pfLogout = PX.$("#pfLogout");
    const pfStatus = PX.$("#pfStatus");
    const pfReadOnlyBox = PX.$("#pfReadOnlyBox");
    const pfBackToMine = PX.$("#pfBackToMine");
    const pfLockedCard = PX.$("#pfLockedCard");
    const pfLockedBadge = PX.$("#pfLockedBadge");
    const pfLockedRight = PX.$("#pfLockedRight");
    const pfCallsignVal = PX.$("#pfCallsignVal");
    const pfRankVal = PX.$("#pfRankVal");
    const pfStatsVal = PX.$("#pfStatsVal");
    const pfEditFields = PX.$("#pfEditFields");
    const pfGame = PX.$("#pfGame");
    const pfRegion = PX.$("#pfRegion");
    const pfBtnRow = PX.$("#pfBtnRow");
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

    let authChecked = false;
    let authState = { authenticated: false, inServer: false, discordUser: null, member: null };
    let displayedMember = null;     // Either owner's member OR another member inspected read-only
    let isReadOnlyInspect = false;  // True ONLY when inspecting another member's QR/star serial
    let loadedAvatarImg = null;
    let avatarLoadToken = 0;
    let qrMode = "verify";

    function setStatus(text, tone) {
      if (!pfStatus) return;
      pfStatus.textContent = text;
      pfStatus.classList.remove("is-ok", "is-err");
      if (tone === "ok") pfStatus.classList.add("is-ok");
      if (tone === "err") pfStatus.classList.add("is-err");
    }

    function syncPassUi() {
      const m = displayedMember;
      const isVerified = !!m;
      const isOwner = !!(authState.authenticated && authState.inServer && authState.member && m && m.serial === authState.member.serial);
      const canEditAndDownload = !isReadOnlyInspect && (!isVerified || isOwner);

      if (pmTitle) {
        pmTitle.textContent = isReadOnlyInspect
          ? "Verified member pass"
          : isOwner
            ? "Customize & download your pass"
            : "Verify & mint your pass";
      }

      if (pfAuthBox) pfAuthBox.hidden = isReadOnlyInspect;
      if (pfAuthLoggedOut) pfAuthLoggedOut.hidden = !!authState.authenticated;
      if (pfAuthLoggedIn) pfAuthLoggedIn.hidden = !authState.authenticated;
      if (pfAuthUser && authState.authenticated) {
        const uLabel = authState.member
          ? `${authState.member.callsign} (${authState.member.handle})`
          : `@${(authState.discordUser && authState.discordUser.username) || "discord"}`;
        pfAuthUser.textContent = authState.inServer
          ? `✓ SIGNED IN · ${uLabel}`
          : `● SIGNED IN · ${uLabel}`;
      }

      if (pfReadOnlyBox) pfReadOnlyBox.hidden = !isReadOnlyInspect;
      if (pfBackToMine) {
        const sp = pfBackToMine.querySelector("span") || pfBackToMine;
        sp.textContent = (authState.authenticated && authState.inServer)
          ? "Back to My Verified Pass →"
          : "Verify My Own Pass with Discord →";
      }

      if (pfEditFields) pfEditFields.hidden = !canEditAndDownload;
      if (pfBtnRow) pfBtnRow.hidden = !canEditAndDownload;

      if (pfLockedCard) pfLockedCard.classList.toggle("is-verified", isVerified);
      if (pfLockedBadge) {
        pfLockedBadge.textContent = isOwner
          ? "● VERIFIED OWNER · DISCORD AUTH"
          : isVerified
            ? "● VERIFIED BY PROX MORGAN"
            : "○ UNVERIFIED GUEST";
      }
      if (pfLockedRight) {
        pfLockedRight.textContent = isReadOnlyInspect ? "READ-ONLY" : "BOT LOCKED";
      }
      if (pfCallsignVal) {
        pfCallsignVal.textContent = isVerified ? `${m.callsign} (${m.handle})` : "CAMP VISITOR";
      }
      if (pfRankVal) {
        pfRankVal.textContent = isVerified ? m.rank : "UNRANKED";
      }
      if (pfStatsVal) {
        pfStatsVal.textContent = isVerified
          ? `${m.voiceTime} · $${Number(m.bounty || 100).toLocaleString("en-US")} · ${m.streak}d streak`
          : "-- · $0";
      }
      if (pfDownload) {
        const sp = pfDownload.querySelector("span") || pfDownload;
        sp.textContent = isOwner ? "Download Verified PNG" : "Download Guest PNG";
      }
      if (pfActionAlt) {
        const sp = pfActionAlt.querySelector("span") || pfActionAlt;
        sp.textContent = "Join Discord ↗";
      }
    }

    function redrawPass() {
      if (!passCanvas) return;
      const m = displayedMember;
      const serial = m ? m.serial : "PRX-GUEST-0000";
      if (pmSerial) pmSerial.textContent = serial;
      PX.art.drawPass(passCanvas, {
        verified: !!m,
        callsign: m ? m.callsign : "CAMP VISITOR",
        handle: m ? m.handle : "",
        serverRole: m ? m.serverRole : "VISITOR PASS",
        rank: m ? m.rank : "Camp Visitor",
        nextRank: m ? m.nextRank : null,
        rankProgress: m ? m.rankProgress : 0,
        voiceTime: m ? m.voiceTime : "--",
        bounty: m ? m.bounty : 0,
        streak: m ? m.streak : 0,
        joined: m ? m.joined : "",
        online: m ? !!m.online : false,
        avatarImg: m ? loadedAvatarImg : null,
        qrMode,
        game: pfGame ? pfGame.value : "Valorant",
        region: pfRegion ? pfRegion.value : "Sri Lanka",
        serial
      });
    }

    function setDisplayedMember(member, readOnly) {
      displayedMember = member || null;
      isReadOnlyInspect = Boolean(readOnly && member && !(authState.member && authState.member.serial === member.serial));
      loadedAvatarImg = null;
      const myToken = ++avatarLoadToken;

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

      syncPassUi();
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

    async function loadMySession(force, keepInspect) {
      if (authChecked && !force) return authState;
      authChecked = true;
      try {
        const r = await fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" });
        const data = await r.json().catch(() => null);
        if (r.ok && data && data.ok) {
          authState = {
            authenticated: !!data.authenticated,
            inServer: !!data.inServer,
            discordUser: data.discordUser || null,
            member: data.member || null
          };
        } else if (data && data.authenticated) {
          authState = { authenticated: true, inServer: false, discordUser: null, member: null };
          setStatus(data.error || "Signed in, but Prox Morgan could not be reached right now.", "err");
        }
      } catch (_) {}

      if (!keepInspect) {
        if (authState.authenticated && authState.inServer && authState.member) {
          if (pfScanBanner) pfScanBanner.hidden = true;
          setDisplayedMember(authState.member, false);
          setStatus(`✓ Discord verified as ${authState.member.callsign} (${authState.member.handle}). Only you can edit and download your pass.`, "ok");
        } else if (authState.authenticated && !authState.inServer) {
          setDisplayedMember(null, false);
          const uname = (authState.discordUser && authState.discordUser.username) || "your Discord account";
          setStatus(`Signed in as @${uname}, but you haven't joined Proxima Squad Discord yet. Join first, then click Refresh.`, "err");
        } else {
          setDisplayedMember(null, false);
          setStatus("Sign in with Discord (read-only identity check) to verify your account and mint your personal pass. Only you can edit or download your own Squad Pass.", "");
        }
      } else if (displayedMember) {
        // Re-evaluate owner lock if user was inspecting their own serial
        isReadOnlyInspect = !(authState.member && authState.member.serial === displayedMember.serial);
        syncPassUi();
      }
      return authState;
    }

    pfQrBtns.forEach((b) => {
      b.addEventListener("click", () => {
        if (isReadOnlyInspect) return;
        qrMode = b.dataset.qr === "discord" ? "discord" : "verify";
        pfQrBtns.forEach((el) => el.classList.toggle("is-active", el.dataset.qr === qrMode));
        redrawPass();
        PX.audio.blip(qrMode === "verify" ? 1020 : 840, 0.04, 0.03);
      });
    });

    if (passForm) {
      passForm.addEventListener("submit", (e) => e.preventDefault());
    }

    [pfGame, pfRegion].forEach((el) => {
      if (el) el.addEventListener("change", () => { if (!isReadOnlyInspect) redrawPass(); });
    });

    if (pfRefreshAuth) {
      pfRefreshAuth.addEventListener("click", async () => {
        setStatus("Refreshing your live Discord rank via Prox Morgan...", "");
        await loadMySession(true, false);
        if (PX.audio && PX.audio.click) PX.audio.click();
      });
    }

    if (pfLogout) {
      pfLogout.addEventListener("click", async () => {
        try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); } catch (_) {}
        authState = { authenticated: false, inServer: false, discordUser: null, member: null };
        authChecked = true;
        if (pfScanBanner) pfScanBanner.hidden = true;
        setDisplayedMember(null, false);
        setStatus("Signed out. Sign in with Discord anytime to verify and mint your personal Squad Pass.", "");
        if (PX.audio && PX.audio.click) PX.audio.click(0.88);
      });
    }

    if (pfBackToMine) {
      pfBackToMine.addEventListener("click", () => {
        if (authState.authenticated && authState.inServer && authState.member) {
          if (pfScanBanner) pfScanBanner.hidden = true;
          setDisplayedMember(authState.member, false);
          setStatus(`✓ Returned to your verified pass (${authState.member.callsign}).`, "ok");
          if (PX.audio && PX.audio.click) PX.audio.click();
        } else {
          window.location.href = "/api/auth/login";
        }
      });
    }

    if (pfActionAlt) {
      pfActionAlt.addEventListener("click", () => {
        window.open(PX.cfg.links.discord, "_blank", "noopener");
        PX.audio.blip(1040, 0.05, 0.035);
      });
    }

    if (pfDownload && passCanvas) {
      pfDownload.addEventListener("click", () => {
        if (isReadOnlyInspect) return;
        const isOwner = !!(authState.authenticated && authState.inServer && authState.member && displayedMember && displayedMember.serial === authState.member.serial);
        if (displayedMember && !isOwner) return;
        redrawPass();
        const slug = (isOwner ? displayedMember.callsign : "guest")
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

    syncPassUi();
    // Quietly check existing signed Discord session in background on boot
    loadMySession(false, false);

    PX.openPassModal = async function () {
      if (pfScanBanner) pfScanBanner.hidden = true;
      if (PX.openModal && passModal) PX.openModal(passModal);
      if (isReadOnlyInspect) {
        if (authState.authenticated && authState.inServer && authState.member) {
          setDisplayedMember(authState.member, false);
        } else {
          setDisplayedMember(null, false);
        }
      }
      redrawPass();
      await loadMySession(true, false);
      if (PX.audio.menu) PX.audio.menu(true);
      else PX.audio.blip(1040, 0.05, 0.04);
    };

    PX.handlePassAuthReturn = async function (code) {
      if (pfScanBanner) pfScanBanner.hidden = true;
      if (PX.openModal && passModal) PX.openModal(passModal);
      redrawPass();
      if (code === "ok") {
        setStatus("Discord identity confirmed. Loading your live Prox Morgan rank...", "");
        await loadMySession(true, false);
        if (authState.inServer && PX.audio && PX.audio.ready) PX.audio.ready();
      } else if (code === "cancelled") {
        await loadMySession(false, false);
        setStatus("Discord sign-in cancelled. Click Verify with Discord whenever you're ready.", "");
      } else {
        await loadMySession(false, false);
        setStatus("Discord verification didn't complete. Please try clicking Verify with Discord again.", "err");
      }
    };

    /* ---------- Read-Only Verification for Scanned QR / Star / Ask Serial (?pass=PRX-XXXX-XXXX) ---------- */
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

      await loadMySession(false, true);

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
          setDisplayedMember(null, false);
          if (pfScanBanner) pfScanBanner.classList.add("is-invalid");
          if (pfScanTitle) pfScanTitle.textContent = `✕ PASS NOT RECOGNIZED (${serial})`;
          if (pfScanSub) pfScanSub.textContent = "This serial does not match an active Proxima Squad member, or they have left the server.";
          return;
        }

        const isOwner = !!(authState.member && authState.member.serial === data.member.serial);
        setDisplayedMember(data.member, !isOwner);
        if (pfScanBanner) pfScanBanner.classList.remove("is-invalid");
        if (pfScanTitle) {
          pfScanTitle.textContent = isOwner
            ? "✓ YOUR AUTHENTIC PROXIMA SQUAD PASS · OWNER VERIFIED"
            : "✓ AUTHENTIC PROXIMA SQUAD PASS · VERIFIED LIVE (READ-ONLY)";
        }
        if (pfScanSub) {
          const liveNote = data.member.online ? "Currently online in Discord" : "Verified active server member";
          pfScanSub.textContent = `${data.member.callsign} (${data.member.handle}) · ${data.member.rank} · ${data.member.voiceTime} in VC · ${liveNote}.`;
        }
      } catch (_) {
        if (pfScanBanner) pfScanBanner.classList.add("is-invalid");
        if (pfScanTitle) pfScanTitle.textContent = "✕ VERIFICATION OFFLINE";
        if (pfScanSub) pfScanSub.textContent = "Could not reach Prox Morgan right now. You can still join Proxima Squad Discord below.";
      }
    };
  };
})();
