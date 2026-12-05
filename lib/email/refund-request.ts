import { z } from 'zod';

// Pure checks and email text for the public refund request form.
export const MAX_REFUND_PHOTOS = 3;
// Hosting rejects request bodies above about 4.5 MB.
export const MAX_REFUND_PHOTOS_BYTES = 4_000_000;

const singleLine = (max: number) =>
  z.string().trim().min(1).max(max).regex(/^[^\r\n]*$/);

export const refundRequestSchema = z.object({
  orderId: singleLine(60),
  email: z.string().trim().max(120).pipe(z.email()),
  problem: z.enum(['Faulty', 'Damaged', 'Not as described']),
  // Browsers submit textarea newlines as CRLF, which counts double.
  details: z
    .string()
    .transform((s) => s.replace(/\r\n/g, '\n').trim())
    .pipe(z.string().min(1).max(600)),
});

export type RefundRequest = z.infer<typeof refundRequestSchema>;

// The form re-encodes every photo to JPEG, so nothing else is accepted.
export function isJpeg(bytes: Uint8Array): boolean {
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export function buildRefundRequestEmail(request: RefundRequest) {
  return {
    subject: `Refund request: order ${request.orderId}`,
    text: [
      'New refund request',
      '',
      `Order: ${request.orderId}`,
      `Customer email: ${request.email}`,
      `Problem: ${request.problem}`,
      '',
      request.details,
      '',
      'Check the order number and email in admin before approving.',
    ].join('\n'),
  };
}
