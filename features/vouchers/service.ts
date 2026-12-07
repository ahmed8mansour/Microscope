import 'server-only';

import { BUNDLE_TIERS } from '@/lib/config/bundles';
import { VOUCHER_OFFERS, VOUCHER_VALID_DAYS } from '@/lib/config/vouchers';
import { cancelPaymentIntent } from '@/lib/payments';
import { findVoucher, insertVoucher, swapHold, type VoucherState } from './data/voucher.repository';
import { generateVoucherCode, normalizeVoucherCode } from './domain';

// Message is shown to the customer.
export class VoucherError extends Error {}

const USED = 'That voucher has already been used.';

// One voucher per order: a repeat call returns the one already issued.
export async function issueVoucher(order: { id: string; quantity: number }) {
  const offer = VOUCHER_OFFERS[order.quantity];
  if (!offer) return null;
  return insertVoucher({
    code: generateVoucherCode(),
    sourceOrderId: order.id,
    ...offer,
    expiresAt: new Date(Date.now() + VOUCHER_VALID_DAYS * 24 * 60 * 60 * 1000),
  });
}

export async function checkVoucher(input: string): Promise<VoucherState> {
  const code = normalizeVoucherCode(input);
  const voucher = code ? await findVoucher(code) : null;
  if (!voucher) throw new VoucherError("We don't recognise that voucher code.");
  if (voucher.heldStatus === 'success' || voucher.heldStatus === 'refunded') {
    throw new VoucherError(USED);
  }
  if (voucher.expiresAt.getTime() <= Date.now()) throw new VoucherError('That voucher has expired.');
  // Refunding the order that earned it voids the voucher.
  if (voucher.sourceStatus !== 'success') throw new VoucherError('That voucher is no longer valid.');
  return voucher;
}

// Before pricing an order with a voucher. Only one payment may be open per
// code, so an earlier unpaid one (abandoned or declined) is cancelled first.
export async function openVoucher(input: string, quantity: number): Promise<VoucherState> {
  const voucher = await checkVoucher(input);
  if (quantity !== voucher.targetQuantity) {
    const name = BUNDLE_TIERS.find((t) => t.quantity === voucher.targetQuantity)?.name;
    throw new VoucherError(`That voucher only works with the ${name}.`);
  }
  if (voucher.heldIntentId && !(await cancelPaymentIntent(voucher.heldIntentId))) {
    throw new VoucherError(USED);
  }
  return voucher;
}

// False when another checkout took the code since `openVoucher`.
export async function holdVoucher(voucher: VoucherState, orderId: string): Promise<boolean> {
  return swapHold(voucher.code, voucher.heldOrderId, orderId);
}
