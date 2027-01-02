// Vercel Serverless Function — Authenticated Owner Squad Pass Endpoint
// Verifies the signed HttpOnly Discord session cookie and fetches ONLY the
// logged-in Discord member's live Prox Morgan pass data.

const crypto = require("crypto");

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  String(header).split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function verifySession(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const key = `${process.env.DISCORD_CLIENT_SECRET || ""}:${process.env.PROXIMA_API_KEY || ""}:px-pass-v1`;
  const expected = crypto.createHmac("sha256", key).update(data).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expected, "utf8"))) return null;
  try {
    const obj = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!obj || !obj.id || !obj.serial || !obj.exp || Date.now() > Number(obj.exp)) return null;
    return obj;
  } catch (_) {
    return null;
  }
}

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
  res.setHeader("Cache-Control", "no-store, private");

  const cookies = parseCookies(req.headers.cookie);
  const session = verifySession(cookies.px_session);
  if (!session) {
    return res.status(200).json({ ok: true, authenticated: false, inServer: false, member: null });
  }

  const apiUrl = process.env.ORACLE_API_URL;
  const apiKey = process.env.PROXIMA_API_KEY || "";
  if (!apiUrl) {
    return res.status(500).json({ ok: false, error: "ORACLE_API_URL is not configured in Vercel" });
  }

  try {
    const upstreamUrl = new URL("/api/member", apiUrl);
    upstreamUrl.searchParams.set("serial", session.serial);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);

    const upstream = await fetch(upstreamUrl.toString(), {
      headers: apiKey ? { "X-Proxima-Key": apiKey } : {},
      signal: controller.signal
    });
    clearTimeout(timer);

    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || !payload) {
      return res.status(502).json({
        ok: false,
        authenticated: true,
        error: (payload && payload.error) || "Could not reach Prox Morgan right now."
      });
    }

    if (!payload.found || !payload.member) {
      return res.status(200).json({
        ok: true,
        authenticated: true,
        inServer: false,
        discordUser: { username: session.username, globalName: session.globalName },
        member: null
      });
    }

    return res.status(200).json({
      ok: true,
      authenticated: true,
      inServer: true,
      discordUser: { username: session.username, globalName: session.globalName },
      member: attachProxy(payload.member)
    });
  } catch (_) {
    return res.status(502).json({
      ok: false,
      authenticated: true,
      error: "Could not reach Prox Morgan verification service."
    });
  }
};
