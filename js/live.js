/* =====================================================================
   PROXIMA SQUAD — Live Server Telemetry Client (Oracle Cloud Bot + SSE)
   Streams real-time updates from your Oracle Cloud bot (/api/stream SSE
   + /api/live JSON), with optional Discord Widget fallback and graceful
   fallback to static config.js when offline.

   Updates automatically:
     1. Hero Stage 1 top telemetry bar (#heroCoords -> ● ONLINE · VOICE)
     2. Hero Stage 1 bottom-left mosaic/scramble card (active voice rooms,
        currently played games, and Discord Scheduled Events)
     3. About section crosshair stats (exact live total + online count)
     4. Network section live voice channels panel (#voiceFeed)
     5. CTA card live presence badge (#ctaLive)

   Local test in browser DevTools console:
     PX.live.simulate()
   ===================================================================== */
(function () {
  "use strict";
  const PX = window.PX;

  function fmtNum(n) {
    return typeof n === "number" && isFinite(n) ? n.toLocaleString("en-US") : String(n || 0);
  }

  function pickArtForGame(gameName, fallback) {
    const g = (gameName || "").toLowerCase();
    if (g.includes("valorant")) return "target";
    if (g.includes("finals") || g.includes("apex")) return "stairs";
    if (g.includes("counter-strike") || g.includes("cs2") || g.includes("rob run")) return "grid";
    if (g.includes("league") || g.includes("dota") || g.includes("red dead") || g.includes("rdr")) return "rings";
    if (g.includes("assetto") || g.includes("fortnite")) return "bars";
    if (g.includes("rocket") || g.includes("radio") || g.includes("campfire")) return "wave";
    if (g.includes("fall guys") || g.includes("minecraft")) return "dots";
    if (g.includes("overwatch") || g.includes("warzone") || g.includes("prox")) return "mark";
    return fallback || "wave";
  }

  function gameArtUrl(gameName) {
    const g = String(gameName || "").trim();
    if (!g) return "";
    const base = (PX.cfg && PX.cfg.live && PX.cfg.live.apiUrl) ? PX.cfg.live.apiUrl.replace(/\/+$/, "") : "";
    return `${base}/api/game-art?name=${encodeURIComponent(g)}`;
  }

  function hashSeed(str) {
    let h = 17;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 997;
    return h || 7;
  }

  const live = (PX.live = {
    data: null,
    connected: false,
    _es: null,
    _pollTimer: null,
    _lastHeroKey: "",
    _lastEventsSig: "[]",
    _lastPlayingSig: ""
  });

  live.apply = function (payload) {
    if (!payload || typeof payload !== "object") return;
    live.data = payload;
    live.connected = true;

    const total = Number(payload.totalMembers || 0);
    const online = Number(payload.onlineCount || 0);
    const inVoice = Number(payload.inVoiceTotal || 0);
    const rooms = Array.isArray(payload.voiceChannels) ? payload.voiceChannels : [];
    const events = Array.isArray(payload.events) ? payload.events : [];
    const topGames = Array.isArray(payload.topGames) ? payload.topGames : [];
    const bots = Array.isArray(payload.bots) ? payload.bots : [];

    /* 1. Hero top live telemetry readout (#heroCoords) */
    const heroCoords = PX.$("#heroCoords");
    if (heroCoords && (online > 0 || total > 0)) {
      const voicePart = inVoice > 0
        ? `${inVoice} IN VOICE (${rooms.length || 1} ${rooms.length === 1 ? "ROOM" : "ROOMS"})`
        : "VOICE STANDBY";
      const label = `${fmtNum(online)} ONLINE · ${voicePart}`;
      const key = `${online}|${inVoice}|${rooms.length}`;
      if (key !== live._lastHeroKey) {
        live._lastHeroKey = key;
        heroCoords.innerHTML = `<i class="dot"></i> <span class="hero-live-text"></span>`;
        const span = heroCoords.querySelector(".hero-live-text");
        if (span) PX.scramble(span, label, { duration: 520 });
      }
    }

    /* 2. Dual Hero Stage 1 Cards:
          Card 1 (#liveCard)    -> Discord Scheduled Events (or Server Schedule highlights)
          Card 2 (#playingCard) -> Live Voice Rooms & Members Playing Now */
    const NON_GAME_APPS = [
      "outplayed", "medal", "medal.tv", "overwolf", "obs studio", "streamlabs",
      "wallpaper engine", "unity hub", "visual studio code", "code", "blender",
      "photoshop", "spotify", "discord", "riot client", "steam", "epic games launcher",
      "nvidia app", "geforce experience", "steelseries gg", "razer synapse", "icue",
      "voicemod", "opera gx", "google chrome", "firefox", "microsoft edge", "brave", "brave browser",
      "vroid studio", "vroid", "vtube studio", "live2d"
    ];
    const normalizeActivityGame = (raw) => {
      let s = String(raw || "").replace(/[™®©]/g, "").trim();
      s = s.replace(/\s+(?:with\s+(?:medal(?:\.tv)?|outplayed|overwolf|nvidia|geforce|insights|steelseries|obs|discord)|on\s+(?:xbox|playstation|ps5|ps4|switch|steam))$/i, "").trim();
      return s;
    };
    const isNonGame = (name) => {
      const n = String(name || "").toLowerCase().trim();
      if (!n) return true;
      return NON_GAME_APPS.some((k) => n === k || n.startsWith(k + " "));
    };

    const eventCards = [];
    events.forEach((ev) => {
      eventCards.push({
        kicker: ev.status === "active" ? "Event live" : "Upcoming event",
        title: ev.title,
        meta: ev.meta || "DISCORD EVENT",
        art: pickArtForGame(ev.title + " " + (ev.location || ""), "target"),
        seed: hashSeed(ev.title)
      });
    });

    if (PX.setHeroLiveEvents) {
      const evSig = JSON.stringify(eventCards.map((c) => [c.kicker, c.title, c.meta]));
      if (evSig !== live._lastEventsSig) {
        live._lastEventsSig = evSig;
        PX.setHeroLiveEvents(eventCards);
      }
    }

    const playingCards = [];
    const seenGames = new Set();

    rooms.forEach((vc) => {
      const cap = vc.limit > 0 ? `${vc.members}/${vc.limit}` : `${vc.members}`;
      const isHangout = String(vc.name || "").toLowerCase().includes("hangout");
      const cleanedGame = normalizeActivityGame(vc.game);
      const realGame = cleanedGame && !isNonGame(cleanedGame) ? cleanedGame : "";
      if (realGame) seenGames.add(realGame.toLowerCase());

      if (realGame) {
        const parts = [`${cap} IN VOICE`];
        if (vc.streaming) parts.push("STREAMING");
        playingCards.push({
          kicker: `Voice · ${vc.name}`,
          title: realGame,
          meta: parts.join(" · "),
          art: pickArtForGame(realGame, "wave"),
          logo: gameArtUrl(realGame),
          fit: "auto",
          seed: hashSeed(vc.name + realGame)
        });
      } else {
        const parts = [`${cap} IN VOICE`];
        if (cleanedGame && !isNonGame(cleanedGame)) parts.push(cleanedGame.toUpperCase());
        else parts.push("OPEN COMMS");
        if (vc.streaming) parts.push("STREAMING");
        playingCards.push({
          kicker: "Voice live",
          title: `🔊 ${vc.name}`,
          meta: parts.join(" · "),
          art: pickArtForGame(cleanedGame, "wave"),
          logo: isHangout ? "assets/bots/prox-morgan.jpg" : "",
          fit: "contain",
          seed: hashSeed(vc.name + (cleanedGame || ""))
        });
      }
    });

    // Clean, filter out background clippers/utilities, and merge duplicates (e.g. "VALORANT" + "Valorant with Medal")
    const mergedGames = new Map();
    topGames.forEach((g) => {
      const cleanName = normalizeActivityGame(g && g.name);
      if (!cleanName || isNonGame(cleanName)) return;
      const key = cleanName.toLowerCase();
      const prev = mergedGames.get(key);
      if (prev) {
        prev.players += Number(g.players || 0);
        // Prefer canonical all-caps / shorter original title like "VALORANT" over "Valorant"
        if (cleanName === cleanName.toUpperCase() && prev.name !== prev.name.toUpperCase()) {
          prev.name = cleanName;
        }
      } else {
        mergedGames.set(key, { name: cleanName, players: Number(g.players || 0) });
      }
    });
    const cleanTopGames = Array.from(mergedGames.values()).sort((a, b) => b.players - a.players);

    if (cleanTopGames.length) {
      cleanTopGames.slice(0, 5).forEach((g) => {
        const gLow = g.name.toLowerCase();
        if (!gLow || seenGames.has(gLow)) return;
        seenGames.add(gLow);
        playingCards.push({
          kicker: "Playing now",
          title: g.name,
          meta: `${g.players} SQUAD ${g.players === 1 ? "MEMBER" : "MEMBERS"} IN GAME`,
          art: pickArtForGame(g.name, "bars"),
          logo: gameArtUrl(g.name),
          fit: "auto",
          seed: hashSeed(g.name)
        });
      });
    }

    if (PX.setHeroPlayingItems) {
      const playSig = JSON.stringify(playingCards.map((c) => [c.kicker, c.title, c.meta]));
      if (playSig !== live._lastPlayingSig) {
        live._lastPlayingSig = playSig;
        PX.setHeroPlayingItems(playingCards);
      }
    }

    /* 3. About Crosshair Stats (live total members + online count + live Prox Apps count) */
    const statRows = PX.$$("#aboutStats .stat-row");
    if (statRows.length && total > 0) {
      const valEl = statRows[0].querySelector(".stat-row__value");
      const lblEl = statRows[0].querySelector(".stat-row__label");
      if (valEl) valEl.textContent = fmtNum(total);
      if (lblEl && online > 0) {
        lblEl.textContent = `Members · ${fmtNum(online)} online now`;
      }
    }

    /* 3B. Live Prox Apps Bot Status (#proxApps + About Row 2) */
    if (bots.length) {
      const onlineBots = bots.filter((b) => b.online).length;
      const syncEl = PX.$("#proxAppsSync");
      if (syncEl) {
        syncEl.classList.toggle("is-online", onlineBots > 0);
        syncEl.innerHTML = `<i class="dot"></i> ${onlineBots} / ${bots.length} BOTS ONLINE · LIVE`;
      }

      bots.forEach((b) => {
        const card = PX.$(`#proxApps .bot-card[data-bot-id="${b.id}"]`);
        if (!card) return;
        const statusEl = card.querySelector("[data-bot-status]");
        if (statusEl) {
          statusEl.classList.remove("is-pending", "is-online", "is-offline");
          statusEl.classList.add(b.online ? "is-online" : "is-offline");
          const voiceNote = b.online && b.voiceChannel ? ` · IN ${String(b.voiceChannel).toUpperCase()}` : "";
          statusEl.innerHTML = `<i class="dot"></i> ${b.online ? "ONLINE" : "OFFLINE"}${voiceNote}`;
        }
      });

      if (statRows.length > 1) {
        const botValEl = statRows[1].querySelector(".stat-row__value");
        const botLblEl = statRows[1].querySelector(".stat-row__label");
        if (botValEl) botValEl.textContent = PX.pad(bots.length);
        if (botLblEl) {
          botLblEl.textContent = `Custom Prox Apps · ${onlineBots}/${bots.length} online now`;
        }
      }
    }

    /* 4. Network Live Voice Channels & Bot Status Feed (#voiceFeed) */
    const voiceFeed = PX.$("#voiceFeed");
    if (voiceFeed) {
      voiceFeed.hidden = false;
      const head = `<div class="voice-feed__head mono"><span><i class="dot"></i> LIVE VOICE · ${inVoice} ACTIVE</span><span>${fmtNum(online)} ONLINE</span></div>`;
      let bodyHtml = "";
      if (rooms.length) {
        const list = rooms.slice(0, 4).map((vc) => {
          const cleanVcGame = normalizeActivityGame(vc.game);
          const gameTxt = cleanVcGame && !isNonGame(cleanVcGame) ? cleanVcGame.toUpperCase() : "OPEN COMMS";
          const streamBadge = vc.streaming ? ' <em class="voice-feed__stream">LIVE</em>' : "";
          const countTxt = vc.limit > 0 ? `${PX.pad(vc.members)}/${PX.pad(vc.limit)}` : PX.pad(vc.members);
          return `<div class="voice-feed__row"><span class="voice-feed__name">${vc.name}${streamBadge}</span><span class="voice-feed__game mono">${gameTxt}</span><b class="voice-feed__cnt mono">${countTxt}</b></div>`;
        }).join("");
        bodyHtml = `<div class="voice-feed__list">${list}</div>`;
      } else {
        const gameSummary = cleanTopGames.length
          ? `NOW PLAYING: ${cleanTopGames.slice(0, 2).map((g) => `${g.name.toUpperCase()} (${g.players})`).join(" · ")}`
          : "ALL VOICE CHANNELS OPEN · HOP IN TO START A LOBBY";
        bodyHtml = `<div class="voice-feed__empty mono">${gameSummary}</div>`;
      }

      let botsStrip = "";
      if (bots.length) {
        const cfgBots = (PX.cfg && PX.cfg.about && PX.cfg.about.bots) || [];
        const pills = bots.map((b) => {
          const cls = b.online ? "is-online" : "is-offline";
          const match = cfgBots.find((c) => c.id === b.id);
          const iconHtml = match && match.logo
            ? `<img class="voice-feed__bot-icon" src="${match.logo}" alt="${b.name}" width="18" height="18">`
            : "";
          const stateTxt = b.online
            ? (b.voiceChannel ? `ONLINE · ${String(b.voiceChannel).toUpperCase()}` : "ONLINE")
            : "OFFLINE";
          return `<span class="voice-feed__bot ${cls}">${iconHtml}<i class="dot"></i> <b>${b.name}</b> · ${stateTxt}</span>`;
        }).join("");
        botsStrip = `<div class="voice-feed__bots mono">${pills}</div>`;
      }
      voiceFeed.innerHTML = head + bodyHtml + botsStrip;
    }

    /* 5. CTA Card Live Presence Badge (#ctaLive) */
    const ctaLive = PX.$("#ctaLive");
    if (ctaLive && online > 0) {
      ctaLive.innerHTML = `<i class="dot"></i> ${fmtNum(online)} ONLINE${inVoice > 0 ? ` · ${inVoice} IN VOICE` : ""}`;
    }

    /* 6. Broadcast live state change so 3D Squad Constellation & Ask Prox auto-sync instantly */
    const voiceSig = `${inVoice}|${rooms.map((r) => `${r.name}:${r.members}`).join(",")}`;
    const voiceChanged = live._lastVoiceSig !== undefined && live._lastVoiceSig !== voiceSig;
    live._lastVoiceSig = voiceSig;
    try {
      window.dispatchEvent(new CustomEvent("px:live", { detail: { payload, voiceChanged } }));
    } catch (_) {}
  };

  /* ---------------- Option 2: Oracle Cloud Bot SSE + JSON ---------------- */
  function startOracleFeed(cfg) {
    const base = cfg.apiUrl.replace(/\/+$/, "");
    const liveUrl = `${base}/api/live`;
    const streamUrl = `${base}/api/stream`;
    const pollMs = Math.max(5000, cfg.pollMs || 15000);

    async function fetchOnce() {
      try {
        const r = await fetch(liveUrl, { cache: "no-store" });
        if (!r.ok) return;
        const json = await r.json();
        if (json && json.ok !== false) live.apply(json);
      } catch (_) {
        // Silent fallback — static config.js content remains intact
      }
    }

    fetchOnce();

    if (cfg.useStream !== false && typeof window.EventSource === "function") {
      let failures = 0;
      const connectSSE = () => {
        if (live._es) { try { live._es.close(); } catch (_) {} }
        const es = new EventSource(streamUrl);
        live._es = es;
        es.onopen = () => { failures = 0; };
        es.onmessage = (ev) => {
          try {
            const json = JSON.parse(ev.data);
            if (json && json.ok !== false) live.apply(json);
          } catch (_) {}
        };
        es.onerror = () => {
          failures += 1;
          if (failures >= 3) {
            es.close();
            live._es = null;
            if (!live._pollTimer) live._pollTimer = setInterval(fetchOnce, pollMs);
          }
        };
      };
      connectSSE();
      // Pause/resume cleanly when tab is hidden
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) fetchOnce();
      });
      window.addEventListener("focus", () => fetchOnce());
    } else {
      live._pollTimer = setInterval(() => {
        if (!document.hidden) fetchOnce();
      }, pollMs);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) fetchOnce();
      });
      window.addEventListener("focus", () => fetchOnce());
    }
  }

  /* ---------------- Option 1 Fallback: Discord Widget + Invite API ---------------- */
  function startWidgetFallback(cfg) {
    const pollMs = Math.max(15000, cfg.pollMs || 30000);

    async function fetchWidget() {
      const out = { ok: true, totalMembers: 0, onlineCount: 0, inVoiceTotal: 0, voiceChannels: [], topGames: [], events: [] };
      const tasks = [];

      if (cfg.inviteCode) {
        tasks.push(
          fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(cfg.inviteCode)}?with_counts=true`)
            .then((r) => (r.ok ? r.json() : null))
            .then((inv) => {
              if (!inv) return;
              out.totalMembers = inv.approximate_member_count || 0;
              out.onlineCount = inv.approximate_presence_count || 0;
            })
            .catch(() => {})
        );
      }

      if (cfg.guildId) {
        tasks.push(
          fetch(`https://discord.com/api/guilds/${encodeURIComponent(cfg.guildId)}/widget.json`)
            .then((r) => (r.ok ? r.json() : null))
            .then((w) => {
              if (!w) return;
              if (!out.onlineCount) out.onlineCount = w.presence_count || 0;
              const chMap = new Map((w.channels || []).map((c) => [c.id, { id: c.id, name: c.name, members: 0, limit: 0, games: {} }]));
              const gCount = {};
              (w.members || []).forEach((m) => {
                const gn = m.game && m.game.name;
                if (gn) gCount[gn] = (gCount[gn] || 0) + 1;
                if (m.channel_id && chMap.has(m.channel_id)) {
                  const room = chMap.get(m.channel_id);
                  room.members += 1;
                  out.inVoiceTotal += 1;
                  if (gn) room.games[gn] = (room.games[gn] || 0) + 1;
                }
              });
              out.voiceChannels = Array.from(chMap.values())
                .filter((c) => c.members > 0)
                .sort((a, b) => b.members - a.members)
                .map((c) => {
                  const topG = Object.entries(c.games).sort((a, b) => b[1] - a[1]).map((e) => e[0]);
                  return { id: c.id, name: c.name, members: c.members, limit: 0, game: topG[0] || null, games: topG, streaming: false };
                });
              out.topGames = Object.entries(gCount).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, players]) => ({ name, players }));
            })
            .catch(() => {})
        );
      }

      await Promise.all(tasks);
      if (out.totalMembers > 0 || out.onlineCount > 0 || out.voiceChannels.length > 0) {
        live.apply(out);
      }
    }

    fetchWidget();
    live._pollTimer = setInterval(fetchWidget, pollMs);
  }

  /* ---------------- Local Preview Helper (DevTools: PX.live.simulate()) ---------------- */
  live.simulate = function () {
    live.apply({
      ok: true,
      guild: "Proxima Squad",
      totalMembers: 206,
      onlineCount: 29,
      inVoiceTotal: 6,
      activeVoiceCount: 2,
      voiceChannels: [
        { id: "1", name: "Hangout", members: 3, limit: 0, game: "Red Dead Redemption 2", games: ["Red Dead Redemption 2"], streaming: false },
        { id: "2", name: "Rob Run", members: 3, limit: 0, game: "ROB RUN", games: ["ROB RUN"], streaming: true }
      ],
      topGames: [
        { name: "VALORANT", players: 4 },
        { name: "ROB RUN", players: 3 },
        { name: "League of Legends", players: 2 }
      ],
      events: [],
      bots: [
        { id: "prox-morgan", name: "Prox Morgan", command: "/prox", tag: "VOICE & CAMPFIRE AI", online: true, status: "online", inVoice: true, voiceChannel: "Hangout" },
        { id: "frontier-radio", name: "Frontier Radio", command: "/play", tag: "WILD WEST RADIO", online: true, status: "online", inVoice: false, voiceChannel: null }
      ],
      updatedAt: new Date().toISOString()
    });
  };

  PX.initLive = function () {
    const cfg = PX.cfg && PX.cfg.live;
    if (!cfg) return;
    if (cfg.apiUrl && cfg.apiUrl.trim()) {
      startOracleFeed(cfg);
    } else if ((cfg.guildId && cfg.guildId.trim()) || (cfg.inviteCode && cfg.inviteCode.trim())) {
      startWidgetFallback(cfg);
    }
  };
})();
