# SmartQueue — AI-Powered Region-Based Digital Queue Management

**Your Time Matters. Leave the Queue Behind.**

SmartQueue is a full-stack, mobile-responsive digital queue management platform built for hospitals, clinics, banks, government offices, salons, restaurants, educational institutions, and service centres across India (supporting all 28 States and 8 Union Territories) and extensible global regions.

---

## Architecture Overview

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Lucide Icons, PWA (`vite-plugin-pwa`).
- **Backend**: Express + TypeScript (`server.ts`) with real-time WebSocket hub (`ws` on `/ws`), atomic queue booking locks, HMAC-SHA256 session & QR token signing, and server-side Gemini AI proxy (`@google/genai`).
- **Persistence & Identity**:
  - **Firebase Authentication & Enterprise Firestore** (`firebase-applet-config.json`, `firestore.rules`) for Google Sign-In and synced authenticated customer bookings/profiles.
  - **Server Atomic Operational Store** (`.data/queueless-store.json`) with serialized write locking (`withAtomicLock`) to prevent duplicate simultaneous token allocation across concurrent requests.

---

## Environment Variables

SmartQueue starts and runs with **zero mandatory manual environment variables**. Optional service variables are commented out in `.env.example` so deployment is never blocked by unconfigured third-party services (never commit real API keys, passwords, or secrets):

### Platform-Managed & Core Runtime (Automatic Defaults)
- `GEMINI_API_KEY` — Automatically injected in AI Studio for **Ask SmartQueue** AI guidance and Voice Booking intent parsing; falls back cleanly to built-in multilingual logic when unset.
- `APP_URL` — Automatically injected hosting URL (defaults to `http://localhost:3000`).
- `PORT` — Server listening port (defaults to `3000`; automatically injected on Cloud Run).
- `NODE_ENV` — `development` or `production` (defaults to `development`).
- `SESSION_SECRET` — Optional persistent HMAC-SHA256 signing secret (`>= 16` chars); automatically generated securely in memory on startup when omitted.
- `QR_SECRET` — Optional separate HMAC signing secret for QR tokens (falls back to `SESSION_SECRET`).
- `ADMIN_EMAIL` — Optional bootstrap Platform Administrator email override.
- `QUEUELESS_DATA_DIR` — Optional writable directory for operational store (defaults to `./.data` with automatic `os.tmpdir()` fallback).

### Optional External Services (Zero-Crash Graceful Fallback When Unset)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — Optional SMTP email delivery (`HOST`, `USER`, and `PASS` required to activate). When unset or unreachable, registration and password reset fall back cleanly to in-app preview codes.
- `SMS_PROVIDER_API_KEY`, `SMS_PROVIDER_URL`, `SMS_SENDER_ID` — Optional HTTPS SMS gateway integration. When unset, in-app and WebSocket queue alerts remain active.
- `FCM_SERVER_KEY` — Optional Firebase Cloud Messaging push notification key. When unset, in-app and browser alerts remain active.

All optional integrations report their live status honestly in `/api/integrations/status` (and non-sensitive readiness flags in `/api/health`) and never falsely claim external delivery or crash the server when unconfigured.

---

## Roles & Access Control (RBAC)

1. **`customer`** — Region discovery, 10-step digital booking, voice-assisted booking, live WebSocket tracking, cancellation/rescheduling, family/caregiver profiles, feedback & ratings.
2. **`staff_operator`** — Assigned branch counter operations: Call Next Token, Serving/Complete/No-Show, Senior Citizen eligibility verification, Counter Pause/Resume, Walk-in desk tokens, and QR check-in verification.
3. **`organisation_owner` / `organisation_admin`** — Multi-branch creation, services & document checklists, counters, staff creation/assignment, Recharts analytics, CSV/JSON report export, and queue fairness/no-show policies.
4. **`platform_admin`** — Platform governance, organisation application approval/rejection (pending applications remain hidden until approved), organisation suspension/activation, user role management, region hierarchy management, language overrides, and audit logs.

### Initial Administrator Access
The configured bootstrap administrator (`kunalchoure19@gmail.com`) can either:
- Sign in directly using **Continue with Google** on `/login` (automatically promoted to `platform_admin`), or
- Use the one-time **Set Initial Admin Password** panel on `/login` for email/password sign-in.

---

## Local Development, Build & Testing

```bash
# Install dependencies
npm install

# Run full-stack Express + WebSocket + Vite dev server on port 3000
npm run dev

# Build production client bundle
npm run build

# Run automated backend, RBAC, atomic booking, QR verification & Firestore rules tests
npm test
npx tsx --test firestore.rules.test.ts
```

---

## Security & Privacy Highlights

- Zero PII in QR codes: QR payloads encode only `{ v, bid, qrid, sig }` verified via HMAC-SHA256 on the server.
- Zero PII on public reception displays (`/live-board/:branchId`): only token numbers, service names, and counter labels are shown.
- In-memory Bearer session tokens on the client (never stored in `localStorage` or `sessionStorage`).
- Passwords hashed with Node `crypto.scryptSync` + per-user salt and verified with `crypto.timingSafeEqual`.
- Strict Firestore security rules deployed in `firestore.rules`.
