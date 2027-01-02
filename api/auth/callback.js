// Vercel Serverless Function — Discord OAuth2 Callback
// Exchanges code for verified Discord User ID, derives exact Prox Morgan HMAC serial,
// sets a signed HttpOnly session cookie, and redirects back to open the owner's Squad Pass.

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

function getRedirectUri(req) {
  if (process.env.DISCORD_REDIRECT_URI) return process.env.DISCORD_REDIRECT_URI.trim();
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "proximasquad.vercel.app").split(",")[0].trim();
  const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  return `${proto}://${host}/api/auth/callback`;
}

function deriveMemberSerial(userId) {
  const secret = process.env.PROXIMA_API_KEY || "proxima-squad-2022";
  const digest = crypto.createHmac("sha256", secret).update(`pass:${userId}`).digest("hex").toUpperCase();
  return `PRX-${digest.slice(0, 4)}-${digest.slice(4, 8)}`;
}

function signSession(payload) {
  const key = `${process.env.DISCORD_CLIENT_SECRET || ""}:${process.env.PROXIMA_API_KEY || ""}:px-pass-v1`;
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function safeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

module.exports = async function handler(req, res) {
  const clientId = (process.env.DISCORD_CLIENT_ID || "").trim();
  const clientSecret = (process.env.DISCORD_CLIENT_SECRET || "").trim();
  const redirectUri = getRedirectUri(req);
  const isLocal = redirectUri.startsWith("http://");
  const clearState = `px_oauth_state=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isLocal ? "" : "; Secure"}`;

  const redirectWith = (tag, cookies) => {
    res.setHeader("Set-Cookie", cookies || [clearState]);
    res.setHeader("Cache-Control", "no-store");
    res.statusCode = 302;
    res.setHeader("Location", `/?pass_auth=${encodeURIComponent(tag)}`);
    return res.end();
  };

  if (!clientId || !clientSecret) {
    return redirectWith("config");
  }

  const query = req.query || {};
  if (query.error) {
    return redirectWith("cancelled");
  }

  const code = String(query.code || "").trim();
  const state = String(query.state || "").trim();
  const cookies = parseCookies(req.headers.cookie);
  const expectedState = String(cookies.px_oauth_state || "");

  if (!code || !state || !safeEqual(state, expectedState)) {
    return redirectWith("state");
  }

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri
    });

    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString()
    });
    const tokenJson = await tokenRes.json().catch(() => null);
    if (!tokenRes.ok || !tokenJson || !tokenJson.access_token) {
      return redirectWith("token");
    }

    const userRes = await fetch("https://discord.com/api/v10/users/@me", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    const user = await userRes.json().catch(() => null);
    if (!userRes.ok || !user || !user.id) {
      return redirectWith("user");
    }

    const serial = deriveMemberSerial(String(user.id));
    const sessionToken = signSession({
      id: String(user.id),
      username: String(user.username || ""),
      globalName: String(user.global_name || user.username || ""),
      serial,
      exp: Date.now() + 7 * 24 * 3600 * 1000
    });

    const sessionCookie = [
      `px_session=${encodeURIComponent(sessionToken)}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      "Max-Age=604800"
    ];
    if (!isLocal) sessionCookie.push("Secure");

    return redirectWith("ok", [clearState, sessionCookie.join("; ")]);
  } catch (_) {
    return redirectWith("error");
  }
};
