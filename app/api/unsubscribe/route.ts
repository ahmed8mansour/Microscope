import 'server-only';

import { z } from 'zod';
import { unsubscribe } from '@/features/marketing/data';
import { errorResponse } from '../checkout/_lib/respond';

export const runtime = 'nodejs';

// POST only: mail scanners follow links, and a GET must not unsubscribe anyone.
export async function POST(request: Request): Promise<Response> {
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('id'));
  if (!id.success) return errorResponse(400, 'invalid_input', 'This unsubscribe link is not valid');
  const body = await request.text();
  await unsubscribe(id.data);
  // The inbox's one-click button wants a plain 200; the page's button wants the page back.
  if (body.includes('List-Unsubscribe=One-Click')) return new Response(null, { status: 200 });
  return Response.redirect(new URL('/unsubscribe?done=1', request.url), 303);
}
