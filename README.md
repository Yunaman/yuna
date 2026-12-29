# ONICE · YUNA Personal Life OS

An offline-first personal workspace built with Next.js App Router, TypeScript, Tailwind CSS, IndexedDB, Lucide and Recharts.

## Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Data

Personal entries are stored in this browser's IndexedDB. If IndexedDB is unavailable, ONICE falls back to local storage. Use Settings to export or import a versioned JSON backup. Photos remain on this device.

## Project map

- `src/app/` — App Router entry point, metadata and visual tokens
- `src/components/onice-app.tsx` — responsive app shell and feature screens
- `src/lib/types.ts` — versioned data shape and import validation
- `src/lib/storage.ts` — IndexedDB persistence and fallback
- `public/` — YUNA identity, PWA manifest and offline service worker
