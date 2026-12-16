import { json, hashPassword, hashSecret, constantTimeEqual } from "../../_lib/auth.js";

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return json({ error: "Metode tidak didukung." }, 405, { Allow: "POST" });
  if (!env.DB) return json({ error: "Database belum dikonfigurasi." }, 503);
  if (!env.BOOTSTRAP_ADMIN_SECRET) return json({ error: "Bootstrap admin belum diaktifkan. Atur secret BOOTSTRAP_ADMIN_SECRET sementara di Cloudflare." }, 503);

  const supplied = request.headers.get("X-Bootstrap-Secret") || "";
  const expectedHash = await hashSecret(env.BOOTSTRAP_ADMIN_SECRET);
  const suppliedHash = await hashSecret(supplied);
  if (!constantTimeEqual(expectedHash, suppliedHash)) return json({ error: "Tidak memiliki akses." }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
  const username = String(body.username || "").trim().slice(0, 80);
  const password = String(body.password || "");
  if (!/^[a-zA-Z0-9._-]{3,80}$/.test(username)) return json({ error: "Nama pengguna harus 3–80 karakter: huruf, angka, titik, garis bawah, atau tanda hubung." }, 400);
  if (password.length < 12 || password.length > 256) return json({ error: "Kata sandi admin minimal 12 karakter." }, 400);

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(password);
  try {
    const result = await env.DB.prepare(
      "INSERT INTO app_users (id,username,password_hash,role) SELECT ?,?,?,'admin' WHERE NOT EXISTS (SELECT 1 FROM app_users)"
    ).bind(id, username, passwordHash).run();
    if (!result.meta?.changes) return json({ error: "Bootstrap ditutup karena akun sudah tersedia." }, 409);
  } catch {
    return json({ error: "Akun admin tidak dapat dibuat. Periksa apakah bootstrap sudah pernah dijalankan." }, 409);
  }
  return json({ created: true, message: "Admin awal berhasil dibuat. Hapus secret BOOTSTRAP_ADMIN_SECRET dari Cloudflare setelah proses ini." }, 201);
}
