import { json, getSession, hashPassword } from '../../_lib/auth.js';
const isAdmin = user => String(user?.role || '').toLowerCase() === 'admin';

import { verifyPassword } from '../../_lib/auth.js';

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ error: 'Metode tidak didukung.' }, 405, { Allow: 'POST' });
  if (!env.DB) return json({ error: 'Database belum dikonfigurasi.' }, 503);
  const actor = await getSession(request, env);
  if (!actor) return json({ error: 'Sesi tidak valid. Silakan masuk kembali.' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'Format permintaan tidak valid.' }, 400); }
  const oldPassword = String(body.oldPassword || '');
  const newPassword = String(body.newPassword || '');
  if (newPassword.length < 12 || newPassword.length > 256) return json({ error: 'Kata sandi baru minimal 12 karakter.' }, 400);
  const user = await env.DB.prepare('SELECT password_hash FROM app_users WHERE id=? AND is_active=1').bind(actor.id).first();
  if (!user || !(await verifyPassword(oldPassword, user.password_hash))) return json({ error: 'Password lama salah.' }, 400);
  const passwordHash = await hashPassword(newPassword);
  const now = new Date().toISOString();
  await env.DB.prepare('UPDATE app_users SET password_hash=?, updated_at=? WHERE id=?').bind(passwordHash, now, actor.id).run();
  await env.DB.prepare('UPDATE user_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL').bind(now, actor.id).run();
  await env.DB.prepare('INSERT INTO audit_log (id, actor, action, entity_type, entity_id) VALUES (?, ?, ?, ?, ?)')
    .bind(crypto.randomUUID(), actor.username, 'change_password', 'user', actor.id).run();
  return json({ success: true, message: 'Password berhasil diubah. Silakan masuk kembali.' }, 200, { 'Set-Cookie': ' __Host-hca_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
}
