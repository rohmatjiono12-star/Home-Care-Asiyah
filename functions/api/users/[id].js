import { json, getSession, hashPassword } from '../../_lib/auth.js';
const isAdmin = user => String(user?.role || '').toLowerCase() === 'admin';

export async function onRequest({ request, env, params }) {
  if (!env.DB) return json({ error: 'Database belum dikonfigurasi.' }, 503);
  const actor = await getSession(request, env);
  if (!actor) return json({ error: 'Sesi tidak valid. Silakan masuk kembali.' }, 401);
  if (!isAdmin(actor)) return json({ error: 'Hanya Admin yang dapat mengelola akun.' }, 403);
  const id = String(params.id || '');
  if (!id || id.length > 80) return json({ error: 'ID akun tidak valid.' }, 400);

  if (request.method === 'PATCH') {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Format permintaan tidak valid.' }, 400); }
    const username = String(body.username || '').trim();
    const role = String(body.role || '').trim();
    const password = String(body.password || '');
    if (!/^[a-zA-Z0-9._-]{3,80}$/.test(username)) return json({ error: 'Nama pengguna tidak valid.' }, 400);
    if (!role || role.length > 40) return json({ error: 'Peran pengguna wajib diisi.' }, 400);
    const target = await env.DB.prepare('SELECT id, role FROM app_users WHERE id=?').bind(id).first();
    if (!target) return json({ error: 'Akun tidak ditemukan.' }, 404);
    if (target.role.toLowerCase() === 'admin' && role.toLowerCase() !== 'admin') {
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM app_users WHERE role COLLATE NOCASE='admin' AND is_active=1").first();
      if ((count?.n || 0) <= 1) return json({ error: 'Tidak dapat menurunkan peran admin terakhir.' }, 409);
    }
    try {
      if (password) {
        if (password.length < 12 || password.length > 256) return json({ error: 'Kata sandi baru minimal 12 karakter.' }, 400);
        const passwordHash = await hashPassword(password);
        await env.DB.prepare('UPDATE app_users SET username=?, role=?, password_hash=?, updated_at=? WHERE id=?')
          .bind(username, role, passwordHash, new Date().toISOString(), id).run();
        await env.DB.prepare('UPDATE user_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL')
          .bind(new Date().toISOString(), id).run();
      } else {
        await env.DB.prepare('UPDATE app_users SET username=?, role=?, updated_at=? WHERE id=?')
          .bind(username, role, new Date().toISOString(), id).run();
      }
      await env.DB.prepare('INSERT INTO audit_log (id, actor, action, entity_type, entity_id) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), actor.username, 'update', 'user', id).run();
      return json({ success: true, message: 'Akun berhasil diperbarui.' });
    } catch (error) {
      if (String(error?.message || '').includes('UNIQUE')) return json({ error: 'Username sudah digunakan.' }, 409);
      return json({ error: 'Akun tidak dapat diperbarui.' }, 500);
    }
  }
  if (request.method === 'DELETE') {
    if (id === actor.id) return json({ error: 'Akun yang sedang digunakan tidak dapat dihapus.' }, 409);
    const target = await env.DB.prepare('SELECT id, role FROM app_users WHERE id=?').bind(id).first();
    if (!target) return json({ error: 'Akun tidak ditemukan.' }, 404);
    if (target.role.toLowerCase() === 'admin') {
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM app_users WHERE role COLLATE NOCASE='admin' AND is_active=1").first();
      if ((count?.n || 0) <= 1) return json({ success: false, message: 'Tidak dapat menghapus admin terakhir.' }, 409);
    }
    await env.DB.prepare('DELETE FROM app_users WHERE id=?').bind(id).run();
    await env.DB.prepare('INSERT INTO audit_log (id, actor, action, entity_type, entity_id) VALUES (?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), actor.username, 'delete', 'user', id).run();
    return json({ success: true, message: 'Akun berhasil dihapus.' });
  }
  return json({ error: 'Metode tidak didukung.' }, 405, { Allow: 'PATCH, DELETE' });
}
