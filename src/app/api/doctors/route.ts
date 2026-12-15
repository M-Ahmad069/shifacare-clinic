import { requireRole } from '@/lib/auth';
import { doctorHours, getDoctors } from '@/lib/clinic';

export async function GET() {
  const s = await requireRole();
  if (s instanceof Response) return s;
  return Response.json({ doctors: (await getDoctors()).map((d) => ({ id: d.id, slug: d.slug, name: d.name, speciality: d.speciality, hours: doctorHours(d) })) });
}
