import { CLINIC_NAME, CLINIC_TODAY } from '@/lib/config';
import { formatShort } from '@/lib/dates';
import type { Session } from '@/lib/types';
import { Logo } from './Logo';
import { LogoutButton } from './LogoutButton';

const ROLE = { patient: 'Patient', reception: 'Front desk', doctor: 'Doctor' } as const;
const initials = (name: string) => name.replace(/^Dr\.\s*/, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export function Header({ session }: { session: Session }) {
  const role = ROLE[session.role];
  return (
    <header className="header-in z-20 border-b border-line/80 bg-paper/80 backdrop-blur-md sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Logo size={32} />
          <div className="leading-tight">
            <p className="font-display text-[1.05rem] font-semibold tracking-[-0.01em]">ShifaCare</p>
            <p className="hidden text-xs text-muted md:block">{CLINIC_NAME.replace('ShifaCare ', '')} · Islamabad</p>
            <p className="text-xs text-muted md:hidden">Clinic date <strong className="font-semibold text-ink">{formatShort(CLINIC_TODAY)}</strong></p>
          </div>
        </div>
        <p className="ml-auto hidden items-center gap-2 text-sm text-muted md:flex" title="The demo runs on a fixed clinic date">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
          <span>Clinic date <strong className="font-semibold text-ink">{formatShort(CLINIC_TODAY)} {CLINIC_TODAY.slice(0, 4)}</strong></span>
        </p>
        <span className="hidden h-6 w-px bg-line md:block" aria-hidden="true" />
        <div className="ml-auto flex min-w-0 items-center gap-2.5 md:ml-0">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-dark ring-1 ring-brand/15">{initials(session.name)}</span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{session.name}</p>
            {role !== session.name && <p className="text-xs text-muted">{role}</p>}
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
