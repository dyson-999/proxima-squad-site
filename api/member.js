// Vercel Serverless Function — Verified Squad Member Lookup Proxy
// Queries Prox Morgan on Oracle Cloud (/api/member?q=...) using existing
// ORACLE_API_URL and PROXIMA_API_KEY env vars (zero extra Vercel config).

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
  const rawQ = String((req.query && req.query.q) || "").trim().replace(/^@+/, "").trim();

  if (rawSerial) {
    if (!/^PRX-[A-F0-9]{4}-[A-F0-9]{4}$/.test(rawSerial)) {
      return res.status(400).json({ ok: false, error: "Invalid Squad Pass serial format." });
    }
  } else if (rawQ.length < 2 || rawQ.length > 48) {
    return res.status(400).json({ ok: false, error: "Enter at least 2 characters of your Discord name or nickname." });
  }

  try {
    const upstreamUrl = new URL("/api/member", apiUrl);
    if (rawSerial) upstreamUrl.searchParams.set("serial", rawSerial);
    else upstreamUrl.searchParams.set("q", rawQ);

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
    if (Array.isArray(payload.matches)) payload.matches = payload.matches.map(attachProxy);

    res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=30");
    return res.status(200).json(payload);
  } catch (err) {
    return res.status(502).json({ ok: false, error: "Could not reach Prox Morgan verification service" });
  }
};
