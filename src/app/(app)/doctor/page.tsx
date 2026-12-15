import type { Metadata } from 'next';
import { requirePage } from '@/components/guard';
import { ScheduleBoard } from '@/components/ScheduleBoard';

export const metadata: Metadata = { title: 'My schedule' };

export default async function Page() {
  await requirePage('doctor');
  return <ScheduleBoard mode="doctor" />;
}

export const instant = false;
