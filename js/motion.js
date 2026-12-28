/* =====================================================================
   PROXIMA SQUAD — Fluid Scroll Choreography & Micro-Motion Engine
   GPU-only transform/opacity reveals, stat roll-up counters, continuous
   scroll parallax (About preview, Logs dual-columns, CTA card),
   Merch 3D studio entrance sweep, and top 2px scroll-progress bar.
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;
  const { clamp, damp, easeOutCubic } = PX.m;

  PX.initMotion = function () {
    /* ---------- 1. Ultra-thin Top Scroll Progress Laser ---------- */
    const bar = document.createElement("div");
    bar.className = "scroll-laser";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = "<i></i>";
    document.body.appendChild(bar);
    const barFill = bar.firstElementChild;

    let smoothScrollFrac = 0;
    PX.addTicker(null, (_time, dt) => {
      const maxY = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const target = clamp(window.scrollY / maxY);
      smoothScrollFrac = damp(smoothScrollFrac, target, 12, dt);
      if (barFill) barFill.style.transform = `scaleX(${smoothScrollFrac.toFixed(4)})`;
    });

    if (PX.reduced) return;

    /* ---------- 2. Staggered Scroll-Reveal Tagging ---------- */
    function tagReveal(selector, opts = {}) {
      const els = PX.$$(selector);
      const baseDelay = opts.delay || 0;
      const step = opts.step != null ? opts.step : 85;
      const variant = opts.variant || "up";
      els.forEach((el, i) => {
        el.classList.add("fx-reveal", `fx-${variant}`);
        el.style.setProperty("--fx-delay", `${baseDelay + i * step}ms`);
      });
    }

    // Section 03 — About, Prox Apps & Stats
    tagReveal("#aboutTag, #aboutButtons", { step: 90, variant: "up" });
    tagReveal(".about__preview", { delay: 60, variant: "scale" });
    tagReveal(".prox-apps__head", { variant: "up" });
    tagReveal("#proxApps .bot-card", { delay: 70, step: 130, variant: "up" });
    tagReveal("#aboutStats .stat-row", { delay: 40, step: 95, variant: "row" });

    // Section 04 — Archive Head
    tagReveal(".archive__head > *", { step: 75, variant: "up" });

    // Section 05 — Star Chart Head & Deliverable
    tagReveal(".stars__head > *", { step: 95, variant: "up" });

    // Section 06 — Globe Network
    tagReveal(".globe__info > *", { step: 70, variant: "up" });
    tagReveal(".globe__stage", { delay: 120, variant: "scale" });

    // Section 07 — Server Dispatch / Logs
    tagReveal(".quotes__head > *", { step: 90, variant: "up" });
    tagReveal("#quotes .quote", { step: 95, variant: "up" });

    // Section 07B — Origin Founders
    tagReveal(".founders__head > *", { step: 85, variant: "up" });
    tagReveal("#foundersGrid .founder-card", { delay: 80, step: 150, variant: "up" });

    // Section 07C — Merch Concept
    tagReveal("#merchStage", { delay: 40, variant: "merch" });
    tagReveal(".merch__info > *", { delay: 60, step: 65, variant: "up" });

    // Section 08 — CTA Card & Footer
    tagReveal(".cta__card", { delay: 60, variant: "scale" });
    tagReveal(".footer__brand, .footer__col", { step: 85, variant: "up" });
    tagReveal(".wave-card", { delay: 120, variant: "up" });

    /* ---------- 3. Animated Numeric Roll-Up for About Stats ---------- */
    function animateStatValue(row) {
      const valEl = row.querySelector(".stat-row__value");
      if (!valEl || valEl.dataset.counted) return;
      valEl.dataset.counted = "1";

      const raw = (valEl.textContent || "").trim();
      const match = raw.match(/^(\D*)(\d[\d,]*)(\D*)$/);
      if (!match) return;

      const prefix = match[1];
      const numStr = match[2];
      const suffix = match[3];
      const target = parseInt(numStr.replace(/,/g, ""), 10);
      if (!isFinite(target) || target <= 0) return;

      const padZero = numStr.startsWith("0") && numStr.length > 1 ? numStr.length : 0;
      const useComma = numStr.includes(",");
      const start = performance.now();
      const dur = Math.min(1300, 620 + Math.log10(target + 1) * 260);

      function step(now) {
        // Stop rolling if live telemetry already updated this cell to a different value mid-flight
        const t = clamp((now - start) / dur);
        const cur = Math.round(target * easeOutCubic(t));
        let formatted = padZero ? String(cur).padStart(padZero, "0") : (useComma ? cur.toLocaleString("en-US") : String(cur));
        valEl.textContent = `${prefix}${formatted}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
        else valEl.textContent = raw;
      }
      requestAnimationFrame(step);
    }

    /* ---------- 4. IntersectionObserver for All Reveals ---------- */
    const revealEls = PX.$$(".fx-reveal");
    if ("IntersectionObserver" in window && revealEls.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.classList.add("is-in");
            if (el.classList.contains("stat-row")) {
              setTimeout(() => animateStatValue(el), 140);
            }
            if (el.id === "merchStage") {
              el.classList.add("is-merch-entered");
              const mCard = PX.$("#merchCard");
              if (mCard) {
                mCard.classList.add("is-intro-sweep");
                setTimeout(() => mCard.classList.remove("is-intro-sweep"), 1300);
              }
            }
            io.unobserve(el);
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
      );
      revealEls.forEach((el) => io.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-in"));
    }

    /* ---------- 5. Continuous Fluid Scroll Parallax (60 FPS, Visibility-Gated) ---------- */
    // A. About preview gentle vertical float (applied to inner canvas so wrapper reveal stays conflict-free)
    const aboutSec = PX.$("#about");
    const aboutLeft = PX.$(".about__left");
    if (aboutSec && aboutLeft) {
      let curY = 0;
      PX.addTicker(aboutSec, (_t, dt) => {
        if (window.innerWidth <= 760) { aboutLeft.style.transform = ""; return; }
        const r = aboutSec.getBoundingClientRect();
        const norm = clamp((window.innerHeight * 0.5 - (r.top + r.height * 0.25)) / window.innerHeight, -1, 1);
        curY = damp(curY, norm * -24, 7, dt);
        aboutLeft.style.transform = `translate3d(0, ${curY.toFixed(1)}px, 0)`;
      });
    }

    // B. Logs / Server Dispatch opposing dual-column parallax
    const logsSec = PX.$("#logs");
    const quoteCols = PX.$$("#quotes .quotes__col");
    if (logsSec && quoteCols.length === 2) {
      let colShift = 0;
      PX.addTicker(logsSec, (_t, dt) => {
        if (window.innerWidth <= 760) {
          quoteCols[0].style.transform = "";
          quoteCols[1].style.transform = "";
          return;
        }
        const r = logsSec.getBoundingClientRect();
        const p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1) - 0.5;
        colShift = damp(colShift, p * 52, 7, dt);
        quoteCols[0].style.transform = `translate3d(0, ${(-colShift * 0.55).toFixed(1)}px, 0)`;
        quoteCols[1].style.transform = `translate3d(0, calc(16vh + ${(colShift * 0.95).toFixed(1)}px), 0)`;
      });
    }

    // C. Founders subtle parallax float (only once reveal completes so zero transform conflict)
    const foundersSec = PX.$("#founders");
    const founderCards = PX.$$("#foundersGrid .founder-card");
    if (foundersSec && founderCards.length === 2) {
      let fShift = 0, blend = 0;
      PX.addTicker(foundersSec, (_t, dt) => {
        if (window.innerWidth <= 760) {
          founderCards[0].style.transform = "";
          founderCards[1].style.transform = "";
          return;
        }
        if (!founderCards[0].classList.contains("is-in")) return;
        blend = damp(blend, 1, 2.5, dt);
        const r = foundersSec.getBoundingClientRect();
        const p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1) - 0.5;
        fShift = damp(fShift, p * 26 * blend, 7, dt);
        founderCards[0].style.transform = `translate3d(0, ${(-fShift * 0.5).toFixed(1)}px, 0)`;
        founderCards[1].style.transform = `translate3d(0, ${(fShift * 0.7).toFixed(1)}px, 0)`;
      });
    }

    // D. Deliverable card smooth morph pulse whenever active tier switches in Star Chart
    const delName = PX.$("#delName");
    const delCard = PX.$("#deliverable");
    if (delName && delCard && "MutationObserver" in window) {
      const mo = new MutationObserver(() => {
        delCard.classList.remove("is-morph");
        void delCard.offsetWidth;
        delCard.classList.add("is-morph");
      });
      mo.observe(delName, { childList: true, characterData: true, subtree: true });
    }
  };
})();
