import { NextRequest } from 'next/server';
import { posEvents } from '@/lib/events';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send initial handshake
      controller.enqueue(
        encoder.encode(
          `event: connected\ndata: ${JSON.stringify({ status: 'connected', timestamp: new Date().toISOString() })}\n\n`
        )
      );

      const onPosEvent = (payload: unknown) => {
        try {
          controller.enqueue(encoder.encode(`event: pos_event\ndata: ${JSON.stringify(payload)}\n\n`));
        } catch (err) {
          console.error('SSE send error:', err);
        }
      };

      posEvents.on('pos_event', onPosEvent);

      // Heartbeat comment ping every 15s to keep local HTTP connection open
      const interval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch {
          clearInterval(interval);
        }
      }, 15000);

      // Clean up when client disconnects or aborts
      req.signal.addEventListener('abort', () => {
        posEvents.off('pos_event', onPosEvent);
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          // ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform, no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
