# Home Care Asiyah

Starter website untuk migrasi dari Google Apps Script ke arsitektur web modern.

## Deploy ke Cloudflare Pages (Git integration)
- Repository: `rohmatjiono12-star/Home-Care-Asiyah`
- Production branch: `main`
- Framework preset: **None**
- Build command: **kosongkan** (jangan isi `npx wrangler deploy`)
- Build output directory: **.` (satu titik, bukan `/`, bukan `dist`)
- Root directory: **/` (default)

Repository ini menyertakan `wrangler.toml` dengan `pages_build_output_dir = "."` untuk proyek Pages.

Jika proyek Cloudflare yang dibuat adalah **Worker**, bukan **Pages**, deployment ini tidak akan cocok. Buat/ pilih proyek Pages melalui **Workers & Pages → Create application → Pages → Connect to Git**. Jangan gunakan perintah Worker `npx wrangler deploy` untuk proyek Pages.

## Pemeriksaan setelah deploy
- Halaman utama: alamat Pages yang diberikan Cloudflare.
- Health endpoint: tambahkan `/api/health` pada alamat Pages.
- Jika deployment gagal, buka deployment terbaru → **View details / Build log** dan periksa baris error pertama.

## Status migrasi — belum siap untuk pelayanan pasien
Repositori ini masih kerangka deployment awal, bukan hasil migrasi penuh. Aplikasi lama memiliki pemanggilan `google.script.run` yang harus diganti satu per satu dengan API baru. Fitur pasien, rekam medis, laboratorium, persediaan, kasir, laporan, autentikasi, hak akses, sinkronisasi, dan pencetakan belum terimplementasi penuh.

## Database dan keamanan
Database D1 belum dikonfigurasi. Jangan memasukkan data pasien nyata. Endpoint pasien yang tersedia masih staging dan memakai token bersama; token tidak boleh ditaruh di JavaScript browser. Sebelum penggunaan klinis diperlukan autentikasi per pengguna, otorisasi peran, validasi server, audit, backup terenkripsi, dan peninjauan privasi/keamanan.

Petunjuk D1: lihat [CLOUDFLARE-SETUP.md](./CLOUDFLARE-SETUP.md).
