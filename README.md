# Stokita v3.0 — Manajemen Stok Near-Expiry Berbasis Agen AI

Platform O2O untuk toko ritel serba ada yang mengubah stok mendekati kedaluwarsa (*near-expiry*) dan stok lambat terjual menjadi promo terkelola dengan kolaborasi **Human-in-the-Loop** bersama **Stokita AI** (**Gemini 3.5 Flash-Lite**).

- **Live Demo (Production):** https://stokita-ten.vercel.app
- **Etalase Publik (Tanpa Login):** https://stokita-ten.vercel.app/store
- **Kompetisi:** Tech League 2026 — Software Development (GDG on Campus IPB University)

---

## 1. Masalah yang Diselesaikan

Toko ritel dan minimarket sering mengalami kerugian (*write-off*) akibat produk harian (susu, roti kemasan, makanan kemasan, minuman, hingga produk perawatan) melewati tanggal kedaluwarsa karena:
- Pencatatan batch dan evaluasi sisa hari simpan masih manual.
- Penentuan diskon terlalu lambat atau memotong di bawah HPP tanpa pengawasan pemilik.
- Risiko *overselling* saat promo dibuka serentak untuk banyak pembeli.

## 2. Solusi & Nilai Utama

Stokita mengotomatisasi pemindaian batch harian, merekomendasikan diskon aman berbasis laju jual dan sisa hari WIB, mewajibkan persetujuan 2 lapis (karyawan dan pemilik toko), lalu menayangkan promo secara otomatis ke etalase publik dengan transaksi atomik anti-oversell.

## 3. Fitur Utama

- **Dashboard Operasional (`/dashboard`)**: Ringkasan nilai HPP terselamatkan, save rate, batch near-expiry, restock hold, dan prioritas stok kritis.
- **Manajemen Produk & Batch (`/inventory`)**: Tambah produk baru (tulis nama langsung), edit/hapus produk, tambah/ubah/hapus batch stok, pencarian nama/SKU, dan opsi hapus seluruh katalog demo.
- **Aturan Diskon & Pindai Harian (`/agent`)**: Agen AI memindai batch aktif dengan *idempotency lock*, menampilkan sumber analisis (**Gemini 3.5 Flash-Lite** atau fallback rule engine), kartu rekomendasi interaktif, tombol **Reset Draf**, dan pengajuan langsung ke bos.
- **Sidebar Chat Stokita AI (Global Panel)**: Panel chat *slide-over* di seluruh halaman gudang yang menggunakan **Gemini Function Calling (`update_promo_item`)** untuk membantu revisi draf dari catatan bos dan hanya mengeksekusi perubahan database setelah pengguna mengonfirmasi (*"setuju"*).
- **Approvals & Boss Review (`/approvals`, `/boss-review`)**: Tautan review bos sekali pakai dengan token SHA-256 (kedaluwarsa 24 jam) dan *hard stop* HTTP 422 bila harga di bawah HPP tanpa `confirmLossOverride`.
- **Notifikasi & Reminder (Bell Icon)**: Pemantauan real-time orderan masuk, barang masuk/keluar (`STOCK_IN`/`STOCK_OUT`), dan reminder stok H-2.
- **POS Verify & Logs (`/pos-verify`, `/logs`)**: Verifikasi kode klaim pembeli di kasir, riwayat audit, log broadcast Telegram, pratinjau email HTML, dan tombol **Reset Etalase Demo**.
- **Etalase Publik Tanpa Login (`/store`)**: Filter kategori berbasis kartu ikon, sticky cart panel, stock progress bar, checkout anti-oversell (HTTP 409), **Riwayat Pembelian** (lacak via `claimCode` & `localStorage`), serta **Maps Lokasi Toko** (OpenStreetMap + Google Maps).

## 4. Arsitektur Sistem & Tech Stack

```mermaid
flowchart LR
  Staff["Staf / Admin"] --> Next["Next.js 16 App Router (Vercel sin1)"]
  Buyer["Pembeli Publik (/store)"] --> Next
  Boss["Pemilik Toko (/boss-review)"] --> Next
  Next --> DB["PostgreSQL (Neon ap-southeast-1) + Prisma 6"]
  Next --> AI["Gemini 3.5 Flash-Lite API (Scan + Function Calling)"]
  Next --> TG["Telegram Bot API"]
  Next --> Mail["Nodemailer SMTP (Token SHA-256)"]
```

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Database:** Route Handlers Next.js, Prisma 6, PostgreSQL (Neon Singapore `ap-southeast-1`)
- **Deployment:** Vercel Functions region `sin1` (Singapore)
- **Zona Waktu:** Terkunci `Asia/Jakarta` (`@date-fns/tz`)
- **AI:** Google Gemini REST API (`gemini-3.5-flash-lite`) + deterministic fallback (`src/lib/pricing.ts`)
- **Notifikasi:** Telegram Bot API & Nodemailer SMTP

## 5. Pemenuhan 4 Kriteria Agen AI (Tech League 2026)

1. **Bukan sekadar chatbot teks**: Agen memindai data inventaris riil, menghitung risiko jual (`sellRiskRatio`), sisa hari WIB, dan menyusun draf promo terstruktur.
2. **Eksekusi aksi (*tool calling*)**: Agen menulis draf ke database, mengirim token review SHA-256, memicu broadcast Telegram, serta mengeksekusi tool `update_promo_item` dari chat revisi untuk memperbarui diskon/qty/status item langsung di Neon.
3. **Reasoning & task decomposition**: Memecah proses ke 4 tahap terukur (ambil batch aktif → evaluasi umur simpan WIB & risiko → hitung diskon & guardrail HPP → susun draf siap tinjau).
4. **Human-in-the-loop**: Setiap perubahan kritis dikunci konfirmasi manusia—chat AI wajib meminta persetujuan sebelum memanggil `update_promo_item`, dan harga di bawah HPP diblokir HTTP 422 sampai bos mencentang `confirmLossOverride`.

## 6. Keamanan & Guardrails

- Password staf di-hash dengan `scrypt` (`node:crypto`) + cookie session HTTP-only `SameSite=Lax`.
- Tautan review bos memakai token acak 256-bit yang disimpan sebagai hash SHA-256, berlaku 24 jam, sekali pakai.
- Validasi ketat seluruh input API dengan `zod` dan rate limiting per IP.
- Checkout memakai transaksi bersyarat atomik (`stockLeft >= qty`) sehingga mustahil *oversell* (mengembalikan HTTP 409 jika stok tidak cukup).

## 7. Cara Menjalankan Lokal & Environment Variables

```bash
npm install
cp .env.example .env
npx prisma db push
npm run db:seed
npm run dev
```

Variabel environment utama (`.env` / Vercel Environment Variables):
- `DATABASE_URL` — Connection string PostgreSQL (Neon)
- `APP_URL` — URL aplikasi aktif (contoh: `https://stokita-ten.vercel.app`)
- `GEMINI_API_KEY` — API key Google AI Studio
- `GEMINI_MODEL` — Opsional (default: `gemini-3.5-flash-lite`)
- `STAFF_EMAIL` / `STAFF_PASSWORD` — Kredensial akun demo staf
- `BOSS_EMAIL` — Email tujuan tautan review bos
- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` — Integrasi broadcast Telegram
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` — Integrasi email review bos

Pengujian:

```bash
npm test
npm run lint
npm run build
```

## 8. Akun Demo Pengujian

- **Etalase Pembeli:** https://stokita-ten.vercel.app/store *(tanpa login)*
- **Staf Operasional:** https://stokita-ten.vercel.app/login (`staf@stokita.demo` / password diatur via `STAFF_PASSWORD`)
- **Review Bos:** dibuka lewat tautan bertoken SHA-256 sekali pakai dari menu `/agent`, `/approvals`, atau `/logs`.

## 9. Deklarasi Penggunaan AI & Alat Bantu

- **Runtime AI di dalam produk:** Google Gemini API (`gemini-3.5-flash-lite`) untuk analisis harga batch near-expiry dan chat revisi berbasis *function calling* (`update_promo_item`).
- **Alat bantu pengembangan:** Asisten pemrograman berbasis LLM digunakan untuk membantu peninjauan kode, refactoring UI/UX, penyusunan dokumentasi README, dan pengujian alur. Seluruh arsitektur, integrasi database, konfigurasi deployment, dan keputusan produk diverifikasi oleh tim.
