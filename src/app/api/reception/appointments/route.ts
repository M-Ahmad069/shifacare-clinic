import { requireRole } from '@/lib/auth';
import { getChangeLog, listAppointments } from '@/lib/clinic';

// Reception sees everything; a doctor sees only their own schedule.
export async function GET(req: Request) {
  const s = await requireRole('reception', 'doctor');
  if (s instanceof Response) return s;
  const url = new URL(req.url);
  const doctorId = s.role === 'doctor' ? s.doctorId! : Number(url.searchParams.get('doctorId')) || undefined;
  const date = url.searchParams.get('date') || undefined;
  const [appointments, history] = await Promise.all([listAppointments({ doctorId, date }), getChangeLog()]);
  const ids = new Set(appointments.map((a) => a.id));
  return Response.json({ appointments, history: history.filter((h) => ids.has(h.appointmentId)) });
}
