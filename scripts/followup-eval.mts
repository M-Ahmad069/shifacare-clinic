// Follow-up regressions: fresh appointment context after a move; picking a slot during a reschedule.
import { handleChat } from '../src/lib/ai/chat';
import { confirmPending, getMyAppointments, resetDemo } from '../src/lib/clinic';
import { sql } from '../src/lib/db';
import type { ChatMessage, Session } from '../src/lib/types';

const bilal: Session = { uid: 2, role: 'patient', name: 'Bilal Hassan', email: 'bilal@shifacare.example', doctorId: null };
const rabia: Session = { uid: 4, role: 'patient', name: 'Rabia Anwar', email: 'rabia@shifacare.example', doctorId: null };
async function say(s: Session, text: string) {
  console.log(`\n[${s.name}] ${text}`);
  let m!: ChatMessage;
  await handleChat(s, text, (e) => { if (e.type === 'message') m = e.message; });
  console.log(`[AI] ${m.content}${m.card ? `\n  CARD ${m.card.kind === 'confirm' ? `${m.card.action}: ${m.card.oldLabel} -> ${m.card.newLabel}` : m.card.slots.map((x) => x.label).join(' | ')}` : ''}`);
  return m;
}
await resetDemo();
try {
  const m = await say(bilal, 'Move my appointment to Friday, same time');
  if (m.card?.kind === 'confirm') console.log('confirm:', (await confirmPending(bilal, m.card.pendingId)).ok);
  await say(bilal, 'Cancel my appointment');
  const r = await say(rabia, 'Please move my appointment to Friday at 11');
  const first = r.card?.kind === 'slots' ? r.card.slots[0] : null;
  if (first) await say(rabia, `${first.label} works for me`);
  console.log('Rabia appts:', (await getMyAppointments(rabia.uid)).map((a) => `${a.date} ${a.time} ${a.status}`));
} finally { await resetDemo(); await sql.end(); }
