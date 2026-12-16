import { json, getCookie, hashSecret, sessionCookie } from "../../_lib/auth.js";

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405, { Allow: "POST" });
  const token = getCookie(request);
  if (env.DB && token) {
    const tokenHash = await hashSecret(token);
    await env.DB.prepare("UPDATE user_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(new Date().toISOString(), tokenHash).run();
  }
  return json({ authenticated: false }, 200, { "Set-Cookie": sessionCookie("", 0) });
}
