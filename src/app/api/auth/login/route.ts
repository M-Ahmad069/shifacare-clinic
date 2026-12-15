import { homeFor, login } from '@/lib/auth';

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return Response.json({ error: 'Enter your email and password.' }, { status: 400 });
  const s = await login(String(email), String(password));
  if (!s) return Response.json({ error: 'Wrong email or password.' }, { status: 401 });
  return Response.json({ user: { name: s.name, role: s.role, email: s.email }, redirect: homeFor(s.role) });
}
