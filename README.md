# 👾 Hacker Terminal Portfolio - Web Edition

![Next.js](https://img.shields.io/badge/Next.js-16-black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748)
![Security](https://img.shields.io/badge/npm_audit-0_vulnerabilities-00ff41)

> A dynamic, multilingual personal portfolio in a **Cyber Terminal / Matrix** aesthetic — companion edition to [Sakura Portfolio](https://portfolio-vutridung-sakuramode.vercel.app), sharing the same PostgreSQL database (`Post`, `PageSection`, `Visit`, `ChatLog`, `Guestbook`).

Live URL: https://portfolio-vutridung-hackermode.vercel.app

---

## ✨ Core Features

- **⚡ SSR Server Components + Dynamic SEO:** Fast server-rendered `/`, `/blog`, `/blog/[id]` (with `generateMetadata`), `/faq`, and `/guestbook` using self-hosted `next/font/google` (`VT323` + `Noto Sans JP`) and lightweight Prisma `select` projections
- **🌍 Multilingual (EN / VI / JP):** Synchronized across all pages, guestbook, and AI assistant
- **🤖 Dual-Core Gemini AI Assistant (`/api/chat`):** Built on the official **`@google/genai`** SDK with **multi-turn history**, automatic **4-model fallback** (`gemini-2.5-flash` → `gemini-flash-latest` → `gemini-2.5-flash-lite` → `gemini-flash-lite-latest`) on a single API key, and server-side `ChatLog` storage
- **🦾 On-Demand Lazy 3D Robot Avatar:** Ultra-light 2D SVG Cyber-Bot by default (0 KB of Three.js/GLB on initial load); users can toggle **`[3D]`** anytime to lazy-load the interactive Three.js robot
- **📡 Guestbook Node Wall (`/guestbook`):** Interactive 7×10 terminal matrix synced live with Sakura Mode's Ema Wishing Board, rate-limited & moderated in `/admin`
- **🛠 Dynamic CMS Admin (`/admin`):** Manage Markdown blog/projects, all localized web sections, AI Brain Config (including `systemPromptOverride`), Guestbook moderation, and Visit/Chat Analytics
- **✉️ Direct Contact Form (`/faq`, `/api/contact`):** Google reCAPTCHA v2 server verification, IP rate limiting, header-injection prevention, and **magic-byte verified** file attachments (max 4 MB)
- **📱 PWA Support:** Web manifest, Hacker terminal icons, favicon, and minimal Service Worker (`/sw.js`)

---

## 🛠 Tech Stack

| Category | Technology |
| --- | --- |
| Language | TypeScript (Strict) |
| Framework | Next.js 16.5 (App Router / Turbopack) + React 19 |
| Styling & Motion | Tailwind CSS v4 + `@tailwindcss/typography` + Framer Motion |
| 3D (Lazy-loaded) | Three.js + React Three Fiber + Drei |
| Auth | Signed `HttpOnly` HMAC-SHA256 Cookie + `scrypt` (`timingSafeEqual`) |
| Validation | Zod v4 |
| Database | PostgreSQL (Neon) + Prisma ORM (`5.22`) |
| AI | `@google/genai` (Gemini API, 4-model fallback) |
| Email | Nodemailer + Google reCAPTCHA v2 |
| Deployment | Vercel |

---

## ⚙ Installation & Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` (never commit `.env`):
```bash
cp .env.example .env
```

Generate & write strong Admin credentials directly to `.env`:
```bash
npm run admin:password
# Or generate a random 20-char password:
node scripts/hash-password.mjs --write --random
```

### 3. Apply database migrations & run
```bash
npx prisma migrate deploy
npm run dev
```

---

## 🌐 REST API Overview

| Endpoint | Method | Access | Description |
| --- | --- | --- | --- |
| `/api/posts` | `GET` | Public | List all posts (newest first) |
| `/api/posts` | `POST`, `PUT`, `DELETE` | **Admin only** | Create, update, or delete posts (Zod validated) |
| `/api/sections?key=<key>` | `GET` | Public (`ai_config` is **Admin only**) | Fetch allowlisted page section |
| `/api/sections` | `POST` | **Admin only** | Upsert page section with JSON/URL validation |
| `/api/chat` | `POST` | Public (rate-limited) | Multi-turn Gemini AI assistant + 4-model fallback + server log |
| `/api/contact` | `POST` | Public (reCAPTCHA + rate-limited) | Send email with magic-byte validated attachment (max 4 MB) |

Admin REST endpoints accept either the signed `HttpOnly` session cookie **or** `Authorization: Bearer <API_ADMIN_TOKEN>` (when `API_ADMIN_TOKEN` ≥ 32 chars is configured).

---

## 🔐 Security Controls

- Fail-closed HMAC-SHA256 session cookies (`HttpOnly; SameSite=Lax; Secure`), `scrypt` password hashing with constant-time comparison, and dual IP + username brute-force rate limiting
- Every mutating Server Action and admin API verifies admin authentication and validates payloads with Zod v4
- `ai_config` is blocked from public endpoints and excluded from SSR homepage payloads
- Security headers in `next.config.ts`: `Content-Security-Policy`, `Strict-Transport-Security` (prod, 2 yr), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-DNS-Prefetch-Control: off`
- `images.remotePatterns` allowlist (`dangerouslyAllowSVG: false`) extendable via `NEXT_IMAGE_DOMAINS`

---

## 👤 Author

**Vũ Trí Dũng**  
GitHub: https://github.com/VuTriDung1123  
Sakura Edition: https://portfolio-vutridung-sakuramode.vercel.app
