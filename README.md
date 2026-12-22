# FinTracker

Aplikasi pencatatan keuangan multi-workspace berbasis **Next.js App Router**, **TypeScript (strict)**, **Tailwind CSS**, dan **Supabase (PostgreSQL + Auth + Storage + RLS)**. Mendukung bahasa **Indonesia (`/id/...`)** dan **English (`/en/...`)**, mata uang default **Rupiah (IDR)**, transfer antar-akun yang terpisah dari pemasukan/pengeluaran, lampiran bukti transaksi privat, kolaborasi multi-anggota workspace, ekspor CSV aman, serta laporan ringkasan *print-optimized* untuk disimpan ke PDF.

## Fitur Utama

- **Autentikasi & Onboarding:** Registrasi, login, logout, lupa & reset kata sandi, proteksi seluruh halaman privat via Next.js proxy & server guard, serta onboarding pembuatan workspace pertama.
- **Multi-Workspace & Kolaborasi Anggota:** Pisahkan pencatatan Pribadi, Bisnis, dan Proyek. Pemilik (`owner`) dapat mengundang anggota (`member`/`owner`) melalui tautan undangan aman dan mengatur peran anggota.
- **Dompet & Akun:** Kelola akun Tunai, Bank, E-wallet, dan Rekening Bisnis. Saldo akhir dihitung secara konsisten dari saldo awal ditambah seluruh transaksi tercatat yang valid.
- **Kategori:** Kategori bawaan otomatis saat workspace dibuat, mendukung ubah nama/ikon, arsip, statistik total transaksi, dan proteksi hapus kategori yang masih digunakan.
- **Transaksi (Pemasukan, Pengeluaran, Transfer):** Validasi Zod klien & server, input format Rupiah lokal, cegah double-submit, status `posted`/`voided`, lampiran bukti transaksi privat (Supabase Storage, maks. 5 MB), pencarian, filter gabungan + reset, pengurutan, dan pagination.
- **Dashboard & Anggaran:** Ringkasan arus kas dengan 6 pilihan periode (termasuk rentang kustom), grafik arus kas & pengeluaran per kategori (Recharts), transaksi terbaru, serta anggaran bulanan/kustom dengan indikator status Aman, Mendekati Batas (>= 80%), dan Melewati Batas (> 100%).
- **Laporan & Ekspor:** Pemasukan vs pengeluaran, perbandingan antarperiode, tren arus kas, ringkasan saldo akun per akhir periode, riwayat transaksi, ekspor **CSV** terfilter (dilindungi dari *CSV formula injection*), dan tampilan **Cetak / Simpan PDF** (*print-optimized* A4).

## Teknologi

- **Framework:** Next.js 16 (App Router) + React 19
- **Bahasa:** TypeScript (`strict: true`)
- **UI & Grafik:** Tailwind CSS v4, Lucide React, Recharts, Sonner
- **Validasi & Tanggal:** Zod, date-fns
- **Database, Auth & Storage:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- **Testing:** Vitest

## Instalasi Lokal

1. Pastikan Node.js 20+ terpasang.
2. Instal dependensi:

```bash
npm install
```

> Catatan untuk Windows PowerShell jika eksekusi skrip `.ps1` diblokir: gunakan `npm.cmd install`.

## Konfigurasi Environment Variables

Salin `.env.example` menjadi `.env.local` lalu isi variabel berikut:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

**Aturan Keamanan Penting:**
- Gunakan **URL dasar proyek** Supabase tanpa akhiran `/rest/v1/`.
- Gunakan **Publishable Key (`sb_publishable_...`)** atau legacy **anon public** key dari *Supabase Dashboard -> Project Settings -> API Keys*.
- **Jangan pernah** memasukkan `sb_secret_...` atau `service_role` key ke `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Aplikasi memiliki guardrail otomatis yang menolak `sb_secret_` di variabel publik.

## Migrasi Database & RLS

1. Buka **Supabase Dashboard -> SQL Editor**.
2. Jalankan seluruh isi file [`supabase/migrations/202612220001_initial_schema.sql`](supabase/migrations/202612220001_initial_schema.sql).
3. Migrasi ini otomatis membuat:
   - Seluruh tabel (`profiles`, `workspaces`, `workspace_members`, `workspace_invitations`, `categories`, `accounts`, `transactions`, `budgets`).
   - Tipe uang presisi `NUMERIC(18, 2)`, `CHECK` constraint transfer & nominal positif, serta trigger integritas lintas workspace.
   - Row Level Security (RLS) aktif pada seluruh tabel dan fungsi helper `SECURITY DEFINER` anti-rekursi.
   - RPC atomik pembuatan workspace + seed kategori bawaan serta alur undangan anggota.
   - Bucket privat Supabase Storage `receipts` (maks. 5 MB, JPG/PNG/WebP/PDF) beserta policy RLS per workspace.
4. Pada **Supabase Dashboard -> Authentication -> URL Configuration**, tambahkan:
   - Site URL: `http://localhost:3000` (atau domain produksi Vercel Anda)
   - Redirect URLs: `http://localhost:3000/auth/callback` (dan URL produksi `/auth/callback`).

## Menjalankan Development & Pengujian

```bash
# Jalankan server development
npm run dev

# Jalankan unit test perhitungan keuangan & CSV safety
npm test

# Pemeriksaan TypeScript strict
npm run typecheck

# Pemeriksaan ESLint
npm run lint

# Build produksi
npm run build
```

## Aturan Perhitungan Keuangan

Seluruh perhitungan dijalankan melalui fungsi domain teruji di `src/lib/money.ts` (aritmetika integer satuan terkecil `BigInt` tanpa galat floating-point) dan `src/lib/domain/finance.ts`:

- **Saldo Akhir Akun** = `Saldo Awal + Pemasukan Valid - Pengeluaran Valid + Transfer Masuk - Transfer Keluar`.
- **Transfer antar-akun** tidak pernah dihitung ke Total Pemasukan, Total Pengeluaran, atau pemakaian Anggaran.
- **Transaksi batal (`voided`)** tidak pernah memengaruhi saldo akun, anggaran, maupun laporan.
- **Isolasi workspace:** seluruh agregasi dan RLS memfilter ketat berdasarkan `workspace_id`.

## Deployment (Vercel + Supabase)

1. Push repository ke GitHub/GitLab.
2. Impor proyek di **Vercel**, lalu tambahkan Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Publishable / Anon Public key)
   - `NEXT_PUBLIC_APP_URL` (URL domain Vercel Anda, mis. `https://fintracker.vercel.app`)
3. Pastikan migrasi SQL sudah dijalankan di proyek Supabase produksi dan URL callback produksi sudah didaftarkan di *Supabase Auth -> URL Configuration*.
