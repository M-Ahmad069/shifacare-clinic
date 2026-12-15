import { requireRole } from '@/lib/auth';
import { confirmPending } from '@/lib/clinic';

// The only path that changes an appointment: the patient pressed Confirm on a card.
export async function POST(_req: Request, ctx: RouteContext<'/api/pending/[id]/confirm'>) {
  const s = await requireRole('patient');
  if (s instanceof Response) return s;
  const { id } = await ctx.params;
  const r = await confirmPending(s, id);
  return Response.json(r, { status: r.ok ? 200 : 409 });
}
