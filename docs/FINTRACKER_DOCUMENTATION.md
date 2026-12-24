# Dokumentasi Lengkap Aplikasi FinTracker

Dokumen ini merangkum seluruh rancangan produk, arsitektur teknis, skema database PostgreSQL & Row Level Security (RLS), aturan perhitungan keuangan, sistem desain UI/UX, peta file kode sumber, hasil pengujian, serta panduan deployment GitHub, Vercel, dan kemasan APK Android untuk aplikasi **FinTracker**.

---

## 1. Ringkasan Produk

**FinTracker** adalah aplikasi web pencatatan keuangan multi-workspace berbasis **Next.js App Router**, **TypeScript (strict mode)**, **Tailwind CSS v4**, dan **Supabase (PostgreSQL + Auth + Storage)**.

- **Bahasa Antarmuka:** Indonesia (`/id/...`, default) dan English (`/en/...`) dengan rute ber-prefix locale.
- **Mata Uang Default:** Rupiah (`IDR`) beserta dukungan `USD`, `SGD`, dan `EUR` per workspace, dengan format tanggal Indonesia (`dd MMM yyyy`, `dd/MM/yyyy`, atau `yyyy-MM-dd`).
- **Prioritas Desain & Rekayasa:**
  1. **Pencatatan cepat:** tombol aksi cepat (*Catat Transaksi*) tersedia dari sidebar desktop maupun halaman transaksi (`?new=1`).
  2. **Akurasi matematis:** nominal disimpan sebagai `NUMERIC(18, 2)` di PostgreSQL dan dihitung di TypeScript menggunakan aritmetika integer satuan terkecil (`BigInt` minor units) tanpa galat floating-point.
  3. **Transparansi ledger:** setiap saldo akun, grafik arus kas, progres anggaran, dan laporan diturunkan langsung dari transaksi sumber yang valid (`status = 'posted'`).
  4. **Isolasi multi-workspace & keamanan:** data Pribadi, Bisnis, dan Proyek dipisahkan secara ketat di level database via RLS, trigger integritas lintas workspace, dan verifikasi server.
  5. **Siap desktop, mobile, cetak PDF, dan APK Android (PWA/TWA).**

---

## 2. Tech Stack & Arsitektur Sistem

### 2.1 Teknologi Utama

| Lapisan | Teknologi | Versi / Catatan |
| :--- | :--- | :--- |
| Framework Web | Next.js (App Router + Turbopack) | `16.5.3` + React `19.3.1` |
| Bahasa | TypeScript | `strict: true` |
| Styling & UI | Tailwind CSS v4, Radix UI, Lucide React, Sonner | Custom ledger primitives |
| Grafik | Recharts | BarChart (arus kas) & PieChart (kategori) |
| Validasi & Form | Zod, React Hook Form | Skema bersama klien & server |
| Tanggal | date-fns | Locale `id` & `enUS` |
| Backend & DB | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) | PostgreSQL, Auth, Storage, RLS |
| Pengujian | Vitest | Unit test domain keuangan, validasi, CSV |
| Hosting & Mobile | Vercel + GitHub + PWA / Android TWA (PWABuilder) | Manifest, PNG icons, auth-safe SW |

### 2.2 Diagram Arsitektur

```mermaid
flowchart TD
    U["Browser / Android TWA (Desktop & Mobile)"] --> PX["Next.js Proxy Middleware (Locale Routing & Auth Guard)"]
    PX --> RSC["Next.js App Router (Server Components & Client Islands)"]
    RSC --> ACT["Server Actions & Route Handlers (Zod + Membership Guard)"]
    ACT --> DOM["Domain Engine (money.ts BigInt & finance.ts Pure Rules)"]
    ACT --> SB["Supabase Server Client (@supabase/ssr)"]
    SB --> AUTH["Supabase Auth (Email/Password & PKCE Callback)"]
    SB --> PG["PostgreSQL + Integrity Triggers + RLS + RPC"]
    SB --> ST["Supabase Storage (Private receipts Bucket + Signed URL)"]
    DOM --> TEST["Vitest Test Suite (18 Unit Tests)"]
```

### 2.3 Alur Pengguna Utama

```mermaid
flowchart LR
    A["Akses /"] --> B["Proxy Redirect ke /[locale]/dashboard"]
    B --> C{"Sudah Login?"}
    C -- "Belum" --> D["/[locale]/login atau /register"]
    D --> E{"Punya Workspace?"}
    C -- "Sudah" --> E
    E -- "Belum" --> F["/[locale]/onboarding (Buat Workspace / Terima Undangan)"]
    E -- "Sudah" --> G["/[locale]/dashboard"]
    F --> G
    G --> H["Dompet, Kategori, Transaksi & Transfer"]
    G --> I["Anggaran & Indikator Batas"]
    G --> J["Laporan, Ekspor CSV & Cetak PDF"]
    G --> K["Pengaturan, Multi-Workspace & Undang Anggota"]
```

---

## 3. Peta Rute & Fitur Aplikasi

| Grup | Rute | Akses | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| Root | `/` | Publik | Redirect otomatis ke `/[locale]/dashboard` sesuai cookie bahasa |
| Auth | `/[locale]/login` | Tamu | Login email & kata sandi, mendukung parameter `?next=...` |
| Auth | `/[locale]/register` | Tamu | Registrasi akun baru + nama lengkap + alur konfirmasi email |
| Auth | `/[locale]/forgot-password` | Tamu | Pengiriman tautan pemulihan kata sandi |
| Auth | `/[locale]/reset-password` | Recovery | Pengaturan kata sandi baru minimal 8 karakter |
| Auth Callback | `/auth/callback` | Publik | Penukaran kode PKCE Supabase Auth dengan deteksi origin otomatis |
| Onboarding | `/[locale]/onboarding` | Privat | Pembuatan workspace pertama (+ akun awal opsional) atau terima undangan masuk |
| Kolaborasi | `/[locale]/invite/[token]` | Publik / Privat | Pratinjau undangan workspace dan penerimaan keanggotaan via token |
| Aplikasi | `/[locale]/dashboard` | Privat + Workspace | KPI arus kas, saldo akun, 6 filter periode, 2 grafik Recharts, transaksi terbaru, ringkasan anggaran |
| Aplikasi | `/[locale]/transactions` | Privat + Workspace | CRUD Pemasukan/Pengeluaran/Transfer, lampiran bukti privat, void/restore, pencarian, filter gabungan + reset, sort, pagination |
| Aplikasi | `/[locale]/budgets` | Privat + Workspace | CRUD anggaran bulanan/kustom (semua pengeluaran atau per kategori) dengan indikator Aman / Mendekati Batas / Melewati Batas |
| Aplikasi | `/[locale]/categories` | Privat + Workspace | CRUD kategori Pemasukan & Pengeluaran, pemilihan ikon, arsip/pulihkan, statistik transaksi, proteksi hapus |
| Aplikasi | `/[locale]/accounts` | Privat + Workspace | CRUD dompet/akun, saldo awal, saldo akhir terhitung otomatis, aktif/nonaktif, proteksi hapus |
| Aplikasi | `/[locale]/reports` | Privat + Workspace | Pemasukan vs Pengeluaran, perbandingan antarperiode, tren arus kas, per kategori, saldo akun per akhir periode, riwayat periode |
| Cetak PDF | `/[locale]/reports/print` | Privat + Workspace | Tampilan ringkasan laporan A4 *print-optimized* (`@media print`) siap cetak / simpan sebagai PDF |
| Pengaturan | `/[locale]/settings` | Privat + Workspace | Profil, bahasa ID/EN, format tanggal, pengaturan workspace (owner), kelola anggota & tautan undangan, backup CSV, hapus workspace konfirmasi berlapis |
| API Ekspor | `/api/export/csv` | Privat + Workspace | Unduh CSV transaksi terfilter dengan UTF-8 BOM dan sanitasi anti formula-injection |
| PWA | `/manifest.webmanifest` | Publik | Web App Manifest (standalone, ikon PNG, tema `#115E3F`) |

---

## 4. Sistem Desain UI/UX & Aksesibilitas

- **Arah Visual:** Minimalis, tenang, bergaya buku kas modern (*warm-stone ledger*).
- **Tipografi:**
  - `Plus Jakarta Sans` untuk seluruh teks UI dan angka dengan `tabular-nums` (`tabular-money`) agar kolom Rupiah sejajar rapi.
  - `IBM Plex Mono` untuk kode teknis, tautan undangan, dan referensi.
- **Palet Warna (Seluruh Pasangan Lulus WCAG AA via `contrast-check.py`):**
  - Kanvas: `#F6F5F0` | Permukaan kartu: `#FFFFFF` | Border halus: `#DFDDD4` | Border input: `#9E9B90`
  - Teks utama: `#17191C` pada `#FFFFFF` (**17.61:1**)
  - Teks sekunder: `#4E535C` pada `#FFFFFF` (**7.73:1**) dan `#F6F5F0` (**7.08:1**)
  - Aksen utama & Pemasukan: `#115E3F` (teks putih di atasnya **7.79:1**; teks `#0D4A31` di atas `#E8F4EE` **9.12:1**)
  - Pengeluaran & Bahaya: `#B42318` (teks `#912018` di atas `#FDECEB` **7.58:1**)
  - Transfer & Informasi: `#1D4ED8` (teks `#1E40AF` di atas `#EBF2FE` **7.75:1**)
  - Peringatan Anggaran (>= 80%): `#9A3412` di atas `#FFF3E6` (**6.69:1**)
- **Aksesibilitas & Responsivitas:**
  - Tidak mengandalkan warna semata: seluruh status memakai kombinasi warna, ikon, dan label teks.
  - Indikator fokus `:focus-visible` 2px `#115E3F`, semua input berlabel eksplisit, semua modal dapat ditutup dengan tombol `Escape`.
  - Tata letak mobile (`375px`): bebas overflow horizontal, daftar transaksi berubah dari tabel ke kartu bertumpuk, navigasi bawah 4 menu utama + drawer `Menu` berlabel dengan target sentuh minimal `44px`.
  - Seluruh modul memiliki **Empty State** dengan aksi lanjutan, **Loading State** (`loading.tsx`), dan **Error State** (`error.tsx` + `ErrorBanner`).

---

## 5. Model Data, Skema Database & Keamanan (PostgreSQL / Supabase)

Migrasi utama berada di `supabase/migrations/202612220001_initial_schema.sql`.

### 5.1 Entity-Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    AUTH_USERS ||--o{ WORKSPACE_MEMBERS : "joins"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "has"
    WORKSPACES ||--o{ WORKSPACE_INVITATIONS : "issues"
    WORKSPACES ||--o{ CATEGORIES : "owns"
    WORKSPACES ||--o{ ACCOUNTS : "owns"
    WORKSPACES ||--o{ TRANSACTIONS : "records"
    WORKSPACES ||--o{ BUDGETS : "defines"
    CATEGORIES ||--o{ TRANSACTIONS : "classifies"
    CATEGORIES ||--o{ BUDGETS : "scopes"
    ACCOUNTS ||--o{ TRANSACTIONS : "source_account"
    ACCOUNTS ||--o{ TRANSACTIONS : "destination_account"

    PROFILES {
        uuid id PK
        text full_name
        text email
        text preferred_locale
        text date_format
        timestamptz created_at
        timestamptz updated_at
    }

    WORKSPACES {
        uuid id PK
        text name
        text type
        text currency
        text timezone
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    WORKSPACE_MEMBERS {
        uuid id PK
        uuid workspace_id FK
        uuid user_id FK
        text role
        timestamptz created_at
    }

    WORKSPACE_INVITATIONS {
        uuid id PK
        uuid workspace_id FK
        text email
        text role
        uuid token
        uuid invited_by FK
        text status
        timestamptz expires_at
        timestamptz created_at
        timestamptz accepted_at
    }

    CATEGORIES {
        uuid id PK
        uuid workspace_id FK
        text name
        text type
        text icon
        boolean is_archived
        timestamptz created_at
        timestamptz updated_at
    }

    ACCOUNTS {
        uuid id PK
        uuid workspace_id FK
        text name
        text type
        numeric opening_balance
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid workspace_id FK
        text type
        numeric amount
        uuid category_id FK
        uuid account_id FK
        uuid destination_account_id FK
        date transaction_date
        text description
        text attachment_path
        text status
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    BUDGETS {
        uuid id PK
        uuid workspace_id FK
        uuid category_id FK
        numeric amount
        text period_type
        date start_date
        date end_date
        timestamptz created_at
        timestamptz updated_at
    }
```

### 5.2 Constraint & Trigger Integritas Database

- **Presisi Moneter:** `accounts.opening_balance`, `transactions.amount`, dan `budgets.amount` menggunakan `NUMERIC(18, 2)`.
- **Aturan Transaksi (`chk_tx_transfer_rules`):**
  - `amount > 0` dan `status IN ('posted', 'voided')`.
  - Jika `type = 'transfer'`: `destination_account_id IS NOT NULL`, `destination_account_id <> account_id`, dan `category_id IS NULL`.
  - Jika `type IN ('income', 'expense')`: `destination_account_id IS NULL` dan `category_id IS NOT NULL`.
- **Trigger `validate_transaction_integrity`:** Menjamin `account_id`, `destination_account_id`, dan `category_id` berasal dari `workspace_id` yang sama, serta `categories.type = transactions.type`.
- **Trigger `validate_budget_integrity`:** Menjamin kategori anggaran berasal dari workspace yang sama dan bertipe `expense`.
- **Trigger `prevent_last_owner_removal`:** Mencegah penghapusan atau penurunan peran pemilik terakhir pada sebuah workspace.
- **Proteksi Penghapusan (`ON DELETE RESTRICT`):** Kategori dan akun yang masih direferensikan oleh transaksi/anggaran tidak dapat dihapus permanen di database; pengguna diarahkan untuk mengarsipkan kategori atau menonaktifkan akun.

### 5.3 Row Level Security (RLS), RPC & Storage

- **RLS Aktif pada Seluruh 8 Tabel** menggunakan helper anti-rekursi `SECURITY DEFINER`:
  - `public.is_workspace_member(p_workspace_id UUID)`
  - `public.is_workspace_owner(p_workspace_id UUID)`
- **Pembagian Hak Akses:**
  - `owner` & `member`: membaca dan mengelola transaksi, akun, kategori, dan anggaran di workspace tempat mereka menjadi anggota.
  - Khusus `owner`: mengubah pengaturan workspace, mengundang anggota, mencabut undangan, mengubah peran, mengeluarkan anggota, dan menghapus workspace.
- **Fungsi RPC Utama:**
  1. `create_workspace_with_defaults(...)`: membuat workspace, mendaftarkan pembuat sebagai `owner`, mengisi 13 kategori bawaan (5 pemasukan + 8 pengeluaran), serta membuat akun awal opsional secara atomik.
  2. `get_workspace_members_with_profiles(p_workspace_id)`: mengembalikan daftar anggota beserta profil aman khusus anggota workspace.
  3. `invite_workspace_member(p_workspace_id, p_email, p_role)`: membuat token undangan baru (khusus `owner`).
  4. `get_invitation_by_token(p_token)`: menampilkan pratinjau undangan yang aman.
  5. `get_my_pending_invitations()`: daftar undangan tertunda sesuai email akun yang sedang masuk.
  6. `accept_workspace_invitation(p_token)`: memverifikasi kecocokan email & masa berlaku token, lalu memasukkan user ke `workspace_members`.
- **Supabase Storage (`receipts`):** Bucket privat (`public = false`, batas 5 MB, MIME `image/jpeg`, `image/png`, `image/webp`, `application/pdf`). Policy `storage.objects` memverifikasi segmen folder pertama (`{workspace_id}/...`) dengan `is_workspace_member(...)`, dan file dibuka melalui signed URL berdurasi 120 detik.

---

## 6. Mesin Perhitungan Keuangan & Aturan Bisnis

Seluruh kalkulasi inti dikonsolidasikan di `src/lib/money.ts` dan `src/lib/domain/finance.ts`:

1. **Aritmetika Presisi (`money.ts`):**
   - Semua nominal diubah ke satuan terkecil (`BigInt`, skala 100) untuk penjumlahan, pengurangan, agregasi, dan persentase, lalu dikonversi ke string desimal kanonik (`"1250000.50"`) saat dikirim ke PostgreSQL.
   - Mendukung angka Rupiah skala kuadriliun tanpa kehilangan presisi (`Number.MAX_SAFE_INTEGER`).
2. **Rumus Tunggal Saldo Akhir Akun (`calculateAccountBalances`):**
   $$\text{Saldo Akhir Akun} = \text{Saldo Awal} + \sum \text{Pemasukan Valid} - \sum \text{Pengeluaran Valid} + \sum \text{Transfer Masuk} - \sum \text{Transfer Keluar}$$
   Mendukung parameter `asOfDate` untuk snapshot saldo historis pada laporan.
3. **Aturan Agregasi Periode (`calculatePeriodSummary`):**
   - Hanya menghitung transaksi `status = 'posted'` dalam `[startDate, endDate]` pada `workspace_id` aktif.
   - Transaksi bertipe `transfer` dan berstatus `voided` tidak pernah masuk ke Total Pemasukan, Total Pengeluaran, Selisih Arus Kas, grafik arus kas, maupun pemakaian Anggaran.
   - Selisih arus kas pada laporan disertai catatan eksplisit bahwa angka tersebut adalah arus kas bersih periode, bukan laba bersih akuntansi akrual.
4. **Status Anggaran (`calculateBudgetProgress`):**
   - `safe`: pemakaian `< 80%`
   - `warning`: pemakaian `>= 80%` hingga `<= 100%` (*Mendekati Batas*)
   - `exceeded`: pemakaian `> 100%` (*Melewati Batas*)
5. **Keamanan Ekspor CSV (`src/lib/formatters/csv.ts`):**
   - Menambahkan UTF-8 BOM agar Excel membuka karakter Indonesia dengan benar.
   - Menambahkan awalan petik tunggal (`'`) pada sel yang diawali `=`, `+`, `-`, `@`, `\t`, atau `\r` untuk mencegah *CSV Formula Injection*.

---

## 7. Struktur Direktori & Peta File Proyek

```text
umkm-finance-rev1/
├── .env.example                                  # Template variabel environment
├── .gitignore                                    # Mengabaikan .env* kecuali .env.example
├── next.config.ts                                # Konfigurasi Next.js 16 + Turbopack Tailwind
├── package.json                                  # Dependensi & skrip npm
├── tsconfig.json                                 # TypeScript strict mode
├── vitest.config.ts                              # Konfigurasi Vitest
├── README.md                                     # Panduan ringkas proyek
├── docs/
│   └── FINTRACKER_DOCUMENTATION.md               # Dokumen spesifikasi & arsitektur ini
├── supabase/
│   └── migrations/
│       └── 202612220001_initial_schema.sql       # Migrasi penuh tabel, trigger, RLS, RPC & Storage
├── public/
│   ├── offline.html                              # Halaman fallback offline PWA
│   ├── sw.js                                     # Service worker aman (tanpa cache data privat)
│   └── icons/
│       ├── apple-touch-icon.png                  # Ikon iOS 180x180
│       ├── icon-192x192.png                      # Ikon PWA/Android 192x192
│       ├── icon-512x512.png                      # Ikon PWA/Android 512x512
│       └── icon-maskable-512x512.png             # Adaptive icon maskable 512x512
└── src/
    ├── proxy.ts                                  # Entrypoint Next.js 16 Proxy Middleware
    ├── types/
    │   └── database.ts                           # Tipe data domain & database
    ├── actions/
    │   ├── auth.ts                               # Server Actions auth + deteksi origin otomatis
    │   ├── ledger.ts                             # Server Actions akun, kategori, transaksi, bukti, anggaran
    │   └── workspace.ts                          # Server Actions workspace, anggota, undangan, profil
    ├── services/
    │   ├── ledger.ts                             # Query server data workspace, anggota & undangan
    │   └── workspace-context.ts                  # Resolusi user & workspace aktif berbasis cookie
    ├── lib/
    │   ├── money.ts                              # Mesin aritmetika uang BigInt & formatter Rupiah
    │   ├── utils.ts                              # Utilitas className (cn)
    │   ├── domain/
    │   │   └── finance.ts                        # Aturan bisnis saldo, periode, kategori, anggaran
    │   ├── formatters/
    │   │   ├── csv.ts                            # Builder CSV aman anti formula-injection
    │   │   └── date.ts                           # Formatter tanggal ID/EN berbasis date-fns
    │   ├── i18n/
    │   │   ├── config.ts                         # Konfigurasi locale id/en & nama cookie
    │   │   └── dictionaries.ts                   # Kamus lengkap Bahasa Indonesia & English
    │   ├── supabase/
    │   │   ├── client.ts                         # Browser Supabase client
    │   │   ├── env.ts                            # Validasi env & guardrail blokir sb_secret_
    │   │   ├── middleware.ts                     # Logika routing locale & proteksi sesi
    │   │   └── server.ts                         # Server Supabase client (@supabase/ssr)
    │   └── validations/
    │       └── schemas.ts                        # Skema Zod seluruh form & aksi server
    ├── components/
    │   ├── accounts/accounts-client.tsx          # UI pengelolaan dompet & akun
    │   ├── auth/                                 # AuthShell, Login, Register, Forgot, Reset, Onboarding, Invite
    │   ├── budgets/budgets-client.tsx            # UI pengelolaan anggaran & progres bar
    │   ├── categories/categories-client.tsx      # UI pengelolaan kategori, ikon & arsip
    │   ├── charts/                               # PeriodSelector & grafik Recharts
    │   ├── layout/                               # AppShell responsif, SetupNotice, PwaRegister
    │   ├── reports/print-trigger.tsx             # Tombol window.print() untuk halaman cetak PDF
    │   ├── settings/settings-client.tsx          # UI profil, workspace, anggota/undangan, backup, hapus
    │   ├── transactions/transactions-client.tsx  # UI tabel/kartu transaksi, filter gabungan & form modal
    │   └── ui/                                   # Primitives aksesibel & pemetaan CategoryIcon
    ├── app/
    │   ├── globals.css                           # Tema warna, tabular-money & @media print A4
    │   ├── layout.tsx                            # Root layout, font, viewport PWA, PwaRegister, Toaster
    │   ├── manifest.ts                           # Generator /manifest.webmanifest
    │   ├── page.tsx                              # Redirect root ke locale default
    │   ├── auth/callback/route.ts                # Handler callback PKCE Supabase Auth
    │   ├── api/export/csv/route.ts               # Endpoint ekspor CSV terfilter
    │   └── [locale]/
    │       ├── layout.tsx                        # Validasi locale & metadata judul terlokalisasi
    │       ├── (auth)/                           # login, register, forgot-password, reset-password
    │       ├── onboarding/page.tsx               # Onboarding workspace pertama & undangan masuk
    │       ├── invite/[token]/page.tsx           # Penerimaan undangan anggota workspace
    │       ├── reports/print/page.tsx            # Halaman cetak laporan A4 print-optimized
    │       └── (dashboard)/                      # layout, loading, error, dashboard, transactions,
    │                                             # budgets, categories, accounts, reports, settings
    └── tests/
        ├── finance.test.ts                       # 11 unit test akurasi uang, saldo, transfer, void, anggaran, CSV
        └── validations.test.ts                   # 7 unit test skema Zod & guardrail sb_secret_
```

---

## 8. Pengamanan Aplikasi

1. **Guardrail Kunci Publik (`src/lib/supabase/env.ts`):** Aplikasi menolak otomatis jika `NEXT_PUBLIC_SUPABASE_ANON_KEY` diisi kunci berawalan `sb_secret_` dan menormalisasi akhiran `/rest/v1/` pada URL proyek.
2. **Pertahanan Berlapis (Defense-in-Depth):** Setiap mutasi di Server Actions dan Route Handler memverifikasi keanggotaan/peran (`owner` vs `member`) di server sebelum menulis ke Supabase, di atas lapisan RLS PostgreSQL.
3. **Deteksi Origin Otomatis:** `src/actions/auth.ts` dan `src/app/auth/callback/route.ts` otomatis membaca header request (`origin`, `x-forwarded-host`, `x-forwarded-proto`) atau `VERCEL_URL`, sehingga berfungsi di lokal maupun Vercel tanpa perlu hardcode custom domain.
4. **Pencegahan Double-Submit:** Form transaksi mengunci state submit dengan `useTransition` dan `ref` selama pengiriman berlangsung.
5. **Privasi Service Worker PWA:** `public/sw.js` hanya menyimpan ikon statis dan `/offline.html`, tidak pernah meng-cache halaman terautentikasi atau data API keuangan.

---

## 9. Hasil Pengujian & Verifikasi Kualitas

Seluruh pengujian berikut telah dijalankan dan lulus:

- **Unit Test (`npm.cmd test`):** 18/18 lulus (`src/tests/finance.test.ts` 11 test + `src/tests/validations.test.ts` 7 test), mencakup nominal Rupiah kuadriliun, presisi `0.10 + 0.20`, transfer antar-akun, eksklusi transaksi `voided`, isolasi lintas workspace, batas periode, progres anggaran (`safe`/`warning`/`exceeded`), sanitasi CSV formula injection, validasi Zod, dan guardrail `sb_secret_`.
- **Static Analysis:** `npm.cmd run typecheck` (0 error), `npm.cmd run lint` (0 error, 0 warning), `npm.cmd run build` (sukses pada Next.js 16.5.3 Turbopack).
- **Verifikasi Kontras WCAG AA:** 8 pasangan warna utama dan semantik lulus dengan rasio `6.69:1` hingga `17.61:1`.
- **QA End-to-End Live (10/10 Lulus, 0 Console Error):**
  1. Registrasi akun -> redirect ke onboarding.
  2. Onboarding workspace + akun awal (`Kas Tunai` Rp 1.000.000).
  3. Penambahan akun kedua (`Bank BCA` Rp 5.000.000) -> total Rp 6.000.000.
  4. Verifikasi 13 kategori bawaan + tambah kategori kustom (`Packaging`).
  5. Pencatatan Pemasukan Rp 2.500.000, Pengeluaran Rp 450.000, Transfer Rp 1.000.000 (`Bank BCA -> Kas Tunai`), Pengeluaran Rp 900.000 lalu dibatalkan (`voided`), serta uji pencarian & reset filter.
  6. Audit matematika Dashboard: Pemasukan Rp 2.500.000, Pengeluaran Rp 450.000, Selisih +Rp 2.050.000, Kas Tunai Rp 1.550.000, Bank BCA Rp 6.500.000, Total Saldo Rp 8.050.000 + grafik Recharts tampil normal.
  7. Anggaran bulanan `Makanan` batas Rp 500.000 -> Terpakai Rp 450.000, Sisa Rp 50.000, 90.0%, badge `Mendekati Batas`.
  8. Laporan, unduhan CSV (`HTTP 200`, UTF-8), dan tampilan cetak `/id/reports/print`.
  9. Pembuatan tautan undangan anggota di `/id/settings` dan perpindahan bahasa ke `/en/settings`.
  10. Uji tampilan mobile `375x812` bebas overflow horizontal dengan navigasi bawah dan drawer `Menu` berfungsi penuh.

---

## 10. Panduan Instalasi, Deployment & Kemasan APK Android

### 10.1 Pengembangan Lokal

```powershell
npm.cmd install
# Salin .env.example ke .env.local lalu isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY (sb_publishable_...)
npm.cmd run dev
```

### 10.2 Migrasi & Konfigurasi Supabase

1. Jalankan `supabase/migrations/202612220001_initial_schema.sql` pada **Supabase Dashboard -> SQL Editor**.
2. Pada **Authentication -> URL Configuration**, atur:
   - **Site URL:** `https://<domain-vercel-anda>.vercel.app` (atau `http://localhost:3000` saat lokal).
   - **Redirect URLs:** tambahkan `http://localhost:3000/auth/callback` dan `https://<domain-vercel-anda>.vercel.app/auth/callback`.

### 10.3 Deployment GitHub & Vercel

1. Push branch `main` ke GitHub (`https://github.com/Faturahman-Dev/FinTracker`).
2. Di **Vercel -> Settings -> Build and Deployment**, pastikan:
   - **Framework Preset:** `Next.js`
   - **Build Command / Output Directory / Root Directory:** biarkan default (tidak di-override).
3. Di **Vercel -> Settings -> Environment Variables**, isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Publishable / Anon Public Key)
4. Trigger **Deploy / Redeploy**.

### 10.4 Kemasan APK Android (PWA + TWA via PWABuilder)

1. Buka `https://www.pwabuilder.com` dan pindai URL produksi Vercel Anda.
2. Pilih **Package for Stores -> Android -> Generate Package** (isi Package ID, mis. `com.faturahman.fintracker`).
3. Unduh dan ekstrak `.zip`:
   - Install file `.apk` di perangkat Android (atau gunakan `.aab` untuk Google Play).
   - Untuk menghilangkan address bar browser (full-screen TWA), simpan file `assetlinks.json` dari paket tersebut ke `public/.well-known/assetlinks.json` lalu commit & push ke GitHub.
