import 'server-only';

import { z } from 'zod';
import { emailSchema } from '@/features/checkout/schemas/checkout.schema';
import { consumeOrderAttempt } from '@/features/checkout/data/rate-limit.repository';
import { recordCheckoutContact } from '@/features/marketing/data';
import { MAX_QUANTITY } from '@/lib/config/product';
import { clientIp } from '@/lib/http/client-ip';
import { errorResponse, parseJsonBody } from '../_lib/respond';

export const runtime = 'nodejs';

const leadSchema = z.object({
  email: emailSchema,
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
  marketing: z.boolean().optional(),
});

// POST /api/checkout/lead — public. Remembers an address typed at checkout so an
// unfinished checkout can be followed up. Sends nothing itself.
export async function POST(request: Request): Promise<Response> {
  const parsed = leadSchema.safeParse(await parseJsonBody(request));
  if (!parsed.success) return errorResponse(400, 'invalid_input', 'Check the email and quantity');
  if (!(await consumeOrderAttempt(`lead:${clientIp(request)}`))) {
    return errorResponse(429, 'rate_limited', 'Too many requests');
  }
  await recordCheckoutContact(parsed.data);
  return new Response(null, { status: 204 });
}
