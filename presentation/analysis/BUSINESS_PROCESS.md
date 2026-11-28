# Business Process — DokumenAI Enterprise

## 1. Alur Proses Bisnis End-to-End (As Implemented)

Alur proses bisnis di dalam aplikasi **DokumenAI Enterprise** mengikuti siklus hidup dokumen finansial dari tahap penerimaan hingga siap posting ke ERP:

```mermaid
flowchart LR
    A["1. Akses Portal & Role Selection<br/>(/login atau /demo/login)"] --> B["2. Batch Upload & Ingestion<br/>(/dashboard/upload)"]
    B --> C["3. Deterministic OCR & Profiling<br/>(Extract Fields + Confidence Score)"]
    C --> D["4. Antrean Verifikasi HITL<br/>(/dashboard/verification)"]
    D --> E{"5. Keputusan Reviewer / Supervisor"}
    E -- "Koreksi & Approve" --> F["Status: Approved<br/>(Terkunci dari Edit/Hapus)"]
    E -- "Tolak + Catatan" --> G["Status: Rejected<br/>(Terkunci dari Edit)"]
    F --> H["6. Repositori & Ekspor ERP<br/>(/dashboard/documents & /export)"]
    F --> I["7. Forensic Audit Trail<br/>(/dashboard/audit — Append-Only)"]
    G --> I
```

## 2. Rincian Proses Bisnis per Tahap

### Tahap 1: Autentikasi & Penentuan Scope (`MockAuthService` & `ScopeContext`)
- Pengguna masuk melalui `/demo/login` (memilih salah satu dari 4 persona: CISO, Finance Supervisor, Document Specialist, atau Compliance Auditor) atau `/login`.
- Sistem menerapkan isolasi akses berdasarkan `roleTier` (`developer`, `admin`, `supervisor`) untuk membatasi akses data perusahaan (`comp-01` NTC-HQ atau `comp-02` NLS-SUB) dan departemen.

### Tahap 2: Batch Upload & Ekstraksi (`BatchService` & `DocumentService`)
- Operator mengunggah berkas PDF/gambar atau memproses draf batch (`INITIAL_BATCH_ITEMS`).
- Sistem membuat `DocumentRecord` dengan perhitungan otomatis DPP + PPN (default 11%), menyusun `ExtractedField` lengkap dengan koordinat `boundingBox`, dan menetapkan status awal `needs_review`.
- Event `UPLOAD_DOCUMENT` / `BATCH_INGESTION_COMPLETED` otomatis dicatat ke `AuditService`.

### Tahap 3: Verifikasi Human-in-the-Loop (`VerificationContext`)
- Spesialis verifikasi membuka antrean pada `/dashboard/verification`.
- Antarmuka menampilkan daftar antrean (kiri), pratinjau dokumen dengan sorotan *bounding box* (tengah), dan formulir field hasil ekstraksi (kanan).
- Reviewer dapat masuk ke *Edit Mode* untuk mengoreksi nominal DPP/PPN atau metadata, menambahkan catatan reviewer, lalu menekan **Approve** atau **Reject**.
- **Aturan Kepatuhan**: Setelah berstatus `approved` atau `rejected`, dokumen terkunci secara permanen dari pengeditan lebih lanjut (`DocumentService.updateStatus` & `updateMetadata`).

### Tahap 4: Pengelolaan Arsip & Ekspor ERP (`/documents` & `/export`)
- Seluruh dokumen tersimpan di Repositori Dokumen dengan filter status, tipe, skor akurasi, dan rentang tanggal. Dokumen berstatus `approved` tidak dapat dihapus (`DocumentService.deleteDocument`).
- Pada halaman Ekspor & Integrasi, hanya dokumen berstatus `approved` yang diagregasi untuk diekspor ke format target (`SAP S/4HANA`, `Oracle Financials`, `DJP e-Faktur`, atau `Generic`), serta tersedia manajemen konfigurasi endpoint API/Webhook (`IntegrationService`).

### Tahap 5: Tata Kelola, Audit & Konfigurasi (`/audit`, `/users`, `/settings`)
- Auditor memantau seluruh aktivitas sistem melalui halaman Audit Trail Forensik yang bersifat *append-only* dan dapat diekspor ke CSV/Excel.
- CISO / Super Admin mengelola anggota dan matriks 16 izin pada halaman Tim & Hak Akses, serta mengatur parameter workspace (ambang batas auto-approval 50–100%, tarif PPN adaptif 11%/12%, dan Webhook) pada halaman Pengaturan Workspace.

## 3. Perbandingan Proses Bisnis: Sebelum vs. Sesudah (Business Inference)
- **Sebelum Aplikasi (*Business Inference* berdasarkan `README.md`)**: Faktur diterima via email/fisik -> Staf AP mengetik ulang manual ke Excel/ERP -> Rentan salah ketik NPWP/PPN -> Revisi tidak tercatat -> Rekonsiliasi dan *month-end closing* lambat.
- **Sesudah Menggunakan DokumenAI Enterprise**: Unggah batch terpusat -> Ekstraksi terstruktur otomatis -> Verifikator fokus hanya pada field berisiko dengan bantuan *bounding box* -> Dokumen final terkunci & tercatat di audit trail -> Ekspor siap-impor ke ERP.

