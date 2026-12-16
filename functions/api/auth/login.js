import { json, hashSecret, verifyPassword, makeSession, sessionCookie, SESSION_SECONDS } from "../../_lib/auth.js";

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405, { Allow: "POST" });
  if (!env.DB) return json({ error: "Database belum dikonfigurasi." }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
  const username = String(body.username || "").trim().slice(0, 80);
  const password = String(body.password || "");
  if (!username || !password || password.length > 256) return json({ error: "Nama pengguna dan kata sandi wajib diisi." }, 400);

  const now = new Date().toISOString();
  const user = await env.DB.prepare("SELECT id, username, password_hash, role, is_active, failed_login_count, locked_until FROM app_users WHERE username=? COLLATE NOCASE LIMIT 1").bind(username).first();
  if (!user || !user.is_active || (user.locked_until && user.locked_until > now)) {
    return json({ error: "Nama pengguna atau kata sandi salah, atau akun sementara terkunci." }, 401);
  }
  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    await env.DB.prepare("UPDATE app_users SET failed_login_count=failed_login_count+1, locked_until=CASE WHEN failed_login_count+1>=5 THEN ? ELSE locked_until END, updated_at=? WHERE id=?")
      .bind(new Date(Date.now() + 15 * 60 * 1000).toISOString(), now, user.id).run();
    return json({ error: "Nama pengguna atau kata sandi salah, atau akun sementara terkunci." }, 401);
  }

  await env.DB.prepare("UPDATE app_users SET failed_login_count=0, locked_until=NULL, last_login_at=?, updated_at=? WHERE id=?").bind(now, now, user.id).run();
  const token = await makeSession(env, user.id);
  return json({ authenticated: true, user: { id: user.id, username: user.username, role: user.role }, expires_in: SESSION_SECONDS }, 200, { "Set-Cookie": sessionCookie(token) });
}
