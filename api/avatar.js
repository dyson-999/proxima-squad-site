// Vercel Serverless Function — Same-Origin Discord Avatar Proxy
// Strictly allowlists Discord official CDN hosts so Squad Pass <canvas>
// can draw real member avatars and export crisp PNGs with zero CORS taint.

const UA = "ProximaSquadSite/1.0 (+https://proximasquad.vercel.app)";
const ALLOWED_HOSTS = new Set(["cdn.discordapp.com", "media.discordapp.net"]);

module.exports = async function handler(req, res) {
  const raw = String((req.query && req.query.url) || "").trim();
  if (!raw || raw.length > 512) {
    return res.status(400).end();
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch (_) {
    return res.status(400).end();
  }

  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return res.status(403).end();
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const r = await fetch(parsed.toString(), {
      headers: { "User-Agent": UA },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!r.ok) return res.status(404).end();
    const ctype = (r.headers.get("content-type") || "").toLowerCase();
    if (!ctype.startsWith("image/")) return res.status(415).end();

    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 128 || buf.length > 2 * 1024 * 1024) {
      return res.status(413).end();
    }

    res.setHeader("Content-Type", ctype.split(";")[0]);
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).send(buf);
  } catch (_) {
    return res.status(502).end();
  }
};
