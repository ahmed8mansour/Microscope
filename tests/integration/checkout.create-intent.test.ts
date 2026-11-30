import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeAmount } from '@/lib/config/product';

const hasDb = Boolean(process.env.DATABASE_URL);

// A unique ref per call — matching real Stripe (each created intent gets a
// distinct id) and avoiding a unique-constraint collision between tests
// whose orders aren't cleaned up until this file's single afterAll. Process-
// unique (timestamp + counter), not just a per-run counter restarting at 1 —
// a counter alone would collide with leftover rows from any earlier run
// whose afterAll didn't complete (e.g. a timed-out test aborting the file).
let mockRefCounter = 0;
const mockRunId = Date.now();
vi.mock('@/lib/payments', () => ({
  createPaymentIntent: vi.fn().mockImplementation(async () => {
    const ref = `pi_mock_${mockRunId}_${++mockRefCounter}`;
    return { providerRef: ref, clientSecret: `${ref}_secret` };
  }),
}));

describe.skipIf(!hasDb)('POST /api/checkout/create-intent', () => {
  let db: typeof import('@/lib/db').db;
  let users: typeof import('@/lib/db/schema').users;
  let orders: typeof import('@/lib/db/schema').orders;
  let POST: typeof import('@/app/api/checkout/create-intent/route').POST;
  const createdUserIds: string[] = [];
  const createdOrderIds: string[] = [];

  beforeEach(async () => {
    ({ db } = await import('@/lib/db'));
    ({ users, orders } = await import('@/lib/db/schema'));
    ({ POST } = await import('@/app/api/checkout/create-intent/route'));
  });

  afterAll(async () => {
    if (!hasDb) return;
    const { inArray } = await import('drizzle-orm');
    const { shippingAddresses } = await import('@/lib/db/schema');
    if (createdOrderIds.length) {
      await db.delete(shippingAddresses).where(inArray(shippingAddresses.orderId, createdOrderIds));
    }
    if (createdOrderIds.length) await db.delete(orders).where(inArray(orders.id, createdOrderIds));
    if (createdUserIds.length) await db.delete(users).where(inArray(users.id, createdUserIds));
  });

  const address = {
    recipientName: 'Jane Doe',
    country: 'AU',
    state: 'VIC',
    city: 'Melbourne',
    line1: '123 Example St',
    postalCode: '3000',
  };

  function req(body: unknown, ip = `test-${Math.random()}`) {
    return new Request('http://localhost/api/checkout/create-intent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(body),
    });
  }

  function body(extra: Record<string, unknown> = {}) {
    return {
      email: `intent-${Date.now()}-${Math.random()}@example.com`,
      whatsapp: '+15551234567',
      shippingAddress: address,
      quantity: 1,
      ...extra,
    };
  }

  async function track(res: Response) {
    const { orderId } = await res.json();
    createdOrderIds.push(orderId);
    const { eq } = await import('drizzle-orm');
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    createdUserIds.push(order.userId);
    return order;
  }

  it('creates a pending order + intent for a new customer, with no verification step', async () => {
    const res = await POST(req(body()));
    expect(res.status).toBe(200);
    const order = await track(res);
    expect(order.paymentStatus).toBe('pending');
    expect(order.amount).toBe(computeAmount(1));
    expect(order.currency).toBe('AUD');
    expect(order.stripePaymentIntentId).toMatch(/^pi_mock_\d+_\d+$/);
  });

  it('rejects a client-supplied amount', async () => {
    const res = await POST(req(body({ amount: 1 })));
    expect(res.status).toBe(400);
  });

  it('rejects malformed input with 400', async () => {
    const res = await POST(req({ email: 'not-an-email' }));
    expect(res.status).toBe(400);
  });

  it('returns 429 on the sixth attempt from one IP', async () => {
    const ip = `limit-${Date.now()}`;
    for (let i = 0; i < 5; i++) {
      const res = await POST(req(body(), ip));
      expect(res.status).toBe(200);
      await track(res);
    }
    expect((await POST(req(body(), ip))).status).toBe(429);
  }, 30_000);
});
