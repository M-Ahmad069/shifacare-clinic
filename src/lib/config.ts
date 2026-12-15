// Single source of truth for the clinic's "today". Change CLINIC_TODAY / CLINIC_TIME in .env to move the demo date.
export const CLINIC_TODAY = process.env.CLINIC_TODAY || '2026-12-15';
export const CLINIC_TIME = process.env.CLINIC_TIME || '09:00';
export const CLINIC_TZ = 'Asia/Karachi';
export const CLINIC_NAME = 'ShifaCare Family Clinic';
export const SLOT_MINUTES = 30;
