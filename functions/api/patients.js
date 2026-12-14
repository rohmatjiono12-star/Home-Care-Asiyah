const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});
const id = () => crypto.randomUUID();

export async function onRequest({ request, env }) {
  // Staging-only shared secret gate. Replace with per-user authentication,
  // role-based authorization and session management before production.
  const configured = env.APP_API_TOKEN;
  if (!configured) return json({ error: "API belum dikonfigurasi. Tambahkan APP_API_TOKEN sebagai secret." }, 503);
  if (request.headers.get("Authorization") !== `Bearer ${configured}`) {
    return json({ error: "Tidak memiliki akses." }, 401);
  }
  if (!env.DB) return json({ error: "Binding D1 bernama DB belum dikonfigurasi." }, 503);

  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
      const result = q
        ? await env.DB.prepare("SELECT id, medical_record_no, full_name, birth_date, sex, phone, address, created_at FROM patients WHERE full_name LIKE ? OR medical_record_no LIKE ? ORDER BY full_name LIMIT 100")
            .bind(`%${q}%`, `%${q}%`).all()
        : await env.DB.prepare("SELECT id, medical_record_no, full_name, birth_date, sex, phone, address, created_at FROM patients ORDER BY created_at DESC LIMIT 100").all();
      return json({ data: result.results || [] });
    }
    if (request.method === "POST") {
      const body = await request.json();
      const mrn = String(body.medical_record_no || "").trim().slice(0, 40);
      const name = String(body.full_name || "").trim().slice(0, 120);
      if (!mrn || !name) return json({ error: "Nomor rekam medis dan nama pasien wajib diisi." }, 400);
      const patientId = id();
      await env.DB.prepare("INSERT INTO patients (id, medical_record_no, full_name, birth_date, sex, phone, address) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(patientId, mrn, name, body.birth_date || null,
          ["L","P"].includes(body.sex) ? body.sex : null,
          String(body.phone || "").slice(0, 30), String(body.address || "").slice(0, 500)).run();
      return json({ id: patientId, message: "Data pasien tersimpan." }, 201);
    }
    return json({ error: "Metode tidak didukung." }, 405);
  } catch (error) {
    if (String(error?.message || "").includes("UNIQUE")) return json({ error: "Nomor rekam medis sudah digunakan." }, 409);
    return json({ error: "Terjadi kesalahan saat memproses data." }, 500);
  }
}
