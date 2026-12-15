import type { Metadata } from 'next';
import { requirePage } from '@/components/guard';
import { ScheduleBoard } from '@/components/ScheduleBoard';

export const metadata: Metadata = { title: 'Reception' };

export default async function Page() {
  await requirePage('reception');
  return <ScheduleBoard mode="reception" />;
}

export const instant = false;
