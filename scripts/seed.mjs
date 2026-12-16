import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

function loadEnv() {
  try {
    const text = readFileSync(".env.local", "utf8");
    for (const line of text.split("\n")) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
      }
    }
  } catch {
    // Rely on process.env when .env.local is absent.
  }
}

loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function id(label) {
  const hash = createHash("sha256").update(`rota-seed:${label}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

const DEMO_PASSWORD = "DemoPassword123!";

const agencies = [
  { label: "one", name: "North London Staffing", slug: "demo-one" },
  { label: "two", name: "South Coast Staffing", slug: "demo-two" },
];

const workers = [
  "Amelia Hart",
  "Ben Carter",
  "Chloe Price",
  "Daniel Shaw",
  "Emma Willis",
];

async function upsertUser(userId, email, fullName) {
  const { error } = await supabase.auth.admin.createUser({
    id: userId,
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error && !/already registered|already exists/i.test(error.message)) {
    throw new Error(`Could not create ${email}: ${error.message}`);
  }
}

for (const agency of agencies) {
  const agencyId = id(`agency:${agency.label}`);
  const adminId = id(`admin:${agency.label}`);
  const adminEmail = `admin@${agency.slug}.test`;

  await upsertUser(adminId, adminEmail, `${agency.name} Admin`);

  await supabase.from("agencies").upsert(
    {
      id: agencyId,
      name: agency.name,
      slug: agency.slug,
      active: true,
      timezone: "Europe/London",
      rounding_minutes: 15,
    },
    { onConflict: "slug" },
  );

  await supabase.from("profiles").upsert({
    id: adminId,
    agency_id: agencyId,
    role: "admin",
    full_name: `${agency.name} Admin`,
    status: "active",
    must_change_password: false,
  });

  const clientIds = [id(`client:${agency.label}:1`), id(`client:${agency.label}:2`)];
  await supabase.from("clients").upsert(
    [
      {
        id: clientIds[0],
        agency_id: agencyId,
        name: "Central Clinic",
        address: "1 High Street, London",
        active: true,
      },
      {
        id: clientIds[1],
        agency_id: agencyId,
        name: "Riverside Care Home",
        address: "2 River Road, London",
        active: true,
      },
    ],
    { onConflict: "id" },
  );

  for (const [index, name] of workers.entries()) {
    const workerId = id(`worker:${agency.label}:${index}`);
    const email = `worker${index + 1}@${agency.slug}.test`;
    await upsertUser(workerId, email, name);
    await supabase.from("profiles").upsert({
      id: workerId,
      agency_id: agencyId,
      role: "worker",
      full_name: name,
      phone: `07700 900${String(index + 1).padStart(3, "0")}`,
      status: "active",
      must_change_password: false,
    });
    await supabase.from("worker_details").upsert({
      profile_id: workerId,
      agency_id: agencyId,
      address: `${index + 1} Demo Street, London`,
      notes: "Demo worker",
    });
  }

  await supabase.from("shifts").upsert(
    [
      {
        id: id(`shift:${agency.label}:1`),
        agency_id: agencyId,
        client_id: clientIds[0],
        title: "Support worker",
        location: "Central Clinic",
        start_at: "2026-12-20T09:00:00Z",
        end_at: "2026-12-20T17:00:00Z",
        unpaid_break_minutes: 30,
        pay_rate: 15.5,
        slots: 3,
        booking_mode: "instant",
        status: "published",
      },
      {
        id: id(`shift:${agency.label}:2`),
        agency_id: agencyId,
        client_id: clientIds[1],
        title: "Care assistant",
        location: "Riverside Care Home",
        start_at: "2026-12-21T07:00:00Z",
        end_at: "2026-12-21T15:00:00Z",
        unpaid_break_minutes: 30,
        pay_rate: 16,
        slots: 2,
        booking_mode: "approval",
        status: "published",
      },
    ],
    { onConflict: "id" },
  );

  console.log(`Seeded ${agency.name}`);
}

console.log("Seed complete. Re-running is safe.");
