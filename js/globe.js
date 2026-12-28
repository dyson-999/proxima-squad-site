/* =====================================================================
   PROXIMA SQUAD — Section 06: Interactive 3D Wireframe Globe (#ECECE8)
   HiDPI perspective-projected 3D wireframe globe:
   - Latitude & longitude hairlines (front/back depth-shaded)
   - Outer calibrated 72-tick compass ring
   - Curved elevated 3D geodesic arcs with animated signal packets
   - Pulsing #FD4449 hub pins
   - Full mouse + touch drag with inertia & clickable region filters
   - Live LAT / LON coordinates + scramble-animated status ticker
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp } = PX.m;
  const C = PX.C;

  PX.initGlobe = function () {
    const section = PX.$("#network");
    const canvas = PX.$("#globeCanvas");
    if (!section || !canvas) return;

    const cfg = PX.cfg.network;
    const hubs = cfg.hubs;
    const ctx = canvas.getContext("2d");

    const tagEl = PX.$("#netTag");
    const titleEl = PX.$("#netTitle");
    const introEl = PX.$("#netIntro");
    const filtersEl = PX.$("#globeFilters");
    const cityEl = PX.$("#globeCity");
    const roleEl = PX.$("#globeRole");
    const coordsEl = PX.$("#globeCoords");
    const statusEl = PX.$("#globeStatus");
    const descEl = PX.$("#globeDesc");

    if (tagEl) tagEl.textContent = cfg.tag;
    if (titleEl) titleEl.textContent = cfg.title;
    if (introEl) introEl.textContent = cfg.intro;

    const DEG = Math.PI / 180;
    function latLonToVec(lat, lon, r = 1) {
      const phi = lat * DEG;
      const lam = lon * DEG;
      return [
        r * Math.cos(phi) * Math.sin(lam),
        r * Math.sin(phi),
        r * Math.cos(phi) * Math.cos(lam)
      ];
    }

    // Rotate 3D point by yaw (around Y) then pitch (around X)
    function rotatePt(v, yaw, pitch) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const x1 = v[0] * cy + v[2] * sy;
      const z1 = -v[0] * sy + v[2] * cy;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const y2 = v[1] * cp - z1 * sp;
      const z2 = v[1] * sp + z1 * cp;
      return [x1, y2, z2];
    }

    // Perspective projection
    function project(v, cx, cy, radius) {
      const camD = 3.2;
      const scale = camD / (camD - v[2]);
      return {
        x: cx + v[0] * radius * scale,
        y: cy - v[1] * radius * scale,
        z: v[2],
        s: scale
      };
    }

    // Precompute elevated geodesic arcs linking our 4 real locations:
    // 0 Mawanella <-> 1 Hyderabad (Bots), 2 Mumbai (Discord Voice), 3 Singapore (Game Servers)
    const arcPairs = [
      [0, 1], [0, 2], [1, 2], [0, 3], [1, 3]
    ].filter(([a, b]) => hubs[a] && hubs[b]);
    const arcs = arcPairs.map(([aIdx, bIdx], idx) => {
      const va = latLonToVec(hubs[aIdx].lat, hubs[aIdx].lon, 1);
      const vb = latLonToVec(hubs[bIdx].lat, hubs[bIdx].lon, 1);
      const steps = 32;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        // Nlerp + radial altitude lift
        const x = va[0] + (vb[0] - va[0]) * t;
        const y = va[1] + (vb[1] - va[1]) * t;
        const z = va[2] + (vb[2] - va[2]) * t;
        const len = Math.hypot(x, y, z) || 1;
        const lift = 1 + Math.sin(t * Math.PI) * 0.22;
        pts.push([(x / len) * lift, (y / len) * lift, (z / len) * lift]);
      }
      return { pts, aIdx, bIdx, phase: idx * 0.37 };
    });

    // State: yaw & pitch so active hub faces camera (+Z)
    // When hub is at (lat, lon), yaw = -lon*DEG and pitch = lat*DEG brings it to (0, 0, +1)
    let activeIdx = 0;
    let yaw = -hubs[0].lon * DEG;
    let pitch = hubs[0].lat * DEG;
    let targetYaw = yaw;
    let targetPitch = pitch;
    let velYaw = 0, velPitch = 0;
    let dragging = false, hasTarget = true;
    let lastX = 0, lastY = 0;
    let lastInteraction = -10;

    function formatCoords(lat, lon) {
      let dLon = ((lon + 180) % 360 + 360) % 360 - 180;
      const ns = lat >= 0 ? "N" : "S";
      const ew = dLon >= 0 ? "E" : "W";
      return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(dLon).toFixed(2)}°${ew}`;
    }

    const filterBtns = [];
    function selectHub(idx, animate) {
      activeIdx = idx;
      const h = hubs[idx];
      // Shortest angular path for yaw
      const desiredYaw = -h.lon * DEG;
      let diff = ((desiredYaw - yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      targetYaw = yaw + diff;
      targetPitch = clamp(h.lat * DEG, -1.15, 1.15);
      hasTarget = true;
      velYaw = 0; velPitch = 0;

      filterBtns.forEach((b, i) => b.classList.toggle("is-active", i === idx));
      if (cityEl) cityEl.textContent = h.city || h.name;
      if (roleEl) roleEl.textContent = h.role || h.id;
      const msg = h.statusLine || `${h.city.toUpperCase()} · ${h.role || h.id}`;
      if (statusEl) {
        if (animate) PX.scramble(statusEl, msg, { duration: 640 });
        else statusEl.textContent = msg;
      }
      if (descEl) descEl.textContent = h.desc || "";
      if (animate) PX.audio.blip(940 + idx * 65, 0.045, 0.035);
    }

    if (filtersEl) {
      filtersEl.innerHTML = "";
      hubs.forEach((h, i) => {
        const b = PX.el("button", "btn btn--rail", `<span>${h.name}</span><small>${h.shortLabel || h.id}</small>`);
        b.type = "button";
        b.addEventListener("click", () => selectHub(i, true));
        filtersEl.appendChild(b);
        filterBtns.push(b);
      });
    }
    selectHub(0, false);

    // Drag interactions (mouse + touch via Pointer Events)
    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      hasTarget = false;
      lastX = e.clientX;
      lastY = e.clientY;
      velYaw = 0; velPitch = 0;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      velYaw = dx * 0.007;
      velPitch = dy * 0.007;
      yaw += velYaw;
      pitch = clamp(pitch + velPitch, -1.25, 1.25);
      lastInteraction = PX.state.time;
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      lastInteraction = PX.state.time;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    /* ---------- Render Loop (visibility-gated) ---------- */
    PX.addTicker(section, (time, dt) => {
      const { d, cw, ch } = PX.fitCanvas(canvas, 2);

      if (!dragging) {
        if (hasTarget) {
          yaw = damp(yaw, targetYaw, 5.5, dt);
          pitch = damp(pitch, targetPitch, 5.5, dt);
          if (Math.abs(yaw - targetYaw) < 0.002 && Math.abs(pitch - targetPitch) < 0.002) {
            hasTarget = false;
            lastInteraction = time - 1.5;
          }
        } else {
          // Decay inertia + gentle idle rotation
          yaw += velYaw;
          pitch = clamp(pitch + velPitch, -1.25, 1.25);
          velYaw *= Math.pow(0.06, dt);
          velPitch *= Math.pow(0.06, dt);
          if (time - lastInteraction > 2.2) {
            yaw += dt * 0.14;
          }
        }
      }

      // Live coordinates corresponding to current globe center
      const curLat = pitch / DEG;
      const curLon = -yaw / DEG;
      if (coordsEl) coordsEl.textContent = formatCoords(curLat, curLon);

      ctx.save();
      ctx.scale(d, d);
      ctx.clearRect(0, 0, cw, ch);

      const cx = cw * 0.5, cy = ch * 0.5;
      const radius = Math.min(cw, ch) * 0.34;
      const compassR = Math.min(cw, ch) * 0.445;

      // Subtle architectural crosshairs behind globe
      ctx.strokeStyle = "rgba(26,26,26,0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - compassR - 14, cy); ctx.lineTo(cx + compassR + 14, cy);
      ctx.moveTo(cx, cy - compassR - 14); ctx.lineTo(cx, cy + compassR + 14);
      ctx.stroke();

      // Outer calibrated 72-tick compass ring
      ctx.strokeStyle = "rgba(26,26,26,0.22)";
      ctx.beginPath(); ctx.arc(cx, cy, compassR, 0, Math.PI * 2); ctx.stroke();

      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2 - Math.PI * 0.5;
        const major = i % 6 === 0;
        const cardinal = i % 18 === 0;
        const r1 = compassR;
        const r2 = compassR - (cardinal ? 13 : major ? 8 : 4);
        ctx.strokeStyle = cardinal ? C.accent : (major ? "rgba(26,26,26,0.72)" : "rgba(26,26,26,0.3)");
        ctx.lineWidth = cardinal ? 1.6 : 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();

        if (cardinal) {
          const degLbl = PX.pad(i * 5, 3) + "°";
          ctx.fillStyle = "rgba(26,26,26,0.65)";
          ctx.fillText(degLbl, cx + Math.cos(a) * (compassR + 16), cy + Math.sin(a) * (compassR + 16));
        }
      }

      // Rotating compass pointer synced to globe yaw
      const azAngle = -yaw - Math.PI * 0.5;
      ctx.fillStyle = C.accent;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(azAngle) * compassR, cy + Math.sin(azAngle) * compassR, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Helper to stroke wireframe polyline split into front (z >= 0) and back (z < 0)
      function drawWireCurve(points, frontStyle, backStyle, lineW = 1) {
        for (let i = 0; i < points.length - 1; i++) {
          const a = points[i], b = points[i + 1];
          const midZ = (a.z + b.z) * 0.5;
          ctx.strokeStyle = midZ >= 0 ? frontStyle : backStyle;
          ctx.lineWidth = midZ >= 0 ? lineW : lineW * 0.75;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Latitude hairlines (-60 to +60 every 20 deg, plus Equator emphasized)
      for (let lat = -60; lat <= 60; lat += 20) {
        const pts = [];
        for (let s = 0; s <= 64; s++) {
          const lon = (s / 64) * 360 - 180;
          pts.push(project(rotatePt(latLonToVec(lat, lon, 1), yaw, pitch), cx, cy, radius));
        }
        const eq = lat === 0;
        drawWireCurve(
          pts,
          eq ? "rgba(26,26,26,0.48)" : "rgba(26,26,26,0.22)",
          eq ? "rgba(26,26,26,0.12)" : "rgba(26,26,26,0.065)",
          eq ? 1.25 : 0.9
        );
      }

      // Longitude meridians (12 meridians = every 30 deg)
      for (let lon = 0; lon < 180; lon += 30) {
        const pts = [];
        for (let s = 0; s <= 64; s++) {
          const a = (s / 64) * Math.PI * 2;
          const v = [Math.sin(a) * Math.sin(lon * DEG), Math.cos(a), Math.sin(a) * Math.cos(lon * DEG)];
          pts.push(project(rotatePt(v, yaw, pitch), cx, cy, radius));
        }
        drawWireCurve(pts, "rgba(26,26,26,0.22)", "rgba(26,26,26,0.065)", 0.9);
      }

      // Outer horizon rim circle of the projected sphere
      const horizonR = radius * (3.2 / Math.sqrt(3.2 * 3.2 - 1));
      ctx.strokeStyle = "rgba(26,26,26,0.52)";
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(cx, cy, horizonR, 0, Math.PI * 2); ctx.stroke();

      // Elevated curved geodesic arcs + animated data pulses
      arcs.forEach((arc) => {
        const proj = arc.pts.map((p) => project(rotatePt(p, yaw, pitch), cx, cy, radius));
        const activeArc = arc.aIdx === activeIdx || arc.bIdx === activeIdx;
        drawWireCurve(
          proj,
          activeArc ? "rgba(253,68,73,0.88)" : "rgba(253,68,73,0.34)",
          "rgba(253,68,73,0.08)",
          activeArc ? 1.65 : 1.0
        );

        // Moving signal packet along arc
        const t = (time * 0.32 + arc.phase) % 1;
        const idx = Math.floor(t * (proj.length - 1));
        const p = proj[idx];
        if (p && p.z > -0.15) {
          ctx.fillStyle = C.accent;
          ctx.fillRect(p.x - 2.2, p.y - 2.2, 4.4, 4.4);
        }
      });

      // Pulsing hub pins
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      hubs.forEach((h, i) => {
        const p = project(rotatePt(latLonToVec(h.lat, h.lon, 1.005), yaw, pitch), cx, cy, radius);
        const front = p.z > 0.02;
        const isActive = i === activeIdx;

        if (!front) {
          ctx.fillStyle = "rgba(26,26,26,0.2)";
          ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
          return;
        }

        // Pulsing accent ring
        const pulse = ((time * 0.9 + i * 0.25) % 1);
        ctx.strokeStyle = `rgba(253, 68, 73, ${(1 - pulse) * (isActive ? 0.9 : 0.45)})`;
        ctx.lineWidth = isActive ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4 + pulse * (isActive ? 22 : 12), 0, Math.PI * 2);
        ctx.stroke();

        // Sharp square pin
        const sz = isActive ? 7 : 5;
        ctx.fillStyle = C.accent;
        ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
        if (isActive) {
          ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2;
          ctx.strokeRect(p.x - 6, p.y - 6, 12, 12);
        }

        // Hub label pill (0px radius) with smart offsets so nearby South Asia cities never overlap
        ctx.font = (isActive ? '600 ' : '500 ') + '10px "JetBrains Mono", monospace';
        const baseName = (h.shortLabel || h.city || h.id).toUpperCase();
        const lbl = isActive ? `${baseName} · ${h.id}` : baseName;
        const tw = ctx.measureText(lbl).width + 10;
        const ox = h.labelOffset ? h.labelOffset[0] : 10;
        const oy = h.labelOffset ? h.labelOffset[1] : 0;
        const lx = h.alignRight ? (p.x + ox - tw) : (p.x + ox);
        const ly = p.y + oy - 9;
        ctx.fillStyle = isActive ? C.ink : "rgba(236,236,232,0.92)";
        ctx.fillRect(lx, ly, tw, 18);
        ctx.strokeStyle = isActive ? C.accent : "rgba(26,26,26,0.3)";
        ctx.lineWidth = 1;
        ctx.strokeRect(lx, ly, tw, 18);
        ctx.fillStyle = isActive ? C.paper : C.ink;
        ctx.fillText(lbl, lx + 5, ly + 9.5);
      });

      ctx.restore();
    });
  };
})();
