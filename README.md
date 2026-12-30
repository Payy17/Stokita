# Stokita v3.0

Platform O2O manajemen stok near-expiry dan diskon dinamis untuk toko ritel serba ada dan kebutuhan harian.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion
- PostgreSQL (Neon) + Prisma 6
- Zona waktu terkunci `Asia/Jakarta` (`@date-fns/tz`)
- Google Gemini REST API (timeout 8 dtk) + fallback rule engine (`src/lib/pricing.ts`)
- Broadcast otomatis via Telegram Bot API

## Menjalankan Lokal

```bash
npm install
cp .env.example .env
npx prisma db push
npm run db:seed
npm run dev
```

## Pengujian

```bash
npm test
npm run lint
npm run build
```

## Akun Demo

- Staf: `staf@stokita.demo` (password diatur lewat `STAFF_PASSWORD` di `.env`)
- Bos: review lewat tautan bertoken SHA-256 (sekali pakai, kedaluwarsa 24 jam) dari menu `/approvals` atau `/logs`
