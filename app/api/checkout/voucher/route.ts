import 'server-only';

import { z } from 'zod';
import { consumeOrderAttempt } from '@/features/checkout/data/rate-limit.repository';
import { checkVoucher, VoucherError } from '@/features/vouchers/service';
import { clientIp } from '@/lib/http/client-ip';
import { errorResponse, parseJsonBody } from '../_lib/respond';

export const runtime = 'nodejs';

const bodySchema = z.object({ code: z.string().min(1).max(30) }).strict();

// What a code is worth, so checkout can show the price before paying. The
// charge is decided again by create-intent.
export async function POST(request: Request): Promise<Response> {
  const parsed = bodySchema.safeParse(await parseJsonBody(request));
  if (!parsed.success) return errorResponse(400, 'invalid_input', 'Enter a voucher code.');

  // Its own counter, so voucher checks do not use up order attempts.
  if (!(await consumeOrderAttempt(`voucher:${clientIp(request)}`))) {
    return errorResponse(429, 'rate_limited', 'Too many attempts, please try again in a few minutes');
  }

  try {
    const { code, amount, targetQuantity } = await checkVoucher(parsed.data.code);
    return Response.json({ code, amount, targetQuantity });
  } catch (err) {
    if (err instanceof VoucherError) return errorResponse(404, 'invalid_voucher', err.message);
    throw err;
  }
}
