import { requireRole } from '@/lib/auth';
import { declinePending } from '@/lib/clinic';

export async function POST(_req: Request, ctx: RouteContext<'/api/pending/[id]/decline'>) {
  const s = await requireRole('patient');
  if (s instanceof Response) return s;
  const { id } = await ctx.params;
  return Response.json(await declinePending(s, id));
}
