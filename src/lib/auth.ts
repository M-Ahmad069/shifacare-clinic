import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { sql } from './db';
import type { Role, Session } from './types';

const COOKIE = 'shifacare_session';
const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === 'production') throw new Error('SESSION_SECRET is not set');
  return new TextEncoder().encode(s || 'dev-only-secret-change-me-in-production-please');
};

export async function login(email: string, password: string): Promise<Session | null> {
  const [u] = await sql<{ id: number; email: string; name: string; role: Role; doctorId: number | null; hash: string }[]>`
    select id, email, name, role, doctor_id as "doctorId", password_hash as hash
    from clinic.users where email = ${email.trim().toLowerCase()}`;
  if (!u || !(await bcrypt.compare(password, u.hash))) return null;
  const session: Session = { uid: u.id, role: u.role, name: u.name, email: u.email, doctorId: u.doctorId };
  const token = await new SignJWT({ ...session }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('7d').sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7,
  });
  return session;
}

export async function logout() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { uid: payload.uid as number, role: payload.role as Role, name: payload.name as string, email: payload.email as string, doctorId: (payload.doctorId as number) ?? null };
  } catch {
    return null;
  }
}

export const homeFor = (role: Role) => (role === 'patient' ? '/patient' : role === 'reception' ? '/reception' : '/doctor');

/** For route handlers: returns the session or a 401/403 Response. */
export async function requireRole(...roles: Role[]): Promise<Session | Response> {
  const s = await getSession();
  if (!s) return Response.json({ error: 'Please log in.' }, { status: 401 });
  if (roles.length && !roles.includes(s.role)) return Response.json({ error: 'Not allowed.' }, { status: 403 });
  return s;
}
