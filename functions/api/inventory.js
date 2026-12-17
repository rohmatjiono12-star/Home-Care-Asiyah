import { json, getSession } from "../_lib/auth.js";

const shape = row => ({
  id: row.id,
  name: row.item_name,
  stock: Number(row.stock) || 0,
  unit: row.unit || "Tablet",
  buyPrice: Number(row.purchase_price) || 0,
  sellPrice: Number(row.sale_price) || 0,
  barcode: row.barcode || ""
});
const isAdmin = user => String(user?.role || "").toLowerCase() === "admin";

export async function onRequest({ request, env }) {
  if (!env.DB) return json({ error: "Database belum dikonfigurasi." }, 503);
  const actor = await getSession(request, env);
  if (!actor) return json({ error: "Sesi tidak valid." }, 401);

  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const barcode = (url.searchParams.get("barcode") || "").trim();
      if (barcode) {
        const row = await env.DB.prepare("SELECT * FROM inventory WHERE barcode=?").bind(barcode).first();
        return row
          ? json({ success: true, data: shape(row) })
          : json({ success: false, message: "Obat dengan barcode tidak ditemukan." }, 404);
      }
      const result = await env.DB.prepare("SELECT * FROM inventory ORDER BY item_name LIMIT 1000").all();
      return json({ success: true, data: (result.results || []).map(shape) });
    }

    if (request.method === "POST") {
      if (!isAdmin(actor)) return json({ error: "Hanya Admin yang dapat menambah item inventori." }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
      const name = String(body.name || "").trim().slice(0, 200);
      const stock = Number(body.stock);
      const buyPrice = Number(body.buyPrice);
      const sellPrice = Number(body.sellPrice);
      if (!name) return json({ success: false, message: "Nama obat wajib diisi." }, 400);
      if (![stock, buyPrice, sellPrice].every(Number.isFinite) || stock < 0 || buyPrice < 0 || sellPrice < 0) {
        return json({ success: false, message: "Stok dan harga harus berupa angka nol atau lebih." }, 400);
      }

      const id = "OB" + Date.now();
      const barcode = String(body.barcode || "").trim() || null;
      await env.DB.prepare(
        "INSERT INTO inventory(id,item_code,item_name,stock,unit,purchase_price,sale_price,barcode) VALUES(?,?,?,?,?,?,?,?)"
      ).bind(id, id, name, stock, String(body.unit || "Tablet").slice(0, 30), buyPrice, sellPrice, barcode).run();
      await env.DB.prepare(
        "INSERT INTO audit_log(id,actor,action,entity_type,entity_id) VALUES(?,?,?,?,?)"
      ).bind(crypto.randomUUID(), actor.username, "create", "inventory", id).run();
      return json({ success: true, message: "Obat baru berhasil ditambahkan", id }, 201);
    }

    return json({ error: "Metode tidak didukung." }, 405, { Allow: "GET, POST" });
  } catch (error) {
    if (String(error?.message || "").includes("UNIQUE")) {
      return json({ success: false, message: "Barcode sudah digunakan." }, 409);
    }
    return json({ error: "Data inventori gagal diproses." }, 500);
  }
}
