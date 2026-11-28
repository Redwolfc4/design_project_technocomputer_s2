# Panduan Dokumen Uji — Unggah Batch (`/dashboard/upload` & `/demo/dashboard/upload`)

Paket dokumen uji ini dibuat menyesuaikan validasi aktual pada [src/app/dashboard/upload/page.tsx](../../src/app/dashboard/upload/page.tsx):
- **Format berkas yang diterima:** hanya **PDF (`.pdf`)** dan **PNG (`.png`)** dengan ukuran maksimal **25 MB**.
- **6 profil jenis dokumen:** `tax_invoice`, `commercial_invoice`, `purchase_order`, `withholding_tax`, `contract`, dan `receipt`.
- **Seluruh data bersifat fiktif / simulasi uji QA** untuk keperluan demonstrasi dan pengujian fungsional.

---

## 1. Struktur Folder

- `docs/testing/template/` — **6 Template Kosong** (masing-masing tersedia dalam format `.pdf` dan `.png`) + `Template_Metadata_Unggah_Batch.csv`.
- `docs/testing/siap-upload/` — **6 Dokumen Terisi Siap Upload** (masing-masing tersedia dalam format `.pdf` dan `.png`, total 12 berkas) + `Data_Siap_Upload_Unggah_Batch.csv`.
- `docs/testing/skenario-negatif/` — `contoh_format_tidak_didukung.txt` untuk menguji penolakan format non-PDF/PNG.

---

## 2. Daftar Dokumen Siap Upload (`docs/testing/siap-upload/`)

Gunakan nilai berikut pada modal **Unggah Dokumen** setelah melakukan *drag-and-drop* atau memilih file:

| No | Berkas Uji (`.pdf` / `.png`) | Profil / Jenis Dokumen | Nomor Seri / Referensi | Nama Vendor Rekanan | Nominal DPP (IDR) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `01_eFaktur_PT_Telkom_Prima_Nusantara.pdf` & `.png` | **Faktur Pajak (e-Faktur DJP)** (`tax_invoice`) | `010.004-26.77120401` | PT Telkom Prima Nusantara | `45000000` (Rp 45.000.000) |
| 2 | `02_Invoice_PT_Graha_Logistik_Indonesia.pdf` & `.png` | **Invoice Komersial AP** (`commercial_invoice`) | `INV-GLI-2026-0418` | PT Graha Logistik Indonesia | `28500000` (Rp 28.500.000) |
| 3 | `03_PO_PT_Mitra_Solusi_Digital_Nusantara.pdf` & `.png` | **Surat Pesanan (PO)** (`purchase_order`) | `PO-2026-04-9105` | PT Mitra Solusi Digital Nusantara | `62000000` (Rp 62.000.000) |
| 4 | `04_Bupot_PPh23_PT_Energi_Surya_Bersama.pdf` & `.png` | **Bukti Potong PPh 23/26** (`withholding_tax`) | `BP23-2026-04-0089` | PT Energi Surya Bersama | `18000000` (Rp 18.000.000) |
| 5 | `05_Kontrak_PT_Kharisma_Hardware_Solusindo.pdf` & `.png` | **Perjanjian Kontrak** (`contract`) | `KTR-NTC-2026-019` | PT Kharisma Hardware Solusindo | `125000000` (Rp 125.000.000) |
| 6 | `06_Kuitansi_CV_Sinar_Mandiri_Stationery.pdf` & `.png` | **Kuitansi / Nota Transaksi** (`receipt`) | `KWT-SMS-2026-0332` | CV Sinar Mandiri Stationery | `4200000` (Rp 4.200.000) |

> **Catatan:** Pada modul simulasi saat ini, ketika berkas diproses ke antrean verifikasi, aplikasi otomatis menghitung `PPN = Math.round(DPP * 0.11)` (11%). Untuk `Bukti Potong PPh 23`, tetap masukkan `18000000` pada kolom Nominal DPP agar sesuai dengan dasar pemotongan di dokumen uji.

---

## 3. Daftar Template Dokumen (`docs/testing/template/`)

| No | Berkas Template (`.pdf` / `.png`) | Profil / Jenis Dokumen | Kegunaan |
| :--- | :--- | :--- | :--- |
| 1 | `Template_01_Faktur_Pajak_eFaktur.pdf` & `.png` | Faktur Pajak (e-Faktur DJP) (`tax_invoice`) | Berkas template kosong berplaceholder |
| 2 | `Template_02_Invoice_Komersial_AP.pdf` & `.png` | Invoice Komersial AP (`commercial_invoice`) | Berkas template kosong berplaceholder |
| 3 | `Template_03_Purchase_Order_PO.pdf` & `.png` | Surat Pesanan (PO) (`purchase_order`) | Berkas template kosong berplaceholder |
| 4 | `Template_04_Bukti_Potong_PPh23.pdf` & `.png` | Bukti Potong PPh 23/26 (`withholding_tax`) | Berkas template kosong berplaceholder |
| 5 | `Template_05_Kontrak_Perjanjian.pdf` & `.png` | Perjanjian Kontrak (`contract`) | Berkas template kosong berplaceholder |
| 6 | `Template_06_Kuitansi_Nota_Transaksi.pdf` & `.png` | Kuitansi / Nota Transaksi (`receipt`) | Berkas template kosong berplaceholder |

---

## 4. Skenario Pengujian Cepat

1. **Uji Simpan sebagai Draft & Siap Proses:**
   - Buka `/demo/dashboard/upload` lalu klik **+ Unggah Dokumen**.
   - Tarik salah satu file dari `docs/testing/siap-upload/` (misalnya `01_eFaktur_PT_Telkom_Prima_Nusantara.pdf`), salin parameter dari tabel di atas, lalu klik **Simpan ke Antrean** -> pilih **Draft** atau **Siap Proses**.
2. **Uji Ekstraksi AI & Alur Verifikasi HITL:**
   - Dari modal yang sama (atau lewat menu aksi `⋮` -> **Ekstrak AI Sekarang** di tabel antrean), klik **Mulai Ekstraksi AI & Buka Verifikasi** untuk memindahkan berkas ke `/demo/dashboard/verification`.
3. **Uji Validasi Negatif (Format Ditolak):**
   - Tarik `docs/testing/skenario-negatif/contoh_format_tidak_didukung.txt` ke area dropzone dan pastikan muncul notifikasi error *"Format Berkas Tidak Sesuai"*.
