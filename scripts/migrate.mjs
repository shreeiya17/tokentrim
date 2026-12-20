import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Run: node --env-file=.env.local scripts/migrate.mjs");
  process.exit(1);
}
const sql = neon(url);

await sql`create table if not exists reports (
  id text primary key,
  created_at timestamptz not null default now(),
  savings_monthly double precision not null,
  payload jsonb not null
)`;
await sql`create table if not exists leads (
  id bigserial primary key,
  report_id text not null references reports(id) on delete cascade,
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null default 'report',
  wants_call boolean not null default false,
  created_at timestamptz not null default now()
)`;
await sql`create index if not exists leads_report_idx on leads(report_id)`;
console.log("tables ready: reports, leads");
