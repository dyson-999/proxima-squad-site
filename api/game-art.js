// Vercel Serverless Function — Automatic Official Game Artwork Proxy
// Fetches official game cover/header art on demand (Steam Store API + Wikipedia
// REST fallback for non-Steam titles like VALORANT, League of Legends, Minecraft,
// Fortnite, etc.) and caches at Vercel's Edge CDN for 7 days.
// Zero API keys, zero manual downloads, same-origin safe for <canvas> mosaic reveals.

const UA = "ProximaSquadSite/1.0 (+https://proxima-squad.vercel.app)";

const ALLOWED_IMAGE_HOSTS = new Set([
  "shared.fastly.steamstatic.com",
  "shared.akamai.steamstatic.com",
  "cdn.akamai.steamstatic.com",
  "cdn.cloudflare.steamstatic.com",
  "steamcdn-a.akamaihd.net",
  "upload.wikimedia.org",
  "cdn.discordapp.com",
]);

// Top non-Steam games mapped directly to their exact official Wikipedia page
// so Steam search never returns an unofficial aim-trainer or clone.
const NON_STEAM_WIKI = {
  "valorant": "Valorant",
  "league of legends": "League_of_Legends",
  "minecraft": "Minecraft",
  "fortnite": "Fortnite",
  "roblox": "Roblox",
  "genshin impact": "Genshin_Impact",
  "honkai: star rail": "Honkai:_Star_Rail",
  "zenless zone zero": "Zenless_Zone_Zero",
  "wuthering waves": "Wuthering_Waves",
  "escape from tarkov": "Escape_from_Tarkov",
  "world of warcraft": "World_of_Warcraft",
  "hearthstone": "Hearthstone",
  "fall guys": "Fall_Guys",
  "rocket league": "Rocket_League",
  "call of duty: warzone": "Call_of_Duty:_Warzone",
  "osu!": "Osu!",
  "unity hub": "Unity_(game_engine)",
  "visual studio code": "Visual_Studio_Code",
};

function cleanGameName(raw) {
  let s = String(raw || "")
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  // Strip trailing version numbers (e.g. "Unity Hub 3.8.0" -> "Unity Hub", "Minecraft 1.20.1" -> "Minecraft")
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
  const recall = hits / qSet.size;
  const precision = hits / cSet.size;
  return recall * 0.75 + precision * 0.25;
}

async function fetchWithTimeout(url, opts = {}, ms = 4000) {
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
    if (p && p.thumbnail && p.thumbnail.source) {
      if (matchScore(query, p.title || "") >= 0.45) {
        return [p.thumbnail.source];
      }
    }
  }
  return null;
}

async function fetchAllowedImage(urls) {
  for (const rawUrl of urls || []) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== "https:" || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) continue;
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
  let imageResult = null;

  try {
    // 1. Direct official non-Steam lookup (VALORANT, League of Legends, Minecraft, etc.)
    if (NON_STEAM_WIKI[key]) {
      const wikiUrls = await findWikipediaArtByTitle(NON_STEAM_WIKI[key]);
      imageResult = await fetchAllowedImage(wikiUrls);
    }

    // 2. Steam Official Store API (handles 95% of PC games with crisp 460x215 headers)
    if (!imageResult && !NON_STEAM_WIKI[key]) {
      const steamUrls = await findSteamArt(clean);
      imageResult = await fetchAllowedImage(steamUrls);
    }

    // 3. General Wikipedia video-game fallback (for indie / non-Steam / brand-new titles)
    if (!imageResult) {
      const wikiSearchUrls = await findWikipediaArtBySearch(clean);
      imageResult = await fetchAllowedImage(wikiSearchUrls);
    }
  } catch (_) {
    imageResult = null;
  }

  if (!imageResult) {
    // Cache misses briefly (10 min) so client falls back cleanly to geometric motif
    res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=600");
    return res.status(404).end();
  }

  res.setHeader("Content-Type", imageResult.ctype);
  res.setHeader("Cache-Control", "public, s-maxage=604800, stale-while-revalidate=86400");
  return res.status(200).send(imageResult.buf);
};
