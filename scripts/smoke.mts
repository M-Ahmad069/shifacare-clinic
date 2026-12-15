// Backend smoke test of the judge scenarios (no AI). Usage: npx tsx --env-file=.env.local scripts/smoke.mts
import assert from 'node:assert/strict';
import { checkSlot, confirmPending, declinePending, getMyAppointments, proposeChange, resetDemo, listAppointments, getChangeLog } from '../src/lib/clinic';
import { relativeCalendar } from '../src/lib/dates';
import { sql } from '../src/lib/db';
import type { Session } from '../src/lib/types';

const bilal: Session = { uid: 2, role: 'patient', name: 'Bilal Hassan', email: 'bilal@shifacare.example', doctorId: null };
const hira: Session = { uid: 5, role: 'patient', name: 'Hira Siddiqui', email: 'hira@shifacare.example', doctorId: null };
const find = (w: string) => relativeCalendar().find((r) => r.words.includes(w))!.date;

await resetDemo();
assert.equal(find('kal'), '2026-12-16'); assert.equal(find('parson'), '2026-12-17');
assert.equal(find('Friday'), '2026-12-18'); assert.equal(find('Saturday'), '2026-12-19');
assert.equal(find('next Monday'), '2026-12-21'); assert.equal(find('next Tuesday'), '2026-12-22');

// Test 1: reschedule with confirmation
const [appt] = await getMyAppointments(bilal.uid);
const p = await proposeChange(bilal, { action: 'reschedule', appointmentId: appt.id, date: '2026-12-18', time: '11:00' });
assert.ok(p.ok, JSON.stringify(p)); if (!p.ok) throw 0;
console.log('card:', p.card.question);
assert.equal((await getMyAppointments(bilal.uid))[0].date, '2026-12-17', 'nothing changes before confirm');
const c = await confirmPending(bilal, p.card.pendingId); assert.ok(c.ok, JSON.stringify(c));
assert.equal((await getMyAppointments(bilal.uid))[0].date, '2026-12-18');
assert.ok((await confirmPending(bilal, p.card.pendingId)).ok === false, 'cannot confirm twice');

// Test 2: reception sees it + history
const all = await listAppointments();
assert.ok(all.some((a) => a.patientName === 'Bilal Hassan' && a.date === '2026-12-18' && a.time === '11:00'));
console.log('history:', (await getChangeLog())[0].text);

// Test 3: double booking blocked with alternatives
const t = await proposeChange(hira, { action: 'book', doctor: 'nadia', date: '2026-12-18', time: '11:00' });
assert.ok(!t.ok && t.code === 'TAKEN'); if (t.ok) throw 0;
console.log('taken:', t.message, t.alternatives.map((a) => a.label));
const alt = await proposeChange(hira, { action: 'book', doctor: 'nadia', date: t.alternatives[0].date, time: t.alternatives[0].time });
assert.ok(alt.ok); if (!alt.ok) throw 0;
await declinePending(hira, alt.card.pendingId);
assert.equal((await getMyAppointments(hira.uid)).length, 0, 'decline books nothing');

// Race: two pending proposals for the same slot, only one can win
const r1 = await proposeChange(hira, { action: 'book', doctor: 'nadia', date: '2026-12-21', time: '10:00' });
const r2 = await proposeChange({ ...bilal }, { action: 'book', doctor: 'nadia', date: '2026-12-21', time: '10:00' });
if (!r1.ok || !r2.ok) throw new Error('race setup');
const [a1, a2] = await Promise.all([confirmPending(hira, r1.card.pendingId), confirmPending(bilal, r2.card.pendingId)]);
assert.equal([a1.ok, a2.ok].filter(Boolean).length, 1, 'exactly one wins the race');

// Test 4 edge cases
const sat = await checkSlot(1, '2026-12-19', '11:00'); assert.ok(!sat.ok && sat.code === 'CLINIC_CLOSED'); console.log('sat:', !sat.ok && sat.message, !sat.ok && sat.alternatives[0]?.label);
const tue = await checkSlot(2, '2026-12-22', '16:00'); assert.ok(!tue.ok && tue.code === 'DOCTOR_OFF'); console.log('tue:', !tue.ok && tue.message, !tue.ok && tue.alternatives.map(a=>a.label));
const late = await checkSlot(1, '2026-12-18', '13:00'); assert.ok(!late.ok && late.code === 'OUTSIDE_HOURS');
const ok1230 = await checkSlot(1, '2026-12-18', '12:30'); assert.ok(ok1230.ok);
const past = await checkSlot(1, '2026-12-14', '11:00'); assert.ok(!past.ok && past.code === 'PAST');
const odd = await checkSlot(1, '2026-12-18', '11:15'); assert.ok(!odd.ok && odd.code === 'BAD_SLOT');
// Privacy: Hira cannot touch Bilal's appointment
const steal = await proposeChange(hira, { action: 'cancel', appointmentId: appt.id }); assert.ok(!steal.ok && steal.code === 'NOT_FOUND');

await resetDemo();
console.log('ALL BACKEND CHECKS PASSED');
await sql.end();
