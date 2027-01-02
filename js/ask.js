/* =====================================================================
   PROXIMA SQUAD: Ask Prox Morgan (Campfire Voice Intercom)
   - RDR2-style guided campfire dialogue menu with 24 exact Arthur Morgan
     RVC v2 spoken responses + live real-time Web Audio spectrum canvas
   - Real-time Discord telemetry cards (/api/live, /api/constellation,
     /api/duels) + live autocomplete lookup across all 200+ squadmates
   ===================================================================== */
(function () {
  "use strict";
  const PX = (window.PX = window.PX || {});
  const C = PX.C;

  const VOICE_CLIPS = {
    intro:          { file: "assets/audio/ask/ask-intro.mp3",          text: "Name's Prox Morgan, partner. I guard the Hangout campfire here at Proxima Squad, keepin' the ledger and greetin' every outlaw who rides in." },
    voice_live:     { file: "assets/audio/ask/ask-voice_live.mp3",     text: "Campfire's burnin' bright right now, partner! Folks are already gathered in Hangout, so grab your headset and pull up a chair." },
    voice_lobbies:  { file: "assets/audio/ask/ask-voice_lobbies.mp3",  text: "Hangout's quiet for now, partner, but the squad's already fired up in the gaming voice rooms! Check who's live below and jump right in." },
    voice_quiet:    { file: "assets/audio/ask/ask-voice_quiet.mp3",    text: "Trail's mighty quiet at the moment, friend. Hop into Hangout and be the first outlaw to light the fire tonight." },
    games:          { file: "assets/audio/ask/ask-games.mp3",          text: "Everything from late-night Valorant clutches and Red Dead posses to Counter-Strike, Roblox, and over fifty other worlds. Nobody rides alone here." },
    peak_hours:     { file: "assets/audio/ask/ask-peak_hours.mp3",     text: "Come dusk in Sri Lanka time, this camp really wakes up. Late nights are when the lobbies fill, the radio spins, and the watch parties roll." },
    founders:       { file: "assets/audio/ask/ask-founders.mp3",       text: "Back in June twenty twenty-two, two friends named Dyson and Vix got tired of Telegram calls for Valorant and built this camp. Turned into over two hundred strong." },
    batta_tattoo:   { file: "assets/audio/ask/ask-batta_tattoo.mp3",   text: "Now that's a camp legend right there! Moderator Batta went and got Proxima inked right on his hand back in January twenty twenty-five. True loyalty, partner." },
    rules:          { file: "assets/audio/ask/ask-rules.mp3",          text: "Simple code around this fire, friend. Bring good vibes, leave the drama outside the fence, and treat your squadmates right." },
    join:           { file: "assets/audio/ask/ask-join.mp3",           text: "Camp gate's wide open and free to enter, partner. Hit that Discord invite, drop into Hangout, and I'll greet you myself." },
    leaderboard:    { file: "assets/audio/ask/ask-leaderboard.mp3",    text: "Let's open the camp ledger and see who's put in the longest nights by the fire. Here are the top outlaws runnin' the board right now." },
    ranks:          { file: "assets/audio/ask/ask-ranks.mp3",          text: "Every hour you spend in Hangout, every duel you win, and every stream you share raises your bounty. Climb from Camp Drifter all the way to Campfire Legend." },
    duel:           { file: "assets/audio/ask/ask-duel.mp3",           text: "Think you got quick hands, partner? Check the camp draw record below, or step straight into the High Noon arena and try to outdraw me." },
    radio:          { file: "assets/audio/ask/ask-radio.mp3",          text: "That's our twenty-four-seven squad jukebox! Four custom stations packed with forty-nine Wild West tracks, saloon pianos, and Red Dead anthems." },
    merch:          { file: "assets/audio/ask/ask-merch.mp3",          text: "Heavyweight matte charcoal cotton, our crimson mark across the chest, and Proxima Squad bold across the back. Still a concept, but she's lookin' mighty sharp." },
    pass:           { file: "assets/audio/ask/ask-pass.mp3",           text: "Open the pass generator, type your Discord name, and I'll lock your real rank, bounty, and a scannable code right onto your own official pass." },
    roast_dyson:    { file: "assets/audio/ask/ask-roast_dyson.mp3",    text: "Dyson built this whole camp and even built me, so I oughta be polite. Still, that boy spends more time tweakin' code at two in the morning than hittin' headshots!" },
    roast_me:       { file: "assets/audio/ask/ask-roast_me.mp3",       text: "Alright partner, you asked for it. You got the aim of a blind mule in a dust storm, yet you still queue one more game at midnight. You'll fit right in!" },
    advice:         { file: "assets/audio/ask/ask-advice.mp3",         text: "Never chase a losing streak past three in the morning, keep your mic unmuted when the squad laughs, and always back up your friends." },
    lenny:          { file: "assets/audio/ask/ask-lenny.mp3",          text: "LENNYYYY! Where are ya, boah?! Somebody check the Valentine saloon!" },
    tahiti:         { file: "assets/audio/ask/ask-tahiti.mp3",         text: "One more big score, partner... just have a little faith, we're harvestin' mangoes in Tahiti!" },
    member_voice:   { file: "assets/audio/ask/ask-member_voice.mp3",   text: "Well look at that, partner! They're sittin' right by the Hangout fire as we speak. Hop in and say howdy!" },
    member_legend:  { file: "assets/audio/ask/ask-member_legend.mp3",  text: "Now there's a certified Proxima heavy hitter! Checked the camp ledger, and their bounty speaks for itself." },
    member_regular: { file: "assets/audio/ask/ask-member_regular.mp3", text: "Pulled their file right out of the camp ledger, partner. Solid squadmate, steady hours, and always welcome by the fire." },
    member_drifter: { file: "assets/audio/ask/ask-member_drifter.mp3", text: "Found 'em in the camp roster, friend. Fresh boots on the trail, plenty of bounty waitin' once they hop into Hangout." }
  };

  const TABS = {
    live: [
      { id: "intro",      q: "Who are you, Prox Morgan?",          tag: "INTRO",      clip: "intro",      card: "overview" },
      { id: "voice",      q: "Who's in voice right now?",          tag: "LIVE VC",    clip: "dynamic_vc", card: "voice" },
      { id: "games",      q: "What games does the squad play?",    tag: "LIVE GAMES", clip: "games",      card: "games" },
      { id: "peak_hours", q: "When is the server most active?",    tag: "SL TIME",    clip: "peak_hours", card: "hours" },
      { id: "join",       q: "How do I join Proxima Squad?",       tag: "INVITE",     clip: "join",       card: "join" }
    ],
    lore: [
      { id: "founders",     q: "Who started Proxima Squad?",       tag: "JUN 2022",   clip: "founders",     card: "founders" },
      { id: "batta_tattoo", q: "Tell me about Batta's tattoo.",    tag: "JAN 2025",   clip: "batta_tattoo", card: "batta" },
      { id: "rules",        q: "Any rules I should know?",         tag: "CAMP CODE",  clip: "rules",        card: "rules" },
      { id: "merch",        q: "Tell me about the Proxima T-shirt.", tag: "TEE 01",   clip: "merch",        card: "merch" }
    ],
    ranks: [
      { id: "leaderboard", q: "Who's #1 on the leaderboard?",      tag: "LIVE TOP 3", clip: "leaderboard", card: "leaderboard" },
      { id: "duel",        q: "Who's the fastest gun in camp?",    tag: "HIGH NOON",  clip: "duel",        card: "duel" },
      { id: "ranks",       q: "How do Ranks and Bounties work?",   tag: "7 TIERS",    clip: "ranks",       card: "ranks" },
      { id: "radio",       q: "What is Frontier Radio?",           tag: "4 STATIONS", clip: "radio",       card: "radio" },
      { id: "pass",        q: "How do I get a Verified Squad Pass?", tag: "QR PASS",  clip: "pass",        card: "pass" }
    ],
    banter: [
      { id: "roast_dyson", q: "Roast the founder, Dyson.",         tag: "ROAST",      clip: "roast_dyson", card: "dyson" },
      { id: "roast_me",    q: "Roast me, Arthur!",                 tag: "BANTER",     clip: "roast_me",    card: "duel_cta" },
      { id: "advice",      q: "Give me some outlaw advice.",       tag: "WISDOM",     clip: "advice",      card: "join" },
      { id: "lenny",       q: "Where's Lenny?!",                   tag: "SOUNDBOARD", clip: "lenny",       card: "soundboard" },
      { id: "tahiti",      q: "Do you have a plan?",               tag: "SOUNDBOARD", clip: "tahiti",      card: "soundboard" }
    ]
  };

  PX.initAskProx = function () {
    const modal = PX.$("#askModal");
    if (!modal) return;

    const fab = PX.$("#askFab");
    const voiceStateEl = PX.$("#askVoiceState");
    const stopBtn = PX.$("#askStopBtn");
    const speakerEl = PX.$("#askSpeaker");
    const kickerEl = PX.$("#askTopicKicker");
    const titleEl = PX.$("#askTitle");
    const waveCanvas = PX.$("#askWave");
    const quoteEl = PX.$("#askQuote");
    const clipBadgeEl = PX.$("#askClipBadge");
    const replayBtn = PX.$("#askReplayBtn");
    const cardEl = PX.$("#askCard");
    const tabsEl = PX.$("#askTabs");
    const promptsEl = PX.$("#askPrompts");
    const lookupEl = PX.$("#askLookup");
    const memberInput = PX.$("#askMemberInput");
    const lookupHint = PX.$("#askLookupHint");
    const memberListEl = PX.$("#askMemberList");

    let activeTab = "live";
    let activePromptId = "";
    let activeMemberSerial = "";
    let lastClipKey = "";
    let isSpeaking = false;

    // Live cached telemetry snapshots
    const cache = {
      live: null,
      constellation: null,
      duels: null,
      loadedAt: 0
    };

    /* ---------- Zero-Latency Web Audio Engine + Live Dual-Trace Oscilloscope ---------- */
    let audioCtx = null;
    let analyser = null;
    let timeData = null;
    const bufferCache = new Map();
    let activeSrc = null;
    let activeHtmlAudio = null;
    let clipStartedAt = 0;
    let clipDuration = 0;
    let waveRaf = null;
    let speakToken = 0;

    function ensureAudioCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) {
        audioCtx = new AC();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.0;
        timeData = new Float32Array(analyser.fftSize);
        analyser.connect(audioCtx.destination);
      }
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function setSpeakingUI(on, label) {
      isSpeaking = on;
      if (speakerEl) speakerEl.classList.toggle("is-speaking", on);
      if (stopBtn) stopBtn.hidden = !on;
      if (voiceStateEl) {
        voiceStateEl.classList.toggle("is-live", on);
        voiceStateEl.innerHTML = on
          ? '<i class="dot"></i> SPEAKING LIVE'
          : `<i class="dot"></i> ${label || "ARTHUR VOICE READY"}`;
      }
    }

    function stopSpeech() {
      speakToken++;
      if (activeSrc) {
        try { activeSrc.onended = null; activeSrc.stop(); } catch (_) {}
        activeSrc = null;
      }
      if (activeHtmlAudio) {
        try { activeHtmlAudio.pause(); activeHtmlAudio.currentTime = 0; } catch (_) {}
        activeHtmlAudio.onended = null;
        activeHtmlAudio = null;
      }
      setSpeakingUI(false);
      if (PX.audio && PX.audio.duck) PX.audio.duck(false);
    }

    async function speakClip(clipKey) {
      const meta = VOICE_CLIPS[clipKey];
      if (!meta) return;
      stopSpeech();
      if (typeof PX.stopAudioPreview === "function") PX.stopAudioPreview();

      lastClipKey = clipKey;
      const myToken = ++speakToken;
      if (quoteEl) quoteEl.textContent = `"${meta.text}"`;
      if (replayBtn) replayBtn.hidden = false;
      if (clipBadgeEl) clipBadgeEl.textContent = `VOICE: ARTHUR MORGAN RVC v2 // ${clipKey.toUpperCase()}`;
      setSpeakingUI(true);
      if (PX.audio && PX.audio.duck) PX.audio.duck(true);

      const ac = ensureAudioCtx();
      if (ac && analyser) {
        try {
          let buf = bufferCache.get(clipKey);
          if (!buf) {
            const res = await fetch(meta.file);
            if (!res.ok) throw new Error("fetch failed");
            const arr = await res.arrayBuffer();
            buf = await ac.decodeAudioData(arr.slice(0));
            bufferCache.set(clipKey, buf);
          }
          if (myToken !== speakToken || !modal.classList.contains("is-open")) return;
          const src = ac.createBufferSource();
          src.buffer = buf;
          const gain = ac.createGain();
          gain.gain.value = 0.98;
          src.connect(gain);
          gain.connect(analyser);
          activeSrc = src;
          clipStartedAt = ac.currentTime;
          clipDuration = buf.duration || 0;
          src.onended = () => {
            if (activeSrc === src) activeSrc = null;
            if (myToken === speakToken) {
              setSpeakingUI(false);
              if (PX.audio && PX.audio.duck) PX.audio.duck(false);
            }
          };
          src.start(ac.currentTime);
          return;
        } catch (_) {
          if (myToken !== speakToken) return;
        }
      }

      // Fallback HTMLAudio playback
      try {
        const a = new Audio(meta.file);
        a.volume = 0.96;
        activeHtmlAudio = a;
        a.onended = () => {
          if (activeHtmlAudio === a) activeHtmlAudio = null;
          if (myToken === speakToken) {
            setSpeakingUI(false);
            if (PX.audio && PX.audio.duck) PX.audio.duck(false);
          }
        };
        a.onerror = () => {
          if (myToken === speakToken) setSpeakingUI(false, "VOICE UNAVAILABLE");
        };
        a.play().catch(() => {
          if (myToken === speakToken) setSpeakingUI(false, "TAP REPLAY TO PLAY");
        });
      } catch (_) {
        setSpeakingUI(false);
      }
    }

    /* ---------- Sample-Accurate Dual-Trace Radio Oscilloscope ---------- */
    let smoothRms = 0;
    function tickWave(now) {
      if (!modal.classList.contains("is-open")) { waveRaf = null; return; }
      if (waveCanvas) {
        const { d, cw, ch } = PX.fitCanvas(waveCanvas, 2);
        const ctx = waveCanvas.getContext("2d");
        ctx.save();
        ctx.scale(d, d);
        ctx.clearRect(0, 0, cw, ch);

        const midY = ch * 0.5;

        // Subtle oscilloscope reticle (center laser axis + micro scale ticks)
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(cw, midY);
        for (let t = 1; t < 10; t++) {
          const tx = Math.round((cw * t) / 10) + 0.5;
          ctx.moveTo(tx, midY - 4);
          ctx.lineTo(tx, midY + 4);
        }
        ctx.stroke();

        // Compute real time-domain signal & zero-crossing lock
        let liveSignal = false;
        let startIdx = 0;
        let rms = 0;
        if (isSpeaking && analyser && timeData && activeSrc) {
          analyser.getFloatTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) sumSq += timeData[i] * timeData[i];
          rms = Math.sqrt(sumSq / timeData.length);
          // Rising zero-crossing trigger in first half for rock-steady smooth wave
          for (let i = 1; i < timeData.length * 0.45; i++) {
            if (timeData[i - 1] <= 0 && timeData[i] > 0) {
              startIdx = i;
              break;
            }
          }
          liveSignal = true;
        } else if (isSpeaking && activeHtmlAudio && !activeHtmlAudio.paused) {
          rms = 0.16;
        }

        // Fast attack, crisp decay so pauses immediately flatten
        smoothRms = rms > smoothRms ? smoothRms + (rms - smoothRms) * 0.55 : smoothRms + (rms - smoothRms) * 0.24;
        const energy = Math.min(1, smoothRms * 5.2);

        const pts = 96;
        const sampleWindow = 320;
        const ampMax = (ch * 0.44);

        function sampleAt(u, shift) {
          const env = Math.pow(Math.sin(Math.PI * u), 1.35);
          if (liveSignal) {
            const idx = Math.min(timeData.length - 1, startIdx + shift + Math.floor(u * sampleWindow));
            // Smooth 3-tap box average removes harsh static spikes while preserving exact syllables
            const s0 = timeData[Math.max(0, idx - 1)];
            const s1 = timeData[idx];
            const s2 = timeData[Math.min(timeData.length - 1, idx + 1)];
            const v = (s0 + s1 * 2 + s2) * 0.25;
            return Math.max(-ampMax, Math.min(ampMax, v * ampMax * 2.75)) * env;
          }
          // Subtle living idle carrier line (or HTMLAudio fallback pulse)
          const carrierAmp = isSpeaking ? (5 + 8 * Math.abs(Math.sin(now * 0.012))) : 1.6;
          return Math.sin(u * Math.PI * (isSpeaking ? 10 : 4) - now * (isSpeaking ? 0.016 : 0.0028) + shift * 0.15) * carrierAmp * env;
        }

        function tracePath(shift, scale) {
          ctx.beginPath();
          for (let i = 0; i <= pts; i++) {
            const u = i / pts;
            const x = u * cw;
            const y = midY + sampleAt(u, shift) * scale;
            if (i === 0) ctx.moveTo(x, y);
            else {
              const pu = (i - 0.5) / pts;
              const px = pu * cw;
              const py = midY + sampleAt(pu, shift) * scale;
              ctx.quadraticCurveTo(px, py, x, y);
            }
          }
        }

        // 1. Soft crimson glow fill when Arthur is speaking
        if (energy > 0.03) {
          tracePath(0, 1.0);
          ctx.lineTo(cw, midY);
          ctx.lineTo(0, midY);
          ctx.closePath();
          const fillG = ctx.createLinearGradient(0, midY - ampMax, 0, midY + ampMax);
          fillG.addColorStop(0, `rgba(253, 68, 73, ${(0.24 * energy).toFixed(3)})`);
          fillG.addColorStop(0.5, `rgba(253, 68, 73, ${(0.04 * energy).toFixed(3)})`);
          fillG.addColorStop(1, `rgba(253, 68, 73, ${(0.24 * energy).toFixed(3)})`);
          ctx.fillStyle = fillG;
          ctx.fill();
        }

        // 2. Secondary crimson harmonic / echo ribbon
        tracePath(10, 0.72);
        ctx.strokeStyle = isSpeaking
          ? `rgba(253, 68, 73, ${(0.38 + 0.52 * energy).toFixed(2)})`
          : "rgba(253, 68, 73, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // 3. Primary razor-sharp voice oscilloscope ribbon
        tracePath(0, 1.0);
        const lineG = ctx.createLinearGradient(0, 0, cw, 0);
        lineG.addColorStop(0, "rgba(255,255,255,0.22)");
        lineG.addColorStop(0.25, isSpeaking ? "#FFFFFF" : "rgba(255,255,255,0.48)");
        lineG.addColorStop(0.5, energy > 0.42 ? C.accent : "#FFFFFF");
        lineG.addColorStop(0.75, isSpeaking ? "#FFFFFF" : "rgba(255,255,255,0.48)");
        lineG.addColorStop(1, "rgba(255,255,255,0.22)");
        ctx.strokeStyle = lineG;
        ctx.lineWidth = isSpeaking ? 1.85 : 1.15;
        ctx.stroke();

        // 4. Real-time playback progress rail along bottom edge
        let prog = 0;
        if (isSpeaking && activeSrc && audioCtx && clipDuration > 0) {
          prog = Math.max(0, Math.min(1, (audioCtx.currentTime - clipStartedAt) / clipDuration));
        } else if (isSpeaking && activeHtmlAudio && activeHtmlAudio.duration > 0) {
          prog = Math.max(0, Math.min(1, activeHtmlAudio.currentTime / activeHtmlAudio.duration));
        }
        if (prog > 0) {
          ctx.fillStyle = C.accent;
          ctx.fillRect(0, ch - 2, cw * prog, 2);
        }

        ctx.restore();
      }
      waveRaf = requestAnimationFrame(tickWave);
    }

    /* ---------- Live Data Sync (/api/live, /api/constellation, /api/duels) ---------- */
    let askPollTimer = null;
    let currentCardType = "";

    async function refreshTelemetry(force) {
      if (!force && Date.now() - cache.loadedAt < 5000 && cache.live) return;
      cache.loadedAt = Date.now();
      const jobs = [
        fetch("/api/live", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((d) => { if (d) cache.live = d; }).catch(() => {}),
        fetch("/api/constellation", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((d) => { if (d && d.ok) cache.constellation = d; }).catch(() => {}),
        fetch("/api/duels", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((d) => { if (d && d.ok) cache.duels = d; }).catch(() => {})
      ];
      await Promise.all(jobs);
      if (activeTab === "member") renderMemberList(memberInput ? memberInput.value : "");
      if (modal.classList.contains("is-open")) {
        if (activeMemberSerial && cache.constellation && Array.isArray(cache.constellation.members)) {
          const hit = cache.constellation.members.find((m) => (m.serial || m.callsign) === activeMemberSerial);
          if (hit) renderMemberCard(hit);
        } else if (currentCardType && ["overview", "voice", "games", "leaderboard"].includes(currentCardType)) {
          renderCard(currentCardType);
        }
      }
    }

    window.addEventListener("px:live", (ev) => {
      const det = ev && ev.detail;
      if (det && det.payload) cache.live = det.payload;
      if (modal.classList.contains("is-open") && det && det.voiceChanged) {
        refreshTelemetry(true);
      }
    });

    /* ---------- Safe DOM Builders for Live Telemetry Cards (Zero untrusted innerHTML) ---------- */
    function mkEl(tag, cls, text) {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text !== undefined && text !== null) el.textContent = String(text);
      return el;
    }

    function mkCardHead(label, pillText, isRed) {
      const head = mkEl("div", "ask-card__head mono");
      head.appendChild(mkEl("span", "", label));
      if (pillText) head.appendChild(mkEl("span", "ask-card__pill" + (isRed ? " ask-card__pill--red" : ""), pillText));
      return head;
    }

    function mkActionBtn(label, onClick, isRed) {
      const btn = mkEl("button", "ask-card__btn mono" + (isRed ? " ask-card__btn--red" : ""), label);
      btn.type = "button";
      btn.addEventListener("click", onClick);
      return btn;
    }

    function mkLinkBtn(label, href, isRed) {
      const a = mkEl("a", "ask-card__btn mono" + (isRed ? " ask-card__btn--red" : ""), label);
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener";
      return a;
    }

    function jumpToSection(secId) {
      if (PX.closeModal) PX.closeModal(modal);
      setTimeout(() => PX.scrollToId && PX.scrollToId(secId), 180);
    }

    function renderCard(cardType) {
      if (!cardEl) return;
      currentCardType = cardType || "";
      cardEl.innerHTML = "";
      cardEl.hidden = false;

      const live = cache.live || (PX.live && PX.live.data) || {};
      const constel = cache.constellation || {};
      const duels = cache.duels || {};
      const discordUrl = (PX.cfg.links && PX.cfg.links.discord) || "https://discord.gg/kb7uDbZepf";

      // Extract real live voice roster from /api/constellation + /api/live
      const allStars = Array.isArray(constel.members) ? constel.members : [];
      const inVoiceMembers = allStars.filter((m) => m && m.inVoice);
      const voiceRooms = Array.isArray(live.voiceChannels) ? live.voiceChannels : [];
      const inVoiceTotal = Math.max(
        Number(live.inVoiceTotal || 0),
        Number(constel.inVoiceCount || 0),
        inVoiceMembers.length
      );

      if (cardType === "overview") {
        const online = live.onlineCount ?? constel.onlineCount ?? "--";
        const members = live.totalMembers ?? constel.totalMembers ?? "200+";
        cardEl.appendChild(mkCardHead("[ LIVE SERVER SNAPSHOT ]", `${online} ONLINE`, false));
        const grid = mkEl("div", "ask-card__stats");
        [
          ["SQUAD SIZE", String(members)],
          ["IN VOICE", inVoiceTotal > 0 ? `${inVoiceTotal} LIVE` : "STANDBY"],
          ["CUSTOM BOTS", "2 ACTIVE 24/7"]
        ].forEach(([k, v]) => {
          const box = mkEl("div", "ask-card__stat");
          box.appendChild(mkEl("span", "mono", k));
          box.appendChild(mkEl("b", "", v));
          grid.appendChild(box);
        });
        cardEl.appendChild(grid);
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkLinkBtn("Join Discord ↗", discordUrl, true));
        acts.appendChild(mkActionBtn("Play High Noon Duel →", () => {
          if (PX.closeModal) PX.closeModal(modal);
          setTimeout(() => PX.openDuelModal && PX.openDuelModal(), 180);
        }));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "voice") {
        const hasVoice = inVoiceTotal > 0 || voiceRooms.length > 0;
        const hangoutCount = inVoiceMembers.filter((m) => /hangout/i.test(String(m.voiceChannel || ""))).length
          || voiceRooms.filter((r) => /hangout/i.test(String(r.name || ""))).reduce((s, r) => s + (r.members || 0), 0);
        const totalLive = inVoiceTotal || voiceRooms.reduce((s, r) => s + (r.members || 0), 0);
        const cardTitle = !hasVoice
          ? "[ VOICE CHANNELS · STANDBY ]"
          : hangoutCount > 0 && hangoutCount === totalLive
            ? "[ HANGOUT VOICE CHANNEL ]"
            : hangoutCount > 0
              ? "[ LIVE VOICE CHANNELS ]"
              : "[ ACTIVE GAMING VOICE ]";

        cardEl.appendChild(mkCardHead(
          cardTitle,
          hasVoice ? `${totalLive} IN VOICE` : "QUIET TRAIL",
          !hasVoice
        ));
        if (inVoiceMembers.length) {
          const rows = mkEl("div", "ask-card__rows");
          inVoiceMembers.slice(0, 6).forEach((m) => {
            const row = mkEl("div", "ask-card__row");
            const who = mkEl("div", "ask-card__who");
            if (m.avatarProxy) {
              const img = document.createElement("img");
              img.className = "ask-card__av";
              img.src = m.avatarProxy;
              img.alt = "";
              who.appendChild(img);
            }
            const info = mkEl("div");
            info.appendChild(mkEl("div", "ask-card__name", m.callsign || "Squadmate"));
            info.appendChild(mkEl("div", "ask-card__sub mono", `🔊 ${m.voiceChannel || "Voice"}`));
            who.appendChild(info);
            row.appendChild(who);
            row.appendChild(mkEl("span", "ask-card__val mono", m.rank || "IN VOICE"));
            rows.appendChild(row);
          });
          cardEl.appendChild(rows);
        } else if (voiceRooms.length) {
          const rows = mkEl("div", "ask-card__rows");
          voiceRooms.slice(0, 4).forEach((vc) => {
            const row = mkEl("div", "ask-card__row");
            const info = mkEl("div");
            info.appendChild(mkEl("div", "ask-card__name", `🔊 ${vc.name}`));
            info.appendChild(mkEl("div", "ask-card__sub mono", vc.game ? `PLAYING ${vc.game.toUpperCase()}` : "OPEN COMMS"));
            row.appendChild(info);
            row.appendChild(mkEl("span", "ask-card__val mono", `${vc.members} LIVE${vc.streaming ? " · STREAM" : ""}`));
            rows.appendChild(row);
          });
          cardEl.appendChild(rows);
        } else {
          cardEl.appendChild(mkEl("p", "ask-card__copy", "All voice rooms are open right now. Hop into Hangout to wake up Prox Morgan and start the campfire."));
        }
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkLinkBtn(hangoutCount > 0 || !hasVoice ? "Hop Into Hangout ↗" : "Join Voice Channel ↗", discordUrl, true));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "games") {
        const rawGames = Array.isArray(live.topGames) ? live.topGames : [];
        const skipApps = /^(outplayed|medal|overwolf|obs|streamlabs|wallpaper engine|unity hub|visual studio code|code|blender|photoshop|spotify|discord|riot client|steam|nvidia|geforce|vroid|vtube studio|live2d)/i;
        const playing = rawGames.filter((g) => g && g.name && !skipApps.test(String(g.name).trim()));
        cardEl.appendChild(mkCardHead("[ SQUAD GAMES · 51+ TITLES ]", playing.length ? `${playing.length} PLAYING NOW` : "MULTI-GAME", false));
        if (playing.length) {
          const rows = mkEl("div", "ask-card__rows");
          playing.slice(0, 4).forEach((g) => {
            const row = mkEl("div", "ask-card__row");
            row.appendChild(mkEl("span", "ask-card__name", g.name));
            row.appendChild(mkEl("span", "ask-card__val mono", `${g.count || 1} PLAYING`));
            rows.appendChild(row);
          });
          cardEl.appendChild(rows);
        } else {
          cardEl.appendChild(mkEl("p", "ask-card__copy", "Top squad lobbies: Valorant, Red Dead Online, Counter-Strike 2, ROBLOX, Minecraft, Battlefield 6, GTA V & late-night watch parties."));
        }
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Explore Squad Helix →", () => jumpToSection("squads")));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "hours") {
        const slNow = new Date(Date.now() + 5.5 * 3600 * 1000);
        const hh = PX.pad(slNow.getUTCHours());
        const mm = PX.pad(slNow.getUTCMinutes());
        cardEl.appendChild(mkCardHead("[ SRI LANKA PEAK HOURS ]", `NOW ${hh}:${mm} SL`, false));
        const grid = mkEl("div", "ask-card__stats");
        [
          ["PEAK LOBBIES", "8 PM - 2 AM"],
          ["CAMPFIRE LOOP", "8 PM - 5 AM"],
          ["GAZETTE RECAP", "11:59 PM SL"]
        ].forEach(([k, v]) => {
          const box = mkEl("div", "ask-card__stat");
          box.appendChild(mkEl("span", "mono", k));
          box.appendChild(mkEl("b", "", v));
          grid.appendChild(box);
        });
        cardEl.appendChild(grid);
        return;
      }

      if (cardType === "founders" || cardType === "dyson") {
        cardEl.appendChild(mkCardHead("[ ORIGIN · JUNE 2022 ]", "DYSON & VIX", true));
        const media = mkEl("div", "ask-card__media");
        const img1 = document.createElement("img");
        img1.className = "ask-card__photo";
        img1.src = "assets/founders/dyson.png";
        img1.alt = "Dyson";
        media.appendChild(img1);
        if (cardType === "founders") {
          const img2 = document.createElement("img");
          img2.className = "ask-card__photo";
          img2.src = "assets/founders/vix.png";
          img2.alt = "Vix";
          media.appendChild(img2);
        }
        media.appendChild(mkEl("p", "ask-card__copy", cardType === "dyson"
          ? "Dilshan Udara (aka Dyson): Founder of Proxima Squad, creator of Prox Morgan, Frontier Radio, and this live website."
          : "Founded by Dilshan Udara (Dyson) and Sahan Vishwajith (Vix) in June 2022 so their Valorant squad could leave Telegram voice calls behind."));
        cardEl.appendChild(media);
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Meet the Founders →", () => jumpToSection("founders")));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "batta") {
        cardEl.appendChild(mkCardHead("[ SQUAD MILESTONE · JAN 2025 ]", "VIHANGA · MOD BATTA", true));
        const profile = mkEl("div", "ask-card__row");
        const who = mkEl("div", "ask-card__who");
        const av = document.createElement("img");
        av.className = "ask-card__av ask-card__av--round";
        av.src = "assets/founders/batta.png";
        av.alt = "Vihanga Sathsara (Batta)";
        who.appendChild(av);
        const info = mkEl("div", "");
        info.appendChild(mkEl("div", "ask-card__name", "Vihanga Sathsara"));
        info.appendChild(mkEl("div", "ask-card__sub mono", "AKA // BATTA · MODERATOR"));
        who.appendChild(info);
        profile.appendChild(who);
        profile.appendChild(mkEl("span", "ask-card__rank mono", "1ST TATTOO"));
        cardEl.appendChild(profile);
        const media = mkEl("div", "ask-card__media");
        const img = document.createElement("img");
        img.className = "ask-card__photo";
        img.src = "assets/gallery/batta-proxima-tattoo.jpg?v=2";
        img.alt = "Vihanga Sathsara (Batta) Proxima Tattoo";
        media.appendChild(img);
        media.appendChild(mkEl("p", "ask-card__copy", "Moderator Vihanga Sathsara (Batta) became the very first Proxima Squad member to permanently ink \"Proxima\" in January 2025."));
        cardEl.appendChild(media);
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Inspect Full Entry →", () => {
          PX.closeModal(modal);
          setTimeout(() => {
            if (PX.openArchiveById) PX.openArchiveById("A-04");
            else PX.scrollToId("archive");
          }, 260);
        }));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "leaderboard") {
        const members = Array.isArray(constel.members) ? constel.members.slice(0, 3) : [];
        cardEl.appendChild(mkCardHead("[ LIVE CAMPFIRE TOP 3 ]", members.length ? "BOT VERIFIED" : "SYNCING", false));
        if (members.length) {
          const rows = mkEl("div", "ask-card__rows");
          members.forEach((m, idx) => {
            const row = mkEl("div", "ask-card__row");
            const who = mkEl("div", "ask-card__who");
            if (m.avatarProxy) {
              const img = document.createElement("img");
              img.className = "ask-card__av";
              img.src = m.avatarProxy;
              img.alt = "";
              who.appendChild(img);
            }
            const info = mkEl("div");
            info.appendChild(mkEl("div", "ask-card__name", `#${idx + 1} ${m.callsign}`));
            info.appendChild(mkEl("div", "ask-card__sub mono", m.rank || "Camp Outlaw"));
            who.appendChild(info);
            row.appendChild(who);
            row.appendChild(mkEl("span", "ask-card__val mono", `${m.hours}h · $${m.bounty}`));
            rows.appendChild(row);
          });
          cardEl.appendChild(rows);
        } else {
          cardEl.appendChild(mkEl("p", "ask-card__copy", "Loading live top outlaws from Prox Morgan's ledger..."));
        }
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Explore 3D Squad Stars →", () => jumpToSection("path")));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "duel" || cardType === "duel_cta") {
        const rec = duels.fastestMs && duels.fastestHolder
          ? `${duels.fastestMs} MS (${duels.fastestHolder})`
          : "OPEN RECORD";
        cardEl.appendChild(mkCardHead("[ HIGH NOON DUEL ARENA ]", rec, true));
        cardEl.appendChild(mkEl("p", "ask-card__copy", "Face Prox Morgan across 3 boss speeds, duel real squad ghosts from Discord, or copy a challenge link to settle scores in #general."));
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Step Up & Play Duel →", () => {
          if (PX.closeModal) PX.closeModal(modal);
          setTimeout(() => PX.openDuelModal && PX.openDuelModal(), 180);
        }, true));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "ranks") {
        cardEl.appendChild(mkCardHead("[ 7 OUTLAW RANKS ]", "AUTO TRACKED", false));
        cardEl.appendChild(mkEl("p", "ask-card__copy", "Camp Drifter (0h) -> Ranch Hand (2h) -> Trail Rider (10h) -> Gunslinger (25h) -> Camp Outlaw (50h) -> Squad Deputy (100h) -> Campfire Legend (200h)."));
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Explore 3D Constellation →", () => jumpToSection("path")));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "radio") {
        cardEl.appendChild(mkCardHead("[ FRONTIER RADIO · 24/7 ]", "49 TRACKS", false));
        cardEl.appendChild(mkEl("p", "ask-card__copy", "4 curated stations via /play: Calm Campfire, Saloon Piano, Wild West Legends, and Red Dead Redemption 2 Themes."));
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Listen to Station Previews →", () => jumpToSection("proxApps")));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "merch") {
        cardEl.appendChild(mkCardHead("[ PROXIMA TEE 01 · CONCEPT ]", "REGULAR UNISEX", true));
        const media = mkEl("div", "ask-card__media");
        const img = document.createElement("img");
        img.className = "ask-card__photo";
        img.src = "assets/merch/tshirt-front.jpg?v=4";
        img.alt = "Proxima Tee 01";
        media.appendChild(img);
        media.appendChild(mkEl("p", "ask-card__copy", "Exact #1A1A1A matte charcoal 280 GSM cotton with #FD4449 chest mark, stacked Proxima Squad back print, and Sri Lankan XS to XXL sizing."));
        cardEl.appendChild(media);
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Inspect in Merch Studio →", () => jumpToSection("merch")));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "pass") {
        cardEl.appendChild(mkCardHead("[ VERIFIED SQUAD PASS ]", "SCANNABLE QR", true));
        cardEl.appendChild(mkEl("p", "ask-card__copy", "Verify your Discord name with Prox Morgan to lock your real callsign, bot rank, voice hours, bounty, and scannable ISO QR code into a 1200x700 PNG."));
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkActionBtn("Open Pass Generator →", () => {
          if (PX.closeModal) PX.closeModal(modal);
          setTimeout(() => PX.openPassModal && PX.openPassModal(), 180);
        }, true));
        cardEl.appendChild(acts);
        return;
      }

      if (cardType === "rules" || cardType === "join" || cardType === "soundboard") {
        const heading = cardType === "soundboard"
          ? "[ PROX MORGAN SOUNDBOARD ]"
          : cardType === "rules" ? "[ CAMPFIRE CODE ]" : "[ FREE TO JOIN ]";
        const body = cardType === "soundboard"
          ? "12 authentic Arthur Morgan RVC v2 voice quotes playable live inside Hangout via /prox quote or /prox board."
          : cardType === "rules"
            ? "No drama, no toxicity, respect everyone in voice, and keep the late-night lobby welcoming for gamers and non-gamers alike."
            : "200+ members, zero paywalls, multi-game squads, watch parties, and 2 custom 24/7 bots waiting in Hangout.";
        cardEl.appendChild(mkCardHead(heading, "PROXIMA SQUAD", false));
        cardEl.appendChild(mkEl("p", "ask-card__copy", body));
        const acts = mkEl("div", "ask-card__actions");
        acts.appendChild(mkLinkBtn("Join Proxima Squad Discord ↗", discordUrl, true));
        cardEl.appendChild(acts);
      }
    }

    function renderMemberCard(m) {
      if (!cardEl || !m) return;
      cardEl.innerHTML = "";
      cardEl.hidden = false;

      const statusPill = m.inVoice ? `IN VOICE · ${m.voiceChannel || "HANGOUT"}` : (m.online ? "ONLINE NOW" : "OFFLINE");
      cardEl.appendChild(mkCardHead(`[ CAMP LEDGER · #${m.rankPos || "?"} ]`, statusPill, !m.inVoice && !m.online));

      const media = mkEl("div", "ask-card__media");
      if (m.avatarProxy) {
        const img = document.createElement("img");
        img.className = "ask-card__photo";
        img.src = m.avatarProxy;
        img.alt = "";
        media.appendChild(img);
      }
      const info = mkEl("div");
      info.appendChild(mkEl("div", "ask-card__name", m.callsign || "Squadmate"));
      info.appendChild(mkEl("div", "ask-card__sub mono", `${m.rank || "Camp Drifter"} · ${m.serverRole || "Member"}`));
      if (m.serial) info.appendChild(mkEl("div", "ask-card__sub mono", `SERIAL: ${m.serial}`));
      media.appendChild(info);
      cardEl.appendChild(media);

      const grid = mkEl("div", "ask-card__stats");
      [
        ["VOICE HOURS", `${m.hours ?? 0} H`],
        ["BOUNTY", `$${m.bounty ?? 100}`],
        ["DUEL WINS", String(m.duelWins ?? 0)]
      ].forEach(([k, v]) => {
        const box = mkEl("div", "ask-card__stat");
        box.appendChild(mkEl("span", "mono", k));
        box.appendChild(mkEl("b", "", v));
        grid.appendChild(box);
      });
      cardEl.appendChild(grid);

      const acts = mkEl("div", "ask-card__actions");
      if (m.serial && typeof PX.verifyPassBySerial === "function") {
        acts.appendChild(mkActionBtn("Open Verified Pass →", () => {
          if (PX.closeModal) PX.closeModal(modal);
          setTimeout(() => PX.verifyPassBySerial(m.serial), 180);
        }, true));
      }
      acts.appendChild(mkActionBtn("View in 3D Stars →", () => jumpToSection("path")));
      cardEl.appendChild(acts);
    }

    function pickMemberClip(m) {
      if (m.inVoice) return "member_voice";
      const hiRank = /legend|deputy|outlaw/i.test(String(m.rank || ""));
      if (hiRank || (m.rankPos && m.rankPos <= 10) || (m.bounty && m.bounty >= 500)) return "member_legend";
      if ((m.hours && m.hours > 0.5) || (m.bounty && m.bounty > 120)) return "member_regular";
      return "member_drifter";
    }

    async function handlePromptClick(item) {
      activePromptId = item.id;
      activeMemberSerial = "";
      renderPrompts();
      if (kickerEl) kickerEl.textContent = `[ ${item.tag} ]`;
      if (titleEl) titleEl.textContent = item.q;

      if (item.clip === "dynamic_vc") {
        await refreshTelemetry(true);
        const liveNow = cache.live || (PX.live && PX.live.data) || {};
        const constelNow = cache.constellation || {};
        const starsNow = Array.isArray(constelNow.members) ? constelNow.members : [];
        const activeStars = starsNow.filter((m) => m && m.inVoice);
        const roomsNow = Array.isArray(liveNow.voiceChannels) ? liveNow.voiceChannels : [];
        const vcCount = Math.max(
          Number(liveNow.inVoiceTotal || 0),
          Number(constelNow.inVoiceCount || 0),
          activeStars.length,
          roomsNow.length
        );
        const inHangout = activeStars.some((m) => /hangout/i.test(String(m.voiceChannel || "")))
          || roomsNow.some((r) => /hangout/i.test(String(r.name || "")));

        renderCard("voice");
        if (vcCount <= 0) speakClip("voice_quiet");
        else if (inHangout) speakClip("voice_live");
        else speakClip("voice_lobbies");
        return;
      }

      if (item.card === "leaderboard" || item.card === "duel" || item.card === "games" || item.card === "overview") {
        refreshTelemetry(false).then(() => {
          if (activePromptId === item.id) renderCard(item.card);
        });
      }
      renderCard(item.card);
      speakClip(item.clip);
    }

    function renderPrompts() {
      if (!promptsEl) return;
      const list = TABS[activeTab] || [];
      promptsEl.innerHTML = "";
      list.forEach((item, idx) => {
        const btn = mkEl("button", "ask-prompt-btn" + (activePromptId === item.id ? " is-active" : ""));
        btn.type = "button";
        btn.appendChild(mkEl("span", "ask-prompt-btn__idx mono", PX.pad(idx + 1)));
        btn.appendChild(mkEl("span", "ask-prompt-btn__text", item.q));
        btn.appendChild(mkEl("span", "ask-prompt-btn__tag mono", activePromptId === item.id && isSpeaking ? "■ LIVE" : item.tag));
        btn.addEventListener("click", () => handlePromptClick(item));
        promptsEl.appendChild(btn);
      });
    }

    function renderMemberList(query) {
      if (!memberListEl) return;
      memberListEl.innerHTML = "";
      const members = cache.constellation && Array.isArray(cache.constellation.members)
        ? cache.constellation.members
        : [];

      if (!members.length) {
        if (lookupHint) lookupHint.textContent = "Syncing live squad roster from Prox Morgan...";
        return;
      }

      const q = String(query || "").trim().toLowerCase();
      const filtered = q
        ? members.filter((m) =>
            String(m.callsign || "").toLowerCase().includes(q) ||
            String(m.handle || "").toLowerCase().includes(q) ||
            String(m.rank || "").toLowerCase().includes(q)
          )
        : members;

      if (lookupHint) {
        lookupHint.textContent = q
          ? `Showing ${Math.min(12, filtered.length)} of ${filtered.length} matching squadmates.`
          : `${members.length} squadmates synced. Tap anyone below or search by name.`;
      }

      filtered.slice(0, 12).forEach((m) => {
        const btn = mkEl("button", "ask-member-btn" + (activeMemberSerial === m.serial ? " is-active" : ""));
        btn.type = "button";
        const who = mkEl("div", "ask-card__who");
        if (m.avatarProxy) {
          const img = document.createElement("img");
          img.className = "ask-card__av";
          img.src = m.avatarProxy;
          img.alt = "";
          who.appendChild(img);
        }
        const info = mkEl("div");
        info.appendChild(mkEl("div", "ask-card__name", m.callsign || "Squadmate"));
        info.appendChild(mkEl("div", "ask-card__sub mono", `${m.rank || "Camp Drifter"} · ${m.hours ?? 0}h`));
        who.appendChild(info);
        btn.appendChild(who);
        btn.appendChild(mkEl("span", "ask-card__val mono", m.inVoice ? "IN VC" : `$${m.bounty ?? 100}`));

        btn.addEventListener("click", () => {
          activeMemberSerial = m.serial || m.callsign;
          activePromptId = "";
          if (kickerEl) kickerEl.textContent = "[ CAMP LEDGER LOOKUP ]";
          if (titleEl) titleEl.textContent = m.callsign || "Squadmate";
          renderMemberCard(m);
          renderMemberList(memberInput ? memberInput.value : "");
          speakClip(pickMemberClip(m));
        });
        memberListEl.appendChild(btn);
      });
    }

    function setTab(nextTab) {
      activeTab = nextTab;
      if (tabsEl) {
        PX.$$("[data-ask-tab]", tabsEl).forEach((b) => {
          b.classList.toggle("is-active", b.dataset.askTab === nextTab);
        });
      }
      const isLookup = nextTab === "member";
      if (promptsEl) promptsEl.hidden = isLookup;
      if (lookupEl) lookupEl.hidden = !isLookup;
      if (isLookup) {
        refreshTelemetry(false).then(() => renderMemberList(memberInput ? memberInput.value : ""));
        renderMemberList(memberInput ? memberInput.value : "");
        if (memberInput) setTimeout(() => memberInput.focus(), 60);
      } else {
        renderPrompts();
      }
    }

    if (tabsEl) {
      PX.$$("[data-ask-tab]", tabsEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          setTab(btn.dataset.askTab || "live");
          PX.audio.blip(920, 0.04, 0.03);
        });
      });
    }

    if (memberInput) {
      memberInput.addEventListener("input", () => renderMemberList(memberInput.value));
    }

    if (stopBtn) stopBtn.addEventListener("click", () => stopSpeech());
    if (replayBtn) replayBtn.addEventListener("click", () => { if (lastClipKey) speakClip(lastClipKey); });

    function openAsk(opts) {
      const o = opts || {};
      if (typeof PX.stopAudioPreview === "function") PX.stopAudioPreview();
      setTab(o.tab || "live");
      refreshTelemetry(true);
      if (askPollTimer) clearInterval(askPollTimer);
      askPollTimer = setInterval(() => {
        if (!document.hidden && modal.classList.contains("is-open")) refreshTelemetry(true);
      }, 10000);

      if (PX.openModal) PX.openModal(modal);
      else {
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
      }
      if (!waveRaf) waveRaf = requestAnimationFrame(tickWave);
      if (PX.audio.menu) PX.audio.menu(true);
      else PX.audio.blip(980, 0.055, 0.04);

      if (o.promptId) {
        for (const tabKey of Object.keys(TABS)) {
          const hit = TABS[tabKey].find((x) => x.id === o.promptId);
          if (hit) { setTab(tabKey); handlePromptClick(hit); break; }
        }
      } else if (!lastClipKey) {
        // Welcome visitors immediately with Prox Morgan's intro card (wait for tap if auto)
        renderCard("overview");
      }
    }

    function cleanupAsk() {
      stopSpeech();
      if (askPollTimer) {
        clearInterval(askPollTimer);
        askPollTimer = null;
      }
      if (waveRaf) {
        cancelAnimationFrame(waveRaf);
        waveRaf = null;
      }
    }

    if (fab) {
      fab.addEventListener("click", () => openAsk());
    }

    PX.openAskModal = openAsk;
    PX.cleanupAsk = cleanupAsk;
  };
})();
