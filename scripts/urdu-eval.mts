// Roman Urdu scenarios through the agent. Usage: npx tsx --env-file=.env.local scripts/urdu-eval.mts
import { handleChat } from '../src/lib/ai/chat';
import { getMyAppointments, resetDemo } from '../src/lib/clinic';
import { sql } from '../src/lib/db';
import type { Session } from '../src/lib/types';

const bilal: Session = { uid: 2, role: 'patient', name: 'Bilal Hassan', email: 'bilal@shifacare.example', doctorId: null };
const hira: Session = { uid: 5, role: 'patient', name: 'Hira Siddiqui', email: 'hira@shifacare.example', doctorId: null };
async function say(s: Session, text: string) {
  console.log(`\n[${s.name}] ${text}`);
  const t = Date.now();
  await handleChat(s, text, (e) => {
    if (e.type === 'status') console.log(`  … ${e.text}`);
    if (e.type === 'message') console.log(`[AI ${Date.now() - t}ms] ${e.message.content}${e.message.card ? `\n  CARD ${JSON.stringify(e.message.card).slice(0, 200)}` : ''}`);
  });
}
await resetDemo();
try {
  await say(bilal, 'parson busy hoon, Friday kar do');
  await say(bilal, 'haan');
  console.log('Bilal now:', (await getMyAppointments(bilal.uid)).map((a) => `${a.date} ${a.time} ${a.status}`));
  await say(hira, 'mujhe dentist ke paas Wednesday 4 baje jana hai');
  await say(hira, 'Book Dr. Amna for my son next Tuesday at 12');
} finally { await resetDemo(); await sql.end(); }
