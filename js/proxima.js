/* =====================================================================
   PROXIMA SQUAD: Proxima Centauri 3D Observatory + Live Sri Lanka Sky
   Tracker + Relativistic Warp-Jump Back-to-Top Transition
   ===================================================================== */
(function () {
  "use strict";
  const PX = (window.PX = window.PX || {});
  const { clamp, damp } = PX.m;

  /* ---------- 1. Real Astronomical Solver for Proxima Centauri (Gaia DR3 / J2000.0) ---------- */
  const DEG = Math.PI / 180;
  const RAD = 180 / Math.PI;
  const SL_LAT = 7.25;          // Sri Lanka (Mawanella / Central Highlands)
  const SL_LON = 80.45;         // East longitude
  const PROX_RA_DEG = (14 + 29 / 60 + 42.948 / 3600) * 15; // 217.42895 deg
  const PROX_DEC_DEG = -(62 + 40 / 60 + 46.16 / 3600);     // -62.67949 deg
  const DIST_J2000_KM = 40174893000000;                    // 4.2465 light-years at J2000.0
  const APPROACH_KMS = 22.204;                             // Real radial velocity (-22.204 km/s)
  const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);

  function compassDir(az) {
    const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return dirs[Math.round(((az % 360) / 22.5)) % 16];
  }

  function fmtHoursMin(hrs) {
    const totalMin = Math.max(1, Math.round(hrs * 60));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${h}H ${PX.pad(m)}M`;
  }

  function computeProximaSky(nowMs) {
    const jd = nowMs / 86400000 + 2440587.5;
    const d = jd - 2451545.0;
    const gmst = (((280.46061837 + 360.98564736629 * d) % 360) + 360) % 360;
    const lstDeg = (gmst + SL_LON) % 360;
    const lstHrs = lstDeg / 15;
    const lh = Math.floor(lstHrs);
    const lm = Math.floor((lstHrs - lh) * 60);
    const ls = Math.floor(((lstHrs - lh) * 60 - lm) * 60);

    const haDeg = (((lstDeg - PROX_RA_DEG + 540) % 360) + 360) % 360 - 180;
    const lat = SL_LAT * DEG;
    const dec = PROX_DEC_DEG * DEG;
    const ha = haDeg * DEG;

    const sinAlt = clamp(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha), -1, 1);
    const altDeg = Math.asin(sinAlt) * RAD;

    const y = -Math.cos(dec) * Math.sin(ha);
    const x = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(ha);
    const azDeg = ((Math.atan2(y, x) * RAD) + 360) % 360;

    // Exact semi-diurnal arc (horizon crossing hour angle H0)
    const cosH0 = clamp(-Math.tan(lat) * Math.tan(dec), -1, 1);
    const h0Deg = Math.acos(cosH0) * RAD;
    const isUp = altDeg > 0;
    const degPerSolarHr = 15.0410686;
    const hrsToEvent = isUp
      ? Math.max(0.02, (h0Deg - haDeg) / degPerSolarHr)
      : ((((-h0Deg - haDeg) % 360) + 360) % 360) / degPerSolarHr;

    const secSinceJ2000 = (nowMs - J2000_MS) / 1000;
    const distKm = Math.round(DIST_J2000_KM - secSinceJ2000 * APPROACH_KMS);

    return {
      isUp,
      altDeg,
      azDeg,
      compass: compassDir(azDeg),
      lstStr: `${PX.pad(lh)}:${PX.pad(lm)}:${PX.pad(ls)}`,
      eventLabel: isUp ? `SETS IN ${fmtHoursMin(hrsToEvent)}` : `RISES IN ${fmtHoursMin(hrsToEvent)}`,
      distKm,
      distFormatted: distKm.toLocaleString("en-US")
    };
  }

  /* ---------- 2. NASA Exoplanet Archive Body Profiles ---------- */
  const BODIES = {
    system: {
      tag: "[ ALPHA CENTAURI TRIPLE SYSTEM · 4.2465 LY ]",
      title: "Proxima Centauri System",
      desc: "Founder Dyson is an astrophile who named Proxima Squad after Proxima Centauri, the nearest star to our Solar System. Glowing naturally in crimson red, this active M5.5Ve red dwarf anchors two confirmed rocky exoplanets: scorching inner world Proxima d and habitable-zone super-Earth Proxima b.",
      specs: [
        ["DISTANCE", "4.2465 LIGHT-YEARS"],
        ["CONSTELLATION", "CENTAURUS"],
        ["CONFIRMED PLANETS", "2 (PROXIMA d & b)"],
        ["HOST SYSTEM", "ALPHA CENTAURI AB"]
      ]
    },
    star: {
      tag: "[ HOST STAR · M5.5Ve RED DWARF ]",
      title: "Proxima Centauri",
      desc: "A low-mass crimson red dwarf with only 12% of the Sun's mass and 15% of its radius, yet famous for unleashing intense magnetic superflares across its close-in planetary system. Its slow hydrogen fusion means it will shine for over 4 trillion years.",
      specs: [
        ["SURFACE TEMP", "2,992 K (RED DWARF)"],
        ["MASS / RADIUS", "0.122 M☉ · 0.154 R☉"],
        ["ROTATION PERIOD", "83.5 EARTH DAYS"],
        ["LIFESPAN", "~4 TRILLION YEARS"]
      ]
    },
    d: {
      tag: "[ INNER EXOPLANET · CONFIRMED 2022 ]",
      title: "Proxima Centauri d",
      desc: "One of the lightest exoplanets ever measured by radial velocity (just a quarter of Earth's mass). Racing around Proxima Centauri in only 5.12 Earth days inside the inner edge of the habitable zone, it sits bathed in warm red starlight.",
      specs: [
        ["ORBITAL PERIOD", "5.122 EARTH DAYS"],
        ["ORBITAL RADIUS", "0.0289 AU (4.3M KM)"],
        ["MIN MASS", "0.26 EARTH MASSES"],
        ["EQUILIBRIUM TEMP", "~360 K (87 °C)"]
      ]
    },
    b: {
      tag: "[ HABITABLE ZONE WORLD · CONFIRMED 2016 ]",
      title: "Proxima Centauri b",
      desc: "The closest known potentially habitable exoplanet to Earth. Orbiting inside Proxima Centauri's temperate zone every 11.19 days, it is likely tidally locked with a permanent crimson day-side, an icy night-side, and a temperate twilight ring between them.",
      specs: [
        ["ORBITAL PERIOD", "11.186 EARTH DAYS"],
        ["ORBITAL RADIUS", "0.0486 AU (7.3M KM)"],
        ["MIN MASS", "1.07 EARTH MASSES"],
        ["HABITABLE ZONE", "YES · TIDALLY LOCKED"]
      ]
    }
  };

  /* ---------- 3. Proxima Centauri Observatory + Live Banner Controller ---------- */
  PX.initProxima = function () {
    const modal = PX.$("#proximaModal");
    const openBtn = PX.$("#proxOpenBtn");
    const canvas = PX.$("#proxCanvas");
    const bodyBtns = PX.$$("#proxBodies button");
    const flareBtn = PX.$("#proxFlareBtn");

    // Telemetry elements (inline banner + modal)
    const bannerSky = PX.$("#proxBannerSky");
    const bannerDist = PX.$("#proxBannerDist");
    const bannerAltAz = PX.$("#proxBannerAltAz");
    const modalSky = PX.$("#proxModalSky");
    const modalLst = PX.$("#proxModalLst");
    const modalDist = PX.$("#proxModalDist");
    const modalAltAz = PX.$("#proxModalAltAz");
    const modalRise = PX.$("#proxModalRise");
    const horizonBadge = PX.$("#proxHorizonBadge");

    const bodyTag = PX.$("#proxBodyTag");
    const bodyTitle = PX.$("#proxModalTitle");
    const bodyDesc = PX.$("#proxBodyDesc");
    const bodySpecs = PX.$("#proxBodySpecs");

    function syncSkyReadouts() {
      const s = computeProximaSky(Date.now());
      const altTxt = `${s.altDeg >= 0 ? "+" : ""}${s.altDeg.toFixed(1)}°`;
      const azTxt = `${s.azDeg.toFixed(0)}° ${s.compass}`;
      const skyLine = s.isUp
        ? `VISIBLE IN SRI LANKA SKY · ALT ${altTxt} ${s.compass}`
        : `BELOW SRI LANKA HORIZON · ${s.eventLabel}`;

      if (bannerSky) {
        bannerSky.classList.toggle("is-up", s.isUp);
        bannerSky.innerHTML = `<i class="dot"></i> ${skyLine}`;
      }
      if (bannerDist) bannerDist.textContent = `${s.distFormatted} KM`;
      if (bannerAltAz) bannerAltAz.textContent = `ALT ${altTxt} · AZ ${azTxt} · ${s.eventLabel}`;

      if (modalSky) {
        modalSky.classList.toggle("is-up", s.isUp);
        modalSky.innerHTML = `<i class="dot"></i> ${skyLine}`;
      }
      if (modalLst) modalLst.textContent = `SL SIDEREAL ${s.lstStr}`;
      if (modalDist) modalDist.textContent = `${s.distFormatted} KM`;
      if (modalAltAz) modalAltAz.textContent = `${altTxt} / ${azTxt}`;
      if (modalRise) modalRise.textContent = s.eventLabel;
      if (horizonBadge) {
        horizonBadge.textContent = s.isUp ? "ABOVE HORIZON" : "BELOW HORIZON";
        horizonBadge.classList.toggle("is-up", s.isUp);
      }
    }

    syncSkyReadouts();
    setInterval(syncSkyReadouts, 1000);

    function selectBody(key) {
      const info = BODIES[key] || BODIES.system;
      focusBody = key;
      bodyBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.body === key));
      if (bodyTag) bodyTag.textContent = info.tag;
      if (bodyTitle) bodyTitle.textContent = info.title;
      if (bodyDesc) bodyDesc.textContent = info.desc;
      if (bodySpecs) {
        bodySpecs.innerHTML = "";
        info.specs.forEach(([k, v]) => {
          const box = document.createElement("div");
          box.className = "proxima-spec";
          const s1 = document.createElement("span");
          s1.textContent = k;
          const b1 = document.createElement("b");
          b1.textContent = v;
          box.append(s1, b1);
          bodySpecs.appendChild(box);
        });
      }
      if (key === "system") camState.targetDist = 13.5;
      else if (key === "star") camState.targetDist = 5.4;
      else if (key === "d") camState.targetDist = 3.4;
      else if (key === "b") camState.targetDist = 3.8;
    }

    /* ---------- Three.js 3D Proxima Centauri Orrery ---------- */
    let glReady = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let starUniforms = null;
    let flareMesh = null;
    let flareWave = 0; // 0..1 active CME superflare expansion
    let planetD = null;
    let planetB = null;
    let bMatUniforms = null;
    let rafId = null;
    let focusBody = "system";

    const camState = {
      yaw: 0.65, pitch: 0.44, dist: 13.5,
      targetYaw: 0.65, targetPitch: 0.44, targetDist: 13.5,
      lookX: 0, lookY: 0, lookZ: 0,
      dragging: false, lx: 0, ly: 0
    };

    const ORBIT_D = 3.6;
    const ORBIT_B = 6.2;

    function buildOrbitRing(radius, colorHex, opacity) {
      const pts = [];
      const segs = 128;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity });
      return new THREE.LineLoop(geo, mat);
    }

    function init3D() {
      if (glReady || !canvas || !window.THREE) return;
      renderer = PX.createWebGL
        ? PX.createWebGL(canvas, { antialias: true, powerPreference: "default" })
        : (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default" }); } catch (_) { canvas.classList.add("is-gl-lost"); return null; } })();
      if (!renderer) return;
      glReady = true;
      renderer.setPixelRatio(PX.glDpr ? PX.glDpr() : PX.dpr(1.5));
      renderer.setClearColor(0x050508, 1);
      if (PX.guardWebGL) PX.guardWebGL(canvas);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

      // Deep-space Milky Way starfield
      const starGeo = new THREE.BufferGeometry();
      const sCount = 720;
      const sPos = new Float32Array(sCount * 3);
      for (let i = 0; i < sCount; i++) {
        const r = 42 + Math.random() * 55;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        sPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
        sPos[i * 3 + 1] = r * Math.cos(ph);
        sPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      }
      starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
      const starMat = new THREE.PointsMaterial({ color: 0xe6eaf4, size: 0.24, transparent: true, opacity: 0.72 });
      scene.add(new THREE.Points(starGeo, starMat));

      // Distant Alpha Centauri A & B binary stars shimmering in upper-right sky
      const alphaA = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfff3d4 })
      );
      alphaA.position.set(22, 14, -26);
      const alphaB = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffc68a })
      );
      alphaB.position.set(23.5, 13.3, -25.4);
      scene.add(alphaA, alphaB);

      // 1. Proxima Centauri (M5.5Ve Red Dwarf) with animated boiling plasma & starspot GLSL shader
      starUniforms = {
        uTime: { value: 0 },
        uFlare: { value: 0 }
      };
      const starShader = new THREE.ShaderMaterial({
        uniforms: starUniforms,
        vertexShader: /* glsl */`
          varying vec3 vNormal;
          varying vec3 vPos;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */`
          precision highp float;
          uniform float uTime;
          uniform float uFlare;
          varying vec3 vNormal;
          varying vec3 vPos;

          float hash(vec3 p) {
            p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }
          float noise(vec3 x) {
            vec3 i = floor(x);
            vec3 f = fract(x);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                  mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                  mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
              f.z
            );
          }
          float fbm(vec3 p) {
            float v = 0.0, a = 0.5;
            for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
            return v;
          }
          void main() {
            vec3 p = normalize(vPos) * 3.2;
            float n1 = fbm(p + vec3(uTime * 0.14, -uTime * 0.09, uTime * 0.11));
            float n2 = fbm(p * 2.1 - vec3(uTime * 0.2, uTime * 0.16, 0.0) + n1 * 1.4);
            float gran = clamp(n1 * 0.55 + n2 * 0.65, 0.0, 1.0);

            // M-dwarf magnetic starspots + blazing crimson-amber convection cells
            vec3 spotCol  = vec3(0.32, 0.03, 0.05);
            vec3 redCol   = vec3(0.992, 0.267, 0.286); // #FD4449 Proxima Red
            vec3 hotCol   = vec3(1.0, 0.72, 0.42);
            vec3 whiteCol = vec3(1.0, 0.96, 0.90);

            vec3 col = mix(spotCol, redCol, smoothstep(0.24, 0.58, gran));
            col = mix(col, hotCol, smoothstep(0.56, 0.85, gran));
            col = mix(col, whiteCol, smoothstep(0.82, 0.98, gran) + uFlare * 0.42);

            float fresnel = pow(1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.2);
            col += vec3(1.0, 0.42, 0.36) * fresnel * (0.65 + uFlare * 0.7);
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      const starMesh = new THREE.Mesh(new THREE.SphereGeometry(1.55, 48, 48), starShader);
      scene.add(starMesh);

      // Soft volumetric red-dwarf corona shell around Proxima Centauri
      const coronaMat = new THREE.ShaderMaterial({
        uniforms: starUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        vertexShader: /* glsl */`
          varying vec3 vNorm;
          void main() {
            vNorm = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */`
          precision highp float;
          uniform float uFlare;
          varying vec3 vNorm;
          void main() {
            float glow = pow(clamp(0.65 - dot(vNorm, vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 2.8);
            vec3 col = mix(vec3(0.992, 0.267, 0.286), vec3(1.0, 0.82, 0.62), uFlare * 0.55);
            gl_FragColor = vec4(col, glow * (0.75 + uFlare * 0.65));
          }
        `
      });
      scene.add(new THREE.Mesh(new THREE.SphereGeometry(2.55, 36, 36), coronaMat));

      // Expanding 3D Solar Superflare CME Shockwave Shell
      const flareGeo = new THREE.RingGeometry(1.55, 1.88, 64);
      const flareMat = new THREE.MeshBasicMaterial({
        color: 0xff9b6a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      flareMesh = new THREE.Mesh(flareGeo, flareMat);
      flareMesh.rotation.x = Math.PI * 0.5;
      scene.add(flareMesh);

      // Habitable Zone translucent emerald band (around Proxima b)
      const hzGeo = new THREE.RingGeometry(5.1, 7.35, 96);
      const hzMat = new THREE.MeshBasicMaterial({
        color: 0x2ee58b,
        transparent: true,
        opacity: 0.075,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const hzMesh = new THREE.Mesh(hzGeo, hzMat);
      hzMesh.rotation.x = -Math.PI * 0.5;
      scene.add(hzMesh);

      // Orbital path tracks for Proxima d & Proxima b
      scene.add(buildOrbitRing(ORBIT_D, 0xff8a70, 0.32));
      scene.add(buildOrbitRing(ORBIT_B, 0x2ee58b, 0.42));

      // Lighting from Proxima Centauri at origin
      const starLight = new THREE.PointLight(0xff8c78, 2.5, 45);
      scene.add(starLight);
      scene.add(new THREE.AmbientLight(0x222230, 0.6));

      // 2. Proxima d (Scorching inner sub-Earth rocky planet)
      planetD = new THREE.Mesh(
        new THREE.SphereGeometry(0.26, 28, 28),
        new THREE.MeshStandardMaterial({ color: 0xb56852, roughness: 0.85, metalness: 0.15, emissive: 0x2a0c09 })
      );
      scene.add(planetD);

      // 3. Proxima b (Tidally-locked habitable-zone super-Earth with crimson day / twilight ocean / icy night shader!)
      bMatUniforms = { uStarDir: { value: new THREE.Vector3(-1, 0, 0) } };
      const planetBMat = new THREE.ShaderMaterial({
        uniforms: bMatUniforms,
        vertexShader: /* glsl */`
          varying vec3 vWorldNormal;
          varying vec3 vLocal;
          void main() {
            vLocal = position;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */`
          precision highp float;
          uniform vec3 uStarDir;
          varying vec3 vWorldNormal;
          varying vec3 vLocal;
          void main() {
            float ndl = dot(normalize(vWorldNormal), normalize(uStarDir));
            float continent = sin(vLocal.x * 7.5) * cos(vLocal.y * 6.0 + vLocal.z * 5.0);
            vec3 dayRock  = vec3(0.76, 0.32, 0.28);
            vec3 twilight = vec3(0.16, 0.56, 0.58); // Temperate terminator sea
            vec3 nightIce = vec3(0.08, 0.11, 0.19);
            vec3 col = mix(nightIce, twilight, smoothstep(-0.22, 0.18, ndl));
            col = mix(col, dayRock, smoothstep(0.15, 0.72, ndl) * (0.65 + 0.35 * smoothstep(-0.2, 0.4, continent)));
            float lit = 0.22 + 0.95 * max(0.0, ndl);
            // Crimson atmospheric rim on sunlit limb
            float rim = smoothstep(-0.05, 0.4, ndl) * pow(1.0 - abs(ndl), 2.0);
            col = col * lit + vec3(0.992, 0.32, 0.34) * rim * 0.45;
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      planetB = new THREE.Mesh(new THREE.SphereGeometry(0.42, 36, 36), planetBMat);
      scene.add(planetB);

      // Orbit drag & zoom interaction
      canvas.addEventListener("pointerdown", (e) => {
        camState.dragging = true;
        camState.lx = e.clientX;
        camState.ly = e.clientY;
      });
      window.addEventListener("pointermove", (e) => {
        if (!camState.dragging) return;
        const dx = e.clientX - camState.lx;
        const dy = e.clientY - camState.ly;
        camState.lx = e.clientX;
        camState.ly = e.clientY;
        camState.targetYaw -= dx * 0.007;
        camState.targetPitch = clamp(camState.targetPitch + dy * 0.006, -1.15, 1.25);
      }, { passive: true });
      window.addEventListener("pointerup", () => { camState.dragging = false; });
      canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        camState.targetDist = clamp(camState.targetDist + e.deltaY * 0.008, 2.8, 24);
      }, { passive: false });
    }

    function resize3D() {
      if (!renderer || !camera || !canvas) return;
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      renderer.setSize(r.width, r.height, false);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    }

    let lastT = performance.now();
    function tick3D(now) {
      if (!modal || !modal.classList.contains("is-open")) { rafId = null; return; }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const t = now * 0.001;

      if (renderer && scene && camera) {
        resize3D();
        if (starUniforms) starUniforms.uTime.value = t;

        // Real orbital speed ratio: Proxima d (5.12d) orbits 2.18x faster than Proxima b (11.19d)
        const angB = t * 0.28;
        const angD = t * 0.28 * (11.186 / 5.122);
        if (planetD) {
          planetD.position.set(Math.cos(angD) * ORBIT_D, 0, Math.sin(angD) * ORBIT_D);
          planetD.rotation.y = -angD;
        }
        if (planetB) {
          planetB.position.set(Math.cos(angB) * ORBIT_B, 0, Math.sin(angB) * ORBIT_B);
          if (bMatUniforms) {
            bMatUniforms.uStarDir.value.set(-planetB.position.x, 0, -planetB.position.z).normalize();
          }
        }

        // Expanding 3D Solar Superflare shockwave
        if (flareWave > 0.001 && flareMesh && starUniforms) {
          flareWave = Math.min(1, flareWave + dt * 0.62);
          const sc = 1 + flareWave * 5.2;
          flareMesh.scale.set(sc, sc, 1);
          flareMesh.material.opacity = Math.sin(flareWave * Math.PI) * 0.82;
          starUniforms.uFlare.value = Math.sin(flareWave * Math.PI);
          if (flareWave >= 0.999) {
            flareWave = 0;
            flareMesh.material.opacity = 0;
            starUniforms.uFlare.value = 0;
          }
        }

        // Smooth camera tracking of selected celestial body
        if (!camState.dragging) camState.targetYaw += dt * 0.08;
        camState.yaw = damp(camState.yaw, camState.targetYaw, 6, dt);
        camState.pitch = damp(camState.pitch, camState.targetPitch, 6, dt);
        camState.dist = damp(camState.dist, camState.targetDist, 5, dt);

        let tx = 0, ty = 0, tz = 0;
        if (focusBody === "d" && planetD) { tx = planetD.position.x; tz = planetD.position.z; }
        else if (focusBody === "b" && planetB) { tx = planetB.position.x; tz = planetB.position.z; }
        camState.lookX = damp(camState.lookX, tx, 6, dt);
        camState.lookY = damp(camState.lookY, ty, 6, dt);
        camState.lookZ = damp(camState.lookZ, tz, 6, dt);

        const cp = Math.cos(camState.pitch);
        camera.position.set(
          camState.lookX + Math.cos(camState.yaw) * cp * camState.dist,
          camState.lookY + Math.sin(camState.pitch) * camState.dist,
          camState.lookZ + Math.sin(camState.yaw) * cp * camState.dist
        );
        camera.lookAt(camState.lookX, camState.lookY, camState.lookZ);
        renderer.render(scene, camera);
      }

      rafId = requestAnimationFrame(tick3D);
    }

    bodyBtns.forEach((b) => {
      b.addEventListener("click", () => {
        selectBody(b.dataset.body || "system");
        if (PX.audio && PX.audio.click) PX.audio.click(1.05);
      });
    });

    if (flareBtn) {
      flareBtn.addEventListener("click", () => {
        flareWave = 0.01;
        if (PX.audio && PX.audio.ready) PX.audio.ready();
      });
    }

    function openProxima(bodyKey) {
      if (!modal) return;
      init3D();
      selectBody(bodyKey || "system");
      syncSkyReadouts();
      if (PX.openModal) PX.openModal(modal);
      else {
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
      }
      lastT = performance.now();
      if (!rafId) rafId = requestAnimationFrame(tick3D);
      if (PX.audio && PX.audio.menu) PX.audio.menu(true);
    }

    function cleanupProxima() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      camState.dragging = false;
    }

    if (openBtn) openBtn.addEventListener("click", () => openProxima("system"));

    PX.openProximaModal = openProxima;
    PX.cleanupProxima = cleanupProxima;

    /* ---------- 4. Relativistic Warp Jump Back-to-Top Transition ---------- */
    const warpCanvas = PX.$("#warpCanvas");
    let warpRunning = false;

    PX.warpToTop = function () {
      if (PX.reduced || !warpCanvas || (window.scrollY || 0) < 120) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (warpRunning) return;
      warpRunning = true;

      if (PX.audio && PX.audio.warp) PX.audio.warp();
      warpCanvas.classList.add("is-active");
      const wCtx = warpCanvas.getContext("2d");

      const stars = Array.from({ length: 230 }, (_, i) => ({
        ang: Math.random() * Math.PI * 2,
        r: 0.04 + Math.random() * 0.65,
        spd: 0.7 + Math.random() * 1.45,
        red: i % 5 === 0,
        w: 0.8 + Math.random() * 1.4
      }));

      const dur = 860;
      const t0 = performance.now();
      let jumped = false;

      function stepWarp(now) {
        const p = clamp((now - t0) / dur, 0, 1);
        const { d, cw, ch } = PX.fitCanvas(warpCanvas, 2);
        const cx = cw * 0.5;
        const cy = ch * 0.5;
        const maxR = Math.hypot(cx, cy);

        // Jump cleanly to top right at peak hyperspace flash (~46%)
        if (!jumped && p >= 0.46) {
          jumped = true;
          window.scrollTo({ top: 0, behavior: "instant" });
        }

        // Smooth bell curve intensity: ignition -> relativistic peak -> arrival fade
        const env = Math.sin(p * Math.PI);
        const warpSpeed = Math.pow(env, 1.25);

        wCtx.save();
        wCtx.scale(d, d);
        wCtx.clearRect(0, 0, cw, ch);

        // Deep relativistic space tunnel backdrop
        wCtx.fillStyle = `rgba(6, 6, 11, ${(env * 0.92).toFixed(3)})`;
        wCtx.fillRect(0, 0, cw, ch);

        // Subtle crimson-blue central light cone glow
        const coreG = wCtx.createRadialGradient(cx, cy, 4, cx, cy, maxR * 0.55);
        coreG.addColorStop(0, `rgba(220, 236, 255, ${(Math.pow(env, 3) * 0.42).toFixed(3)})`);
        coreG.addColorStop(0.35, `rgba(253, 68, 73, ${(env * 0.16).toFixed(3)})`);
        coreG.addColorStop(1, "rgba(6, 6, 11, 0)");
        wCtx.fillStyle = coreG;
        wCtx.fillRect(0, 0, cw, ch);

        // Relativistic Doppler-shifted star streaks racing outward from center
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          st.r += (0.014 + warpSpeed * 0.068) * st.spd;
          if (st.r > 1.25) st.r = 0.02 + Math.random() * 0.14;

          const rOuter = st.r * maxR;
          const streak = (14 + warpSpeed * 175) * st.spd * Math.min(1, st.r * 2.2);
          const rInner = Math.max(4, rOuter - streak);

          const x1 = cx + Math.cos(st.ang) * rInner;
          const y1 = cy + Math.sin(st.ang) * rInner;
          const x2 = cx + Math.cos(st.ang) * rOuter;
          const y2 = cy + Math.sin(st.ang) * rOuter;

          const alpha = clamp(env * 1.15 * Math.min(1, st.r * 2.5), 0, 1);
          wCtx.strokeStyle = st.red
            ? `rgba(253, 68, 73, ${(alpha * 0.88).toFixed(2)})`
            : `rgba(218, 236, 255, ${(alpha * 0.92).toFixed(2)})`;
          wCtx.lineWidth = st.w * (0.7 + warpSpeed * 0.7);
          wCtx.beginPath();
          wCtx.moveTo(x1, y1);
          wCtx.lineTo(x2, y2);
          wCtx.stroke();
        }

        // Peak arrival horizon flash right around p = 0.48
        const flash = Math.exp(-Math.pow((p - 0.48) / 0.09, 2));
        if (flash > 0.02) {
          wCtx.fillStyle = `rgba(255, 244, 240, ${(flash * 0.42).toFixed(3)})`;
          wCtx.fillRect(0, 0, cw, ch);
        }

        wCtx.restore();

        if (p < 1) {
          requestAnimationFrame(stepWarp);
        } else {
          wCtx.clearRect(0, 0, warpCanvas.width, warpCanvas.height);
          warpCanvas.classList.remove("is-active");
          warpRunning = false;
        }
      }

      requestAnimationFrame(stepWarp);
    };
  };
})();
