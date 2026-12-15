import { CLINIC_NAME, CLINIC_TODAY } from '@/lib/config';
import { formatShort } from '@/lib/dates';
import type { Session } from '@/lib/types';
import { Logo } from './Logo';
import { LogoutButton } from './LogoutButton';

const ROLE = { patient: 'Patient', reception: 'Reception', doctor: 'Doctor' } as const;

export function Header({ session }: { session: Session }) {
  const role = ROLE[session.role];
  return (
    <header className="header-in z-20 border-b border-line bg-card/85 backdrop-blur-md sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Logo size={34} />
          <div className="leading-tight">
            <p className="font-display text-lg font-semibold tracking-[-0.01em]">ShifaCare</p>
            <p className="hidden text-xs text-muted sm:block">{CLINIC_NAME.replace('ShifaCare ', '')} · Islamabad</p>
          </div>
        </div>
        <p className="order-3 w-fit rounded-full bg-brand-soft px-3 py-1 text-xs text-brand-dark sm:order-none sm:ml-auto sm:text-sm">
          Clinic date: <strong>{formatShort(CLINIC_TODAY)} {CLINIC_TODAY.slice(0, 4)}</strong>
        </p>
        <div className="ml-auto flex min-w-0 items-center gap-3 sm:ml-0">
          <div className="min-w-0 text-right leading-tight">
            <p className="truncate text-sm font-semibold">{session.name}</p>
            {role !== session.name && <p className="text-xs text-muted">{role}</p>}
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
