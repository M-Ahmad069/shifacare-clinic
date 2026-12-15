import type { Metadata } from 'next';
import { requirePage } from '@/components/guard';
import { PatientApp } from '@/components/PatientApp';

export const metadata: Metadata = { title: 'My appointments' };

export default async function PatientPage() {
  await requirePage('patient');
  return <PatientApp />;
}

export const instant = false;
