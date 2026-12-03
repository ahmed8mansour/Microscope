import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NormalizedWebhookEvent } from '@/lib/payments/types';

// The webhook wiring, without a database.
const order = { id: 'order-1', amount: 6900, currency: 'AUD' };
const recordEvent = vi.fn();
const reportPurchase = vi.fn();

vi.mock('@/features/orders', () => ({
  getOrderByPaymentReference: async () => order,
  updatePaymentStatus: async () => order,
  updateNotes: vi.fn(),
  InvalidTransitionError: class extends Error {},
}));
vi.mock('@/features/orders/data/webhook-event.repository', () => ({
  hasProcessed: async () => false,
  recordEvent,
}));
vi.mock('@/features/orders/purchase-event', () => ({ reportPurchase }));
vi.mock('@/features/orders/confirmation', () => ({ sendConfirmationOnce: vi.fn() }));
vi.mock('@/features/analytics', () => ({ recordConversion: vi.fn() }));

const { handleWebhookEvent } = await import('@/features/orders/order-sync');
const { MetaRetryableError } = await import('@/lib/meta-capi');

const event: NormalizedWebhookEvent = {
  id: 'evt_1',
  type: 'payment_intent.succeeded',
  kind: 'succeeded',
  providerRef: 'pi_1',
  amount: 6900,
  currency: 'AUD',
  receiptRef: null,
  metadata: { fbp: 'fb.1.a' },
};

beforeEach(() => vi.resetAllMocks());

describe('Meta Purchase from the Stripe webhook', () => {
  it('reports a succeeded payment with the checkout browser context', async () => {
    await handleWebhookEvent(event);
    expect(reportPurchase).toHaveBeenCalledWith(order, { fbp: 'fb.1.a' });
    expect(recordEvent).toHaveBeenCalled();
  });

  it('leaves the event unrecorded when Meta should be retried', async () => {
    reportPurchase.mockRejectedValue(new MetaRetryableError('down'));
    await expect(handleWebhookEvent(event)).rejects.toBeInstanceOf(MetaRetryableError);
    expect(recordEvent).not.toHaveBeenCalled();
  });

  it('does not report a failed payment', async () => {
    await handleWebhookEvent({ ...event, kind: 'failed' });
    expect(reportPurchase).not.toHaveBeenCalled();
  });
});
