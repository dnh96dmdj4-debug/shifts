# Rota

Shift booking for UK staffing agencies, as an installable mobile web app (PWA). Workers book shifts, set availability, check in with a QR code and see payslips. Agency admins manage shifts, workers, clients, timesheets and payroll exports. Site supervisors confirm attendance by scanning the worker's code with their phone camera.

Stack: Next.js 14 (App Router, TypeScript), Tailwind CSS, Supabase (Postgres, Auth, Storage, Row Level Security), Resend for email, Web Push (VAPID).

## Run it locally

1. Install Node 20 or newer, then:
   ```bash
   npm install
   cp .env.example .env.local
   ```
2. Fill in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from Supabase, Project settings → API.
   - `SUPABASE_SERVICE_ROLE_KEY` from the same page. **Server only. Never commit it or prefix it with `NEXT_PUBLIC_`.**
   - `QR_SIGNING_SECRET`: run `openssl rand -hex 32`.
   - `RESEND_API_KEY` and `EMAIL_FROM` (optional locally; without Resend, Supabase's built-in reset emails are used).
   - VAPID keys for push: run `npx web-push generate-vapid-keys`. Put the public key in both `VAPID_PUBLIC_KEY` and `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
3. Create the database by applying every file in `supabase/migrations` in order. Either:
   - **Supabase CLI**: `npx supabase link --project-ref YOUR_REF` then `npx supabase db push`, or
   - **Dashboard**: open SQL editor, paste each file in `supabase/migrations` in name order and run it.
4. In Supabase → Authentication → URL configuration, set the Site URL to your app URL and add `http://localhost:3000/**` and your production URL to Redirect URLs.
5. Load demo data (two agencies, admins, five workers each, clients, supervisors, shifts):
   ```bash
   npm run seed
   ```
   It prints the demo logins. All share `SEED_PASSWORD` (default `ChangeMe-Demo-2026`).
6. `npm run dev` and open http://localhost:3000. On your phone, use your computer's local IP.

## Installing on a phone

- **Android (Chrome):** open the site, then Profile → Install app, or Chrome menu → Install app.
- **iPhone (Safari):** Share → Add to Home Screen. Push alerts on iPhone only work once installed (iOS 16.4+).

## Roles

| Role | Lands on | Can do |
| --- | --- | --- |
| Worker | `/shifts` | Book or request shifts, cancel before the cut-off, availability, QR check-in, payslips, alerts |
| Admin | `/admin` | Everything for their own agency only |
| Supervisor | `/scan` | Confirm check-in/out for workers booked at their one client site. Reads nothing else |
| Owner | `/owner` | Create agencies and invite their first admin. No access to agency data or passwords |

The first owner account: create a user in Supabase Auth, then in SQL editor run
`insert into profiles (id, role, full_name, email, status, must_change_password) values ('<user id>', 'owner', 'Your name', '<email>', 'active', false);`

## Worker logins

The agency sets each worker's login. When adding a worker (or importing a CSV with a `password` column) the admin enters the worker's email and a password of at least 8 characters and gives both to the worker. Workers sign in straight away, with no email invite. If a worker forgets, the admin sets a new password on the worker's page. Workers and supervisors have no "Forgot password" link; agency admins keep it.

## How the important parts work

- **Tenant isolation:** every agency row has `agency_id`; RLS policies use `current_agency_id()` and `app_role()` (security definer helpers). Role and agency changes are blocked by a trigger for everyone except the owner and server code.
- **No double booking:** `book_shift()` locks the shift row, checks overlaps, and confirms or waitlists. Two people tapping the last slot at once get one confirmed, one waitlisted.
- **QR check-in:** the worker's code is an HMAC-SHA256 signed token (booking, worker, in/out, 30-second expiry) refreshed every 25 seconds. The server checks the signature, expiry, the supervisor's client, the shift window (2 h before start to 2 h after end) and that check-out follows check-in. Repeat scans change nothing.
- **Hours:** (check-out − check-in) − unpaid break, rounded to the agency's rounding setting.
- **CSV export:** approved rows only; rows are marked exported with a batch id so they cannot be paid twice; batches can be downloaded again. UTF-8 with BOM, London time, formula-injection safe.
- **Files:** photos and payslips are in private buckets at `agency_id/worker_id/...`; payslips download through 60-second signed URLs.
- **Service worker:** caches static assets and an offline page only. Never personal data.

## Checks

```bash
npm run lint
npm run typecheck
npm test                         # unit tests: QR tokens, hours, CSV, time zones, validation, server-only boundary
# Database security tests (local or staging database only, never production):
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.test.sql
PSQL="psql $DATABASE_URL" supabase/tests/race.sh
```

The SQL tests prove: worker A cannot read worker B, agency 1 cannot read agency 2, a worker cannot make themselves admin, a supervisor cannot read payslips, no table has RLS disabled, `agencies_public` exposes only name, slug and logo, overlapping bookings are refused, and the last-slot race gives one confirmed and one waitlisted.

## Deploying (Vercel)

1. Import the GitHub repo in Vercel.
2. Add every variable from `.env.example` in Project → Settings → Environment Variables (separate values for Preview and Production). Set `NEXT_PUBLIC_APP_URL` to the production URL.
3. In Supabase, enable daily backups and point-in-time recovery (Pro plan), and add the Vercel URL to Auth redirect URLs.
4. Before going live: run `npm run seed` only on staging, review the privacy and terms templates, and set up a sending domain in Resend.

## Not yet included

Scheduled 2-hour shift reminders need a cron job (Vercel Cron or Supabase scheduled function) calling a reminder endpoint; Sentry error monitoring; a CI workflow; uptime monitoring; and the one-page admin and worker guides with screenshots.
