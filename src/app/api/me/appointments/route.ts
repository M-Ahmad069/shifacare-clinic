import { requireRole } from '@/lib/auth';
import { getMyAppointments } from '@/lib/clinic';

export async function GET() {
  const s = await requireRole('patient');
  if (s instanceof Response) return s;
  return Response.json({ appointments: await getMyAppointments(s.uid) });
}
