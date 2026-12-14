# Home Care Asiyah

Starter website untuk migrasi dari Google Apps Script ke arsitektur web modern.

## Hosting gratis yang direncanakan
- **Frontend:** Cloudflare Pages, subdomain `*.pages.dev`.
- **Backend awal:** Cloudflare Pages Functions.
- **Database/auth:** belum dikonfigurasi. Pilihan yang disiapkan adalah Supabase Free atau layanan PostgreSQL terkelola setelah evaluasi kebutuhan dan privasi.

## Deploy ke Cloudflare Pages
1. Masuk ke Cloudflare Dashboard.
2. Buka **Workers & Pages → Create → Pages → Connect to Git**.
3. Hubungkan GitHub dan pilih `rohmatjiono12-star/Home-Care-Asiyah`.
4. Production branch: `main`.
5. Framework preset: **None**.
6. Build command: kosongkan.
7. Build output directory: `/` (root).
8. Simpan dan deploy. Cloudflare akan memberikan subdomain `pages.dev` yang tersedia.

## Status migrasi — belum siap untuk pelayanan pasien
Repositori ini adalah kerangka deployment awal, bukan hasil migrasi penuh. Aplikasi lama memiliki pemanggilan `google.script.run` yang harus diganti satu per satu dengan API baru. Fitur pasien, rekam medis, laboratorium, persediaan, kasir, laporan, autentikasi, hak akses, sinkronisasi, dan pencetakan belum terimplementasi di starter ini.

## Persyaratan sebelum produksi
- Implementasikan autentikasi dan otorisasi berbasis peran.
- Rancang tabel relasional dan transaksi stok/kasir yang konsisten.
- Validasi input di server, audit log, backup, dan kebijakan retensi.
- HTTPS wajib; jangan menaruh service-role key atau kredensial database di frontend.
- Uji cetak A4/nota dan PDF pada Android serta desktop.
- Lakukan penilaian keamanan dan privasi sebelum memasukkan data kesehatan nyata.

Endpoint pemeriksaan: `/api/health`.
