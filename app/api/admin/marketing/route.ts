import 'server-only';

import { z } from 'zod';
import { listSubscribers } from '@/features/marketing/data';
import { sendCampaign } from '@/features/marketing/service';
import { requireAdmin } from '../_lib/guard';
import { errorResponse, parseJsonBody } from '../_lib/respond';

export const runtime = 'nodejs';
export const maxDuration = 60;

const campaignSchema = z.object({
  look: z.enum(['christmas', 'summer', 'camp']),
  subject: z.string().trim().min(1).max(150),
  heading: z.string().trim().min(1).max(100),
  message: z.string().trim().min(1).max(3000),
  buttonLabel: z.string().trim().min(1).max(40),
  buttonUrl: z.url({ protocol: /^https$/ }),
  test: z.boolean(),
});

export async function GET(request: Request): Promise<Response> {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return Response.json({ subscribers: (await listSubscribers()).length });
}

// POST — `test: true` sends only to ORDER_NOTIFY_EMAIL, otherwise to all subscribers.
export async function POST(request: Request): Promise<Response> {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const parsed = campaignSchema.safeParse(await parseJsonBody(request));
  if (!parsed.success) {
    return errorResponse(400, 'invalid_input', 'Fill every field. The link must start with https://');
  }
  const { test, ...campaign } = parsed.data;
  const testTo = test ? process.env.ORDER_NOTIFY_EMAIL : undefined;
  if (test && !testTo) {
    return errorResponse(400, 'no_test_address', 'Set ORDER_NOTIFY_EMAIL to receive test emails');
  }
  return Response.json(await sendCampaign(campaign, testTo));
}
