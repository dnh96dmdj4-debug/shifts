# Rota

Rota is a multi-agency shift platform for UK staffing agencies (working name). It supports agency admins, workers, and site supervisors with role-based access, QR check-in, timesheets, and payslips.

This repository is being built step by step. Steps 1–16 are complete.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase (Postgres, Auth, Storage, RLS) — London region
- Vitest + Testing Library
- ESLint + Prettier

## Local setup

### 1. Prerequisites

- Node.js 20+ (recommended: Node 22)
- npm

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example file and fill in values:

```bash
cp .env.example .env.local
```

Required variables:

- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/public key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (**server-only, never expose to browser**)
- `QR_SIGNING_SECRET` — long random secret for QR check-in tokens
- `RESEND_API_KEY` — Resend email API key
- `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` — Web Push VAPID keys
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` — public VAPID key exposed to the browser

Do not commit `.env.local` or any real secrets.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start local dev server
- `npm run build` — production build
- `npm run start` — run production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript type check
- `npm run test` — Vitest tests
- `npm run format` — Prettier write
- `npm run format:check` — Prettier check
- `npm run db:types` — regenerate `lib/supabase/database.types.ts` from SQL migrations
- `npm run db:seed` — load reusable demo agencies, workers, clients and shifts
- `npm run push:keys` — generate a VAPID key pair for Web Push

## Project structure

```text
app/
  (admin)/        # Admin area (desktop-first)
  (auth)/         # Sign-in / password flows
  (supervisor)/   # Supervisor scan-only flow (mobile-first)
  (worker)/       # Worker app (mobile-first)
components/
  ui/             # Small design system (Button, Input, Card, Tag, Table, Toast, Tabs)
  pwa/            # PWA client helpers
lib/
  csv/            # CSV helpers (export-safe)
  qr/             # QR token signing/verification (server-side)
  supabase/       # Supabase clients (browser, server, server-only admin)
  validation/     # Shared zod schemas
public/
  icons/          # PWA icons
  sw.js           # Offline shell, push messages and notification clicks
supabase/
  migrations/     # SQL migrations (Step 2+)
```

## Supabase clients

- `lib/supabase/browser.ts` — browser client using public anon key.
- `lib/supabase/server.ts` — server client using cookies (SSR / server actions / route handlers).
- `lib/supabase/admin.ts` — **server-only** service-role client. It imports `server-only` and must never be imported from client components.
- `lib/supabase/database.types.ts` — generated TypeScript types from the SQL schema.

## Database schema (Step 2)

Migrations live in `supabase/migrations/`:

- `0001_types.sql` — enums and local test roles
- `0002_tables.sql` — all tenant tables with `agency_id`, keys, and constraints
- `0003_indexes_view.sql` — indexes and the `agencies_public` view
- `0004_triggers.sql` — `updated_at` maintenance and audit triggers
- `0005_rls.sql` — tenant and role policies
- `0006_storage.sql` — private worker, payslip and logo buckets
- `0007_payslip_unique.sql` — one payslip per worker and period
- `0008_notification_href.sql` — constrained relative notification links

Tests apply every migration to a fresh PGlite database, verify `agencies_public` exposes only `name`, `slug`, and `logo_path`, and verify audit logging on payslip updates.

## Row Level Security (Step 3)

`0005_rls.sql` enables RLS on every tenant table and adds `current_agency_id()` / `current_role()` helpers. Workers can only access their own data and published shifts in their agency; admins are scoped to their agency; supervisors have no direct table reads; the owner role has no direct read access. Triggers block role/agency changes and restrict worker profile updates to safe fields. `rls.test.ts` proves cross-tenant, cross-worker, role escalation, and supervisor isolation.

## Authentication (Step 4)

Auth screens live in `app/(auth)`: agency picker, worker/admin/supervisor login, forgot/reset password, and forced set-new-password. `proxy.ts` enforces role-based route access and redirects unauthenticated users to the right login. Login errors are generic and attempts are rate limited. The chosen agency is remembered in local storage and a matching cookie so the server can verify it.

## Owner tools and seed data (Step 5)

The owner-only page `/owner` creates an agency and invites its first admin. The owner never sees or sets a password; the invite link is generated server-side and sent with Resend. `npm run db:seed` loads two demo agencies, each with an admin, five workers, two clients and sample shifts. The seed uses deterministic IDs so it can be run repeatedly.

## Admin workers (Step 6)

`/admin/workers` provides searchable worker management: add, edit, suspend/reactivate, resend invites, CSV import with preview/error report, and private photo upload at `agency_id/worker_id/photo`. Worker creation runs in a server action: it creates the Auth user with a temporary password, profile, worker details, forces a password change, generates an invite link, and sends it with Resend. The temporary password is never displayed or stored after sending.

## Clients and supervisors (Step 7)

`/admin/clients` manages client sites and their active status. `/admin/supervisors` creates site supervisors with a client assignment, resets their password, and suspends/reactivates them. Supervisor creation validates that the client belongs to the admin's agency, so a supervisor can never be attached to another tenant.

## Shifts (Step 8)

`/admin/shifts` lists shifts with booking counts and status. Admins can create, edit, publish/unpublish, cancel and duplicate shifts. Shift times are entered in UK local time and converted to UTC with `lib/time/london.ts`, so daylight saving is handled correctly. All writes verify the client belongs to the admin's agency.

## Worker shift app (Step 9)

The mobile-first worker area has a bottom navigation bar. `/shifts` shows booked and available shifts; instant bookings are confirmed straight away and approval bookings become pending. Workers can cancel a booking before the shift starts, and `/availability` stores recurring morning/afternoon/night slots. All worker actions verify the worker's agency, shift status and slot capacity server-side.

## QR check-in (Step 10)

Workers get a locally generated QR code from `/api/qr`; it rotates every 30 seconds and carries a short-lived HMAC-signed token. Supervisors scan or paste the code at `/scan`. Check-in and check-out are accepted only for an active booking at the supervisor's own client during the shift window. Check-out creates a pending timesheet with hours net of unpaid breaks and the agency's rounding rule.

## Timesheets (Step 11)

`/admin/timesheets` lists timesheets with worker, client, shift, check-in/out times and status. Admins can adjust hours, which marks attendance as adjusted and returns the timesheet to pending, then approve it. Approved timesheets can be exported as CSV from `/api/timesheets/export`; export records an `export_batch_id` and sets status to exported. Workers see their hours and status under Check-in.

## Payslips (Step 12)

Admins upload PDF payslips at `/admin/payslips` with worker, pay period, gross and net pay. Files go to a private `payslips` bucket at `agency_id/worker_id/period_start_period_end.pdf`, capped at 5 MB. One payslip is allowed per worker and period. Workers see only their own payslips and open each via a one-hour signed URL generated on the server.

## Web Push (Step 13)

Workers can turn notifications on from `/profile`. The service worker shows push messages and opens the linked page on click. Admins can send an agency-wide message from `/admin/notifications`. The app also stores notifications in the database and sends them automatically when a shift is published, a worker books, a timesheet is approved, or a payslip is uploaded.

Generate VAPID keys with `npm run push:keys` and set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, and `NEXT_PUBLIC_APP_URL`.

## PWA (Step 14)

- Manifest: `app/manifest.ts`
- Service worker: `public/sw.js` caches only the offline shell and safe static assets
- Offline page: `/offline`
- Install prompt: shown in worker and admin layouts when the browser supports it

No authenticated pages, API responses, or personal data are cached.

## Admin operations (Step 15)

- Dashboard at `/admin` shows active workers, published shifts, pending bookings, and pending timesheets.
- Shift detail pages show bookings; admins can confirm or decline pending approval requests.
- Audit log at `/admin/audit` shows recent sensitive changes recorded by database triggers.

## Production readiness (Step 16)

- Accessible error, global error and 404 pages give users a clear recovery path. A health check is available at `/api/health`.
- `app/robots.ts` tells search engines not to index this private app.
- Production responses include security headers: a Content Security Policy, `nosniff`, a strict referrer policy, a restrictive permissions policy and frame denial. The CSP allows Supabase origins and is omitted in development to avoid breaking local tooling.
- Deploy to Vercel with the project's environment variables set. Supabase should remain in the London region. Run the full check suite and apply all SQL migrations before the first release.

## Security notes

- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.
- Privileged actions must run in server actions or route handlers.
- Validate all input with zod.
- RLS and tenant isolation are implemented in Step 2/3.
