import 'server-only';

import { consumeOrderAttempt } from '@/features/checkout/data/rate-limit.repository';
import {
  MAX_REFUND_PHOTOS,
  MAX_REFUND_PHOTOS_BYTES,
  isJpeg,
  refundRequestSchema,
} from '@/lib/email/refund-request';
import { sendRefundRequestEmail } from '@/lib/email/sendgrid';
import { clientIp } from '@/lib/http/client-ip';
import { errorResponse } from '../checkout/_lib/respond';

export const runtime = 'nodejs';

// POST /api/refund-request — public. Emails the request to the shop owner; it
// never reads or changes an order, and never issues a refund.
export async function POST(request: Request): Promise<Response> {
  const form = await request.formData().catch(() => null);
  if (!form) return errorResponse(400, 'invalid_input', 'Expected a form submission');

  const parsed = refundRequestSchema.safeParse(Object.fromEntries(form));
  const files = form.getAll('photos').filter((f): f is File => f instanceof File);
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (
    !parsed.success ||
    files.length < 1 ||
    files.length > MAX_REFUND_PHOTOS ||
    totalBytes > MAX_REFUND_PHOTOS_BYTES
  ) {
    return errorResponse(400, 'invalid_input', 'Check the form fields and photos');
  }

  const photos = await Promise.all(files.map(async (f) => Buffer.from(await f.arrayBuffer())));
  if (!photos.every(isJpeg)) return errorResponse(400, 'invalid_input', 'Photos must be JPEG');

  // Shares the checkout limiter table under its own key, so no migration.
  if (!(await consumeOrderAttempt(`refund:${clientIp(request)}`))) {
    return errorResponse(429, 'rate_limited', 'Too many requests, please try again in a few minutes');
  }

  try {
    await sendRefundRequestEmail(parsed.data, photos);
  } catch (err) {
    console.error('[refund-request] send failed:', err);
    return errorResponse(502, 'send_failed', 'We could not send your request');
  }
  return new Response(null, { status: 204 });
}
