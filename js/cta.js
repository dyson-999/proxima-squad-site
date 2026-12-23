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

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(PX.dpr(1.75));

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) }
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
        uniform vec2 uMouse;
        varying vec2 vUv;

        float hash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          // Exact official paper (#ECECE8) at top -> deep stage black (#09090C) at bottom
          vec3 colPaper = vec3(0.9255, 0.9255, 0.9098);
          vec3 colDark  = vec3(0.0353, 0.0353, 0.0471);
          vec3 colAccent = vec3(0.9922, 0.2667, 0.2863); // #FD4449

          // Quantized horizontal pixel-block grid for brutalist shear wave
          float cols = floor(uRes.x / 18.0);
          float rows = floor(uRes.y / 14.0);
          vec2 cell = vec2(floor(vUv.x * cols) / max(1.0, cols), floor(vUv.y * rows) / max(1.0, rows));

          // Animated horizontal shear offset per row
          float rowHash = hash(vec2(cell.y * 100.0, 3.7));
          float shear = sin(cell.y * 18.0 - uTime * 1.45 + rowHash * 6.28) * 0.08
                      + cos(cell.y * 7.0 + uTime * 0.7) * 0.05;
          float sx = cell.x + shear + uMouse.x * 0.04;

          // Stepped wave boundary travelling horizontally
          float wave = 0.48
            + 0.14 * sin(sx * 7.5 + uTime * 0.85)
            + 0.07 * sin(sx * 16.0 - uTime * 1.3 + rowHash * 3.14)
            + 0.04 * (hash(vec2(floor(sx * 24.0), floor(cell.y * 32.0))) - 0.5)
            - (uScroll - 0.5) * 0.14;

          // Quantized staircase bands right around the frontier
          float d = vUv.y - wave;
          float stepBlock = step(0.0, d);

          // Secondary dithered pixel blocks flanking the seam
          float bandMask = exp(-abs(d) * 14.0);
          float blockNoise = hash(vec2(floor(vUv.x * cols + floor(uTime * 3.0 * (rowHash + 0.4))), floor(vUv.y * rows)));
          float pixelTransition = clamp(stepBlock + (blockNoise - 0.5) * bandMask * 1.15, 0.0, 1.0);
          pixelTransition = floor(pixelTransition * 4.0 + 0.5) / 4.0;

          vec3 col = mix(colDark, colPaper, pixelTransition);

          // Subtle #FD4449 accent seam glint along sharp pixel edge
          float seam = smoothstep(0.022, 0.0, abs(d)) * step(0.62, hash(vec2(floor(vUv.x * cols * 0.5), floor(vUv.y * rows + floor(uTime * 2.0)))));
          col = mix(col, colAccent, seam * 0.72);

          // Faint architectural horizontal scanline + analog film grain
          float grain = (hash(vUv * uRes + fract(uTime) * 419.0) - 0.5) * 0.038;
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

    PX.addTicker(section, (time) => {
      const r = section.getBoundingClientRect();
      const scrollP = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
      uniforms.uTime.value = time;
      uniforms.uScroll.value = scrollP;
      uniforms.uMouse.value.set(PX.state.mouse.sx, PX.state.mouse.sy);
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
      // Smooth scroll for internal footer links
      PX.$$("a[href^='#']", colsEl).forEach((a) => {
        a.addEventListener("click", (e) => {
          const id = a.getAttribute("href").slice(1);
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

    /* ---------- Animated Wavy-Contour Wireframe Card (#waveCanvas) ---------- */
    const waveCard = PX.$("#waveCard");
    const waveCanvas = PX.$("#waveCanvas");
    if (waveCard && waveCanvas) {
      const wCtx = waveCanvas.getContext("2d");
      let hoverAmp = 0, isHover = false;
      waveCard.addEventListener("pointerenter", () => { isHover = true; });
      waveCard.addEventListener("pointerleave", () => { isHover = false; });
      waveCard.addEventListener("click", () => PX.openPassModal && PX.openPassModal());

      PX.addTicker(footer, (time, dt) => {
        const { d, cw, ch } = PX.fitCanvas(waveCanvas, 2);
        hoverAmp = damp(hoverAmp, isHover ? 1 : 0, 6, dt);

        wCtx.save();
        wCtx.scale(d, d);
        wCtx.fillStyle = "#0D0D11";
        wCtx.fillRect(0, 0, cw, ch);

        const rows = 20, cols = 42;
        const speed = 1.0 + hoverAmp * 1.2;
        for (let r = 0; r < rows; r++) {
          const v = r / (rows - 1);
          const yBase = ch * (0.14 + v * 0.68);
          wCtx.beginPath();
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            const x = u * cw;
            const env = Math.sin(u * Math.PI);
            const wave =
              Math.sin(u * 8.5 + time * speed + v * 3.2) * (10 + hoverAmp * 10) * env +
              Math.cos(u * 14.0 - time * 0.7 * speed + v * 5.0) * (5 + hoverAmp * 5) * env;
            const y = yBase + wave;
            if (c === 0) wCtx.moveTo(x, y); else wCtx.lineTo(x, y);
          }
          const isAccent = r === 7 || r === 8;
          wCtx.strokeStyle = isAccent
            ? `rgba(253, 68, 73, ${(0.55 + hoverAmp * 0.4).toFixed(2)})`
            : `rgba(236, 236, 232, ${(0.1 + v * 0.16).toFixed(2)})`;
          wCtx.lineWidth = isAccent ? 1.5 : 0.9;
          wCtx.stroke();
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

    /* ---------- Squad Pass PNG Generator Modal ---------- */
    const passModal = PX.$("#passModal");
    const passCanvas = PX.$("#passCanvas");
    const pfName = PX.$("#pfName");
    const pfGame = PX.$("#pfGame");
    const pfRole = PX.$("#pfRole");
    const pfRegion = PX.$("#pfRegion");
    const pfDownload = PX.$("#pfDownload");
    const pfShuffle = PX.$("#pfShuffle");
    const pmSerial = PX.$("#pmSerial");

    function populateSelect(sel, opts) {
      if (!sel) return;
      sel.innerHTML = opts.map((o) => `<option value="${o}">${o}</option>`).join("");
    }
    populateSelect(pfGame, PX.cfg.pass.games);
    populateSelect(pfRole, PX.cfg.pass.roles);
    populateSelect(pfRegion, PX.cfg.pass.regions);
    if (pfRole && PX.cfg.pass.roles[1]) pfRole.value = PX.cfg.pass.roles[1];

    function genSerial() {
      const hex = () => Math.floor(Math.random() * 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
      return `PRX-${hex()}-${hex()}`;
    }
    let serial = genSerial();

    function redrawPass() {
      if (!passCanvas) return;
      if (pmSerial) pmSerial.textContent = serial;
      PX.art.drawPass(passCanvas, {
        name: (pfName && pfName.value.trim()) || "OUTLAW",
        game: pfGame ? pfGame.value : "Valorant",
        role: pfRole ? pfRole.value : "Camp Drifter",
        region: pfRegion ? pfRegion.value : "Sri Lanka (SLT)",
        serial
      });
    }

    [pfName, pfGame, pfRole, pfRegion].forEach((el) => {
      if (el) el.addEventListener("input", redrawPass);
      if (el) el.addEventListener("change", redrawPass);
    });
    if (pfShuffle) {
      pfShuffle.addEventListener("click", () => {
        serial = genSerial();
        redrawPass();
        PX.audio.blip(1180, 0.05, 0.04);
      });
    }
    if (pfDownload && passCanvas) {
      pfDownload.addEventListener("click", () => {
        redrawPass();
        const slug = ((pfName && pfName.value.trim()) || "member").toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const link = document.createElement("a");
        link.download = `proxima-squad-pass-${slug}.png`;
        link.href = passCanvas.toDataURL("image/png");
        link.click();
        PX.audio.blip(1480, 0.08, 0.045);
      });
    }

    PX.openPassModal = function () {
      redrawPass();
      if (PX.openModal && passModal) PX.openModal(passModal);
      PX.audio.blip(1040, 0.05, 0.04);
    };
  };
})();
