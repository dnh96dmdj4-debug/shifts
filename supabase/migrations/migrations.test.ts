import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

const migrationDir = path.join(process.cwd(), "supabase", "migrations");
const migrationFiles = readdirSync(migrationDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

let db: PGlite;

beforeEach(async () => {
  db = new PGlite();
  for (const file of migrationFiles) {
    const sql = readFileSync(path.join(migrationDir, file), "utf8");
    await db.exec(sql);
  }
});

describe("supabase migrations", () => {
  it("applies all migrations to a fresh database", async () => {
    const result = await db.query<{ table_name: string }>(
      `select table_name
       from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE'
       order by table_name`,
    );

    const tables = result.rows.map((row) => row.table_name);
    expect(tables).toContain("agencies");
    expect(tables).toContain("profiles");
    expect(tables).toContain("shifts");
    expect(tables).toContain("shift_bookings");
    expect(tables).toContain("attendance");
    expect(tables).toContain("timesheets");
    expect(tables).toContain("payslips");
    expect(tables).toContain("audit_log");
  });

  it("exposes only name, slug and logo_path through agencies_public", async () => {
    const result = await db.query<{ column_name: string }>(
      `select column_name
       from information_schema.columns
       where table_schema = 'public' and table_name = 'agencies_public'
       order by ordinal_position`,
    );

    expect(result.rows.map((row) => row.column_name)).toEqual([
      "name",
      "slug",
      "logo_path",
    ]);
  });

  it("writes to audit_log when a payslip is updated", async () => {
    const agencyId = "11111111-1111-4111-8111-111111111111";
    const workerId = "22222222-2222-4222-8222-222222222222";
    const payslipId = "33333333-3333-4333-8333-333333333333";

    await db.query(`insert into auth.users (id) values ($1)`, [workerId]);
    await db.query(
      `insert into public.agencies (id, name, slug) values ($1, 'Test Agency', 'test-agency')`,
      [agencyId],
    );
    await db.query(
      `insert into public.profiles (id, agency_id, role, full_name, status)
       values ($1, $2, 'worker', 'Test Worker', 'active')`,
      [workerId, agencyId],
    );
    await db.query(
      `insert into public.payslips
         (id, agency_id, worker_id, period_start, period_end, gross, net, file_path)
       values ($1, $2, $3, '2026-01-01', '2026-01-31', 100, 80, 'test.pdf')`,
      [payslipId, agencyId, workerId],
    );

    await db.query(`update public.payslips set net = 90 where id = $1`, [payslipId]);

    const result = await db.query<{
      table_name: string;
      action: string;
      record_id: string;
    }>(`select table_name, action, record_id from public.audit_log`);

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      table_name: "payslips",
      action: "UPDATE",
      record_id: payslipId,
    });
  });

  it("allows one payslip per worker and pay period", async () => {
    const agencyId = "11111111-1111-4111-8111-111111111111";
    const workerId = "22222222-2222-4222-8222-222222222222";

    await db.query(`insert into auth.users (id) values ($1)`, [workerId]);
    await db.query(
      `insert into public.agencies (id, name, slug) values ($1, 'Test Agency', 'test-agency')`,
      [agencyId],
    );
    await db.query(
      `insert into public.profiles (id, agency_id, role, full_name, status)
       values ($1, $2, 'worker', 'Test Worker', 'active')`,
      [workerId, agencyId],
    );

    await db.query(
      `insert into public.payslips
         (agency_id, worker_id, period_start, period_end, file_path)
       values ($1, $2, '2026-01-01', '2026-01-31', 'one.pdf')`,
      [agencyId, workerId],
    );

    await expect(
      db.query(
        `insert into public.payslips
           (agency_id, worker_id, period_start, period_end, file_path)
         values ($1, $2, '2026-01-01', '2026-01-31', 'two.pdf')`,
        [agencyId, workerId],
      ),
    ).rejects.toThrow(/payslips_worker_period_unique/);
  });

  it("only allows relative notification links", async () => {
    const agencyId = "11111111-1111-4111-8111-111111111111";
    const workerId = "22222222-2222-4222-8222-222222222222";

    await db.query(`insert into auth.users (id) values ($1)`, [workerId]);
    await db.query(
      `insert into public.agencies (id, name, slug) values ($1, 'Test Agency', 'test-agency')`,
      [agencyId],
    );
    await db.query(
      `insert into public.profiles (id, agency_id, role, full_name, status)
       values ($1, $2, 'worker', 'Test Worker', 'active')`,
      [workerId, agencyId],
    );

    await db.query(
      `insert into public.notifications
         (agency_id, profile_id, type, title, body, href)
       values ($1, $2, 'message', 'Update', 'Hello', '/shifts')`,
      [agencyId, workerId],
    );

    await expect(
      db.query(
        `insert into public.notifications
           (agency_id, profile_id, type, title, body, href)
         values ($1, $2, 'message', 'Update', 'Hello', 'https://example.com')`,
        [agencyId, workerId],
      ),
    ).rejects.toThrow(/notifications_href_relative/);
  });
});
