import { json, getSession, hashPassword } from '../../_lib/auth.js';
const isAdmin = user => String(user?.role || '').toLowerCase() === 'admin';

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: 'Database belum dikonfigurasi.' }, 503);
  const actor = await getSession(request, env);
  if (!actor) return json({ error: 'Sesi tidak valid. Silakan masuk kembali.' }, 401);
  if (!isAdmin(actor)) return json({ error: 'Hanya Admin yang dapat mengelola akun.' }, 403);

  if (request.method === 'GET') {
    const result = await env.DB.prepare(
      'SELECT id, username, role, is_active, last_login_at, created_at FROM app_users ORDER BY username'
    ).all();
    return json({ success: true, data: result.results || [] });
  }
  if (request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Format permintaan tidak valid.' }, 400); }
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const role = String(body.role || '').trim();
    if (!/^[a-zA-Z0-9._-]{3,80}$/.test(username)) return json({ error: 'Nama pengguna harus 3–80 karakter dan hanya memakai huruf, angka, titik, garis bawah, atau tanda hubung.' }, 400);
    if (password.length < 12 || password.length > 256) return json({ error: 'Kata sandi akun minimal 12 karakter.' }, 400);
    if (!role || role.length > 40) return json({ error: 'Peran pengguna wajib diisi.' }, 400);
    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    try {
      await env.DB.prepare('INSERT INTO app_users (id, username, password_hash, role) VALUES (?, ?, ?, ?)')
        .bind(id, username, passwordHash, role).run();
      await env.DB.prepare('INSERT INTO audit_log (id, actor, action, entity_type, entity_id) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), actor.username, 'create', 'user', id).run();
      return json({ success: true, message: 'User baru berhasil ditambahkan.', data: { id, username, role } }, 201);
    } catch (error) {
      if (String(error?.message || '').includes('UNIQUE')) return json({ success: false, message: 'Username sudah digunakan.' }, 409);
      return json({ error: 'Akun tidak dapat dibuat.' }, 500);
    }
  }
  return json({ error: 'Metode tidak didukung.' }, 405, { Allow: 'GET, POST' });
}
