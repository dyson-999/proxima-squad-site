// Vercel Serverless Function: High Noon Quick-Draw Duel Leaderboard Proxy
// Fetches live fastest draw times & duel wins from Prox Morgan (/api/duels)
// using existing ORACLE_API_URL & PROXIMA_API_KEY env vars.

function attachAvatarProxy(d) {
  if (!d || typeof d !== "object") return d;
  const out = { ...d };
  if (out.avatarUrl && /^https:\/\/(?:cdn\.discordapp\.com|media\.discordapp\.net)\//i.test(out.avatarUrl)) {
    out.avatarProxy = `/api/avatar?url=${encodeURIComponent(out.avatarUrl)}`;
  } else {
    out.avatarProxy = "";
  }
  return out;
}

module.exports = async function handler(req, res) {
  const apiUrl = process.env.ORACLE_API_URL;
  const apiKey = process.env.PROXIMA_API_KEY || "";

  if (!apiUrl) {
    return res.status(500).json({ ok: false, error: "ORACLE_API_URL is not configured in Vercel" });
  }

  try {
    const upstreamUrl = new URL("/api/duels", apiUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const upstream = await fetch(upstreamUrl.toString(), {
      headers: apiKey ? { "X-Proxima-Key": apiKey } : {},
      signal: controller.signal,
    });
    clearTimeout(timer);

    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || !payload) {
      return res.status(upstream.status || 502).json({
        ok: false,
        error: (payload && payload.error) || `Upstream HTTP ${upstream.status}`,
      });
    }

    if (Array.isArray(payload.duelists)) {
      payload.duelists = payload.duelists.map(attachAvatarProxy);
    }

    res.setHeader("Cache-Control", "public, s-maxage=25, stale-while-revalidate=60");
    return res.status(200).json(payload);
  } catch (_) {
    return res.status(502).json({ ok: false, error: "Could not reach Prox Morgan duel records" });
  }
};
