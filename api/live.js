// Vercel Serverless Function — proxies live Discord stats from Oracle Cloud (prox-bot1)
// over HTTPS with edge caching, hiding your Oracle IP and API key from browsers.

module.exports = async function handler(req, res) {
  const apiUrl = process.env.ORACLE_API_URL;
  const apiKey = process.env.PROXIMA_API_KEY || "";

  if (!apiUrl) {
    return res.status(500).json({ ok: false, error: "ORACLE_API_URL is not configured in Vercel" });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const upstream = await fetch(apiUrl, {
      headers: apiKey ? { "X-Proxima-Key": apiKey } : {},
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      return res.status(upstream.status).json({ ok: false, error: `Upstream HTTP ${upstream.status}` });
    }

    const data = await upstream.json();
    // Cache at Vercel's CDN edge for 10s (serves stale up to 30s while revalidating)
    res.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=30");
    return res.status(200).json(data);
  } catch (err) {
    return res.status(502).json({ ok: false, error: "Could not reach Proxima bot telemetry" });
  }
};
