// Vercel Serverless Function — Start Discord OAuth2 Verification (identify scope only)
// Sets a short-lived CSRF state cookie and redirects to Discord's official OAuth2 prompt.

const crypto = require("crypto");

function getRedirectUri(req) {
  if (process.env.DISCORD_REDIRECT_URI) return process.env.DISCORD_REDIRECT_URI.trim();
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "proximasquad.vercel.app").split(",")[0].trim();
  const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
  return `${proto}://${host}/api/auth/callback`;
}

module.exports = async function handler(req, res) {
  const clientId = (process.env.DISCORD_CLIENT_ID || "").trim();
  if (!clientId) {
    return res.status(500).json({ ok: false, error: "DISCORD_CLIENT_ID is not configured in Vercel" });
  }

  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = getRedirectUri(req);
  const isLocal = redirectUri.startsWith("http://");

  const cookieParts = [
    `px_oauth_state=${state}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=600"
  ];
  if (!isLocal) cookieParts.push("Secure");

  res.setHeader("Set-Cookie", cookieParts.join("; "));
  res.setHeader("Cache-Control", "no-store");

  const authUrl = new URL("https://discord.com/api/oauth2/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "identify");
  authUrl.searchParams.set("state", state);

  res.statusCode = 302;
  res.setHeader("Location", authUrl.toString());
  return res.end();
};
