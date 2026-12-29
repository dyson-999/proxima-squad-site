// Vercel Serverless Function — Automatic Official Game Artwork Proxy
// 1. Steam Official Store API (460x215 widescreen headers for 95% of PC games)
// 2. Apple iTunes Official Artwork API (crisp 512x512 art for Roblox, Minecraft, Fortnite, etc.)
// 3. Wikipedia / Wikimedia Official Logos (VALORANT, League of Legends, Unity, etc.)
// Cached at Vercel's Edge CDN for 7 days. Zero API keys, zero manual downloads.

const UA = "ProximaSquadSite/1.0 (+https://proximasquad.vercel.app)";

function isAllowedImageHost(hostname) {
  const h = String(hostname || "").toLowerCase();
  if (
    h === "shared.fastly.steamstatic.com" ||
    h === "shared.akamai.steamstatic.com" ||
    h === "cdn.akamai.steamstatic.com" ||
    h === "cdn.cloudflare.steamstatic.com" ||
    h === "steamcdn-a.akamaihd.net" ||
    h === "upload.wikimedia.org" ||
    h === "thumb.wikimedia.org" ||
    h === "cdn.discordapp.com"
  ) {
    return true;
  }
  // Apple official CDN (is1-ssl.mzstatic.com .. is5-ssl.mzstatic.com)
  if (/^is\d+-ssl\.mzstatic\.com$/.test(h)) {
    return true;
  }
  return false;
}

// Non-Steam games routed cleanly so Steam search never returns unofficial clones
const NON_STEAM_PREF = {
  "valorant":              { wiki: "Valorant" },
  "league of legends":     { wiki: "League_of_Legends" },
  "roblox":                { itunes: "Roblox" },
  "minecraft":             { itunes: "Minecraft" },
  "fortnite":              { itunes: "Fortnite" },
  "genshin impact":        { itunes: "Genshin Impact" },
  "honkai: star rail":     { itunes: "Honkai: Star Rail" },
  "zenless zone zero":     { itunes: "Zenless Zone Zero" },
  "wuthering waves":       { itunes: "Wuthering Waves" },
  "rocket league":         { itunes: "Rocket League Sideswipe", wiki: "Rocket_League" },
  "fall guys":             { wiki: "Fall_Guys", itunes: "Fall Guys" },
  "escape from tarkov":    { wiki: "Escape_from_Tarkov" },
  "world of warcraft":     { wiki: "World_of_Warcraft" },
  "hearthstone":           { itunes: "Hearthstone" },
  "call of duty: warzone": { itunes: "Call of Duty: Warzone Mobile", wiki: "Call_of_Duty:_Warzone" },
  "osu!":                  { wiki: "Osu!" },
  "unity hub":             { wiki: "Unity_(game_engine)" },
  "visual studio code":    { wiki: "Visual_Studio_Code" },
};

function cleanGameName(raw) {
  let s = String(raw || "")
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  s = s.replace(/\s+(?:with\s+(?:medal(?:\.tv)?|outplayed|overwolf|nvidia|geforce|insights|steelseries|obs|discord)|on\s+(?:xbox|playstation|ps5|ps4|switch|steam))$/i, "").trim();
  s = s.replace(/\s+v?\d+(?:\.\d+){1,3}$/i, "").trim();
  return s.slice(0, 80);
}

function normTokens(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function matchScore(query, candidate) {
  const qNorm = normTokens(query).join(" ");
  const cNorm = normTokens(candidate).join(" ");
  if (!qNorm || !cNorm) return 0;
  if (qNorm === cNorm) return 1.0;
  if (cNorm.startsWith(qNorm) || qNorm.startsWith(cNorm)) return 0.9;

  const qSet = new Set(normTokens(query));
  const cSet = new Set(normTokens(candidate));
  let hits = 0;
  qSet.forEach((t) => { if (cSet.has(t)) hits += 1; });
  return (hits / qSet.size) * 0.75 + (hits / cSet.size) * 0.25;
}

async function fetchWithTimeout(url, opts = {}, ms = 4200) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, {
      ...opts,
      headers: { "User-Agent": UA, ...(opts.headers || {}) },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function findSteamArt(query) {
  const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=US`;
  const r = await fetchWithTimeout(url, {}, 3800);
  if (!r.ok) return null;
  const data = await r.json();
  const items = Array.isArray(data && data.items) ? data.items : [];
  if (!items.length) return null;

  let best = null;
  let bestScore = 0;
  for (const item of items.slice(0, 6)) {
    const sc = matchScore(query, item.name || "");
    if (sc > bestScore) {
      bestScore = sc;
      best = item;
    }
  }
  if (!best || bestScore < 0.62) return null;

  const candidates = [];
  if (best.id) {
    candidates.push(`https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${best.id}/header.jpg`);
  }
  if (best.tiny_image) {
    candidates.push(best.tiny_image);
  }
  return candidates;
}

async function findItunesArt(term, strictQuery) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&limit=5`;
  const r = await fetchWithTimeout(url, {}, 3800);
  if (!r.ok) return null;
  const data = await r.json();
  const results = Array.isArray(data && data.results) ? data.results : [];
  if (!results.length) return null;

  let best = null;
  let bestScore = 0;
  for (const item of results) {
    const sc = matchScore(strictQuery || term, item.trackName || "");
    if (sc > bestScore) {
      bestScore = sc;
      best = item;
    }
  }
  if (!best || bestScore < 0.5) return null;
  const art = best.artworkUrl512 || best.artworkUrl100;
  return art ? [art] : null;
}

async function findWikipediaArtByTitle(pageTitle) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
  const r = await fetchWithTimeout(url, { headers: { Accept: "application/json" } }, 3800);
  if (!r.ok) return null;
  const data = await r.json();
  const src = (data && data.thumbnail && data.thumbnail.source) || (data && data.originalimage && data.originalimage.source);
  return src ? [src] : null;
}

async function findWikipediaArtBySearch(query) {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query + " video game")}` +
    `&gsrlimit=3&prop=pageimages&pithumbsize=480&format=json`;
  const r = await fetchWithTimeout(url, { headers: { Accept: "application/json" } }, 3800);
  if (!r.ok) return null;
  const data = await r.json();
  const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
  pages.sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of pages) {
    if (p && p.thumbnail && p.thumbnail.source && matchScore(query, p.title || "") >= 0.45) {
      return [p.thumbnail.source];
    }
  }
  return null;
}

async function fetchAllowedImage(urls) {
  for (const rawUrl of urls || []) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== "https:" || !isAllowedImageHost(parsed.hostname)) continue;
      const r = await fetchWithTimeout(parsed.toString(), {}, 4500);
      if (!r.ok) continue;
      const ctype = (r.headers.get("content-type") || "").toLowerCase();
      if (!ctype.startsWith("image/")) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 512 || buf.length > 3 * 1024 * 1024) continue;
      return { buf, ctype: ctype.split(";")[0] };
    } catch (_) {
      // Try next candidate
    }
  }
  return null;
}

module.exports = async function handler(req, res) {
  const clean = cleanGameName(req.query && req.query.name);
  if (!clean || clean.length < 2) {
    return res.status(400).end();
  }

  const key = clean.toLowerCase();
  const pref = NON_STEAM_PREF[key];
  let imageResult = null;

  try {
    // 1. Curated non-Steam routing (VALORANT, Roblox, Minecraft, League, Fortnite, etc.)
    if (pref) {
      if (pref.itunes && !imageResult) {
        imageResult = await fetchAllowedImage(await findItunesArt(pref.itunes, pref.itunes));
      }
      if (pref.wiki && !imageResult) {
        imageResult = await fetchAllowedImage(await findWikipediaArtByTitle(pref.wiki));
      }
    }

    // 2. Steam Official Store API (widescreen 460x215 header art for 95% of PC games)
    if (!imageResult && !pref) {
      imageResult = await fetchAllowedImage(await findSteamArt(clean));
    }

    // 3. Fallback: iTunes App Store -> Wikipedia search (for any other title)
    if (!imageResult) {
      imageResult = await fetchAllowedImage(await findItunesArt(clean, clean));
    }
    if (!imageResult) {
      imageResult = await fetchAllowedImage(await findWikipediaArtBySearch(clean));
    }
  } catch (_) {
    imageResult = null;
  }

  if (!imageResult) {
    res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=600");
    return res.status(404).end();
  }

  res.setHeader("Content-Type", imageResult.ctype);
  res.setHeader("Cache-Control", "public, s-maxage=604800, stale-while-revalidate=86400");
  return res.status(200).send(imageResult.buf);
};
