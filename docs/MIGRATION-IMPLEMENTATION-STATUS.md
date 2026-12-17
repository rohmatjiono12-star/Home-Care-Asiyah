# Migrasi backend Home Care Asiyah — status implementasi

## UI asli dan identitas visual
- `index.html` kini kembali memakai file HTML sumber asli, termasuk logo WebP base64 `.hc-logo`, stylesheet, navigasi, formulir, dan tampilan modul.
- Sebuah compatibility bridge mengganti transportasi `google.script.run` dengan panggilan `fetch()` ke API Cloudflare pada origin yang sama.
- Bridge bukan bukti bahwa seluruh fitur sudah lulus uji. Semua alur harus diuji dengan data sintetis setelah backend tersedia.

## Endpoint yang sudah ditambahkan

| Kebutuhan | Endpoint | Status kode |
|---|---|---|
| Login dan sesi | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | Scaffold tersedia |
| Pembuatan admin awal | `POST /api/auth/bootstrap` | Scaffold tersedia; butuh secret sementara |
| Ubah password | `POST /api/auth/change-password` | Kode tersedia |
| Daftar dan kelola akun | `GET/POST /api/users`, `PATCH/DELETE /api/users/:id` | Kode tersedia; admin only |
| Data pasien | `GET/POST /api/patients`, `PATCH /api/patients/:id`, `GET /api/patients/next-number` | Kode tersedia |
| Sinkronisasi | `GET /api/sync` | Kode tersedia |
| Obat dan alkes | `GET/POST /api/inventory`, `GET /api/inventory?barcode=...`, `PATCH /api/inventory/:id/stock` | Kode tersedia |
| Pemeriksaan/tindakan terpadu | `POST /api/medical-records/combined` | Kode tersedia; stok, hasil lab, dan transaksi disimpan dalam satu batch D1 |
| Riwayat lab | `GET /api/lab?patientId=...` | Kode tersedia |
| Keuangan | `GET/POST /api/finance/transactions`, `POST /api/finance/transactions/batch` | Kode tersedia |

## Perhatian kompatibilitas
1. Fungsi `getSpreadsheetFreshData` di bridge hanya memeriksa health API. Ia bukan lagi objek SpreadsheetApp dan tidak boleh dipakai untuk manipulasi sheet di browser.
2. API lab saat ini menyimpan hasil pemeriksaan dari alur pemeriksaan terpadu. Pengelolaan katalog tes, cetak laporan, surat rujukan/sakit, dan rekap lanjutan masih memerlukan audit UI serta uji alur.
3. Penjualan memakai stok dan transaksi keuangan; alur penjualan harus diuji agar tidak terjadi pengurangan stok ganda ketika transaksi dicatat.
4. Penomoran RM yang ditampilkan endpoint adalah usulan nomor berikutnya. Constraint unik database tetap menjadi perlindungan akhir jika dua petugas mendaftar bersamaan.
5. Beberapa peran selain admin belum memiliki kebijakan granular. Jangan anggap aplikasi layak produksi hanya karena login berhasil.

## Langkah deployment Cloudflare (belum dijalankan)
Diperlukan akses ke akun Cloudflare pemilik Pages dan D1. Tidak ada deployment atau database migration yang dilakukan dari perubahan kode ini.

1. Buat/konfirmasi Pages project dengan nama `home-care-asiyah`, sambungkan repository dan branch migrasi, build command kosong, output directory `.`.
2. Pastikan D1 database `home_care` dengan ID di `wrangler.toml` memang ada di akun Cloudflare yang benar. Bila berbeda, perbarui binding dan ID.
3. Jalankan `wrangler d1 migrations apply home_care --remote`. Repositori memakai migration berurutan `0001_initial.sql`, `0002_authentication.sql`, dan `0003_legacy_clinical_inventory_finance.sql`. File `0003_api_compatibility.sql` dipertahankan sebagai marker kosong agar tidak mengulang `ALTER TABLE` yang sama.
4. Atur binding D1 bernama `DB` pada Pages project.
5. Atur secret `BOOTSTRAP_ADMIN_SECRET` sementara. Panggil endpoint bootstrap melalui HTTPS untuk membuat admin pertama; jangan simpan secret di repo atau HTML. Setelah admin dibuat, hapus secret tersebut.
6. Uji seluruh fitur dengan data dummy. Atur role dan hak akses sebelum data pasien sungguhan dimasukkan.
7. Setelah backend lolos uji, ubah URL awal Android ke URL Pages yang baru, kemudian build APK. APK lama masih membuka Apps Script dan bukan APK migrasi.

## Gerbang sebelum data pasien produksi
- Autentikasi per petugas dan otorisasi per role diuji untuk setiap endpoint.
- Audit log, backup/restore, retensi data, perlindungan data pribadi, serta prosedur pemulihan insiden disiapkan.
- Verifikasi perhitungan stok, tagihan, hasil pemeriksaan, laporan dan pencetakan.
- Uji Android/WebView pada perangkat nyata dengan data sintetis.
