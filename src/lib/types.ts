// Shared contracts between backend, AI layer and UI.

export type Role = 'patient' | 'reception' | 'doctor';
export type Session = { uid: number; role: Role; name: string; email: string; doctorId: number | null };

export type DoctorSlug = 'nadia' | 'kashif' | 'amna';
export type Doctor = {
  id: number; slug: DoctorSlug; name: string; speciality: string;
  workDays: number[]; startMin: number; endMin: number;
};

export type Appointment = {
  id: number; doctorId: number; doctorName: string; speciality: string;
  patientId: number; patientName?: string; // patientName only ever sent to reception / doctors
  date: string; time: string; status: 'BOOKED' | 'CANCELLED'; reason: string | null;
};

export type ChangeLogEntry = {
  id: number; appointmentId: number; action: 'BOOKED' | 'RESCHEDULED' | 'CANCELLED';
  oldStart: string | null; newStart: string | null; byRole: string; byName: string | null; at: string;
  text: string; // e.g. "Rescheduled from Thu 17 Dec 11:00 to Fri 18 Dec 11:00 by patient"
};

export type Slot = { date: string; time: string; label: string };

export type ProblemCode =
  | 'UNKNOWN_DOCTOR' | 'CLINIC_CLOSED' | 'DOCTOR_OFF' | 'BAD_SLOT' | 'OUTSIDE_HOURS'
  | 'PAST' | 'TAKEN' | 'SAME_SLOT' | 'PATIENT_BUSY' | 'NOT_FOUND' | 'EXPIRED' | 'BAD_DATE';

export type Problem = { ok: false; code: ProblemCode; message: string; alternatives: Slot[] };

export type PendingPayload =
  | { action: 'book'; doctorId: number; start: string; reason?: string | null }
  | { action: 'reschedule'; appointmentId: number; doctorId: number; oldStart: string; start: string }
  | { action: 'cancel'; appointmentId: number; doctorId: number; oldStart: string };

/** Rendered under an assistant message. Confirm/Cancel buttons call /api/pending/[id]/confirm|decline directly. */
export type ConfirmCard = {
  kind: 'confirm';
  pendingId: string;
  action: PendingPayload['action'];
  doctorName: string;
  oldLabel: string | null;  // "Thu 17 Dec 2026, 11:00"
  newLabel: string | null;
  question: string;         // "Move your appointment from ... to ...?"
  status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED' | 'FAILED';
};
/** Clickable free-slot suggestions; clicking sends a chat message like "Book Friday 18 December 2026 at 11:30". */
export type SlotsCard = { kind: 'slots'; doctorName: string; slots: Slot[] };
export type Card = ConfirmCard | SlotsCard;

export type ChatMessage = { id: number; role: 'user' | 'assistant'; content: string; card: Card | null; createdAt: string };

/** NDJSON events streamed by POST /api/chat, one JSON object per line. */
export type ChatEvent =
  | { type: 'status'; text: string }             // "Checking Dr. Nadia's availability on Friday 18 December..."
  | { type: 'message'; message: ChatMessage }    // final saved assistant message (may carry a card)
  | { type: 'error'; text: string }
  | { type: 'done' };
