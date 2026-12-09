import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';
import { runScheduledEmails } from '@/features/marketing/service';
import { errorResponse } from '../../checkout/_lib/respond';

export const runtime = 'nodejs';
export const maxDuration = 60;

const hash = (value: string) => createHash('sha256').update(value).digest();

// POST /api/cron/emails — called hourly by .github/workflows/emails.yml.
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get('authorization') ?? '';
  if (!secret || !timingSafeEqual(hash(given), hash(`Bearer ${secret}`))) {
    return errorResponse(401, 'unauthorized', 'Not allowed');
  }
  return Response.json(await runScheduledEmails());
}
