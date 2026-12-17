import { json, getSession } from "../../../_lib/auth.js";

const isAdmin = user => String(user?.role || "").toLowerCase() === "admin";

export async function onRequest({ request, env, params }) {
  if (request.method !== "PATCH") return json({ error: "Metode tidak didukung." }, 405, { Allow: "PATCH" });
  if (!env.DB) return json({ error: "Database belum dikonfigurasi." }, 503);

  const actor = await getSession(request, env);
  if (!actor) return json({ error: "Sesi tidak valid." }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Format tidak valid." }, 400); }

  const current = await env.DB.prepare(
    "SELECT id,item_name,stock,unit,purchase_price,sale_price,barcode FROM inventory WHERE id=?"
  ).bind(params.id).first();
  if (!current) return json({ success: false, message: "Obat tidak ditemukan." }, 404);

  const name = String(body.name || "").trim().slice(0, 200);
  const unit = String(body.unit || "").slice(0, 30);
  const barcode = String(body.barcode || "").trim() || null;
  const stock = Number(body.stock);
  const buyPrice = Number(body.buyPrice);
  const sellPrice = Number(body.sellPrice);
  if (![stock, buyPrice, sellPrice].every(Number.isFinite) || stock < 0 || buyPrice < 0 || sellPrice < 0) {
    return json({ success: false, message: "Stok dan harga harus berupa angka nol atau lebih." }, 400);
  }
  if (!name) return json({ success: false, message: "Nama obat wajib diisi." }, 400);

  const admin = isAdmin(actor);
  const metadataChanged =
    name !== current.item_name ||
    unit !== current.unit ||
    buyPrice !== Number(current.purchase_price) ||
    sellPrice !== Number(current.sale_price) ||
    barcode !== (current.barcode || null);

  // Staf boleh mengurangi stok melalui transaksi penjualan/pemeriksaan,
  // tetapi hanya Admin yang boleh mengubah identitas, harga, atau menambah stok.
  if (!admin && (metadataChanged || stock > Number(current.stock))) {
    return json({ error: "Perubahan data item dan penambahan stok hanya dapat dilakukan Admin." }, 403);
  }

  try {
    await env.DB.prepare(
      "UPDATE inventory SET item_name=?,stock=?,unit=?,purchase_price=?,sale_price=?,barcode=?,updated_at=datetime('now') WHERE id=?"
    ).bind(name, stock, unit, buyPrice, sellPrice, barcode, params.id).run();
    await env.DB.prepare(
      "INSERT INTO audit_log(id,actor,action,entity_type,entity_id) VALUES(?,?,?,?,?)"
    ).bind(crypto.randomUUID(), actor.username, admin ? "update" : "decrease_stock", "inventory", params.id).run();
    return json({ success: true, message: "Data obat berhasil diperbarui" });
  } catch (error) {
    if (String(error?.message || "").includes("UNIQUE")) {
      return json({ success: false, message: "Barcode sudah digunakan oleh obat lain!" }, 409);
    }
    return json({ error: "Pembaruan inventori gagal." }, 500);
  }
}
