// Vercel Serverless Function — Sign out of Discord Squad Pass session

module.exports = async function handler(req, res) {
  const host = (req.headers["x-forwarded-host"] || req.headers.host || "proximasquad.vercel.app").split(",")[0].trim();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  res.setHeader("Set-Cookie", `px_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isLocal ? "" : "; Secure"}`);
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ ok: true });
};
