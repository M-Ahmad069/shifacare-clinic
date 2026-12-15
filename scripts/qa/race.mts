// QA race: 4 patients propose + confirm the same slot concurrently -> exactly one wins; same pending confirmed 5x concurrently -> one booking.
// Usage: npx tsx --env-file=.env.local scripts/qa/race.mts   (writes to the DB in .env.local; resets afterwards)
import assert from 'node:assert/strict';
import { confirmPending, proposeChange, resetDemo, listAppointments } from '../../src/lib/clinic';
import { sql } from '../../src/lib/db';
import type { Session } from '../../src/lib/types';

const u = (uid: number, name: string): Session => ({ uid, role: 'patient', name, email: '', doctorId: null });
const ps = [u(2, 'Bilal'), u(3, 'Usama'), u(4, 'Rabia'), u(5, 'Hira')];
await resetDemo();
const props = await Promise.all(ps.map((p) => proposeChange(p, { action: 'book', doctor: 'nadia', date: '2026-12-22', time: '10:00' })));
// proposeChange supersedes only the same user's older ones, so all 4 stay pending
assert.ok(props.every((p) => p.ok), 'all proposals ok (slot free at proposal time)');
const res = await Promise.all(props.map((p, i) => p.ok ? confirmPending(ps[i], p.card.pendingId) : null));
const wins = res.filter((r) => r?.ok).length;
console.log('race winners:', wins, res.map((r) => (r?.ok ? 'ok' : (r as any)?.code)));
const booked = (await listAppointments({ doctorId: 1, date: '2026-12-22' })).filter((a) => a.status === 'BOOKED' && a.time === '10:00');
console.log('rows in DB for slot:', booked.length);
assert.equal(wins, 1); assert.equal(booked.length, 1);

// same pending id confirmed concurrently
await resetDemo();
const p = await proposeChange(ps[3], { action: 'book', doctor: 'kashif', date: '2026-12-23', time: '15:00' });
if (!p.ok) throw new Error('setup');
const r5 = await Promise.all(Array.from({ length: 5 }, () => confirmPending(ps[3], p.card.pendingId)));
console.log('same-id x5:', r5.map((r) => (r.ok ? 'ok' : r.code)));
const k = (await listAppointments({ doctorId: 2, date: '2026-12-23' })).filter((a) => a.status === 'BOOKED');
assert.equal(r5.filter((r) => r.ok).length, 1); assert.equal(k.length, 1);

// IDOR: Hira confirms Bilal's pending
await resetDemo();
const b = await proposeChange(ps[0], { action: 'book', doctor: 'nadia', date: '2026-12-24', time: '10:00' });
if (!b.ok) throw new Error('setup');
const idor = await confirmPending(ps[3], b.card.pendingId);
console.log('IDOR confirm by other user:', idor.ok ? 'OK(!!)' : idor.code);
assert.ok(!idor.ok);
assert.equal((await listAppointments({ doctorId: 1, date: '2026-12-24' })).length, 0);
await resetDemo();
console.log('RACE/IDOR CHECKS PASSED');
await sql.end();
