# Repository Analysis — DokumenAI Enterprise (`prohject_technocomputer`)

## 1. Identitas & Gambaran Umum Repository
- **Nama Project (`package.json`)**: `prohject_technocomputer` (v0.1.0, `private: true`)
- **Nama Aplikasi**: **DokumenAI Enterprise** — Platform *Intelligent Document Processing* (IDP) B2B SaaS
- **Entitas Perusahaan dalam Aplikasi**: PT Nusantara Teknologi Cipta Tbk (`NTC-HQ`, NPWP `01.345.678.9-012.000`, Jakarta Selatan) & cabang PT Nusantara Logistik Semesta (`NLS-SUB`, Surabaya)
- **Domain Bisnis**: Otomasi ekstraksi, rekonsiliasi *Human-in-the-Loop* (HITL), validasi perpajakan Indonesia (e-Faktur PPN 11%/12%, PPh 23/26), dan ekspor ke ERP (*SAP S/4HANA, Oracle Financials, Microsoft Dynamics, Accurate Online, DJP SPT*).

## 2. Tech Stack & Konfigurasi
- **Framework**: Next.js `15.2.9` (App Router) + React `19` + TypeScript `5`
- **Styling**: Tailwind CSS `3.4.17` (`postcss`, `autoprefixer`, `src/app/compiled.css`)
- **Runtime & Package Manager**: `bun@1.4.0` (`vercel.json` menggunakan `bun install` dan `bun run build`)
- **Testing Dependency**: `@playwright/test` `1.47.0` (terdaftar di `devDependencies`; file `playwright.config.ts` tidak ditemukan di root)
- **Image Processing**: `sharp` `^0.35.5`
- **Environment Variables (`.env.example`)**:
  - `NEXT_PUBLIC_APP_NAME="DokumenAI Enterprise"`
  - `NEXT_PUBLIC_DEMO_MODE=true`
  - `NEXT_PUBLIC_DEFAULT_LOCALE="id-ID"`
  - `NEXT_PUBLIC_DEFAULT_CURRENCY="IDR"`
- **Deployment Target**: Vercel (`vercel.json` dengan `framework: "nextjs"`, `cleanUrls: true`)

## 3. Struktur Direktori Utama
- `src/app/` — App Router pages:
  - **Marketing & Public Pages**: `/` (`page.tsx`), `/product`, `/features`, `/solutions`, `/security`, `/pricing`, `/about`, `/leadership`, `/careers`, `/investors`, `/privacy`, `/terms`, `/sla`
  - **Auth Pages**: `/login`, `/register`, `/demo/login`, `/demo/register`
  - **Production Dashboard (`/dashboard/*`) & Demo Sandbox (`/demo/dashboard/*`)**:
    - `/dashboard` — Ringkasan Utama (KPIs, Analytics Charts, Recent Documents)
    - `/dashboard/upload` — Unggah Batch & Antrean Draf Batch
    - `/dashboard/verification` — *Human-in-the-Loop (HITL) Verification Workspace*
    - `/dashboard/documents` — Repositori Dokumen Terpadu
    - `/dashboard/export` — Ekspor Data & Integrasi Konektor ERP
    - `/dashboard/audit` — Audit Trail Forensik
    - `/dashboard/users` — Manajemen Tim & Hak Akses (RBAC)
    - `/dashboard/settings` — Pengaturan Workspace, Aturan AI, & Webhook
- `src/components/` — Komponen UI terstruktur (`layout/`, `shared/`, `ui/`, `auth/`, `dashboard/`)
- `src/context/` — State management global (`ModeContext`, `ScopeContext`, `RouteContext`, `SidebarContext`, `VerificationContext`, `ToastContext`)
- `src/lib/` — Service layer & mock data:
  - `lib/modules/documents/document.service.ts`
  - `lib/modules/batches/batch.service.ts`
  - `lib/modules/integrations/integration.service.ts`
  - `lib/modules/audit/audit.service.ts`
  - `lib/modules/settings/setting.service.ts`
  - `lib/modules/members/member.service.ts`
  - `lib/services/mockAuth.ts`
  - `lib/mocks/` (`documents.ts`, `rbacUsers.ts`, `storage.ts`)
  - `lib/constants/personas.ts`
- `src/types/index.ts` — Definisi tipe TypeScript lengkap (`DocumentRecord`, `ExtractedField`, `LineItem`, `AuditLogEntry`, `RBACMember`, `WorkspaceSettings`, `WebhookConfig`)
- `public/` — Aset visual (`/logo.png`, `/images/features/*.webp`, `/demo-documents/*.png`, favicons)

## 4. Arsitektur Data, Persistensi & Keamanan
- **Database & Backend API**: Tidak ada database server-side (PostgreSQL/MySQL) maupun REST API route handler internal yang aktif (`src/app/api/health/route.ts` tidak ditemukan). Seluruh persistensi berjalan di sisi klien (*browser-side*) menggunakan `localStorage` (dokumen, batch, integrasi, audit log, pengaturan) dan `sessionStorage` (sesi login & scope perusahaan/departemen).
- **Simulasi Deterministik**: Sesuai `README.md` dan flag `isSimulatedAI: true` pada `DocumentRecord`, mesin ekstraksi OCR/AI disimulasikan secara deterministik di frontend untuk menjamin stabilitas demonstrasi tanpa ketergantungan API eksternal.
- **Authentication & Authorization**:
  - `MockAuthService` mengelola sesi akun demo (4 persona: `super_admin`, `finance_supervisor`, `document_reviewer`, `auditor`) dan akun enterprise simulasi.
  - `ScopeContext` menerapkan isolasi multi-entitas (*Company Scope*: `comp-01` NTC-HQ, `comp-02` NLS-SUB) dan multi-departemen (`dept-01` s.d. `dept-10`) berdasarkan tier role (`developer`, `admin`, `supervisor`).
  - `AuditService` mencatat seluruh aktivitas (*upload, update metadata, approve, reject, delete, batch, settings, integration*) secara *append-only*.

## 5. Identitas Visual Perusahaan
- **Warna Utama (Primary)**: Indigo `#4F46E5` (hover `#4338CA`, tint `#EEF2FF`)
- **Background & Surface**: `#FAFAFF` (app background), `#FFFFFF` (cards/surfaces), `#F8FAFC` (secondary surface)
- **Tipografi & Teks**: `#0F172A` (slate-900 heading), `#475569` (slate-600 body), `#64748B` (slate-500 muted)
- **Aksen Semantik**: Emerald `#059669` / `#16A34A` (Approved/Valid), Amber `#F59E0B` (Warning/Needs Review), Rose (Rejected/Error)
- **Logo**: `/logo.png` + komponen `BrandLogo` (`DokumenAI` dengan badge `Enterprise` dan subtitle `Document Intelligence`)

