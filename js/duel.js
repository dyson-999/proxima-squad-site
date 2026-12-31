/* =====================================================================
   PROXIMA SQUAD: High Noon Quick-Draw Duel Cinema Arena
   - Mode 1: Solo vs Prox Morgan (Ranch Hand / Camp Outlaw / Dead Eye)
   - Mode 2: Ghost-Duel vs real Discord squadmates (/api/duels)
   - Mode 3: Shareable Challenge Link (?duel=MS&by=NAME) + 2P Local (A vs L)
   - Real Prox Morgan RVC v2 voice cues + synthesized Web Audio revolver
     gunshot, hammer click, and rising heartbeat tension
   - Downloadable 1200x630 High Noon Scorecard PNG with real challenge QR
   ===================================================================== */
(function () {
  "use strict";
  const PX = (window.PX = window.PX || {});
  const C = PX.C;

  const BOSS_TIERS = [
    { id: "ranch",   name: "Ranch Hand",   baseMs: 345, jitter: 28, subtitle: "Warm-up outlaw draw" },
    { id: "outlaw",  name: "Camp Outlaw",  baseMs: 255, jitter: 18, subtitle: "Sharp frontier reflex" },
    { id: "deadeye", name: "Dead Eye",     baseMs: 195, jitter: 13, subtitle: "Prox Morgan legend pace" }
  ];

  const AUDIO_FILES = {
    standoff: "assets/audio/duel-standoff.mp3?v=2",
    draw:     "assets/audio/duel-draw.mp3?v=2",
    win:      "assets/audio/duel-win.mp3?v=2",
    foul:     "assets/audio/duel-foul.mp3?v=2"
  };

  const SFX_FILES = {
    gunshot: "assets/audio/duel-gunshot.mp3",
    cock:    "assets/audio/duel-cock.mp3",
    spin:    "assets/audio/duel-spin.mp3"
  };

  const BGM_FILE = "assets/audio/duel-bgm.mp3";

  PX.initDuel = function () {
    const modal = PX.$("#duelModal");
    if (!modal) return;

    const canvas = PX.$("#duelCanvas");
    const stageEl = PX.$("#duelStage");
    const modeBtns = PX.$$("#duelModes button");
    const subControls = PX.$("#duelSubControls");
    const serverRecEl = PX.$("#duelServerRec");
    const bestEl = PX.$("#duelBest");
    const soundBtn = PX.$("#duelSoundBtn");

    // Fighter HUDs
    const p1NameEl = PX.$("#duelP1Name");
    const p1SubEl = PX.$("#duelP1Sub");
    const p1TimeEl = PX.$("#duelP1Time");
    const p2AvEl = PX.$("#duelP2Av");
    const p2NameEl = PX.$("#duelP2Name");
    const p2SubEl = PX.$("#duelP2Sub");
    const p2TimeEl = PX.$("#duelP2Time");

    // Center prompt & controls
    const kickerEl = PX.$("#duelKicker");
    const promptEl = PX.$("#duelPrompt");
    const subPromptEl = PX.$("#duelSubPrompt");
    const startBtn = PX.$("#duelStartBtn");
    const resultBar = PX.$("#duelResultBar");
    const retryBtn = PX.$("#duelRetryBtn");
    const copyLinkBtn = PX.$("#duelCopyLinkBtn");
    const cardBtn = PX.$("#duelCardBtn");
    const nameInput = PX.$("#duelPlayerName");

    let mode = "boss"; // "boss" | "ghost" | "challenge" | "local2p"
    let bossIdx = 1; // Default Camp Outlaw (255ms)
    let duelists = [];
    let selectedGhost = null;
    let incomingChallenge = null; // { targetMs, by }
    let soundEnabled = true;

    // Gameplay state machine: "idle" | "standoff" | "draw" | "result"
    let phase = "idle";
    let waitTimer = null;
    let oppTimer = null;
    let heartbeatTimer = null;
    let tensionTimer = null;
    let winVoiceTimer = null;
    let drawAt = 0;
    let currentOppMs = 255;
    let lastResult = null; // { outcome, p1Ms, p2Ms, opponentName, mode, margin }
    let personalBest = null;
    let flashAlpha = 0;
    let shakeAmt = 0;
    let tension = 0;
    let rafId = null;

    try {
      const saved = parseInt(localStorage.getItem("px_duel_best") || "", 10);
      if (saved >= 80 && saved <= 2500) personalBest = saved;
      const savedName = localStorage.getItem("px_duel_name") || "";
      if (savedName && nameInput) nameInput.value = savedName.slice(0, 18);
    } catch (_) {}

    function updateBestHud() {
      if (bestEl) bestEl.textContent = personalBest ? `YOUR BEST: ${personalBest} MS` : "YOUR BEST: --";
    }
    updateBestHud();

    /* ---------- Audio Engine (Real Western BGM + Zero-Latency Revolver SFX & Arthur Morgan Voice) ---------- */
    const voiceBank = {};
    const voiceBuffers = {};
    let activeVoice = null;
    let activeVoiceSrc = null;
    Object.keys(AUDIO_FILES).forEach((k) => {
      const a = new Audio(AUDIO_FILES[k]);
      a.preload = "auto";
      voiceBank[k] = a;
    });

    // Real Spaghetti Western duel soundtrack (Old West Gunslingers by Steve Oxen, Fesliyan Studios)
    const bgmAudio = new Audio(BGM_FILE);
    bgmAudio.loop = true;
    bgmAudio.preload = "auto";
    bgmAudio.volume = 0;
    let bgmTargetVol = 0.28;
    let bgmFadeRaf = null;
    let voiceDuckTimer = null;

    function rampBgmTo(targetVol) {
      bgmTargetVol = soundEnabled ? targetVol : 0;
      if (bgmFadeRaf) cancelAnimationFrame(bgmFadeRaf);
      function step() {
        const cur = bgmAudio.volume;
        const diff = bgmTargetVol - cur;
        if (Math.abs(diff) < 0.01) {
          bgmAudio.volume = Math.max(0, Math.min(1, bgmTargetVol));
          if (bgmTargetVol === 0 && !bgmAudio.paused) {
            try { bgmAudio.pause(); } catch (_) {}
          }
          bgmFadeRaf = null;
          return;
        }
        bgmAudio.volume = Math.max(0, Math.min(1, cur + diff * 0.14));
        bgmFadeRaf = requestAnimationFrame(step);
      }
      bgmFadeRaf = requestAnimationFrame(step);
    }

    function startBgm(vol) {
      if (!soundEnabled) return;
      if (bgmAudio.paused) {
        bgmAudio.volume = 0.01;
        const p = bgmAudio.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
      rampBgmTo(typeof vol === "number" ? vol : 0.28);
    }

    function stopBgm(resetPos) {
      if (bgmFadeRaf) { cancelAnimationFrame(bgmFadeRaf); bgmFadeRaf = null; }
      if (voiceDuckTimer) { clearTimeout(voiceDuckTimer); voiceDuckTimer = null; }
      try {
        bgmAudio.pause();
        bgmAudio.volume = 0;
        if (resetPos) bgmAudio.currentTime = 0;
      } catch (_) {}
    }

    function stopVoice() {
      if (voiceDuckTimer) { clearTimeout(voiceDuckTimer); voiceDuckTimer = null; }
      if (activeVoiceSrc) {
        try { activeVoiceSrc.onended = null; activeVoiceSrc.stop(); } catch (_) {}
        activeVoiceSrc = null;
      }
      if (activeVoice) {
        try { activeVoice.pause(); activeVoice.currentTime = 0; } catch (_) {}
        activeVoice.onended = null;
        activeVoice = null;
      }
    }

    function playVoice(key) {
      if (!soundEnabled) return;
      stopVoice();
      if (!bgmAudio.paused) rampBgmTo(0.14);
      const restoreVol = phase === "standoff" ? 0.34 : 0.26;

      // Zero-latency Web Audio playback (frame-locked with DRAW! visual flash & hammer click)
      const ac = getSfxCtx();
      const vBuf = voiceBuffers[key];
      if (ac && vBuf) {
        const src = ac.createBufferSource();
        src.buffer = vBuf;
        const gain = ac.createGain();
        gain.gain.value = 0.98;
        src.connect(gain);
        gain.connect(ac.destination);
        activeVoiceSrc = src;
        src.onended = () => {
          if (activeVoiceSrc === src) activeVoiceSrc = null;
          if (soundEnabled && modal.classList.contains("is-open")) rampBgmTo(restoreVol);
        };
        const startOffset = key === "draw" ? 0.02 : 0;
        src.start(ac.currentTime, startOffset);
        return;
      }

      // Fallback to preloaded HTMLAudio element if buffer is still decoding
      const clip = voiceBank[key];
      if (!clip) return;
      activeVoice = clip;
      clip.currentTime = 0;
      clip.volume = 0.96;
      clip.onended = () => {
        if (activeVoice === clip && soundEnabled && modal.classList.contains("is-open")) {
          rampBgmTo(restoreVol);
        }
      };
      voiceDuckTimer = setTimeout(() => {
        if (soundEnabled && modal.classList.contains("is-open")) rampBgmTo(restoreVol);
      }, 3600);
      const p = clip.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    }

    let sfxCtx = null;
    const sfxBuffers = {};
    let sfxLoadStarted = false;

    function getSfxCtx() {
      if (!soundEnabled) return null;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!sfxCtx) sfxCtx = new AC();
      if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
      return sfxCtx;
    }

    function preloadRealSfx() {
      if (sfxLoadStarted) return;
      const ac = getSfxCtx();
      if (!ac) return;
      sfxLoadStarted = true;
      Object.keys(SFX_FILES).forEach((key) => {
        fetch(SFX_FILES[key])
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((buf) => (buf ? ac.decodeAudioData(buf.slice(0)) : null))
          .then((decoded) => { if (decoded) sfxBuffers[key] = decoded; })
          .catch(() => {});
      });
      Object.keys(AUDIO_FILES).forEach((key) => {
        fetch(AUDIO_FILES[key])
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((buf) => (buf ? ac.decodeAudioData(buf.slice(0)) : null))
          .then((decoded) => { if (decoded) voiceBuffers[key] = decoded; })
          .catch(() => {});
      });
    }

    function playSfxBuffer(key, opts) {
      if (!soundEnabled) return false;
      const o = opts || {};
      const ac = getSfxCtx();
      const buf = sfxBuffers[key];
      if (ac && buf) {
        const src = ac.createBufferSource();
        src.buffer = buf;
        if (o.rate) src.playbackRate.value = o.rate;
        const gain = ac.createGain();
        gain.gain.value = typeof o.vol === "number" ? o.vol : 0.9;
        if (typeof ac.createStereoPanner === "function" && typeof o.pan === "number") {
          const panner = ac.createStereoPanner();
          panner.pan.value = Math.max(-1, Math.min(1, o.pan));
          src.connect(gain);
          gain.connect(panner);
          panner.connect(ac.destination);
        } else {
          src.connect(gain);
          gain.connect(ac.destination);
        }
        src.start(ac.currentTime + (o.delay || 0));
        return true;
      }
      // HTMLAudio fallback if buffer is still decoding on first click
      try {
        const a = new Audio(SFX_FILES[key]);
        a.volume = Math.min(1, typeof o.vol === "number" ? o.vol : 0.9);
        if (o.delay) {
          setTimeout(() => { a.play().catch(() => {}); }, Math.round(o.delay * 1000));
        } else {
          a.play().catch(() => {});
        }
        return true;
      } catch (_) {
        return false;
      }
    }

    function playHeartbeat(intensity) {
      const ac = getSfxCtx();
      if (!ac) return;
      const now = ac.currentTime;
      [0, 0.16].forEach((offset, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + offset);
        osc.frequency.exponentialRampToValueAtTime(30, now + offset + 0.12);
        const vol = (idx === 0 ? 0.18 : 0.11) * (0.7 + intensity * 0.55);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(vol, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
    }

    function playChamberSpin() {
      playSfxBuffer("spin", { vol: 0.72, rate: 1.0 });
    }

    function playHammerClick(rate) {
      if (playSfxBuffer("cock", { vol: 0.92, rate: rate || 1.0 })) return;
      const ac = getSfxCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1650, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    function playRevolverShot(opts) {
      const o = opts || {};
      if (playSfxBuffer("gunshot", { vol: o.vol || 0.98, rate: o.rate || 1.0, pan: o.pan || 0, delay: o.delay || 0 })) {
        return;
      }
      const ac = getSfxCtx();
      if (!ac) return;
      const now = ac.currentTime + (o.delay || 0);
      const len = Math.floor(ac.sampleRate * 0.42);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1150, now);
      bp.frequency.exponentialRampToValueAtTime(240, now + 0.36);
      bp.Q.value = 0.7;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(0.55, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(ac.destination);
      noise.start(now);
    }

    function clearTimers() {
      if (waitTimer) { clearTimeout(waitTimer); waitTimer = null; }
      if (oppTimer) { clearTimeout(oppTimer); oppTimer = null; }
      if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
      if (tensionTimer) { clearTimeout(tensionTimer); tensionTimer = null; }
      if (winVoiceTimer) { clearTimeout(winVoiceTimer); winVoiceTimer = null; }
    }

    /* ---------- Live Duelists Loader (/api/duels) ---------- */
    async function loadDuelists() {
      const endpoint = (PX.cfg.duel && PX.cfg.duel.endpoint) || "/api/duels";
      try {
        const res = await fetch(endpoint, { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data || !data.ok || !Array.isArray(data.duelists)) return;
        duelists = data.duelists;
        if (!selectedGhost && duelists.length) selectedGhost = duelists[0];
        if (serverRecEl) {
          serverRecEl.textContent = data.fastestMs && data.fastestHolder
            ? `SERVER RECORD: ${data.fastestMs} MS (${data.fastestHolder.toUpperCase()})`
            : `SQUAD GUNSLINGERS SYNCED (${duelists.length})`;
        }
        if (mode === "ghost") {
          renderSubControls();
          syncFighterCards();
        }
      } catch (_) {}
    }

    function getGhostTargetMs(g) {
      if (!g) return 260;
      if (g.hasRecord && g.fastestDrawMs) return g.fastestDrawMs;
      // Deterministic realistic target for squadmates who haven't recorded a Discord duel yet
      const seed = String(g.serial || g.callsign || "PX").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
      return 225 + (seed % 115);
    }

    function getPlayerCallsign() {
      const raw = (nameInput && nameInput.value.trim()) || "";
      return raw || "OUTLAW";
    }

    function syncFighterCards() {
      const p1 = getPlayerCallsign();
      if (p1NameEl) p1NameEl.textContent = mode === "local2p" ? "PLAYER 1 (KEY A)" : p1.toUpperCase();
      if (p1SubEl) p1SubEl.textContent = mode === "local2p" ? "PRESS [A] ON DRAW" : "CLICK / TAP / SPACE";

      if (mode === "boss") {
        const b = BOSS_TIERS[bossIdx];
        if (p2AvEl) { p2AvEl.src = "assets/bots/prox-morgan.jpg"; p2AvEl.hidden = false; }
        if (p2NameEl) p2NameEl.textContent = "PROX MORGAN";
        if (p2SubEl) p2SubEl.textContent = `${b.name.toUpperCase()} · ~${b.baseMs} MS`;
      } else if (mode === "ghost") {
        if (selectedGhost) {
          if (p2AvEl) {
            p2AvEl.src = selectedGhost.avatarProxy || "assets/bots/prox-morgan.jpg";
            p2AvEl.hidden = false;
          }
          if (p2NameEl) p2NameEl.textContent = String(selectedGhost.callsign || "SQUADMATE").toUpperCase();
          const tms = getGhostTargetMs(selectedGhost);
          const tag = selectedGhost.hasRecord ? `DISCORD RECORD: ${tms} MS` : `CAMP TARGET: ~${tms} MS`;
          if (p2SubEl) p2SubEl.textContent = `${String(selectedGhost.rank || "OUTLAW").toUpperCase()} · ${tag}`;
        } else {
          if (p2AvEl) { p2AvEl.src = "assets/bots/prox-morgan.jpg"; p2AvEl.hidden = false; }
          if (p2NameEl) p2NameEl.textContent = "SYNCING SQUAD...";
          if (p2SubEl) p2SubEl.textContent = "LOADING PROX MORGAN STATS";
        }
      } else if (mode === "challenge") {
        if (p2AvEl) { p2AvEl.src = "assets/bots/prox-morgan.jpg"; p2AvEl.hidden = false; }
        if (incomingChallenge) {
          if (p2NameEl) p2NameEl.textContent = incomingChallenge.by.toUpperCase();
          if (p2SubEl) p2SubEl.textContent = `CHALLENGE TARGET: ${incomingChallenge.targetMs} MS`;
        } else {
          if (p2NameEl) p2NameEl.textContent = "OPEN CHALLENGE";
          if (p2SubEl) p2SubEl.textContent = "SET A TIME & COPY LINK FOR DISCORD";
        }
      } else if (mode === "local2p") {
        if (p2AvEl) { p2AvEl.src = "assets/bots/prox-morgan.jpg"; p2AvEl.hidden = false; }
        if (p2NameEl) p2NameEl.textContent = "PLAYER 2 (KEY L)";
        if (p2SubEl) p2SubEl.textContent = "PRESS [L] ON DRAW";
      }
    }

    function renderSubControls() {
      if (!subControls) return;
      subControls.innerHTML = "";

      if (mode === "boss") {
        BOSS_TIERS.forEach((b, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "duel-chip mono" + (idx === bossIdx ? " is-active" : "");
          btn.textContent = `${b.name} (~${b.baseMs}ms)`;
          btn.addEventListener("click", () => {
            bossIdx = idx;
            resetArena();
            PX.audio.blip(840 + idx * 120, 0.04, 0.03);
          });
          subControls.appendChild(btn);
        });
      } else if (mode === "ghost") {
        if (!duelists.length) {
          const empty = document.createElement("span");
          empty.className = "duel-chip-note mono";
          empty.textContent = "Loading live squad records from Prox Morgan...";
          subControls.appendChild(empty);
        } else {
          duelists.slice(0, 8).forEach((d) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "duel-chip duel-chip--member mono" + (selectedGhost === d ? " is-active" : "");
            if (d.avatarProxy) {
              const img = document.createElement("img");
              img.src = d.avatarProxy;
              img.alt = "";
              btn.appendChild(img);
            }
            const sp = document.createElement("span");
            const msTxt = d.hasRecord ? `${d.fastestDrawMs}ms` : `~${getGhostTargetMs(d)}ms`;
            sp.textContent = `${d.callsign} (${msTxt})`;
            btn.appendChild(sp);
            btn.addEventListener("click", () => {
              selectedGhost = d;
              resetArena();
              PX.audio.blip(1040, 0.04, 0.03);
            });
            subControls.appendChild(btn);
          });
        }
      } else if (mode === "challenge") {
        const note = document.createElement("span");
        note.className = "duel-chip-note mono";
        note.textContent = incomingChallenge
          ? `${incomingChallenge.by.toUpperCase()} CHALLENGED YOU TO BEAT ${incomingChallenge.targetMs} MS`
          : "DRAW FAST, THEN COPY YOUR CHALLENGE LINK FOR #GENERAL";
        subControls.appendChild(note);

        const p2Btn = document.createElement("button");
        p2Btn.type = "button";
        p2Btn.className = "duel-chip mono";
        p2Btn.textContent = "Switch to 2P Keyboard (A vs L)";
        p2Btn.addEventListener("click", () => setMode("local2p"));
        subControls.appendChild(p2Btn);
      } else if (mode === "local2p") {
        const note = document.createElement("span");
        note.className = "duel-chip-note mono";
        note.textContent = "SAME KEYBOARD SHOWDOWN: PLAYER 1 PRESS [A] | PLAYER 2 PRESS [L]";
        subControls.appendChild(note);

        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "duel-chip mono";
        backBtn.textContent = "Back to Link Challenge";
        backBtn.addEventListener("click", () => setMode("challenge"));
        subControls.appendChild(backBtn);
      }
    }

    function setMode(nextMode) {
      mode = nextMode;
      modeBtns.forEach((b) => {
        const match = b.dataset.duelMode === mode || (mode === "local2p" && b.dataset.duelMode === "challenge");
        b.classList.toggle("is-active", match);
      });
      resetArena();
      if (mode === "ghost" && !duelists.length) loadDuelists();
    }

    modeBtns.forEach((b) => {
      b.addEventListener("click", () => {
        setMode(b.dataset.duelMode || "boss");
        PX.audio.blip(940, 0.04, 0.03);
      });
    });

    if (nameInput) {
      nameInput.addEventListener("input", () => {
        try { localStorage.setItem("px_duel_name", nameInput.value.trim().slice(0, 18)); } catch (_) {}
        syncFighterCards();
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        soundEnabled = !soundEnabled;
        soundBtn.textContent = soundEnabled ? "AUDIO: ON" : "AUDIO: OFF";
        soundBtn.classList.toggle("is-muted", !soundEnabled);
        if (!soundEnabled) {
          stopVoice();
          stopBgm(false);
        } else {
          preloadRealSfx();
          startBgm(phase === "standoff" ? 0.34 : 0.28);
        }
      });
    }

    function resetArena() {
      clearTimers();
      stopVoice();
      phase = "idle";
      tension = 0;
      lastResult = null;
      if (stageEl) stageEl.classList.remove("is-standoff", "is-draw", "is-win", "is-loss", "is-foul");
      if (p1TimeEl) p1TimeEl.textContent = "READY";
      if (p2TimeEl) p2TimeEl.textContent = "READY";
      if (kickerEl) kickerEl.textContent = "[ HIGH NOON SHOWDOWN ]";
      if (promptEl) promptEl.textContent = incomingChallenge && mode === "challenge"
        ? `BEAT ${incomingChallenge.targetMs} MS`
        : "STEP UP TO THE LINE";
      if (subPromptEl) subPromptEl.textContent = mode === "local2p"
        ? "Hit Start, wait for DRAW, then P1 hits [A] or P2 hits [L]."
        : "Wait for Prox Morgan's signal. Firing early is an instant foul.";
      if (startBtn) startBtn.hidden = false;
      if (resultBar) resultBar.hidden = true;
      renderSubControls();
      syncFighterCards();
    }

    function computeOpponentTime() {
      if (mode === "boss") {
        const b = BOSS_TIERS[bossIdx];
        return Math.max(150, Math.round(b.baseMs + (Math.random() * 2 - 1) * b.jitter));
      }
      if (mode === "ghost") {
        return getGhostTargetMs(selectedGhost);
      }
      if (mode === "challenge") {
        return incomingChallenge ? incomingChallenge.targetMs : 240;
      }
      return 9999;
    }

    function startDuel() {
      clearTimers();
      stopVoice();
      phase = "standoff";
      tension = 0.08;
      lastResult = null;
      currentOppMs = computeOpponentTime();

      if (stageEl) {
        stageEl.classList.remove("is-draw", "is-win", "is-loss", "is-foul");
        stageEl.classList.add("is-standoff");
      }
      if (startBtn) startBtn.hidden = true;
      if (resultBar) resultBar.hidden = true;
      if (p1TimeEl) p1TimeEl.textContent = "HOLD...";
      if (p2TimeEl) p2TimeEl.textContent = "HOLD...";
      if (kickerEl) kickerEl.textContent = "[ HANDS OFF YOUR HOLSTER ]";
      if (promptEl) promptEl.textContent = "STEADY...";
      if (subPromptEl) subPromptEl.textContent = mode === "local2p"
        ? "Wait for the crimson flash. Early key press loses immediately."
        : "Wait for DRAW. Click, tap, or press Space the instant it flashes.";

      preloadRealSfx();
      startBgm(0.34);
      playChamberSpin();
      playVoice("standoff");

      // Let Arthur finish his full standoff cue (~4.1s), then hold an unpredictable
      // 1.4s to 4.3s silent Western tension gap before DRAW! (fast 2.0-4.6s when muted)
      const standoffMs = soundEnabled
        ? (voiceBuffers.standoff ? Math.round(voiceBuffers.standoff.duration * 1000) : 4100)
        : 0;
      const suspenseGap = soundEnabled
        ? (1400 + Math.random() * 2900)
        : (2000 + Math.random() * 2600);
      const delay = standoffMs + suspenseGap;

      // Subtle rising heartbeat: steady while Arthur speaks, sharper during the silent standoff gap
      const startedAt = performance.now();
      playHeartbeat(0.22);
      heartbeatTimer = setInterval(() => {
        if (phase !== "standoff") { clearInterval(heartbeatTimer); heartbeatTimer = null; return; }
        const elapsed = performance.now() - startedAt;
        const frac = Math.min(1, elapsed / Math.max(1000, delay));
        tension = Math.min(1, 0.12 + frac * 0.88);
        playHeartbeat(tension);
      }, 760);

      if (standoffMs > 0) {
        tensionTimer = setTimeout(() => {
          if (phase !== "standoff") return;
          if (kickerEl) kickerEl.textContent = "[ SILENCE ON THE TRAIL ]";
          if (promptEl) promptEl.textContent = "HOLD...";
        }, standoffMs + 120);
      }

      waitTimer = setTimeout(() => {
        if (phase !== "standoff") return;
        if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
        if (tensionTimer) { clearTimeout(tensionTimer); tensionTimer = null; }
        phase = "draw";
        drawAt = performance.now();
        flashAlpha = 0.92;
        shakeAmt = 10;

        playVoice("draw");
        playHammerClick();

        if (stageEl) {
          stageEl.classList.remove("is-standoff");
          stageEl.classList.add("is-draw");
        }
        if (kickerEl) kickerEl.textContent = "[ FIRE NOW ]";
        if (promptEl) promptEl.textContent = "DRAW!";
        if (subPromptEl) subPromptEl.textContent = mode === "local2p" ? "P1 [A]  vs  P2 [L]" : "CLICK / TAP / SPACE!";

        // In solo / ghost / challenge modes, opponent fires if player takes too long (> currentOppMs + 1200ms)
        if (mode !== "local2p") {
          oppTimer = setTimeout(() => {
            if (phase === "draw") {
              finishRound({ outcome: "timeout", p1Ms: null, p2Ms: currentOppMs });
            }
          }, Math.min(2200, currentOppMs + 1100));
        }
      }, delay);
    }

    function finishRound(res) {
      clearTimers();
      phase = "result";
      tension = 0;
      const oppName = p2NameEl ? p2NameEl.textContent : "PROX MORGAN";
      lastResult = { ...res, opponentName: oppName, mode };

      if (stageEl) stageEl.classList.remove("is-standoff", "is-draw", "is-win", "is-loss", "is-foul");
      if (resultBar) resultBar.hidden = false;

      if (res.outcome === "foul") {
        if (stageEl) stageEl.classList.add("is-foul");
        playHammerClick(1.18);
        playVoice("foul");
        if (kickerEl) kickerEl.textContent = "[ FALSE START ]";
        if (promptEl) promptEl.textContent = res.who === "p2" ? "PLAYER 2 FOUL" : "TOO EARLY!";
        if (subPromptEl) subPromptEl.textContent = res.who === "p2"
          ? "Player 2 flinched before DRAW. Player 1 takes the round."
          : "Itchy trigger finger. Wait for the crimson DRAW flash.";
        if (p1TimeEl) p1TimeEl.textContent = res.who === "p2" ? "WIN" : "FOUL";
        if (p2TimeEl) p2TimeEl.textContent = res.who === "p2" ? "FOUL" : "WIN";
        return;
      }

      if (res.outcome === "timeout") {
        if (stageEl) stageEl.classList.add("is-loss");
        playRevolverShot({ pan: 0.32, rate: 0.94, vol: 1.0 });
        flashAlpha = 0.65;
        shakeAmt = 12;
        if (kickerEl) kickerEl.textContent = "[ OUTGUNNED ]";
        if (promptEl) promptEl.textContent = "TOO SLOW";
        if (subPromptEl) subPromptEl.textContent = `${oppName} drew in ${res.p2Ms} ms before you cleared leather.`;
        if (p1TimeEl) p1TimeEl.textContent = "MISSED";
        if (p2TimeEl) p2TimeEl.textContent = `${res.p2Ms} MS`;
        return;
      }

      flashAlpha = 0.88;
      shakeAmt = 15;

      if (mode === "local2p") {
        const p1Won = res.winner === "p1";
        playRevolverShot({ pan: p1Won ? -0.35 : 0.35, rate: p1Won ? 1.0 : 0.95, vol: 1.0 });
        if (stageEl) stageEl.classList.add("is-win");
        winVoiceTimer = setTimeout(() => { if (phase === "result") playVoice("win"); }, 260);
        if (kickerEl) kickerEl.textContent = "[ 2P SHOWDOWN RESULT ]";
        if (promptEl) promptEl.textContent = p1Won ? `PLAYER 1 WINS (${res.p1Ms} MS)` : `PLAYER 2 WINS (${res.p2Ms} MS)`;
        if (subPromptEl) subPromptEl.textContent = "Fastest finger on the keyboard takes camp bragging rights.";
        if (p1TimeEl) p1TimeEl.textContent = p1Won ? `${res.p1Ms} MS` : "OUTGUNNED";
        if (p2TimeEl) p2TimeEl.textContent = p1Won ? "OUTGUNNED" : `${res.p2Ms} MS`;
        return;
      }

      const p1Ms = res.p1Ms;
      const p2Ms = res.p2Ms;
      const won = p1Ms <= p2Ms;
      const diff = Math.abs(p1Ms - p2Ms);

      // Stereo revolver shootout: faster shooter cracks first, close second shot echoes right after
      if (won) {
        playRevolverShot({ pan: -0.28, rate: 1.02, vol: 1.0 });
        if (diff > 0 && diff < 220) {
          playRevolverShot({ pan: 0.34, rate: 0.92, vol: 0.62, delay: Math.max(0.055, diff / 1000) });
        }
      } else {
        playRevolverShot({ pan: 0.34, rate: 0.93, vol: 1.0 });
        playRevolverShot({ pan: -0.28, rate: 1.03, vol: 0.72, delay: Math.min(0.16, Math.max(0.055, diff / 1000)) });
      }

      if (p1Ms >= 80 && (!personalBest || p1Ms < personalBest)) {
        personalBest = p1Ms;
        try { localStorage.setItem("px_duel_best", String(personalBest)); } catch (_) {}
        updateBestHud();
      }

      if (p1TimeEl) p1TimeEl.textContent = `${p1Ms} MS`;
      if (p2TimeEl) p2TimeEl.textContent = `${p2Ms} MS`;

      if (won) {
        if (stageEl) stageEl.classList.add("is-win");
        winVoiceTimer = setTimeout(() => { if (phase === "result") playVoice("win"); }, 280);
        if (kickerEl) kickerEl.textContent = "[ CLEAN SHOT · VICTORY ]";
        if (promptEl) promptEl.textContent = `${p1Ms} MS · YOU WIN`;
        if (subPromptEl) subPromptEl.textContent = diff === 0
          ? `Dead heat tie with ${oppName} at ${p1Ms} ms. Challenger takes it.`
          : `${diff} ms faster than ${oppName} (${p2Ms} ms). Copy your challenge link for Discord.`;
      } else {
        if (stageEl) stageEl.classList.add("is-loss");
        if (kickerEl) kickerEl.textContent = "[ OUTDRAWN ]";
        if (promptEl) promptEl.textContent = `${p1Ms} MS · DEFEATED`;
        if (subPromptEl) subPromptEl.textContent = `${oppName} beat you by ${diff} ms (${p2Ms} ms). Hit Rematch to run it back.`;
      }
    }

    function handleTrigger(who) {
      if (phase === "standoff") {
        finishRound({ outcome: "foul", who: who || "p1" });
        return;
      }
      if (phase === "draw") {
        const elapsed = Math.max(1, Math.round(performance.now() - drawAt));
        if (mode === "local2p") {
          finishRound({
            outcome: "2p",
            winner: who === "p2" ? "p2" : "p1",
            p1Ms: who === "p2" ? null : elapsed,
            p2Ms: who === "p2" ? elapsed : null
          });
        } else {
          finishRound({ outcome: "shot", p1Ms: elapsed, p2Ms: currentOppMs });
        }
      }
    }

    if (startBtn) {
      startBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        startDuel();
      });
    }
    if (retryBtn) {
      retryBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        startDuel();
      });
    }

    // Click / tap anywhere inside the cinema stage fires cleanly during standoff or draw
    if (stageEl) {
      stageEl.addEventListener("pointerdown", (e) => {
        if (mode === "local2p") return;
        if (e.target && e.target.closest("button, input, a")) return;
        if (phase === "standoff" || phase === "draw") {
          e.preventDefault();
          handleTrigger("p1");
        }
      });
    }

    // Keyboard controls while duel modal is open
    window.addEventListener("keydown", (e) => {
      if (!modal.classList.contains("is-open")) return;
      if (document.activeElement === nameInput) return;

      if (e.key === "Escape") {
        return; // Handled centrally by main.js -> PX.closeModal -> PX.cleanupDuel
      }
      if (mode === "local2p") {
        const k = e.key.toLowerCase();
        if (k === "a" && (phase === "standoff" || phase === "draw")) { e.preventDefault(); handleTrigger("p1"); }
        else if (k === "l" && (phase === "standoff" || phase === "draw")) { e.preventDefault(); handleTrigger("p2"); }
        else if (e.code === "Space" && (phase === "idle" || phase === "result")) { e.preventDefault(); startDuel(); }
        return;
      }
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (phase === "standoff" || phase === "draw") handleTrigger("p1");
        else if (phase === "idle" || phase === "result") startDuel();
      }
    });

    /* ---------- Shareable Challenge Link + Downloadable 1200x630 Scorecard PNG ---------- */
    function buildChallengeUrl() {
      const ms = (lastResult && lastResult.p1Ms) || personalBest || 240;
      const by = getPlayerCallsign();
      return `https://proximasquad.vercel.app/?duel=${encodeURIComponent(ms)}&by=${encodeURIComponent(by)}`;
    }

    if (copyLinkBtn) {
      let resetT = null;
      copyLinkBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const url = buildChallengeUrl();
        const ms = (lastResult && lastResult.p1Ms) || personalBest || 240;
        const msg = `🤠 High Noon Challenge (${ms} ms) by ${getPlayerCallsign()}! Think you can outdraw me? ${url}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).catch(() => {});
        }
        const sp = copyLinkBtn.querySelector("span") || copyLinkBtn;
        sp.textContent = "Copied for Discord!";
        PX.audio.blip(1320, 0.06, 0.04);
        if (resetT) clearTimeout(resetT);
        resetT = setTimeout(() => { sp.textContent = "Copy Challenge Link"; }, 2600);
      });
    }

    function downloadDuelCard() {
      const ms = (lastResult && lastResult.p1Ms) || personalBest || 240;
      const oppMs = (lastResult && lastResult.p2Ms) || currentOppMs;
      const oppName = (lastResult && lastResult.opponentName) || "PROX MORGAN";
      const won = lastResult ? (lastResult.outcome === "shot" && ms <= oppMs) : true;
      const player = getPlayerCallsign().toUpperCase();
      const challengeUrl = buildChallengeUrl();

      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 630;
      const ctx = c.getContext("2d");

      // Deep obsidian studio frame
      ctx.fillStyle = C.stage;
      ctx.fillRect(0, 0, 1200, 630);
      ctx.fillStyle = C.accent;
      ctx.fillRect(0, 0, 1200, 8);
      ctx.fillRect(0, 0, 8, 630);

      // Subtle architectural grid
      ctx.strokeStyle = "rgba(255,255,255,0.055)";
      ctx.lineWidth = 1;
      for (let gx = 150; gx < 1200; gx += 150) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 630); ctx.stroke(); }
      for (let gy = 126; gy < 630; gy += 126) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(1200, gy); ctx.stroke(); }

      // Right QR panel
      const rx = 830;
      ctx.fillStyle = "#111116";
      ctx.fillRect(rx, 8, 1200 - rx, 622);
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, 630); ctx.stroke();

      // Brand header
      PX.drawWordmark(ctx, 56, 48, 210, "#FFFFFF");
      ctx.fillStyle = C.accent;
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText("[ HIGH NOON QUICK-DRAW SCORECARD ]", 56, 146);

      // Big reflex readout
      ctx.fillStyle = "#FFFFFF";
      ctx.font = '300 124px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${ms} MS`, 50, 294);

      ctx.fillStyle = won ? "#2EE58B" : C.accent;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(won ? `● OUTDREW ${oppName} (${oppMs} MS)` : `● CHALLENGED ${oppName} (${oppMs} MS)`, 56, 344);

      // Fighter metadata box
      ctx.fillStyle = "#111116";
      ctx.fillRect(56, 388, 720, 110);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(56, 388, 720, 110);
      ctx.fillStyle = C.accent;
      ctx.fillRect(56, 388, 4, 110);

      const cols = [
        ["GUNSLINGER", player],
        ["OPPONENT", oppName],
        ["PERSONAL BEST", `${personalBest || ms} MS`]
      ];
      cols.forEach(([k, v], idx) => {
        const cx = 80 + idx * 232;
        ctx.fillStyle = "rgba(255,255,255,0.48)";
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.fillText(k, cx, 424);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(v.length > 14 ? v.slice(0, 13) + "…" : v, cx, 466);
      });

      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText("PROXIMASQUAD.VERCEL.APP // SCAN QR TO ACCEPT CHALLENGE", 56, 566);

      // Right panel: Official mark + scannable challenge QR
      const mh = 160, mw = mh * PX.MARK_RATIO;
      PX.drawMark(ctx, rx + (370 - mw) * 0.5, 56, mh, C.accent);
      if (typeof PX.drawQR === "function") {
        PX.drawQR(ctx, challengeUrl, rx + 96, 260, 180, { bg: "#FFFFFF", fg: "#09090C", quiet: 3 });
      }
      ctx.fillStyle = "#FFFFFF";
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText("SCAN TO DUEL THIS SCORE", rx + 82, 478);
      ctx.fillStyle = "rgba(255,255,255,0.52)";
      ctx.font = '500 11.5px "JetBrains Mono", monospace';
      ctx.fillText(`BEAT ${ms} MS BY ${player.slice(0, 12)}`, rx + 82, 504);

      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 1198, 628);

      const link = document.createElement("a");
      link.download = `proxima-high-noon-${ms}ms.png`;
      link.href = c.toDataURL("image/png");
      link.click();
      if (PX.audio.ready) PX.audio.ready();
      else PX.audio.blip(1460, 0.08, 0.045);
    }

    if (cardBtn) {
      cardBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        downloadDuelCard();
      });
    }

    /* ---------- 60 FPS Cinema Backdrop Canvas (Desert Horizon + Drifting Embers + Muzzle Flash) ---------- */
    const embers = Array.from({ length: 54 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.04,
      vy: -(0.04 + Math.random() * 0.11),
      r: 1 + Math.random() * 2.2,
      red: i % 3 !== 0,
      phase: Math.random() * Math.PI * 2
    }));

    let lastT = performance.now();
    function tickArena(now) {
      if (!modal.classList.contains("is-open")) { rafId = null; return; }
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (canvas) {
        const { d, cw, ch } = PX.fitCanvas(canvas, 2);
        const ctx = canvas.getContext("2d");
        ctx.save();
        ctx.scale(d, d);

        if (shakeAmt > 0.1) {
          ctx.translate((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt);
          shakeAmt *= Math.pow(0.015, dt);
        }

        // Deep twilight gradient sky
        const sky = ctx.createLinearGradient(0, 0, 0, ch);
        sky.addColorStop(0, "#08080B");
        sky.addColorStop(0.62, phase === "draw" ? "#26090C" : "#121016");
        sky.addColorStop(1, "#09090C");
        ctx.fillStyle = sky;
        ctx.fillRect(-20, -20, cw + 40, ch + 40);

        // Rising sunset / high-noon horizon line
        const hy = ch * 0.66;
        const sunGrad = ctx.createRadialGradient(cw * 0.5, hy, 10, cw * 0.5, hy, cw * 0.45);
        const glowBoost = phase === "draw" ? 0.45 : (0.12 + tension * 0.22);
        sunGrad.addColorStop(0, `rgba(253, 68, 73, ${glowBoost.toFixed(3)})`);
        sunGrad.addColorStop(0.55, `rgba(253, 68, 73, ${(glowBoost * 0.25).toFixed(3)})`);
        sunGrad.addColorStop(1, "rgba(9, 9, 12, 0)");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, cw, ch);

        // Subtle heat-shimmer horizon scanlines
        ctx.strokeStyle = `rgba(255,255,255,${(0.05 + tension * 0.05).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(cw, hy); ctx.stroke();

        // Crosshair sightline pulsing during standoff
        const cx = cw * 0.5, cy = ch * 0.48;
        const sightR = phase === "draw" ? 74 : (52 - tension * 14);
        ctx.strokeStyle = phase === "draw" ? "rgba(253,68,73,0.9)" : `rgba(255,255,255,${(0.14 + tension * 0.26).toFixed(3)})`;
        ctx.lineWidth = phase === "draw" ? 2 : 1;
        ctx.beginPath(); ctx.arc(cx, cy, sightR, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - sightR - 18, cy); ctx.lineTo(cx - sightR + 10, cy);
        ctx.moveTo(cx + sightR - 10, cy); ctx.lineTo(cx + sightR + 18, cy);
        ctx.moveTo(cx, cy - sightR - 18); ctx.lineTo(cx, cy - sightR + 10);
        ctx.moveTo(cx, cy + sightR - 10); ctx.lineTo(cx, cy + sightR + 18);
        ctx.stroke();

        // Drifting glowing campfire embers
        const speedMul = phase === "standoff" ? (1 + tension * 1.6) : 1;
        for (let i = 0; i < embers.length; i++) {
          const e = embers[i];
          e.x = (e.x + e.vx * dt * speedMul + 1) % 1;
          e.y += e.vy * dt * speedMul;
          if (e.y < -0.05) { e.y = 1.05; e.x = Math.random(); }
          const a = 0.22 + 0.55 * Math.abs(Math.sin(now * 0.002 + e.phase));
          ctx.fillStyle = e.red ? `rgba(253,68,73,${a.toFixed(2)})` : `rgba(255,230,210,${(a * 0.7).toFixed(2)})`;
          ctx.fillRect(e.x * cw, e.y * ch, e.r, e.r);
        }

        // Tension Dead-Eye vignette tightening around screen edges
        if (tension > 0.05) {
          const vig = ctx.createRadialGradient(cx, cy, Math.min(cw, ch) * (0.48 - tension * 0.14), cx, cy, Math.max(cw, ch) * 0.72);
          vig.addColorStop(0, "rgba(0,0,0,0)");
          vig.addColorStop(1, `rgba(0,0,0,${(0.35 + tension * 0.45).toFixed(2)})`);
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, cw, ch);
        }

        // Muzzle / DRAW flash burst
        if (flashAlpha > 0.01) {
          ctx.fillStyle = `rgba(253, 68, 73, ${(flashAlpha * 0.55).toFixed(3)})`;
          ctx.fillRect(0, 0, cw, ch);
          flashAlpha *= Math.pow(0.004, dt);
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tickArena);
    }

    function openDuel(opts) {
      if (typeof PX.stopAudioPreview === "function") PX.stopAudioPreview();
      const o = opts || {};
      if (o.challengeMs && o.challengeMs >= 80 && o.challengeMs <= 2500) {
        incomingChallenge = {
          targetMs: Math.round(o.challengeMs),
          by: String(o.challengeBy || "SQUADMATE").slice(0, 20)
        };
        mode = "challenge";
      } else if (o.mode) {
        mode = o.mode;
      }

      modeBtns.forEach((b) => {
        const match = b.dataset.duelMode === mode || (mode === "local2p" && b.dataset.duelMode === "challenge");
        b.classList.toggle("is-active", match);
      });

      resetArena();
      loadDuelists();
      if (PX.openModal) PX.openModal(modal);
      else {
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
      }
      lastT = performance.now();
      if (!rafId) rafId = requestAnimationFrame(tickArena);
      if (PX.audio && PX.audio.duck) PX.audio.duck(true);
      preloadRealSfx();
      startBgm(0.28);
      if (PX.audio.menu) PX.audio.menu(true);
      else PX.audio.blip(980, 0.055, 0.04);
    }

    function cleanupDuel() {
      clearTimers();
      stopVoice();
      stopBgm(true);
      if (PX.audio && PX.audio.duck) PX.audio.duck(false);
      phase = "idle";
      tension = 0;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function closeDuel() {
      if (PX.closeModal) PX.closeModal(modal);
      else {
        cleanupDuel();
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
      }
    }

    PX.openDuelModal = openDuel;
    PX.closeDuelModal = closeDuel;
    PX.cleanupDuel = cleanupDuel;
  };
})();
