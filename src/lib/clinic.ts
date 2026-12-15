// Booking rules live here, not in the AI. Every write re-validates inside a transaction and the
// partial unique index (doctor_id, start_at) WHERE status='BOOKED' is the final guard against double booking.
import { sql } from './db';
import { CLINIC_TODAY, SLOT_MINUTES } from './config';
import { addDays, formatLong, formatShort, isoWeekday, isPast, splitStart, toMin, toTime } from './dates';
import type {
  Appointment, Card, ChangeLogEntry, ConfirmCard, Doctor, DoctorSlug, PendingPayload, Problem, ProblemCode, Session, Slot,
} from './types';

type Tx = typeof sql;
const START = `to_char(a.start_at, 'YYYY-MM-DD HH24:MI')`;
const PENDING_TTL_MIN = 30;

// ---------- doctors ----------

let doctorCache: Doctor[] | null = null;
export async function getDoctors(): Promise<Doctor[]> {
  if (doctorCache) return doctorCache;
  const rows = await sql<Doctor[]>`
    select id, slug, name, speciality, work_days as "workDays", start_min as "startMin", end_min as "endMin"
    from clinic.doctors order by id`;
  return (doctorCache = rows.map((r) => ({ ...r, workDays: r.workDays.map(Number) })));
}
export async function getDoctor(idOrSlug: number | string) {
  return (await getDoctors()).find((d) => d.id === idOrSlug || d.slug === idOrSlug) ?? null;
}

const DAY = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const doctorHours = (d: Doctor) =>
  `${d.workDays.map((w) => DAY[w]).join(', ')}, ${toTime(d.startMin)} - ${toTime(d.endMin)} (last slot ${toTime(d.endMin - SLOT_MINUTES)})`;
export const shortName = (d: Doctor) => d.name.split(' ').slice(0, 2).join(' '); // "Dr. Nadia"

// ---------- slots ----------

function slotTimes(d: Doctor) {
  const out: string[] = [];
  for (let m = d.startMin; m + SLOT_MINUTES <= d.endMin; m += SLOT_MINUTES) out.push(toTime(m));
  return out;
}

async function bookedTimes(doctorId: number, date: string, tx: Tx = sql) {
  const rows = await tx<{ time: string; id: number }[]>`
    select to_char(start_at, 'HH24:MI') as time, id from clinic.appointments
    where doctor_id = ${doctorId} and status = 'BOOKED' and start_at::date = ${date}::date`;
  return rows;
}

/** Free future slots for one doctor on one date (empty when the doctor does not work that day). */
export async function getFreeSlots(doctorId: number, date: string, tx: Tx = sql): Promise<Slot[]> {
  const d = await getDoctor(doctorId);
  if (!d || !d.workDays.includes(isoWeekday(date))) return [];
  const taken = new Set((await bookedTimes(doctorId, date, tx)).map((r) => r.time));
  return slotTimes(d)
    .filter((t) => !taken.has(t) && !isPast(date, t))
    .map((time) => ({ date, time, label: formatLong(date, time) }));
}

/**
 * Nearest free slots. If the requested day still has room: the slots closest to the requested time that day.
 * Otherwise: one slot (closest to the requested time) on each of the nearest working days either side, in date order.
 */
export async function nearestFreeSlots(doctorId: number, date: string, time?: string, limit = 3, tx: Tx = sql): Promise<Slot[]> {
  const byTime = (s: Slot[]) => (time ? [...s].sort((a, b) => Math.abs(toMin(a.time) - toMin(time)) - Math.abs(toMin(b.time) - toMin(time))) : s);
  const start = date < CLINIC_TODAY ? CLINIC_TODAY : date;
  const sameDay = byTime(await getFreeSlots(doctorId, start, tx));
  if (sameDay.length) return sameDay.slice(0, limit).sort((a, b) => a.time.localeCompare(b.time));

  const out: Slot[] = [];
  for (let i = 1; i <= 21 && out.length < limit; i++) {
    for (const day of [addDays(start, i), addDays(start, -i)]) {
      if (day < CLINIC_TODAY || out.length >= limit) continue;
      const [best] = byTime(await getFreeSlots(doctorId, day, tx));
      if (best) out.push(best);
    }
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

// ---------- validation ----------

const problem = (code: ProblemCode, message: string, alternatives: Slot[] = []): Problem => ({ ok: false, code, message, alternatives });

/**
 * Checks a doctor/date/time against every rule. `ignoreAppointmentId` lets a reschedule
 * ignore the patient's own current booking. Returns alternatives for every recoverable failure.
 */
export async function checkSlot(
  doctorId: number, date: string, time: string,
  opts: { patientId?: number; ignoreAppointmentId?: number; tx?: Tx } = {},
): Promise<{ ok: true } | Problem> {
  const tx = opts.tx ?? sql;
  const d = await getDoctor(doctorId);
  if (!d) return problem('UNKNOWN_DOCTOR', 'I could not find that doctor. We have Dr. Nadia Rehman (General Physician), Dr. Kashif Mir (Dentist) and Dr. Amna Farooq (Paediatrician).');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return problem('BAD_DATE', 'That date is not valid.');
  if (!/^\d{2}:\d{2}$/.test(time)) return problem('BAD_SLOT', 'That time is not valid.');

  const wd = isoWeekday(date);
  const alts = () => nearestFreeSlots(d.id, date, time, 3, tx);
  if (isPast(date, time)) return problem('PAST', `${formatLong(date, time)} is in the past.`, await nearestFreeSlots(d.id, CLINIC_TODAY, undefined, 3, tx));
  if (wd >= 6) return problem('CLINIC_CLOSED', `The clinic is closed on ${formatLong(date)} (closed on Saturdays and Sundays).`, await alts());
  if (!d.workDays.includes(wd)) return problem('DOCTOR_OFF', `${d.name} does not work on ${formatLong(date).split(' ')[0]}s. ${d.name} works ${doctorHours(d)}.`, await alts());
  const m = toMin(time);
  if (m % SLOT_MINUTES !== 0) return problem('BAD_SLOT', `Appointments start on the hour or half hour (e.g. 11:00, 11:30).`, await alts());
  if (m < d.startMin || m > d.endMin - SLOT_MINUTES) return problem('OUTSIDE_HOURS', `${time} is outside ${d.name}'s hours. ${d.name} works ${doctorHours(d)}.`, await alts());

  const booked = await bookedTimes(d.id, date, tx);
  const clash = booked.find((b) => b.time === time);
  if (clash && clash.id === opts.ignoreAppointmentId) return problem('SAME_SLOT', `Your appointment is already at ${formatLong(date, time)}.`);
  if (clash) return problem('TAKEN', `Sorry, ${formatLong(date, time)} with ${d.name} is already booked.`, await alts());

  if (opts.patientId) {
    const [busy] = await tx`
      select 1 from clinic.appointments where patient_id = ${opts.patientId} and status = 'BOOKED'
      and start_at = ${`${date} ${time}`}::timestamp and id is distinct from ${opts.ignoreAppointmentId ?? null}`;
    if (busy) return problem('PATIENT_BUSY', `You already have another appointment at ${formatLong(date, time)}.`, await alts());
  }
  return { ok: true };
}

// ---------- appointments ----------

type Row = { id: number; doctorId: number; doctorName: string; speciality: string; patientId: number; patientName: string; start: string; status: 'BOOKED' | 'CANCELLED'; reason: string | null };
const toAppt = (r: Row, withPatient: boolean): Appointment => ({
  id: r.id, doctorId: r.doctorId, doctorName: r.doctorName, speciality: r.speciality, patientId: r.patientId,
  ...(withPatient ? { patientName: r.patientName } : {}),
  ...splitStart(r.start), status: r.status, reason: r.reason,
});

async function queryAppointments(where: { patientId?: number; doctorId?: number; date?: string; id?: number }, tx: Tx = sql) {
  return tx<Row[]>`
    select a.id, a.doctor_id as "doctorId", d.name as "doctorName", d.speciality, a.patient_id as "patientId",
           u.name as "patientName", ${tx.unsafe(START)} as start, a.status, a.reason
    from clinic.appointments a join clinic.doctors d on d.id = a.doctor_id join clinic.users u on u.id = a.patient_id
    where true
      ${where.patientId ? tx`and a.patient_id = ${where.patientId}` : tx``}
      ${where.doctorId ? tx`and a.doctor_id = ${where.doctorId}` : tx``}
      ${where.date ? tx`and a.start_at::date = ${where.date}::date` : tx``}
      ${where.id ? tx`and a.id = ${where.id}` : tx``}
    order by a.start_at, a.id`;
}

/** The logged-in patient's own appointments (never anyone else's). */
export async function getMyAppointments(patientId: number) {
  return (await queryAppointments({ patientId })).map((r) => toAppt(r, false));
}

/** Reception / doctor view. */
export async function listAppointments(filter: { doctorId?: number; date?: string } = {}) {
  return (await queryAppointments(filter)).map((r) => toAppt(r, true));
}

export async function getChangeLog(appointmentId?: number): Promise<ChangeLogEntry[]> {
  const rows = await sql<{ id: number; appointmentId: number; action: ChangeLogEntry['action']; oldStart: string | null; newStart: string | null; byRole: string; byName: string | null; at: string }[]>`
    select c.id, c.appointment_id as "appointmentId", c.action,
           to_char(c.old_start, 'YYYY-MM-DD HH24:MI') as "oldStart", to_char(c.new_start, 'YYYY-MM-DD HH24:MI') as "newStart",
           c.by_role as "byRole", u.name as "byName", to_char(c.at at time zone 'Asia/Karachi', 'YYYY-MM-DD HH24:MI') as at
    from clinic.change_log c left join clinic.users u on u.id = c.by_user_id
    ${appointmentId ? sql`where c.appointment_id = ${appointmentId}` : sql``}
    order by c.at desc, c.id desc`;
  const fmt = (s: string | null) => (s ? formatShort(s.slice(0, 10), s.slice(11, 16)) : '');
  return rows.map((r) => ({
    ...r,
    text:
      r.action === 'RESCHEDULED' ? `Rescheduled from ${fmt(r.oldStart)} to ${fmt(r.newStart)} by ${r.byRole}`
      : r.action === 'CANCELLED' ? `Cancelled (was ${fmt(r.oldStart)}) by ${r.byRole}`
      : `Booked for ${fmt(r.newStart)} by ${r.byRole}`,
  }));
}

// ---------- proposals (nothing is written to appointments here) ----------

/** "Thu 17 Dec 2026, 11:00" */
const labelOf = (start: string) => { const { date, time } = splitStart(start); return `${formatShort(date)} ${date.slice(0, 4)}, ${time}`; };

type ProposeInput =
  | { action: 'book'; doctor: DoctorSlug | number; date: string; time: string; reason?: string | null }
  | { action: 'reschedule'; appointmentId: number; date: string; time: string; doctor?: DoctorSlug | number }
  | { action: 'cancel'; appointmentId: number };

/**
 * Validates a requested change for the logged-in patient and stores it as a PENDING action.
 * Returns a confirmation card; the change only happens when the patient presses Confirm.
 */
export async function proposeChange(session: Session, input: ProposeInput): Promise<{ ok: true; card: ConfirmCard } | Problem> {
  let payload: PendingPayload;
  let doctor: Doctor | null;
  let question: string;
  let oldLabel: string | null = null;
  let newLabel: string | null = null;

  if (input.action === 'book') {
    doctor = await getDoctor(input.doctor);
    if (!doctor) return problem('UNKNOWN_DOCTOR', 'I could not find that doctor.');
    const check = await checkSlot(doctor.id, input.date, input.time, { patientId: session.uid });
    if (!check.ok) return check;
    const start = `${input.date} ${input.time}`;
    payload = { action: 'book', doctorId: doctor.id, start, reason: input.reason ?? null };
    newLabel = labelOf(start);
    question = `${formatLong(input.date, input.time)} with ${doctor.name} is free. Book this appointment?`;
  } else {
    const [row] = await queryAppointments({ id: input.appointmentId, patientId: session.uid });
    if (!row || row.status !== 'BOOKED') return problem('NOT_FOUND', 'I could not find that appointment among your booked appointments.');
    doctor = (await getDoctor(input.action === 'reschedule' && input.doctor ? input.doctor : row.doctorId))!;
    if (!doctor) return problem('UNKNOWN_DOCTOR', 'I could not find that doctor.');
    oldLabel = labelOf(row.start);
    const old = splitStart(row.start);
    if (input.action === 'cancel') {
      payload = { action: 'cancel', appointmentId: row.id, doctorId: row.doctorId, oldStart: row.start };
      question = `Cancel your appointment with ${row.doctorName} on ${formatLong(old.date, old.time)}?`;
    } else {
      const check = await checkSlot(doctor.id, input.date, input.time, { patientId: session.uid, ignoreAppointmentId: doctor.id === row.doctorId ? row.id : undefined });
      if (!check.ok) return check;
      const start = `${input.date} ${input.time}`;
      payload = { action: 'reschedule', appointmentId: row.id, doctorId: doctor.id, oldStart: row.start, start };
      newLabel = labelOf(start);
      question = `${input.time} on ${formatLong(input.date)} is free. Move your appointment with ${doctor.name} from ${formatLong(old.date, old.time)} to ${formatLong(input.date, input.time)}?`;
    }
  }

  // Only one open proposal per patient: a new one supersedes older ones.
  await sql`update clinic.pending_actions set status = 'EXPIRED' where user_id = ${session.uid} and status = 'PENDING'`;
  await sql`
    update clinic.chat_messages set card = jsonb_set(card, '{status}', '"EXPIRED"')
    where user_id = ${session.uid} and card->>'kind' = 'confirm' and card->>'status' = 'PENDING'`;
  const [p] = await sql<{ id: string }[]>`
    insert into clinic.pending_actions (user_id, payload) values (${session.uid}, ${sql.json(payload)}) returning id`;
  return { ok: true, card: { kind: 'confirm', pendingId: p.id, action: payload.action, doctorName: doctor.name, oldLabel, newLabel, question, status: 'PENDING' } };
}

async function setCardStatus(tx: Tx, userId: number, pendingId: string, status: ConfirmCard['status']) {
  await tx`
    update clinic.chat_messages set card = jsonb_set(card, '{status}', ${sql.json(status)})
    where user_id = ${userId} and card->>'pendingId' = ${pendingId}`;
}

/** Confirm button. Re-validates and writes atomically. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function confirmPending(session: Session, pendingId: string): Promise<{ ok: true; message: string; appointments: Appointment[] } | Problem> {
  if (!UUID.test(pendingId)) return problem('NOT_FOUND', 'That request was not found.');
  try {
    const message = await sql.begin(async (trx) => {
      const tx = trx as unknown as Tx;
      const [p] = await tx<{ payload: PendingPayload; status: string; age: number }[]>`
        select payload, status, extract(epoch from now() - created_at) / 60 as age
        from clinic.pending_actions where id = ${pendingId} and user_id = ${session.uid} for update`;
      if (!p) throw problem('NOT_FOUND', 'That request was not found.');
      if (p.status !== 'PENDING' || p.age > PENDING_TTL_MIN)
        throw problem('EXPIRED', p.status === 'CONFIRMED' ? 'This change was already confirmed.' : 'This request is no longer active. Please ask again.');
      const a = p.payload;
      const doctor = (await getDoctor(a.doctorId))!;
      let msg: string;

      if (a.action === 'cancel') {
        const r = await tx`update clinic.appointments set status = 'CANCELLED', updated_at = now()
          where id = ${a.appointmentId} and patient_id = ${session.uid} and status = 'BOOKED' returning id`;
        if (!r.length) throw problem('NOT_FOUND', 'That appointment is no longer booked.');
        await tx`insert into clinic.change_log (appointment_id, action, old_start, by_user_id, by_role)
          values (${a.appointmentId}, 'CANCELLED', ${a.oldStart}::timestamp, ${session.uid}, ${session.role})`;
        const o = splitStart(a.oldStart);
        msg = `Done. Your appointment with ${doctor.name} on ${formatLong(o.date, o.time)} has been cancelled.`;
      } else {
        const { date, time } = splitStart(a.start);
        const check = await checkSlot(a.doctorId, date, time, {
          patientId: session.uid, ignoreAppointmentId: a.action === 'reschedule' ? a.appointmentId : undefined, tx,
        });
        if (!check.ok) throw check;
        if (a.action === 'book') {
          const [row] = await tx<{ id: number }[]>`insert into clinic.appointments (doctor_id, patient_id, start_at, reason)
            values (${a.doctorId}, ${session.uid}, ${a.start}::timestamp, ${a.reason ?? null}) returning id`;
          await tx`insert into clinic.change_log (appointment_id, action, new_start, by_user_id, by_role)
            values (${row.id}, 'BOOKED', ${a.start}::timestamp, ${session.uid}, ${session.role})`;
          msg = `Booked! Your appointment with ${doctor.name} is on ${formatLong(date, time)}.`;
        } else {
          const r = await tx`update clinic.appointments set doctor_id = ${a.doctorId}, start_at = ${a.start}::timestamp, updated_at = now()
            where id = ${a.appointmentId} and patient_id = ${session.uid} and status = 'BOOKED' returning id`;
          if (!r.length) throw problem('NOT_FOUND', 'That appointment is no longer booked.');
          await tx`insert into clinic.change_log (appointment_id, action, old_start, new_start, by_user_id, by_role)
            values (${a.appointmentId}, 'RESCHEDULED', ${a.oldStart}::timestamp, ${a.start}::timestamp, ${session.uid}, ${session.role})`;
          const o = splitStart(a.oldStart);
          msg = `Done! Your appointment with ${doctor.name} has been moved from ${formatLong(o.date, o.time)} to ${formatLong(date, time)}.`;
        }
      }
      await tx`update clinic.pending_actions set status = 'CONFIRMED' where id = ${pendingId}`;
      await setCardStatus(tx, session.uid, pendingId, 'CONFIRMED');
      await tx`insert into clinic.chat_messages (user_id, role, content) values (${session.uid}, 'assistant', ${msg})`;
      return msg;
    });
    return { ok: true, message, appointments: await getMyAppointments(session.uid) };
  } catch (e) {
    if (isProblem(e)) {
      await markFailed(session, pendingId, e);
      return e;
    }
    // 23505 = unique_violation: someone else took the slot at the same moment.
    if ((e as { code?: string }).code === '23505') {
      const [p] = await sql<{ payload: PendingPayload }[]>`select payload from clinic.pending_actions where id = ${pendingId}`;
      const s = 'start' in p.payload ? splitStart(p.payload.start) : null;
      const pr = problem('TAKEN', 'Sorry, that slot was just booked by someone else.', s ? await nearestFreeSlots(p.payload.doctorId, s.date, s.time) : []);
      await markFailed(session, pendingId, pr);
      return pr;
    }
    throw e;
  }
}

async function markFailed(session: Session, pendingId: string, p: Problem) {
  if (p.code === 'EXPIRED' || p.code === 'NOT_FOUND') return;
  const [row] = await sql<{ payload: PendingPayload }[]>`
    update clinic.pending_actions set status = 'CANCELLED' where id = ${pendingId} and status = 'PENDING' returning payload`;
  await setCardStatus(sql, session.uid, pendingId, 'FAILED');
  const suffix = p.alternatives.length ? ' Here are the nearest free slots:' : '';
  await saveMessage(session.uid, 'assistant', p.message + suffix, row ? await slotsCard(p, row.payload.doctorId) : null);
}

/** Cancel / "No" button. Nothing is changed. */
export async function declinePending(session: Session, pendingId: string) {
  if (!UUID.test(pendingId)) return { ok: true as const, message: 'No problem, nothing has been changed.' };
  const r = await sql`update clinic.pending_actions set status = 'CANCELLED'
    where id = ${pendingId} and user_id = ${session.uid} and status = 'PENDING' returning id`;
  if (r.length) {
    await setCardStatus(sql, session.uid, pendingId, 'CANCELLED');
    await saveMessage(session.uid, 'assistant', 'No problem, nothing has been changed.');
  }
  return { ok: true as const, message: 'No problem, nothing has been changed.' };
}

/** The patient's currently open proposal, if any (lets the AI handle a typed "yes" / "no"). */
export async function getOpenPending(userId: number) {
  const [p] = await sql<{ id: string; payload: PendingPayload }[]>`
    select id, payload from clinic.pending_actions
    where user_id = ${userId} and status = 'PENDING' and created_at > now() - make_interval(mins => ${PENDING_TTL_MIN})
    order by created_at desc limit 1`;
  return p ?? null;
}

const isProblem = (e: unknown): e is Problem => typeof e === 'object' && e !== null && (e as Problem).ok === false && 'code' in e;

async function slotsCard(p: Problem, doctorId: number): Promise<Card | null> {
  return p.alternatives.length ? { kind: 'slots', doctorName: (await getDoctor(doctorId))?.name ?? '', slots: p.alternatives } : null;
}

// ---------- chat persistence ----------

export async function saveMessage(userId: number, role: 'user' | 'assistant', content: string, card: Card | null = null) {
  const [m] = await sql<{ id: number; createdAt: string }[]>`
    insert into clinic.chat_messages (user_id, role, content, card)
    values (${userId}, ${role}, ${content}, ${card ? sql.json(card) : null}) returning id, created_at::text as "createdAt"`;
  return { id: m.id, role, content, card, createdAt: m.createdAt };
}

export async function getChatHistory(userId: number, limit = 50) {
  const rows = await sql<{ id: number; role: 'user' | 'assistant'; content: string; card: Card | null; createdAt: string }[]>`
    select id, role, content, card, created_at::text as "createdAt" from clinic.chat_messages
    where user_id = ${userId} order by id desc limit ${limit}`;
  return rows.reverse();
}

// ---------- demo reset ----------

export async function resetDemo() {
  await sql`select clinic.reset_demo()`;
  doctorCache = null;
}
