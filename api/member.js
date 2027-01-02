// Vercel Serverless Function — Read-Only QR Serial Verification Proxy
// Public username search (?q=) is disabled so nobody can impersonate or mint
// another squad member's Squad Pass. Minting requires Discord OAuth2 (/api/auth/me).

function attachProxy(m) {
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

  const rawSerial = String((req.query && req.query.serial) || "").trim().toUpperCase();
  if (!rawSerial) {
    return res.status(403).json({
      ok: false,
      error: "Name lookup is disabled. Sign in with Discord to verify and mint your own Squad Pass."
    });
  }
  if (!/^PRX-[A-F0-9]{4}-[A-F0-9]{4}$/.test(rawSerial)) {
    return res.status(400).json({ ok: false, error: "Invalid Squad Pass serial format." });
  }

  try {
    const upstreamUrl = new URL("/api/member", apiUrl);
    upstreamUrl.searchParams.set("serial", rawSerial);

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

    if (payload.member) payload.member = attachProxy(payload.member);
    if (Array.isArray(payload.matches)) payload.matches = [];

    res.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=20");
    return res.status(200).json(payload);
  } catch (err) {
    return res.status(502).json({ ok: false, error: "Could not reach Prox Morgan verification service" });
  }
};
