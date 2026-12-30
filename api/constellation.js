// Vercel Serverless Function — Live 3D Squad Constellation Proxy
// Streams ranked Proxima Squad members from Prox Morgan (/api/constellation)
// using existing ORACLE_API_URL & PROXIMA_API_KEY env vars (zero new config).

function attachAvatarProxy(m) {
  if (!m || typeof m !== "object") return m;
  const out = { ...m };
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
    const upstreamUrl = new URL("/api/constellation", apiUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);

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

    if (Array.isArray(payload.members)) {
      payload.members = payload.members.map(attachAvatarProxy);
    }

    res.setHeader("Cache-Control", "public, s-maxage=25, stale-while-revalidate=60");
    return res.status(200).json(payload);
  } catch (_) {
    return res.status(502).json({ ok: false, error: "Could not reach Prox Morgan constellation feed" });
  }
};
