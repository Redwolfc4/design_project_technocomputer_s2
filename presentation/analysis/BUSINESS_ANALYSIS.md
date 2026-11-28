# Business Analysis — DokumenAI Enterprise

## 1. Business Background
Berdasarkan dokumentasi resmi (`README.md`) dan implementasi sistem, **DokumenAI Enterprise** dibangun untuk menjawab tantangan departemen keuangan (*Accounts Payable* / AP) dan divisi perpajakan di perusahaan Indonesia yang memproses volume tinggi dokumen komersial dan fiskal (e-Faktur Pajak DJP, Invoice Komersial, Purchase Order, Bukti Potong PPh 23/26, Surat Jalan, Kuitansi, dan Kontrak).

Proses konvensional masih bergantung pada pembacaan visual dan pengetikan ulang secara manual dari lembar PDF atau hasil pindaian ke sistem ERP/akuntansi (seperti SAP, Oracle, Microsoft Dynamics, atau Accurate).

## 2. Business Pain Points (Permasalahan Bisnis)
1. **Entri Data Manual Lambat**: Staf AP mengetik ulang nomor faktur, NSFP, NPWP, DPP, PPN, dan baris item barang secara manual, memperlambat siklus persetujuan dan berisiko kehilangan diskon pembayaran cepat.
2. **Variasi Format Dokumen Vendor**: Setiap pemasok memiliki tata letak faktur yang berbeda, sehingga ekstraksi berbasis template kaku sering gagal.
3. **Kesalahan Aritmatika & Kepatuhan Pajak**: Salah ketik NPWP, NSFP, atau selisih pembulatan PPN (11%/12%) menimbulkan risiko koreksi fiskal, sanksi pajak, dan hambatan rekonsiliasi.
4. **Lemahnya Jejak Audit (*Audit Trail*)**: Perubahan nominal yang dilakukan di spreadsheet terpisah tidak mencatat aktor, waktu, maupun nilai sebelum/sesudah perubahan.
5. **Fragmentasi Sistem**: Data harus disalin bolak-balik antara portal DJP e-Faktur, email vendor, dan ERP korporat, meningkatkan risiko duplikasi pembayaran (*duplicate invoice payment*).

## 3. Problem Statement
Perusahaan multi-cabang membutuhkan platform terpadu yang mampu mengubah dokumen finansial dan pajak tidak terstruktur menjadi data terstruktur siap-posting ke ERP, dengan mekanisme validasi aturan bisnis otomatis, pengawasan manusia (*Human-in-the-Loop*) pada dokumen berisiko, serta jejak audit forensik yang dapat dipertanggungjawabkan.

## 4. Business Objectives
1. Mempercepat siklus pemrosesan dokumen AP dan perpajakan dari hitungan hari menjadi hitungan menit melalui otomatisasi ekstraksi dan batch ingestion.
2. Menjamin akurasi data akuntansi dan kepatuhan regulasi pajak Indonesia (PPN 11%/12% adaptif, validasi format NSFP/NPWP) melalui verifikasi *Human-in-the-Loop* (HITL).
3. Menyediakan transparansi tata kelola dan kepatuhan audit melalui *append-only forensic audit trail* serta kontrol akses berbasis peran (RBAC) dan isolasi entitas/departemen.
4. Mempermudah integrasi ke ekosistem ERP dan pelaporan pajak melalui ekspor terpetakan (CSV, JSON, Excel) dan konfigurasi Webhook/REST API.

## 5. Proposed Solution
**DokumenAI Enterprise** menyatukan 7 kapabilitas inti dalam satu konsol web:
1. **Batch Upload & Deterministic Extraction Pipeline**: Mengunggah berkas secara massal dan mengekstrak *key-value pairs* beserta *confidence score*.
2. **Human-in-the-Loop (HITL) Verification Workspace**: Antarmuka *split-screen* yang menyandingkan pratinjau dokumen dengan sorotan *bounding box* dan formulir koreksi nilai.
3. **Operational Dashboard & Analytics**: Pemantauan KPI real-time (total dokumen, antrean verifikasi, tingkat keyakinan rata-rata, total nilai transaksi disetujui, efisiensi operasional).
4. **Unified Document Repository**: Arsip terpusat dengan filter multi-dimensi, pencarian global, dan penguncian metadata pada dokumen final (`approved`/`rejected`).
5. **ERP & Tax Export + Connector Management**: Ekspor data disetujui ke skema SAP, Oracle, DJP e-Faktur, dan pengelolaan endpoint konektor API.
6. **Forensic Audit Trail**: Pencatatan permanen setiap aksi beserta aktor, peran, stempel waktu ISO, alamat IP, dan *diff* nilai sebelum-sesudah.
7. **RBAC & Multi-Entity Scope Governance**: Manajemen pengguna/izin granular dan isolasi data lintas perusahaan & departemen.

## 6. Target Users & Personas
Berdasarkan `src/lib/constants/personas.ts` dan `README.md`:
1. **Finance & Tax Operations Supervisor** (*Dewi Lestari, S.E., Ak., CA*): Mengawasi validitas faktur, kepatuhan PPN/PPh, persetujuan (*approve/reject*), dan ekspor rekonsiliasi ERP.
2. **Chief Information & Security Officer / Super Admin** (*Budi Santoso, S.Kom., M.T.*): Mengelola keamanan data, matriks hak akses (RBAC), konfigurasi sistem, dan endpoint webhook/API.
3. **Senior Document Verification Specialist** (*Rizky Pratama*): Menjalankan unggah batch, memeriksa dokumen di HITL workspace, dan mengoreksi bidang dengan *confidence score* rendah.
4. **External Compliance & Tax Auditor** (*Siti Rahmawati, S.Ak., CISA*): Mengaudit kepatuhan pembukuan, menelusuri riwayat perubahan, dan mengekspor log forensik.

## 7. Value Proposition
- **Confirmed in Repository**:
  - Antarmuka *Human-in-the-Loop* dengan sinkronisasi *bounding box* dua arah untuk validasi cepat.
  - Aturan bisnis integritas finansial: dokumen `approved`/`rejected` terkunci dari modifikasi metadata dan dokumen `approved` tidak dapat dihapus sembarangan.
  - Pemisahan lingkungan **Demo Sandbox** (`/demo/*`) dan **Enterprise Console** (`/dashboard/*`) untuk evaluasi aman.
  - Dukungan tarif PPN adaptif (11% / 12%) dan format faktur pajak Indonesia.
- **Business Inference**:
  - Potensi pengurangan beban kerja entri data manual tim AP dan percepatan *month-end closing*. *(Catatan: Angka target di `README.md` seperti pengurangan waktu input hingga 80%, akurasi >98.5%, atau STP >70% adalah target desain/ekspektasi bisnis, bukan hasil pengukuran produksi empiris).*

## 8. Expected Business Benefits & Future Opportunities
- **Manfaat Operasional Saat Ini (Terimplementasi secara Fungsional di Frontend)**: Standardisasi alur verifikasi, visibilitas antrean, jejak audit terstruktur, dan kesiapan format ekspor ERP.
- **Peluang Pengembangan Mendatang** (sesuai `README.md` Section 12):
  1. Integrasi model AI Neural nyata (Google Cloud Document AI / LayoutLMv3) menggantikan simulasi deterministik.
  2. Migrasi persistensi dari `localStorage` ke database relasional (PostgreSQL + Prisma ORM) dengan isolasi multi-tenant server-side.
  3. Penyimpanan objek terenkripsi (AWS S3 / Cloudflare R2) untuk berkas PDF fisik.
  4. Autentikasi korporat SSO OAuth2 & SAML 2.0 (Microsoft Azure AD, Google Workspace, Okta).
  5. Konektor langsung SAP RFC / BAPI untuk *auto-posting* tanpa ekspor manual.

