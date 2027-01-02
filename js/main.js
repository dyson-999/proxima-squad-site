/* =====================================================================
   PROXIMA SQUAD — main bootstrap
   Hydrates official wordmarks, persistent chrome, 10-column shutter menu,
   SVG sine-wave sound toggle, UTC clocks, modals, preloader, and starts
   all 8 section controllers + visibility-gated RAF loop.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const CFG = PX.cfg;

  /* ---------------- Inject official vector wordmarks ---------------- */
  PX.$$("[data-wordmark]").forEach((el) => {
    el.innerHTML = PX.wordmarkSVG(CFG.brand.name);
  });

  /* ---------------- Hydrate Hero Copy ---------------- */
  const heroTag = PX.$("#heroTag");
  const heroCoords = PX.$("#heroCoords");
  const heroH1 = PX.$("#heroH1");
  const heroStatement = PX.$("#heroStatement");
  const heroCue = PX.$("#heroCue");
  const stage2Tag = PX.$("#stage2Tag");
  const stage2Caption = PX.$("#stage2Caption");
  const helixTag = PX.$("#helixTag");
  const helixKicker = PX.$("#helixKicker");

  if (heroTag) heroTag.textContent = CFG.hero.tag;
  if (heroCoords) heroCoords.textContent = CFG.brand.coords;
  if (heroStatement) heroStatement.textContent = CFG.hero.statement;
  if (heroCue) heroCue.textContent = CFG.hero.scrollCue;
  if (stage2Tag) stage2Tag.textContent = CFG.hero.stage2Tag;
  if (stage2Caption) stage2Caption.textContent = CFG.hero.stage2Caption;
  if (helixTag) helixTag.textContent = CFG.squads.tag;
  if (helixKicker) helixKicker.textContent = CFG.squads.kicker;

  // Editorial H1 using the full Proxima Squad name
  if (heroH1) {
    heroH1.innerHTML = [
      `<span class="line"><span>Proxima Squad</span></span>`,
      `<span class="line"><span>is a Discord home</span></span>`,
      `<span class="line"><span>for the late lobby.</span></span>`
    ].join("");
  }

  /* ---------------- Topbar Navigation + Primary CTA ---------------- */
  const topNav = PX.$("#topNav");
  const chromeCta = PX.$("#chromeCta");
  if (chromeCta) {
    chromeCta.href = CFG.links.discord;
    const sp = chromeCta.querySelector("span");
    if (sp) sp.textContent = CFG.links.primaryCtaLabel;
  }

  const navLinks = [];
  if (topNav) {
    topNav.innerHTML = "";
    CFG.nav.forEach((n) => {
      const a = document.createElement("a");
      a.href = "#" + n.id;
      a.textContent = n.label;
      a.dataset.target = n.id;
      a.addEventListener("click", (e) => {
        e.preventDefault();
        PX.audio.blip(1100, 0.04, 0.03);
        PX.scrollToId(n.id);
      });
      topNav.appendChild(a);
      navLinks.push(a);
    });
  }

  // Highlight exclusively ONE active section in topbar (deterministic scroll check, zero double-brackets)
  const navSections = CFG.nav.map((n) => document.getElementById(n.id)).filter(Boolean);
  let lastActiveNav = "";
  function updateActiveNav() {
    const threshold = window.innerHeight * 0.42;
    let activeId = navSections[0] ? navSections[0].id : "";
    for (let i = 0; i < navSections.length; i++) {
      if (navSections[i].getBoundingClientRect().top <= threshold) {
        activeId = navSections[i].id;
      }
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24 && navSections.length) {
      activeId = navSections[navSections.length - 1].id;
    }
    if (activeId !== lastActiveNav) {
      lastActiveNav = activeId;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.target === activeId));
    }
  }
  window.addEventListener("scroll", updateActiveNav, { passive: true });
  PX.onResize(updateActiveNav);
  updateActiveNav();

  // Brand topbar link -> Relativistic Warp Jump when scrolled down!
  const brandLink = PX.$(".topbar__brand");
  if (brandLink) {
    brandLink.addEventListener("click", (e) => {
      e.preventDefault();
      if ((window.scrollY || 0) > 400 && PX.warpToTop) PX.warpToTop();
      else window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------------- Animated SVG Sine-Wave Sound Toggle ---------------- */
  const soundBtn = PX.$("#soundToggle");
  const soundWave = PX.$("#soundWave");
  const soundLabel = PX.$("#soundLabel");

  if (soundBtn) {
    soundBtn.addEventListener("click", () => {
      const on = PX.audio.toggle();
      soundBtn.setAttribute("aria-pressed", String(on));
      if (soundLabel) soundLabel.textContent = on ? "Sound on" : "Sound off";
      if (on) PX.audio.blip(1280, 0.06, 0.04);
    });
  }

  if (soundWave) {
    PX.addTicker(null, (time) => {
      const amp = PX.audio.amp * 5.6;
      if (amp < 0.05) {
        soundWave.setAttribute("d", "M0 8 L32 8");
        return;
      }
      let d = "M0 8";
      for (let x = 2; x <= 32; x += 2) {
        const env = Math.sin((x / 32) * Math.PI);
        const y = 8 + Math.sin(x * 0.44 - time * 8.5) * amp * env;
        d += ` L${x} ${y.toFixed(2)}`;
      }
      soundWave.setAttribute("d", d);
    });
  }

  /* ---------------- 10-Column Fullscreen Shutter Menu ---------------- */
  const menu = PX.$("#menu");
  const menuOpenBtn = PX.$("#menuOpen");
  const menuLabel = PX.$("#menuLabel");
  const menuLinksEl = PX.$("#menuLinks");
  const menuUtilsEl = PX.$("#menuUtils");
  const menuCoords = PX.$("#menuCoords");
  const shutters = PX.$$(".menu__shutters i", menu);

  if (menuCoords) menuCoords.textContent = CFG.brand.coords + " // " + CFG.brand.name.toUpperCase();

  // Staggered shutter delays across 10 vertical columns
  shutters.forEach((col, i) => {
    col.style.transitionDelay = `${(i * 38)}ms`;
  });

  if (menuLinksEl) {
    menuLinksEl.innerHTML = "";
    CFG.nav.forEach((n, i) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = "#" + n.id;
      a.innerHTML = `<small>${PX.pad(i + 1)}</small><span>${n.label}</span>`;
      a.style.setProperty("--m-delay", `${360 + i * 42}ms`);
      a.addEventListener("click", (e) => {
        e.preventDefault();
        closeMenu();
        setTimeout(() => PX.scrollToId(n.id), 320);
      });
      li.appendChild(a);
      menuLinksEl.appendChild(li);
    });
  }

  if (menuUtilsEl) {
    menuUtilsEl.innerHTML = "";
    const joinBtn = PX.el("a", "btn btn--rail", `<span>${CFG.links.primaryCtaLabel}</span><b class="btn__arrow">↗</b>`);
    joinBtn.href = CFG.links.discord; joinBtn.target = "_blank"; joinBtn.rel = "noopener";
    const passBtn = PX.el("button", "btn btn--rail", `<span>Mint squad pass</span><b class="btn__arrow">→</b>`);
    passBtn.type = "button";
    passBtn.addEventListener("click", () => { closeMenu(); setTimeout(() => PX.openPassModal && PX.openPassModal(), 340); });
    const duelBtn = PX.el("button", "btn btn--rail", `<span>High Noon Duel</span><b class="btn__arrow">→</b>`);
    duelBtn.type = "button";
    duelBtn.addEventListener("click", () => { closeMenu(); setTimeout(() => PX.openDuelModal && PX.openDuelModal(), 340); });
    const askBtn = PX.el("button", "btn btn--rail", `<span>Ask Prox Morgan</span><b class="btn__arrow">→</b>`);
    askBtn.type = "button";
    askBtn.addEventListener("click", () => { closeMenu(); setTimeout(() => PX.openAskModal && PX.openAskModal(), 340); });
    const proxBtn = PX.el("button", "btn btn--rail", `<span>Proxima Centauri 3D</span><b class="btn__arrow">✦</b>`);
    proxBtn.type = "button";
    proxBtn.addEventListener("click", () => { closeMenu(); setTimeout(() => PX.openProximaModal && PX.openProximaModal(), 340); });
    const sndBtn = PX.el("button", "btn btn--rail", `<span>Toggle audio</span><b class="btn__arrow">♪</b>`);
    sndBtn.type = "button";
    sndBtn.addEventListener("click", () => soundBtn && soundBtn.click());
    menuUtilsEl.append(joinBtn, askBtn, duelBtn, proxBtn, passBtn, sndBtn);
  }

  let isMenuOpen = false;
  let closeTimer = null;
  function openMenu() {
    if (isMenuOpen || !menu) return;
    isMenuOpen = true;
    if (closeTimer) clearTimeout(closeTimer);
    shutters.forEach((col, i) => {
      col.style.transitionDelay = `${i * 38}ms`;
    });
    PX.$$(".menu__links a", menu).forEach((a, i) => {
      a.style.setProperty("--m-delay", `${340 + i * 40}ms`);
    });
    menu.classList.remove("is-closing");
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    document.body.classList.add("menu-open");
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "true");
    if (menuLabel) menuLabel.textContent = "Close";
    if (PX.audio.menu) PX.audio.menu(true);
    else PX.audio.blip(780, 0.06, 0.035);
  }
  function closeMenu() {
    if (!isMenuOpen || !menu) return;
    isMenuOpen = false;
    if (closeTimer) clearTimeout(closeTimer);
    // Reverse stagger: links tuck away first, then vertical shutters retract bottom-to-top right-to-left
    PX.$$(".menu__links a", menu).forEach((a) => {
      a.style.setProperty("--m-delay", "0ms");
    });
    shutters.forEach((col, i) => {
      col.style.transitionDelay = `${110 + (shutters.length - 1 - i) * 34}ms`;
    });
    menu.classList.add("is-closing");
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    document.body.classList.remove("menu-open");
    if (menuOpenBtn) menuOpenBtn.setAttribute("aria-expanded", "false");
    if (menuLabel) menuLabel.textContent = "Menu";
    if (PX.audio.menu) PX.audio.menu(false);
    else PX.audio.blip(520, 0.05, 0.03);
    closeTimer = setTimeout(() => menu.classList.remove("is-closing"), 1120);
  }
  if (menuOpenBtn) {
    menuOpenBtn.addEventListener("click", () => (isMenuOpen ? closeMenu() : openMenu()));
  }

  /* ---------------- Live Sri Lanka Time (GMT+5:30) Clocks ---------------- */
  const utcClock = PX.$("#utcClock");
  const utcDate = PX.$("#utcDate");
  const ctaClock = PX.$("#ctaClock");
  const footerClock = PX.$("#footerClock");
  const SL_OFFSET_MS = 5.5 * 3600 * 1000;

  function updateClocks() {
    const d = new Date(Date.now() + SL_OFFSET_MS);
    const hh = PX.pad(d.getUTCHours());
    const mm = PX.pad(d.getUTCMinutes());
    const ss = PX.pad(d.getUTCSeconds());
    const dateStr = `${d.getUTCFullYear()}-${PX.pad(d.getUTCMonth() + 1)}-${PX.pad(d.getUTCDate())}`;
    if (utcClock) utcClock.textContent = `${hh}:${mm}:${ss}`;
    if (utcDate) utcDate.textContent = `${dateStr} · GMT+5:30`;
    if (ctaClock) ctaClock.textContent = `SL TIME ${hh}:${mm}:${ss}`;
    if (footerClock) footerClock.textContent = `SRI LANKA ${hh}:${mm}:${ss} // ${dateStr}`;
  }
  updateClocks();
  setInterval(updateClocks, 1000);

  /* ---------------- Modals Management ---------------- */
  let activeModal = null;
  PX.openModal = function (modalEl) {
    if (!modalEl) return;
    activeModal = modalEl;
    modalEl.classList.add("is-open");
    modalEl.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  };
  PX.closeModal = function (modalEl) {
    const m = modalEl || activeModal;
    if (!m) return;
    if (m.id === "duelModal" && typeof PX.cleanupDuel === "function") {
      PX.cleanupDuel();
    }
    if (m.id === "askModal" && typeof PX.cleanupAsk === "function") {
      PX.cleanupAsk();
    }
    if (m.id === "proximaModal" && typeof PX.cleanupProxima === "function") {
      PX.cleanupProxima();
    }
    m.classList.remove("is-open");
    m.setAttribute("aria-hidden", "true");
    if (activeModal === m) activeModal = null;
    if (!activeModal) document.body.classList.remove("modal-open");
  };
  PX.$$(".modal").forEach((m) => {
    PX.$$("[data-close]", m).forEach((el) => el.addEventListener("click", () => PX.closeModal(m)));
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (activeModal) PX.closeModal(activeModal);
      else if (isMenuOpen) closeMenu();
    }
    if (activeModal && activeModal.id === "archiveModal") {
      if (e.key === "ArrowLeft") PX.$("#amPrev")?.click();
      if (e.key === "ArrowRight") PX.$("#amNext")?.click();
    }
  });

  /* ---------------- Initialize All Sections (Fault-Isolated) ---------------- */
  function safeInit(name, fn) {
    if (typeof fn !== "function") return;
    try { fn(); } catch (err) { console.warn("[PX] init skipped:", name, err); }
  }
  safeInit("intro", PX.initIntro);
  safeInit("helix", PX.initHelix);
  safeInit("about", PX.initAbout);
  safeInit("archive", PX.initArchive);
  safeInit("stars", PX.initStars);
  safeInit("globe", PX.initGlobe);
  safeInit("quotes", PX.initQuotes);
  safeInit("founders", PX.initFounders);
  safeInit("devSpotlight", PX.initDevSpotlight);
  safeInit("merch", PX.initMerch);
  safeInit("cta", PX.initCTA);
  safeInit("footer", PX.initFooter);
  safeInit("duel", PX.initDuel);
  safeInit("ask", PX.initAskProx);
  safeInit("proxima", PX.initProxima);
  safeInit("motion", PX.initMotion);
  safeInit("live", PX.initLive);

  PX.startLoop();

  /* ---------------- Boot Preloader (000 -> 100) ---------------- */
  const pre = PX.$("#preloader");
  const preCount = PX.$("#preCount");
  const preLine = PX.$("#preLine");
  const preStatus = PX.$("#preStatus");
  const preCoords = PX.$("#preCoords");
  if (preCoords) preCoords.textContent = CFG.brand.coords;

  const urlPassSerial = (function () {
    try {
      const sp = new URLSearchParams(window.location.search);
      const val = (sp.get("pass") || "").trim().toUpperCase();
      return /^PRX-[A-F0-9]{4}-[A-F0-9]{4}$/.test(val) ? val : "";
    } catch (_) {
      return "";
    }
  })();

  const urlPassAuth = (function () {
    try {
      const sp = new URLSearchParams(window.location.search);
      const val = (sp.get("pass_auth") || "").trim().toLowerCase();
      if (!val) return "";
      sp.delete("pass_auth");
      const nextUrl = window.location.pathname + (sp.toString() ? "?" + sp.toString() : "") + window.location.hash;
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, "", nextUrl);
      }
      return val;
    } catch (_) {
      return "";
    }
  })();

  const urlDuelChallenge = (function () {
    try {
      const sp = new URLSearchParams(window.location.search);
      const ms = parseInt(sp.get("duel") || "", 10);
      if (!isFinite(ms) || ms < 80 || ms > 2500) return null;
      const by = (sp.get("by") || "SQUADMATE").trim().replace(/[^\w\s.\-]/g, "").slice(0, 20) || "SQUADMATE";
      return { challengeMs: ms, challengeBy: by };
    } catch (_) {
      return null;
    }
  })();

  const lines = CFG.preloader.lines;
  const bootStart = performance.now();
  const bootDur = (PX.reduced || urlPassSerial || urlPassAuth || urlDuelChallenge) ? 220 : 1250;
  let bootFinished = false;

  function finishBoot() {
    if (bootFinished) return;
    bootFinished = true;
    if (preCount) preCount.textContent = "100";
    if (preLine) preLine.style.transform = "scaleX(1)";
    if (preStatus) preStatus.textContent = lines[lines.length - 1] || "Ready";
    document.documentElement.classList.remove("is-loading");
    document.body.classList.add("is-ready");
    if (pre) {
      pre.classList.add("is-done");
      setTimeout(() => pre.remove(), 1100);
    }
    if (urlPassSerial && typeof PX.verifyPassBySerial === "function") {
      PX.verifyPassBySerial(urlPassSerial);
    } else if (urlPassAuth && typeof PX.handlePassAuthReturn === "function") {
      PX.handlePassAuthReturn(urlPassAuth);
    } else if (urlDuelChallenge && typeof PX.openDuelModal === "function") {
      PX.openDuelModal(urlDuelChallenge);
    }
  }

  function tickBoot(now) {
    if (bootFinished) return;
    const t = PX.m.clamp((now - bootStart) / bootDur);
    const eased = PX.m.easeInOutCubic(t);
    const pct = Math.round(eased * 100);
    if (preCount) preCount.textContent = PX.pad(pct, 3);
    if (preLine) preLine.style.transform = `scaleX(${eased.toFixed(4)})`;
    if (preStatus) {
      const idx = Math.min(lines.length - 1, Math.floor(t * lines.length));
      preStatus.textContent = lines[idx];
    }

    if (t < 1) {
      requestAnimationFrame(tickBoot);
    } else {
      finishBoot();
    }
  }
  requestAnimationFrame(tickBoot);
  setTimeout(finishBoot, bootDur + 1800);
})();
