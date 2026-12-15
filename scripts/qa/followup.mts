// QA: does a free-text "no, rehne do" actually close an open cancel card? (1 AI message). Seeds the card via proposeChange (no AI).
import { proposeChange, resetDemo, getOpenPending } from '../../src/lib/clinic';
import { sql } from '../../src/lib/db';
const BASE = 'https://shifacare-clinic-flax.vercel.app';
await resetDemo();
const rabia = { uid: 4, role: 'patient' as const, name: 'Rabia Anwar', email: '', doctorId: null };
const [a] = await sql`select id from clinic.appointments where patient_id = 4`;
const p = await proposeChange(rabia, { action: 'cancel', appointmentId: a.id }); if (!p.ok) throw new Error('setup');
const login = await fetch(BASE + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'rabia@shifacare.example', password: 'Demo123!' }) });
const cookie = login.headers.get('set-cookie')!.split(';')[0];
const r = await fetch(BASE + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ message: 'no, rehne do' }) });
console.log((await r.text()).split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.type === 'message').map((e) => e.message.content));
console.log('pending still open after free-text refusal?', !!(await getOpenPending(4)));
await resetDemo(); await sql.end();
