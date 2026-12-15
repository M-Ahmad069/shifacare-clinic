// Applies db/schema.sql and loads the seed data. Usage: node --env-file=.env.local scripts/db-setup.mjs
import postgres from 'postgres';
import { readFileSync } from 'node:fs';
const sql = postgres(process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL);
await sql.unsafe(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
await sql`select clinic.reset_demo()`;
console.log(await sql`select d.name doctor, u.name patient, a.start_at::text, a.status from clinic.appointments a join clinic.doctors d on d.id=a.doctor_id join clinic.users u on u.id=a.patient_id order by a.id`);
await sql.end();
