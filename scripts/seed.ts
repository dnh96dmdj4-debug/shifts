/**
 * Demo data: two agencies, each with an admin, five workers, two clients, a supervisor and sample shifts.
 * Safe to run more than once (looks up by email/slug before creating).
 *
 *   npm run seed            # uses .env.local
 *
 * All demo users share the password in SEED_PASSWORD (default: ChangeMe-Demo-2026). Never run on production.
 */
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

config({ path: '.env.local' });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local');
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed in production');
const db = createClient(url, key, { auth: { persistSession: false } });
const PASSWORD = process.env.SEED_PASSWORD ?? 'ChangeMe-Demo-2026';

async function user(email: string, profile: Record<string, unknown>) {
  const { data: existing } = await db.from('profiles').select('id').eq('email', email).maybeSingle();
  if (existing) return existing.id as string;
  const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
  let id = list?.users.find((u) => u.email === email)?.id;
  if (!id) {
    const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (error) throw error;
    id = data.user!.id;
  }
  const { error } = await db.from('profiles').upsert({ id, email, status: 'active', must_change_password: false, ...profile });
  if (error) throw error;
  if (profile.role === 'worker') await db.from('worker_details').upsert({ profile_id: id, agency_id: profile.agency_id }, { onConflict: 'profile_id' });
  return id;
}

const at = (days: number, hour: number) => {
  const d = new Date();
  d.setUTCHours(hour, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
};

const AGENCIES = [
  { name: 'Northside Staffing', slug: 'northside', domain: 'northside.test',
    workers: ['Amara Okafor', 'Daniel Price', 'Priya Shah', 'Tomasz Nowak', 'Grace Bennett'],
    clients: [['Northgate Logistics', 'Unit 4, Trafford Park, Manchester'], ['St Anne Care Home', '12 Moss Lane, Salford']] },
  { name: 'Harbour Recruitment', slug: 'harbour', domain: 'harbour.test',
    workers: ['Sofia Rossi', 'Kwame Mensah', 'Emily Clarke', 'Hassan Ali', 'Olivia Wright'],
    clients: [['Quayside Hotel', '1 Quay Street, Bristol'], ['Westpoint Distribution', 'Avonmouth Way, Bristol']] },
];

async function main() {
  await user('owner@rota.test', { role: 'owner', full_name: 'Platform owner', agency_id: null });
  for (const a of AGENCIES) {
    const { data: ag, error } = await db.from('agencies').upsert({ name: a.name, slug: a.slug }, { onConflict: 'slug' }).select('id').single();
    if (error) throw error;
    const agency_id = ag.id as string;
    await user(`admin@${a.domain}`, { role: 'admin', full_name: `${a.name} admin`, agency_id });

    const clientIds: string[] = [];
    for (const [name, address] of a.clients) {
      const { data: c } = await db.from('clients').select('id').eq('agency_id', agency_id).eq('name', name).maybeSingle();
      clientIds.push(c?.id ?? (await db.from('clients').insert({ agency_id, name, address }).select('id').single()).data!.id);
    }
    await user(`supervisor@${a.domain}`, { role: 'supervisor', full_name: `${a.clients[0][0]} supervisor`, agency_id, client_id: clientIds[0] });

    const workerIds: string[] = [];
    for (const name of a.workers) {
      const email = `${name.split(' ')[0].toLowerCase()}@${a.domain}`;
      workerIds.push(await user(email, { role: 'worker', full_name: name, agency_id, phone: '07700 900' + String(100 + workerIds.length * 37).slice(0, 3) }));
    }

    const { count } = await db.from('shifts').select('id', { count: 'exact', head: true }).eq('agency_id', agency_id);
    if (!count) {
      const shifts = [
        { title: 'Warehouse operative', client: 0, d: 0, h: Math.max(new Date().getUTCHours() - 1, 0), len: 8, slots: 4, mode: 'instant', rate: 12.6 },
        { title: 'Care assistant', client: 1, d: 1, h: 7, len: 8, slots: 2, mode: 'approval', rate: 13.2 },
        { title: 'Picker packer', client: 0, d: 2, h: 14, len: 8, slots: 6, mode: 'instant', rate: 12.21 },
        { title: 'Forklift driver', client: 0, d: 3, h: 6, len: 8, slots: 1, mode: 'approval', rate: 14.5 },
        { title: 'Night care assistant', client: 1, d: 4, h: 21, len: 10, slots: 1, mode: 'instant', rate: 14.1 },
        { title: 'Warehouse operative', client: 0, d: -2, h: 6, len: 8, slots: 4, mode: 'instant', rate: 12.6 },
      ];
      for (const s of shifts) {
        const { data: row } = await db.from('shifts').insert({
          agency_id, client_id: clientIds[s.client], title: s.title, location: a.clients[s.client][1],
          start_at: at(s.d, s.h), end_at: at(s.d, s.h + s.len), unpaid_break_minutes: 30, pay_rate: s.rate, slots: s.slots,
          booking_mode: s.mode, status: 'published',
        }).select('id, start_at, end_at').single();
        if (s.d === 0 || s.d === -2) {
          for (const w of workerIds.slice(0, 2)) {
            const { data: b } = await db.from('shift_bookings').insert({ agency_id, shift_id: row!.id, worker_id: w, status: 'confirmed' }).select('id').single();
            if (s.d === -2) {
              const inAt = new Date(new Date(row!.start_at).getTime() - 3 * 60000).toISOString();
              const outAt = new Date(new Date(row!.end_at).getTime() + 4 * 60000).toISOString();
              await db.from('attendance').insert({ agency_id, booking_id: b!.id, checked_in_at: inAt, checked_out_at: outAt });
              await db.from('timesheets').insert({ agency_id, booking_id: b!.id, hours: 7.62, status: 'pending' });
            }
          }
        }
        if (s.mode === 'approval') await db.from('shift_bookings').insert({ agency_id, shift_id: row!.id, worker_id: workerIds[2], status: 'pending' });
      }
      for (const w of workerIds) {
        await db.from('availability').upsert([1, 2, 3, 4, 5].map((weekday) => ({ agency_id, worker_id: w, weekday, period: 'morning' })), { onConflict: 'worker_id,weekday,period' });
      }
    }
    console.log(`Seeded ${a.name}: admin@${a.domain}, supervisor@${a.domain}, workers ${a.workers.map((n) => n.split(' ')[0].toLowerCase()).join(', ')}@${a.domain}`);
  }
  console.log(`Owner: owner@rota.test. Password for all demo accounts: ${PASSWORD}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
