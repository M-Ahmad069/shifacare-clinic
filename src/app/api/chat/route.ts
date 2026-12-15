import { requireRole } from '@/lib/auth';
import { getChatHistory } from '@/lib/clinic';
import { handleChat } from '@/lib/ai/chat';
import type { ChatEvent } from '@/lib/types';

export const maxDuration = 60;

export async function GET() {
  const s = await requireRole('patient');
  if (s instanceof Response) return s;
  return Response.json({ messages: await getChatHistory(s.uid, 100) });
}

export async function POST(req: Request) {
  const s = await requireRole('patient');
  if (s instanceof Response) return s;
  const body = await req.json().catch(() => null);
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 1000) : '';
  if (!message) return Response.json({ error: 'Message is required.' }, { status: 400 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: ChatEvent) => controller.enqueue(enc.encode(JSON.stringify(e) + '\n'));
      try {
        await handleChat(s, message, emit);
      } catch (e) {
        console.error('[chat]', e);
        emit({ type: 'error', text: 'Something went wrong.' });
        emit({ type: 'done' });
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } });
}
