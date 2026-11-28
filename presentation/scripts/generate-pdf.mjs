import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const SS_DIR = path.resolve('presentation/assets/screenshots');
const LOGO_PATH = path.resolve('presentation/assets/logos/dokumenai_logo.png');
const OUT_PDF = path.resolve('presentation/output/Techno_Computer_Business_Presentation.pdf');

function imgDataUri(filePath) {
  if (!fs.existsSync(filePath)) return '';
  const b64 = fs.readFileSync(filePath).toString('base64');
  return `data:image/png;base64,${b64}`;
}

const ss = (name) => imgDataUri(path.join(SS_DIR, name));
const logo = imgDataUri(LOGO_PATH);

function slideShell(num, kicker, title, bodyHtml, dark = false) {
  return `
  <section class="slide ${dark ? 'dark' : 'light'}">
    <div class="top-bar"></div>
    <div class="header">
      <div class="kicker">${kicker}</div>
      <div class="title">${title}</div>
    </div>
    <div class="content">${bodyHtml}</div>
    <div class="footer">
      <span>DokumenAI Enterprise &nbsp;|&nbsp; Business Presentation &amp; Product Demonstration</span>
      <span><strong>${num} / 22</strong></span>
    </div>
  </section>`;
}

const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<style>
  @page { size: 13.333in 7.5in; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'DejaVu Sans', system-ui, -apple-system, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .slide { width: 13.333in; height: 7.5in; position: relative; overflow: hidden; page-break-after: always; display: flex; flex-direction: column; }
  .light { background: #FAFAFF; color: #0F172A; }
  .dark { background: #0F172A; color: #FFFFFF; }
  .top-bar { height: 6px; background: #4F46E5; width: 100%; flex-shrink: 0; }
  .header { padding: 20px 56px 10px 56px; flex-shrink: 0; }
  .kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #4F46E5; margin-bottom: 4px; }
  .dark .kicker { color: #A5B4FC; }
  .title { font-size: 28px; font-weight: 800; color: #0F172A; }
  .dark .title { color: #FFFFFF; }
  .content { flex: 1; padding: 12px 56px 20px 56px; display: flex; flex-direction: column; justify-content: flex-start; }
  .footer { height: 34px; padding: 0 56px; display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #64748B; flex-shrink: 0; }
  .dark .footer { color: #94A3B8; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 22px; height: 100%; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; height: 100%; }
  .card { background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 12px; padding: 20px; position: relative; }
  .dark .card { background: #1E293B; border-color: #475569; color: #E2E8F0; }
  .card h3 { font-size: 16px; font-weight: 700; margin-bottom: 10px; color: #0F172A; }
  .dark .card h3 { color: #FFFFFF; }
  .card p, .card li { font-size: 13px; line-height: 1.5; color: #475569; }
  .dark .card p, .dark .card li { color: #CBD5E1; }
  ul { padding-left: 18px; }
  li { margin-bottom: 8px; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; margin-bottom: 10px; }
  .b-indigo { background: #EEF2FF; color: #4F46E5; }
  .b-emerald { background: #ECFDF5; color: #059669; }
  .b-amber { background: #FFFBEB; color: #D97706; }
  .b-rose { background: #FFF1F2; color: #E11D48; }
  .b-solid { background: #4F46E5; color: #FFFFFF; }
  .ss-frame { background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 8px; padding: 4px; }
  .ss-frame img { width: 100%; height: auto; display: block; border-radius: 4px; }
  .row-item { background: #FFFFFF; border: 1px solid #CBD5E1; border-radius: 10px; padding: 14px 20px; margin-bottom: 12px; display: flex; align-items: center; gap: 18px; }
</style>
</head>
<body>

<!-- Slide 1: Cover -->
<section class="slide dark" style="justify-content:center; padding: 60px 80px; border-left: 18px solid #4F46E5;">
  <div style="display:flex; align-items:center; gap:16px; margin-bottom:32px;">
    ${logo ? `<img src="${logo}" style="width:68px; height:68px; border-radius:12px;" />` : ''}
    <div>
      <div style="font-size:18px; font-weight:800; color:#A5B4FC; letter-spacing:0.06em;">DOKUMENAI ENTERPRISE</div>
      <div style="font-size:13px; color:#94A3B8;">PT Nusantara Teknologi Cipta Tbk</div>
    </div>
  </div>
  <h1 style="font-size:44px; line-height:1.15; font-weight:800; margin-bottom:20px; max-width:900px;">Intelligent Document Processing<br/>&amp; Rekonsiliasi Pajak Enterprise</h1>
  <p style="font-size:16px; line-height:1.6; color:#CBD5E1; max-width:820px; margin-bottom:32px;">Otomasi ekstraksi e-Faktur DJP, Invoice Komersial, Purchase Order, dan Bukti Potong PPh dengan verifikasi Human-in-the-Loop, Audit Trail Forensik, dan Ekspor ERP.</p>
  <div><span class="badge b-solid" style="font-size:12px; padding:8px 18px;">Business Presentation &amp; Live Demo</span></div>
  <div style="position:absolute; bottom:32px; left:80px; font-size:11px; color:#94A3B8;">Project: prohject_technocomputer &nbsp;•&nbsp; Next.js 15 + Bun 1.4 &nbsp;•&nbsp; 2026</div>
</section>

${slideShell(2, 'Executive Summary', 'Ringkasan Eksekutif DokumenAI Enterprise', `
  <div class="grid-2" style="grid-template-rows: 1fr 1fr;">
    <div class="card" style="border-left:6px solid #4F46E5;"><h3>Apa yang Dibangun?</h3><p>Platform B2B SaaS Intelligent Document Processing (IDP) untuk mengekstrak, memvalidasi, dan menyalurkan data dokumen finansial &amp; pajak Indonesia ke sistem ERP.</p></div>
    <div class="card" style="border-left:6px solid #059669;"><h3>Tujuan Pembangunan</h3><p>Mengeliminasi entri data manual berulang, mencegah kesalahan aritmatika DPP/PPN, serta menyediakan jejak audit forensik yang siap diperiksa auditor.</p></div>
    <div class="card" style="border-left:6px solid #D97706;"><h3>Target Pengguna</h3><p>Finance &amp; Tax Supervisor, Document Verification Specialist, CISO / Super Admin, dan External Compliance Auditor pada perusahaan multi-cabang.</p></div>
    <div class="card" style="border-left:6px solid #312E81;"><h3>Nilai Bisnis Utama</h3><p>Standardisasi alur kerja Human-in-the-Loop (HITL), penguncian dokumen final, isolasi multi-entitas, dan kesiapan ekspor SAP, Oracle, serta DJP e-Faktur.</p></div>
  </div>`)}

${slideShell(3, 'Business Background', 'Mengapa Pengelolaan Dokumen Finansial Perlu Transformasi?', `
  <div class="grid-2">
    <div class="card"><h3>Realitas Operasional Departemen Keuangan</h3><ul>
      <li>Departemen Accounts Payable (AP) &amp; Pajak menerima ratusan hingga ribuan dokumen setiap bulan dari berbagai pemasok.</li>
      <li>Dokumen hadir dalam format tidak terstruktur: PDF digital, hasil pindaian buram, hingga kuitansi fisik.</li>
      <li>Regulasi perpajakan Indonesia menuntut akurasi tinggi pada NPWP, 16-digit NSFP, DPP, dan tarif PPN adaptif (11% / 12%).</li>
      <li>ERP korporat (SAP, Oracle, Dynamics) membutuhkan data terstruktur yang bersih sebelum jurnal hutang usaha dapat diposting.</li>
    </ul></div>
    <div class="card" style="background:#EEF2FF; border-color:#4F46E5;"><h3 style="color:#312E81;">Kesenjangan Alat Konvensional</h3><ul style="color:#0F172A;">
      <li>PDF Reader &amp; Cloud Storage biasa hanya menyimpan arsip pasif tanpa memahami isi transaksi.</li>
      <li>OCR berbasis template kaku mudah gagal ketika tata letak faktur vendor sedikit bergeser.</li>
      <li>Spreadsheet manual (Excel) tidak memiliki kontrol akses granular maupun rekam jejak perubahan nilai.</li>
      <li>Dibutuhkan mesin kognitif IDP dengan pengawasan Human-in-the-Loop agar kecepatan AI tetap terjaga akurasinya oleh akuntan.</li>
    </ul></div>
  </div>`)}

${slideShell(4, 'Business Problems', '5 Permasalahan Kritis dalam Proses Manual', `
  <div class="grid-3" style="margin-bottom:18px;">
    <div class="card"><span class="badge b-rose">01</span><h3>Entri Data Manual Lambat</h3><p>Staf AP mengetik ulang nomor faktur, DPP, PPN, dan puluhan baris item satu per satu ke sistem.</p></div>
    <div class="card"><span class="badge b-rose">02</span><h3>Variasi Format Vendor</h3><p>Setiap pemasok memiliki tata letak faktur dan posisi kolom berbeda sehingga template kaku sering gagal.</p></div>
    <div class="card"><span class="badge b-rose">03</span><h3>Selisih Aritmatika &amp; Pajak</h3><p>Salah ketik NPWP, NSFP, atau selisih pembulatan PPN memicu koreksi fiskal dan gagal rekonsiliasi.</p></div>
  </div>
  <div class="grid-2" style="height:auto;">
    <div class="card"><span class="badge b-rose">04</span><h3>Jejak Audit Lemah</h3><p>Koreksi nominal di spreadsheet terpisah tidak mencatat siapa pengubahnya, kapan, dan nilai sebelumnya.</p></div>
    <div class="card"><span class="badge b-rose">05</span><h3>Fragmentasi Aplikasi</h3><p>Data harus disalin bolak-balik antara email vendor, portal DJP e-Faktur, dan sistem ERP korporat.</p></div>
  </div>`)}

${slideShell(5, 'Business Impact', 'Dampak Operasional Sebelum Implementasi Sistem', `
  <div class="grid-4">
    <div class="card" style="border-top:6px solid #D97706;"><h3>Operasional &amp; Siklus</h3><ul><li>Siklus persetujuan faktur tertunda.</li><li>Potensi dokumen terselip antar cabang.</li><li>Sulit melacak status dokumen yang direview.</li></ul></div>
    <div class="card" style="border-top:6px solid #E11D48;"><h3>Produktivitas Tim</h3><ul><li>Waktu tersita untuk input repetitif.</li><li>Lembur meningkat saat month-end closing.</li><li>Tim memeriksa semua dokumen secara manual.</li></ul></div>
    <div class="card" style="border-top:6px solid #4F46E5;"><h3>Kualitas &amp; Kepatuhan</h3><ul><li>Risiko salah input NPWP, NSFP, &amp; PPN.</li><li>Temuan audit karena tanpa histori revisi.</li><li>Risiko duplikasi pembayaran faktur.</li></ul></div>
    <div class="card" style="border-top:6px solid #059669;"><h3>Pengalaman Pengguna</h3><ul><li>Kelelahan visual verifikator saat baca scan buram.</li><li>Keluhan vendor akibat pembayaran tertunda.</li><li>Koordinasi cabang lambat via email.</li></ul></div>
  </div>`)}

${slideShell(6, 'Strategic Rationale', 'Mengapa DokumenAI Enterprise Perlu Dibangun?', `
  <div class="grid-2">
    <div class="card"><h3>Relevansi Solusi Terhadap Kebutuhan Bisnis</h3><ul>
      <li>Dirancang spesifik untuk struktur dokumen fiskal Indonesia (e-Faktur NSFP 16-digit, NPWP, PPN 11%/12%, PPh 23/26).</li>
      <li>Menggabungkan kecepatan ekstraksi terstruktur dengan kepastian Human-in-the-Loop (HITL).</li>
      <li>Menyediakan pemisahan lingkungan Sandbox Demo (/demo/*) dan Enterprise Console (/dashboard/*).</li>
      <li>Menerapkan penguncian dokumen Approved/Rejected untuk menjaga integritas pembukuan.</li>
    </ul></div>
    <div style="display:flex; flex-direction:column; gap:18px;">
      <div class="card" style="background:#4F46E5; border:none; flex:1;"><h3 style="color:#FFF;">Prinsip Desain Utama</h3><p style="color:#E0E7FF;">“Zero AI-Slop UI” — Antarmuka enterprise yang tenang, padat informasi, dengan sorotan koordinat visual (bounding box) untuk mempercepat keputusan verifikator.</p></div>
      <div class="card" style="flex:1;"><h3>Kesiapan Integrasi Ekosistem</h3><p>Mendukung pemetaan skema ekspor standar ke SAP S/4HANA, Oracle Financials, Microsoft Dynamics, dan CSV SPT Pajak DJP serta konfigurasi Webhook REST API.</p></div>
    </div>
  </div>`)}

${slideShell(7, 'Business Objectives', 'Tujuan Utama Pembangunan Aplikasi', `
  <div class="row-item" style="border-left:6px solid #4F46E5;"><div><h3 style="font-size:15px;">1. Otomasi Ekstraksi &amp; Batch Ingestion</h3><p style="font-size:12.5px; color:#475569;">Mempercepat proses penerimaan dokumen finansial dari unggahan massal menjadi data key-value pairs terstruktur lengkap dengan confidence score.</p></div></div>
  <div class="row-item" style="border-left:6px solid #059669;"><div><h3 style="font-size:15px;">2. Akurasi &amp; Kepatuhan Fiskal</h3><p style="font-size:12.5px; color:#475569;">Menjamin validasi aritmatika DPP + PPN (11%/12%) dan format NPWP/NSFP melalui antrean verifikasi Human-in-the-Loop sebelum posting.</p></div></div>
  <div class="row-item" style="border-left:6px solid #D97706;"><div><h3 style="font-size:15px;">3. Tata Kelola &amp; Audit Forensik</h3><p style="font-size:12.5px; color:#475569;">Mencatat seluruh aktivitas pengguna secara append-only (aktor, peran, IP, timestamp ISO, dan nilai sebelum-sesudah) serta isolasi RBAC.</p></div></div>
  <div class="row-item" style="border-left:6px solid #312E81;"><div><h3 style="font-size:15px;">4. Interoperabilitas Sistem ERP</h3><p style="font-size:12.5px; color:#475569;">Menyediakan ekspor terpetakan (CSV, JSON, Excel) dan manajemen konektor Webhook/API agar data siap dikirim ke SAP, Oracle, dan DJP.</p></div></div>`)}

${slideShell(8, 'Target Users & Personas', 'Peran Pengguna & Stakeholder dalam Sistem', `
  <div class="grid-2" style="grid-template-rows: 1fr 1fr;">
    <div class="card"><span class="badge b-indigo">Approval &amp; Tax</span><h3>Dewi Lestari, S.E., Ak., CA — Finance &amp; Tax Supervisor</h3><ul><li>Mengawasi validitas faktur vendor &amp; kepatuhan PPN/PPh.</li><li>Memberikan persetujuan akhir &amp; ekspor rekonsiliasi SAP/Oracle.</li></ul></div>
    <div class="card"><span class="badge b-indigo">Full Control</span><h3>Budi Santoso, S.Kom., M.T. — Super Admin / CISO</h3><ul><li>Mengelola keamanan data, matriks 16 izin RBAC, &amp; isolasi entitas.</li><li>Mengatur parameter threshold AI, tarif PPN, dan Webhook/API.</li></ul></div>
    <div class="card"><span class="badge b-emerald">HITL Operator</span><h3>Rizky Pratama — Document Verification Specialist</h3><ul><li>Mengunggah batch dokumen masuk dan memantau antrean ekstraksi.</li><li>Memeriksa field berisiko di Workspace HITL dengan sorotan bounding box.</li></ul></div>
    <div class="card"><span class="badge b-amber">Read &amp; Audit</span><h3>Siti Rahmawati, S.Ak., CISA — Compliance Auditor</h3><ul><li>Menguji kepatuhan pembukuan dan menelusuri histori koreksi transaksi.</li><li>Mengekspor log audit forensik (CSV/Excel) untuk pemeriksaan.</li></ul></div>
  </div>`)}

${slideShell(9, 'Proposed Solution', 'Pemetaan Solusi: Problem → Feature → Business Outcome', `
  <div style="display:grid; grid-template-columns:1fr 40px 1fr 40px 1fr; gap:10px; align-items:center; margin-bottom:10px;">
    <div class="badge b-rose" style="text-align:center; margin:0;">BUSINESS PROBLEM</div><div></div>
    <div class="badge b-indigo" style="text-align:center; margin:0;">APPLICATION FEATURE</div><div></div>
    <div class="badge b-emerald" style="text-align:center; margin:0;">BUSINESS OUTCOME</div>
  </div>
  ${[
    ['Entri manual berulang &amp; lambat', 'Batch Upload &amp; Ingestion Queue', 'Dokumen masuk terproses terstruktur ke antrean verifikasi.'],
    ['Kesalahan baca &amp; selisih PPN', 'HITL Verification + Bounding Box', 'Verifikator fokus pada field warning dengan validasi cepat.'],
    ['Dokumen hilang / sulit dicari', 'Unified Document Repository', 'Arsip terpusat dengan filter multi-dimensi &amp; kunci final.'],
    ['Revisi nilai tidak terlacak', 'Forensic Audit Trail (Append-Only)', 'Setiap aksi tercatat permanen dengan aktor, IP, &amp; diff nilai.'],
    ['Format antar-ERP berbeda', 'ERP Export &amp; Webhook Connectors', 'Data approved siap diunduh dalam format SAP, Oracle, &amp; DJP.'],
  ].map(([p, f, o]) => `
  <div style="display:grid; grid-template-columns:1fr 40px 1fr 40px 1fr; gap:10px; align-items:center; margin-bottom:10px;">
    <div class="card" style="padding:12px 16px;"><p style="font-size:12px;">${p}</p></div>
    <div style="text-align:center; font-size:20px; font-weight:800; color:#4F46E5;">→</div>
    <div class="card" style="padding:12px 16px; background:#EEF2FF; border-color:#4F46E5;"><p style="font-size:12px; font-weight:700; color:#312E81;">${f}</p></div>
    <div style="text-align:center; font-size:20px; font-weight:800; color:#059669;">→</div>
    <div class="card" style="padding:12px 16px; background:#ECFDF5; border-color:#059669;"><p style="font-size:12px; color:#0F172A;">${o}</p></div>
  </div>`).join('')}`)}

${slideShell(10, 'Process Comparison', 'Perbandingan Alur Bisnis: Sebelum vs. Sesudah', `
  <div class="grid-2">
    <div class="card" style="border-color:#E11D48;"><span class="badge b-rose">SEBELUM (Business Inference)</span><ul>
      <li>Faktur diterima tersebar via email cabang atau berkas fisik.</li>
      <li>Staf AP membaca visual dan mengetik ulang seluruh angka ke Excel / ERP.</li>
      <li>Pengecekan NPWP, NSFP, dan perhitungan PPN dilakukan manual tanpa sistem peringatan.</li>
      <li>Perubahan nominal dilakukan tanpa log histori siapa pengubahnya.</li>
      <li>Rekonsiliasi akhir bulan memakan waktu lama dan rawan selisih.</li>
    </ul></div>
    <div class="card" style="border-color:#059669;"><span class="badge b-emerald">SESUDAH (DokumenAI Enterprise)</span><ul>
      <li>Dokumen diunggah terpusat via Batch Upload dengan profil tipe dokumen.</li>
      <li>Sistem mengekstrak field kunci dan menandai skor keyakinan otomatis.</li>
      <li>Verifikator memeriksa field berisiko di Workspace HITL dengan sorotan bounding box.</li>
      <li>Dokumen Approved/Rejected terkunci permanen &amp; tercatat di Audit Trail Forensik.</li>
      <li>Data terverifikasi langsung siap diekspor ke format SAP, Oracle, atau DJP.</li>
    </ul></div>
  </div>`)}

${slideShell(11, 'Application Overview', 'Gambaran Umum Konsol Operasional DokumenAI', `
  <div style="display:grid; grid-template-columns:1.9fr 1fr; gap:22px; align-items:start;">
    <div>
      <div class="ss-frame"><img src="${ss('03_dashboard_overview.png')}" /></div>
      <p style="font-size:11.5px; color:#475569; margin-top:10px;">Tangkapan layar asli dari /demo/dashboard (1920×1080) menampilkan metrik total dokumen, antrean HITL, rata-rata skor keyakinan AI, serta isolasi scope perusahaan &amp; departemen.</p>
    </div>
    <div class="card"><h3>8 Modul Terintegrasi</h3><ul style="font-size:11.5px;">
      <li>Ringkasan Utama: KPI &amp; 4 grafik analitik.</li>
      <li>Unggah Batch: Ingestion massal &amp; draf.</li>
      <li>Antrean Verifikasi: Split-view HITL + bounding box.</li>
      <li>Repositori Dokumen: Arsip &amp; kunci metadata.</li>
      <li>Ekspor &amp; Integrasi: SAP, Oracle, DJP &amp; API.</li>
      <li>Audit Trail Forensik: Log append-only.</li>
      <li>Tim &amp; Hak Akses: Matriks RBAC 16 izin.</li>
      <li>Pengaturan Workspace: Threshold AI, PPN, Webhook.</li>
    </ul></div>
  </div>`)}

${slideShell(12, 'Application Workflow', 'Alur Kerja End-to-End di dalam Aplikasi', `
  <div class="grid-3" style="gap:20px;">
    <div class="card"><span class="badge b-indigo">1. Login &amp; Scope</span><p>Pilih persona demo atau akun enterprise; sistem terapkan isolasi perusahaan &amp; departemen.</p></div>
    <div class="card"><span class="badge b-indigo">2. Batch Upload</span><p>Unggah file PDF/gambar atau proses draf batch; hitung DPP &amp; PPN otomatis.</p></div>
    <div class="card" style="border-color:#4F46E5;"><span class="badge b-solid">3. AI Profiling</span><p>Ekstraksi key-value pairs, line items, koordinat bounding box, &amp; confidence score.</p></div>
    <div class="card" style="border-color:#4F46E5;"><span class="badge b-solid">4. HITL Review</span><p>Periksa dokumen di split-screen workspace; koreksi field warning &amp; isi catatan.</p></div>
    <div class="card"><span class="badge b-indigo">5. Finalisasi</span><p>Approve atau Reject dokumen; status terkunci permanen &amp; dicatat ke Audit Trail.</p></div>
    <div class="card"><span class="badge b-indigo">6. ERP Export</span><p>Agregasi dokumen Approved ke skema SAP, Oracle, DJP e-Faktur, atau Webhook.</p></div>
  </div>`)}

${slideShell(13, 'Feature Showcase 1', 'Batch Upload & Deterministic Ingestion Pipeline', `
  <div style="display:grid; grid-template-columns:1fr 1.6fr; gap:22px; align-items:start;">
    <div class="card"><h3>Unggah Massal &amp; Profiling Cepat</h3><ul>
      <li><strong>Masalah:</strong> Input faktur satu per satu memperlambat operasional harian tim AP.</li>
      <li><strong>Solusi:</strong> Drag-and-drop file PDF/gambar beserta pengelolaan antrean draf batch.</li>
      <li><strong>Cara Kerja:</strong> Pilih jenis dokumen, isi vendor &amp; nominal DPP, sistem otomatis menghitung PPN 11% dan membuat DocumentRecord.</li>
      <li><strong>Manfaat:</strong> Mempercepat intake dokumen dan mencatat event ke Audit Trail.</li>
    </ul><span class="badge b-indigo">▶ Video: 02_batch_upload_workflow.mp4</span></div>
    <div>
      <div class="ss-frame"><img src="${ss('04_batch_upload.png')}" /></div>
      <p style="font-size:11.5px; color:#475569; margin-top:10px;">Tampilan asli halaman /demo/dashboard/upload menampilkan daftar draf batch, filter status, serta aksi proses batch ke antrean verifikasi.</p>
    </div>
  </div>`)}

${slideShell(14, 'Feature Showcase 2', 'Human-in-the-Loop (HITL) Verification Workspace', `
  <div style="display:grid; grid-template-columns:1.6fr 1fr; gap:22px; align-items:start;">
    <div>
      <div class="ss-frame"><img src="${ss('05_hitl_verification.png')}" /></div>
      <p style="font-size:11.5px; color:#475569; margin-top:10px;">Tampilan asli /demo/dashboard/verification: antrean kiri, pratinjau dokumen + sorotan bounding box tengah, dan editor field terstruktur kanan.</p>
    </div>
    <div class="card"><h3>Verifikasi Presisi Dua Arah</h3><ul>
      <li><strong>Masalah:</strong> Dokumen buram atau selisih pembulatan PPN berisiko lolos ke buku besar.</li>
      <li><strong>Solusi:</strong> Antarmuka 3-kolom menyandingkan dokumen asli dengan formulir koreksi nilai.</li>
      <li><strong>Cara Kerja:</strong> Klik field memicu sorotan bounding box; reviewer dapat Edit, beri catatan, lalu Approve/Reject.</li>
      <li><strong>Manfaat:</strong> Akurasi terjaga dan dokumen final terkunci otomatis.</li>
    </ul><span class="badge b-emerald">▶ Video: 03_hitl_verification_workflow.mp4</span></div>
  </div>`)}

${slideShell(15, 'Feature Showcase 3', 'Unified Document Repository & ERP Export', `
  <div class="grid-2" style="height:auto;">
    <div>
      <div class="ss-frame"><img src="${ss('06_document_repository.png')}" /></div>
      <div class="card" style="margin-top:14px;"><h3>Repositori Dokumen Terpadu (/documents)</h3><ul><li>Pencarian global, filter status, tipe, skor AI, &amp; rentang tanggal.</li><li>Dokumen Approved dilarang dihapus atau diedit metadatanya.</li></ul></div>
    </div>
    <div>
      <div class="ss-frame"><img src="${ss('07_export_integrations.png')}" /></div>
      <div class="card" style="margin-top:14px;"><h3>Ekspor Terpetakan &amp; Konektor ERP (/export)</h3><ul><li>Hanya dokumen Approved yang masuk agregasi ekspor ke SAP, Oracle, &amp; DJP.</li><li>Manajemen endpoint API (Bearer, API Key, Basic Auth).</li></ul></div>
    </div>
  </div>`)}

${slideShell(16, 'Feature Showcase 4', 'Forensic Audit Trail & Role-Based Access Control (RBAC)', `
  <div class="grid-2" style="height:auto;">
    <div>
      <div class="ss-frame"><img src="${ss('08_forensic_audit_trail.png')}" /></div>
      <div class="card" style="margin-top:14px;"><h3>Audit Trail Forensik (/audit)</h3><ul><li>Append-only logging: aktor, peran, aksi, IP, &amp; nilai sebelum-sesudah.</li><li>Ekspor laporan audit langsung ke format CSV dan Excel (.xls).</li></ul></div>
    </div>
    <div>
      <div class="ss-frame"><img src="${ss('09_rbac_team_access.png')}" /></div>
      <div class="card" style="margin-top:14px;"><h3>Tim &amp; Hak Akses Granular (/users)</h3><ul><li>Matriks 16 permission dalam 5 kategori akses.</li><li>Isolasi akses multi-perusahaan (HQ &amp; Cabang) serta multi-departemen.</li></ul></div>
    </div>
  </div>`)}

${slideShell(17, 'Value Proposition', 'Nilai Tambah Bisnis: Terbukti vs. Potensi', `
  <div class="grid-3" style="gap:18px;">
    <div class="card"><span class="badge b-emerald">TERBUKTI (Fungsional)</span><h3>Efisiensi Operasional</h3><p>Batch upload &amp; antrean HITL mempercepat alur penyaluran dokumen hingga siap ekspor.</p></div>
    <div class="card"><span class="badge b-emerald">TERBUKTI (Fungsional)</span><h3>Pengelolaan Informasi</h3><p>Repositori terpusat dengan filter multi-dimensi &amp; penguncian metadata dokumen final.</p></div>
    <div class="card"><span class="badge b-emerald">TERBUKTI (Fungsional)</span><h3>Tata Kelola &amp; Kepatuhan</h3><p>Audit trail append-only, RBAC 16 izin, &amp; isolasi scope perusahaan/departemen.</p></div>
    <div class="card"><span class="badge b-emerald">TERBUKTI (Fungsional)</span><h3>Pengalaman Pengguna</h3><p>Split-view workspace dengan bounding box mengurangi beban visual verifikator.</p></div>
    <div class="card"><span class="badge b-amber">POTENSI BISNIS</span><h3>Produktivitas &amp; Closing</h3><p>Berpotensi memangkas waktu input berulang dan mempercepat siklus month-end closing.</p></div>
    <div class="card"><span class="badge b-amber">POTENSI BISNIS</span><h3>Skalabilitas Enterprise</h3><p>Siap dikembangkan menuju multi-tenant cloud, SSO korporat, &amp; konektor SAP RFC langsung.</p></div>
  </div>`)}

${slideShell(18, 'Enterprise Readiness', 'Keamanan, Keandalan & Skalabilitas Sistem', `
  <div style="display:grid; grid-template-columns:1fr 1.1fr; gap:22px; align-items:start;">
    <div class="card"><h3>Fondasi Tata Kelola &amp; Konfigurasi</h3><ul>
      <li><strong>Segregation of Duties (RBAC):</strong> Pemisahan tegas antara operator, supervisor, admin, dan auditor.</li>
      <li><strong>Immutability Rules:</strong> Dokumen Approved/Rejected terkunci dari edit; Approved dilarang dihapus.</li>
      <li><strong>Multi-Entity Scope Isolation:</strong> Pembatasan visibilitas data per perusahaan &amp; departemen.</li>
      <li><strong>Konfigurasi Adaptif:</strong> Ambang batas auto-approval (50–100%), tarif PPN (11%/12%), &amp; validasi Webhook.</li>
      <li><strong>Transparansi Simulasi:</strong> Berjalan dengan simulasi deterministik &amp; localStorage.</li>
    </ul></div>
    <div>
      <div class="ss-frame"><img src="${ss('10_workspace_settings.png')}" /></div>
      <p style="font-size:11.5px; color:#475569; margin-top:10px;">Tampilan asli /demo/dashboard/settings: pengaturan identitas PKP, NPWP perusahaan, ambang batas auto-approval AI, tarif PPN default, dan konfigurasi Webhook.</p>
    </div>
  </div>`)}

${slideShell(19, 'Live Product Demonstration', 'Demonstrasi Menyeluruh Alur Bisnis DokumenAI', `
  <div style="display:grid; grid-template-columns:1.8fr 1fr; gap:22px; align-items:start;">
    <div>
      <div class="ss-frame" style="background:#1E293B; border-color:#475569; position:relative;">
        <img src="${ss('03_dashboard_overview.png')}" style="opacity:0.88;" />
        <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center;">
          <div style="width:74px; height:74px; border-radius:50%; background:rgba(79,70,229,0.92); color:#FFF; display:flex; align-items:center; justify-content:center; font-size:28px; box-shadow:0 8px 24px rgba(0,0,0,0.4);">▶</div>
        </div>
      </div>
      <div style="margin-top:12px;"><span class="badge b-solid" style="font-size:11.5px; padding:6px 14px;">File Video Utama: Techno_Computer_Full_Demo.mp4 (1920×1080 MP4)</span></div>
    </div>
    <div class="card"><h3>Alur Video Demonstrasi</h3><ul>
      <li>01. Portal Demo &amp; Dashboard KPI</li>
      <li>02. Batch Upload &amp; Repositori</li>
      <li>03. HITL Verification Workspace</li>
      <li>04. Ekspor ERP, Audit &amp; RBAC</li>
    </ul><p style="margin-top:14px; font-size:11.5px; color:#94A3B8;">Seluruh video direkam langsung dari aplikasi berjalan menggunakan Playwright automation (tersedia di folder output &amp; assets/videos).</p></div>
  </div>`, true)}

${slideShell(20, 'Future Roadmap', 'Peluang Pengembangan DokumenAI Enterprise', `
  ${[
    ['Saat Ini (v2.4)', 'Tersedia', 'b-emerald', 'Frontend lengkap 8 modul, simulasi OCR deterministik, HITL workspace, audit trail, &amp; ekspor format ERP.'],
    ['Fase 1 (AI Engine)', 'Direncanakan', 'b-indigo', 'Integrasi model AI Neural nyata (Google Cloud Document AI / LayoutLMv3) untuk ekstraksi multimodal live.'],
    ['Fase 2 (Data &amp; Storage)', 'Direncanakan', 'b-indigo', 'Migrasi persistensi ke PostgreSQL + Prisma ORM multi-tenant &amp; penyimpanan berkas terenkripsi AWS S3 / R2.'],
    ['Fase 3 (Enterprise Auth)', 'Direncanakan', 'b-indigo', 'Implementasi Single Sign-On (SSO) korporat menggunakan OAuth2 dan SAML 2.0 (Azure AD, Google, Okta).'],
    ['Fase 4 (Direct ERP)', 'Direncanakan', 'b-indigo', 'Konektor langsung SAP RFC / BAPI dan webhook real-time untuk auto-posting jurnal tanpa unduhan manual.'],
  ].map(([ph, st, cls, desc]) => `
  <div class="row-item">
    <span class="badge ${cls}" style="min-width:175px; text-align:center; margin:0;">${ph}</span>
    <span class="badge" style="background:#F1F5F9; color:#475569; min-width:110px; text-align:center; margin:0;">${st}</span>
    <p style="font-size:12.5px; color:#0F172A;">${desc}</p>
  </div>`).join('')}`)}

${slideShell(21, 'Conclusion', 'Kesimpulan Utama Presentasi Bisnis', `
  ${[
    ['Permasalahan Bisnis', 'Entri data faktur manual lambat, rawan kesalahan aritmatika DPP/PPN, dan lemah jejak audit.'],
    ['Solusi Aplikasi', 'Platform IDP terpadu dengan Batch Upload, HITL Verification Workspace, &amp; Forensic Audit Trail.'],
    ['Tujuan Pembangunan', 'Mempercepat pemrosesan dokumen finansial Indonesia sekaligus menjamin kepatuhan &amp; akurasi.'],
    ['Nilai Bisnis Utama', 'Standarisasi alur kerja, penguncian dokumen final, RBAC granular, dan ekspor siap-impor ERP.'],
    ['Potensi Pengembangan', 'Siap ditingkatkan dengan AI Neural live, PostgreSQL multi-tenant, SSO, dan konektor SAP langsung.'],
  ].map(([t, d]) => `
  <div class="row-item">
    <div style="min-width:240px; font-size:14px; font-weight:700; color:#4F46E5;">${t}</div>
    <p style="font-size:13px; color:#0F172A;">${d}</p>
  </div>`).join('')}`)}

<!-- Slide 22: Closing -->
<section class="slide dark" style="justify-content:center; align-items:center; text-align:center; padding: 60px 80px; border-top: 10px solid #4F46E5;">
  ${logo ? `<img src="${logo}" style="width:80px; height:80px; border-radius:14px; margin-bottom:24px;" />` : ''}
  <h1 style="font-size:40px; font-weight:800; margin-bottom:16px;">Terima Kasih &amp; Sesi Tanya Jawab</h1>
  <p style="font-size:15px; color:#CBD5E1; max-width:760px; line-height:1.6; margin-bottom:30px;">DokumenAI Enterprise — Otomasi Cerdas Dokumen Finansial &amp; Perpajakan Indonesia dengan Rekonsiliasi Human-in-the-Loop</p>
  <span class="badge b-solid" style="font-size:13px; padding:8px 22px;">PT Nusantara Teknologi Cipta Tbk &nbsp;•&nbsp; Q&amp;A</span>
  <div style="position:absolute; bottom:32px; font-size:11px; color:#94A3B8;">enterprise@dokumenai.id &nbsp;|&nbsp; prohject_technocomputer</div>
</section>

</body>
</html>`;

async function main() {
  const tmpHtml = '/tmp/dokumenai_slides.html';
  fs.writeFileSync(tmpHtml, html);
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const page = await browser.newPage();
  await page.goto(`file://${tmpHtml}`, { waitUntil: 'load' });
  await page.pdf({
    path: OUT_PDF,
    width: '13.333in',
    height: '7.5in',
    printBackground: true,
    margin: { top: '0in', right: '0in', bottom: '0in', left: '0in' },
  });
  await browser.close();
  console.log(`Generated ${OUT_PDF}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

