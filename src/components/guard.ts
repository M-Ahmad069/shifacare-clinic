import { redirect } from 'next/navigation';
import { getSession, homeFor } from '@/lib/auth';
import type { Role } from '@/lib/types';

/** Server-side page guard: not logged in -> /login, wrong role -> that role's own home. */
export async function requirePage(role: Role) {
  const s = await getSession();
  if (!s) redirect('/login');
  if (s.role !== role) redirect(homeFor(s.role));
  return s;
}
