import { beforeEach, describe, expect, it, vi } from 'vitest';

// The create-intent route with a voucher, without a database or Stripe.
const openVoucher = vi.fn();
const holdVoucher = vi.fn();
const createOrder = vi.fn();
const createPaymentIntent = vi.fn();
const cancelPaymentIntent = vi.fn();

class VoucherError extends Error {}
vi.mock('@/features/vouchers/service', () => ({ openVoucher, holdVoucher, VoucherError }));
vi.mock('@/features/checkout/data/user.repository', () => ({ createOrFindUser: async () => ({ id: 'u1' }) }));
vi.mock('@/features/checkout/data/rate-limit.repository', () => ({ consumeOrderAttempt: async () => true }));
vi.mock('@/features/shipping/data/shipping-address.repository', () => ({ createSnapshot: vi.fn() }));
vi.mock('@/features/orders', () => ({
  createOrder,
  attachPaymentReference: vi.fn(),
  ConflictError: class extends Error {},
}));
vi.mock('@/features/marketing/data', () => ({ recordCheckoutContact: async () => {} }));
vi.mock('@/lib/payments', () => ({ createPaymentIntent, cancelPaymentIntent }));

const { POST } = await import('@/app/api/checkout/create-intent/route');

const request = (extra: Record<string, unknown>) =>
  new Request('http://localhost/api/checkout/create-intent', {
    method: 'POST',
    body: JSON.stringify({
      email: 'a@example.com',
      whatsapp: '+15551234567',
      shippingAddress: {
        recipientName: 'Jane Doe',
        country: 'AU',
        state: 'VIC',
        city: 'Melbourne',
        line1: '1 Example St',
        postalCode: '3000',
      },
      quantity: 2,
      ...extra,
    }),
  });

beforeEach(() => {
  vi.resetAllMocks();
  openVoucher.mockResolvedValue({ code: 'FM-ABCD-2345', amount: 1000, heldOrderId: null });
  holdVoucher.mockResolvedValue(true);
  createOrder.mockResolvedValue({ id: 'order-1' });
  createPaymentIntent.mockResolvedValue({ providerRef: 'pi_1', clientSecret: 'secret' });
});

describe('create-intent with a voucher', () => {
  it('charges the bundle price less the voucher', async () => {
    const res = await POST(request({ voucherCode: 'FM-ABCD-2345' }));
    expect(res.status).toBe(200);
    expect(createOrder).toHaveBeenCalledWith(expect.objectContaining({ amount: 12900 }));
    expect(createPaymentIntent).toHaveBeenCalledWith(expect.objectContaining({ amount: 12900 }));
    expect(holdVoucher).toHaveBeenCalledWith(expect.objectContaining({ code: 'FM-ABCD-2345' }), 'order-1');
  });

  it('charges full price without one', async () => {
    await POST(request({}));
    expect(createOrder).toHaveBeenCalledWith(expect.objectContaining({ amount: 13900 }));
    expect(openVoucher).not.toHaveBeenCalled();
  });

  it('creates no order for a bad voucher', async () => {
    openVoucher.mockRejectedValue(new VoucherError('expired'));
    const res = await POST(request({ voucherCode: 'FM-ABCD-2345' }));
    expect(res.status).toBe(409);
    expect(createOrder).not.toHaveBeenCalled();
  });

  it('cancels the payment and hides the secret when another checkout won the code', async () => {
    holdVoucher.mockResolvedValue(false);
    const res = await POST(request({ voucherCode: 'FM-ABCD-2345' }));
    expect(res.status).toBe(409);
    expect(cancelPaymentIntent).toHaveBeenCalledWith('pi_1');
    expect(await res.text()).not.toContain('secret');
  });
});
