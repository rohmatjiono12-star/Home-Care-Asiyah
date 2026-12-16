import { json, getSession } from "../_lib/auth.js";
const id = () => crypto.randomUUID();

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Database belum dikonfigurasi." }, 503);
  const actor = await getSession(request, env);
  if (!actor) return json({ error: "Sesi tidak valid. Silakan masuk kembali." }, 401);

  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
      const result = q
        ? await env.DB.prepare("SELECT id, medical_record_no, full_name, birth_date, sex, phone, address, created_at FROM patients WHERE full_name LIKE ? OR medical_record_no LIKE ? ORDER BY full_name LIMIT 100")
            .bind(`%${q}%`, `%${q}%`).all()
        : await env.DB.prepare("SELECT id, medical_record_no, full_name, birth_date, sex, phone, address, created_at FROM patients ORDER BY created_at DESC LIMIT 100").all();
      return json({ success: true, data: result.results || [] });
    }
    if (request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
      const mrn = String(body.medical_record_no || "").trim().slice(0, 40);
      const name = String(body.full_name || "").trim().slice(0, 120);
      if (!mrn || !name) return json({ error: "Nomor rekam medis dan nama pasien wajib diisi." }, 400);
      const patientId = id();
      await env.DB.prepare("INSERT INTO patients (id, medical_record_no, full_name, birth_date, sex, phone, address) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(patientId, mrn, name, body.birth_date || null,
          ["L","P"].includes(body.sex) ? body.sex : null,
          String(body.phone || "").slice(0, 30), String(body.address || "").slice(0, 500)).run();
      await env.DB.prepare("INSERT INTO audit_log (id, actor, action, entity_type, entity_id) VALUES (?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(), actor.username, "create", "patient", patientId).run();
      return json({ success: true, id: patientId, message: "Data pasien tersimpan." }, 201);
    }
    return json({ error: "Metode tidak didukung." }, 405, { Allow: "GET, POST" });
  } catch (error) {
    if (String(error?.message || "").includes("UNIQUE")) return json({ success: false, error: "Nomor rekam medis sudah digunakan." }, 409);
    return json({ error: "Terjadi kesalahan saat memproses data." }, 500);
  }
}
