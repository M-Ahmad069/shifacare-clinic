import { requireRole } from '@/lib/auth';
import { resetDemo } from '@/lib/clinic';

export async function POST() {
  const s = await requireRole('reception');
  if (s instanceof Response) return s;
  await resetDemo();
  return Response.json({ ok: true });
}
