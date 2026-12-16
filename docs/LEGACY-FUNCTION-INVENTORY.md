# Home Care Asiyah — Inventaris Fungsi Sumber untuk Migrasi

Dokumen ini dibuat dengan mencocokkan file sumber HTML asli `Index_Home_Care_Asiyah_SCANNER_EXTERNAL_WEB_APK(1).html` dan backend `Code.gs` yang tersimpan di arsip proyek. File HTML asli memuat logo Home Care Asiyah dalam bentuk gambar base64 di CSS (`.hc-logo`) serta gambar logo JPEG tertanam. Logo tidak boleh diganti dengan ikon generik pada UI hasil migrasi.

## Aturan pelestarian

- Pertahankan nama, logo, warna, susunan navigasi, formulir, label, dan alur kerja yang sudah ada.
- Jangan menghapus fungsi backend meskipun saat ini belum terlihat sebagai menu utama.
- Migrasi berarti mengganti transportasi `google.script.run` dengan API mandiri, bukan membuang fitur atau membuat ulang aplikasi dengan fungsi minimal.
- Pertahankan kontrak respons yang dipakai UI lama (`success`, `message`, `data`) selama tahap transisi, lalu dokumentasikan setiap perubahan.
- Semua uji memakai data sintetis. Jangan mengimpor data pasien produksi sebelum autentikasi, otorisasi per peran, audit, backup, dan perlindungan privasi lolos pemeriksaan.

## Fungsi publik pada backend Apps Script

| Fungsi sumber | Kelompok | Rute API target (rancangan) |
|---|---|---|
| `checkLogin(username,password)` | Autentikasi | `POST /api/auth/login` |
| `getSpreadsheetFreshData()` | Sinkronisasi | `GET /api/sync` |
| `getUsersData()` | Pengguna | `GET /api/users` |
| `addUser(userData)` | Pengguna | `POST /api/users` |
| `updateUser(userId,newUsername,newPassword,newRole)` | Pengguna | `PATCH /api/users/:id` |
| `deleteUser(userId)` | Pengguna | `DELETE /api/users/:id` |
| `changePassword(username,oldPassword,newPassword)` | Autentikasi | `POST /api/auth/change-password` |
| `getNextNoRM()` | Pasien | `GET /api/patients/next-number` |
| `getPatientsData()` | Pasien/rekam medis | `GET /api/patients` |
| `savePatientData(patient)` | Pasien/rekam medis | `POST /api/patients` |
| `editPatientRecord(patient)` | Pasien/rekam medis | `PATCH /api/patients/:id` |
| `saveCombinedExamination(patientId,action,medicines,labData)` | Pemeriksaan/lab/stok/keuangan | `POST /api/medical-records/combined` |
| `updatePatientAction(id,action,medicines)` | Tindakan | `PATCH /api/medical-records/:id/action` |
| `getMedicinesData()` | Obat/alkes | `GET /api/inventory` |
| `getMedicineByBarcode(barcode)` | Scanner/barcode | `GET /api/inventory/barcode/:barcode` |
| `saveMedicineData(medicine)` | Obat/alkes | `POST /api/inventory` |
| `updateMedicineStock(id,name,stock,unit,buyPrice,sellPrice,barcode)` | Stok | `PATCH /api/inventory/:id/stock` |
| `getFinanceData()` | Keuangan | `GET /api/finance/transactions` |
| `saveFinanceTransaction(transaction)` | Keuangan | `POST /api/finance/transactions` |
| `saveFinanceTransactionsBatch(rows)` | Keuangan | `POST /api/finance/transactions/batch` |
| `getUnifiedSyncData()` | Sinkronisasi | `GET /api/sync` |

## Fungsi internal Apps Script yang juga perlu diperhitungkan

`doGet`, `getDbSpreadsheet`, `ensureBarcodeColumn_`, `getDbSpreadsheetNoEnsure_`, `normalizeBarcode_`, `isBarcodeUsed_`, dan `ensureFinanceSheet_`. Fungsi spreadsheet internal tidak dipindahkan satu-per-satu; perilakunya harus digantikan dengan query, constraint, indeks, dan validasi D1 yang setara.

## Perilaku UI yang harus tetap ada

Dari sumber HTML ditemukan alur login, dashboard/sinkronisasi, pendaftaran pasien dan nomor RM otomatis, edit data pasien, rekam medis dan tindakan, pemeriksaan lab, pengurangan stok obat/alkes, penjualan dan cetak struk, transaksi dan laporan keuangan, manajemen pengguna, ubah kata sandi, serta pemindaian barcode. Dokumen ini bukan klaim bahwa semua alur tersebut sudah dimigrasikan.

## Catatan keamanan sumber lama

Backend lama menangani autentikasi dan data pengguna melalui spreadsheet. Jangan menyalin mekanisme penyimpanan atau pengiriman password lama ke sistem baru. Implementasi baru wajib menyimpan hash password yang kuat, memakai cookie sesi HttpOnly/Secure, memeriksa role di server untuk setiap rute, dan tidak pernah mengirim hash atau password ke browser.

## Status migrasi pada repositori

Status saat inventaris ini dibuat: fondasi autentikasi dan API pasien masih berupa scaffold. Rute-rute lain di tabel masih rancangan dan belum boleh dianggap tersedia. APK WebView yang membuka URL Apps Script bukan hasil migrasi backend.
