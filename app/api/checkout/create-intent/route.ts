import 'server-only';

import { createIntentRequestSchema } from '@/features/checkout/schemas/checkout.schema';
import { createOrFindUser } from '@/features/checkout/data/user.repository';
import { recordCheckoutContact } from '@/features/marketing/data';
import { consumeOrderAttempt } from '@/features/checkout/data/rate-limit.repository';
import { clientIp } from '@/lib/http/client-ip';
import { createOrder, attachPaymentReference, ConflictError } from '@/features/orders';
import { createSnapshot } from '@/features/shipping/data/shipping-address.repository';
import { normalizeAddress } from '@/features/shipping';
import { cancelPaymentIntent, createPaymentIntent } from '@/lib/payments';
import { holdVoucher, openVoucher, VoucherError } from '@/features/vouchers/service';
import { PRODUCT, computeAmount } from '@/lib/config/product';
import { readBrowserContext } from '@/lib/meta-capi';
import { errorResponse, parseJsonBody } from '../_lib/respond';

export const runtime = 'nodejs';

// POST /api/checkout/create-intent — see
// specs/005-quantity-shipping-fulfillment/contracts/create-intent-ext.md
export async function POST(request: Request): Promise<Response> {
  const body = await parseJsonBody(request);
  const parsed = createIntentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(400, 'invalid_input', parsed.error.issues.map((i) => i.message).join('; '));
  }
  const { email, whatsapp, shippingAddress, quantity, voucherCode, marketingOptIn } = parsed.data;

  // Checked before any order or customer write.
  if (!(await consumeOrderAttempt(clientIp(request)))) {
    return errorResponse(
      429,
      'rate_limited',
      'Too many attempts, please try again in a few minutes'
    );
  }

  // No ships-to allow-list or postal-format gate anymore: the Zod schema above
  // is the only address check (Places autocomplete keeps real input clean).

  let voucher = null;
  if (voucherCode) {
    try {
      voucher = await openVoucher(voucherCode, quantity);
    } catch (err) {
      if (err instanceof VoucherError) return errorResponse(409, 'invalid_voucher', err.message);
      throw err;
    }
  }

  const user = await createOrFindUser(email, whatsapp);
  // Starts the unfinished-payment reminder clock; never blocks a sale.
  await recordCheckoutContact({ email, quantity, marketing: marketingOptIn, confirmed: true }).catch((err) =>
    console.error('[emails] contact not recorded:', err)
  );

  // Zod-only structural validation (checked above) plus deterministic
  // normalization — no external validation provider. The supplier order is
  // placed manually from the copy-ready panel, so the stored snapshot just
  // needs to be clean and AliExpress-field-shaped (FR-006/FR-007).
  const normalized = normalizeAddress(shippingAddress);

  try {
    // Server-authoritative price (FR-002): the total is derived from the
    // customer's chosen quantity, never read from the request. The quantity is
    // final by the time this runs — it was picked on the pay screen before the
    // intent existed — so there is no post-creation re-price.
    const amount = computeAmount(quantity) - (voucher?.amount ?? 0);
    const order = await createOrder({
      userId: user.id,
      amount,
      currency: PRODUCT.currency,
      quantity,
    });

    // Per-order address snapshot (FR-006/FR-007) — normalized values; the
    // recipient phone is the WhatsApp number submitted with this order (a
    // returning customer's stored record may hold an older one).
    await createSnapshot(order.id, normalized, whatsapp);

    const intent = await createPaymentIntent({
      orderId: order.id,
      amount,
      currency: PRODUCT.currency,
      metadata: readBrowserContext(request),
    });

    await attachPaymentReference(order.id, intent.providerRef);

    // Before the client secret leaves the server: without it nothing can be paid.
    if (voucher && !(await holdVoucher(voucher, order.id))) {
      await cancelPaymentIntent(intent.providerRef);
      return errorResponse(409, 'invalid_voucher', 'That voucher is in use in another checkout.');
    }

    return Response.json({
      clientSecret: intent.clientSecret,
      orderId: order.id,
      paymentIntentId: intent.providerRef,
    });
  } catch (err) {
    if (err instanceof ConflictError) {
      return errorResponse(409, 'conflict', err.message);
    }
    throw err;
  }
}
