import { CLINIC_NAME, CLINIC_TODAY } from '@/lib/config';
import { formatShort } from '@/lib/dates';
import type { Session } from '@/lib/types';
import { Logo } from './Logo';
import { LogoutButton } from './LogoutButton';

const ROLE = { patient: 'Patient', reception: 'Reception', doctor: 'Doctor' } as const;

export function Header({ session }: { session: Session }) {
  return (
    <header className="border-b border-line bg-card/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo />
          <div className="leading-tight">
            <p className="font-display text-lg font-semibold">ShifaCare</p>
            <p className="hidden text-xs text-muted sm:block">{CLINIC_NAME.replace('ShifaCare ', '')} · Islamabad</p>
          </div>
        </div>
        <p className="order-3 w-full rounded-lg bg-brand-soft px-3 py-1.5 text-sm text-brand-dark sm:order-none sm:w-auto sm:ml-auto">
          Clinic date: <strong>{formatShort(CLINIC_TODAY)} {CLINIC_TODAY.slice(0, 4)}</strong>
        </p>
        <div className="ml-auto flex items-center gap-3 sm:ml-0">
          <div className="text-right leading-tight">
            <p className="text-sm font-semibold">{session.name}</p>
            <p className="text-xs text-muted">{ROLE[session.role]}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
