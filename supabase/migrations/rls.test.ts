import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const migrationDir = path.join(process.cwd(), "supabase", "migrations");
const migrationFiles = readdirSync(migrationDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

let db: PGlite;

const agency1 = "10000000-0000-4000-8000-000000000001";
const agency2 = "10000000-0000-4000-8000-000000000002";
const workerA = "20000000-0000-4000-8000-000000000001";
const workerB = "20000000-0000-4000-8000-000000000002";
const admin = "20000000-0000-4000-8000-000000000003";
const supervisor = "20000000-0000-4000-8000-000000000004";
const client1 = "30000000-0000-4000-8000-000000000001";
const shift1 = "40000000-0000-4000-8000-000000000001";
const shift2 = "40000000-0000-4000-8000-000000000002";

async function actAs(profileId: string) {
  await db.query(`reset role`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [profileId]);
  await db.query(`set role authenticated`);
}

beforeEach(async () => {
  db = new PGlite();
  for (const file of migrationFiles) {
    await db.exec(readFileSync(path.join(migrationDir, file), "utf8"));
  }

  for (const id of [workerA, workerB, admin, supervisor]) {
    await db.query(`insert into auth.users (id) values ($1)`, [id]);
  }

  await db.query(
    `insert into public.agencies (id, name, slug) values
       ($1, 'Agency One', 'agency-one'),
       ($2, 'Agency Two', 'agency-two')`,
    [agency1, agency2],
  );

  await db.query(
    `insert into public.clients (id, agency_id, name) values ($1, $2, 'Client One')`,
    [client1, agency1],
  );

  await db.query(
    `insert into public.profiles (id, agency_id, role, full_name, status, client_id) values
       ($1, $2, 'worker', 'Worker A', 'active', null),
       ($3, $2, 'worker', 'Worker B', 'active', null),
       ($4, $2, 'admin', 'Admin', 'active', null),
       ($5, $2, 'supervisor', 'Supervisor', 'active', $6)`,
    [workerA, agency1, workerB, admin, supervisor, client1],
  );

  await db.query(
    `insert into public.shifts (id, agency_id, client_id, title, start_at, end_at, status) values
       ($1, $2, $3, 'Shift One', '2026-02-01 09:00:00+00', '2026-02-01 17:00:00+00', 'published'),
       ($4, $5, $3, 'Shift Two', '2026-02-01 09:00:00+00', '2026-02-01 17:00:00+00', 'published')`,
    [shift1, agency1, client1, shift2, agency2],
  );

  await db.query(
    `insert into public.payslips
       (agency_id, worker_id, period_start, period_end, gross, net, file_path)
     values ($1, $2, '2026-01-01', '2026-01-31', 100, 80, 'a.pdf')`,
    [agency1, workerA],
  );
});

afterEach(async () => {
  await db.query(`reset role`);
  await db.close();
});

describe("row level security", () => {
  it("enables RLS on every tenant table", async () => {
    const result = await db.query<{ tablename: string }>(
      `select tablename from pg_tables
       where schemaname = 'public' and not rowsecurity
       order by tablename`,
    );
    expect(result.rows).toEqual([]);
  });

  it("prevents worker A from reading worker B", async () => {
    await actAs(workerA);
    const result = await db.query<{ id: string }>(
      `select id from public.profiles where id = $1`,
      [workerB],
    );
    expect(result.rows).toEqual([]);
  });

  it("prevents agency 1 from reading agency 2 shifts", async () => {
    await actAs(workerA);
    const result = await db.query<{ id: string }>(
      `select id from public.shifts where id = $1`,
      [shift2],
    );
    expect(result.rows).toEqual([]);
  });

  it("prevents a worker from making themselves admin", async () => {
    await actAs(workerA);
    await expect(
      db.query(`update public.profiles set role = 'admin' where id = $1`, [workerA]),
    ).rejects.toThrow(/Only the owner can change role or agency_id/);
  });

  it("prevents a supervisor from reading payslips", async () => {
    await actAs(supervisor);
    const result = await db.query<{ id: string }>(`select id from public.payslips`);
    expect(result.rows).toEqual([]);
  });
});
